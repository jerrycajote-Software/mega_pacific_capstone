import React from 'react';
import { CustomChevronRightIcon as ChevronRightIcon } from '../icons';
import { formatOwnerPeso } from '../../services/ownerFinanceApi';

const CATEGORY_COLORS = ['#dc2626', '#b45309', '#1d4ed8', '#6d28d9', '#047857', '#0369a1'];

// Reusable breakdown card displaying company expense totals and shares per category
const OwnerExpenseCategoryCard = ({
  title = 'Expenses by Category',
  subtitle = 'Share of approved company expenses by department or cost type.',
  categories = [],
  totalExpenses = 0,
  selectedCategory = 'All',
  onSelectCategory = null,
  actionLabel = '',
  onActionClick = null,
}) => {
  const safeCategories = Array.isArray(categories) ? categories : [];

  return (
    <div className="erp-surface" style={{ overflow: 'hidden' }}>
      <div
        style={{
          padding: '13px 18px',
          borderBottom: '1px solid var(--erp-border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--erp-text)' }}>
            {title}
          </h3>
          {subtitle && (
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--erp-text-muted)' }}>
              {subtitle}
            </p>
          )}
        </div>
        {actionLabel && onActionClick && (
          <button
            type="button"
            onClick={onActionClick}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              background: 'none',
              border: 'none',
              padding: 0,
              color: 'var(--erp-accent-text)',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            <span>{actionLabel}</span>
            <ChevronRightIcon sx={{ fontSize: 15 }} />
          </button>
        )}
      </div>

      <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {safeCategories.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px 12px', color: 'var(--erp-text-muted)', fontSize: 13 }}>
            No approved company expenses recorded for this period yet.
          </div>
        ) : (
          safeCategories.map((item, idx) => {
            const barColor = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
            const isSelected = selectedCategory && selectedCategory !== 'All' && selectedCategory.toLowerCase() === item.name.toLowerCase();
            const share = typeof item.sharePercent === 'number'
              ? item.sharePercent
              : totalExpenses > 0
                ? Number(((item.amount / totalExpenses) * 100).toFixed(1))
                : 0;

            return (
              <div
                key={item.name}
                onClick={onSelectCategory ? () => onSelectCategory(isSelected ? 'All' : item.name) : undefined}
                role={onSelectCategory ? 'button' : undefined}
                tabIndex={onSelectCategory ? 0 : undefined}
                onKeyDown={
                  onSelectCategory
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectCategory(isSelected ? 'All' : item.name);
                        }
                      }
                    : undefined
                }
                style={{
                  padding: '10px 12px',
                  borderRadius: 6,
                  background: isSelected ? 'var(--erp-danger-soft)' : 'var(--erp-canvas)',
                  border: `1px solid ${isSelected ? 'var(--erp-danger)' : 'var(--erp-border)'}`,
                  cursor: onSelectCategory ? 'pointer' : 'default',
                  transition: 'border-color 0.15s ease, background 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: barColor, flexShrink: 0 }} />
                    <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--erp-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.name}
                    </span>
                    <span style={{ fontSize: 11.5, color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>
                      ({item.count} {item.count === 1 ? 'entry' : 'entries'})
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    <span className="erp-tabular" style={{ fontSize: 13, fontWeight: 800, color: 'var(--erp-danger)' }}>
                      {formatOwnerPeso(item.amount)}
                    </span>
                    <span className="erp-tabular" style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--erp-text-muted)', minWidth: 42, textAlign: 'right' }}>
                      {share}%
                    </span>
                  </div>
                </div>
                <div style={{ width: '100%', height: 6, borderRadius: 999, background: 'var(--erp-surface-muted)', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      borderRadius: 999,
                      background: barColor,
                      transform: `scaleX(${Math.max(Math.min(share, 100), 3) / 100})`,
                      transformOrigin: 'left center',
                      transition: 'transform 0.3s ease',
                    }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default OwnerExpenseCategoryCard;
