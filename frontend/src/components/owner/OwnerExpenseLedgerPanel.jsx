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
  padding: '10px 16px',
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  color: 'var(--erp-text-muted)',
  background: 'var(--erp-surface-muted)',
  borderBottom: '1px solid var(--erp-border)',
  whiteSpace: 'nowrap',
  textAlign: 'left',
};

const tdStyle = {
  padding: '11px 16px',
  fontSize: 13,
  color: 'var(--erp-text)',
  borderBottom: '1px solid var(--erp-border)',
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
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
          className="erp-surface"
          style={{
            padding: '12px 16px',
            background: 'var(--erp-warning-soft)',
            borderColor: 'var(--erp-accent-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <span style={{ fontSize: 13, color: 'var(--erp-text)', lineHeight: 1.5 }}>
            <strong>Refund Audit Logs ({refundAudit.count}):</strong> Customer refunds totaling{' '}
            <strong className="erp-tabular">{formatPesoCurrency(refundAudit.total)}</strong> are listed separately from operating expenses because refunded orders are already excluded from Gross Collected Revenue.
          </span>
        </div>
      )}

      <div className="erp-surface" style={{ overflow: 'hidden' }}>
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '1px solid var(--erp-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 260, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 220, maxWidth: 380 }}>
              <SearchIcon sx={{ fontSize: 17, color: 'var(--erp-text-muted)', position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)' }} />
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
                  background: 'var(--erp-canvas)',
                  border: '1px solid var(--erp-border)',
                  padding: '8px 12px 8px 34px',
                  borderRadius: 6,
                  color: 'var(--erp-text)',
                  fontSize: 13,
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div style={{ position: 'relative' }}>
              <FilterListIcon sx={{ fontSize: 15, color: 'var(--erp-text-muted)', position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
              <select
                aria-label="Filter expenses by category"
                value={selectedCategory}
                onChange={(e) => handleSelectCategory(e.target.value)}
                style={{
                  appearance: 'none',
                  background: 'var(--erp-canvas)',
                  border: '1px solid var(--erp-border)',
                  padding: '8px 22px 8px 30px',
                  borderRadius: 6,
                  color: 'var(--erp-text)',
                  fontSize: 13,
                  fontWeight: 600,
                  outline: 'none',
                  cursor: 'pointer',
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

          <div style={{ fontSize: 12.5, color: 'var(--erp-text-muted)' }}>
            Showing <strong>{filteredExpenses.length}</strong> {filteredExpenses.length === 1 ? 'expense' : 'expenses'} • Subtotal:{' '}
            <strong className="erp-tabular" style={{ color: 'var(--erp-danger)' }}>{formatPesoCurrency(filteredSubtotal)}</strong>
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
                <th style={{ ...thStyle, textAlign: 'right' }}>Record</th>
              </tr>
            </thead>
            <tbody>
              {paginatedExpenses.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: 36, textAlign: 'center', color: 'var(--erp-text-muted)', fontSize: 13 }}>
                    No operating expenses found for the selected period or filter.
                  </td>
                </tr>
              ) : (
                paginatedExpenses.map((expense) => (
                  <tr key={expense.id}>
                    <td style={{ ...tdStyle, fontWeight: 700, color: 'var(--erp-accent-text)', whiteSpace: 'nowrap' }} className="erp-mono">
                      {expense.reference}
                    </td>
                    <td style={{ ...tdStyle, color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>
                      {expense.date
                        ? new Date(expense.date).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })
                        : 'N/A'}
                    </td>
                    <td style={{ ...tdStyle, fontWeight: 600, whiteSpace: 'nowrap' }}>{expense.category}</td>
                    <td style={{ ...tdStyle, maxWidth: 340 }}>{expense.description}</td>
                    <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 4,
                          fontSize: 11.5,
                          fontWeight: 700,
                          background: 'var(--erp-success-soft)',
                          color: 'var(--erp-success)',
                        }}
                      >
                        {expense.status}
                      </span>
                    </td>
                    <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 700, color: 'var(--erp-danger)', whiteSpace: 'nowrap' }} className="erp-tabular">
                      {formatPesoCurrency(expense.amount)}
                    </td>
                    <td style={{ ...tdStyle, textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        onClick={() => onOpenVoucher && onOpenVoucher(expense)}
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
                        }}
                      >
                        <span>View Record</span>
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
              padding: '12px 16px',
              borderTop: '1px solid var(--erp-border)',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <span style={{ fontSize: 12.5, color: 'var(--erp-text-muted)' }}>
              Showing <strong>{(safeCurrentPage - 1) * itemsPerPage + 1}</strong> to{' '}
              <strong>{Math.min(safeCurrentPage * itemsPerPage, filteredExpenses.length)}</strong> of{' '}
              <strong>{filteredExpenses.length}</strong> expenses
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                className="erp-btn-secondary"
                onClick={() => setCurrentPage(Math.max(1, safeCurrentPage - 1))}
                disabled={safeCurrentPage === 1}
                aria-label="Previous expenses page"
                style={{ padding: 6, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <ChevronLeftIcon sx={{ fontSize: 16 }} />
              </button>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--erp-text)', padding: '0 6px' }}>
                Page {safeCurrentPage} of {totalPages}
              </span>
              <button
                type="button"
                className="erp-btn-secondary"
                onClick={() => setCurrentPage(Math.min(totalPages, safeCurrentPage + 1))}
                disabled={safeCurrentPage === totalPages}
                aria-label="Next expenses page"
                style={{ padding: 6, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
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
