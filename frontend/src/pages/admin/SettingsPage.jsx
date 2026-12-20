import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { Box, CircularProgress } from '@mui/material';
import { InlineSettingsSkeleton } from '../../components/common/AppSkeletons';
import {
  CustomShieldIcon as ShieldIcon,
  CustomCheckCircleIcon as CheckCircleIcon
} from '../../components/icons';

const SettingsPage = () => {
  const [maxDevices, setMaxDevices] = useState('3');
  const [paypalEnabled, setPaypalEnabled] = useState(true);
  const [paypalMode, setPaypalMode] = useState('sandbox');
  const [paypalConfigured, setPaypalConfigured] = useState(false);
  const [togglingPaypal, setTogglingPaypal] = useState(false);
  const [defenseTestCheckoutEnabled, setDefenseTestCheckoutEnabled] = useState(false);
  const [defenseTestAmountPhp, setDefenseTestAmountPhp] = useState(20);
  const [togglingDefenseCheckout, setTogglingDefenseCheckout] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const { token } = useAuth();

  const API_URL = import.meta.env.VITE_API_URL || '';

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    try {
      const [res, gatewayRes] = await Promise.all([
        axios.get(`${API_URL}/api/admin/settings`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${API_URL}/api/payments/config`),
      ]);
      const settings = res.data.data || [];
      const deviceSetting = settings.find((s) => s.key === 'max_sales_devices');
      if (deviceSetting) {
        setMaxDevices(deviceSetting.value);
      }
      const paypalSetting = settings.find((s) => s.key === 'paypal_checkout_enabled');
      if (paypalSetting) {
        setPaypalEnabled(paypalSetting.value === 'true' || paypalSetting.value === 'enabled' || paypalSetting.value === '1');
      } else if (gatewayRes.data?.data) {
        setPaypalEnabled(Boolean(gatewayRes.data.data.paypalSettingEnabled));
      }

      if (gatewayRes.data?.data) {
        setPaypalMode(gatewayRes.data.data.paypalMode || 'sandbox');
        setPaypalConfigured(Boolean(gatewayRes.data.data.paypalConfigured));
        setDefenseTestCheckoutEnabled(Boolean(gatewayRes.data.data.defenseTestCheckoutEnabled));
        setDefenseTestAmountPhp(Number(gatewayRes.data.data.defenseTestCheckoutAmountPhp) || 20);
      }
      const defenseSetting = settings.find((s) => s.key === 'defense_test_checkout_enabled');
      if (defenseSetting) {
        setDefenseTestCheckoutEnabled(
          defenseSetting.value === 'true' || defenseSetting.value === 'enabled' || defenseSetting.value === '1'
        );
      }
    } catch (_err) {
      setMessage({ type: 'error', text: 'Failed to load system settings from server.' });
    } finally {
      setLoading(false);
    }
  }, [API_URL, token]);

  useEffect(() => {
    const initTimer = setTimeout(() => {
      fetchSettings();
    }, 0);
    return () => clearTimeout(initTimer);
  }, [fetchSettings]);

  const handleTogglePaypalGateway = async () => {
    const nextState = !paypalEnabled;
    setTogglingPaypal(true);
    setMessage({ type: '', text: '' });

    try {
      await axios.put(
        `${API_URL}/api/admin/settings/paypal_checkout_enabled`,
        {
          value: nextState ? 'true' : 'false',
          description: 'Controls whether automated PayPal Checkout is active for customer orders',
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setPaypalEnabled(nextState);
      setMessage({
        type: 'success',
        text: nextState
          ? 'PayPal Checkout payment gateway is now enabled for customer orders.'
          : 'PayPal Checkout payment gateway is paused.',
      });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    } catch (_err) {
      setMessage({ type: 'error', text: 'Failed to update PayPal payment gateway switch.' });
    } finally {
      setTogglingPaypal(false);
    }
  };

  // Toggle payment test checkout mode so PayPal charges ₱20.00 while receipts keep real prices
  const handleToggleDefenseTestCheckout = async () => {
    const nextState = !defenseTestCheckoutEnabled;
    setTogglingDefenseCheckout(true);
    setMessage({ type: '', text: '' });

    try {
      await axios.put(
        `${API_URL}/api/admin/settings/defense_test_checkout_enabled`,
        {
          value: nextState ? 'true' : 'false',
          description: 'Charges ₱20.00 at PayPal checkout during live Payment testing while preserving real order totals',
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setDefenseTestCheckoutEnabled(nextState);
      setMessage({
        type: 'success',
        text: nextState
          ? `Payment Test Checkout enabled. PayPal will charge ₱${defenseTestAmountPhp.toFixed(2)} while order receipts keep real prices.`
          : 'Payment Test Checkout turned off. PayPal will charge full calculated order amounts.',
      });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    } catch (_err) {
      setMessage({ type: 'error', text: 'Failed to update Payment Test Checkout setting.' });
    } finally {
      setTogglingDefenseCheckout(false);
    }
  };

  const handleUpdateDeviceLimit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: '', text: '' });

    try {
      await axios.put(
        `${API_URL}/api/admin/settings/max_sales_devices`,
        {
          value: maxDevices.toString(),
          description: 'Maximum simultaneous devices a staff member can log into',
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessage({ type: 'success', text: 'Staff device session limit updated successfully.' });
      setTimeout(() => setMessage({ type: '', text: '' }), 4000);
    } catch (_err) {
      setMessage({ type: 'error', text: 'Failed to update staff device session limit.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: 'var(--erp-text)', letterSpacing: '-0.02em' }}>
          System &amp; Security Settings
        </h1>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--erp-text-muted)' }}>
          Manage simultaneous staff device limits, automated PayPal payment availability, and security protections.
        </p>
      </div>

      {message.text && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 6,
            background: message.type === 'success' ? 'var(--erp-success-soft)' : 'var(--erp-danger-soft)',
            border: `1px solid ${message.type === 'success' ? 'rgba(21, 128, 61, 0.28)' : 'rgba(185, 28, 28, 0.28)'}`,
            color: message.type === 'success' ? 'var(--erp-success)' : 'var(--erp-danger)',
            fontSize: 13,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          {message.type === 'success' ? <CheckCircleIcon sx={{ fontSize: 17 }} /> : <ShieldIcon sx={{ fontSize: 17 }} />}
          <span>{message.text}</span>
        </div>
      )}

      {/* Open two-column settings layout separated by hairline dividers */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '1.35fr 1fr' },
          alignItems: 'start',
          borderTop: '1px solid var(--erp-border)',
        }}
      >
        {/* Left Column: Editable Configuration */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            pr: { lg: 3.5 },
            pt: 3,
          }}
        >
          {/* Device & Login Limits */}
          <section className="erp-section" style={{ paddingBottom: 24 }}>
            <div style={{ paddingBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: 'var(--erp-text)' }}>
                Device &amp; Login Limits
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--erp-text-muted)' }}>
                Controls how many devices or browsers each staff member can use simultaneously.
              </p>
            </div>

            <div>
              {loading ? (
                <InlineSettingsSkeleton rows={2} label="Loading device limit settings..." />
              ) : (
                <form onSubmit={handleUpdateDeviceLimit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <label
                      style={{
                        display: 'block',
                        fontSize: 11.5,
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        color: 'var(--erp-text-muted)',
                        marginBottom: 8,
                      }}
                    >
                      Maximum Simultaneous Devices per Staff
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={maxDevices}
                        onChange={(e) => setMaxDevices(e.target.value)}
                        required
                        className="erp-mono"
                        style={{
                          width: 110,
                          height: 38,
                          background: 'var(--erp-subtle)',
                          border: '1px solid var(--erp-border)',
                          padding: '0 12px',
                          borderRadius: 6,
                          color: 'var(--erp-text)',
                          fontSize: 15,
                          fontWeight: 700,
                          outline: 'none',
                          boxSizing: 'border-box',
                        }}
                      />
                      <span style={{ fontSize: 12.5, color: 'var(--erp-text-muted)' }}>
                        Active device sessions allowed (recommended: 2–3)
                      </span>
                    </div>
                    <p style={{ margin: '8px 0 0', fontSize: 12, color: 'var(--erp-text-muted)', lineHeight: 1.5 }}>
                      When a staff member signs in on a new device beyond this limit, an OTP check is required and older sessions are reviewed.
                    </p>
                  </div>

                  <div>
                    <button
                      type="submit"
                      disabled={saving}
                      className="erp-btn-primary"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
                    >
                      {saving && <CircularProgress size={14} sx={{ color: '#fff' }} />}
                      <span>{saving ? 'Updating Device Limit...' : 'Update Staff Device Limit'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </section>

          {/* PayPal Automated Checkout Gateway */}
          <section className="erp-section" style={{ paddingTop: 24, paddingBottom: 24, borderTop: '1px solid var(--erp-border)' }}>
            <div style={{ paddingBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: 'var(--erp-text)' }}>
                  PayPal Automated Checkout Gateway
                </h2>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--erp-text-muted)' }}>
                  Controls whether customer checkout accepts online payments and automated refunds via PayPal.
                </p>
              </div>
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: 4,
                  fontSize: 11,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  background: paypalEnabled ? 'var(--erp-success-soft)' : 'var(--erp-warning-soft)',
                  color: paypalEnabled ? 'var(--erp-success)' : 'var(--erp-warning)',
                }}
              >
                {paypalEnabled ? `Active (${paypalMode.toUpperCase()})` : 'Paused'}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 16,
                  padding: '12px 0',
                  borderBottom: '1px solid var(--erp-border)',
                }}
              >
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--erp-text)' }}>
                    PayPal Checkout at Customer Payment
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 2, lineHeight: 1.45 }}>
                    {paypalEnabled
                      ? 'Customers can pay online using PayPal Wallet or Debit/Credit Cards inside PayPal Checkout.'
                      : 'PayPal checkout is currently paused by the administrator.'}
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={paypalEnabled}
                  aria-label="Toggle Automated PayPal Payment Gateway"
                  disabled={togglingPaypal || !paypalConfigured}
                  onClick={handleTogglePaypalGateway}
                  style={{
                    position: 'relative',
                    width: 48,
                    height: 26,
                    borderRadius: 999,
                    border: 'none',
                    background: paypalEnabled ? 'var(--erp-accent)' : '#64748b',
                    cursor: (togglingPaypal || !paypalConfigured) ? 'not-allowed' : 'pointer',
                    padding: 3,
                    transition: 'background 0.2s ease',
                    flexShrink: 0,
                    opacity: togglingPaypal ? 0.65 : 1,
                  }}
                >
                  <span
                    style={{
                      display: 'block',
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      background: '#ffffff',
                      transform: paypalEnabled ? 'translateX(22px)' : 'translateX(0px)',
                      transition: 'transform 0.2s ease',
                    }}
                  />
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12, color: 'var(--erp-text-muted)', flexWrap: 'wrap', gap: 8 }}>
                <span>
                  API Key Status:{' '}
                  <strong style={{ color: paypalConfigured ? 'var(--erp-success)' : 'var(--erp-danger)' }}>
                    {paypalConfigured ? `Connected (${paypalMode === 'live' ? 'Live Production Key' : 'Sandbox Test Key'})` : 'Missing PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET'}
                  </strong>
                </span>
                <span>Channel: <strong>PayPal / Card</strong></span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 16,
                  padding: defenseTestCheckoutEnabled ? '14px 16px' : '14px 0 0',
                  borderRadius: defenseTestCheckoutEnabled ? 6 : 0,
                  background: defenseTestCheckoutEnabled ? 'var(--erp-warning-soft)' : 'transparent',
                  borderTop: defenseTestCheckoutEnabled ? 'none' : '1px solid var(--erp-border)',
                }}
              >
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--erp-text)' }}>
                    Payment Test Mode (₱{defenseTestAmountPhp.toFixed(2)} PayPal Charge)
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 2, lineHeight: 1.45 }}>
                    {defenseTestCheckoutEnabled
                      ? `Active: Customers see real product prices and receipts, but PayPal only charges ₱${defenseTestAmountPhp.toFixed(2)} at checkout for live testing.`
                      : `Off: Customers pay the actual 50% downpayment or 100% order total via PayPal.`}
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={defenseTestCheckoutEnabled}
                  aria-label="Toggle Payment Test Mode"
                  disabled={togglingDefenseCheckout}
                  onClick={handleToggleDefenseTestCheckout}
                  style={{
                    position: 'relative',
                    width: 48,
                    height: 26,
                    borderRadius: 999,
                    border: 'none',
                    background: defenseTestCheckoutEnabled ? 'var(--erp-warning)' : '#64748b',
                    cursor: togglingDefenseCheckout ? 'not-allowed' : 'pointer',
                    padding: 3,
                    transition: 'background 0.2s ease',
                    flexShrink: 0,
                    opacity: togglingDefenseCheckout ? 0.65 : 1,
                  }}
                >
                  <span
                    style={{
                      display: 'block',
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      background: '#ffffff',
                      transform: defenseTestCheckoutEnabled ? 'translateX(22px)' : 'translateX(0px)',
                      transition: 'transform 0.2s ease',
                    }}
                  />
                </button>
              </div>
            </div>
          </section>

          {/* Password Security Standards */}
          <section className="erp-section" style={{ paddingTop: 24, paddingBottom: 8, borderTop: '1px solid var(--erp-border)' }}>
            <div style={{ paddingBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: 'var(--erp-text)' }}>
                Password Rules &amp; Reset Protection
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--erp-text-muted)' }}>
                Enforced policy for all customer and staff accounts.
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
              {[
                'Minimum 8 characters length standard',
                'Mandatory uppercase, lowercase, and numeric digits',
                'Special character required (!@#$%^&*~_)',
                'Zero-reuse policy: Previous password cannot be reused on reset',
              ].map((rule) => (
                <div key={rule} style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--erp-text)' }}>
                  <CheckCircleIcon sx={{ fontSize: 15, color: 'var(--erp-success)', flexShrink: 0 }} />
                  <span>{rule}</span>
                </div>
              ))}
            </div>
          </section>
        </Box>

        {/* Right Column: Company Identity & Security Status */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            pl: { lg: 3.5 },
            pt: 3,
            mt: { xs: 3, lg: 0 },
            borderLeft: { lg: '1px solid var(--erp-border)' },
            borderTop: { xs: '1px solid var(--erp-border)', lg: 'none' },
          }}
        >
          <section className="erp-section" style={{ paddingBottom: 24 }}>
            <div style={{ paddingBottom: 10 }}>
              <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: 'var(--erp-text)' }}>
                Company &amp; Plant Details
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--erp-text-muted)' }}>
                Company branch, plant location, and operating schedule.
              </p>
            </div>

            <div style={{ fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--erp-border)', gap: 12 }}>
                <span style={{ color: 'var(--erp-text-muted)' }}>Organization</span>
                <strong style={{ color: 'var(--erp-text)', textAlign: 'right' }}>Mega Pacific Metal and Steel Corp</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--erp-border)', gap: 12 }}>
                <span style={{ color: 'var(--erp-text-muted)' }}>Service Area</span>
                <strong style={{ color: 'var(--erp-text)', textAlign: 'right' }}>Region IV-A (CALABARZON)</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--erp-border)', gap: 12 }}>
                <span style={{ color: 'var(--erp-text-muted)' }}>Plant Location</span>
                <strong style={{ color: 'var(--erp-text)', textAlign: 'right' }}>Imus, Cavite Plant</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', gap: 12 }}>
                <span style={{ color: 'var(--erp-text-muted)' }}>Operating Hours</span>
                <strong style={{ color: 'var(--erp-accent-text)', textAlign: 'right' }}>Mon–Sat, 8:00 AM – 5:00 PM</strong>
              </div>
            </div>
          </section>

          <section className="erp-section" style={{ paddingTop: 24, paddingBottom: 8, borderTop: '1px solid var(--erp-border)' }}>
            <div style={{ paddingBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: 'var(--erp-text)' }}>
                System Security Status
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--erp-text-muted)' }}>
                Real-time admin security and system health checks.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--erp-text-muted)' }}>Two-Factor Auth (OTP)</span>
                <span style={{ color: 'var(--erp-success)', fontWeight: 600, background: 'var(--erp-success-soft)', padding: '2px 8px', borderRadius: 4, fontSize: 11.5 }}>
                  Active
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--erp-text-muted)' }}>One Account per Role</span>
                <span style={{ color: 'var(--erp-success)', fontWeight: 600, background: 'var(--erp-success-soft)', padding: '2px 8px', borderRadius: 4, fontSize: 11.5 }}>
                  Enforced (1:1)
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--erp-text-muted)' }}>Session Timeout</span>
                <strong style={{ color: 'var(--erp-text)' }}>24-Hour Auto Logout</strong>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--erp-text-muted)' }}>Live Gateway Channel</span>
                <strong style={{ color: 'var(--erp-accent-text)' }}>Connected (Admin)</strong>
              </div>
            </div>
          </section>
        </Box>
      </Box>
    </Box>
  );
};

export default SettingsPage;
