import React, { createContext, useState, useContext, useMemo, useEffect } from 'react';
import { createTheme, ThemeProvider as MuiThemeProvider } from '@mui/material/styles';
import { useLocation } from 'react-router-dom';
import { ROLE_PORTAL_THEMES, getPortalRoleFromPathname, getRoleTypographyTokens } from '../config/roleThemeTokens';

const ThemeContext = createContext();

const getTypography = (isCustomerRoute = false, portalRole = null) => {
  const roleTypography = !isCustomerRoute ? getRoleTypographyTokens(portalRole) : null;
  const bodyFont = isCustomerRoute
    ? '"Roboto", -apple-system, BlinkMacSystemFont, sans-serif'
    : (roleTypography?.body || '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif');
  const headingFont = isCustomerRoute
    ? '"Roboto", -apple-system, BlinkMacSystemFont, sans-serif'
    : (roleTypography?.heading || '"Montserrat", sans-serif');
  const controlFont = isCustomerRoute
    ? '"Roboto", -apple-system, BlinkMacSystemFont, sans-serif'
    : (roleTypography?.control || headingFont);
  const h1Weight = isCustomerRoute ? 800 : (roleTypography?.h1Weight || 800);

  return {
    fontFamily: bodyFont,
    h1: { fontFamily: headingFont, fontWeight: h1Weight, letterSpacing: '-0.025em' },
    h2: { fontFamily: headingFont, fontWeight: 700, letterSpacing: '-0.02em' },
    h3: { fontFamily: headingFont, fontWeight: 700, letterSpacing: '-0.015em' },
    h4: { fontFamily: headingFont, fontWeight: 600, letterSpacing: '-0.01em' },
    h5: { fontFamily: headingFont, fontWeight: 600 },
    h6: { fontFamily: headingFont, fontWeight: 600 },
    button: { fontFamily: controlFont, fontWeight: 600, textTransform: 'none' },
    subtitle1: { fontFamily: controlFont, fontWeight: 600 },
    subtitle2: { fontFamily: controlFont, fontWeight: 600 },
    body1: { fontFamily: bodyFont, lineHeight: 1.65 },
    body2: { fontFamily: bodyFont, lineHeight: 1.6 },
    caption: { fontFamily: bodyFont },
    overline: { fontFamily: controlFont, fontWeight: 700, letterSpacing: '0.1em' },
  };
};

const buildTheme = (mode, isCustomerRoute, portalRole) => {
  const roleTheme = !isCustomerRoute && portalRole ? ROLE_PORTAL_THEMES[portalRole] : null;
  const roleModeTokens = roleTheme ? roleTheme[mode === 'dark' ? 'dark' : 'light'] : null;

  const primaryPalette = isCustomerRoute
    ? {
        main: '#1e3a8a',
        dark: '#172554',
        light: '#2563eb',
        contrastText: '#ffffff',
      }
    : roleModeTokens
      ? {
          main: roleModeTokens.primaryMain,
          dark: roleModeTokens.primaryDark,
          light: roleModeTokens.primaryLight,
          contrastText: '#ffffff',
        }
      : {
          main: '#4f772d',
          dark: '#3d5c22',
          light: '#6b9840',
          contrastText: '#ffffff',
        };

  const secondaryPalette = isCustomerRoute
    ? {
        main: '#172554',
        contrastText: '#ffffff',
      }
    : roleModeTokens
      ? {
          main: roleModeTokens.secondaryMain,
          contrastText: '#ffffff',
        }
      : {
          main: '#31572c',
          contrastText: '#ffffff',
        };

  const primaryButtonGradient = isCustomerRoute
    ? '#1e3a8a'
    : roleModeTokens
      ? roleModeTokens.buttonGradient
      : 'linear-gradient(135deg, #4f772d 0%, #3d5c22 100%)';

  const primaryButtonGradientHover = isCustomerRoute
    ? '#172554'
    : roleModeTokens
      ? roleModeTokens.buttonGradientHover
      : 'linear-gradient(135deg, #5c8a35 0%, #4f772d 100%)';

  const primaryHoverShadow = isCustomerRoute
    ? '0 4px 12px rgba(30, 58, 138, 0.25)'
    : roleModeTokens
      ? `0 4px 12px ${roleModeTokens.hoverShadow}`
      : '0 4px 12px rgba(79,119,45,0.2)';

  const outlinedColor = isCustomerRoute
    ? '#1e3a8a'
    : roleModeTokens
      ? (mode === 'dark' ? roleModeTokens.primaryLight : roleModeTokens.primaryMain)
      : undefined;

  const outlinedHoverColor = isCustomerRoute
    ? '#172554'
    : roleModeTokens
      ? (mode === 'dark' ? '#ffffff' : roleModeTokens.primaryDark)
      : undefined;

  const outlinedTint = isCustomerRoute
    ? 'rgba(30, 58, 138, 0.06)'
    : roleModeTokens
      ? roleModeTokens.outlinedTint
      : undefined;

  return createTheme({
    palette: {
      mode,
      primary: primaryPalette,
      secondary: secondaryPalette,
      success: { main: '#4caf50', light: '#e8f5e9', dark: '#388e3c' },
      warning: { main: '#ed6c02', light: '#fff3e0' },
      error:   { main: '#d32f2f', light: '#fdecea' },
      background: {
        default: mode === 'dark' ? '#0f172a' : '#f8fafc',
        paper:   mode === 'dark' ? '#1e293b' : '#ffffff',
      },
      text: {
        primary:   mode === 'dark' ? '#f8fafc'  : '#0f172a',
        secondary: mode === 'dark' ? '#94a3b8'  : '#546e7a',
        disabled:  mode === 'dark' ? '#475569'  : '#9eb3bf',
      },
      divider: mode === 'dark' ? '#334155' : '#e0e7ef',
    },
    typography: getTypography(isCustomerRoute, portalRole),
    shape: { borderRadius: 12 },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            boxShadow: 'none',
            '&:hover': {
              boxShadow: primaryHoverShadow,
            },
          },
          containedPrimary: {
            background: primaryButtonGradient,
            color: '#ffffff',
            '&:hover': {
              background: primaryButtonGradientHover,
              color: '#ffffff',
            },
            '&.Mui-disabled': isCustomerRoute
              ? {
                  background: '#cbd5e1',
                  color: '#475569',
                }
              : roleModeTokens
                ? {
                    background: roleModeTokens.disabledBg,
                    color: roleModeTokens.disabledText,
                  }
                : {},
          },
          outlinedPrimary: outlinedColor
            ? {
                color: outlinedColor,
                borderColor: outlinedColor,
                '&:hover': {
                  borderColor: outlinedHoverColor,
                  backgroundColor: outlinedTint,
                  color: outlinedHoverColor,
                },
              }
            : {},
          textPrimary: outlinedColor
            ? {
                color: outlinedColor,
                '&:hover': {
                  backgroundColor: outlinedTint,
                  color: outlinedHoverColor,
                },
              }
            : {},
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 16,
            boxShadow: mode === 'dark'
              ? '0 2px 12px rgba(0,0,0,0.4)'
              : '0 2px 12px rgba(0,0,0,0.06)',
            border: `1px solid ${mode === 'dark' ? '#334155' : '#e0e7ef'}`,
          },
        },
      },
      MuiPaper: {
        styleOverrides: { root: { backgroundImage: 'none' } },
      },
      MuiTextField: {
        defaultProps: { variant: 'outlined' },
        styleOverrides: {
          root: {
            '& .MuiOutlinedInput-root': {
              backgroundColor: mode === 'dark' ? '#1e293b' : '#ffffff',
              '& fieldset': { borderColor: mode === 'dark' ? '#334155' : '#e0e7ef' },
              '&:hover fieldset': { borderColor: primaryPalette.main },
            },
          },
        },
      },
      MuiTabs: roleModeTokens
        ? {
            styleOverrides: {
              indicator: {
                backgroundColor: mode === 'dark' ? roleModeTokens.primaryLight : roleModeTokens.primaryMain,
              },
            },
          }
        : {},
      MuiTab: roleModeTokens
        ? {
            styleOverrides: {
              root: {
                '&.Mui-selected': {
                  color: mode === 'dark' ? roleModeTokens.primaryLight : roleModeTokens.primaryMain,
                },
              },
            },
          }
        : {},
      MuiChip: {
        styleOverrides: { root: { fontWeight: 600 } },
      },
      MuiAppBar: {
        styleOverrides: { root: { backgroundImage: 'none' } },
      },
      MuiTableHead: {
        styleOverrides: {
          root: {
            backgroundColor: mode === 'dark' ? '#141d2e' : '#f8fafc',
            '& .MuiTableCell-head': {
              backgroundColor: mode === 'dark' ? '#141d2e' : '#f8fafc',
              color: mode === 'dark' ? '#94a3b8' : '#546e7a',
              borderBottom: `1px solid ${mode === 'dark' ? '#334155' : '#e0e7ef'}`,
            },
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: {
            borderBottom: `1px solid ${mode === 'dark' ? '#334155' : '#e0e7ef'}`,
          },
          head: {
            fontWeight: 700,
            color: mode === 'dark' ? '#94a3b8' : '#546e7a',
            backgroundColor: mode === 'dark' ? '#141d2e' : '#f8fafc',
          },
        },
      },
    },
  });
};

export const ThemeProvider = ({ children }) => {
  const location = useLocation();
  const staffPortals = [
    '/admin', '/sales', '/finance', '/logistic', '/owner', '/superadmin',
    '/admin-1megapacific', '/sales-1megapacific', '/finance-1megapacific',
    '/logistic-1megapacific', '/owner-1megapacific', '/superadmin-0megapacific'
  ];
  const isCustomerRoute = !staffPortals.some((portal) => location.pathname.startsWith(portal));
  const portalRole = isCustomerRoute ? null : getPortalRoleFromPathname(location.pathname);

  const [storedMode, setStoredMode] = useState(() => {
    return localStorage.getItem('mega_pacific_admin_theme') || 'dark';
  });

  // Sales, Finance, Logistics, Admin, and Owner use Light-first Industrial ERP defaults while preserving Dark Mode toggles
  const [salesMode, setSalesMode] = useState(() => {
    return localStorage.getItem('mega_pacific_sales_theme') || 'light';
  });
  const [financeMode, setFinanceMode] = useState(() => {
    return localStorage.getItem('mega_pacific_finance_theme') || 'light';
  });
  const [logisticMode, setLogisticMode] = useState(() => {
    return localStorage.getItem('mega_pacific_logistic_theme') || 'light';
  });
  const [adminMode, setAdminMode] = useState(() => {
    return localStorage.getItem('mega_pacific_admin_erp_theme') || 'light';
  });
  const [ownerMode, setOwnerMode] = useState(() => {
    return localStorage.getItem('mega_pacific_owner_theme') || 'light';
  });

  const isSalesPortal = portalRole === 'sales';
  const isFinancePortal = portalRole === 'finance';
  const isLogisticPortal = portalRole === 'logistic';
  const isAdminPortal = portalRole === 'admin';
  const isOwnerPortal = portalRole === 'owner';
  const mode = isCustomerRoute
    ? 'light'
    : (isSalesPortal
        ? salesMode
        : (isFinancePortal
            ? financeMode
            : (isLogisticPortal
                ? logisticMode
                : (isAdminPortal
                    ? adminMode
                    : (isOwnerPortal ? ownerMode : storedMode)))));

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', mode);
  }, [mode]);

  // Synchronize the active staff portal role attribute so CSS role tokens adapt immediately
  useEffect(() => {
    document.documentElement.setAttribute('data-portal-role', portalRole || 'default');
  }, [portalRole]);

  const toggleTheme = () => {
    if (isSalesPortal) {
      setSalesMode((prev) => {
        const next = prev === 'dark' ? 'light' : 'dark';
        localStorage.setItem('mega_pacific_sales_theme', next);
        return next;
      });
      return;
    }

    if (isFinancePortal) {
      setFinanceMode((prev) => {
        const next = prev === 'dark' ? 'light' : 'dark';
        localStorage.setItem('mega_pacific_finance_theme', next);
        return next;
      });
      return;
    }

    if (isLogisticPortal) {
      setLogisticMode((prev) => {
        const next = prev === 'dark' ? 'light' : 'dark';
        localStorage.setItem('mega_pacific_logistic_theme', next);
        return next;
      });
      return;
    }

    if (isAdminPortal) {
      setAdminMode((prev) => {
        const next = prev === 'dark' ? 'light' : 'dark';
        localStorage.setItem('mega_pacific_admin_erp_theme', next);
        return next;
      });
      return;
    }

    if (isOwnerPortal) {
      setOwnerMode((prev) => {
        const next = prev === 'dark' ? 'light' : 'dark';
        localStorage.setItem('mega_pacific_owner_theme', next);
        return next;
      });
      return;
    }

    setStoredMode((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      localStorage.setItem('mega_pacific_admin_theme', next);
      return next;
    });
  };

  const muiTheme = useMemo(
    () => buildTheme(mode, isCustomerRoute, portalRole),
    [mode, isCustomerRoute, portalRole]
  );

  return (
    <ThemeContext.Provider value={{ mode, toggleTheme, muiTheme, portalRole }}>
      <MuiThemeProvider theme={muiTheme}>
        {children}
      </MuiThemeProvider>
    </ThemeContext.Provider>
  );
};

export const useAdminTheme = () => useContext(ThemeContext);
