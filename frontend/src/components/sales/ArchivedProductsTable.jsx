// Table view for products archived to protect historical customer orders
import React from 'react';
import { Alert, CircularProgress } from '@mui/material';
import { CustomLayersIcon as LayersIcon } from '../icons';

const formatCurrency = (amount) => {
  const numeric = Number(amount ?? 0);
  if (Number.isNaN(numeric)) return '₱0.00';
  return `₱${numeric.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const formatDateLabel = (isoString) => {
  if (!isoString) return 'N/A';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return 'N/A';
  return parsed.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

const ArchivedProductsTable = ({
  products = [],
  searchTerm = '',
  selectedType = 'ALL',
  loading = false,
  error = '',
  restoringId = null,
  onRetry,
  onRequestRestore
}) => {
  const safeProducts = Array.isArray(products) ? products : [];
  const normalizedSearch = searchTerm.trim().toLowerCase();

  const filteredArchived = safeProducts.filter((product) => {
    const matchesSearch =
      !normalizedSearch ||
      (product?.name || '').toLowerCase().includes(normalizedSearch) ||
      (product?.type || '').toLowerCase().includes(normalizedSearch);
    const matchesType = selectedType === 'ALL' || product?.type === selectedType;
    return matchesSearch && matchesType;
  });

  if (loading) {
    return (
      <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        <CircularProgress size={32} />
        <div style={{ marginTop: 12, fontSize: '0.85rem' }}>Loading archived products...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '2.5rem 2rem', textAlign: 'center' }}>
        <Alert severity="error" sx={{ maxWidth: 520, margin: '0 auto 1rem', textAlign: 'left' }}>
          {error}
        </Alert>
        {onRetry && (
          <button
            type="button"
            onClick={() => onRetry()}
            style={{
              padding: '0.55rem 1.15rem',
              borderRadius: 10,
              border: '1px solid var(--border-light)',
              background: 'var(--bg-tertiary)',
              color: 'var(--text-primary)',
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            Retry Loading Archived Products
          </button>
        )}
      </div>
    );
  }

  if (filteredArchived.length === 0) {
    const hasFilters = Boolean(normalizedSearch) || selectedType !== 'ALL';
    return (
      <div style={{ padding: '4rem 2rem', textAlign: 'center' }}>
        <LayersIcon sx={{ fontSize: 44, color: 'var(--text-muted)', opacity: 0.5, marginBottom: 1 }} />
        <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)' }}>
          No Archived Products Found
        </div>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '0.4rem auto 0', maxWidth: 460, lineHeight: 1.55 }}>
          {hasFilters
            ? 'No archived products match your current search or category filter.'
            : 'When a product with past customer orders is removed from the catalog, it is safely archived here to protect order history.'}
        </p>
      </div>
    );
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
        <thead>
          <tr style={{ background: 'rgba(0,0,0,0.06)', borderBottom: '1px solid var(--border-light)' }}>
            <th style={{ padding: '1rem 1.25rem', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
              Product Profile
            </th>
            <th style={{ padding: '1rem', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
              Status
            </th>
            <th style={{ padding: '1rem', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
              Pricing &amp; Variants
            </th>
            <th style={{ padding: '1rem', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
              Order History
            </th>
            <th style={{ padding: '1rem', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
              Last Updated
            </th>
            <th style={{ padding: '1rem 1.25rem', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', textAlign: 'right' }}>
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {filteredArchived.map((product) => {
            const displayImg = (Array.isArray(product?.imageUrls) && product.imageUrls[0]) || product?.imageUrl;
            const variantsCount = Array.isArray(product?.variants) ? product.variants.length : 0;
            const orderItemCount = Number(product?.orderItemCount ?? 0);
            const reviewCount = Number(product?.reviewCount ?? 0);
            const isRestoringRow = restoringId === product?.id;

            return (
              <tr key={product.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                <td style={{ padding: '1rem 1.25rem', verticalAlign: 'middle' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 48, height: 48, borderRadius: 10, background: 'var(--bg-tertiary)', border: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
                      {displayImg ? (
                        <img src={displayImg} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.75 }} />
                      ) : (
                        <LayersIcon sx={{ fontSize: 22, color: 'var(--text-muted)' }} />
                      )}
                    </div>
                    <div>
                      <div style={{ fontWeight: 750, color: 'var(--text-primary)', fontSize: '0.92rem' }}>
                        {product.name}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                        <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.45rem', borderRadius: 4, background: 'var(--bg-tertiary)', color: 'var(--text-muted)', border: '1px solid var(--border-light)' }}>
                          {product.type || 'Rib Type'}
                        </span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          {product.unit || 'per meter'}
                        </span>
                      </div>
                    </div>
                  </div>
                </td>

                <td style={{ padding: '1rem', verticalAlign: 'middle' }}>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '0.3rem 0.7rem',
                    borderRadius: 9999,
                    border: '1px solid rgba(217,119,6,0.35)',
                    background: 'rgba(217,119,6,0.12)',
                    color: '#d97706',
                    fontSize: '0.74rem',
                    fontWeight: 700
                  }}>
                    Archived
                  </span>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    Hidden from customers
                  </div>
                </td>

                <td style={{ padding: '1rem', verticalAlign: 'middle' }}>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.88rem' }}>
                    {formatCurrency(product.price)}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>
                    {product.originalPrice ? `List ${formatCurrency(product.originalPrice)} · ` : ''}
                    {variantsCount} {variantsCount === 1 ? 'variant' : 'variants'}
                  </div>
                </td>

                <td style={{ padding: '1rem', verticalAlign: 'middle' }}>
                  <span style={{
                    display: 'inline-block',
                    padding: '0.22rem 0.6rem',
                    borderRadius: 6,
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-light)',
                    color: 'var(--text-primary)',
                    fontSize: '0.74rem',
                    fontWeight: 600
                  }}>
                    {orderItemCount} past {orderItemCount === 1 ? 'order' : 'orders'}
                  </span>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    {reviewCount} customer {reviewCount === 1 ? 'review' : 'reviews'}
                  </div>
                </td>

                <td style={{ padding: '1rem', verticalAlign: 'middle', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                  {formatDateLabel(product.updatedAt)}
                </td>

                <td style={{ padding: '1rem 1.25rem', verticalAlign: 'middle', textAlign: 'right' }}>
                  <button
                    type="button"
                    disabled={isRestoringRow}
                    onClick={() => onRequestRestore && onRequestRestore(product)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      padding: '0.45rem 0.9rem',
                      borderRadius: 8,
                      border: '1px solid rgba(16,185,129,0.35)',
                      background: 'rgba(16,185,129,0.12)',
                      color: '#10b981',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: isRestoringRow ? 'not-allowed' : 'pointer',
                      opacity: isRestoringRow ? 0.7 : 1
                    }}
                  >
                    {isRestoringRow && <CircularProgress size={14} sx={{ color: '#10b981' }} />}
                    <span>{isRestoringRow ? 'Restoring...' : 'Restore Product'}</span>
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default ArchivedProductsTable;
