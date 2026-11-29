import React, { useMemo, useState } from 'react';
import {
  CustomSearchIcon as SearchIcon,
  CustomFilterListIcon as FilterListIcon,
  CustomChevronLeftIcon as ChevronLeftIcon,
  CustomChevronRightIcon as ChevronRightIcon
} from '../icons';
import { formatPesoCurrency } from '../../services/profitBreakdownApi';
import OwnerExpenseCategoryCard from './OwnerExpenseCategoryCard';

const thStyle = {
  padding: '0.85rem 1.2rem',
  fontSize: '0.72rem',
  fontWeight: 700,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  color: 'var(--text-muted)',
  background: 'rgba(255,255,255,0.02)',
  borderBottom: '1px solid var(--border-light)',
  whiteSpace: 'nowrap'
};

const tdStyle = {
  padding: '0.9rem 1.2rem',
  fontSize: '0.84rem',
  color: 'var(--text-primary)',
  borderBottom: '1px solid var(--border-light)'
};

// Display operating expense category shares, searchable ledger, and separate refund audit summary for Owner
const OwnerExpenseLedgerPanel = ({
  categoryBreakdown = [],
  totalExpenses = 0,
  expenses = [],
  refundAudit = { total: 0, count: 0, items: [] },
  onOpenVoucher,
  isDark = false
}) => {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = 10;
  const categories = useMemo(
    () => categoryBreakdown.map((item) => item.name).filter(Boolean),
    [categoryBreakdown]
  );

  const filteredExpenses = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return (Array.isArray(expenses) ? expenses : []).filter((expense) => {
      const matchesCategory =
        selectedCategory === 'All' ||
        String(expense?.category || '').toLowerCase() === selectedCategory.toLowerCase();
      const matchesQuery =
        !query ||
        String(expense?.reference || '').toLowerCase().includes(query) ||
        String(expense?.category || '').toLowerCase().includes(query) ||
        String(expense?.description || '').toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [expenses, selectedCategory, searchTerm]);

  const filteredSubtotal = useMemo(
    () => filteredExpenses.reduce((sum, item) => sum + (Number(item?.amount) || 0), 0),
    [filteredExpenses]
  );

  const totalPages = Math.ceil(filteredExpenses.length / itemsPerPage) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedExpenses = useMemo(() => {
    const start = (safeCurrentPage - 1) * itemsPerPage;
    return filteredExpenses.slice(start, start + itemsPerPage);
  }, [filteredExpenses, safeCurrentPage]);

  const handleSelectCategory = (nextCategory) => {
    setSelectedCategory(nextCategory);
    setCurrentPage(1);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <OwnerExpenseCategoryCard
        title="Operating Expense Breakdown"
        subtitle="Click any category to filter the operating expense records below."
        categories={categoryBreakdown}
        totalExpenses={totalExpenses}
        selectedCategory={selectedCategory}
        onSelectCategory={handleSelectCategory}
        isDark={isDark}
      />

      {refundAudit?.count > 0 && (
        <div
          style={{
            padding: '0.9rem 1.2rem',
            borderRadius: 12,
            background: 'rgba(245, 158, 11, 0.08)',
            border: '1px solid rgba(245, 158, 11, 0.28)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10
          }}
        >
          <span style={{ fontSize: '0.82rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>
            <strong>Refund Audit Logs ({refundAudit.count}):</strong> Customer refunds totaling{' '}
            <strong>{formatPesoCurrency(refundAudit.total)}</strong> are listed separately from operating expenses because refunded orders are already excluded from Gross Collected Revenue.
          </span>
        </div>
      )}

      <div
        style={{
          background: 'var(--bg-secondary)',
          borderRadius: 16,
          border: '1px solid var(--border-light)',
          overflow: 'hidden',
          boxShadow: '0 4px 20px -8px rgba(0,0,0,0.08)'
        }}
      >
        <div
          style={{
            padding: '1rem 1.25rem',
            borderBottom: '1px solid var(--border-light)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 260, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 220, maxWidth: 380 }}>
              <SearchIcon sx={{ fontSize: 17, color: 'var(--text-muted)', position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Search by reference, category, or description..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                style={{
                  width: '100%',
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border-light)',
                  padding: '8px 12px 8px 36px',
                  borderRadius: 10,
                  color: 'var(--text-primary)',
                  fontSize: '0.83rem',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div style={{ position: 'relative' }}>
              <FilterListIcon sx={{ fontSize: 15, color: 'var(--text-muted)', position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
              <select
                aria-label="Filter expenses by category"
                value={selectedCategory}
                onChange={(e) => handleSelectCategory(e.target.value)}
                style={{
                  appearance: 'none',
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border-light)',
                  padding: '8px 22px 8px 32px',
                  borderRadius: 10,
                  color: 'var(--text-primary)',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="All">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Showing <strong>{filteredExpenses.length}</strong> {filteredExpenses.length === 1 ? 'expense' : 'expenses'} • Subtotal:{' '}
            <strong style={{ color: isDark ? '#f87171' : '#dc2626' }}>{formatPesoCurrency(filteredSubtotal)}</strong>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr>
                <th style={thStyle}>Reference</th>
                <th style={thStyle}>Date</th>
                <th style={thStyle}>Category</th>
                <th style={thStyle}>Description</th>
                <th style={thStyle}>Status</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Amount</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Voucher</th>
              </tr>
            </thead>
            <tbody>
              {paginatedExpenses.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No operating expenses found for the selected period or filter.
                  </td>
                </tr>
              ) : (
                paginatedExpenses.map((expense) => (
                  <tr
                    key={expense.id}
                    style={{ transition: 'background 0.15s' }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                  >
                    <td style={{ ...tdStyle, fontFamily: 'monospace', fontWeight: 700, color: isDark ? '#fbbf24' : '#b45309', whiteSpace: 'nowrap' }}>
                      {expense.reference}
                    </td>
                    <td style={{ ...tdStyle, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {expense.date
                        ? new Date(expense.date).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })
                        : 'N/A'}
                    </td>
                    <td style={{ ...tdStyle, fontWeight: 600, whiteSpace: 'nowrap' }}>{expense.category}</td>
                    <td style={{ ...tdStyle, maxWidth: 340 }}>{expense.description}</td>
                    <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                      <span className="badge-green">{expense.status}</span>
                    </td>
                    <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800, color: isDark ? '#f87171' : '#dc2626', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                      {formatPesoCurrency(expense.amount)}
                    </td>
                    <td style={{ ...tdStyle, textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        onClick={() => onOpenVoucher && onOpenVoucher(expense)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 2,
                          background: 'none',
                          border: 'none',
                          color: isDark ? '#fbbf24' : '#b45309',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        <span>View Voucher</span>
                        <ChevronRightIcon sx={{ fontSize: 15 }} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '0.95rem 1.25rem',
              borderTop: '1px solid var(--border-light)',
              flexWrap: 'wrap',
              gap: 10
            }}
          >
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Showing <strong>{(safeCurrentPage - 1) * itemsPerPage + 1}</strong> to{' '}
              <strong>{Math.min(safeCurrentPage * itemsPerPage, filteredExpenses.length)}</strong> of{' '}
              <strong>{filteredExpenses.length}</strong> expenses
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                onClick={() => setCurrentPage(Math.max(1, safeCurrentPage - 1))}
                disabled={safeCurrentPage === 1}
                aria-label="Previous expenses page"
                style={{
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border-light)',
                  color: 'var(--text-primary)',
                  borderRadius: 8,
                  padding: 6,
                  display: 'inline-flex',
                  cursor: safeCurrentPage === 1 ? 'not-allowed' : 'pointer',
                  opacity: safeCurrentPage === 1 ? 0.4 : 1
                }}
              >
                <ChevronLeftIcon sx={{ fontSize: 16 }} />
              </button>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-primary)', padding: '0 6px' }}>
                Page {safeCurrentPage} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setCurrentPage(Math.min(totalPages, safeCurrentPage + 1))}
                disabled={safeCurrentPage === totalPages}
                aria-label="Next expenses page"
                style={{
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border-light)',
                  color: 'var(--text-primary)',
                  borderRadius: 8,
                  padding: 6,
                  display: 'inline-flex',
                  cursor: safeCurrentPage === totalPages ? 'not-allowed' : 'pointer',
                  opacity: safeCurrentPage === totalPages ? 0.4 : 1
                }}
              >
                <ChevronRightIcon sx={{ fontSize: 16 }} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OwnerExpenseLedgerPanel;
