// Shared mobile-first HTML email layout helpers safe for Gmail Android, iOS Mail, Outlook, and desktop clients

const escapeHtml = (value) => {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

// Format a peso currency figure consistently across email templates
const formatEmailPeso = (amount) =>
  `₱${Number(amount || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

// Extract a clean payment plan label and optional PayPal Capture ID from raw paymentMode strings
const parseEmailPaymentMethod = (rawPaymentMode, isPickup = false) => {
  const modeStr = String(rawPaymentMode || "").trim();
  if (!modeStr) {
    return { planLabel: "Standard Checkout", referenceId: null, referenceLabel: null };
  }

  const captureMatch = modeStr.match(/Capture ID:\s*([A-Za-z0-9_-]+)/i);
  const orderMatch = modeStr.match(/Order ID:\s*([A-Za-z0-9_-]+)/i);
  const paymongoMatch = modeStr.match(/(pay_[A-Za-z0-9]+|pi_[A-Za-z0-9]+)/i);
  const modeLower = modeStr.toLowerCase();

  let referenceId = null;
  let referenceLabel = null;
  if (captureMatch) {
    referenceId = captureMatch[1];
    referenceLabel = "PayPal Capture ID";
  } else if (orderMatch) {
    referenceId = orderMatch[1];
    referenceLabel = "PayPal Order ID";
  } else if (paymongoMatch) {
    referenceId = paymongoMatch[1];
    referenceLabel = "Payment Reference";
  }

  if (modeLower.includes("paypal") && modeLower.includes("50%")) {
    return {
      planLabel: isPickup ? "50% PayPal + 50% at Pick-up" : "50% PayPal + 50% on Delivery",
      referenceId,
      referenceLabel
    };
  }
  if (modeLower.includes("paypal")) {
    return {
      planLabel: "100% Full Payment via PayPal",
      referenceId,
      referenceLabel
    };
  }

  const cleaned = modeStr
    .replace(/\(\s*PayPal\s*\(Capture ID:[^)]+\)\s*\)/gi, "")
    .replace(/\(\s*Capture ID:[^)]+\)/gi, "")
    .replace(/\(\s*Order ID:[^)]+\)/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  return {
    planLabel: cleaned || modeStr,
    referenceId,
    referenceLabel
  };
};

// Build deduplicated item specification text so thickness is never repeated twice
const formatEmailItemSpecs = (item) => {
  const variantName = String(item?.variantName || item?.variant?.name || "").trim();
  const thicknessSpec = String(item?.thickness || "").trim();
  const lengthSpec = item?.customLength ? `${item.customLength}m Cut Length` : "";
  const colorSpec = item?.color ? `Color: ${item.color}` : "";

  const parts = [];
  if (variantName) {
    parts.push(variantName);
  }
  if (thicknessSpec) {
    const normalizedThickness = thicknessSpec.toLowerCase().replace(/\s+/g, "");
    const alreadyCovered = variantName.toLowerCase().replace(/\s+/g, "").includes(normalizedThickness);
    if (!alreadyCovered) {
      parts.push(thicknessSpec);
    }
  }
  if (lengthSpec) parts.push(lengthSpec);
  if (colorSpec) parts.push(colorSpec);

  return parts.join(" • ");
};

// Render a status pill badge that wraps safely on narrow mobile screens
const renderStatusBadge = ({ label, bgColor = "#dbeafe", textColor = "#1e40af", borderColor = "transparent" }) => `
  <div style="margin: 0 0 14px 0;">
    <span style="display: inline-block; max-width: 100%; background-color: ${bgColor}; color: ${textColor}; border: 1px solid ${borderColor}; font-weight: 700; padding: 6px 12px; border-radius: 999px; font-size: 11px; letter-spacing: 0.4px; line-height: 1.3; text-transform: uppercase; word-break: break-word;">
      ${label}
    </span>
  </div>
`;

// Render a clean single-column key-value details card safe for narrow phones
const renderKeyValueCard = (rows = []) => {
  const validRows = rows.filter((row) => row && row.label && row.value !== undefined && row.value !== null && row.value !== "");
  if (validRows.length === 0) return "";

  const rowsHtml = validRows
    .map((row, idx) => {
      const isLast = idx === validRows.length - 1;
      const borderStyle = isLast ? "" : "border-bottom: 1px solid #e2e8f0;";
      const valueColor = row.valueColor || "#0f172a";
      const valueWeight = row.bold === false ? "500" : "700";
      const valueSize = row.valueSize || "14px";
      const fontFamily = row.monospace
        ? "font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; letter-spacing: 0.2px;"
        : "";

      return `
        <tr>
          <td style="padding: 10px 14px; ${borderStyle}">
            <div style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.4px; margin-bottom: 3px;">
              ${row.label}
            </div>
            <div style="font-size: ${valueSize}; font-weight: ${valueWeight}; color: ${valueColor}; line-height: 1.45; word-break: break-word; overflow-wrap: anywhere; ${fontFamily}">
              ${row.value}
            </div>
            ${row.subtext ? `<div style="font-size: 12px; color: #64748b; margin-top: 2px; line-height: 1.4;">${row.subtext}</div>` : ""}
          </td>
        </tr>
      `;
    })
    .join("");

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; margin: 0 0 18px 0;">
      ${rowsHtml}
    </table>
  `;
};

// Render a highlighted callout box with a left accent stripe
const renderCalloutBox = ({
  title = "",
  bodyHtml = "",
  bgColor = "#eff6ff",
  borderColor = "#3b82f6",
  titleColor = "#1e40af",
  textColor = "#1e3a8a"
}) => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse; background-color: ${bgColor}; border-left: 4px solid ${borderColor}; border-radius: 6px; margin: 0 0 18px 0;">
    <tr>
      <td style="padding: 12px 14px;">
        ${title ? `<div style="font-size: 13px; font-weight: 700; color: ${titleColor}; margin: 0 0 4px 0; line-height: 1.4;">${title}</div>` : ""}
        <div style="font-size: 13px; color: ${textColor}; line-height: 1.55; word-break: break-word;">
          ${bodyHtml}
        </div>
      </td>
    </tr>
  </table>
`;

// Render a full-width tap-friendly primary CTA button for mobile and desktop
const renderPrimaryButton = ({ href, label, bgColor = "#1e3a8a" }) => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse; margin: 22px 0 6px 0;">
    <tr>
      <td align="center">
        <a href="${href}" class="mp-cta-btn" style="display: inline-block; background-color: ${bgColor}; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 14px; line-height: 1.2; padding: 13px 24px; border-radius: 8px; text-align: center; box-sizing: border-box;">
          ${label}
        </a>
      </td>
    </tr>
  </table>
`;

// Render a standard mobile-first full HTML email document shell
const renderMobileEmailDocument = ({
  title = "Mega Pacific Metal and Steel Corp",
  preheader = "",
  headerBg = "#1e3a8a",
  headerGradient = "linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%)",
  headerTitle = "MEGA PACIFIC",
  headerSubtitle = "Metal and Steel Corporation",
  headerSubtitleColor = "#bfdbfe",
  headerBadgeLabel = "",
  headerBadgeValue = "",
  bodyHtml = "",
  footerSupportLine = "Need help with your order? Reach us at <strong style=\"color: #475569;\">support@megapacific.com</strong> or call <strong style=\"color: #475569;\">(046) 471-2345</strong>."
}) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="format-detection" content="telephone=no, date=no, address=no, email=no">
  <title>${escapeHtml(title)}</title>
  <style type="text/css">
    body, table, td, p, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    body { margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: #f1f5f9; }
    @media only screen and (max-width: 600px) {
      .mp-outer-pad { padding: 10px 8px !important; }
      .mp-card { border-radius: 10px !important; }
      .mp-header-pad { padding: 20px 16px !important; }
      .mp-body-pad { padding: 18px 16px !important; }
      .mp-footer-pad { padding: 16px !important; }
      .mp-brand-title { font-size: 19px !important; }
      .mp-heading { font-size: 18px !important; }
      .mp-cta-btn { display: block !important; width: 100% !important; padding: 14px 16px !important; }
      .mp-otp-code { font-size: 24px !important; letter-spacing: 5px !important; padding: 14px 10px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; width: 100%; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a;">
  ${preheader ? `<div style="display: none; max-height: 0; overflow: hidden; opacity: 0; font-size: 1px; line-height: 1px; color: #f1f5f9;">${escapeHtml(preheader)}</div>` : ""}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse; background-color: #f1f5f9;">
    <tr>
      <td align="center" class="mp-outer-pad" style="padding: 18px 10px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="mp-card" style="width: 100%; max-width: 600px; border-collapse: collapse; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <tr>
            <td class="mp-header-pad" style="background: ${headerGradient}; background-color: ${headerBg}; padding: 22px 20px; color: #ffffff;">
              <div class="mp-brand-title" style="margin: 0; font-size: 20px; font-weight: 800; letter-spacing: -0.3px; color: #ffffff; line-height: 1.2;">
                ${headerTitle}
              </div>
              <div style="margin: 4px 0 0 0; font-size: 12px; font-weight: 600; color: ${headerSubtitleColor}; letter-spacing: 0.3px; line-height: 1.35;">
                ${headerSubtitle}
              </div>
              ${headerBadgeValue ? `
                <div style="margin-top: 12px;">
                  <span style="display: inline-block; background-color: rgba(255, 255, 255, 0.16); border: 1px solid rgba(255, 255, 255, 0.28); color: #ffffff; border-radius: 8px; padding: 6px 12px; font-size: 13px; font-weight: 800; letter-spacing: 0.3px; white-space: nowrap;">
                    ${headerBadgeLabel ? `<span style="font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.6px; opacity: 0.9; margin-right: 6px;">${headerBadgeLabel}</span>` : ""}${headerBadgeValue}
                  </span>
                </div>
              ` : ""}
            </td>
          </tr>
          <tr>
            <td class="mp-body-pad" style="padding: 22px 20px; color: #0f172a;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td class="mp-footer-pad" style="padding: 16px 20px 20px 20px; border-top: 1px solid #f1f5f9; background-color: #f8fafc; text-align: center; color: #64748b; font-size: 11px; line-height: 1.6;">
              ${footerSupportLine ? `<p style="margin: 0 0 4px 0;">${footerSupportLine}</p>` : ""}
              <p style="margin: 0;">Mega Pacific Metal and Steel Corp &copy; 2026. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

module.exports = {
  escapeHtml,
  formatEmailPeso,
  parseEmailPaymentMethod,
  formatEmailItemSpecs,
  renderStatusBadge,
  renderKeyValueCard,
  renderCalloutBox,
  renderPrimaryButton,
  renderMobileEmailDocument
};
