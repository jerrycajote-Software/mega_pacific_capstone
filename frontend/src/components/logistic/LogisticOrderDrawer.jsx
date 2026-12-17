import React from 'react';
import {
  CustomCloseIcon as CloseIcon,
  CustomStorefrontIcon as StorefrontIcon
} from '../icons';
import { getOrderProofCopy } from '../../utils/orderProofLabels';
import LogisticOrderReceiptSection from './LogisticOrderReceiptSection';

const formatPeso = (amount) =>
  `₱${Number(amount || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const LogisticOrderDrawer = ({
  order,
  checkIsOrderPending50,
  updating,
  onClose,
  onPreviewProof,
  onUpdateStatus,
  onInitiateCompletion,
  onOpenMissingProofUpload,
  onViewOfficialReceipt,
  onDownloadReceiptPdf,
}) => {
  if (!order) return null;

  const modalIsPending50 = checkIsOrderPending50(order);
  const modalPendingBalance = order.pendingBalanceAmount ?? Math.round((order.totalAmount || 0) * 0.5 * 100) / 100;
  const modalCollected = order.collectedAmount ?? Math.max(0, (order.totalAmount || 0) - modalPendingBalance);
  const modalProofCopy = getOrderProofCopy(order);
  const isPickup = order.fulfillmentType === 'Pickup';
  const isCompletedOrDelivered = order.orderStatus === 'completed' || order.orderStatus === 'delivered';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1250,
        backgroundColor: 'rgba(15, 23, 42, 0.45)',
        display: 'flex',
        justifyContent: 'flex-end',
      }}
    >
      <div
        className="erp-drawer-enter"
        style={{
          width: '100%',
          maxWidth: 540,
          height: '100vh',
          backgroundColor: 'var(--erp-surface)',
          borderLeft: '1px solid var(--erp-border)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--erp-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexShrink: 0,
          }}
        >
          <div>
            <div className="erp-mono" style={{ fontSize: 15, fontWeight: 700, color: 'var(--erp-text)' }}>
              Order Details — {order.id}
            </div>
            <div style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 2 }}>
              Ordered: {new Date(order.dateOrdered).toLocaleString('en-US', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })} PHT
            </div>
          </div>
          <button
            type="button"
            aria-label="Close order details"
            onClick={onClose}
            style={{
              width: 32,
              height: 32,
              borderRadius: 6,
              border: '1px solid var(--erp-border)',
              backgroundColor: 'var(--erp-surface)',
              color: 'var(--erp-text-muted)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <CloseIcon sx={{ fontSize: 17 }} />
          </button>
        </div>

        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {modalIsPending50 ? (
            <div
              style={{
                background: 'var(--erp-warning-soft)',
                border: '1px solid rgba(180, 83, 9, 0.28)',
                borderRadius: 6,
                padding: '12px 14px',
                fontSize: 13,
                flexShrink: 0,
              }}
            >
              <div className="erp-tabular" style={{ fontWeight: 700, color: 'var(--erp-warning)' }}>
                Pending 50% Balance to Collect: ₱{modalPendingBalance.toLocaleString()}
              </div>
              <div style={{ color: 'var(--erp-text-secondary)', marginTop: 4, lineHeight: 1.45, fontSize: 12.5 }}>
                50% Downpayment Paid (₱{modalCollected.toLocaleString()}). Collect the remaining 50% and attach a proof photo when marking this order completed.
              </div>
            </div>
          ) : (
            <div
              className="erp-tabular"
              style={{
                background: 'var(--erp-success-soft)',
                border: '1px solid rgba(21, 128, 61, 0.25)',
                borderRadius: 6,
                padding: '10px 14px',
                fontSize: 13,
                color: 'var(--erp-success)',
                fontWeight: 600,
                flexShrink: 0,
              }}
            >
              Payment Status: Paid in Full (₱{(order.totalAmount || 0).toLocaleString()})
            </div>
          )}

          {order.paymentProofUrl && (
            <div
              style={{
                background: 'var(--erp-subtle)',
                border: '1px solid rgba(21, 128, 61, 0.28)',
                borderRadius: 6,
                padding: 12,
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
                flexShrink: 0,
              }}
            >
              <button
                type="button"
                onClick={() =>
                  onPreviewProof({
                    open: true,
                    imageUrl: order.paymentProofUrl,
                    title: modalProofCopy.heading,
                    subtitle: order.balanceConfirmedAt
                      ? `Recorded on ${new Date(order.balanceConfirmedAt).toLocaleString('en-US', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })} PHT`
                      : '',
                    downloadFileName: `MegaPacific_Proof_${String(order.id || 'Order').replace('#', '')}.jpg`,
                  })
                }
                aria-label="View attached proof photo"
                style={{ padding: 0, border: 'none', background: 'transparent', cursor: 'pointer', display: 'inline-flex', borderRadius: 6 }}
              >
                <img
                  src={order.paymentProofUrl}
                  alt={modalProofCopy.heading}
                  style={{ width: 68, height: 68, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--erp-border)' }}
                />
              </button>
              <div style={{ fontSize: 12.5 }}>
                <div style={{ fontWeight: 700, color: 'var(--erp-success)' }}>{modalProofCopy.heading}</div>
                {order.balanceConfirmedByName && (
                  <div style={{ color: 'var(--erp-text-secondary)', marginTop: 2 }}>Confirmed by: {order.balanceConfirmedByName}</div>
                )}
                {order.balanceConfirmedAt && (
                  <div style={{ color: 'var(--erp-text-muted)', fontSize: 11.5, marginTop: 2 }}>
                    {new Date(order.balanceConfirmedAt).toLocaleString('en-US', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })} PHT
                  </div>
                )}
              </div>
            </div>
          )}

          {isPickup && (
            <div
              style={{
                background: order.orderStatus === 'ready_for_pickup' ? 'var(--erp-success-soft)' : 'var(--erp-accent-soft)',
                border: '1px solid',
                borderColor: order.orderStatus === 'ready_for_pickup' ? 'rgba(21, 128, 61, 0.28)' : 'var(--erp-accent-border)',
                borderRadius: 6,
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                flexShrink: 0,
              }}
            >
              <StorefrontIcon sx={{ fontSize: 22, color: order.orderStatus === 'ready_for_pickup' ? 'var(--erp-success)' : 'var(--erp-accent-text)' }} />
              <div>
                <div style={{ fontWeight: 700, fontSize: 12.5, color: order.orderStatus === 'ready_for_pickup' ? 'var(--erp-success)' : 'var(--erp-accent-text)' }}>
                  {order.orderStatus === 'ready_for_pickup'
                    ? 'CUSTOMER NOTIFIED: READY FOR STORE PICK-UP'
                    : 'CUSTOMER CHOSE STORE / PLANT PICK-UP'}
                </div>
                <div style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 2 }}>
                  {order.orderStatus === 'ready_for_pickup'
                    ? 'Customer has been notified to pick up sheets at Imus Plant.'
                    : 'Once cutting and preparation are complete, notify the customer below.'}
                </div>
              </div>
            </div>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 12,
              padding: 14,
              borderRadius: 6,
              border: '1px solid var(--erp-border)',
              backgroundColor: 'var(--erp-subtle)',
              flexShrink: 0,
            }}
          >
            <div>
              <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--erp-text-muted)', fontWeight: 600 }}>
                Customer Info
              </div>
              <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--erp-text)', marginTop: 4 }}>{order.customerName}</div>
              {order.contactNumber && (
                <div style={{ fontSize: 12, color: 'var(--erp-text-secondary)', marginTop: 2 }}>{order.contactNumber}</div>
              )}
              <div style={{ fontSize: 12, color: 'var(--erp-text-muted)', wordBreak: 'break-word', marginTop: 2 }}>{order.customerEmail}</div>
            </div>
            <div>
              <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--erp-text-muted)', fontWeight: 600 }}>
                Handover &amp; Plan
              </div>
              <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--erp-accent-text)', marginTop: 4 }}>
                {isPickup ? 'Store Pick-Up' : 'Truck Delivery'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--erp-text-secondary)', marginTop: 2 }}>
                {order.paymentMode || 'Standard Payment'}
              </div>
            </div>
          </div>

          <div style={{ padding: 14, borderRadius: 6, border: '1px solid var(--erp-border)', backgroundColor: 'var(--erp-surface)', flexShrink: 0 }}>
            <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--erp-text-muted)', fontWeight: 600, marginBottom: 6 }}>
              {isPickup ? 'Pick-Up Location' : 'Shipping Destination'}
            </div>
            <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--erp-text)' }}>
              {isPickup
                ? 'Mega Pacific Metal and Steel Corp — Imus Plant, Cavite'
                : (order.address || 'N/A')}
            </div>
            {!isPickup && (
              <div style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 3 }}>
                {order.cityProvince || ''} {order.zipCode || ''}
              </div>
            )}
          </div>

          {order.items && order.items.length > 0 && (
            <div style={{ borderRadius: 6, border: '1px solid var(--erp-border)', overflow: 'hidden', flexShrink: 0 }}>
              <div style={{ padding: '10px 14px', backgroundColor: 'var(--erp-surface-muted)', borderBottom: '1px solid var(--erp-border)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--erp-text-muted)', fontWeight: 600 }}>
                Sheet Specifications to Prepare &amp; Release ({order.items.length})
              </div>
              {order.items.map((i, idx) => {
                const spec = [
                  i.customLength ? `${i.customLength}m cut length` : null,
                  i.thickness || i.variantName,
                  i.color,
                ].filter(Boolean).join(' · ');
                const lenMultiplier = i.customLength ? parseFloat(i.customLength) : 1;
                const unitPrice = parseFloat(i.price ?? i.unitPrice ?? 0);
                const qty = Number(i.quantity) || 1;
                const lineTotal = unitPrice * lenMultiplier * qty;

                return (
                  <div
                    key={idx}
                    style={{
                      padding: '10px 14px',
                      borderBottom: idx < order.items.length - 1 ? '1px solid var(--erp-border)' : 'none',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      fontSize: 12.5,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--erp-text)' }}>{i.productName}</div>
                      {spec && <div style={{ color: 'var(--erp-accent-text)', fontSize: 11.5, marginTop: 2 }}>{spec}</div>}
                      {unitPrice > 0 && (
                        <div style={{ fontSize: 11.5, color: 'var(--erp-text-muted)', marginTop: 2 }}>
                          {formatPeso(unitPrice)}{i.customLength ? '/m' : ''} × {qty} {i.customLength ? (qty === 1 ? 'sheet' : 'sheets') : (qty === 1 ? 'pc' : 'pcs')}
                        </div>
                      )}
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div className="erp-tabular" style={{ fontWeight: 700, color: 'var(--erp-success)', whiteSpace: 'nowrap' }}>
                        × {i.quantity} {i.customLength ? (i.quantity === 1 ? 'sheet' : 'sheets') : (i.quantity === 1 ? 'pc' : 'pcs')}
                      </div>
                      {lineTotal > 0 && (
                        <div className="erp-tabular" style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--erp-text-secondary)', marginTop: 2 }}>
                          {formatPeso(lineTotal)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Customer Order Receipt & VAT Breakdown */}
          <LogisticOrderReceiptSection order={order} />

          {/* Action Controls */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flexShrink: 0 }}>
            <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--erp-text-muted)', fontWeight: 600 }}>
              Logistics Status Actions
            </div>

            {!isPickup ? (
              <>
                {(order.orderStatus === 'sales_approved' || order.orderStatus === 'finance_verified' || order.orderStatus === 'processing') && (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => onUpdateStatus(order.rawId, 'shipped')}
                    className="erp-btn-primary"
                    style={{ minHeight: 42, width: '100%' }}
                  >
                    Mark as Loaded on Delivery Truck
                  </button>
                )}
                {order.orderStatus === 'shipped' && (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => onUpdateStatus(order.rawId, 'out_for_delivery')}
                    className="erp-btn-primary"
                    style={{ minHeight: 42, width: '100%' }}
                  >
                    Mark as Out for Delivery
                  </button>
                )}
                {order.orderStatus === 'out_for_delivery' && (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => onInitiateCompletion(order, 'completed')}
                    className="erp-btn-primary"
                    style={{ minHeight: 44, width: '100%', padding: '10px 14px', height: 'auto', whiteSpace: 'normal' }}
                  >
                    {modalIsPending50
                      ? `Confirm Remaining 50% (₱${modalPendingBalance.toLocaleString()}) with Photo Proof & Complete`
                      : 'Upload Delivery Proof & Complete Order'}
                  </button>
                )}
                {isCompletedOrDelivered && (
                  order.paymentProofUrl ? (
                    <div style={{ color: 'var(--erp-success)', fontWeight: 600, fontSize: 13 }}>
                      Delivery completed and proof confirmed in system.
                    </div>
                  ) : (
                    <div style={{ background: 'var(--erp-warning-soft)', border: '1px solid rgba(180, 83, 9, 0.3)', borderRadius: 6, padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ fontSize: 12.5, color: 'var(--erp-warning)', fontWeight: 600 }}>
                        No delivery receipt or proof photo is attached yet for this completed order.
                      </div>
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => onOpenMissingProofUpload(order)}
                        className="erp-btn-primary"
                        style={{ minHeight: 40, width: '100%' }}
                      >
                        Upload Proof of Delivery Receipt
                      </button>
                    </div>
                  )
                )}
              </>
            ) : (
              <>
                {(order.orderStatus === 'sales_approved' || order.orderStatus === 'finance_verified' || order.orderStatus === 'processing') && (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => onUpdateStatus(order.rawId, 'ready_for_pickup', true)}
                    className="erp-btn-primary"
                    style={{ minHeight: 44, width: '100%' }}
                  >
                    Notify Customer: Order Ready for Pick-Up
                  </button>
                )}

                {order.orderStatus === 'ready_for_pickup' && (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => onInitiateCompletion(order, 'completed')}
                    className="erp-btn-primary"
                    style={{ minHeight: 44, width: '100%', padding: '10px 14px', height: 'auto', whiteSpace: 'normal' }}
                  >
                    {modalIsPending50
                      ? `Collect 50% Balance (₱${modalPendingBalance.toLocaleString()}) with Photo Proof & Complete Pick-up`
                      : 'Upload Pick-up Proof & Complete Order'}
                  </button>
                )}

                {isCompletedOrDelivered && (
                  order.paymentProofUrl ? (
                    <div style={{ color: 'var(--erp-success)', fontWeight: 600, fontSize: 13 }}>
                      Order picked up and proof confirmed in system.
                    </div>
                  ) : (
                    <div style={{ background: 'var(--erp-warning-soft)', border: '1px solid rgba(180, 83, 9, 0.3)', borderRadius: 6, padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ fontSize: 12.5, color: 'var(--erp-warning)', fontWeight: 600 }}>
                        No store pick-up proof photo is attached yet for this completed order.
                      </div>
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => onOpenMissingProofUpload(order)}
                        className="erp-btn-primary"
                        style={{ minHeight: 40, width: '100%' }}
                      >
                        Upload Proof of Pick-up Photo
                      </button>
                    </div>
                  )
                )}
              </>
            )}
          </div>
        </div>

        {/* Receipt Inspection & PDF Actions */}
        {(onViewOfficialReceipt || onDownloadReceiptPdf) && (
          <div
            style={{
              padding: '14px 20px',
              borderTop: '1px solid var(--erp-border)',
              backgroundColor: 'var(--erp-subtle)',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 10,
              alignItems: 'stretch',
              flexShrink: 0,
            }}
          >
            <button
              type="button"
              onClick={() => onViewOfficialReceipt && onViewOfficialReceipt(order)}
              className="erp-btn-secondary"
              style={{ width: '100%', minHeight: 38 }}
            >
              View Official Receipt
            </button>
            <button
              type="button"
              onClick={() => onDownloadReceiptPdf && onDownloadReceiptPdf(order)}
              className="erp-btn-primary"
              style={{ width: '100%', minHeight: 38 }}
            >
              Download Receipt (PDF)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default LogisticOrderDrawer;
