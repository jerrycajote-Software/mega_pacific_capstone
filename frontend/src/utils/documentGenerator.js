import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatOrderNumber } from './orderNumberFormatter';
import { computeVatInclusiveBreakdown } from './vatCalculator';

const formatPHP = (amount) => {
  const num = Number(amount) || 0;
  return `PHP ${num.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

// Replace unsupported Unicode characters (such as the Peso sign) so jsPDF built-in fonts never distort spacing
const sanitizePdfText = (value) =>
  String(value ?? '')
    .replace(/₱/g, 'PHP ')
    .replace(/[—–]/g, '-')
    .replace(/[^\x20-\x7E\u00A0-\u00FF]/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();

const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return 'N/A';
  return `${parsed.toLocaleString('en-US', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })} PHT`;
};

const formatShortDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return 'N/A';
  return parsed.toLocaleDateString('en-PH', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

// Format long gateway strings into crisp hardware invoice terms without truncation
const formatHardwarePaymentTerms = (rawMode, isPickup) => {
  if (!rawMode) return 'Standard Checkout';
  const lower = String(rawMode).toLowerCase();
  if (lower.includes('50% downpayment')) {
    let channel = 'Online Deposit';
    if (lower.includes('paypal')) channel = 'PayPal';
    else if (lower.includes('gcash')) channel = 'GCash';
    else if (lower.includes('card')) channel = 'Card';
    else if (lower.includes('bank')) channel = 'Bank Transfer';
    return isPickup
      ? `50% Deposit (${channel}) / 50% Cash at Pick-up`
      : `50% Deposit (${channel}) / 50% Cash on Delivery`;
  }
  if (lower.includes('paypal')) return 'PayPal (Full Payment)';
  if (lower.includes('gcash')) return 'GCash (Full Payment)';
  if (lower.includes('card') || lower.includes('credit')) return 'Credit / Debit Card';
  if (lower.includes('cash on pick-up')) return 'Cash at Store Pick-up';
  if (lower.includes('cash on delivery') || lower.includes('cod')) return 'Cash on Delivery';
  return String(rawMode);
};

// Build full shipping destination line even when city/province/zip are stored in separate fields
const buildFullOrderAddress = (order, isPickup) => {
  if (isPickup) {
    return '379 Aguinaldo Highway, Anabu 1-C, Imus City, Cavite (Store Pick-up)';
  }
  const base = order.shippingAddress || order.address || order.cityProvince || '';
  const parts = [base, order.shippingCity, order.shippingProvince, order.shippingZipCode]
    .map((part) => (part ? String(part).trim() : ''))
    .filter(Boolean);

  if (parts.length === 0) return 'N/A';
  // Avoid duplicating city/province if base already ends with them
  const combined = [base];
  const lowerBase = String(base).toLowerCase();
  if (order.shippingCity && !lowerBase.includes(String(order.shippingCity).toLowerCase())) {
    combined.push(order.shippingCity);
  }
  if (order.shippingProvince && !lowerBase.includes(String(order.shippingProvince).toLowerCase())) {
    combined.push(order.shippingProvince);
  }
  if (order.shippingZipCode && !lowerBase.includes(String(order.shippingZipCode).toLowerCase())) {
    combined.push(order.shippingZipCode);
  }
  return combined.filter(Boolean).join(', ');
};

// Shared monochrome Philippine hardware letterhead with double rule and sharp document stamp box
const drawHardwareLetterhead = (doc, { title, subtitle, docNumberLabel, docNumberValue, dateLabel, dateValue }) => {
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const topY = 12;

  // Company identity (Left)
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text('MEGA PACIFIC METAL AND STEEL CORP.', margin, topY + 4);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Roofing Supply, Custom Rollforming & Construction Hardware', margin, topY + 9);
  doc.text('Plant & Yard: 379 Aguinaldo Highway, Anabu 1-C, Imus City, Cavite', margin, topY + 13.5);
  doc.text('Tel: (046) 416-9217  |  Mobile: 0917-277-7727  |  megapacificmetal@gmail.com', margin, topY + 18);

  // Sharp rectangular document stamp box (Right)
  const boxW = 64;
  const boxH = 20;
  const boxX = pageWidth - margin - boxW;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.45);
  doc.rect(boxX, topY, boxW, boxH);

  doc.setFillColor(241, 245, 249);
  doc.rect(boxX, topY, boxW, 7.5, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(title, boxX + boxW / 2, topY + 4.8, { align: 'center' });

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(docNumberLabel, boxX + 2.5, topY + 12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(docNumberValue, boxX + boxW - 2.5, topY + 12, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(dateLabel, boxX + 2.5, topY + 17);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(dateValue, boxX + boxW - 2.5, topY + 17, { align: 'right' });

  if (subtitle) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(subtitle, boxX + boxW / 2, topY + 23.5, { align: 'center' });
  }

  // Classic hardware double horizontal rule
  const ruleY = topY + 25.5;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.7);
  doc.line(margin, ruleY, pageWidth - margin, ruleY);
  doc.setLineWidth(0.2);
  doc.line(margin, ruleY + 1.2, pageWidth - margin, ruleY + 1.2);

  return ruleY + 4.5;
};

// Shared sharp-bordered hardware metadata two-column block
const drawMetadataGrid = (doc, startY, leftTitle, leftRows, rightTitle, rightRows) => {
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const fullW = pageWidth - margin * 2;
  const colW = fullW / 2;

  doc.setFontSize(7.8);
  const measureColHeight = (rows) => {
    let h = 9;
    rows.forEach((row) => {
      const wrapped = doc.splitTextToSize(String(row.value || 'N/A'), colW - 30);
      h += wrapped.length * 4 + 1.2;
    });
    return h + 2.5;
  };

  const boxH = Math.max(measureColHeight(leftRows), measureColHeight(rightRows), 29);

  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.3);
  doc.rect(margin, startY, fullW, boxH);
  doc.line(margin + colW, startY, margin + colW, startY + boxH);

  // Header strip inside metadata box
  doc.setFillColor(248, 250, 252);
  doc.rect(margin, startY, fullW, 6.2, 'F');
  doc.line(margin, startY + 6.2, pageWidth - margin, startY + 6.2);
  doc.line(margin + colW, startY, margin + colW, startY + 6.2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  doc.text(leftTitle, margin + 3, startY + 4.3);
  doc.text(rightTitle, margin + colW + 3, startY + 4.3);

  const renderRows = (rows, originX) => {
    let y = startY + 10.5;
    doc.setFontSize(7.8);
    rows.forEach((row) => {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text(`${row.label}:`, originX + 3, y);

      const wrapped = doc.splitTextToSize(String(row.value || 'N/A'), colW - 30);
      doc.setFont('helvetica', row.bold ? 'bold' : 'normal');
      doc.setTextColor(15, 23, 42);
      doc.text(wrapped, originX + 27, y);
      y += wrapped.length * 4 + 1.2;
    });
  };

  renderRows(leftRows, margin);
  renderRows(rightRows, margin + colW);

  return startY + boxH + 4;
};

// Shared monochrome footer across customer PDF documents
const drawHardwareFooter = (doc, docTypeLabel, refCode) => {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const footerY = pageHeight - 13;

  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.25);
  doc.line(margin, footerY - 3.5, pageWidth - margin, footerY - 3.5);

  doc.setFontSize(6.8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(docTypeLabel, margin, footerY);
  doc.text(`Ref: ${refCode}`, pageWidth - margin, footerY, { align: 'right' });
  doc.text('Mega Pacific Metal and Steel Corp. · 379 Aguinaldo Hwy, Anabu 1-C, Imus City, Cavite', margin, footerY + 3.6);
  doc.text(`Printed: ${new Date().toLocaleString('en-PH')}`, pageWidth - margin, footerY + 3.6, { align: 'right' });
};

/**
 * Generate and download an Official Hardware Sales Invoice / Receipt PDF
 * @param {Object} order
 */
export const generateReceiptPDF = (order) => {
  if (!order) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const orderNum = formatOrderNumber(order);
  const isPickup = (order.fulfillmentType || '').toLowerCase() === 'pickup';
  const orderDateValue = order.createdAt || order.dateOrdered || order.orderDate || order.date;

  let currentY = drawHardwareLetterhead(doc, {
    title: 'SALES INVOICE',
    subtitle: 'OFFICIAL RECEIPT',
    docNumberLabel: 'Invoice No.:',
    docNumberValue: orderNum,
    dateLabel: 'Date:',
    dateValue: formatShortDate(orderDateValue),
  });

  const customerName = order.shippingName || order.customerName || order.user?.name || 'Valued Customer';
  const customerEmail = order.customerEmail || order.shippingEmail || order.user?.email || 'N/A';
  const customerContact = order.shippingContactNumber || order.contactNumber || order.shippingPhone || order.phone || 'N/A';
  const fullAddress = buildFullOrderAddress(order, isPickup);
  const paymentTermsText = formatHardwarePaymentTerms(order.paymentMode || order.paymentMethod, isPickup);

  const isPending50Balance = (order.paymentStatus || '').toLowerCase().includes('50%');
  const isFullPaid = (order.paymentStatus || '').toLowerCase() === 'paid';
  const paymentStatusLabel = isPending50Balance
    ? '50% DOWNPAYMENT PAID'
    : isFullPaid
      ? 'PAID IN FULL'
      : String(order.paymentStatus || 'PENDING').toUpperCase();

  currentY = drawMetadataGrid(
    doc,
    currentY,
    isPickup ? 'SOLD TO / PICK-UP CUSTOMER' : 'SOLD TO / DELIVER TO',
    [
      { label: 'Customer', value: customerName, bold: true },
      { label: 'Address', value: fullAddress },
      { label: 'Contact', value: customerContact },
      { label: 'Email', value: customerEmail },
    ],
    'TRANSACTION DETAILS',
    [
      { label: 'Ordered On', value: formatDate(orderDateValue) },
      { label: 'Handover', value: isPickup ? 'Store / Plant Pick-up' : 'Truck Delivery', bold: true },
      { label: 'Terms', value: paymentTermsText },
      { label: 'Status', value: paymentStatusLabel, bold: true },
    ]
  );

  const items = order.items || [];
  const itemsSubtotal = items.reduce((sum, item) => {
    const len = item.customLength ? parseFloat(item.customLength) : 1;
    const unitPrice = parseFloat(item.price ?? item.unitPrice ?? 0);
    return sum + unitPrice * len * (Number(item.quantity) || 1);
  }, 0);

  const tableHeaders = ['QTY', 'UNIT', 'ITEM DESCRIPTION & SPECIFICATIONS', 'UNIT RATE', 'AMOUNT (PHP)'];
  const tableRows = items.map((item, idx) => {
    const prodName = item.product?.name || item.productName || item.name || `Item #${idx + 1}`;
    const gauge = item.thickness || item.variant?.thickness || item.product?.thickness || '0.35mm';
    const color = item.color || item.variant?.color || item.product?.color || 'Standard';
    const isLengthProfile = Boolean(item.customLength);
    const lengthStr = isLengthProfile ? `${Number(item.customLength).toFixed(2)}m cut` : 'Standard';
    const qty = Number(item.quantity) || 1;
    const unitLabel = isLengthProfile ? (qty === 1 ? 'sheet' : 'sheets') : (qty === 1 ? 'pc' : 'pcs');
    const unitPrice = Number(item.price ?? item.unitPrice ?? 0);
    const lengthMultiplier = isLengthProfile ? Number(item.customLength) : 1;
    const lineTotal = unitPrice * lengthMultiplier * qty;
    const rateStr = `${formatPHP(unitPrice)}${isLengthProfile ? '/m' : ''}`;

    return [
      String(qty),
      unitLabel,
      `${prodName}\n${gauge} Gauge · ${color} · ${lengthStr}`,
      rateStr,
      formatPHP(lineTotal),
    ];
  });

  autoTable(doc, {
    startY: currentY,
    head: [tableHeaders],
    body: tableRows,
    theme: 'grid',
    styles: {
      lineColor: [100, 116, 139],
      lineWidth: 0.25,
      cellPadding: 2.5,
      font: 'helvetica',
      textColor: [15, 23, 42],
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 7.5,
    },
    bodyStyles: {
      fontSize: 7.8,
    },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 16, halign: 'center' },
      2: { cellWidth: 'auto' },
      3: { cellWidth: 32, halign: 'right' },
      4: { cellWidth: 34, halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: margin, right: margin },
  });

  let bottomY = doc.lastAutoTable.finalY + 5;
  const totalAmount = Number(order.total ?? order.totalAmount) || itemsSubtotal;
  const actualShippingFee = isPickup ? 0 : Math.max(0, Math.round((totalAmount - itemsSubtotal) * 100) / 100);
  const { vatableSales, vatAmount } = computeVatInclusiveBreakdown(totalAmount);
  const amountPaid = isPending50Balance ? Math.round(totalAmount * 0.5 * 100) / 100 : (isFullPaid ? totalAmount : 0);
  const balanceRemaining = isPending50Balance ? Math.max(0, totalAmount - amountPaid) : (isFullPaid ? 0 : totalAmount);

  const ledgerRows = [
    { label: 'Items Subtotal', value: formatPHP(itemsSubtotal) },
    { label: isPickup ? 'Store Pick-up Fee' : 'Truck Delivery Fee', value: isPickup ? 'FREE (PHP 0.00)' : formatPHP(actualShippingFee) },
    { label: 'VATable Sales', value: formatPHP(vatableSales) },
    { label: 'VAT (12% Included)', value: formatPHP(vatAmount) },
    { label: 'TOTAL (VAT-INCLUSIVE)', value: formatPHP(totalAmount), isTotal: true },
    { label: isPending50Balance ? '50% Downpayment Paid' : 'Amount Paid', value: formatPHP(amountPaid), bold: true },
    {
      label: isPending50Balance ? `Balance (${isPickup ? 'Pick-up' : 'Delivery'})` : 'Balance Remaining',
      value: isPending50Balance ? formatPHP(balanceRemaining) : 'PHP 0.00 (Settled)',
      bold: true,
    },
  ];

  const rowH = 6.2;
  const ledgerH = ledgerRows.length * rowH;
  if (bottomY + ledgerH + 18 > pageHeight - 16) {
    doc.addPage();
    bottomY = 18;
  }

  const fullW = pageWidth - margin * 2;
  const rightW = 86;
  const leftW = fullW - rightW;
  const rightX = margin + leftW;

  // Joined sharp-bordered bottom ledger grid (Left: Conforme/Notes | Right: Totals)
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.3);
  doc.rect(margin, bottomY, fullW, ledgerH);
  doc.line(rightX, bottomY, rightX, bottomY + ledgerH);

  // Left block: release guidance + authentic hardware Conforme signature line
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  doc.text(isPickup ? 'PICK-UP RELEASE & AGREEMENT' : 'DELIVERY INSTRUCTIONS & AGREEMENT', margin + 3, bottomY + 5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(71, 85, 105);
  const releaseNote = isPickup
    ? 'Present this Sales Invoice or order number at our Imus City yard when claiming cut sheets. Please inspect sheet lengths, gauge, and finish upon release.'
    : 'Sheets are loaded directly from our Imus plant onto our delivery truck. Please inspect materials upon unloading before signing receipt.';
  const wrappedNote = doc.splitTextToSize(releaseNote, leftW - 6);
  doc.text(wrappedNote, margin + 3, bottomY + 10);

  const signY = bottomY + ledgerH - 5.5;
  doc.setDrawColor(100, 116, 139);
  doc.line(margin + 3, signY - 3, margin + leftW - 34, signY - 3);
  doc.line(margin + leftW - 30, signY - 3, margin + leftW - 4, signY - 3);
  doc.setFontSize(6.6);
  doc.setTextColor(71, 85, 105);
  doc.text('Received / Confirm By (Signature)', margin + 3, signY);
  doc.text('Date Received', margin + leftW - 30, signY);

  // Right ledger breakdown rows
  ledgerRows.forEach((row, idx) => {
    const ry = bottomY + idx * rowH;
    if (row.isTotal) {
      doc.setFillColor(241, 245, 249);
      doc.rect(rightX, ry, rightW, rowH, 'F');
    }
    if (idx > 0) {
      doc.setDrawColor(180, 192, 204);
      doc.setLineWidth(row.isTotal ? 0.4 : 0.2);
      doc.line(rightX, ry, rightX + rightW, ry);
    }

    doc.setFont('helvetica', row.isTotal || row.bold ? 'bold' : 'normal');
    doc.setFontSize(row.isTotal ? 8 : 7.5);
    doc.setTextColor(row.isTotal ? 15 : 51, row.isTotal ? 23 : 65, row.isTotal ? 42 : 85);
    doc.text(row.label, rightX + 3, ry + 4.3);
    doc.setTextColor(15, 23, 42);
    doc.text(row.value, rightX + rightW - 3, ry + 4.3, { align: 'right' });
  });

  drawHardwareFooter(
    doc,
    'Official computer-generated Sales Invoice · Valid with confirmed payment reference.',
    orderNum
  );

  doc.save(`MegaPacific_Receipt_${order.id || 'Order'}.pdf`);
};

/**
 * Generate and download a Hardware Trade Price Quotation PDF
 * @param {Object} quoteData - Client details, configured items, optional shippingFee/fulfillmentType, and totals
 */
export const generateQuotationPDF = (quoteData) => {
  if (!quoteData) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const quoteRef = quoteData.quoteNumber || `QT-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
  const issuedDate = new Date();
  const validUntilDate = new Date(issuedDate.getTime() + 14 * 24 * 60 * 60 * 1000);

  let currentY = drawHardwareLetterhead(doc, {
    title: 'PRICE QUOTATION',
    subtitle: 'ESTIMATE ONLY · NOT A BIR INVOICE',
    docNumberLabel: 'Quote No.:',
    docNumberValue: quoteRef,
    dateLabel: 'Date:',
    dateValue: formatShortDate(issuedDate),
  });

  const clientName = quoteData.customerName || 'Prospective Client / Contractor';
  const clientEmail = quoteData.customerEmail || 'N/A';
  const clientPhone = quoteData.customerPhone || 'N/A';
  const projectLocation = quoteData.deliveryLocation || 'CALABARZON / Metro Manila Site';
  const isPickup = String(quoteData.fulfillmentType || '').toLowerCase() === 'pickup';

  currentY = drawMetadataGrid(
    doc,
    currentY,
    'QUOTED TO / PROJECT SITE',
    [
      { label: 'Client', value: clientName, bold: true },
      { label: 'Project Site', value: projectLocation },
      { label: 'Contact', value: clientPhone },
      { label: 'Email', value: clientEmail },
    ],
    'QUOTATION PARAMETERS',
    [
      { label: 'Quote No.', value: quoteRef, bold: true },
      { label: 'Date Issued', value: formatDate(issuedDate) },
      { label: 'Valid Until', value: `${formatShortDate(validUntilDate)} (14 Days)` },
      { label: 'Handover', value: isPickup ? 'Store / Plant Pick-up' : 'Truck Delivery' },
    ]
  );

  const items = quoteData.items || [];
  const computedItemsSubtotal = items.reduce((acc, item) => {
    const qty = Number(item.quantity) || 1;
    const unitPrice = Number(item.unitPrice ?? item.price ?? 0);
    const isPerMeter = item.isPerMeter !== undefined ? Boolean(item.isPerMeter) : Boolean(item.customLength);
    const len = isPerMeter && item.customLength ? Number(item.customLength) : 1;
    const lineTotal = item.total !== undefined ? Number(item.total) : unitPrice * len * qty;
    return acc + (Number.isFinite(lineTotal) ? lineTotal : 0);
  }, 0);

  const itemsSubtotal = quoteData.itemsSubtotal !== undefined
    ? Number(quoteData.itemsSubtotal)
    : computedItemsSubtotal;

  const hasExplicitShipping = quoteData.shippingFee !== undefined && quoteData.shippingFee !== null;
  const shippingFee = isPickup ? 0 : (hasExplicitShipping ? Number(quoteData.shippingFee) : 0);
  const quoteTotal = quoteData.total !== undefined
    ? Number(quoteData.total)
    : itemsSubtotal + shippingFee;

  const { vatableSales, vatAmount } = computeVatInclusiveBreakdown(quoteTotal);
  const dp50 = Math.round(quoteTotal * 0.5 * 100) / 100;
  const balance50 = Math.max(0, Math.round((quoteTotal - dp50) * 100) / 100);

  const tableHeaders = ['QTY', 'UNIT', 'ROOFING PROFILE & SPECIFICATIONS', 'UNIT RATE', 'AMOUNT (PHP)'];
  const tableRows = items.map((item, idx) => {
    const name = item.product?.name || item.name || `Item #${idx + 1}`;
    const gauge = item.thickness || item.variant?.thickness || item.product?.thickness || '0.35mm';
    const color = item.color || item.variant?.color || item.product?.color || 'Standard';
    const isLengthProfile = Boolean(item.customLength);
    const isPerMeter = item.isPerMeter !== undefined ? Boolean(item.isPerMeter) : isLengthProfile;
    const lengthStr = isLengthProfile ? `${Number(item.customLength).toFixed(2)}m cut` : 'Standard';
    const qty = Number(item.quantity) || 1;
    const unitLabel = isLengthProfile ? (qty === 1 ? 'sheet' : 'sheets') : (qty === 1 ? 'pc' : 'pcs');
    const unitPrice = Number(item.unitPrice ?? item.price ?? 0);
    const itemTotal = item.total !== undefined
      ? Number(item.total)
      : unitPrice * (isPerMeter && isLengthProfile ? Number(item.customLength) : 1) * qty;
    const rateStr = `${formatPHP(unitPrice)}${isPerMeter && isLengthProfile ? '/m' : ''}`;

    return [
      String(qty),
      unitLabel,
      `${name}\n${gauge} Gauge · ${color} · ${lengthStr}`,
      rateStr,
      formatPHP(itemTotal),
    ];
  });

  autoTable(doc, {
    startY: currentY,
    head: [tableHeaders],
    body: tableRows,
    theme: 'grid',
    styles: {
      lineColor: [100, 116, 139],
      lineWidth: 0.25,
      cellPadding: 2.5,
      font: 'helvetica',
      textColor: [15, 23, 42],
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 7.5,
    },
    bodyStyles: {
      fontSize: 7.8,
    },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 16, halign: 'center' },
      2: { cellWidth: 'auto' },
      3: { cellWidth: 32, halign: 'right' },
      4: { cellWidth: 34, halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: margin, right: margin },
  });

  let bottomY = doc.lastAutoTable.finalY + 5;
  const logisticsLabel = isPickup
    ? 'Store Pick-up Fee'
    : 'Truck Delivery Fee';
  const logisticsValue = isPickup
    ? 'FREE (PHP 0.00)'
    : hasExplicitShipping
      ? formatPHP(shippingFee)
      : 'To be finalized';

  const ledgerRows = [
    { label: 'Materials Subtotal', value: formatPHP(itemsSubtotal) },
    { label: logisticsLabel, value: logisticsValue },
    { label: 'VATable Sales', value: formatPHP(vatableSales) },
    { label: 'VAT (12% Included)', value: formatPHP(vatAmount) },
    { label: 'TOTAL ESTIMATE (VAT-INCL.)', value: formatPHP(quoteTotal), isTotal: true },
    { label: '50% Downpayment (To Start)', value: formatPHP(dp50), bold: true },
    { label: isPickup ? '50% Balance (Pick-up)' : '50% Balance (Delivery)', value: formatPHP(balance50), bold: true },
  ];

  const rowH = 6.2;
  const ledgerH = ledgerRows.length * rowH;
  if (bottomY + ledgerH + 18 > pageHeight - 16) {
    doc.addPage();
    bottomY = 18;
  }

  const fullW = pageWidth - margin * 2;
  const rightW = 86;
  const leftW = fullW - rightW;
  const rightX = margin + leftW;

  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.3);
  doc.rect(margin, bottomY, fullW, ledgerH);
  doc.line(rightX, bottomY, rightX, bottomY + ledgerH);

  // Left block: hardware quotation terms & BIR non-invoice disclaimer
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  doc.text('TERMS, CONDITIONS & NOTICE', margin + 3, bottomY + 5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  const termsLines = [
    '1. Quoted steel prices are valid for 14 days subject to coil stock availability.',
    '2. Custom-cut roofing orders require a 50% downpayment prior to cutting.',
    '3. THIS IS A PRICE QUOTATION ONLY AND NOT VALID AS A BIR SALES INVOICE.',
  ];
  let termY = bottomY + 10;
  termsLines.forEach((line, idx) => {
    const isDisclaimer = idx === 2;
    doc.setFont('helvetica', isDisclaimer ? 'bold' : 'normal');
    doc.setTextColor(isDisclaimer ? 15 : 71, isDisclaimer ? 23 : 85, isDisclaimer ? 42 : 105);
    const wrapped = doc.splitTextToSize(line, leftW - 6);
    doc.text(wrapped, margin + 3, termY);
    termY += wrapped.length * 3.6 + 1.8;
  });

  ledgerRows.forEach((row, idx) => {
    const ry = bottomY + idx * rowH;
    if (row.isTotal) {
      doc.setFillColor(241, 245, 249);
      doc.rect(rightX, ry, rightW, rowH, 'F');
    }
    if (idx > 0) {
      doc.setDrawColor(180, 192, 204);
      doc.setLineWidth(row.isTotal ? 0.4 : 0.2);
      doc.line(rightX, ry, rightX + rightW, ry);
    }

    doc.setFont('helvetica', row.isTotal || row.bold ? 'bold' : 'normal');
    doc.setFontSize(row.isTotal ? 8 : 7.5);
    doc.setTextColor(row.isTotal ? 15 : 51, row.isTotal ? 23 : 65, row.isTotal ? 42 : 85);
    doc.text(row.label, rightX + 3, ry + 4.3);
    doc.setTextColor(15, 23, 42);
    doc.text(row.value, rightX + rightW - 3, ry + 4.3, { align: 'right' });
  });

  drawHardwareFooter(
    doc,
    'Price Quotation · Subject to stock confirmation at order placement.',
    quoteRef
  );

  doc.save(`MegaPacific_Quotation_${quoteRef}.pdf`);
};

// Shared bottom two-column certification + totals ledger grid for finance PDF records
const drawCertifiedBottomLedger = (
  doc,
  {
    startY,
    leftTitle,
    leftParagraph,
    leftFooterNote,
    signatureLeftLabel,
    signatureRightLabel,
    ledgerRows,
  }
) => {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const fullW = pageWidth - margin * 2;
  const rightW = 86;
  const leftW = fullW - rightW;
  const rightX = margin + leftW;
  const rowH = 6.6;

  const safeParagraph = sanitizePdfText(leftParagraph);
  const safeFooterNote = sanitizePdfText(leftFooterNote);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  const wrappedParagraph = safeParagraph ? doc.splitTextToSize(safeParagraph, leftW - 7) : [];
  const lineStep = 3.8;
  const minLeftHeight = 14 + wrappedParagraph.length * lineStep + (safeFooterNote ? 6.5 : 0) + 12;
  const ledgerH = Math.max(ledgerRows.length * rowH, minLeftHeight);

  let bottomY = startY;
  if (bottomY + ledgerH + 18 > pageHeight - 16) {
    doc.addPage();
    bottomY = 18;
  }

  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.3);
  doc.rect(margin, bottomY, fullW, ledgerH);
  doc.line(rightX, bottomY, rightX, bottomY + ledgerH);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  doc.text(sanitizePdfText(leftTitle), margin + 3, bottomY + 5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(71, 85, 105);
  wrappedParagraph.forEach((line, idx) => {
    doc.text(line, margin + 3, bottomY + 10 + idx * lineStep);
  });

  if (safeFooterNote) {
    const noteY = bottomY + 10 + wrappedParagraph.length * lineStep + 2.2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(51, 65, 85);
    doc.text(safeFooterNote, margin + 3, noteY);
  }

  const signY = bottomY + ledgerH - 4.5;
  doc.setDrawColor(100, 116, 139);
  doc.line(margin + 3, signY - 3, margin + leftW - 34, signY - 3);
  doc.line(margin + leftW - 30, signY - 3, margin + leftW - 4, signY - 3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.6);
  doc.setTextColor(71, 85, 105);
  doc.text(signatureLeftLabel, margin + 3, signY);
  doc.text(signatureRightLabel, margin + leftW - 30, signY);

  const actualRowH = ledgerH / Math.max(ledgerRows.length, 1);
  ledgerRows.forEach((row, idx) => {
    const ry = bottomY + idx * actualRowH;
    if (row.isTotal) {
      doc.setFillColor(241, 245, 249);
      doc.rect(rightX, ry, rightW, actualRowH, 'F');
    }
    if (idx > 0) {
      doc.setDrawColor(180, 192, 204);
      doc.setLineWidth(row.isTotal ? 0.4 : 0.2);
      doc.line(rightX, ry, rightX + rightW, ry);
    }

    const textY = ry + actualRowH / 2 + 1.2;
    doc.setFont('helvetica', row.isTotal || row.bold ? 'bold' : 'normal');
    doc.setFontSize(row.isTotal ? 8 : 7.5);
    doc.setTextColor(row.isTotal ? 15 : 51, row.isTotal ? 23 : 65, row.isTotal ? 42 : 85);
    doc.text(row.label, rightX + 3, textY);

    if (row.accentColor) {
      doc.setTextColor(...row.accentColor);
    } else {
      doc.setTextColor(15, 23, 42);
    }
    doc.text(row.value, rightX + rightW - 3, textY, { align: 'right' });
  });
};

/**
 * Generate and download an Official Expense / Payment Record (PDF)
 * @param {Object} expense - Reference, category, description, amount, date, status
 */
export const generateExpenseVoucherPDF = (expense) => {
  if (!expense) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const margin = 14;
  const recordRef = String(expense.reference || `EXP-${Date.now().toString().slice(-6)}`).trim();
  const safeFileRef = recordRef.replace(/[^a-zA-Z0-9_-]/g, '');
  const expenseAmount = Number(expense.amount) || 0;
  const categoryText = String(expense.category || 'General Operations');
  const statusLabel = String(expense.status || 'Approved').toUpperCase();

  let currentY = drawHardwareLetterhead(doc, {
    title: 'PAYMENT RECORD',
    subtitle: 'OFFICIAL EXPENSE SLIP',
    docNumberLabel: 'Ref No.:',
    docNumberValue: recordRef,
    dateLabel: 'Date:',
    dateValue: formatShortDate(expense.date),
  });

  currentY = drawMetadataGrid(
    doc,
    currentY,
    'EXPENSE DETAILS',
    [
      { label: 'Reference', value: recordRef, bold: true },
      { label: 'Category', value: categoryText, bold: true },
      { label: 'Logged On', value: formatDate(expense.date) },
    ],
    'AUTHORIZATION & AUDIT',
    [
      { label: 'Division', value: 'Finance & Treasury' },
      { label: 'Currency', value: 'Philippine Peso (PHP)' },
      { label: 'Status', value: statusLabel, bold: true },
    ]
  );

  autoTable(doc, {
    startY: currentY,
    head: [['#', 'REFERENCE', 'CATEGORY', 'DESCRIPTION / DETAILS', 'AMOUNT (PHP)']],
    body: [
      [
        '1',
        recordRef,
        sanitizePdfText(categoryText),
        sanitizePdfText(expense.description || 'Approved company expense'),
        formatPHP(expenseAmount),
      ],
    ],
    theme: 'grid',
    styles: {
      lineColor: [100, 116, 139],
      lineWidth: 0.25,
      cellPadding: 2.8,
      font: 'helvetica',
      textColor: [15, 23, 42],
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 7.5,
    },
    bodyStyles: {
      fontSize: 8,
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 32, fontStyle: 'bold' },
      2: { cellWidth: 30 },
      3: { cellWidth: 'auto' },
      4: { cellWidth: 34, halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: margin, right: margin },
  });

  drawCertifiedBottomLedger(doc, {
    startY: doc.lastAutoTable.finalY + 5,
    leftTitle: 'FINANCE CERTIFICATION & SIGN-OFF',
    leftParagraph:
      'Certified funds released and recorded in the Mega Pacific Finance Ledger for audit and operational reconciliation.',
    leftFooterNote: 'Source: Operating Account · Imus Plant Finance',
    signatureLeftLabel: 'Verified By (Finance Officer)',
    signatureRightLabel: 'Date Approved',
    ledgerRows: [
      { label: 'Category', value: categoryText },
      { label: 'Approval Status', value: statusLabel, bold: true, accentColor: [21, 128, 61] },
      { label: 'TOTAL AMOUNT PAID', value: formatPHP(expenseAmount), isTotal: true },
    ],
  });

  drawHardwareFooter(
    doc,
    'Official Expense & Payment Record · Finance & Treasury Operations.',
    recordRef
  );

  doc.save(`MegaPacific_Payment_Record_${safeFileRef || recordRef}.pdf`);
};

/**
 * Generate and download an Official Customer Refund Record (PDF)
 * @param {Object} refund - Formatted refund record from Finance Refunds Queue
 */
export const generateRefundVoucherPDF = (refund) => {
  if (!refund) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const margin = 14;
  const refundRef = String(refund.id || `REF-${Date.now().toString().slice(-6)}`).trim();
  const safeFileRef = refundRef.replace(/[^a-zA-Z0-9_-]/g, '');
  const refundDate = refund.refundedAt || refund.createdAt;
  const netRefund = Number(refund.amount) || 0;
  const grossPaid = Number(refund.grossPaidAmount) || 0;
  const gatewayFee = Number(refund.gatewayFeeDeducted) || 0;
  const hasGatewayFee = gatewayFee > 0;
  const isCompleted = String(refund.status || '').toLowerCase() === 'completed';
  const statusLabel = isCompleted ? 'REFUND COMPLETED' : String(refund.status || 'PENDING').toUpperCase();

  let currentY = drawHardwareLetterhead(doc, {
    title: 'REFUND RECORD',
    subtitle: 'OFFICIAL REFUND SLIP',
    docNumberLabel: 'Refund No.:',
    docNumberValue: refundRef,
    dateLabel: 'Date:',
    dateValue: formatShortDate(refundDate),
  });

  const safeChannel = sanitizePdfText(refund.paymentMethod || 'Original Payment Channel');
  const safeReason = sanitizePdfText(refund.reason || 'Order cancellation');
  const safeItemsSummary = sanitizePdfText(refund.itemsSummary || '');
  const safeNotes = sanitizePdfText(
    refund.notes || 'Refund released through original customer payment channel and recorded in Finance ledger.'
  );

  currentY = drawMetadataGrid(
    doc,
    currentY,
    'CUSTOMER & ORDER DETAILS',
    [
      { label: 'Customer', value: sanitizePdfText(refund.customerName || 'Customer'), bold: true },
      { label: 'Email', value: sanitizePdfText(refund.customerEmail || 'N/A') },
      { label: 'Contact', value: sanitizePdfText(refund.contactNumber || 'N/A') },
      { label: 'Order Ref.', value: sanitizePdfText(refund.orderId || 'N/A'), bold: true },
    ],
    'RETURN & AUDIT DETAILS',
    [
      { label: 'Sent On', value: formatDate(refundDate) },
      { label: 'Channel', value: safeChannel },
      { label: 'Txn Ref.', value: sanitizePdfText(refund.transactionReference || 'N/A'), bold: true },
      { label: 'Status', value: statusLabel, bold: true },
    ]
  );

  const tableRows = [];
  if (hasGatewayFee) {
    tableRows.push([
      '1',
      'Customer Paid (Gross)',
      `Original payment received for ${refund.orderId || 'order'}`,
      formatPHP(grossPaid),
    ]);
    tableRows.push([
      '2',
      'PayPal Fee Deducted',
      'Non-refundable payment gateway processing fee retained by PayPal',
      `- ${formatPHP(gatewayFee)}`,
    ]);
    tableRows.push([
      '3',
      'Net Refund Released',
      `${safeItemsSummary ? `${safeItemsSummary} · ` : ''}Reason: ${safeReason}`,
      formatPHP(netRefund),
    ]);
  } else {
    tableRows.push([
      '1',
      'Customer Refund Released',
      `${safeItemsSummary ? `${safeItemsSummary} · ` : ''}Reason: ${safeReason}`,
      formatPHP(netRefund),
    ]);
  }

  autoTable(doc, {
    startY: currentY,
    head: [['#', 'REFUND ITEM', 'DETAILS & REASON', 'AMOUNT (PHP)']],
    body: tableRows,
    theme: 'grid',
    styles: {
      lineColor: [100, 116, 139],
      lineWidth: 0.25,
      cellPadding: 2.8,
      font: 'helvetica',
      textColor: [15, 23, 42],
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 7.5,
    },
    bodyStyles: {
      fontSize: 7.9,
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 42, fontStyle: 'bold' },
      2: { cellWidth: 'auto' },
      3: { cellWidth: 34, halign: 'right', fontStyle: 'bold' },
    },
    didParseCell: (hookData) => {
      if (hasGatewayFee && hookData.section === 'body' && hookData.row.index === 1 && hookData.column.index === 3) {
        hookData.cell.styles.textColor = [185, 28, 28];
      }
    },
    margin: { left: margin, right: margin },
  });

  const ledgerRows = [];
  if (hasGatewayFee) {
    ledgerRows.push({ label: 'Customer Paid (Gross)', value: formatPHP(grossPaid) });
    ledgerRows.push({
      label: 'PayPal Fee Deducted',
      value: `- ${formatPHP(gatewayFee)}`,
      accentColor: [185, 28, 28],
    });
  }
  ledgerRows.push({ label: 'Order Reference', value: refund.orderId || 'N/A', bold: true });
  ledgerRows.push({
    label: 'NET REFUND SENT',
    value: formatPHP(netRefund),
    isTotal: true,
    accentColor: [21, 128, 61],
  });
  ledgerRows.push({
    label: 'Refund Status',
    value: statusLabel,
    bold: true,
    accentColor: isCompleted ? [21, 128, 61] : [180, 83, 9],
  });

  drawCertifiedBottomLedger(doc, {
    startY: doc.lastAutoTable.finalY + 5,
    leftTitle: 'FINANCE NOTES & CERTIFICATION',
    leftParagraph: safeNotes,
    leftFooterNote: `Processed by: ${sanitizePdfText(refund.processedBy || 'Finance Department')}`,
    signatureLeftLabel: 'Authorized By (Finance)',
    signatureRightLabel: 'Date Verified',
    ledgerRows,
  });

  drawHardwareFooter(
    doc,
    'Official Customer Refund Record · Mega Pacific Finance Department.',
    refundRef
  );

  doc.save(`MegaPacific_Refund_Record_${safeFileRef || refundRef}.pdf`);
};


