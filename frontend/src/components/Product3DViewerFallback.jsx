import React from 'react';
import { Box, Button, Dialog, Paper, Stack, Typography } from '@mui/material';
import { Box as BoxIcon, Monitor } from 'lucide-react';
import { getSupportedLengthRangeText } from '../services/roofModelRegistry';
import { CUSTOMER_FONTS } from '../config/customerThemeTokens';

// Mobile performance warning dialog shown before loading WebGL on phones
export const Mobile3DNoticeDialog = ({
  open,
  studioTheme,
  onBackdropClose,
  onConfirmProceed,
  onClose,
}) => (
  <Dialog
    open={open}
    onClose={onBackdropClose}
    disableEscapeKeyDown
    maxWidth="xs"
    fullWidth
    slotProps={{
      paper: {
        sx: {
          borderRadius: '12px',
          p: 3,
          bgcolor: studioTheme.panelBg,
          border: `1px solid ${studioTheme.border}`,
          color: studioTheme.inkPrimary,
          textAlign: 'center',
          boxShadow: '0 20px 45px rgba(15, 23, 42, 0.25)',
        },
      },
    }}
  >
    <Box
      sx={{
        width: 52,
        height: 52,
        borderRadius: '12px',
        bgcolor: studioTheme.warningBg,
        border: `1px solid ${studioTheme.warningBorder}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        mx: 'auto',
        mb: 2,
        color: studioTheme.warningText,
      }}
    >
      <Monitor size={24} strokeWidth={2} aria-hidden="true" />
    </Box>
    <Typography
      variant="h6"
      sx={{ fontFamily: CUSTOMER_FONTS.heading, fontWeight: 800, mb: 1, color: studioTheme.inkPrimary }}
    >
      Desktop Device Recommended
    </Typography>
    <Typography
      variant="body2"
      sx={{ fontFamily: CUSTOMER_FONTS.body, color: studioTheme.inkSecondary, mb: 3, lineHeight: 1.55 }}
    >
      The interactive 3D viewer runs smoothest on a laptop or desktop computer. Mobile browsers may load slower or limit graphics memory.
    </Typography>
    <Stack spacing={1.25}>
      <Button
        variant="contained"
        fullWidth
        onClick={onConfirmProceed}
        sx={{
          background: 'none',
          bgcolor: '#1e3a8a',
          color: '#ffffff',
          py: 1.15,
          fontFamily: CUSTOMER_FONTS.heading,
          fontWeight: 700,
          borderRadius: '8px',
          textTransform: 'none',
          boxShadow: 'none',
          '&:hover': { background: 'none', bgcolor: '#172554', boxShadow: 'none' },
        }}
      >
        Continue to 3D Viewer
      </Button>
      <Button
        variant="outlined"
        fullWidth
        onClick={onClose}
        sx={{
          py: 1.15,
          fontFamily: CUSTOMER_FONTS.heading,
          fontWeight: 700,
          borderRadius: '8px',
          textTransform: 'none',
          borderColor: studioTheme.borderStrong,
          color: studioTheme.inkSecondary,
        }}
      >
        Go Back
      </Button>
    </Stack>
  </Dialog>
);

// Fallback views when a product has no 3D model or the requested cut length is outside preset ranges
export const Product3DViewerFallback = ({
  studioTheme,
  product,
  isProductSupported,
  isCurvedProfile,
  currentLength,
  modelsForProduct,
  onSelectHouseModel,
  onClose,
}) => (
  <Box
    sx={{
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      p: 4,
      textAlign: 'center',
      bgcolor: studioTheme.shellBg,
    }}
  >
    <Paper
      elevation={0}
      sx={{
        maxWidth: 540,
        p: 4,
        borderRadius: '12px',
        bgcolor: studioTheme.panelBg,
        border: `1px solid ${studioTheme.border}`,
        textAlign: 'center',
      }}
    >
      <Box
        sx={{
          width: 56,
          height: 56,
          borderRadius: '12px',
          bgcolor: studioTheme.dangerBg,
          border: `1px solid ${studioTheme.dangerBorder}`,
          color: studioTheme.dangerText,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          mx: 'auto',
          mb: 2,
        }}
      >
        <BoxIcon size={26} strokeWidth={2} aria-hidden="true" />
      </Box>

      {!isProductSupported ? (
        <>
          <Typography
            variant="h6"
            sx={{ fontFamily: CUSTOMER_FONTS.heading, fontWeight: 800, color: studioTheme.inkPrimary, mb: 1 }}
          >
            No 3D Model Available for This Product
          </Typography>
          <Typography
            variant="body2"
            sx={{ fontFamily: CUSTOMER_FONTS.body, color: studioTheme.inkSecondary, mb: 3, lineHeight: 1.65 }}
          >
            This 3D viewer currently supports <strong>Pico Rib 1220</strong>, <strong>Mega Curved Roof</strong>,{' '}
            <strong>Hermosa Tile</strong>, and <strong>Agua Corr 1220</strong>. A dedicated 3D model for{' '}
            <strong>{product?.name || 'this product'}</strong> is not yet available.
          </Typography>
          <Button
            variant="contained"
            onClick={onClose}
            sx={{
              background: 'none',
              bgcolor: '#1e3a8a',
              color: '#ffffff',
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 700,
              borderRadius: '8px',
              px: 3.5,
              py: 1,
              textTransform: 'none',
              boxShadow: 'none',
              '&:hover': { background: 'none', bgcolor: '#172554', boxShadow: 'none' },
            }}
          >
            Close 3D Viewer
          </Button>
        </>
      ) : (
        <>
          <Typography
            variant="h6"
            sx={{ fontFamily: CUSTOMER_FONTS.heading, fontWeight: 800, color: studioTheme.inkPrimary, mb: 1 }}
          >
            No 3D {isCurvedProfile ? 'Structure' : 'House'} Model for {currentLength}m Cut Length
          </Typography>
          <Typography
            variant="body2"
            sx={{ fontFamily: CUSTOMER_FONTS.body, color: studioTheme.inkSecondary, mb: 3, lineHeight: 1.6 }}
          >
            Choose one of the available {product?.name || 'roofing'} sizes below (supported lengths:{' '}
            {getSupportedLengthRangeText(product?.name)}).
          </Typography>
          <Stack direction="row" spacing={1} justifyContent="center" sx={{ flexWrap: 'wrap', gap: 1 }}>
            {modelsForProduct.map((hm) => (
              <Button
                key={hm.id}
                variant="contained"
                onClick={() => onSelectHouseModel(hm.id)}
                sx={{
                  background: 'none',
                  bgcolor: '#1e3a8a',
                  color: '#ffffff',
                  fontFamily: CUSTOMER_FONTS.heading,
                  fontWeight: 700,
                  borderRadius: '8px',
                  textTransform: 'none',
                  fontSize: '0.8rem',
                  boxShadow: 'none',
                  '&:hover': { background: 'none', bgcolor: '#172554', boxShadow: 'none' },
                }}
              >
                {hm.shortLabel} ({hm.recommendedLength}m • {hm.totalSheets} sheets)
              </Button>
            ))}
          </Stack>
        </>
      )}
    </Paper>
  </Box>
);
