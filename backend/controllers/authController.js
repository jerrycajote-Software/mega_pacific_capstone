const prisma = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { validateRealisticEmail } = require("../utils/emailValidator");
const { generateOtp, verifyOtpMatch } = require("../utils/otpHelper");
const { consumeEmailSpamQuota, buildSpamPolicyErrorResponse } = require("../services/emailSpamPolicyService");
const {
  extractClientIp,
  checkLoginAttemptPolicy,
  recordFailedLoginAttempt,
  clearFailedLoginAttempts,
  buildLoginLockoutErrorResponse
} = require("../services/loginRateLimitService");
const { lockUserRowById, isUniqueConstraintError } = require("../utils/concurrencyHelper");
const { hasDeletedAccountForEmail } = require("../services/accountDeletionService");


const register = async (req, res) => {
  const { name, email, password, contactNumber, address, city, province, zipCode } = req.body;

  if (name && /[0-9]/.test(String(name))) {
    return res.status(400).json({ error: 'Name cannot contain numbers.' });
  }

  const emailCheck = validateRealisticEmail(email);
  if (!emailCheck.isValid) {
    return res.status(400).json({ error: emailCheck.error });
  }

  try {
    const normalizedEmail = (email || '').trim().toLowerCase();
    const existingUser = await prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: 'insensitive' } }
    });
    if (existingUser) {
      if (existingUser.status === "deleted") {
        // Enforce 10 emails / 5 min spam policy before sending restoration OTP
        const restoreSpamCheck = consumeEmailSpamQuota(normalizedEmail, "register_restore_otp");
        if (!restoreSpamCheck.allowed) {
          return res.status(429).json(buildSpamPolicyErrorResponse(restoreSpamCheck));
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const otp = generateOtp('REG');
        const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000); 

        // Serialize account restoration and default address creation so simultaneous retries do not duplicate addresses
        await prisma.$transaction(async (tx) => {
          await lockUserRowById(tx, existingUser.id);

          await tx.user.update({
            where: { id: existingUser.id },
            data: {
              email: normalizedEmail,
              password: hashedPassword,
              otpCode: otp,
              otpExpiresAt,
              lastOtpSentAt: new Date(),
              customerProfile: {
                upsert: {
                  create: { name, contactNumber, address, city, province, zipCode, avatarUrl: "/default-profile.png" },
                  update: { name, contactNumber, address, city, province, zipCode }
                }
              }
            }
          });

          if (address && String(address).trim()) {
            const existingAddress = await tx.address.findFirst({
              where: { userId: existingUser.id }
            });
            if (!existingAddress) {
              await tx.address.create({
                data: {
                  userId: existingUser.id,
                  contactNumber: contactNumber || "09000000000",
                  address: String(address).trim(),
                  city: city ? String(city).trim() : "",
                  province: province ? String(province).trim() : "Cavite",
                  zipCode: zipCode ? String(zipCode).trim() : "4100",
                  isDefault: true
                }
              });
            }
          }
        });

        let emailSent = true;
        let emailWarning = null;
        try {
          const { sendOtpEmail } = require("../utils/emailService");
          await sendOtpEmail(email, otp);
        } catch (emailError) {
          emailSent = false;
          emailWarning = emailError.message;
          console.error("WARNING: OTP email failed to send (user restoration):", emailError.message);
        }

        return res.status(200).json({ 
          message: emailSent
            ? "An account associated with this email address already exists but has been deactivated. Verify your email to restore your account."
            : `Account restored. Verification email could not be sent (${emailWarning}).`, 
          isRestoration: true, 
          email: existingUser.email,
          emailSent,
          emailWarning
        });
      }

      return res.status(409).json({ error: "An account with this email already exists. Please use a different email or sign in." });
    }

    // Enforce 10 emails / 5 min spam policy before creating the account and sending registration OTP
    const registerSpamCheck = consumeEmailSpamQuota(normalizedEmail, "register_otp");
    if (!registerSpamCheck.allowed) {
      return res.status(429).json(buildSpamPolicyErrorResponse(registerSpamCheck));
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const otp = generateOtp('REG');
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000); 

    const userCreateData = {
      email: normalizedEmail,
      password: hashedPassword,
      role: "customer",
      isEmailVerified: false,
      otpCode: otp,
      otpExpiresAt,
      lastOtpSentAt: new Date(),
      customerProfile: {
        create: {
          name,
          contactNumber,
          address,
          city,
          province,
          zipCode,
          avatarUrl: "/default-profile.png"
        }
      }
    };

    if (address && String(address).trim()) {
      userCreateData.addresses = {
        create: {
          contactNumber: contactNumber || "09000000000",
          address: String(address).trim(),
          city: city ? String(city).trim() : "",
          province: province ? String(province).trim() : "Cavite",
          zipCode: zipCode ? String(zipCode).trim() : "4100",
          isDefault: true
        }
      };
    }

    const user = await prisma.user.create({
      data: userCreateData,
    });

    let emailSent = true;
    let emailWarning = null;
    try {
      const { sendOtpEmail } = require("../utils/emailService");
      await sendOtpEmail(email, otp);
    } catch (emailError) {
      emailSent = false;
      emailWarning = emailError.message;
      console.error("WARNING: OTP email failed to send (user was still created):", emailError.message);
    }

    res.status(201).json({ 
      message: emailSent
        ? "User created successfully. OTP verification code sent."
        : `User created successfully, but verification email failed to send (${emailWarning}).`, 
      userId: user.id, 
      email: user.email,
      emailSent,
      emailWarning
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return res.status(409).json({
        error: "An account with this email already exists. Please use a different email or sign in."
      });
    }
    console.error("Register Error:", error);
    res.status(500).json({ error: "Registration failed. Please try again." });
  }
};


const login = async (req, res) => {
  const { email, password, otp, expectedRoles } = req.body;

  if (email) {
    const emailCheck = validateRealisticEmail(email);
    if (!emailCheck.isValid) {
      return res.status(400).json({ error: emailCheck.error });
    }
  }

  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!normalizedEmail || typeof password !== "string" || !password) {
    return res.status(400).json({ error: "Please enter both your email address and password." });
  }

  const clientIp = extractClientIp(req);

  try {
    const user = await prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: "insensitive" } },
      include: {
        customerProfile: true,
        adminProfile: true,
        superAdminProfile: true,
        ownerProfile: true,
        salesProfile: true,
        logisticProfile: true,
        financeProfile: true
      }
    });

    // Skip rate-limit counting when no active account matches the email address
    if (!user) {
      clearFailedLoginAttempts(normalizedEmail, clientIp);
      const isDeletedAccount = await hasDeletedAccountForEmail(normalizedEmail);
      if (isDeletedAccount) {
        return res.status(403).json({
          error: "Your account has been deleted. Please register again if you would like to create a new account.",
          code: "ACCOUNT_DELETED"
        });
      }
      return res.status(404).json({
        error: "No account found with this email address. Please check your email or sign up for a new account.",
        code: "ACCOUNT_NOT_FOUND"
      });
    }

    if (user.status === "deleted") {
      clearFailedLoginAttempts(normalizedEmail, clientIp);
      return res.status(403).json({
        error: "Your account has been deleted. Please register again if you would like to create a new account.",
        code: "ACCOUNT_DELETED"
      });
    }

    const lockoutCheck = checkLoginAttemptPolicy(normalizedEmail, clientIp);
    if (!lockoutCheck.allowed) {
      res.set("Retry-After", String(lockoutCheck.remainingSeconds));
      return res.status(429).json(buildLoginLockoutErrorResponse(lockoutCheck));
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      const failureResult = recordFailedLoginAttempt(normalizedEmail, clientIp);
      if (failureResult.locked) {
        res.set("Retry-After", String(failureResult.remainingSeconds));
        return res.status(429).json(buildLoginLockoutErrorResponse(failureResult));
      }
      return res.status(401).json({
        error: failureResult.message,
        remainingAttempts: failureResult.remainingAttempts
      });
    }

    // Reset failed password attempts once the password is verified
    clearFailedLoginAttempts(normalizedEmail, clientIp);

    if (expectedRoles && expectedRoles.length > 0) {
      if (!expectedRoles.includes(user.role)) {
        return res.status(403).json({ error: "This is not your Portal!" });
      }
    }

    if (user.status !== "active") {
      let statusMsg = "Your account is currently disabled.";
      if (user.status === "pending") statusMsg = "Your account is pending approval by a Super Admin.";
      else if (user.status === "suspended") statusMsg = "Your account has been suspended.";
      return res.status(403).json({ error: statusMsg });
    }

    if (user.role === "customer" && !user.isEmailVerified) {
      return res.status(403).json({ error: "Email not verified", email: user.email });
    }

    if (user.role === "customer") {
      let consumedFirstLoginBypass = false;
      if (user.otpCode === "FIRST_LOGIN") {
        // Atomically claim the one-time first-login bypass so concurrent logins cannot reuse it
        const firstLoginClaim = await prisma.user.updateMany({
          where: { id: user.id, otpCode: "FIRST_LOGIN" },
          data: { otpCode: null, otpExpiresAt: null }
        });
        consumedFirstLoginBypass = firstLoginClaim.count === 1;
      }

      if (consumedFirstLoginBypass) {
        // Skip redundant login OTP on the new customer's first login right after registration OTP verification
      } else if (!otp) {
        // Enforce 10 emails / 5 min spam policy before sending login OTP
        const loginSpamCheck = consumeEmailSpamQuota(user.email, "login_otp");
        if (!loginSpamCheck.allowed) {
          return res.status(429).json(buildSpamPolicyErrorResponse(loginSpamCheck));
        }

        const newOtp = generateOtp('LOG');
        const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000); 

        await prisma.user.update({
          where: { id: user.id },
          data: {
            otpCode: newOtp,
            otpExpiresAt,
            lastOtpSentAt: new Date()
          }
        });

        try {
          const { sendLoginOtpEmail } = require("../utils/emailService");
          await sendLoginOtpEmail(user.email, newOtp);
        } catch (emailError) {
          console.error("WARNING: OTP email failed to send (customer login):", emailError.message);
        }

        return res.status(200).json({ requiresOtp: true, message: "OTP sent to your email to verify login." });
      } else {
        if (!user.otpCode || !verifyOtpMatch(user.otpCode, otp, 'LOG')) {
          return res.status(400).json({ error: "Invalid OTP code" });
        }
        if (new Date() > new Date(user.otpExpiresAt)) {
          return res.status(400).json({ error: "OTP has expired. Please log in again." });
        }

        // Consume the login OTP atomically so simultaneous requests cannot replay the same code
        const otpClaim = await prisma.user.updateMany({
          where: {
            id: user.id,
            otpCode: user.otpCode,
            otpExpiresAt: { gt: new Date() }
          },
          data: { otpCode: null, otpExpiresAt: null }
        });
        if (otpClaim.count === 0) {
          return res.status(400).json({ error: "This verification code has already been used or expired. Please request a new code." });
        }
      }
    }

    let sessionToken = null;
    if (user.role === "admin" || user.role === "sales" || user.role === "owner" || user.role === "superadmin" || user.role === "super_admin" || user.role === "finance" || user.role === "logistic") {
      const crypto = require("crypto");
      const ipAddress = req.ip || req.connection.remoteAddress || "Unknown IP";
      const userAgent = req.headers['user-agent'] || "Unknown Device";

      // Serialize staff session limit checks, OTP verification, and session creation per user row
      const staffSessionOutcome = await prisma.$transaction(async (tx) => {
        const lockedUser = await lockUserRowById(tx, user.id);

        const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);
        await tx.userSession.updateMany({
          where: { userId: user.id, isActive: true, lastActive: { lt: twelveHoursAgo } },
          data: { isActive: false, loggedOutAt: new Date() }
        });

        let activeSessionsCount = await tx.userSession.count({
          where: { userId: user.id, isActive: true }
        });

        const setting = await tx.systemSetting.findUnique({ where: { key: "max_sales_devices" } });
        const maxDevices = setting ? parseInt(setting.value, 10) : 3;
        const isSuperAdmin = user.role === "superadmin" || user.role === "super_admin";

        if (activeSessionsCount >= maxDevices && !isSuperAdmin) {
          const excessCount = activeSessionsCount - maxDevices + 1;
          const oldestSessions = await tx.userSession.findMany({
            where: { userId: user.id, isActive: true },
            orderBy: { lastActive: 'asc' },
            take: excessCount
          });

          if (oldestSessions.length > 0) {
            const sessionIdsToInvalidate = oldestSessions.map(s => s.id);
            await tx.userSession.updateMany({
              where: { id: { in: sessionIdsToInvalidate } },
              data: { isActive: false, loggedOutAt: new Date() }
            });
            activeSessionsCount -= oldestSessions.length;
          }
        }

        if (activeSessionsCount > 0 && !otp && !isSuperAdmin) {
          const newOtp = generateOtp('LOG');
          const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

          await tx.user.update({
            where: { id: user.id },
            data: {
              otpCode: newOtp,
              otpExpiresAt,
              lastOtpSentAt: new Date()
            }
          });

          return { requiresOtp: true, newOtp };
        }

        if (otp) {
          if (!lockedUser?.otpCode || !verifyOtpMatch(lockedUser.otpCode, otp, 'LOG')) {
            return { otpError: "Invalid OTP code" };
          }
          if (new Date() > new Date(lockedUser.otpExpiresAt)) {
            return { otpError: "OTP has expired. Please log in again." };
          }

          await tx.user.update({
            where: { id: user.id },
            data: { otpCode: null, otpExpiresAt: null }
          });
        }

        const generatedToken = crypto.randomUUID();
        await tx.userSession.create({
          data: {
            userId: user.id,
            sessionToken: generatedToken,
            deviceInfo: userAgent,
            ipAddress: ipAddress
          }
        });

        return {
          requiresOtp: false,
          sessionToken: generatedToken,
          hadActiveSessions: activeSessionsCount > 0
        };
      });

      if (staffSessionOutcome.otpError) {
        return res.status(400).json({ error: staffSessionOutcome.otpError });
      }

      if (staffSessionOutcome.requiresOtp) {
        try {
          const { sendLoginOtpEmail } = require("../utils/emailService");
          await sendLoginOtpEmail(user.email, staffSessionOutcome.newOtp);
        } catch (emailError) {
          console.error("WARNING: OTP email failed to send (new device login):", emailError.message);
        }

        return res.status(200).json({ requiresOtp: true, message: "OTP sent to your email to verify new device login." });
      }

      sessionToken = staffSessionOutcome.sessionToken;

      if (staffSessionOutcome.hadActiveSessions) {
        const io = req.app.get("io");
        if (io) {
          io.to(`user_${user.id}`).emit("new_device_login", {
            message: "Another device has logged into your account.",
            deviceInfo: userAgent,
            ipAddress: ipAddress,
            time: new Date()
          });
        }
      }
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      console.error("FATAL: JWT_SECRET environment variable is not set!");
      return res.status(500).json({ error: "Server configuration error." });
    }
    
    const payload = { userId: user.id, role: user.role };
    if (sessionToken) {
      payload.sessionToken = sessionToken;
    }

    const token = jwt.sign(
      payload,
      jwtSecret,
      { expiresIn: "1d" }
    );

    let profile = null;
    if (user.role === 'customer') profile = user.customerProfile;
    else if (user.role === 'admin') profile = user.adminProfile;
    else if (user.role === 'super_admin' || user.role === 'superadmin') profile = user.superAdminProfile;
    else if (user.role === 'owner') profile = user.ownerProfile;
    else if (user.role === 'sales') profile = user.salesProfile;
    else if (user.role === 'logistic') profile = user.logisticProfile;
    else if (user.role === 'finance') profile = user.financeProfile;

    res.status(200).json({
      token,
      user: {
        id: user.id,
        name: profile?.name || user.email.split('@')[0],
        email: user.email,
        role: user.role,
        avatarUrl: profile?.avatarUrl || (user.role === 'customer' ? "/default-profile.png" : null)
      }
    });
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({ error: "Login failed: " + (error.message || "Unknown error") });
  }
};


const getProfile = async (req, res) => {
  try {
    const userId = req.user.userId;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        customerProfile: true,
        adminProfile: true,
        superAdminProfile: true,
        ownerProfile: true,
        salesProfile: true,
        logisticProfile: true,
        financeProfile: true,
        addresses: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    
    let profile = null;
    if (user.role === 'customer') profile = user.customerProfile;
    else if (user.role === 'admin') profile = user.adminProfile;
    else if (user.role === 'super_admin' || user.role === 'superadmin') profile = user.superAdminProfile;
    else if (user.role === 'owner') profile = user.ownerProfile;
    else if (user.role === 'sales') profile = user.salesProfile;
    else if (user.role === 'logistic') profile = user.logisticProfile;
    else if (user.role === 'finance') profile = user.financeProfile;

    let userAddresses = user.addresses || [];

    if (user.role === 'customer' && userAddresses.length === 0 && user.customerProfile?.address) {
      try {
        const createdAddr = await prisma.address.create({
          data: {
            userId: user.id,
            contactNumber: user.customerProfile.contactNumber || '09000000000',
            address: user.customerProfile.address,
            city: user.customerProfile.city || '',
            province: user.customerProfile.province || 'Cavite',
            zipCode: user.customerProfile.zipCode || '4100',
            isDefault: true
          }
        });
        userAddresses = [createdAddr];
      } catch (backfillErr) {
        console.error("Auto-heal address error:", backfillErr);
      }
    }

    const flattenedUser = {
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
      name: profile?.name || null,
      contactNumber: profile?.contactNumber || null,
      address: profile?.address || null,
      city: profile?.city || null,
      province: profile?.province || null,
      zipCode: profile?.zipCode || null,
      avatarUrl: profile?.avatarUrl || (user.role === 'customer' ? "/default-profile.png" : null),
      addresses: userAddresses
    };

    res.status(200).json({ data: flattenedUser });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch profile" });
  }
};


const updateProfile = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { contactNumber, address, city, province, zipCode, avatarUrl } = req.body;
    
    if (contactNumber && String(contactNumber).trim()) {
      const cleanContact = String(contactNumber).trim();
      if (!/^09[0-9]{9}$/.test(cleanContact)) {
        return res.status(400).json({
          error: "Contact number must be an 11-digit Philippine mobile number starting with 09 (ex. 09171234567)."
        });
      }
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ error: "User not found" });

    const profileData = { contactNumber, address, city, province, zipCode };
    if (avatarUrl !== undefined) {
      profileData.avatarUrl = avatarUrl;
    }
    const role = user.role;
    
    if (role === 'customer') {
      await prisma.customerProfile.upsert({
        where: { userId },
        update: profileData,
        create: { userId, ...profileData }
      });

      if (address && String(address).trim()) {
        const defaultAddress = await prisma.address.findFirst({
          where: { userId, isDefault: true }
        });
        if (defaultAddress) {
          await prisma.address.update({
            where: { id: defaultAddress.id },
            data: {
              contactNumber: contactNumber || defaultAddress.contactNumber,
              address: String(address).trim(),
              city: city || defaultAddress.city,
              province: province || defaultAddress.province,
              zipCode: zipCode || defaultAddress.zipCode
            }
          });
        } else {
          const anyAddress = await prisma.address.findFirst({ where: { userId } });
          if (!anyAddress) {
            await prisma.address.create({
              data: {
                userId,
                contactNumber: contactNumber || "09000000000",
                address: String(address).trim(),
                city: city || "",
                province: province || "Cavite",
                zipCode: zipCode || "4100",
                isDefault: true
              }
            });
          }
        }
      }
    } else if (role === 'admin') {
      await prisma.adminProfile.upsert({
        where: { userId },
        update: { contactNumber, ...(avatarUrl !== undefined && { avatarUrl }) },
        create: { userId, contactNumber, ...(avatarUrl !== undefined && { avatarUrl }) }
      });
    } else if (role === 'super_admin' || role === 'superadmin') {
      await prisma.superAdminProfile.upsert({
        where: { userId },
        update: { contactNumber, ...(avatarUrl !== undefined && { avatarUrl }) },
        create: { userId, contactNumber, ...(avatarUrl !== undefined && { avatarUrl }) }
      });
    } else if (role === 'owner') {
      await prisma.ownerProfile.upsert({
        where: { userId },
        update: { contactNumber, ...(avatarUrl !== undefined && { avatarUrl }) },
        create: { userId, contactNumber, ...(avatarUrl !== undefined && { avatarUrl }) }
      });
    } else if (role === 'sales') {
      await prisma.salesProfile.upsert({
        where: { userId },
        update: { contactNumber, ...(avatarUrl !== undefined && { avatarUrl }) },
        create: { userId, contactNumber, ...(avatarUrl !== undefined && { avatarUrl }) }
      });
    } else if (role === 'logistic') {
      await prisma.logisticProfile.upsert({
        where: { userId },
        update: { contactNumber, ...(avatarUrl !== undefined && { avatarUrl }) },
        create: { userId, contactNumber, ...(avatarUrl !== undefined && { avatarUrl }) }
      });
    } else if (role === 'finance') {
      await prisma.financeProfile.upsert({
        where: { userId },
        update: { contactNumber, ...(avatarUrl !== undefined && { avatarUrl }) },
        create: { userId, contactNumber, ...(avatarUrl !== undefined && { avatarUrl }) }
      });
    }

    res.status(200).json({ data: { id: userId, email: user.email, role, ...profileData } });
  } catch (error) {
    res.status(500).json({ error: "Failed to update profile" });
  }
};

const updateProfilePhoto = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { avatarUrl } = req.body;

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({ success: false, message: "User account not found." });
    }

    const role = user.role;
    const targetAvatar = avatarUrl ? String(avatarUrl) : (role === 'customer' ? "/default-profile.png" : null);

    if (role === 'customer') {
      await prisma.customerProfile.upsert({
        where: { userId },
        update: { avatarUrl: targetAvatar },
        create: { userId, avatarUrl: targetAvatar }
      });
    } else if (role === 'admin') {
      await prisma.adminProfile.upsert({
        where: { userId },
        update: { avatarUrl: targetAvatar },
        create: { userId, avatarUrl: targetAvatar }
      });
    } else if (role === 'super_admin' || role === 'superadmin') {
      await prisma.superAdminProfile.upsert({
        where: { userId },
        update: { avatarUrl: targetAvatar },
        create: { userId, avatarUrl: targetAvatar }
      });
    } else if (role === 'owner') {
      await prisma.ownerProfile.upsert({
        where: { userId },
        update: { avatarUrl: targetAvatar },
        create: { userId, avatarUrl: targetAvatar }
      });
    } else if (role === 'sales') {
      await prisma.salesProfile.upsert({
        where: { userId },
        update: { avatarUrl: targetAvatar },
        create: { userId, avatarUrl: targetAvatar }
      });
    } else if (role === 'logistic') {
      await prisma.logisticProfile.upsert({
        where: { userId },
        update: { avatarUrl: targetAvatar },
        create: { userId, avatarUrl: targetAvatar }
      });
    } else if (role === 'finance') {
      await prisma.financeProfile.upsert({
        where: { userId },
        update: { avatarUrl: targetAvatar },
        create: { userId, avatarUrl: targetAvatar }
      });
    }

    return res.status(200).json({
      success: true,
      message: (avatarUrl && avatarUrl !== "/default-profile.png") ? "Profile photo updated successfully." : "Profile photo reset to default.",
      data: { avatarUrl: targetAvatar }
    });
  } catch (error) {
    console.error("Update profile photo error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update profile photo: " + (error.message || "Unknown error")
    });
  }
};

const verifyOtp = async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    return res.status(400).json({ error: "Email and OTP are required" });
  }

  const emailCheck = validateRealisticEmail(email);
  if (!emailCheck.isValid) {
    return res.status(400).json({ error: emailCheck.error });
  }

  try {
    const normalizedEmail = (email || '').trim().toLowerCase();
    const user = await prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: 'insensitive' } }
    });
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({ error: "Email is already verified" });
    }

    if (!user.otpCode || !verifyOtpMatch(user.otpCode, otp, 'REG')) {
      return res.status(400).json({ error: "Invalid OTP code" });
    }

    if (new Date() > new Date(user.otpExpiresAt)) {
      return res.status(400).json({ error: "OTP has expired. Please request a new one." });
    }

    const updateData = {
      isEmailVerified: true,
      otpCode: "FIRST_LOGIN",
      otpExpiresAt: null
    };

    if (user.status === "deleted") {
      updateData.status = "active";
      updateData.deletedAt = null;
    }

    // Atomically verify the account and consume the registration OTP so duplicate submissions cannot replay it
    const verifiedClaim = await prisma.user.updateMany({
      where: {
        id: user.id,
        isEmailVerified: false,
        otpCode: user.otpCode,
        otpExpiresAt: { gt: new Date() }
      },
      data: updateData
    });

    if (verifiedClaim.count === 0) {
      return res.status(400).json({ error: "Email is already verified or this verification code has expired." });
    }

    res.status(200).json({ message: "Email verified successfully. You can now log in." });
  } catch (error) {
    console.error("Verify OTP error:", error);
    res.status(500).json({ error: "Failed to verify OTP" });
  }
};

const resendOtp = async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  const emailCheck = validateRealisticEmail(email);
  if (!emailCheck.isValid) {
    return res.status(400).json({ error: emailCheck.error });
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({ error: "Email is already verified" });
    }

    // Enforce 10 emails / 5 min spam policy before sending another verification OTP
    const resendSpamCheck = consumeEmailSpamQuota(user.email, "resend_otp");
    if (!resendSpamCheck.allowed) {
      return res.status(429).json(buildSpamPolicyErrorResponse(resendSpamCheck));
    }

    // Check cooldown (60 seconds)
    if (user.lastOtpSentAt) {
      const timeSinceLastOtp = Date.now() - new Date(user.lastOtpSentAt).getTime();
      const cooldownRemaining = 60 - Math.floor(timeSinceLastOtp / 1000);
      if (cooldownRemaining > 0) {
        return res.status(429).json({ 
          error: `Please wait ${cooldownRemaining} seconds before requesting another code.`,
          cooldownRemaining 
        });
      }
    }

    const otp = generateOtp('REG');
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    // Save the new OTP first so the user has the newest code
    await prisma.user.update({
      where: { email },
      data: {
        otpCode: otp,
        otpExpiresAt
      }
    });

    const { sendOtpEmail } = require("../utils/emailService");
    await sendOtpEmail(email, otp);

    // Only set cooldown when email is delivered successfully
    await prisma.user.update({
      where: { email },
      data: {
        lastOtpSentAt: new Date()
      }
    });

    res.status(200).json({ message: "OTP verification code resent successfully.", cooldownRemaining: 60 });
  } catch (error) {
    console.error("Resend OTP error:", error);
    res.status(500).json({ error: error.message ? `Failed to resend OTP: ${error.message}` : "Failed to resend OTP" });
  }
};

const BUSINESS_RESET_ROLES = ["sales", "finance", "logistic", "owner", "admin"];

const forgotPassword = async (req, res) => {
  const { email, portalScope } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email is required." });
  }

  const emailCheck = validateRealisticEmail(email);
  if (!emailCheck.isValid) {
    return res.status(400).json({ error: emailCheck.error });
  }

  try {
    const normalizedEmail = (email || '').trim().toLowerCase();
    const user = await prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: 'insensitive' } }
    });

    if (!user || user.status === "deleted") {
      return res.status(404).json({
        error: "This email address is not registered in our system."
      });
    }

    const isStaffScope = portalScope === "staff";
    if (isStaffScope) {
      // Allow only the 5 business roles and avoid revealing hidden system roles
      if (!BUSINESS_RESET_ROLES.includes(user.role)) {
        return res.status(403).json({
          error: "This email address is not eligible for password reset on this portal."
        });
      }
      if (user.status !== "active") {
        return res.status(403).json({
          error: "Your account is currently disabled or pending approval. Please contact your System Administrator."
        });
      }
    } else if (user.role !== "customer") {
      return res.status(403).json({ error: "Password reset is only available for customer accounts." });
    }

    // Enforce 10 emails / 5 min spam policy before sending a password reset code
    const forgotSpamCheck = consumeEmailSpamQuota(user.email, "forgot_password_otp");
    if (!forgotSpamCheck.allowed) {
      return res.status(429).json(buildSpamPolicyErrorResponse(forgotSpamCheck));
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const resetOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: { resetOtpCode: otp, resetOtpExpiresAt },
    });

    const { sendForgotPasswordEmail } = require("../utils/emailService");
    await sendForgotPasswordEmail(user.email, otp);

    res.status(200).json({ message: "Password reset code sent to your email." });
  } catch (error) {
    console.error("Forgot Password Error:", error);
    res.status(500).json({ error: error.message ? `Failed to process password reset: ${error.message}` : "Failed to process password reset request." });
  }
};


const resetPassword = async (req, res) => {
  const { email, otp, newPassword, portalScope } = req.body;

  const emailCheck = validateRealisticEmail(email);
  if (!emailCheck.isValid) {
    return res.status(400).json({ error: emailCheck.error });
  }

  try {
    const normalizedEmail = (email || '').trim().toLowerCase();
    const user = await prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: 'insensitive' } }
    });
    if (!user || user.status === "deleted") {
      return res.status(404).json({ error: "User not found." });
    }

    if (portalScope === "staff") {
      if (!BUSINESS_RESET_ROLES.includes(user.role)) {
        return res.status(403).json({
          error: "This email address is not eligible for password reset on this portal."
        });
      }
      if (user.status !== "active") {
        return res.status(403).json({
          error: "Your account is currently disabled or pending approval. Please contact your System Administrator."
        });
      }
    }

    if (!user.resetOtpCode || !verifyOtpMatch(user.resetOtpCode, otp, 'RST')) {
      return res.status(400).json({ error: "Invalid or expired reset code." });
    }

    if (new Date() > new Date(user.resetOtpExpiresAt)) {
      return res.status(400).json({ error: "Reset code has expired. Please request a new one." });
    }

    if (user.password) {
      const isSamePassword = await bcrypt.compare(newPassword, user.password);
      if (isSamePassword) {
        return res.status(400).json({
          error: "New password cannot be the same as your previous password. Please choose a different password."
        });
      }
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Atomically update the password, clear the reset code, and sign out active business sessions
    const resetClaim = await prisma.$transaction(async (tx) => {
      const claim = await tx.user.updateMany({
        where: {
          id: user.id,
          resetOtpCode: user.resetOtpCode,
          resetOtpExpiresAt: { gt: new Date() }
        },
        data: {
          password: hashedPassword,
          resetOtpCode: null,
          resetOtpExpiresAt: null,
        },
      });

      if (claim.count > 0 && BUSINESS_RESET_ROLES.includes(user.role)) {
        await tx.userSession.updateMany({
          where: { userId: user.id, isActive: true },
          data: { isActive: false, loggedOutAt: new Date() }
        });
      }

      return claim;
    });

    if (resetClaim.count === 0) {
      return res.status(400).json({ error: "This reset code has already been used or expired. Please request a new one." });
    }

    const successMessage = BUSINESS_RESET_ROLES.includes(user.role)
      ? "Password updated and previous device sessions signed out. You can now log in with your new password."
      : "Password has been reset successfully. You can now log in with your new password.";

    res.status(200).json({ message: successMessage });
  } catch (error) {
    console.error("Reset Password Error:", error);
    res.status(500).json({ error: "Failed to reset password." });
  }
};

const addAddress = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { contactNumber, address, city, province, zipCode, isDefault } = req.body;

    if (contactNumber && String(contactNumber).trim()) {
      const cleanContact = String(contactNumber).trim();
      if (!/^09[0-9]{9}$/.test(cleanContact)) {
        return res.status(400).json({
          error: "Contact number must be an 11-digit Philippine mobile number starting with 09 (ex. 09171234567)."
        });
      }
    }

    if (isDefault) {
      await prisma.address.updateMany({
        where: { userId },
        data: { isDefault: false }
      });
    }

    
    const existingCount = await prisma.address.count({ where: { userId } });
    const makeDefault = existingCount === 0 ? true : (isDefault || false);

    const newAddress = await prisma.address.create({
      data: {
        userId,
        contactNumber,
        address,
        city,
        province,
        zipCode,
        isDefault: makeDefault
      }
    });

    res.status(201).json({ message: "Address added successfully", data: newAddress });
  } catch (error) {
    console.error("Add Address Error:", error);
    res.status(500).json({ error: "Failed to add address" });
  }
};

const updateAddress = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;
    const { contactNumber, address, city, province, zipCode } = req.body;

    if (contactNumber && String(contactNumber).trim()) {
      const cleanContact = String(contactNumber).trim();
      if (!/^09[0-9]{9}$/.test(cleanContact)) {
        return res.status(400).json({
          error: "Contact number must be an 11-digit Philippine mobile number starting with 09 (ex. 09171234567)."
        });
      }
    }

    const existing = await prisma.address.findFirst({ where: { id: Number(id), userId } });
    if (!existing) {
      return res.status(404).json({ error: "Address not found" });
    }

    const updated = await prisma.address.update({
      where: { id: Number(id) },
      data: {
        contactNumber,
        address,
        city,
        province,
        zipCode
      }
    });

    res.status(200).json({ message: "Address updated successfully", data: updated });
  } catch (error) {
    console.error("Update Address Error:", error);
    res.status(500).json({ error: "Failed to update address" });
  }
};

const deleteAddress = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    const existing = await prisma.address.findFirst({ where: { id: Number(id), userId } });
    if (!existing) {
      return res.status(404).json({ error: "Address not found" });
    }

    await prisma.address.delete({ where: { id: Number(id) } });

    
    if (existing.isDefault) {
      const fallback = await prisma.address.findFirst({
        where: { userId },
        orderBy: { createdAt: 'desc' }
      });
      if (fallback) {
        await prisma.address.update({
          where: { id: fallback.id },
          data: { isDefault: true }
        });
      }
    }

    res.status(200).json({ message: "Address deleted successfully" });
  } catch (error) {
    console.error("Delete Address Error:", error);
    res.status(500).json({ error: "Failed to delete address" });
  }
};

const setDefaultAddress = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    const existing = await prisma.address.findFirst({ where: { id: Number(id), userId } });
    if (!existing) {
      return res.status(404).json({ error: "Address not found" });
    }

    await prisma.address.updateMany({
      where: { userId },
      data: { isDefault: false }
    });

    await prisma.address.update({
      where: { id: Number(id) },
      data: { isDefault: true }
    });

    res.status(200).json({ message: "Default address updated" });
  } catch (error) {
    console.error("Set Default Address Error:", error);
    res.status(500).json({ error: "Failed to set default address" });
  }
};

const logout = async (req, res) => {
  try {
    if (req.user && req.user.sessionToken) {
      await prisma.userSession.updateMany({
        where: { sessionToken: req.user.sessionToken, isActive: true },
        data: { isActive: false, loggedOutAt: new Date() }
      });
    }
    res.status(200).json({ message: "Logged out successfully." });
  } catch (error) {
    console.error("Logout Error:", error);
    res.status(500).json({ error: "Failed to log out." });
  }
};

module.exports = { register, login, logout, getProfile, updateProfile, updateProfilePhoto, verifyOtp, resendOtp, forgotPassword, resetPassword, addAddress, updateAddress, deleteAddress, setDefaultAddress };
