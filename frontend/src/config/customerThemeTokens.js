// Shared design tokens for the Mega Pacific Customer Portal (Light-first Navy & Slate architectural theme)

export const CUSTOMER_COLORS = {
  pageBg: '#f8fafc',
  surface: '#ffffff',
  surfaceMuted: '#f1f5f9',
  surfaceDark: '#0b1528',
  footerDark: '#0f172a',
  border: '#e2e8f0',
  borderStrong: '#cbd5e1',
  borderHover: '#94a3b8',
  inkPrimary: '#0f172a',
  inkBody: '#475569',
  inkMuted: '#64748b',
  inkDisabled: '#94a3b8',
  navy: '#1e3a8a',
  navyHover: '#172554',
  navyTint: '#eff6ff',
  navyTintBorder: '#bfdbfe',
  blueAccent: '#2563eb',
  success: '#16a34a',
  successBg: '#f0fdf4',
  successBorder: '#bbf7d0',
  warning: '#d97706',
  warningBg: '#fffbeb',
  warningBorder: '#fde68a',
  danger: '#dc2626',
  dangerText: '#b91c1c',
  dangerBg: '#fef2f2',
  dangerBorder: '#fecaca',
};

export const CUSTOMER_FONTS = {
  heading: '"Roboto", -apple-system, BlinkMacSystemFont, sans-serif',
  body: '"Roboto", -apple-system, BlinkMacSystemFont, sans-serif',
};

export const customerSurfaceCardSx = {
  bgcolor: CUSTOMER_COLORS.surface,
  border: `1px solid ${CUSTOMER_COLORS.border}`,
  borderRadius: '12px',
  boxShadow: 'none',
  backgroundImage: 'none',
};

export const customerPrimaryButtonSx = {
  background: 'none',
  bgcolor: CUSTOMER_COLORS.navy,
  color: '#ffffff',
  minHeight: 46,
  px: 2.75,
  borderRadius: '8px',
  fontFamily: CUSTOMER_FONTS.heading,
  fontWeight: 700,
  fontSize: '14px',
  textTransform: 'none',
  boxShadow: 'none',
  '&:hover': {
    background: 'none',
    bgcolor: CUSTOMER_COLORS.navyHover,
    boxShadow: 'none',
  },
  '&.Mui-disabled': {
    background: 'none',
    bgcolor: '#cbd5e1',
    color: '#475569',
  },
};

export const customerSecondaryButtonSx = {
  background: 'none',
  bgcolor: CUSTOMER_COLORS.surface,
  color: CUSTOMER_COLORS.inkPrimary,
  border: `1px solid ${CUSTOMER_COLORS.borderStrong}`,
  minHeight: 46,
  px: 2.5,
  borderRadius: '8px',
  fontFamily: CUSTOMER_FONTS.heading,
  fontWeight: 700,
  fontSize: '14px',
  textTransform: 'none',
  boxShadow: 'none',
  '&:hover': {
    background: 'none',
    bgcolor: CUSTOMER_COLORS.pageBg,
    borderColor: CUSTOMER_COLORS.borderHover,
    boxShadow: 'none',
  },
  '&.Mui-disabled': {
    bgcolor: CUSTOMER_COLORS.surfaceMuted,
    borderColor: CUSTOMER_COLORS.border,
    color: CUSTOMER_COLORS.inkDisabled,
  },
};

export const customerDangerButtonSx = {
  background: 'none',
  bgcolor: CUSTOMER_COLORS.danger,
  color: '#ffffff',
  minHeight: 46,
  px: 2.5,
  borderRadius: '8px',
  fontFamily: CUSTOMER_FONTS.heading,
  fontWeight: 700,
  fontSize: '14px',
  textTransform: 'none',
  boxShadow: 'none',
  '&:hover': {
    background: 'none',
    bgcolor: '#b91c1c',
    boxShadow: 'none',
  },
  '&.Mui-disabled': {
    background: 'none',
    bgcolor: '#cbd5e1',
    color: '#475569',
  },
};

export const customerInputSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: '8px',
    bgcolor: CUSTOMER_COLORS.surface,
    fontFamily: CUSTOMER_FONTS.body,
    minHeight: 44,
    '& fieldset': { borderColor: CUSTOMER_COLORS.borderStrong },
    '&:hover fieldset': { borderColor: CUSTOMER_COLORS.borderHover },
    '&.Mui-focused fieldset': { borderColor: CUSTOMER_COLORS.navy, borderWidth: '1px' },
    '&.Mui-error fieldset': { borderColor: CUSTOMER_COLORS.dangerText },
  },
  '& .MuiInputBase-input': {
    py: '10px',
    px: '14px',
    fontSize: { xs: '15px', sm: '14px' },
    color: CUSTOMER_COLORS.inkPrimary,
  },
  '& .MuiSelect-select': {
    py: '10px',
    px: '14px',
    fontSize: { xs: '15px', sm: '14px' },
    color: CUSTOMER_COLORS.inkPrimary,
  },
  '& .MuiFormHelperText-root': {
    mx: 0,
    mt: '6px',
    fontFamily: CUSTOMER_FONTS.body,
    fontSize: '12px',
    lineHeight: '16px',
  },
};

export const customerDialogPaperSx = {
  bgcolor: CUSTOMER_COLORS.surface,
  border: `1px solid ${CUSTOMER_COLORS.border}`,
  borderRadius: '12px',
  boxShadow: '0 20px 44px rgba(15, 23, 42, 0.14)',
  backgroundImage: 'none',
};

export const customerPairedDialogActionsSx = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '12px',
  alignItems: 'stretch',
  px: { xs: 2.5, sm: 3 },
  pb: { xs: 2.5, sm: 3 },
  pt: 1,
};

export const customerPageContainerSx = {
  maxWidth: 1280,
  mx: 'auto',
  px: { xs: 2, sm: 3, lg: 4 },
  py: { xs: 2.5, sm: 3.5 },
};

export const customerSectionTitleSx = {
  fontFamily: CUSTOMER_FONTS.heading,
  fontWeight: 800,
  color: CUSTOMER_COLORS.inkPrimary,
  letterSpacing: '-0.02em',
};

export const customerTabularNumberSx = {
  fontVariantNumeric: 'tabular-nums',
};
