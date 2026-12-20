import React from 'react';
import { useDashboardMockData } from '../../context/DashboardMockDataContext';

// Compact segmented switch to flip dashboards between Live Data and simulated Sample Data
export const DashboardDataModeToggle = () => {
  const { useMockData, setDashboardMockData } = useDashboardMockData();

  const handleSelectLiveData = () => {
    setDashboardMockData(false);
  };

  const handleSelectSampleData = () => {
    setDashboardMockData(true);
  };

  const getButtonStyle = (isActive, isSampleButton) => ({
    padding: '6px 12px',
    fontSize: 12,
    fontWeight: 700,
    lineHeight: 1.2,
    border: 'none',
    borderRadius: 4,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'background-color 0.15s ease, color 0.15s ease',
    background: isActive
      ? (isSampleButton ? 'var(--erp-accent-soft)' : 'var(--erp-surface)')
      : 'transparent',
    color: isActive
      ? (isSampleButton ? 'var(--erp-accent-text)' : 'var(--erp-text)')
      : 'var(--erp-text-muted)',
    boxShadow: isActive && !isSampleButton ? '0 1px 2px rgba(15, 23, 42, 0.08)' : 'none',
  });

  return (
    <div
      role="group"
      aria-label="Choose dashboard data source"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 2,
        padding: 3,
        borderRadius: 6,
        background: 'var(--erp-subtle)',
        border: '1px solid var(--erp-border)',
      }}
    >
      <button
        type="button"
        aria-pressed={!useMockData}
        onClick={handleSelectLiveData}
        style={getButtonStyle(!useMockData, false)}
      >
        Live Data
      </button>
      <button
        type="button"
        aria-pressed={useMockData}
        onClick={handleSelectSampleData}
        style={getButtonStyle(useMockData, true)}
      >
        Sample Data
      </button>
    </div>
  );
};

// Small chip displayed next to dashboard titles when Sample Data preview mode is turned on
export const SampleDataActiveBadge = () => {
  const { useMockData } = useDashboardMockData();
  if (!useMockData) return null;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 8px',
        borderRadius: 4,
        background: 'var(--erp-accent-soft)',
        border: '1px solid var(--erp-accent-border)',
        color: 'var(--erp-accent-text)',
        fontSize: 11,
        fontWeight: 700,
        whiteSpace: 'nowrap',
      }}
    >
      Sample Data
    </span>
  );
};

// Notice bar shown under the dashboard header so simulated numbers are never confused with live sales
export const SampleDataNoticeBanner = () => {
  const { useMockData } = useDashboardMockData();
  if (!useMockData) return null;

  return (
    <div
      role="status"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        padding: '12px 16px',
        borderRadius: 6,
        background: 'var(--erp-accent-soft)',
        border: '1px solid var(--erp-accent-border)',
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--erp-accent-text)' }}>
        Sample Data Preview Is Turned On
      </div>
      <div style={{ fontSize: 12.5, color: 'var(--erp-text-secondary)' }}>
        The charts, totals, and tables below show simulated daily transactions from the past 6 months. No real records are changed, and refreshing this page returns to Live Data.
      </div>
    </div>
  );
};

export default DashboardDataModeToggle;
