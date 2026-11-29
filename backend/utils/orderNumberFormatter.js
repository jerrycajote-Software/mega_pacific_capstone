// Format numeric order IDs consistently across portals, emails, PDFs, and logs as #ORD-0001
const formatOrderNumber = (orderId) => {
  if (orderId === null || orderId === undefined || orderId === "") {
    return "N/A";
  }

  const normalized = String(orderId).trim().replace(/^#?ORD-/i, "");
  if (!normalized) {
    return "N/A";
  }

  return `#ORD-${normalized.padStart(4, "0")}`;
};

// Format numeric refund IDs consistently as #REF-0001
const formatRefundNumber = (refundId) => {
  if (refundId === null || refundId === undefined || refundId === "") {
    return "N/A";
  }

  const normalized = String(refundId).trim().replace(/^#?REF-/i, "");
  if (!normalized) {
    return "N/A";
  }

  return `#REF-${normalized.padStart(4, "0")}`;
};

module.exports = {
  formatOrderNumber,
  formatRefundNumber
};
