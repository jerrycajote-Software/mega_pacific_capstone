import React, { useState } from 'react';
import { CustomCloseIcon as CloseIcon } from './icons';
import { generateReceiptPDF } from '../utils/documentGenerator';
import { getOrderProofCopy } from '../utils/orderProofLabels';
import { formatOrderNumber } from '../utils/orderNumberFormatter';
import ProofImagePreviewModal from './ProofImagePreviewModal';
import { computeVatInclusiveBreakdown } from '../utils/vatCalculator';

const formatCurrency = (val) => {
  const num = Number(val) || 0;
  return `₱${num.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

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

const formatPaymentTerms = (rawMode, isPickup) => {
  if (!rawMode) return isPickup ? 'Cash at Store Pick-up' : 'Cash on Delivery';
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
  if (lower.includes('paypal')) return 'PayPal (Paid in Full)';
  if (lower.includes('gcash')) return 'GCash (Paid in Full)';
  if (lower.includes('card') || lower.includes('credit')) return 'Credit / Debit Card';
  return String(rawMode);
};

const buildOrderAddress = (order, isPickup) => {
  if (isPickup) {
    return '379 Aguinaldo Highway, Anabu 1-C, Imus City, Cavite';
  }
  const base = order.shippingAddress || order.address || order.cityProvince || '';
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
  return combined.filter(Boolean).join(', ') || 'N/A';
};

const OfficialReceiptModal = ({
  open,
  onClose,
  order,
  onVerifyPayment,
  isProcessing = false,
  readOnly = false,
}) => {
  const [proofPreviewOpen, setProofPreviewOpen] = useState(false);

  if (!open || !order) return null;

  const items = order.items || [];
  const itemsSubtotal = items.reduce((sum, item) => {
    const len = item.customLength ? parseFloat(item.customLength) : 1;
    const unitPrice = parseFloat(item.price ?? item.unitPrice ?? 0);
    const qty = Number(item.quantity) || 1;
    return sum + unitPrice * len * qty;
  }, 0);

  const totalAmount = Number(order.total ?? order.totalAmount) || itemsSubtotal;
  const isPickup = (order.fulfillmentType || '').toLowerCase() === 'pickup';
  const deliveryFee = isPickup ? 0 : Math.max(0, Math.round((totalAmount - itemsSubtotal) * 100) / 100);
  const { vatableSales, vatAmount } = computeVatInclusiveBreakdown(totalAmount);

  const isPending50Balance = (order.paymentStatus || '').toLowerCase().includes('50%');
  const isPaidFull = (order.paymentStatus || '').toLowerCase() === 'paid';
  const downpayment = isPending50Balance ? Math.round(totalAmount * 0.5 * 100) / 100 : (isPaidFull ? totalAmount : 0);
  const balanceRemaining = isPending50Balance ? Math.max(0, totalAmount - downpayment) : 0;

  const orderNum = formatOrderNumber(order);
  const orderDate = order.createdAt || order.dateOrdered || order.orderDate;
  const showVerificationControls = Boolean(onVerifyPayment) && !readOnly && order.orderStatus === 'sales_approved';

  const handleDownloadReceiptPdf = () => {
    generateReceiptPDF(order);
  };

  const handleConfirmPaymentVerification = () => {
    if (onVerifyPayment && !isProcessing) {
      onVerifyPayment(order);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.75)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1300,
        padding: '1.25rem',
      }}
    >
      <div
        style={{
          backgroundColor: 'var(--bg-secondary)',
          color: 'var(--text-primary)',
          width: '100%',
          maxWidth: '860px',
          maxHeight: '90vh',
          borderRadius: '10px',
          border: '1px solid var(--border)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Modal Chrome Header */}
        <div
          style={{
            padding: '1rem 1.5rem',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: 'var(--bg-primary)',
            flexShrink: 0,
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
              Sales Invoice &amp; Receipt Preview — {orderNum}
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              VAT-inclusive itemized invoice and handover record
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt preview"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CloseIcon sx={{ fontSize: 20 }} />
          </button>
        </div>

        {/* Printable Hardware Sales Invoice Paper Sheet */}
        <div
          className="official-receipt-modal-body"
          style={{
            padding: '1.25rem 1.5rem',
            overflowY: 'auto',
            overflowX: 'hidden',
            flex: '1 1 auto',
            minHeight: 0,
            overscrollBehavior: 'contain',
          }}
        >
          {showVerificationControls && (
            <div
              style={{
                backgroundColor: 'rgba(234, 179, 8, 0.08)',
                border: '1px solid rgba(234, 179, 8, 0.35)',
                borderRadius: '8px',
                padding: '0.85rem 1rem',
                fontSize: '0.83rem',
                color: 'var(--text-primary)',
                lineHeight: 1.5,
                marginBottom: '1rem',
              }}
            >
              <strong style={{ color: '#b45309' }}>Receipt Verification Notice:</strong> Please review the invoice details below before confirming payment verification.
            </div>
          )}

          <div
            style={{
              backgroundColor: '#ffffff',
              color: '#0f172a',
              border: '1px solid #64748b',
              padding: '1.5rem',
            }}
          >
            {/* Monochrome Hardware Letterhead + Sharp Stamp Box */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '1rem',
                paddingBottom: '1rem',
                borderBottom: '3px double #0f172a',
              }}
            >
              <div>
                <h4 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, letterSpacing: '0.01em', color: '#0f172a' }}>
                  MEGA PACIFIC METAL AND STEEL CORP.
                </h4>
                <p style={{ margin: '3px 0 0', fontSize: '0.76rem', color: '#475569' }}>
                  Roofing Supply, Custom Rollforming &amp; Construction Hardware
                </p>
                <p style={{ margin: '2px 0 0', fontSize: '0.74rem', color: '#475569' }}>
                  Plant &amp; Yard: 379 Aguinaldo Highway, Anabu 1-C, Imus City, Cavite
                </p>
                <p style={{ margin: '2px 0 0', fontSize: '0.74rem', color: '#475569' }}>
                  Tel: (046) 416-9217 | Mobile: 0917-277-7727 | megapacificmetal@gmail.com
                </p>
              </div>

              <div
                style={{
                  border: '1.5px solid #0f172a',
                  minWidth: '215px',
                  fontSize: '0.78rem',
                }}
              >
                <div
                  style={{
                    backgroundColor: '#f1f5f9',
                    borderBottom: '1px solid #0f172a',
                    padding: '4px 10px',
                    textAlign: 'center',
                    fontWeight: 900,
                    letterSpacing: '0.04em',
                    color: '#0f172a',
                  }}
                >
                  SALES INVOICE
                </div>
                <div style={{ padding: '6px 10px', display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                  <span style={{ color: '#475569' }}>Invoice No.:</span>
                  <strong style={{ color: '#0f172a' }}>{orderNum}</strong>
                </div>
                <div style={{ padding: '0 10px 6px', display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                  <span style={{ color: '#475569' }}>Date:</span>
                  <strong style={{ color: '#0f172a' }}>{formatShortDate(orderDate)}</strong>
                </div>
              </div>
            </div>

            {/* Sharp Rectangular Sold To / Transaction Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                border: '1px solid #64748b',
                marginTop: '1rem',
                fontSize: '0.8rem',
              }}
            >
              <div style={{ borderRight: '1px solid #94a3b8' }}>
                <div
                  style={{
                    backgroundColor: '#f8fafc',
                    borderBottom: '1px solid #94a3b8',
                    padding: '5px 10px',
                    fontWeight: 800,
                    fontSize: '0.73rem',
                    letterSpacing: '0.03em',
                    color: '#0f172a',
                  }}
                >
                  {isPickup ? 'SOLD TO / PICK-UP CUSTOMER' : 'SOLD TO / DELIVER TO'}
                </div>
                <div style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: '4px', color: '#334155' }}>
                  <div><span style={{ color: '#64748b' }}>Customer:</span> <strong style={{ color: '#0f172a' }}>{order.shippingName || order.customerName || 'Valued Customer'}</strong></div>
                  <div><span style={{ color: '#64748b' }}>Address:</span> {buildOrderAddress(order, isPickup)}</div>
                  <div><span style={{ color: '#64748b' }}>Contact:</span> {order.shippingContactNumber || order.contactNumber || 'N/A'}</div>
                  <div><span style={{ color: '#64748b' }}>Email:</span> {order.customerEmail || 'N/A'}</div>
                </div>
              </div>

              <div>
                <div
                  style={{
                    backgroundColor: '#f8fafc',
                    borderBottom: '1px solid #94a3b8',
                    padding: '5px 10px',
                    fontWeight: 800,
                    fontSize: '0.73rem',
                    letterSpacing: '0.03em',
                    color: '#0f172a',
                  }}
                >
                  TRANSACTION DETAILS
                </div>
                <div style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: '4px', color: '#334155' }}>
                  <div><span style={{ color: '#64748b' }}>Ordered On:</span> {formatDate(orderDate)}</div>
                  <div><span style={{ color: '#64748b' }}>Handover:</span> <strong style={{ color: '#0f172a' }}>{isPickup ? 'Store / Plant Pick-up' : 'Truck Delivery'}</strong></div>
                  <div><span style={{ color: '#64748b' }}>Terms:</span> {formatPaymentTerms(order.paymentMode || order.paymentMethod, isPickup)}</div>
                  <div>
                    <span style={{ color: '#64748b' }}>Status:</span>{' '}
                    <strong style={{ color: isPaidFull ? '#15803d' : isPending50Balance ? '#b45309' : '#0f172a' }}>
                      {isPending50Balance
                        ? '50% DOWNPAYMENT PAID'
                        : isPaidFull
                          ? 'PAID IN FULL'
                          : String(order.paymentStatus || 'Pending').toUpperCase()}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Hardware Grid Item Table */}
            <div style={{ overflowX: 'auto', marginTop: '1rem' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '0.8rem',
                  border: '1px solid #64748b',
                }}
              >
                <thead>
                  <tr style={{ backgroundColor: '#f1f5f9', color: '#0f172a', fontSize: '0.72rem' }}>
                    <th style={{ padding: '6px 8px', border: '1px solid #94a3b8', textAlign: 'center', width: '52px' }}>QTY</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #94a3b8', textAlign: 'center', width: '68px' }}>UNIT</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #94a3b8', textAlign: 'left' }}>ITEM DESCRIPTION &amp; SPECIFICATIONS</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #94a3b8', textAlign: 'right', width: '115px' }}>UNIT RATE</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #94a3b8', textAlign: 'right', width: '125px' }}>AMOUNT (PHP)</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, idx) => {
                    const gauge = item.thickness || '0.35mm';
                    const color = item.color || 'Standard';
                    const isLengthProfile = Boolean(item.customLength);
                    const lengthStr = isLengthProfile ? `${Number(item.customLength).toFixed(2)}m cut` : 'Standard';
                    const qty = Number(item.quantity) || 1;
                    const unitLabel = isLengthProfile ? (qty === 1 ? 'sheet' : 'sheets') : (qty === 1 ? 'pc' : 'pcs');
                    const lenMultiplier = isLengthProfile ? Number(item.customLength) : 1;
                    const unitPrice = Number(item.price ?? item.unitPrice ?? 0);
                    const lineTotal = unitPrice * lenMultiplier * qty;

                    return (
                      <tr key={item.id || idx}>
                        <td style={{ padding: '7px 8px', border: '1px solid #94a3b8', textAlign: 'center', fontWeight: 700 }}>{qty}</td>
                        <td style={{ padding: '7px 8px', border: '1px solid #94a3b8', textAlign: 'center', color: '#475569' }}>{unitLabel}</td>
                        <td style={{ padding: '7px 8px', border: '1px solid #94a3b8' }}>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>
                            {item.productName || item.product?.name || `Item #${idx + 1}`}
                          </div>
                          <div style={{ fontSize: '0.73rem', color: '#475569', marginTop: '2px' }}>
                            {gauge} Gauge · {color} · {lengthStr}
                          </div>
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #94a3b8', textAlign: 'right', color: '#475569', fontVariantNumeric: 'tabular-nums' }}>
                          {formatCurrency(unitPrice)}{isLengthProfile ? '/m' : ''}
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #94a3b8', textAlign: 'right', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                          {formatCurrency(lineTotal)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Bottom Joined Accounting Ledger + Conforme Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                border: '1px solid #64748b',
                marginTop: '0.85rem',
                fontSize: '0.8rem',
              }}
            >
              <div style={{ padding: '10px 12px', borderRight: '1px solid #94a3b8', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '16px' }}>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0f172a', marginBottom: '4px' }}>
                    {isPickup ? 'PICK-UP RELEASE & AGREEMENT' : 'DELIVERY INSTRUCTIONS & AGREEMENT'}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#475569', lineHeight: 1.5 }}>
                    {isPickup
                      ? 'Present this Sales Invoice or order number at our Imus City yard when claiming cut sheets.'
                      : 'Sheets are loaded directly from our Imus plant. Please inspect materials upon unloading before signing receipt.'}
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', paddingTop: '8px', fontSize: '0.7rem', color: '#475569' }}>
                  <div style={{ flex: 1, borderTop: '1px solid #64748b', paddingTop: '3px' }}>Received / Confirm By</div>
                  <div style={{ width: '95px', borderTop: '1px solid #64748b', paddingTop: '3px' }}>Date</div>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 10px', borderBottom: '1px solid #cbd5e1' }}>
                  <span style={{ color: '#475569' }}>Items Subtotal</span>
                  <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(itemsSubtotal)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 10px', borderBottom: '1px solid #cbd5e1' }}>
                  <span style={{ color: '#475569' }}>{isPickup ? 'Store Pick-up Fee' : 'Truck Delivery Fee'}</span>
                  <strong style={{ color: isPickup ? '#15803d' : '#0f172a', fontVariantNumeric: 'tabular-nums' }}>
                    {isPickup ? 'FREE (₱0.00)' : formatCurrency(deliveryFee)}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 10px', borderBottom: '1px solid #cbd5e1' }}>
                  <span style={{ color: '#475569' }}>VATable Sales</span>
                  <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(vatableSales)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 10px', borderBottom: '1px solid #94a3b8' }}>
                  <span style={{ color: '#475569' }}>VAT (12% Included)</span>
                  <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(vatAmount)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 10px', backgroundColor: '#f1f5f9', borderBottom: '1px solid #94a3b8', fontWeight: 900, fontSize: '0.88rem' }}>
                  <span>TOTAL (VAT-INCLUSIVE)</span>
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(totalAmount)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 10px', borderBottom: isPending50Balance ? '1px solid #cbd5e1' : 'none', color: '#15803d', fontWeight: 700 }}>
                  <span>{isPending50Balance ? '50% Downpayment Paid' : 'Amount Paid'}</span>
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(downpayment)}</span>
                </div>
                {isPending50Balance && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 10px', color: '#b45309', fontWeight: 700 }}>
                    <span>{isPickup ? 'Balance (Pick-up)' : 'Balance (Delivery)'}</span>
                    <span style={{ fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(balanceRemaining)}</span>
                  </div>
                )}
              </div>
            </div>

            {order.paymentProofUrl && (() => {
              const proofCopy = getOrderProofCopy(order);
              return (
                <div
                  style={{
                    marginTop: '0.85rem',
                    padding: '0.75rem 1rem',
                    border: '1px solid #94a3b8',
                    backgroundColor: '#f8fafc',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '1rem',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setProofPreviewOpen(true)}
                    aria-label="View attached proof image"
                    style={{
                      padding: 0,
                      border: 'none',
                      background: 'transparent',
                      cursor: 'pointer',
                      display: 'inline-flex',
                    }}
                  >
                    <img
                      src={order.paymentProofUrl}
                      alt={proofCopy.receiptHeading}
                      style={{
                        width: '72px',
                        height: '72px',
                        objectFit: 'cover',
                        border: '1px solid #94a3b8',
                      }}
                    />
                  </button>
                  <div style={{ fontSize: '0.8rem', lineHeight: 1.5, color: '#334155' }}>
                    <div style={{ fontWeight: 700, color: '#15803d' }}>
                      {proofCopy.receiptHeading}
                    </div>
                    <div style={{ fontSize: '0.73rem', color: '#64748b' }}>
                      Click image to inspect full photo.
                    </div>
                    {order.balanceConfirmedByName && (
                      <div>
                        Confirmed by: <strong>{order.balanceConfirmedByName}</strong>
                      </div>
                    )}
                    {order.balanceConfirmedAt && (
                      <div>
                        Confirmed on: <strong>{formatDate(order.balanceConfirmedAt)}</strong>
                      </div>
                    )}
                  </div>
                  <ProofImagePreviewModal
                    open={proofPreviewOpen}
                    imageUrl={order.paymentProofUrl}
                    title={proofCopy.receiptHeading}
                    subtitle={order.balanceConfirmedAt ? `Confirmed on ${formatDate(order.balanceConfirmedAt)}` : ''}
                    downloadFileName={`MegaPacific_Proof_${orderNum.replace('#', '')}.jpg`}
                    onClose={() => setProofPreviewOpen(false)}
                  />
                </div>
              );
            })()}
          </div>
        </div>

        {/* Footer Actions */}
        <div
          style={{
            padding: '1rem 1.5rem',
            borderTop: '1px solid var(--border)',
            backgroundColor: 'var(--bg-primary)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            onClick={handleDownloadReceiptPdf}
            style={{
              padding: '9px 18px',
              fontSize: '0.84rem',
              fontWeight: 700,
              color: 'var(--text-primary)',
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
              borderRadius: '8px',
              cursor: 'pointer',
            }}
          >
            Download Official Receipt (PDF)
          </button>

          {showVerificationControls && (
            <button
              type="button"
              onClick={handleConfirmPaymentVerification}
              disabled={isProcessing}
              style={{
                padding: '9px 20px',
                fontSize: '0.85rem',
                fontWeight: 700,
                color: '#ffffff',
                backgroundColor: isProcessing ? '#64748b' : '#16a34a',
                border: '1px solid transparent',
                borderRadius: '8px',
                cursor: isProcessing ? 'not-allowed' : 'pointer',
                opacity: isProcessing ? 0.7 : 1,
              }}
            >
              {isProcessing ? 'Verifying Payment...' : 'Confirm Payment Verification'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default OfficialReceiptModal;
