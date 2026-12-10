const nodemailer = require("nodemailer");
const { formatOrderNumber, formatRefundNumber } = require("./orderNumberFormatter");
const { maskEmail } = require("./emailPrivacy");
const {
  escapeHtml,
  formatEmailPeso,
  parseEmailPaymentMethod,
  formatEmailItemSpecs,
  renderStatusBadge,
  renderKeyValueCard,
  renderCalloutBox,
  renderPrimaryButton,
  renderMobileEmailDocument
} = require("./mobileEmailLayout");

const smtpPort = parseInt(process.env.SMTP_PORT) || 587;
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: smtpPort,
  secure: smtpPort === 465,
  auth: {
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || ""
  },
  connectionTimeout: 8000
});

const extractCleanEmail = (input) => {
  if (!input) return "";
  const match = input.match(/<([^>]+)>/);
  return (match ? match[1] : input).trim();
};

const extractSenderName = (input, defaultName = "Mega Pacific Metal and Steel Corp") => {
  if (!input) return defaultName;
  const match = input.match(/^"?([^"<]+)"?\s*</);
  if (match && match[1].trim()) return match[1].trim();
  return defaultName;
};

const getBrevoApiKey = () => {
  const directKey = (process.env.BREVO_API_KEY || "").trim();
  if (directKey) return directKey;

  const passKey = (process.env.SMTP_PASS || "").trim();
  if (passKey.startsWith("xkeysib-")) return passKey;

  return null;
};

const checkBrevoKeyWarning = () => {
  const key = (process.env.BREVO_API_KEY || process.env.SMTP_PASS || "").trim();
  if (key.startsWith("xsmtpsib-")) {
    return "Detected Brevo SMTP key (starts with 'xsmtpsib-'). Brevo REST API requires a v3 API Key (starts with 'xkeysib-'). Please generate an API Key in Brevo under 'SMTP & API' > 'API Keys' tab.";
  }
  return null;
};

const isEmailConfigured = () => {
  return Boolean(
    getBrevoApiKey() ||
    process.env.RESEND_API_KEY ||
    (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
  );
};

const deliverMail = async (mailOptions) => {
  const brevoApiKey = getBrevoApiKey();
  const resendApiKey = (process.env.RESEND_API_KEY || "").trim();
  const isRender = process.env.RENDER === "true" || Boolean(process.env.RENDER_SERVICE_ID);

  const brevoWarning = checkBrevoKeyWarning();
  if (brevoWarning) {
    console.warn(`[EMAIL CONFIG WARNING] ${brevoWarning}`);
  }

  // Option 1: Brevo REST API (HTTPS - Works on Render and any cloud host)
  if (brevoApiKey) {
    const rawSender = process.env.SMTP_FROM || process.env.SMTP_USER || "noreply@megapacific.com";
    const senderEmail = extractCleanEmail(rawSender) || "noreply@megapacific.com";
    const senderName = extractSenderName(rawSender) || "Mega Pacific Metal and Steel Corp";

    console.log(`[EMAIL DISPATCH] Sending via Brevo REST API from: ${maskEmail(senderEmail)} to: ${maskEmail(mailOptions.to)}`);

    let res;
    try {
      res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "accept": "application/json",
          "api-key": brevoApiKey,
          "content-type": "application/json"
        },
        body: JSON.stringify({
          sender: { name: senderName, email: senderEmail },
          to: [{ email: mailOptions.to }],
          replyTo: { name: senderName, email: senderEmail },
          subject: mailOptions.subject,
          htmlContent: mailOptions.html,
          textContent: mailOptions.text
        })
      });
    } catch (networkError) {
      console.error(`[EMAIL BREVO NETWORK ERROR]`, networkError.message);
      throw new Error(`Failed to reach Brevo API: ${networkError.message}`);
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errorMsg = data.message || JSON.stringify(data);
      console.error(`[EMAIL BREVO ERROR ${res.status}]`, errorMsg);
      if (res.status === 400 && errorMsg.toLowerCase().includes("sender")) {
        throw new Error(`Brevo rejected sender email '${senderEmail}'. Make sure '${senderEmail}' is added and verified in your Brevo account (Senders & IP > Senders).`);
      }
      if (res.status === 401) {
        throw new Error(`Brevo API key unauthorized or invalid: ${errorMsg}`);
      }
      throw new Error(`Brevo API Error (${res.status}): ${errorMsg}`);
    }

    console.log(`[EMAIL BREVO SUCCESS] Message ID: ${data.messageId}`);
    return { success: true, messageId: data.messageId, provider: "brevo" };
  }


  if (resendApiKey) {
    const rawSender = process.env.SMTP_FROM || "Mega Pacific <onboarding@resend.dev>";
    console.log(`[EMAIL DISPATCH] Sending via Resend API from: ${maskEmail(extractCleanEmail(rawSender))} to: ${maskEmail(mailOptions.to)}`);

    let res;
    try {
      res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${resendApiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          from: rawSender,
          to: [mailOptions.to],
          subject: mailOptions.subject,
          html: mailOptions.html,
          text: mailOptions.text
        })
      });
    } catch (networkError) {
      console.error(`[EMAIL RESEND NETWORK ERROR]`, networkError.message);
      throw new Error(`Failed to reach Resend API: ${networkError.message}`);
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errorMsg = data.message || JSON.stringify(data);
      console.error(`[EMAIL RESEND ERROR ${res.status}]`, errorMsg);
      throw new Error(`Resend API Error (${res.status}): ${errorMsg}`);
    }

    console.log(`[EMAIL RESEND SUCCESS] Message ID: ${data.id}`);
    return { success: true, messageId: data.id, provider: "resend" };
  }


  if (isRender) {
    console.warn(`[EMAIL WARNING] Attempting direct SMTP on Render.com. Render blocks outbound ports 25, 465, and 587. If this times out, configure BREVO_API_KEY in Render environment variables.`);
  }

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`[EMAIL SMTP SUCCESS] Message ID: ${info.messageId}`);
    return { success: true, messageId: info.messageId, provider: "smtp" };
  } catch (smtpError) {
    console.error(`[EMAIL SMTP ERROR]`, smtpError.message);
    if (isRender || smtpError.code === "ETIMEDOUT" || smtpError.message.includes("timeout")) {
      throw new Error(`SMTP connection timed out. On cloud hosting (like Render.com), outbound SMTP ports 25, 465, and 587 are blocked. Please set BREVO_API_KEY in your Render environment variables to send emails via HTTP API.`);
    }
    throw smtpError;
  }
};

const getEmailDiagnostics = () => {
  const brevoApiKey = getBrevoApiKey();
  const resendApiKey = (process.env.RESEND_API_KEY || "").trim();
  const hasSmtp = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
  const isRender = process.env.RENDER === "true" || Boolean(process.env.RENDER_SERVICE_ID);
  const rawSender = process.env.SMTP_FROM || process.env.SMTP_USER || "";
  const senderEmail = extractCleanEmail(rawSender);
  const brevoWarning = checkBrevoKeyWarning();

  let provider = "none";
  if (brevoApiKey) provider = "brevo_api";
  else if (resendApiKey) provider = "resend_api";
  else if (hasSmtp) provider = "nodemailer_smtp";

  const warnings = [];
  if (brevoWarning) warnings.push(brevoWarning);
  if (provider === "nodemailer_smtp" && isRender) {
    warnings.push("Running on Render with direct SMTP. Render blocks ports 25/465/587! Set BREVO_API_KEY to send emails via HTTPS REST API.");
  }
  if (provider === "brevo_api" && (!senderEmail || senderEmail.includes("noreply@megapacific.com"))) {
    warnings.push(`Brevo sender email is '${senderEmail || 'empty'}'. Make sure this email is verified in Brevo > Senders & IP > Senders.`);
  }
  if (provider === "resend_api" && rawSender.includes("onboarding@resend.dev")) {
    warnings.push("Resend default sender onboarding@resend.dev can ONLY send to your own account email. Register a custom domain in Resend to send to customers.");
  }
  if (provider === "none") {
    warnings.push("No email service configured. OTPs and receipts will only be logged to server console.");
  }

  return {
    isConfigured: isEmailConfigured(),
    provider,
    isRender,
    senderEmail: senderEmail || "not_set",
    smtpHost: process.env.SMTP_HOST || "not_set",
    smtpUser: process.env.SMTP_USER || "not_set",
    hasBrevoKey: Boolean(brevoApiKey),
    hasResendKey: Boolean(resendApiKey),
    warnings
  };
};

const testEmailDispatch = async (targetEmail) => {
  const mailOptions = {
    from: `"Mega Pacific Test" <${process.env.SMTP_FROM || process.env.SMTP_USER || 'noreply@megapacific.com'}>`,
    to: targetEmail,
    subject: "Mega Pacific Email Service Health Check",
    text: "This is a test email from Mega Pacific to confirm that the email delivery service is operational.",
    html: "<p>This is a test email from Mega Pacific to confirm that the email delivery service is operational.</p>"
  };
  return await deliverMail(mailOptions);
};


const formatEmailOtpCode = (otp) => String(otp ?? '').replace(/^(REG|LOG)-/i, '');

const sendOtpEmail = async (email, otp) => {
  const displayOtp = formatEmailOtpCode(otp);
  console.log(`[OTP DISPATCH] [REGISTRATION] Recipient: ${maskEmail(email)} | OTP Code: ${displayOtp}`);

  if (!isEmailConfigured()) {
    console.log(`[EMAIL FALLBACK] Registration OTP for ${maskEmail(email)}: ${displayOtp} (valid 10m)`);
    return { success: true, message: "Logged to console (SMTP not configured)" };
  }

  const mailOptions = {
    from: `"Mega Pacific Metal and Steel Corp" <${process.env.SMTP_FROM || 'noreply@megapacific.com'}>`,
    to: email,
    subject: "Registration Verification OTP - Mega Pacific",
    text: `Your Registration One-Time Password (OTP) is: ${displayOtp}. This code expires in 10 minutes.`,
    html: renderMobileEmailDocument({
      title: "Registration Verification OTP - Mega Pacific",
      preheader: `Your Mega Pacific registration verification code is ${displayOtp}. Valid for 10 minutes.`,
      headerBg: "#3d5c22",
      headerGradient: "linear-gradient(135deg, #4f772d 0%, #3d5c22 100%)",
      headerTitle: "MEGA PACIFIC",
      headerSubtitle: "Account Registration Verification",
      headerSubtitleColor: "#d9f99d",
      bodyHtml: `
        ${renderStatusBadge({ label: "Verification Code", bgColor: "#ecfccb", textColor: "#3f6212", borderColor: "#bef264" })}
        <h2 class="mp-heading" style="margin: 0 0 8px 0; font-size: 19px; font-weight: 800; color: #0f172a; line-height: 1.3;">Complete Your Registration</h2>
        <p style="margin: 0 0 18px 0; font-size: 14px; color: #475569; line-height: 1.6;">
          Dear Customer, thank you for registering with Mega Pacific. Enter the one-time verification code below to activate your account:
        </p>
        <div class="mp-otp-code" style="font-size: 28px; font-weight: 800; color: #3d5c22; text-align: center; margin: 20px 0; letter-spacing: 6px; padding: 16px 12px; background-color: #f7fee7; border-radius: 10px; border: 1px solid #d9f99d; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;">
          ${escapeHtml(displayOtp)}
        </div>
        <p style="margin: 0; font-size: 13px; color: #64748b; line-height: 1.6;">
          This verification code is valid for <strong>10 minutes</strong>. For your security, please do not share this code with anyone.
        </p>
      `,
      footerSupportLine: ""
    })
  };

  try {
    const info = await deliverMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("Failed to send registration verification email:", error.message);
    throw error;
  }
};

const sendLoginOtpEmail = async (email, otp) => {
  const displayOtp = formatEmailOtpCode(otp);
  console.log(`[OTP DISPATCH] [LOGIN] Recipient: ${maskEmail(email)} | OTP Code: ${displayOtp}`);

  if (!isEmailConfigured()) {
    console.log(`[EMAIL FALLBACK] Login OTP for ${maskEmail(email)}: ${displayOtp} (valid 10m)`);
    return { success: true, message: "Logged to console (SMTP not configured)" };
  }

  const mailOptions = {
    from: `"Mega Pacific Metal and Steel Corp" <${process.env.SMTP_FROM || 'noreply@megapacific.com'}>`,
    to: email,
    subject: "Login Verification OTP - Mega Pacific",
    text: `Your Login Verification One-Time Password (OTP) is: ${displayOtp}. This code expires in 10 minutes.`,
    html: renderMobileEmailDocument({
      title: "Login Verification OTP - Mega Pacific",
      preheader: `Your Mega Pacific sign-in code is ${displayOtp}. Valid for 10 minutes.`,
      headerBg: "#1e3a8a",
      headerGradient: "linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 100%)",
      headerTitle: "MEGA PACIFIC",
      headerSubtitle: "Sign-In Security Verification",
      headerSubtitleColor: "#bfdbfe",
      bodyHtml: `
        ${renderStatusBadge({ label: "Login Verification", bgColor: "#dbeafe", textColor: "#1e40af", borderColor: "#bfdbfe" })}
        <h2 class="mp-heading" style="margin: 0 0 8px 0; font-size: 19px; font-weight: 800; color: #0f172a; line-height: 1.3;">Verify Your Sign-In</h2>
        <p style="margin: 0 0 18px 0; font-size: 14px; color: #475569; line-height: 1.6;">
          We received a sign-in attempt for your Mega Pacific account. Enter the one-time code below to continue:
        </p>
        <div class="mp-otp-code" style="font-size: 28px; font-weight: 800; color: #1e3a8a; text-align: center; margin: 20px 0; letter-spacing: 6px; padding: 16px 12px; background-color: #eff6ff; border-radius: 10px; border: 1px solid #bfdbfe; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;">
          ${escapeHtml(displayOtp)}
        </div>
        <p style="margin: 0; font-size: 13px; color: #64748b; line-height: 1.6;">
          This login code is valid for <strong>10 minutes</strong>. If you did not try to sign in, please update your password right away.
        </p>
      `,
      footerSupportLine: ""
    })
  };

  try {
    const info = await deliverMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("Failed to send login verification email:", error.message);
    throw error;
  }
};

const sendForgotPasswordEmail = async (email, otp) => {
  console.log(`[OTP DISPATCH] [PASSWORD_RESET] Recipient: ${maskEmail(email)} | OTP Code: ${otp}`);

  if (!isEmailConfigured()) {
    console.log(`[EMAIL FALLBACK] Password Reset OTP for ${maskEmail(email)}: ${otp} (valid 10m)`);
    return { success: true, message: "Logged to console (SMTP not configured)" };
  }

  const mailOptions = {
    from: `"Mega Pacific Metal and Steel Corp" <${process.env.SMTP_FROM || 'noreply@megapacific.com'}>`,
    to: email,
    subject: "Password Reset OTP - Mega Pacific",
    text: `Your Password Reset One-Time Password (OTP) is: ${otp}. This code expires in 10 minutes.`,
    html: renderMobileEmailDocument({
      title: "Password Reset OTP - Mega Pacific",
      preheader: `Your Mega Pacific password reset code is ${otp}. Valid for 10 minutes.`,
      headerBg: "#b45309",
      headerGradient: "linear-gradient(135deg, #d97706 0%, #b45309 100%)",
      headerTitle: "MEGA PACIFIC",
      headerSubtitle: "Password Reset Request",
      headerSubtitleColor: "#fef3c7",
      bodyHtml: `
        ${renderStatusBadge({ label: "Password Reset", bgColor: "#fef3c7", textColor: "#92400e", borderColor: "#fde68a" })}
        <h2 class="mp-heading" style="margin: 0 0 8px 0; font-size: 19px; font-weight: 800; color: #0f172a; line-height: 1.3;">Reset Your Password</h2>
        <p style="margin: 0 0 18px 0; font-size: 14px; color: #475569; line-height: 1.6;">
          We received a request to reset your Mega Pacific password. Enter the one-time code below to choose a new password:
        </p>
        <div class="mp-otp-code" style="font-size: 28px; font-weight: 800; color: #b45309; text-align: center; margin: 20px 0; letter-spacing: 6px; padding: 16px 12px; background-color: #fffbeb; border-radius: 10px; border: 1px solid #fde68a; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;">
          ${escapeHtml(otp)}
        </div>
        <p style="margin: 0; font-size: 13px; color: #64748b; line-height: 1.6;">
          This reset code is valid for <strong>10 minutes</strong>. If you did not request a password reset, you can safely ignore this email.
        </p>
      `,
      footerSupportLine: ""
    })
  };

  try {
    const info = await deliverMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("Failed to send password reset email:", error.message);
    throw error;
  }
};


// Format dates and times consistently in Philippine Standard Time (Asia/Manila)
const formatPhilippineDateTime = (dateInput) => {
  const dateObj = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(dateObj.getTime())) {
    return new Date().toLocaleString("en-US", {
      timeZone: "Asia/Manila",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    });
  }
  return dateObj.toLocaleString("en-US", {
    timeZone: "Asia/Manila",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });
};

const sendOrderReceiptEmail = async (email, order) => {
  if (!email) {
    console.warn("[EMAIL RECEIPT] No recipient email specified, skipping email.");
    return { success: false, message: "No email specified" };
  }

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const orderNum = formatOrderNumber(order.id);
  const orderDate = formatPhilippineDateTime(order.createdAt);

  const customerName = order.customerName || order.shippingName || (order.user?.customerProfile?.name) || (order.user?.name) || 'Valued Customer';
  const fulfillmentType = order.fulfillmentType || 'Delivery';
  const isPickup = fulfillmentType.toLowerCase() === 'pickup';
  const deliveryAddress = isPickup
    ? '379 Aguinaldo Highway Anabu 1-C, Imus City, Cavite (Store Pick-up)'
    : [order.shippingAddress, order.shippingCity, order.shippingProvince, order.shippingZipCode].filter(Boolean).join(', ') || 'N/A';

  const items = order.items || [];
  const itemsSubtotal = items.reduce((sum, item) => {
    const len = item.customLength ? parseFloat(item.customLength) : 1;
    const unitPrice = parseFloat(item.price || 0);
    return sum + (unitPrice * len * (item.quantity || 1));
  }, 0);
  const orderTotal = parseFloat(order.total) || itemsSubtotal;
  const actualShippingFee = isPickup ? 0 : Math.max(0, Math.round((orderTotal - itemsSubtotal) * 100) / 100);

  const isCOD50 = (order.paymentMode || '').includes('50%') || (order.paymentStatus || '').includes('50%');
  const isPaid = (order.paymentStatus || '').toLowerCase() === 'paid';

  const downpaymentAmount = isCOD50 ? (orderTotal * 0.5) : orderTotal;
  const balanceOnDelivery = isCOD50 ? (orderTotal * 0.5) : 0;

  let paymentBadgeHtml = '';
  if (isCOD50) {
    paymentBadgeHtml = renderStatusBadge({
      label: '50% Downpayment Paid',
      bgColor: '#dbeafe',
      textColor: '#1e40af',
      borderColor: '#bfdbfe'
    });
  } else if (isPaid) {
    paymentBadgeHtml = renderStatusBadge({
      label: 'Paid (Full Payment)',
      bgColor: '#dcfce7',
      textColor: '#15803d',
      borderColor: '#bbf7d0'
    });
  } else {
    paymentBadgeHtml = renderStatusBadge({
      label: 'Pending Payment',
      bgColor: '#fef9c3',
      textColor: '#854d0e',
      borderColor: '#fde047'
    });
  }

  const parsedPayment = parseEmailPaymentMethod(order.paymentMode, isPickup);

  // Mobile-first 2-column item rows keep item details readable and prevent peso totals from clipping
  const itemsHtml = items.map((item, idx) => {
    const prodName = item.product?.name || item.name || 'Roofing / Metal Product';
    const specs = formatEmailItemSpecs(item);
    const qty = item.quantity || 1;
    const len = item.customLength ? parseFloat(item.customLength) : 1;
    const unitPrice = parseFloat(item.price || 0);
    const effectiveUnitPrice = unitPrice * len;
    const lineTotal = formatEmailPeso(effectiveUnitPrice * qty);
    const qtyUnit = item.customLength ? (qty === 1 ? 'sheet' : 'sheets') : (qty === 1 ? 'pc' : 'pcs');
    const rateSummary = `${qty} ${qtyUnit} × ${formatEmailPeso(effectiveUnitPrice)}${item.customLength ? ` (${formatEmailPeso(unitPrice)}/m)` : ''}`;
    const isLast = idx === items.length - 1;

    return `
      <tr>
        <td style="padding: 12px 10px 12px 0; text-align: left; vertical-align: top; ${isLast ? '' : 'border-bottom: 1px solid #e2e8f0;'}">
          <div style="font-weight: 700; color: #0f172a; font-size: 14px; line-height: 1.35; word-break: break-word;">
            ${escapeHtml(prodName)}
          </div>
          ${specs ? `<div style="font-size: 12px; color: #64748b; margin-top: 3px; line-height: 1.4; word-break: break-word;">${escapeHtml(specs)}</div>` : ''}
          <div style="font-size: 12px; color: #475569; margin-top: 4px; font-weight: 600;">
            ${escapeHtml(rateSummary)}
          </div>
        </td>
        <td align="right" valign="top" style="padding: 12px 0 12px 8px; text-align: right; vertical-align: top; font-weight: 800; font-size: 14px; color: #0f172a; white-space: nowrap; ${isLast ? '' : 'border-bottom: 1px solid #e2e8f0;'}">
          ${lineTotal}
        </td>
      </tr>
    `;
  }).join('');

  const totalAmount = orderTotal.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  if (!isEmailConfigured()) {
    console.log(`\n======================================================`);
    console.log(`[EMAIL FALLBACK - Order Receipt]`);
    console.log(`To: ${maskEmail(email)}`);
    console.log(`Order: ${orderNum}`);
    console.log(`Total: ₱${totalAmount}`);
    console.log(`Payment: ${order.paymentMode} (${order.paymentStatus})`);
    console.log(`======================================================\n`);
    return { success: true, message: "Logged to console (SMTP not configured)" };
  }

  const metadataRows = [
    { label: 'Date Placed', value: escapeHtml(orderDate) },
    { label: 'Payment Plan', value: escapeHtml(parsedPayment.planLabel) },
    ...(parsedPayment.referenceId
      ? [{ label: parsedPayment.referenceLabel || 'Payment Reference', value: escapeHtml(parsedPayment.referenceId), monospace: true, valueSize: '13px', valueColor: '#334155' }]
      : []),
    { label: 'Delivery Method', value: isPickup ? 'Store / Plant Pick-up' : 'Truck Delivery' },
    { label: 'Contact Number', value: escapeHtml(order.shippingContactNumber || 'N/A') },
    { label: isPickup ? 'Pick-up Location' : 'Delivery Address', value: escapeHtml(deliveryAddress), bold: false, valueSize: '13px', valueColor: '#1e293b' }
  ];

  const paymentSummaryNoteHtml = isCOD50
    ? `Your 50% downpayment of <strong>${formatEmailPeso(downpaymentAmount)}</strong> has been received. Please prepare the remaining 50% cash balance of <strong>${formatEmailPeso(balanceOnDelivery)}</strong> to confirm full payment with Logistics ${isPickup ? 'when you pick up your order at our plant' : 'when your delivery arrives'}.`
    : `Your full payment of <strong>₱${totalAmount}</strong> ${isPickup ? '(with free store pick-up)' : `(including the ${formatEmailPeso(actualShippingFee)} truck delivery fee)`} has been received. No further payment is needed upon ${isPickup ? 'pick-up' : 'delivery'}.`;

  const bodyHtml = `
    ${paymentBadgeHtml}
    <h2 class="mp-heading" style="margin: 0 0 6px 0; font-size: 19px; font-weight: 800; color: #0f172a; line-height: 1.3; word-break: break-word;">
      Hi ${escapeHtml(customerName)},
    </h2>
    <p style="margin: 0 0 18px 0; font-size: 14px; color: #475569; line-height: 1.55;">
      ${isPaid ? 'Thank you for your payment! Your order has been placed successfully.' : 'Thank you for your order! We are processing your request.'}
    </p>

    ${renderKeyValueCard(metadataRows)}

    <div style="font-size: 12px; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.6px; margin: 4px 0 8px 0;">
      Order Summary
    </div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse; border-top: 2px solid #cbd5e1; border-bottom: 2px solid #e2e8f0; margin-bottom: 18px;">
      <tr>
        <th align="left" style="padding: 9px 10px 9px 0; font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700; border-bottom: 1px solid #cbd5e1;">Item &amp; Specs</th>
        <th align="right" style="padding: 9px 0 9px 8px; font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700; border-bottom: 1px solid #cbd5e1; white-space: nowrap;">Amount</th>
      </tr>
      ${itemsHtml}
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse; margin-bottom: 18px;">
      <tr>
        <td align="left" style="padding: 5px 8px 5px 0; font-size: 13px; color: #64748b;">Subtotal</td>
        <td align="right" style="padding: 5px 0; font-size: 13px; font-weight: 700; color: #0f172a; white-space: nowrap;">${formatEmailPeso(itemsSubtotal)}</td>
      </tr>
      <tr>
        <td align="left" style="padding: 5px 8px 10px 0; font-size: 13px; color: #64748b;">${isPickup ? 'Store Pick-up Fee' : 'Truck Delivery Fee'}</td>
        <td align="right" style="padding: 5px 0 10px 0; font-size: 13px; font-weight: 700; color: ${isPickup ? '#16a34a' : '#0f172a'}; white-space: nowrap;">${isPickup ? 'FREE (₱0.00)' : formatEmailPeso(actualShippingFee)}</td>
      </tr>
      <tr>
        <td align="left" style="padding: 10px 8px 10px 0; border-top: 1px solid #e2e8f0; font-size: 15px; font-weight: 800; color: #0f172a;">Total Amount</td>
        <td align="right" style="padding: 10px 0; border-top: 1px solid #e2e8f0; font-size: 16px; font-weight: 900; color: #0f172a; white-space: nowrap;">₱${totalAmount}</td>
      </tr>
      ${isCOD50 ? `
        <tr>
          <td colspan="2" style="padding-top: 6px; padding-bottom: 6px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse; background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px;">
              <tr>
                <td align="left" style="padding: 9px 12px; font-size: 13px; font-weight: 700; color: #166534;">50% Downpayment Paid</td>
                <td align="right" style="padding: 9px 12px; font-size: 13px; font-weight: 800; color: #166534; white-space: nowrap;">${formatEmailPeso(downpaymentAmount)}</td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td colspan="2">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse; background-color: #fff7ed; border: 1px solid #fed7aa; border-radius: 6px;">
              <tr>
                <td align="left" style="padding: 9px 12px; font-size: 13px; font-weight: 700; color: #9a3412;">${isPickup ? 'Balance Due at Pick-up (50%)' : 'Balance Due on Delivery (50%)'}</td>
                <td align="right" style="padding: 9px 12px; font-size: 13px; font-weight: 800; color: #9a3412; white-space: nowrap;">${formatEmailPeso(balanceOnDelivery)}</td>
              </tr>
            </table>
          </td>
        </tr>
      ` : `
        <tr>
          <td colspan="2" style="padding-top: 6px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse; background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px;">
              <tr>
                <td align="left" style="padding: 9px 12px; font-size: 14px; font-weight: 800; color: #1e3a8a;">Total Paid</td>
                <td align="right" style="padding: 9px 12px; font-size: 15px; font-weight: 900; color: #1e3a8a; white-space: nowrap;">₱${totalAmount}</td>
              </tr>
            </table>
          </td>
        </tr>
      `}
    </table>

    ${renderCalloutBox({
      title: isCOD50
        ? `Pending 50% Payment (${isPickup ? 'Store Pick-up' : 'Cash on Delivery'})`
        : 'Full Payment Completed',
      bodyHtml: paymentSummaryNoteHtml,
      bgColor: '#eff6ff',
      borderColor: '#3b82f6',
      titleColor: '#1e40af',
      textColor: '#1e3a8a'
    })}

    ${renderPrimaryButton({
      href: `${frontendUrl}/order/${order.id}`,
      label: `Track Order ${orderNum}`,
      bgColor: '#1e3a8a'
    })}
  `;

  const mailOptions = {
    from: `"Mega Pacific Metal and Steel Corp" <${process.env.SMTP_FROM || 'noreply@megapacific.com'}>`,
    to: email,
    subject: `Order Receipt & Confirmation ${orderNum} - Mega Pacific`,
    text: `Thank you for your order! Your receipt for order ${orderNum} is ready. Total: ₱${totalAmount}. Payment Method: ${parsedPayment.planLabel}. Status: ${order.paymentStatus}.`,
    html: renderMobileEmailDocument({
      title: `Order Receipt ${orderNum} - Mega Pacific`,
      preheader: `Official receipt for Order ${orderNum} — Total ₱${totalAmount}.`,
      headerBg: '#1e3a8a',
      headerGradient: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%)',
      headerTitle: 'MEGA PACIFIC',
      headerSubtitle: 'Metal and Steel Corporation',
      headerSubtitleColor: '#93c5fd',
      headerBadgeLabel: 'Official Receipt',
      headerBadgeValue: escapeHtml(orderNum),
      bodyHtml
    })
  };

  try {
    const info = await deliverMail(mailOptions);
    console.log(`[EMAIL RECEIPT SUCCESS] Sent order receipt for ${orderNum} to ${maskEmail(email)} (Message ID: ${info.messageId})`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[EMAIL RECEIPT ERROR] Failed to send receipt for ${orderNum} to ${maskEmail(email)}:`, error.message);
    return { success: false, error: error.message };
  }
};


const sendReadyForPickupEmail = async (email, order) => {
  if (!email) {
    console.warn("[EMAIL PICKUP] No recipient email specified, skipping email.");
    return { success: false, message: "No email specified" };
  }

  const orderNum = formatOrderNumber(order.id);
  const customerName = order.customerName || order.shippingName || (order.user?.name) || 'Valued Customer';
  const items = order.items || [];

  const itemsListHtml = items.map((item, idx) => {
    const prodName = item.product?.name || item.productName || 'Roofing Sheet / Product';
    const spec = formatEmailItemSpecs(item);
    const qty = item.quantity || 1;
    const unitLabel = item.customLength ? (qty === 1 ? 'sheet' : 'sheets') : (qty === 1 ? 'pc' : 'pcs');
    const isLast = idx === items.length - 1;
    return `
      <tr>
        <td style="padding: 10px 8px 10px 0; ${isLast ? '' : 'border-bottom: 1px solid #e2e8f0;'}">
          <div style="font-weight: 700; color: #0f172a; font-size: 14px; line-height: 1.35;">${escapeHtml(prodName)}</div>
          ${spec ? `<div style="font-size: 12px; color: #64748b; margin-top: 2px; line-height: 1.4;">${escapeHtml(spec)}</div>` : ''}
        </td>
        <td align="right" valign="top" style="padding: 10px 0 10px 8px; font-weight: 700; color: #047857; font-size: 13px; white-space: nowrap; ${isLast ? '' : 'border-bottom: 1px solid #e2e8f0;'}">
          × ${qty} ${unitLabel}
        </td>
      </tr>
    `;
  }).join('');

  if (!isEmailConfigured()) {
    console.log(`[EMAIL FALLBACK - Order Ready for Pick-up]`);
    console.log(`To: ${maskEmail(email)}`);
    console.log(`Order: ${orderNum}`);
    console.log(`Customer: ${customerName}`);
    console.log(`Plant: Mega Pacific Metal and Steel — Imus / Cavite Main Branch`);
    console.log(`Operating Hours: Monday to Saturday, 8:00 AM – 5:00 PM`);
    return { success: true, message: "Logged to console (SMTP not configured)" };
  }

  const bodyHtml = `
    ${renderStatusBadge({ label: 'Ready for Pick-up', bgColor: '#dcfce7', textColor: '#166534', borderColor: '#bbf7d0' })}
    <h2 class="mp-heading" style="margin: 0 0 8px 0; font-size: 19px; font-weight: 800; color: #0f172a; line-height: 1.3;">Your Order is Ready for Pick-up!</h2>
    <p style="margin: 0 0 18px 0; font-size: 14px; color: #475569; line-height: 1.6;">
      Hello <strong>${escapeHtml(customerName)}</strong>, our warehouse team has prepared and inspected your roofing order. Your materials are now ready at our plant pick-up counter.
    </p>

    ${renderKeyValueCard([
      { label: 'Order Reference', value: escapeHtml(orderNum) },
      { label: 'Pick-up Location', value: '379 Aguinaldo Highway Anabu 1-C, Imus City, Cavite', subtext: 'Imus / Cavite Main Branch', valueColor: '#047857' },
      { label: 'Operating Schedule', value: 'Monday – Saturday, 8:00 AM – 5:00 PM' },
      { label: 'Plant Pick-up Hotline', value: '(046) 471-2345 / 0917-123-4567', valueColor: '#0284c7' }
    ])}

    ${items.length > 0 ? `
      <div style="font-size: 12px; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.6px; margin: 0 0 8px 0;">
        Items Ready for Pick-up
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse; border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; margin-bottom: 18px;">
        ${itemsListHtml}
      </table>
    ` : ''}

    ${renderCalloutBox({
      title: 'What to Bring for Pick-up',
      bodyHtml: `1. <strong>Valid Government ID</strong> (or authorization letter if sending a driver)<br>2. <strong>Order Number (${escapeHtml(orderNum)})</strong> to show at our pick-up counter`,
      bgColor: '#fefce8',
      borderColor: '#ca8a04',
      titleColor: '#854d0e',
      textColor: '#713f12'
    })}

    ${renderPrimaryButton({
      href: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/order/${order.id}`,
      label: `View Pick-up Details (${orderNum})`,
      bgColor: '#15803d'
    })}
  `;

  const mailOptions = {
    from: `"Mega Pacific Logistics" <${process.env.SMTP_FROM || 'noreply@megapacific.com'}>`,
    to: email,
    subject: `[Ready for Pick-up] Order ${orderNum} is Ready at Mega Pacific Plant`,
    text: `Good news ${customerName}! Your order ${orderNum} is now ready for pick-up at Mega Pacific Roofing Plant (Imus, Cavite). Operating hours: Monday to Saturday, 8:00 AM - 5:00 PM. Please bring your Order Receipt.`,
    html: renderMobileEmailDocument({
      title: `Order Ready for Pick-up ${orderNum}`,
      preheader: `Your order ${orderNum} is now ready for pick-up at Mega Pacific Imus Plant.`,
      headerBg: '#166534',
      headerGradient: 'linear-gradient(135deg, #166534 0%, #15803d 100%)',
      headerTitle: 'MEGA PACIFIC',
      headerSubtitle: 'Logistics & Pick-up Update',
      headerSubtitleColor: '#bbf7d0',
      headerBadgeLabel: 'Order',
      headerBadgeValue: escapeHtml(orderNum),
      bodyHtml
    })
  };

  try {
    const info = await deliverMail(mailOptions);
    console.log(`[EMAIL PICKUP SUCCESS] Sent ready for pickup alert for ${orderNum} to ${maskEmail(email)}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[EMAIL PICKUP ERROR] Failed to send pickup email for ${orderNum}:`, error.message);
    return { success: false, error: error.message };
  }
};

const sendRefundNotificationEmail = async (email, { order, refund, refundBreakdown = null, transactionReference, notes, processedAt, customerName }) => {
  if (!email) {
    console.warn("[EMAIL REFUND] No recipient email specified, skipping email.");
    return { success: false, message: "No email specified" };
  }

  const orderNum = formatOrderNumber(order?.id || refund?.orderId);
  const refundNum = formatRefundNumber(refund?.id);
  const name = customerName || order?.customerName || order?.shippingName || 'Valued Customer';
  const refundAmountNum = Number(refund?.amount || 0);
  const refundAmount = refundAmountNum.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const rawPaymentMethod = refund?.paymentMethod || order?.paymentMode || 'Original Payment Method';
  const parsedMethod = parseEmailPaymentMethod(rawPaymentMethod, String(order?.fulfillmentType || '').toLowerCase() === 'pickup');
  const refNo = transactionReference || refund?.transactionReference || 'N/A';
  const formattedDate = formatPhilippineDateTime(processedAt || Date.now());
  const feeDeducted = Number(refundBreakdown?.gatewayFeeDeducted || 0);
  const grossPaid = Number(refundBreakdown?.grossPaidAmount || 0);

  if (!isEmailConfigured()) {
    console.log(`\n[EMAIL FALLBACK - Customer Payment Refunded]`);
    console.log(`To: ${maskEmail(email)}`);
    console.log(`Customer: ${name}`);
    console.log(`Order: ${orderNum}`);
    console.log(`Refund Reference: ${refundNum}`);
    console.log(`Amount: ₱${refundAmount}`);
    console.log(`Method Returned: ${parsedMethod.planLabel}`);
    console.log(`Transaction Reference: ${refNo}`);
    console.log(`Processed At: ${formattedDate}`);
    if (notes) console.log(`Notes: ${notes}`);
    console.log(`======================================================\n`);
    return { success: true, message: "Logged to console (SMTP not configured)" };
  }

  const refundDetailRows = [
    ...(feeDeducted > 0 && grossPaid > 0
      ? [
          { label: 'Amount Paid (Gross)', value: formatEmailPeso(grossPaid), valueColor: '#334155' },
          { label: 'Less Non-Refundable PayPal Fee', value: `-${formatEmailPeso(feeDeducted)}`, valueColor: '#dc2626' }
        ]
      : []),
    {
      label: feeDeducted > 0 ? 'Net Refund Returned' : 'Refund Amount Returned',
      value: `₱${refundAmount}`,
      valueSize: '18px',
      valueColor: '#047857'
    },
    { label: 'Order Number', value: escapeHtml(orderNum) },
    { label: 'Refund Reference ID', value: escapeHtml(refundNum), valueColor: '#0284c7' },
    { label: 'Returned Via', value: escapeHtml(parsedMethod.planLabel) },
    { label: 'Transaction Reference', value: escapeHtml(refNo), monospace: true, valueSize: '13px', valueColor: '#334155' },
    { label: 'Processed Date', value: escapeHtml(formattedDate), bold: false, valueColor: '#475569' }
  ];

  const bodyHtml = `
    ${renderStatusBadge({ label: 'Payment Refund Completed', bgColor: '#ecfdf5', textColor: '#047857', borderColor: '#a7f3d0' })}
    <h2 class="mp-heading" style="margin: 0 0 8px 0; font-size: 19px; font-weight: 800; color: #0f172a; line-height: 1.3;">Your Refund Has Been Processed</h2>
    <p style="margin: 0 0 18px 0; font-size: 14px; color: #475569; line-height: 1.6;">
      Dear <strong>${escapeHtml(name)}</strong>, our Finance team has completed your refund for Order <strong>${escapeHtml(orderNum)}</strong>.${feeDeducted > 0 ? ` PayPal's non-refundable processing fee (${formatEmailPeso(feeDeducted)}) was deducted so your refund matches the exact net payment received.` : ' The funds have been returned to your original payment account.'}
    </p>

    ${renderKeyValueCard(refundDetailRows)}

    ${notes ? renderCalloutBox({
      title: 'Finance Processing Note',
      bodyHtml: escapeHtml(notes),
      bgColor: '#f1f5f9',
      borderColor: '#3b82f6',
      titleColor: '#1d4ed8',
      textColor: '#334155'
    }) : ''}

    ${renderCalloutBox({
      title: 'Expected Posting Times',
      bodyHtml: '• <strong>PayPal</strong>: Usually reflects within minutes or up to 3–5 business days for card-funded PayPal payments.<br>• <strong>GCash</strong>: Typically reflects immediately or within 1 to 2 hours.<br>• <strong>Bank / Card</strong>: Depending on your issuing bank, credits post within 1 to 3 banking days.',
      bgColor: '#fefce8',
      borderColor: '#eab308',
      titleColor: '#854d0e',
      textColor: '#713f12'
    })}

    ${renderPrimaryButton({
      href: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/orders`,
      label: 'View My Orders',
      bgColor: '#047857'
    })}
  `;

  const mailOptions = {
    from: `"Mega Pacific Finance" <${process.env.SMTP_FROM || 'noreply@megapacific.com'}>`,
    to: email,
    subject: `[Refund Processed] ₱${refundAmount} Returned for Order ${orderNum}`,
    text: `Hello ${name}, your refund for order ${orderNum} has been processed by our Finance Department. Net Refund Returned: ₱${refundAmount}.${feeDeducted > 0 ? ` (Gross paid: ${formatEmailPeso(grossPaid)}, less non-refundable PayPal fee: ${formatEmailPeso(feeDeducted)}).` : ''} Returned to: ${parsedMethod.planLabel}. Transaction Reference: ${refNo}. Thank you for your patience.`,
    html: renderMobileEmailDocument({
      title: `Payment Refund Processed - ${orderNum}`,
      preheader: `Your refund of ₱${refundAmount} for Order ${orderNum} has been completed.`,
      headerBg: '#047857',
      headerGradient: 'linear-gradient(135deg, #047857 0%, #065f46 100%)',
      headerTitle: 'MEGA PACIFIC',
      headerSubtitle: 'Finance Department',
      headerSubtitleColor: '#a7f3d0',
      headerBadgeLabel: 'Refund',
      headerBadgeValue: escapeHtml(refundNum),
      bodyHtml,
      footerSupportLine: 'For billing inquiries, contact us at <strong style="color: #475569;">finance@megapacific.com</strong> or call <strong style="color: #475569;">(046) 471-2345</strong>.'
    })
  };

  try {
    const info = await deliverMail(mailOptions);
    console.log(`[EMAIL REFUND SUCCESS] Sent refund receipt for ${orderNum} (${refundNum}) to ${maskEmail(email)}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[EMAIL REFUND ERROR] Failed to send refund receipt for ${orderNum}:`, error.message);
    return { success: false, error: error.message };
  }
};

// Send an email alert when a customer order is out for delivery
const sendOutForDeliveryEmail = async (email, order) => {
  if (!email) {
    return { success: false, message: "No email specified" };
  }

  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
  const orderNum = formatOrderNumber(order?.id);
  const customerName = order?.customerName || order?.shippingName || order?.user?.customerProfile?.name || "Valued Customer";
  const deliveryAddress = [order?.shippingAddress, order?.shippingCity, order?.shippingProvince, order?.shippingZipCode]
    .filter(Boolean)
    .join(", ") || "Your registered delivery address";
  const isPending50 = String(order?.paymentStatus || "").toLowerCase().includes("50%") ||
    (String(order?.paymentMode || "").toLowerCase().includes("50%") && String(order?.paymentStatus || "").toLowerCase() !== "paid");
  const balanceDue = isPending50 ? Math.round((Number(order?.total || 0) * 0.5) * 100) / 100 : 0;

  if (!isEmailConfigured()) {
    console.log(`[EMAIL FALLBACK - Out for Delivery] To: ${maskEmail(email)} | Order: ${orderNum}`);
    return { success: true, message: "Logged to console (SMTP not configured)" };
  }

  const bodyHtml = `
    ${renderStatusBadge({ label: "Out for Delivery", bgColor: "#dbeafe", textColor: "#1d4ed8", borderColor: "#bfdbfe" })}
    <h2 class="mp-heading" style="margin: 0 0 8px 0; font-size: 19px; font-weight: 800; color: #0f172a; line-height: 1.3;">Your Order ${escapeHtml(orderNum)} is On the Way!</h2>
    <p style="margin: 0 0 18px 0; font-size: 14px; color: #475569; line-height: 1.6;">
      Hello <strong>${escapeHtml(customerName)}</strong>, our delivery truck has left our plant and is now heading to your delivery location.
    </p>

    ${renderKeyValueCard([
      { label: "Order Reference", value: escapeHtml(orderNum) },
      { label: "Delivery Destination", value: escapeHtml(deliveryAddress), bold: false, valueSize: "13px", valueColor: "#1e293b" }
    ])}

    ${isPending50 ? renderCalloutBox({
      title: `Pending 50% Balance Due Upon Arrival: ${formatEmailPeso(balanceDue)}`,
      bodyHtml: "Please prepare this remaining 50% cash balance so our Logistics team can confirm your full payment.",
      bgColor: "#fff7ed",
      borderColor: "#f59e0b",
      titleColor: "#b45309",
      textColor: "#78350f"
    }) : ""}

    ${renderPrimaryButton({
      href: `${frontendUrl}/order/${order.id}`,
      label: `Track Order ${orderNum}`,
      bgColor: "#2563eb"
    })}
  `;

  const mailOptions = {
    from: `"Mega Pacific Logistics" <${process.env.SMTP_FROM || "noreply@megapacific.com"}>`,
    to: email,
    subject: `[Out for Delivery] Order ${orderNum} is On Its Way!`,
    text: `Hello ${customerName}, your Mega Pacific order ${orderNum} is now out for delivery to ${deliveryAddress}.${isPending50 ? ` Please prepare your remaining 50% balance of ${formatEmailPeso(balanceDue)} for Logistics confirmation.` : ""}`,
    html: renderMobileEmailDocument({
      title: `Out for Delivery - ${orderNum}`,
      preheader: `Order ${orderNum} is out for delivery to your location.`,
      headerBg: "#1d4ed8",
      headerGradient: "linear-gradient(135deg, #1d4ed8 0%, #1e40af 100%)",
      headerTitle: "MEGA PACIFIC",
      headerSubtitle: "Delivery Update",
      headerSubtitleColor: "#bfdbfe",
      headerBadgeLabel: "Order",
      headerBadgeValue: escapeHtml(orderNum),
      bodyHtml
    })
  };

  try {
    const info = await deliverMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[EMAIL OUT FOR DELIVERY ERROR] ${orderNum}:`, error.message);
    return { success: false, error: error.message };
  }
};

// Send an email alert when a customer order is delivered or picked up and completed
const sendOrderDeliveredEmail = async (email, order) => {
  if (!email) {
    return { success: false, message: "No email specified" };
  }

  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
  const orderNum = formatOrderNumber(order?.id);
  const customerName = order?.customerName || order?.shippingName || order?.user?.customerProfile?.name || "Valued Customer";
  const isPickup = String(order?.fulfillmentType || "").toLowerCase() === "pickup";
  const totalFormatted = Number(order?.total || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const confirmedAtText = formatPhilippineDateTime(order?.balanceConfirmedAt || new Date());

  if (!isEmailConfigured()) {
    console.log(`[EMAIL FALLBACK - Order Completed/Delivered] To: ${maskEmail(email)} | Order: ${orderNum}`);
    return { success: true, message: "Logged to console (SMTP not configured)" };
  }

  const bodyHtml = `
    ${renderStatusBadge({
      label: isPickup ? "Picked Up & Paid" : "Delivered & Paid",
      bgColor: "#dcfce7",
      textColor: "#15803d",
      borderColor: "#bbf7d0"
    })}
    <h2 class="mp-heading" style="margin: 0 0 8px 0; font-size: 19px; font-weight: 800; color: #0f172a; line-height: 1.3;">Order ${escapeHtml(orderNum)} Completed!</h2>
    <p style="margin: 0 0 18px 0; font-size: 14px; color: #475569; line-height: 1.6;">
      Hello <strong>${escapeHtml(customerName)}</strong>, your order has been ${isPickup ? "picked up at our plant" : "successfully delivered"} and marked as fully paid.
    </p>

    ${renderKeyValueCard([
      { label: "Total Order Amount", value: `₱${totalFormatted}`, valueSize: "16px", valueColor: "#15803d" },
      { label: "Payment Status", value: "Paid (Full Payment Confirmed)" },
      { label: "Completed Time", value: escapeHtml(confirmedAtText), bold: false, valueColor: "#475569" }
    ])}

    ${renderPrimaryButton({
      href: `${frontendUrl}/order/${order.id}`,
      label: "View Order & Leave a Review",
      bgColor: "#16a34a"
    })}
  `;

  const mailOptions = {
    from: `"Mega Pacific Logistics" <${process.env.SMTP_FROM || "noreply@megapacific.com"}>`,
    to: email,
    subject: `[${isPickup ? "Picked Up" : "Delivered"}] Order ${orderNum} Completed & Full Payment Confirmed`,
    text: `Hello ${customerName}, your order ${orderNum} has been ${isPickup ? "picked up" : "delivered"} on ${confirmedAtText}. Full payment of ₱${totalFormatted} is confirmed. Thank you for choosing Mega Pacific!`,
    html: renderMobileEmailDocument({
      title: `Order Completed - ${orderNum}`,
      preheader: `Order ${orderNum} is completed and full payment of ₱${totalFormatted} is confirmed.`,
      headerBg: "#16a34a",
      headerGradient: "linear-gradient(135deg, #16a34a 0%, #15803d 100%)",
      headerTitle: "MEGA PACIFIC",
      headerSubtitle: "Order Completion Confirmation",
      headerSubtitleColor: "#bbf7d0",
      headerBadgeLabel: "Order",
      headerBadgeValue: escapeHtml(orderNum),
      bodyHtml
    })
  };

  try {
    const info = await deliverMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[EMAIL DELIVERED ERROR] ${orderNum}:`, error.message);
    return { success: false, error: error.message };
  }
};

// Send an email alert when a customer order is rejected by Sales
const sendOrderRejectedEmail = async (email, order, { reason, refundableAmount, refundBreakdown = null } = {}) => {
  if (!email) {
    return { success: false, message: "No email specified" };
  }

  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
  const orderNum = formatOrderNumber(order?.id);
  const customerName = order?.customerName || order?.shippingName || order?.user?.customerProfile?.name || "Valued Customer";
  const refundNumVal = Number(refundableAmount || 0);
  const feeDeducted = Number(refundBreakdown?.gatewayFeeDeducted || 0);
  const grossPaid = Number(refundBreakdown?.grossPaidAmount || 0);
  const refundText = refundNumVal > 0
    ? feeDeducted > 0
      ? `Your net refund of ${formatEmailPeso(refundNumVal)} (after deducting PayPal's non-refundable ${formatEmailPeso(feeDeducted)} processing fee) has been forwarded to our Finance team.`
      : `Your paid amount of ${formatEmailPeso(refundNumVal)} has been forwarded to our Finance team for refund.`
    : "No charge was collected for this order.";

  if (!isEmailConfigured()) {
    console.log(`[EMAIL FALLBACK - Order Rejected] To: ${maskEmail(email)} | Order: ${orderNum}`);
    return { success: true, message: "Logged to console (SMTP not configured)" };
  }

  const bodyHtml = `
    ${renderStatusBadge({ label: "Order Rejected", bgColor: "#fee2e2", textColor: "#b91c1c", borderColor: "#fecaca" })}
    <h2 class="mp-heading" style="margin: 0 0 8px 0; font-size: 19px; font-weight: 800; color: #0f172a; line-height: 1.3;">Order ${escapeHtml(orderNum)} Could Not Be Processed</h2>
    <p style="margin: 0 0 16px 0; font-size: 14px; color: #475569; line-height: 1.6;">
      Hello <strong>${escapeHtml(customerName)}</strong>, your order <strong>${escapeHtml(orderNum)}</strong> was rejected by our Sales team.
    </p>

    ${reason ? renderCalloutBox({
      title: "Reason",
      bodyHtml: escapeHtml(reason),
      bgColor: "#fef2f2",
      borderColor: "#dc2626",
      titleColor: "#991b1b",
      textColor: "#7f1d1d"
    }) : ""}

    ${refundNumVal > 0 && feeDeducted > 0 && grossPaid > 0 ? renderKeyValueCard([
      { label: "Amount Paid (Gross)", value: formatEmailPeso(grossPaid), valueColor: "#334155" },
      { label: "Less Non-Refundable PayPal Fee", value: `-${formatEmailPeso(feeDeducted)}`, valueColor: "#dc2626" },
      { label: "Net Refund Forwarded to Finance", value: formatEmailPeso(refundNumVal), valueSize: "16px", valueColor: "#047857" }
    ]) : ""}

    <p style="margin: 0 0 8px 0; font-size: 13px; color: #334155; line-height: 1.6;">
      ${escapeHtml(refundText)}
    </p>

    ${renderPrimaryButton({
      href: `${frontendUrl}/order/${order.id}`,
      label: "View Order Details",
      bgColor: "#334155"
    })}
  `;

  const mailOptions = {
    from: `"Mega Pacific Sales" <${process.env.SMTP_FROM || "noreply@megapacific.com"}>`,
    to: email,
    subject: `[Order Rejected] Update on Order ${orderNum} - Mega Pacific`,
    text: `Hello ${customerName}, we are sorry to inform you that your order ${orderNum} was rejected.${reason ? ` Reason: ${reason}.` : ""} ${refundText}`,
    html: renderMobileEmailDocument({
      title: `Order Rejected - ${orderNum}`,
      preheader: `Update on Order ${orderNum} from Mega Pacific Sales.`,
      headerBg: "#dc2626",
      headerGradient: "linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)",
      headerTitle: "MEGA PACIFIC",
      headerSubtitle: "Order Status Update",
      headerSubtitleColor: "#fecaca",
      headerBadgeLabel: "Order",
      headerBadgeValue: escapeHtml(orderNum),
      bodyHtml
    })
  };

  try {
    const info = await deliverMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[EMAIL REJECTED ERROR] ${orderNum}:`, error.message);
    return { success: false, error: error.message };
  }
};

// Send confirmation email to customer when their account deletion request is received
const sendAccountDeletionRequestedEmail = async (email, { customerName, reason, submittedAt } = {}) => {
  if (!email) {
    return { success: false, message: "No email specified" };
  }

  const name = customerName || "Valued Customer";
  const formattedDate = formatPhilippineDateTime(submittedAt || Date.now());

  if (!isEmailConfigured()) {
    console.log(`[EMAIL FALLBACK - Account Deletion Requested] To: ${maskEmail(email)} | Customer: ${name} | Date: ${formattedDate}`);
    return { success: true, message: "Logged to console (SMTP not configured)" };
  }

  const bodyHtml = `
    ${renderStatusBadge({ label: "Deletion Request Received", bgColor: "#fef3c7", textColor: "#92400e", borderColor: "#fde68a" })}
    <h2 class="mp-heading" style="margin: 0 0 8px 0; font-size: 19px; font-weight: 800; color: #0f172a; line-height: 1.3;">We Received Your Account Deletion Request</h2>
    <p style="margin: 0 0 16px 0; font-size: 14px; color: #475569; line-height: 1.6;">
      Hello <strong>${escapeHtml(name)}</strong>, your request to delete your Mega Pacific customer account has been submitted on <strong>${escapeHtml(formattedDate)}</strong> and is now waiting for Administrator review.
    </p>

    ${reason ? renderCalloutBox({
      title: "Your Reason",
      bodyHtml: escapeHtml(reason),
      bgColor: "#f8fafc",
      borderColor: "#64748b",
      titleColor: "#334155",
      textColor: "#334155"
    }) : ""}

    <p style="margin: 0; font-size: 13px; color: #475569; line-height: 1.6;">
      If you did not make this request or changed your mind, you can sign in and cancel the request from your <strong>My Profile</strong> page before an Administrator approves it.
    </p>
  `;

  const mailOptions = {
    from: `"Mega Pacific Support" <${process.env.SMTP_FROM || "noreply@megapacific.com"}>`,
    to: email,
    subject: "[Account Deletion Request Received] Mega Pacific Metal & Steel",
    text: `Hello ${name}, we have received your request to delete your Mega Pacific customer account on ${formattedDate}. An Administrator will review your request shortly. If you change your mind, you can cancel your request anytime from your Profile page before it is approved.`,
    html: renderMobileEmailDocument({
      title: "Account Deletion Request Received",
      preheader: "We received your Mega Pacific account deletion request.",
      headerBg: "#1e3a8a",
      headerGradient: "linear-gradient(135deg, #1e3a8a 0%, #172554 100%)",
      headerTitle: "MEGA PACIFIC",
      headerSubtitle: "Account Management Notice",
      headerSubtitleColor: "#bfdbfe",
      bodyHtml
    })
  };

  try {
    const info = await deliverMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("[EMAIL ACCOUNT DELETION REQUESTED ERROR]:", error.message);
    return { success: false, error: error.message };
  }
};

// Send confirmation email to customer when Admin approves their account deletion
const sendAccountDeletionApprovedEmail = async (email, { customerName, approvedAt, adminNotes } = {}) => {
  if (!email) {
    return { success: false, message: "No email specified" };
  }

  const name = customerName || "Valued Customer";
  const formattedDate = formatPhilippineDateTime(approvedAt || Date.now());

  if (!isEmailConfigured()) {
    console.log(`[EMAIL FALLBACK - Account Deletion Approved] To: ${maskEmail(email)} | Customer: ${name} | Date: ${formattedDate}`);
    return { success: true, message: "Logged to console (SMTP not configured)" };
  }

  const bodyHtml = `
    ${renderStatusBadge({ label: "Account Deleted", bgColor: "#fee2e2", textColor: "#b91c1c", borderColor: "#fecaca" })}
    <h2 class="mp-heading" style="margin: 0 0 8px 0; font-size: 19px; font-weight: 800; color: #0f172a; line-height: 1.3;">Your Account Deletion Request Was Approved</h2>
    <p style="margin: 0 0 16px 0; font-size: 14px; color: #475569; line-height: 1.6;">
      Hello <strong>${escapeHtml(name)}</strong>, our Administrator approved your account deletion request on <strong>${escapeHtml(formattedDate)}</strong>. Your customer account has been deleted and signed out.
    </p>

    ${adminNotes ? renderCalloutBox({
      title: "Administrator Note",
      bodyHtml: escapeHtml(adminNotes),
      bgColor: "#f8fafc",
      borderColor: "#334155",
      titleColor: "#0f172a",
      textColor: "#334155"
    }) : ""}

    <p style="margin: 0; font-size: 13px; color: #475569; line-height: 1.6;">
      Past completed order records remain safely archived for accounting compliance. If you wish to shop with Mega Pacific again in the future, you can register a brand-new account using this email address.
    </p>
  `;

  const mailOptions = {
    from: `"Mega Pacific Support" <${process.env.SMTP_FROM || "noreply@megapacific.com"}>`,
    to: email,
    subject: "[Account Deleted] Your Mega Pacific Account Has Been Deleted",
    text: `Hello ${name}, your request to delete your Mega Pacific customer account was approved on ${formattedDate}. Your account has been deactivated. Past completed order receipts remain safely archived for billing records. You may create a brand-new account using this email address anytime in the future.`,
    html: renderMobileEmailDocument({
      title: "Account Deletion Confirmation",
      preheader: "Your Mega Pacific customer account has been deleted.",
      headerBg: "#334155",
      headerGradient: "linear-gradient(135deg, #334155 0%, #0f172a 100%)",
      headerTitle: "MEGA PACIFIC",
      headerSubtitle: "Account Deletion Confirmation",
      headerSubtitleColor: "#cbd5e1",
      bodyHtml
    })
  };

  try {
    const info = await deliverMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("[EMAIL ACCOUNT DELETION APPROVED ERROR]:", error.message);
    return { success: false, error: error.message };
  }
};

// Send update email to customer when Admin rejects their account deletion request
const sendAccountDeletionRejectedEmail = async (email, { customerName, rejectedAt, adminNotes } = {}) => {
  if (!email) {
    return { success: false, message: "No email specified" };
  }

  const name = customerName || "Valued Customer";
  const formattedDate = formatPhilippineDateTime(rejectedAt || Date.now());
  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";

  if (!isEmailConfigured()) {
    console.log(`[EMAIL FALLBACK - Account Deletion Rejected] To: ${maskEmail(email)} | Customer: ${name} | Note: ${adminNotes || "N/A"}`);
    return { success: true, message: "Logged to console (SMTP not configured)" };
  }

  const bodyHtml = `
    ${renderStatusBadge({ label: "Request Declined", bgColor: "#fef3c7", textColor: "#92400e", borderColor: "#fde68a" })}
    <h2 class="mp-heading" style="margin: 0 0 8px 0; font-size: 19px; font-weight: 800; color: #0f172a; line-height: 1.3;">Your Account Remains Active</h2>
    <p style="margin: 0 0 16px 0; font-size: 14px; color: #475569; line-height: 1.6;">
      Hello <strong>${escapeHtml(name)}</strong>, our Administrator reviewed your account deletion request on <strong>${escapeHtml(formattedDate)}</strong> and could not approve it at this time.
    </p>

    ${adminNotes ? renderCalloutBox({
      title: "Administrator Note",
      bodyHtml: escapeHtml(adminNotes),
      bgColor: "#fffbeb",
      borderColor: "#d97706",
      titleColor: "#92400e",
      textColor: "#78350f"
    }) : ""}

    ${renderPrimaryButton({
      href: `${frontendUrl}/profile`,
      label: "View My Profile",
      bgColor: "#1e3a8a"
    })}
  `;

  const mailOptions = {
    from: `"Mega Pacific Support" <${process.env.SMTP_FROM || "noreply@megapacific.com"}>`,
    to: email,
    subject: "[Update] Your Account Deletion Request Could Not Be Approved",
    text: `Hello ${name}, your request to delete your Mega Pacific customer account was not approved on ${formattedDate}.${adminNotes ? ` Reason: ${adminNotes}.` : ""} Your account remains active.`,
    html: renderMobileEmailDocument({
      title: "Account Deletion Request Update",
      preheader: "Your Mega Pacific account deletion request was not approved.",
      headerBg: "#b45309",
      headerGradient: "linear-gradient(135deg, #b45309 0%, #92400e 100%)",
      headerTitle: "MEGA PACIFIC",
      headerSubtitle: "Account Request Update",
      headerSubtitleColor: "#fde68a",
      bodyHtml
    })
  };

  try {
    const info = await deliverMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("[EMAIL ACCOUNT DELETION REJECTED ERROR]:", error.message);
    return { success: false, error: error.message };
  }
};

// Send confirmation email to customer when Sales approves their refund request
const sendRefundRequestApprovedEmail = async (email, { order, refundRequest, refundableAmount, refundBreakdown = null } = {}) => {
  if (!email) {
    return { success: false, message: "No email specified" };
  }

  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
  const orderNum = formatOrderNumber(order?.id);
  const customerName = order?.customerName || order?.shippingName || order?.user?.customerProfile?.name || "Valued Customer";
  const amountVal = Number(refundableAmount ?? refundRequest?.requestedAmount ?? 0);
  const feeDeducted = Number(refundBreakdown?.gatewayFeeDeducted ?? refundRequest?.gatewayFeeDeducted ?? 0);
  const grossPaid = Number(refundBreakdown?.grossPaidAmount ?? refundRequest?.grossPaidAmount ?? 0);
  const formattedAmount = amountVal.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const refundText = amountVal > 0
    ? feeDeducted > 0
      ? `Your order has been cancelled and our Finance team is now returning your net refund of ₱${formattedAmount} (after deducting PayPal's non-refundable ${formatEmailPeso(feeDeducted)} processing fee) to your original payment method.`
      : `Your order has been cancelled and our Finance team is now returning ₱${formattedAmount} to your original payment method.`
    : "Your order has been cancelled. No payment return is needed since no amount was paid yet.";

  if (!isEmailConfigured()) {
    console.log(`[EMAIL FALLBACK - Refund Request Approved] To: ${maskEmail(email)} | Order: ${orderNum} | Amount: ₱${formattedAmount}`);
    return { success: true, message: "Logged to console (SMTP not configured)" };
  }

  const bodyHtml = `
    ${renderStatusBadge({ label: "Refund Approved", bgColor: "#dcfce7", textColor: "#166534", borderColor: "#bbf7d0" })}
    <h2 class="mp-heading" style="margin: 0 0 8px 0; font-size: 19px; font-weight: 800; color: #0f172a; line-height: 1.3;">Refund Request Approved for Order ${escapeHtml(orderNum)}</h2>
    <p style="margin: 0 0 16px 0; font-size: 14px; color: #475569; line-height: 1.6;">
      Hello <strong>${escapeHtml(customerName)}</strong>, our Sales team approved your refund request for Order <strong>${escapeHtml(orderNum)}</strong>.
    </p>

    ${amountVal > 0 && feeDeducted > 0 && grossPaid > 0 ? renderKeyValueCard([
      { label: "Amount Paid (Gross)", value: formatEmailPeso(grossPaid), valueColor: "#334155" },
      { label: "Less Non-Refundable PayPal Fee", value: `-${formatEmailPeso(feeDeducted)}`, valueColor: "#dc2626" },
      { label: "Net Refund Processing", value: `₱${formattedAmount}`, valueSize: "16px", valueColor: "#166534" }
    ]) : ""}

    <p style="margin: 0 0 16px 0; font-size: 13px; color: #334155; line-height: 1.6;">
      ${escapeHtml(refundText)}
    </p>

    ${refundRequest?.salesNotes ? renderCalloutBox({
      title: "Sales Note",
      bodyHtml: escapeHtml(refundRequest.salesNotes),
      bgColor: "#f0fdf4",
      borderColor: "#16a34a",
      titleColor: "#166534",
      textColor: "#166534"
    }) : ""}

    ${renderPrimaryButton({
      href: `${frontendUrl}/order/${order.id}`,
      label: "View Order Details",
      bgColor: "#1e3a8a"
    })}
  `;

  const mailOptions = {
    from: `"Mega Pacific Sales" <${process.env.SMTP_FROM || "noreply@megapacific.com"}>`,
    to: email,
    subject: `[Refund Approved] Your Refund Request for Order ${orderNum} - Mega Pacific`,
    text: `Hello ${customerName}, Sales approved your refund request for order ${orderNum}. ${refundText}`,
    html: renderMobileEmailDocument({
      title: `Refund Approved - ${orderNum}`,
      preheader: `Your refund request for Order ${orderNum} has been approved.`,
      headerBg: "#16a34a",
      headerGradient: "linear-gradient(135deg, #16a34a 0%, #15803d 100%)",
      headerTitle: "MEGA PACIFIC",
      headerSubtitle: "Refund Request Update",
      headerSubtitleColor: "#dcfce7",
      headerBadgeLabel: "Order",
      headerBadgeValue: escapeHtml(orderNum),
      bodyHtml
    })
  };

  try {
    const info = await deliverMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[EMAIL REFUND REQUEST APPROVED ERROR] ${orderNum}:`, error.message);
    return { success: false, error: error.message };
  }
};

// Send update email to customer when Sales rejects their refund request
const sendRefundRequestRejectedEmail = async (email, { order, refundRequest, salesNotes } = {}) => {
  if (!email) {
    return { success: false, message: "No email specified" };
  }

  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
  const orderNum = formatOrderNumber(order?.id);
  const customerName = order?.customerName || order?.shippingName || order?.user?.customerProfile?.name || "Valued Customer";
  const reasonText = salesNotes || refundRequest?.salesNotes || "The order is already being processed.";

  if (!isEmailConfigured()) {
    console.log(`[EMAIL FALLBACK - Refund Request Rejected] To: ${maskEmail(email)} | Order: ${orderNum} | Reason: ${reasonText}`);
    return { success: true, message: "Logged to console (SMTP not configured)" };
  }

  const bodyHtml = `
    ${renderStatusBadge({ label: "Refund Not Approved", bgColor: "#fef3c7", textColor: "#92400e", borderColor: "#fde68a" })}
    <h2 class="mp-heading" style="margin: 0 0 8px 0; font-size: 19px; font-weight: 800; color: #0f172a; line-height: 1.3;">Your Order ${escapeHtml(orderNum)} Remains Active</h2>
    <p style="margin: 0 0 16px 0; font-size: 14px; color: #475569; line-height: 1.6;">
      Hello <strong>${escapeHtml(customerName)}</strong>, our Sales team reviewed your refund request for Order <strong>${escapeHtml(orderNum)}</strong> and could not approve it.
    </p>

    ${renderCalloutBox({
      title: "Sales Reason",
      bodyHtml: escapeHtml(reasonText),
      bgColor: "#fffbeb",
      borderColor: "#d97706",
      titleColor: "#92400e",
      textColor: "#78350f"
    })}

    <p style="margin: 0 0 8px 0; font-size: 13px; color: #334155; line-height: 1.6;">
      Your order remains active and will continue in our normal processing schedule.
    </p>

    ${renderPrimaryButton({
      href: `${frontendUrl}/order/${order.id}`,
      label: "View Order Details",
      bgColor: "#1e3a8a"
    })}
  `;

  const mailOptions = {
    from: `"Mega Pacific Sales" <${process.env.SMTP_FROM || "noreply@megapacific.com"}>`,
    to: email,
    subject: `[Refund Declined] Update on Order ${orderNum} - Mega Pacific`,
    text: `Hello ${customerName}, Sales reviewed your refund request for order ${orderNum} and could not approve it. Reason: ${reasonText}. Your order remains active.`,
    html: renderMobileEmailDocument({
      title: `Refund Request Update - ${orderNum}`,
      preheader: `Update on your refund request for Order ${orderNum}.`,
      headerBg: "#b45309",
      headerGradient: "linear-gradient(135deg, #b45309 0%, #92400e 100%)",
      headerTitle: "MEGA PACIFIC",
      headerSubtitle: "Refund Request Update",
      headerSubtitleColor: "#fde68a",
      headerBadgeLabel: "Order",
      headerBadgeValue: escapeHtml(orderNum),
      bodyHtml
    })
  };

  try {
    const info = await deliverMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[EMAIL REFUND REQUEST REJECTED ERROR] ${orderNum}:`, error.message);
    return { success: false, error: error.message };
  }
};

module.exports = {
  isEmailConfigured,
  deliverMail,
  getEmailDiagnostics,
  testEmailDispatch,
  formatPhilippineDateTime,
  sendOtpEmail,
  sendLoginOtpEmail,
  sendForgotPasswordEmail,
  sendOrderReceiptEmail,
  sendReadyForPickupEmail,
  sendRefundNotificationEmail,
  sendOutForDeliveryEmail,
  sendOrderDeliveredEmail,
  sendOrderRejectedEmail,
  sendAccountDeletionRequestedEmail,
  sendAccountDeletionApprovedEmail,
  sendAccountDeletionRejectedEmail,
  sendRefundRequestApprovedEmail,
  sendRefundRequestRejectedEmail
};


