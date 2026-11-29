import React, { useMemo, useState } from 'react';
import {
  CustomSearchIcon as SearchIcon,
  CustomFilterListIcon as FilterListIcon,
  CustomChevronLeftIcon as ChevronLeftIcon,
  CustomChevronRightIcon as ChevronRightIcon
} from '../icons';
import { formatPesoCurrency, formatQuantityNumber } from '../../services/profitBreakdownApi';

// Display all products sold in the active period with search, product type filter, sorting, and order drill-down
const ProductSalesBreakdownTable = ({
  productSales = [],
  productTypes = [],
  totalCatalogProducts = 0,
  onInspectProductOrders,
  isDark = false
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('All');
  const [sortBy, setSortBy] = useState('collected_desc');
  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = 10;
  const greenColor = isDark ? '#34d399' : '#047857';
  const amberColor = isDark ? '#fbbf24' : '#b45309';

  const filteredAndSorted = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    const list = (Array.isArray(productSales) ? productSales : []).filter((item) => {
      const matchesType =
        selectedType === 'All' || String(item?.type || '').toLowerCase() === selectedType.toLowerCase();
      const matchesSearch =
        !query ||
        String(item?.name || '').toLowerCase().includes(query) ||
        String(item?.type || '').toLowerCase().includes(query);
      return matchesType && matchesSearch;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'units_desc') return (b.unitsSold || 0) - (a.unitsSold || 0);
      if (sortBy === 'meters_desc') return (b.totalMeters || 0) - (a.totalMeters || 0);
      if (sortBy === 'name_asc') return String(a.name || '').localeCompare(String(b.name || ''));
      return (b.collectedRevenue || 0) - (a.collectedRevenue || 0);
    });
  }, [productSales, searchTerm, selectedType, sortBy]);

  const totals = useMemo(() => {
    return filteredAndSorted.reduce(
      (acc, item) => ({
        ordersCount: acc.ordersCount + (Number(item.ordersCount) || 0),
        unitsSold: acc.unitsSold + (Number(item.unitsSold) || 0),
        totalMeters: acc.totalMeters + (Number(item.totalMeters) || 0),
        billedSubtotal: acc.billedSubtotal + (Number(item.billedSubtotal) || 0),
        collectedRevenue: acc.collectedRevenue + (Number(item.collectedRevenue) || 0),
        pendingBalance: acc.pendingBalance + (Number(item.pendingBalance) || 0)
      }),
      { ordersCount: 0, unitsSold: 0, totalMeters: 0, billedSubtotal: 0, collectedRevenue: 0, pendingBalance: 0 }
    );
  }, [filteredAndSorted]);

  const totalPages = Math.ceil(filteredAndSorted.length / itemsPerPage) || 1;
  const safePage = Math.min(currentPage, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * itemsPerPage;
    return filteredAndSorted.slice(start, start + itemsPerPage);
  }, [filteredAndSorted, safePage]);

  const thStyle = {
    padding: '0.8rem 1rem',
    fontSize: '0.7rem',
    fontWeight: 700,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    color: 'var(--text-muted)',
    background: 'rgba(255,255,255,0.02)',
    borderBottom: '1px solid var(--border-light)',
    whiteSpace: 'nowrap'
  };

  const tdStyle = {
    padding: '0.85rem 1rem',
    fontSize: '0.83rem',
    color: 'var(--text-primary)',
    borderBottom: '1px solid var(--border-light)'
  };

  return (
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
          padding: '1.1rem 1.25rem',
          borderBottom: '1px solid var(--border-light)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            All Product Sales Breakdown
          </h3>
          <p style={{ margin: '3px 0 0', fontSize: '0.77rem', color: 'var(--text-muted)' }}>
            Showing {filteredAndSorted.length} sold {filteredAndSorted.length === 1 ? 'product' : 'products'}
            {totalCatalogProducts > 0 ? ` out of ${totalCatalogProducts} catalog products` : ''} using Unit Price × Cut Length × Quantity.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', minWidth: 210 }}>
            <SearchIcon sx={{ fontSize: 16, color: 'var(--text-muted)', position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search product name or type..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              style={{
                width: '100%',
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-light)',
                padding: '7px 12px 7px 34px',
                borderRadius: 10,
                color: 'var(--text-primary)',
                fontSize: '0.82rem',
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div style={{ position: 'relative' }}>
            <FilterListIcon sx={{ fontSize: 15, color: 'var(--text-muted)', position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
            <select
              aria-label="Filter product sales by category"
              value={selectedType}
              onChange={(e) => {
                setSelectedType(e.target.value);
                setCurrentPage(1);
              }}
              style={{
                appearance: 'none',
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-light)',
                padding: '7px 20px 7px 30px',
                borderRadius: 10,
                color: 'var(--text-primary)',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <option value="All">All Types</option>
              {productTypes.map((typeName) => (
                <option key={typeName} value={typeName}>
                  {typeName}
                </option>
              ))}
            </select>
          </div>

          <select
            aria-label="Sort product sales"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setCurrentPage(1);
            }}
            style={{
              background: 'var(--bg-primary)',
              border: '1px solid var(--border-light)',
              padding: '7px 12px',
              borderRadius: 10,
              color: 'var(--text-primary)',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <option value="collected_desc">Highest Collected Sales</option>
            <option value="units_desc">Most Units Sold</option>
            <option value="meters_desc">Most Linear Meters</option>
            <option value="name_asc">Product Name (A–Z)</option>
          </select>
        </div>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr>
              <th style={thStyle}>Product</th>
              <th style={{ ...thStyle, textAlign: 'right' }}>Orders</th>
              <th style={{ ...thStyle, textAlign: 'right' }}>Units Sold</th>
              <th style={{ ...thStyle, textAlign: 'right' }}>Total Meters</th>
              <th style={{ ...thStyle, textAlign: 'right' }}>Billed Sales</th>
              <th style={{ ...thStyle, textAlign: 'right' }}>Collected Sales</th>
              <th style={{ ...thStyle, textAlign: 'right' }}>Pending 50%</th>
              <th style={{ ...thStyle, textAlign: 'right' }}>Share</th>
              <th style={{ ...thStyle, textAlign: 'right' }}>Audit</th>
            </tr>
          </thead>
          <tbody>
            {paginatedItems.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ padding: '2.75rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  No product sales recorded for the selected period or filter.
                </td>
              </tr>
            ) : (
              paginatedItems.map((product) => (
                <tr
                  key={product.productId || product.name}
                  style={{ transition: 'background 0.15s' }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                >
                  <td style={tdStyle}>
                    <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{product.name}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{product.type}</div>
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                    {formatQuantityNumber(product.ordersCount)}
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                    {formatQuantityNumber(product.unitsSold)}
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right', color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}>
                    {product.totalMeters > 0 ? `${formatQuantityNumber(product.totalMeters, 2)} m` : '—'}
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                    {formatPesoCurrency(product.billedSubtotal)}
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800, color: greenColor, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                    {formatPesoCurrency(product.collectedRevenue)}
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 600, color: product.pendingBalance > 0 ? amberColor : 'var(--text-muted)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                    {formatPesoCurrency(product.pendingBalance)}
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                    {product.sharePercent}%
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <button
                      type="button"
                      onClick={() => onInspectProductOrders && onInspectProductOrders(product)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 2,
                        background: 'none',
                        border: 'none',
                        color: amberColor,
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      <span>View Orders</span>
                      <ChevronRightIcon sx={{ fontSize: 15 }} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {filteredAndSorted.length > 0 && (
            <tfoot>
              <tr style={{ background: 'rgba(16, 185, 129, 0.06)', borderTop: '2px solid var(--border-light)' }}>
                <td style={{ ...tdStyle, fontWeight: 800 }}>
                  Total ({filteredAndSorted.length} {filteredAndSorted.length === 1 ? 'Product' : 'Products'})
                </td>
                <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                  {formatQuantityNumber(totals.ordersCount)}
                </td>
                <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                  {formatQuantityNumber(totals.unitsSold)}
                </td>
                <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                  {totals.totalMeters > 0 ? `${formatQuantityNumber(totals.totalMeters, 2)} m` : '—'}
                </td>
                <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                  {formatPesoCurrency(totals.billedSubtotal)}
                </td>
                <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 900, color: greenColor, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                  {formatPesoCurrency(totals.collectedRevenue)}
                </td>
                <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800, color: amberColor, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                  {formatPesoCurrency(totals.pendingBalance)}
                </td>
                <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800 }}>100%</td>
                <td style={tdStyle} />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {totalPages > 1 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '0.9rem 1.25rem',
            borderTop: '1px solid var(--border-light)',
            flexWrap: 'wrap',
            gap: 10
          }}
        >
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Showing <strong>{(safePage - 1) * itemsPerPage + 1}</strong> to{' '}
            <strong>{Math.min(safePage * itemsPerPage, filteredAndSorted.length)}</strong> of{' '}
            <strong>{filteredAndSorted.length}</strong> products
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
              disabled={safePage === 1}
              aria-label="Previous product sales page"
              style={{
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-light)',
                color: 'var(--text-primary)',
                borderRadius: 8,
                padding: 6,
                display: 'inline-flex',
                cursor: safePage === 1 ? 'not-allowed' : 'pointer',
                opacity: safePage === 1 ? 0.4 : 1
              }}
            >
              <ChevronLeftIcon sx={{ fontSize: 16 }} />
            </button>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-primary)', padding: '0 6px' }}>
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPage(Math.min(totalPages, safePage + 1))}
              disabled={safePage === totalPages}
              aria-label="Next product sales page"
              style={{
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-light)',
                color: 'var(--text-primary)',
                borderRadius: 8,
                padding: 6,
                display: 'inline-flex',
                cursor: safePage === totalPages ? 'not-allowed' : 'pointer',
                opacity: safePage === totalPages ? 0.4 : 1
              }}
            >
              <ChevronRightIcon sx={{ fontSize: 16 }} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductSalesBreakdownTable;
