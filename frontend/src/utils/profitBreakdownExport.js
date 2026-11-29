import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx-js-style';

const formatPdfPeso = (value) => {
  const num = Number(value) || 0;
  const sign = num < 0 ? '-' : '';
  return `${sign}PHP ${Math.abs(num).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

// Export a full Profit Computation, All Product Sales, Operating Expenses, and Settlement PDF report
export const exportProfitBreakdownPdf = (reportData, portalTitle = 'Owner & Finance Financial Audit') => {
  if (!reportData) return;

  const doc = new jsPDF();
  const rec = reportData.reconciliation || {};
  const equationRows = Array.isArray(reportData.equationRows) ? reportData.equationRows : [];
  const productSales = Array.isArray(reportData.productSales) ? reportData.productSales : [];

  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text('MEGA PACIFIC METAL AND STEEL ROOFING SYSTEM', 14, 13);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`${portalTitle.toUpperCase()} — PROFIT & PRODUCT SALES REPORT`, 14, 21);

  doc.setTextColor(51, 65, 85);
  doc.setFontSize(9);
  doc.text(`Reporting Period: ${reportData.periodLabel || 'All Time'}`, 14, 36);
  doc.text(`Generated: ${new Date(reportData.generatedAt || Date.now()).toLocaleString('en-PH')}`, 14, 42);

  autoTable(doc, {
    startY: 48,
    head: [['Key Financial Metric', 'Amount / Figure']],
    body: [
      ['Collected Product Sales', formatPdfPeso(rec.collectedProductSales)],
      ['Collected Delivery Fees', formatPdfPeso(rec.collectedDeliveryFees)],
      ['Gross Collected Revenue', formatPdfPeso(rec.grossCollectedRevenue)],
      ['PayPal Gateway Fees (3.9% + PHP 15.00)', formatPdfPeso(-Math.abs(rec.totalGatewayFees || 0))],
      ['Net Revenue After Gateway Fees', formatPdfPeso(rec.netRevenueAfterGatewayFees)],
      ['Total Approved Operating Expenses', formatPdfPeso(-Math.abs(rec.totalOperatingExpenses || 0))],
      ['Overall Net Profit', formatPdfPeso(rec.netProfit)],
      ['Profit Margin', `${rec.profitMargin || 0}%`],
      ['Pending 50% Balance (Awaiting Delivery/Pick-up)', formatPdfPeso(rec.pendingBalanceTotal)],
      ['Est. 12% Value Added Tax (BIR Reference)', formatPdfPeso(rec.vat12)],
      ['Net Sales (Excluding 12% VAT)', formatPdfPeso(rec.netSales)]
    ],
    theme: 'striped',
    headStyles: { fillColor: [37, 99, 235], fontStyle: 'bold' },
    styles: { fontSize: 8.5 }
  });

  const eqStartY = doc.lastAutoTable.finalY + 8;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Step-by-Step Profit Computation Breakdown', 14, eqStartY);

  autoTable(doc, {
    startY: eqStartY + 4,
    head: [['Step', 'Classification', 'Line Item', 'Amount']],
    body: equationRows.map((row) => [
      row.sign || '',
      row.category || '',
      row.label || '',
      formatPdfPeso(row.amount)
    ]),
    theme: 'grid',
    headStyles: { fillColor: [51, 65, 85], fontStyle: 'bold' },
    styles: { fontSize: 8 }
  });

  doc.addPage();
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`All Product Sales Breakdown (${productSales.length} Products)`, 14, 18);

  autoTable(doc, {
    startY: 23,
    head: [['Product', 'Type', 'Orders', 'Units', 'Meters', 'Billed', 'Collected', 'Share']],
    body:
      productSales.length > 0
        ? productSales.map((p) => [
            p.name,
            p.type,
            String(p.ordersCount || 0),
            String(p.unitsSold || 0),
            p.totalMeters > 0 ? `${Number(p.totalMeters).toFixed(2)}m` : '-',
            formatPdfPeso(p.billedSubtotal),
            formatPdfPeso(p.collectedRevenue),
            `${p.sharePercent || 0}%`
          ])
        : [['No product sales recorded in this period', '-', '0', '0', '-', 'PHP 0.00', 'PHP 0.00', '0%']],
    theme: 'striped',
    headStyles: { fillColor: [16, 185, 129], fontStyle: 'bold' },
    styles: { fontSize: 7.8 }
  });

  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Mega Pacific Financial System • Page ${i} of ${pageCount}`,
      105,
      290,
      { align: 'center' }
    );
  }

  doc.save(`MegaPacific_Profit_Product_Sales_${reportData.period || 'all'}_${Date.now().toString().slice(-4)}.pdf`);
};

// Export a multi-sheet Excel workbook with Profit Equation, All Product Sales, Operating Expenses, and Orders
export const exportProfitBreakdownExcel = (reportData, portalTitle = 'Mega Pacific Financial Report') => {
  if (!reportData) return;

  const rec = reportData.reconciliation || {};
  const equationRows = Array.isArray(reportData.equationRows) ? reportData.equationRows : [];
  const productSales = Array.isArray(reportData.productSales) ? reportData.productSales : [];
  const operatingItems = Array.isArray(reportData.operatingExpenses?.items)
    ? reportData.operatingExpenses.items
    : [];
  const refundItems = Array.isArray(reportData.refundAudit?.items)
    ? reportData.refundAudit.items
    : [];
  const settledOrders = Array.isArray(reportData.settledOrders) ? reportData.settledOrders : [];

  const pnlRows = [
    [`MEGA PACIFIC METAL AND STEEL ROOFING SYSTEM — ${portalTitle.toUpperCase()}`],
    ['Reporting Period:', reportData.periodLabel || 'All Time'],
    ['Generated Date:', new Date(reportData.generatedAt || Date.now()).toLocaleString('en-PH')],
    [],
    ['SUMMARY METRICS', 'AMOUNT (PHP)'],
    ['Collected Product Sales', rec.collectedProductSales || 0],
    ['Collected Delivery Fees', rec.collectedDeliveryFees || 0],
    ['Gross Collected Revenue', rec.grossCollectedRevenue || 0],
    ['PayPal Gateway Fees (3.9% + PHP 15.00)', rec.totalGatewayFees || 0],
    ['Net Revenue After Gateway Fees', rec.netRevenueAfterGatewayFees || 0],
    ['Total Approved Operating Expenses', rec.totalOperatingExpenses || 0],
    ['Overall Net Profit', rec.netProfit || 0],
    ['Profit Margin %', `${rec.profitMargin || 0}%`],
    ['Pending 50% Balance', rec.pendingBalanceTotal || 0],
    ['Est. 12% VAT (BIR Reference)', rec.vat12 || 0],
    ['Net Sales (Excluding 12% VAT)', rec.netSales || 0],
    [],
    ['STEP', 'CLASSIFICATION', 'LINE ITEM', 'DETAIL', 'AMOUNT (PHP)'],
    ...equationRows.map((row) => [
      row.sign || '',
      row.category || '',
      row.label || '',
      row.detail || '',
      row.amount || 0
    ])
  ];

  const wb = XLSX.utils.book_new();
  const wsPnl = XLSX.utils.aoa_to_sheet(pnlRows);
  wsPnl['!cols'] = [{ wch: 8 }, { wch: 22 }, { wch: 38 }, { wch: 48 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, wsPnl, 'Profit Breakdown');

  const prodRows = [
    ['PRODUCT NAME', 'TYPE', 'ORDERS', 'UNITS SOLD', 'TOTAL METERS', 'BILLED SUBTOTAL (PHP)', 'COLLECTED SALES (PHP)', 'PENDING 50% (PHP)', 'SHARE %'],
    ...productSales.map((p) => [
      p.name,
      p.type,
      p.ordersCount || 0,
      p.unitsSold || 0,
      p.totalMeters || 0,
      p.billedSubtotal || 0,
      p.collectedRevenue || 0,
      p.pendingBalance || 0,
      `${p.sharePercent || 0}%`
    ])
  ];
  const wsProd = XLSX.utils.aoa_to_sheet(prodRows);
  wsProd['!cols'] = [
    { wch: 28 }, { wch: 16 }, { wch: 10 }, { wch: 12 }, { wch: 14 },
    { wch: 20 }, { wch: 20 }, { wch: 18 }, { wch: 10 }
  ];
  XLSX.utils.book_append_sheet(wb, wsProd, 'All Product Sales');

  const expRows = [
    ['TYPE', 'REFERENCE', 'DATE', 'CATEGORY', 'DESCRIPTION', 'AMOUNT (PHP)', 'STATUS'],
    ...operatingItems.map((e) => [
      'Operating Expense',
      e.reference,
      e.dateStr,
      e.category,
      e.description,
      e.amount,
      e.status
    ]),
    ...refundItems.map((e) => [
      'Refund Audit (Excluded from Net Profit)',
      e.reference,
      e.dateStr,
      e.category,
      e.description,
      e.amount,
      e.status
    ])
  ];
  const wsExp = XLSX.utils.aoa_to_sheet(expRows);
  wsExp['!cols'] = [{ wch: 28 }, { wch: 16 }, { wch: 14 }, { wch: 18 }, { wch: 36 }, { wch: 16 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, wsExp, 'Operating Expenses');

  const ordRows = [
    [
      'ORDER ID', 'DATE', 'CUSTOMER', 'SERVICE TYPE', 'PAYMENT MODE', 'PAYMENT STATUS',
      'PRODUCT SUBTOTAL (PHP)', 'DELIVERY FEE (PHP)', 'BILLED TOTAL (PHP)',
      'COLLECTED (PHP)', 'PAYPAL FEE (PHP)', 'NET RECEIVED (PHP)', 'PENDING 50% (PHP)'
    ],
    ...settledOrders.map((o) => [
      o.id,
      o.date,
      o.customer,
      o.fulfillmentType || 'Delivery',
      o.paymentMode,
      o.paymentStatus,
      o.productSubtotal || 0,
      o.deliveryFee || 0,
      o.billedTotal || o.total || 0,
      o.collectedAmount || 0,
      o.gatewayFee || 0,
      o.netReceivedAmount || 0,
      o.pendingBalance || 0
    ])
  ];
  const wsOrd = XLSX.utils.aoa_to_sheet(ordRows);
  wsOrd['!cols'] = [
    { wch: 12 }, { wch: 14 }, { wch: 24 }, { wch: 14 }, { wch: 30 }, { wch: 20 },
    { wch: 20 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 16 }, { wch: 18 }, { wch: 18 }
  ];
  XLSX.utils.book_append_sheet(wb, wsOrd, 'Order Settlements');

  XLSX.writeFile(wb, `MegaPacific_Profit_Product_Sales_${reportData.period || 'all'}_${Date.now().toString().slice(-4)}.xlsx`);
};
