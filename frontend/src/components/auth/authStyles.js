// Shared button styles for the Customer Login and Registration screens (48px tall, text only)
export const authPrimaryButtonSx = {
  background: 'none',
  bgcolor: '#1e3a8a',
  color: '#ffffff',
  minHeight: 48,
  borderRadius: '8px',
  fontFamily: '"Montserrat", sans-serif',
  fontWeight: 700,
  fontSize: '14px',
  textTransform: 'none',
  boxShadow: 'none',
  '&:hover': { background: 'none', bgcolor: '#172554', boxShadow: 'none' },
  '&.Mui-disabled': { background: 'none', bgcolor: '#cbd5e1', color: '#475569' },
};

export const authSecondaryButtonSx = {
  background: 'none',
  bgcolor: '#ffffff',
  color: '#0f172a',
  border: '1px solid #cbd5e1',
  minHeight: 48,
  borderRadius: '8px',
  fontFamily: '"Montserrat", sans-serif',
  fontWeight: 700,
  fontSize: '14px',
  textTransform: 'none',
  boxShadow: 'none',
  '&:hover': { background: 'none', bgcolor: '#f8fafc', borderColor: '#94a3b8', boxShadow: 'none' },
};

export const authNoticeBoxSx = {
  px: '14px',
  py: '11px',
  borderRadius: '8px',
  bgcolor: '#f8fafc',
  border: '1px solid #e2e8f0',
  fontFamily: '"Inter", sans-serif',
  fontSize: '12px',
  lineHeight: '18px',
  color: '#475569',
};
