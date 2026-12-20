import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { createAppSocket } from '../../utils/socketClient';
import {
  Box,
  Typography,
  TextField,
  MenuItem,
  Button,
  Alert
} from '@mui/material';
import { ErpTableRowsSkeleton } from '../../components/common/AppSkeletons';
import {
  CustomSearchIcon,
  CustomChevronRightIcon
} from '../../components/icons';
import { useAuth } from '../../context/AuthContext';
import ErrorReportDetailModal from '../../components/admin/ErrorReportDetailModal';

const PORTAL_FILTERS = [
  { value: 'all', label: 'All Portals' },
  { value: 'customer', label: 'Customer' },
  { value: 'sales', label: 'Sales' },
  { value: 'finance', label: 'Finance' },
  { value: 'logistic', label: 'Logistic' },
  { value: 'owner', label: 'Owner' },
  { value: 'guest', label: 'Guest / Login' },
];

const STATUS_FILTERS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'open', label: 'Open' },
  { value: 'investigating', label: 'Investigating' },
  { value: 'resolved', label: 'Resolved' },
];

const PORTAL_BADGE_STYLES = {
  customer: { color: '#1d4ed8', bg: 'rgba(37,99,235,0.12)', label: 'Customer' },
  sales: { color: '#2563eb', bg: 'rgba(37,99,235,0.12)', label: 'Sales' },
  finance: { color: '#1e3a8a', bg: 'rgba(30,58,138,0.12)', label: 'Finance' },
  logistic: { color: '#0369a1', bg: 'rgba(3,105,161,0.12)', label: 'Logistic' },
  owner: { color: '#b45309', bg: 'rgba(180,83,9,0.12)', label: 'Owner' },
  guest: { color: 'var(--erp-text-muted)', bg: 'var(--erp-surface-muted)', label: 'Guest' },
};

const STATUS_BADGE_STYLES = {
  open: { color: 'var(--erp-danger)', bg: 'var(--erp-danger-soft)', label: 'Open' },
  investigating: { color: 'var(--erp-warning)', bg: 'var(--erp-warning-soft)', label: 'Investigating' },
  resolved: { color: 'var(--erp-success)', bg: 'var(--erp-success-soft)', label: 'Resolved' },
};

// Admin center for viewing, filtering, tracing, and resolving end-user error reports in real time
const ErrorReportsPage = () => {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [summary, setSummary] = useState({ total: 0, open: 0, investigating: 0, resolved: 0, todayCount: 0 });
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  const [filterPortal, setFilterPortal] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedReport, setSelectedReport] = useState(null);

  const fetchErrorReportsList = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    setFetchError('');

    try {
      const token = localStorage.getItem('appToken');
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.get(`${API_URL}/api/admin/error-reports`, {
        params: {
          portal: filterPortal,
          status: filterStatus,
          search: searchTerm.trim() || undefined,
        },
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data?.success) {
        setReports(res.data.data || []);
        if (res.data.summary) {
          setSummary(res.data.summary);
        }
      }
    } catch (err) {
      setFetchError(
        err?.response?.data?.message || 'Unable to load error reports right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, [filterPortal, filterStatus, searchTerm]);

  useEffect(() => {
    const debounceId = setTimeout(() => {
      fetchErrorReportsList(false);
    }, 200);
    return () => clearTimeout(debounceId);
  }, [fetchErrorReportsList]);

  useEffect(() => {
    if (!user) return;
    const socket = createAppSocket(user);
    socket.emit('join_room', 'admin');

    const handleRealtimeRefresh = () => {
      fetchErrorReportsList(false);
    };

    socket.on('admin_error_report_created', handleRealtimeRefresh);
    socket.on('admin_error_report_updated', handleRealtimeRefresh);

    return () => {
      socket.off('admin_error_report_created', handleRealtimeRefresh);
      socket.off('admin_error_report_updated', handleRealtimeRefresh);
      socket.disconnect();
    };
  }, [user, fetchErrorReportsList]);

  const handleInspectReport = (report) => {
    setSelectedReport(report);
  };

  const handleReportUpdated = () => {
    fetchErrorReportsList(false);
  };

  const metricCells = [
    { label: 'Open Reports', value: summary.open, color: summary.open > 0 ? 'var(--erp-danger)' : 'var(--erp-text)' },
    { label: 'Investigating', value: summary.investigating, color: summary.investigating > 0 ? 'var(--erp-warning)' : 'var(--erp-text)' },
    { label: 'Resolved', value: summary.resolved, color: 'var(--erp-success)' },
    { label: 'Reported Today', value: summary.todayCount, color: 'var(--erp-accent-text)' },
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: 'var(--erp-text)', letterSpacing: '-0.02em' }}>
            Error Reports &amp; Monitoring
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--erp-text-muted)' }}>
            Review errors reported across portals and match Reference Codes directly with server terminal logs.
          </p>
        </div>

        <button
          type="button"
          className="erp-btn-secondary"
          onClick={() => fetchErrorReportsList(true)}
        >
          Refresh Reports
        </button>
      </Box>

      {/* Open 4-column summary strip */}
      <Box
        className="erp-kpi-strip"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' },
        }}
      >
        {metricCells.map((cell, idx) => (
          <Box
            key={cell.label}
            sx={{
              py: '16px',
              pl: {
                xs: 0,
                sm: idx % 2 === 1 ? '20px' : 0,
                lg: idx > 0 ? '20px' : 0,
              },
              pr: {
                xs: 0,
                sm: idx % 2 === 0 ? '20px' : 0,
                lg: idx < 3 ? '20px' : 0,
              },
              borderBottom: { xs: idx < 3 ? '1px solid var(--erp-border)' : 'none', lg: 'none' },
              borderRight: { sm: idx % 2 === 0 ? '1px solid var(--erp-border)' : 'none', lg: idx < 3 ? '1px solid var(--erp-border)' : 'none' },
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>
              {cell.label}
            </div>
            <div className="erp-tabular" style={{ fontSize: 22, fontWeight: 700, color: cell.color, marginTop: 6 }}>
              {cell.value}
            </div>
          </Box>
        ))}
      </Box>

      {/* Filter Bar */}
      <Box
        className="erp-section"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 190px 190px' },
          gap: 1.5,
          pb: 2,
          borderBottom: '1px solid var(--erp-border)',
        }}
      >
        <TextField
          fullWidth
          size="small"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by Reference Code (ex. ERR-2026...), message, user email, or page..."
          slotProps={{
            input: {
              startAdornment: (
                <Box sx={{ mr: 1, display: 'flex', alignItems: 'center', color: 'var(--erp-text-muted)' }}>
                  <CustomSearchIcon size={16} />
                </Box>
              ),
              sx: { bgcolor: 'var(--erp-surface)', borderRadius: '6px' },
            },
          }}
        />

        <TextField
          select
          size="small"
          label="Portal"
          value={filterPortal}
          onChange={(e) => setFilterPortal(e.target.value)}
          sx={{ '& .MuiOutlinedInput-root': { bgcolor: 'var(--erp-surface)', borderRadius: '6px' } }}
        >
          {PORTAL_FILTERS.map((opt) => (
            <MenuItem key={opt.value} value={opt.value}>
              {opt.label}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          size="small"
          label="Status"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          sx={{ '& .MuiOutlinedInput-root': { bgcolor: 'var(--erp-surface)', borderRadius: '6px' } }}
        >
          {STATUS_FILTERS.map((opt) => (
            <MenuItem key={opt.value} value={opt.value}>
              {opt.label}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      {fetchError && (
        <Alert
          severity="error"
          sx={{ borderRadius: '6px' }}
          action={
            <Button color="inherit" size="small" onClick={() => fetchErrorReportsList(true)}>
              Retry
            </Button>
          }
        >
          {fetchError}
        </Alert>
      )}

      {/* Error Reports Table */}
      <section className="erp-section">
        {loading ? (
          <Box sx={{ px: 0, py: 1.5 }}>
            <ErpTableRowsSkeleton rows={6} columns={5} />
          </Box>
        ) : reports.length === 0 ? (
          <Box sx={{ py: 8, px: 2, textAlign: 'center' }}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ color: 'var(--erp-text)', mb: 0.5 }}>
              No Error Reports Found
            </Typography>
            <Typography variant="body2" sx={{ color: 'var(--erp-text-muted)' }}>
              When customers or staff submit an error report, it appears here immediately with its Reference Code and trace details.
            </Typography>
          </Box>
        ) : (
          <div className="erp-ledger">
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
              <thead>
                <tr style={{ background: 'transparent', borderBottom: '1px solid var(--erp-border)' }}>
                  <th style={{ padding: '10px 14px 10px 0', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>Reference Code</th>
                  <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>Portal &amp; Reporter</th>
                  <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>Page &amp; Error Summary</th>
                  <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>Status</th>
                  <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>Reported At</th>
                  <th style={{ padding: '10px 0 10px 14px', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--erp-text-muted)', textAlign: 'right', whiteSpace: 'nowrap' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((report) => {
                  const portalBadge = PORTAL_BADGE_STYLES[report.portal] || PORTAL_BADGE_STYLES.guest;
                  const statusBadge = STATUS_BADGE_STYLES[report.status] || STATUS_BADGE_STYLES.open;

                  return (
                    <tr key={report.id} style={{ borderBottom: '1px solid var(--erp-border)' }}>
                      <td style={{ padding: '12px 14px 12px 0' }}>
                        <span
                          className="erp-mono"
                          style={{
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: 4,
                            background: 'var(--erp-danger-soft)',
                            color: 'var(--erp-danger)',
                            fontSize: 12,
                            display: 'inline-block',
                          }}
                        >
                          {report.traceId}
                        </span>
                      </td>

                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                          <span
                            style={{
                              padding: '2px 7px',
                              borderRadius: 4,
                              background: portalBadge.bg,
                              color: portalBadge.color,
                              fontWeight: 600,
                              fontSize: 11,
                            }}
                          >
                            {portalBadge.label}
                          </span>
                          <span style={{ fontWeight: 600, color: 'var(--erp-text)' }}>
                            {report.reporterName || report.reporterRole}
                          </span>
                        </div>
                        {report.reporterEmail && (
                          <div className="erp-mono" style={{ fontSize: 11.5, color: 'var(--erp-text-muted)' }}>
                            {report.reporterEmail}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '12px 14px', maxWidth: 380 }}>
                        <div
                          style={{
                            fontWeight: 600,
                            color: 'var(--erp-text)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {report.errorMessage}
                        </div>
                        <div className="erp-mono" style={{ fontSize: 11.5, color: 'var(--erp-text-muted)', marginTop: 2 }}>
                          {report.pageUrl}
                        </div>
                        {report.userDescription && (
                          <div
                            style={{
                              fontSize: 11.5,
                              color: 'var(--erp-accent-text)',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              marginTop: 2,
                            }}
                          >
                            Note: {report.userDescription}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '12px 14px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            padding: '2px 8px',
                            borderRadius: 4,
                            background: statusBadge.bg,
                            color: statusBadge.color,
                            fontWeight: 600,
                            fontSize: 11.5,
                          }}
                        >
                          {statusBadge.label}
                        </span>
                      </td>

                      <td className="erp-tabular" style={{ padding: '12px 14px', whiteSpace: 'nowrap', fontSize: 12, color: 'var(--erp-text-muted)' }}>
                        {new Date(report.createdAt).toLocaleString('en-PH')}
                      </td>

                      <td style={{ padding: '12px 0 12px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          onClick={() => handleInspectReport(report)}
                          className="erp-btn-secondary"
                          style={{ height: 32, padding: '0 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          <span>Inspect Report</span>
                          <CustomChevronRightIcon size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ErrorReportDetailModal
        open={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        report={selectedReport}
        onUpdated={handleReportUpdated}
      />
    </Box>
  );
};

export default ErrorReportsPage;
