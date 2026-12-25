import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box } from '@mui/material';
import { ErpDashboardSkeleton } from '../../components/common/AppSkeletons';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { CustomChevronRightIcon } from '../../components/icons';
import { useDashboardMockData } from '../../context/DashboardMockDataContext';
import {
  DashboardDataModeToggle,
  SampleDataActiveBadge,
  SampleDataNoticeBanner,
} from '../../components/financial/DashboardDataModeToggle';
import { buildMockFinanceDashboardData } from '../../utils/mockDashboardData';
import DeliveryFleetRateControls from '../../components/finance/DeliveryFleetRateControls';
import RevenueExpensesBarChart from '../../components/finance/RevenueExpensesBarChart';
import PaymentDistributionCard from '../../components/finance/PaymentDistributionCard';
import RecentTransactionsList from '../../components/financial/RecentTransactionsList';
import { DEFAULT_VEHICLE_RULES } from '../../utils/deliveryFeeCalculator';

const FinanceDashboardPage = () => {
  const navigate = useNavigate();
  const { useMockData } = useDashboardMockData();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    kpi: {},
    revenueVsExpensesTrend: [],
    paymentBreakdown: [],
    expenseCategoryBreakdown: [],
    recentActivity: [],
  });

  // Build simulated 6-month and daily financial data only while Sample Data preview is turned on
  const sampleData = useMemo(
    () => (useMockData ? buildMockFinanceDashboardData() : null),
    [useMockData]
  );

  const [deliverySettings, setDeliverySettings] = useState({
    dieselPrice: 105.00,
    adminCostPct: 20.0,
    includeDepreciation: true,
    plantOrigin: 'Mega Pacific Imus Plant (Imus, Cavite)',
    useDefaultFleetRates: true,
    vehicleSpecs: JSON.parse(JSON.stringify(DEFAULT_VEHICLE_RULES)),
    customVehicleSpecs: JSON.parse(JSON.stringify(DEFAULT_VEHICLE_RULES)),
    defaultVehicleSpecs: JSON.parse(JSON.stringify(DEFAULT_VEHICLE_RULES)),
  });
  const [savingDelivery, setSavingDelivery] = useState(false);
  const [showVehicleRatesModal, setShowVehicleRatesModal] = useState(false);

  const fetchDeliverySettings = async () => {
    try {
      const token = localStorage.getItem('appToken');
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.get(`${API_URL}/api/finance/delivery-settings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success && res.data.data) {
        const incoming = res.data.data;
        const defaultSpecs = incoming.defaultVehicleSpecs || JSON.parse(JSON.stringify(DEFAULT_VEHICLE_RULES));
        const customSpecs = incoming.customVehicleSpecs || incoming.vehicleSpecs || JSON.parse(JSON.stringify(defaultSpecs));
        setDeliverySettings({
          ...incoming,
          useDefaultFleetRates: incoming.useDefaultFleetRates !== false,
          defaultVehicleSpecs: defaultSpecs,
          customVehicleSpecs: customSpecs,
        });
      }
    } catch (err) {
      console.warn('Failed to load delivery settings:', err.message);
    }
  };

  const handleToggleVehicleMatrix = () => {
    setShowVehicleRatesModal((prev) => !prev);
  };

  const handleToggleDefaultFleetRates = (checked) => {
    setDeliverySettings((prev) => ({
      ...prev,
      useDefaultFleetRates: checked,
    }));
    if (checked) {
      toast('Switched to Default Guideline Truck Rates. Click "Save Delivery Settings" to apply.');
    } else {
      toast('Custom Truck Rate editing enabled. Adjust truck rates below and save.');
    }
  };

  const handleRestoreDefaultFleetRates = () => {
    const cleanDefaults = JSON.parse(JSON.stringify(deliverySettings.defaultVehicleSpecs || DEFAULT_VEHICLE_RULES));
    setDeliverySettings((prev) => ({
      ...prev,
      customVehicleSpecs: cleanDefaults,
    }));
    toast.success('Truck rate inputs restored to official guideline values.');
  };

  const handleUpdateVehicleField = (vehicleCode, field, rawValue) => {
    setDeliverySettings((prev) => {
      const currentCustom = Array.isArray(prev.customVehicleSpecs)
        ? prev.customVehicleSpecs
        : JSON.parse(JSON.stringify(DEFAULT_VEHICLE_RULES));
      const updatedCustom = currentCustom.map((v) =>
        v.code === vehicleCode ? { ...v, [field]: rawValue } : v
      );
      return {
        ...prev,
        customVehicleSpecs: updatedCustom,
      };
    });
  };

  const handleUpdateVehicleTierFee = (vehicleCode, tierIndex, rawValue) => {
    setDeliverySettings((prev) => {
      const currentCustom = Array.isArray(prev.customVehicleSpecs)
        ? prev.customVehicleSpecs
        : JSON.parse(JSON.stringify(DEFAULT_VEHICLE_RULES));
      const updatedCustom = currentCustom.map((v) => {
        if (v.code !== vehicleCode) return v;
        const updatedTiers = (v.tlaTiers || []).map((t, idx) =>
          idx === tierIndex ? { ...t, tla: rawValue } : t
        );
        return { ...v, tlaTiers: updatedTiers };
      });
      return {
        ...prev,
        customVehicleSpecs: updatedCustom,
      };
    });
  };

  const handleSaveDeliverySettings = async () => {
    setSavingDelivery(true);
    try {
      const token = localStorage.getItem('appToken');
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.put(`${API_URL}/api/finance/delivery-settings`, deliverySettings, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        if (res.data.data) {
          setDeliverySettings((prev) => ({
            ...prev,
            ...res.data.data,
          }));
        }
        toast.success(
          deliverySettings.useDefaultFleetRates
            ? 'Delivery settings saved with Default Guideline Truck Rates!'
            : 'Delivery settings and custom Truck Rates saved successfully!'
        );
      }
    } catch (err) {
      console.error('Failed to update delivery settings:', err);
      toast.error('Failed to save delivery fee and truck rate settings.');
    } finally {
      setSavingDelivery(false);
    }
  };

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem('appToken');
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.get(`${API_URL}/api/finance/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setData(res.data.data);
      }
    } catch (error) {
      console.error('Failed to load finance dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    fetchDeliverySettings();

    const handleFocus = () => {
      fetchDashboardData();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  if (loading && !useMockData) {
    return <ErpDashboardSkeleton label="Loading financial overview..." />;
  }

  const activeData = (useMockData && sampleData) ? sampleData : data;
  const activeKpi = activeData?.kpi || {};
  const financeTransactionItems = (activeData?.recentActivity ?? []).slice(0, 8).map((entry, idx) => {
    const isExpense = entry.type === 'expense';
    return {
      key: `fin-${entry.type || 'tx'}-${entry.id}-${idx}`,
      reference: entry.id,
      date: entry.date,
      party: entry.by || (isExpense ? 'Expense' : 'Customer'),
      typeLabel: isExpense ? 'Expense' : 'Order',
      typeTone: isExpense ? 'expense' : 'order',
      detail: entry.method || (isExpense ? 'Company Expense' : 'PayPal'),
      status: entry.status || 'pending',
      amount: isExpense ? `-${entry.amount}` : entry.amount,
      amountTone: isExpense ? 'outflow' : 'inflow',
      onClick: () => navigate(isExpense ? '/finance/expenses' : '/finance/payments'),
    };
  });

  // Format peso totals consistently with two decimal places for ledger alignment
  const formatPesoAmount = (amount) =>
    `₱${Number(amount || 0).toLocaleString('en-PH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const pendingPaymentsCount = Number(activeKpi.pendingPayments || 0);
  const pendingBalanceAmount = Number(activeKpi.pendingBalanceTotal || 0);
  const hasPendingActions = pendingPaymentsCount > 0 || pendingBalanceAmount > 0;

  const kpis = [
    {
      label: 'Collected Revenue',
      value: formatPesoAmount(activeKpi.totalRevenue),
      badge: `${activeKpi.paidOrdersCount || 0} Paid Orders`,
      badgeBg: 'var(--erp-success-soft)',
      badgeColor: 'var(--erp-success)',
      valueColor: 'var(--erp-text)',
      subtext: pendingBalanceAmount > 0
        ? `Pending 50%: ${formatPesoAmount(pendingBalanceAmount)}`
        : 'All verified payments collected',
    },
    {
      label: 'Pending 50% Balances',
      value: `${pendingPaymentsCount}`,
      badge: hasPendingActions
        ? `${formatPesoAmount(pendingBalanceAmount)} Due`
        : 'All Settled',
      badgeBg: hasPendingActions ? 'var(--erp-warning-soft)' : 'var(--erp-success-soft)',
      badgeColor: hasPendingActions ? 'var(--erp-warning)' : 'var(--erp-success)',
      valueColor: hasPendingActions ? 'var(--erp-warning)' : 'var(--erp-text)',
      subtext: hasPendingActions
        ? `${activeKpi.pending50OrdersCount || pendingPaymentsCount} waiting on Logistics`
        : 'No pending 50% balances',
    },
    {
      label: 'Operating Expenses',
      value: formatPesoAmount(activeKpi.totalExpenses),
      badge: `${activeData?.expenseCategoryBreakdown?.length || 0} Categories`,
      badgeBg: 'var(--erp-danger-soft)',
      badgeColor: 'var(--erp-danger)',
      valueColor: 'var(--erp-text)',
      subtext: 'Approved company expenses',
    },
    {
      label: 'Net Operating Income',
      value: formatPesoAmount(activeKpi.netProfit),
      badge: `${activeKpi.profitMargin || 0}% Margin`,
      badgeBg: 'var(--erp-accent-soft)',
      badgeColor: 'var(--erp-accent-text)',
      valueColor: 'var(--erp-accent-text)',
      subtext: Number(activeKpi.totalGatewayFees || 0) > 0
        ? `After ${formatPesoAmount(activeKpi.totalGatewayFees)} PayPal fees`
        : 'Operating income after costs',
    },
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5 }}>
      {/* Clean Industrial ERP header */}
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' }, gap: 1.5 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--erp-text)' }}>
              Finance Overview
            </h1>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '2px 8px',
                borderRadius: 4,
                background: 'var(--erp-accent-soft)',
                border: '1px solid var(--erp-accent-border)',
                color: 'var(--erp-accent-text)',
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              Treasury &amp; Ledger
            </span>
            <SampleDataActiveBadge />
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--erp-text-muted)' }}>
            Summary of collected revenue, pending 50% balances, operating expenses, and delivery fleet fuel rates.
          </p>
        </div>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
          <DashboardDataModeToggle />
          <button
            type="button"
            className="erp-btn-secondary"
            onClick={() => navigate('/finance/reports?tab=breakdown')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <span>View Profit &amp; Sales Breakdown</span>
            <CustomChevronRightIcon sx={{ fontSize: 15 }} />
          </button>
        </Box>
      </Box>

      <SampleDataNoticeBanner />

      {/* Joined 4-column open ERP metric strip */}
      <Box
        className="erp-kpi-strip"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' },
        }}
      >
        {kpis.map((kpi, idx) => (
          <Box
            key={kpi.label}
            sx={{
              py: '18px',
              pl: { xs: 0, sm: idx % 2 === 0 ? 0 : '20px', lg: idx === 0 ? 0 : '20px' },
              pr: { xs: 0, sm: idx % 2 === 0 ? '20px' : 0, lg: idx === 3 ? 0 : '20px' },
              borderBottom: {
                xs: idx < 3 ? '1px solid var(--erp-border)' : 'none',
                sm: idx < 2 ? '1px solid var(--erp-border)' : 'none',
                lg: 'none',
              },
              borderRight: {
                xs: 'none',
                sm: idx % 2 === 0 ? '1px solid var(--erp-border)' : 'none',
                lg: idx < 3 ? '1px solid var(--erp-border)' : 'none',
              },
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>
              {kpi.label}
            </div>
            <div
              className="erp-tabular"
              style={{
                fontSize: 22,
                fontWeight: 700,
                letterSpacing: '-0.02em',
                color: kpi.valueColor,
                marginTop: 6,
              }}
            >
              {kpi.value}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 8, fontSize: 12 }}>
              <span
                className="erp-tabular"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '2px 7px',
                  borderRadius: 4,
                  background: kpi.badgeBg,
                  color: kpi.badgeColor,
                  fontSize: 11,
                  fontWeight: 600,
                }}
              >
                {kpi.badge}
              </span>
              <span style={{ color: 'var(--erp-text-muted)' }}>{kpi.subtext}</span>
            </div>
          </Box>
        ))}
      </Box>

      <DeliveryFleetRateControls
        deliverySettings={deliverySettings}
        setDeliverySettings={setDeliverySettings}
        savingDelivery={savingDelivery}
        showVehicleRatesModal={showVehicleRatesModal}
        handleToggleVehicleMatrix={handleToggleVehicleMatrix}
        handleSaveDeliverySettings={handleSaveDeliverySettings}
        handleToggleDefaultFleetRates={handleToggleDefaultFleetRates}
        handleRestoreDefaultFleetRates={handleRestoreDefaultFleetRates}
        handleUpdateVehicleField={handleUpdateVehicleField}
        handleUpdateVehicleTierFee={handleUpdateVehicleTierFee}
      />

      {/* Analytics grid */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', xl: '1.45fr 1fr' },
          gap: { xs: 3.5, xl: 4 },
          alignItems: 'stretch',
        }}
      >
        <RevenueExpensesBarChart trendData={activeData?.revenueVsExpensesTrend ?? []} />

        <PaymentDistributionCard
          paymentBreakdown={activeData?.paymentBreakdown ?? []}
          totalRevenue={activeKpi.totalRevenue}
        />
      </Box>

      <RecentTransactionsList
        title="Recent Transactions"
        subtitle="Latest 8 customer payments and company expenses"
        badge={useMockData ? <SampleDataActiveBadge /> : null}
        actionLabel="View All Payments"
        onAction={() => navigate('/finance/payments')}
        items={financeTransactionItems}
        partyHeader="Customer / Category"
        detailHeader="Payment Method"
        amountHeader="Amount"
        showTypeColumn
        emptyMessage="No recent payments or expenses recorded yet."
      />
    </Box>
  );
};

export default FinanceDashboardPage;
