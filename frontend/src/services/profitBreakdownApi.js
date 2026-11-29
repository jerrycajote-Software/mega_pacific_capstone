import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '';

// Format Philippine peso amounts consistently with two decimal places
export const formatPesoCurrency = (rawAmount, fallbackLabel = '₱0.00') => {
  if (typeof rawAmount === 'number' && Number.isFinite(rawAmount)) {
    const isNegative = rawAmount < 0;
    const formatted = Math.abs(rawAmount).toLocaleString('en-PH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return `${isNegative ? '-₱' : '₱'}${formatted}`;
  }
  return fallbackLabel;
};

// Format quantities and meter totals cleanly
export const formatQuantityNumber = (rawValue, decimals = 0) => {
  const num = Number(rawValue);
  if (!Number.isFinite(num)) return decimals > 0 ? (0).toFixed(decimals) : '0';
  return num.toLocaleString('en-PH', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
};

// Build dynamic reporting period options using the current calendar date
export const getDynamicPeriodOptions = () => {
  const now = new Date();
  const thisMonthLabel = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthLabel = lastMonthDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const quarterNum = Math.floor(now.getMonth() / 3) + 1;

  return [
    { key: 'all', label: 'All Time', fullLabel: 'All Time' },
    { key: 'month', label: 'This Month', fullLabel: `This Month (${thisMonthLabel})` },
    { key: 'last_month', label: 'Last Month', fullLabel: `Last Month (${lastMonthLabel})` },
    { key: 'quarter', label: 'This Quarter', fullLabel: `This Quarter (Q${quarterNum} ${now.getFullYear()})` },
    { key: 'year', label: 'This Year', fullLabel: `Year to Date (${now.getFullYear()})` }
  ];
};

// Fetch the synchronized profit computation and all-product sales report for Owner or Finance
export const fetchProfitBreakdownReport = async ({ portal = 'owner', period = 'all' } = {}) => {
  const token = localStorage.getItem('appToken');
  const endpoint = portal === 'finance' ? '/api/finance/profit-breakdown' : '/api/owner/profit-breakdown';

  const response = await axios.get(`${API_URL}${endpoint}`, {
    params: { period },
    headers: { Authorization: `Bearer ${token}` }
  });

  return response.data;
};
