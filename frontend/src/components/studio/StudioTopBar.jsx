import React from 'react';
import { Box, Button, Chip, IconButton, Tooltip, Typography } from '@mui/material';
import { Maximize2, Minimize2, Moon, PanelRightClose, PanelRightOpen, Sun, X } from 'lucide-react';
import { CUSTOMER_FONTS } from '../../config/customerThemeTokens';

// Single-row top bar for 3D Roof Views with spec summary, Light/Dark theme switch, sidebar toggle, and close/exit actions
const StudioTopBar = ({
  title = '3D Customization',
  chipLabel = '',
  activeModel,
  currentThickness,
  studioTheme,
  sidebarOpen,
  onToggleStudioTheme,
  onToggleSidebar,
  onExitStudio,
  showExitButton = true,
  exitLabel = 'Exit 3D Customization',
  showFullscreenToggle = false,
  isFullscreen = true,
  onToggleFullscreen,
  showCloseButton = false,
  onClose,
}) => {
  const isLight = studioTheme.isLight;
  const resolvedChipLabel =
    chipLabel ||
    (activeModel
      ? `${activeModel.shortLabel} • ${activeModel.floorArea.split('(')[0].trim()} • ${activeModel.profileName} • ${activeModel.recommendedLength}m Cut • ${currentThickness}`
      : '');

  return (
    <Box
      sx={{
        minHeight: 56,
        px: { xs: 1.5, sm: 2.5, md: 3 },
        py: 1,
        bgcolor: studioTheme.panelBg,
        borderBottom: `1px solid ${studioTheme.border}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1.5,
        flexWrap: 'wrap',
        zIndex: 20,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0, flexWrap: 'wrap' }}>
        <Typography
          sx={{
            fontFamily: CUSTOMER_FONTS.heading,
            fontWeight: 800,
            fontSize: { xs: '0.95rem', sm: '1.05rem' },
            color: studioTheme.inkPrimary,
            letterSpacing: '-0.01em',
          }}
        >
          {title}
        </Typography>

        {resolvedChipLabel && (
          <Chip
            label={resolvedChipLabel}
            size="small"
            sx={{
              display: { xs: 'none', sm: 'inline-flex' },
              bgcolor: studioTheme.accentTint,
              color: studioTheme.accentText,
              border: `1px solid ${studioTheme.accentBorder}`,
              borderRadius: '6px',
              fontFamily: CUSTOMER_FONTS.body,
              fontWeight: 700,
              fontSize: '0.73rem',
            }}
          />
        )}
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box
          component="button"
          type="button"
          onClick={onToggleStudioTheme}
          aria-label={isLight ? 'Switch 3D view to Dark Studio mode' : 'Switch 3D view to Light Studio mode'}
          sx={{
            height: 36,
            px: 1.5,
            borderRadius: '8px',
            border: `1px solid ${studioTheme.borderStrong}`,
            bgcolor: studioTheme.panelMutedBg,
            color: studioTheme.inkPrimary,
            fontFamily: CUSTOMER_FONTS.body,
            fontWeight: 700,
            fontSize: '0.76rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.75,
            cursor: 'pointer',
            transition: 'border-color 0.15s ease, background-color 0.15s ease',
            '&:hover': {
              borderColor: studioTheme.accentText,
              bgcolor: studioTheme.accentTint,
            },
          }}
        >
          {isLight ? (
            <Sun size={15} strokeWidth={2.2} color="#d97706" aria-hidden="true" />
          ) : (
            <Moon size={15} strokeWidth={2.2} color="#93c5fd" aria-hidden="true" />
          )}
          <span>{isLight ? 'Light Mode' : 'Dark Mode'}</span>
        </Box>

        <Box
          component="button"
          type="button"
          onClick={onToggleSidebar}
          aria-label={sidebarOpen ? 'Hide configuration panel' : 'Show configuration panel'}
          sx={{
            height: 36,
            px: 1.4,
            borderRadius: '8px',
            border: `1px solid ${studioTheme.borderStrong}`,
            bgcolor: studioTheme.panelMutedBg,
            color: studioTheme.inkPrimary,
            fontFamily: CUSTOMER_FONTS.body,
            fontWeight: 700,
            fontSize: '0.76rem',
            display: { xs: 'none', md: 'inline-flex' },
            alignItems: 'center',
            gap: 0.75,
            cursor: 'pointer',
            '&:hover': {
              borderColor: studioTheme.accentText,
              bgcolor: studioTheme.accentTint,
            },
          }}
        >
          {sidebarOpen ? (
            <PanelRightClose size={15} strokeWidth={2} aria-hidden="true" />
          ) : (
            <PanelRightOpen size={15} strokeWidth={2} aria-hidden="true" />
          )}
          <span>{sidebarOpen ? 'Hide Panel' : 'Show Controls'}</span>
        </Box>

        {showExitButton && onExitStudio && (
          <Button
            size="small"
            variant="outlined"
            onClick={onExitStudio}
            sx={{
              height: 36,
              color: studioTheme.dangerText,
              borderColor: studioTheme.dangerBorder,
              bgcolor: studioTheme.dangerBg,
              borderRadius: '8px',
              px: 1.75,
              fontFamily: CUSTOMER_FONTS.heading,
              fontSize: '0.76rem',
              fontWeight: 700,
              textTransform: 'none',
              '&:hover': {
                borderColor: '#dc2626',
                bgcolor: isLight ? '#fee2e2' : 'rgba(220, 38, 38, 0.35)',
              },
            }}
          >
            {exitLabel}
          </Button>
        )}

        {showFullscreenToggle && onToggleFullscreen && (
          <Tooltip title={isFullscreen ? 'Exit Fullscreen' : 'Expand to Fullscreen'} arrow>
            <IconButton
              size="small"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Exit Fullscreen' : 'Expand to Fullscreen'}
              sx={{
                width: 36,
                height: 36,
                borderRadius: '8px',
                border: `1px solid ${studioTheme.borderStrong}`,
                bgcolor: studioTheme.panelMutedBg,
                color: studioTheme.inkPrimary,
                '&:hover': {
                  borderColor: studioTheme.accentText,
                  bgcolor: studioTheme.accentTint,
                },
              }}
            >
              {isFullscreen ? (
                <Minimize2 size={15} strokeWidth={2.1} aria-hidden="true" />
              ) : (
                <Maximize2 size={15} strokeWidth={2.1} aria-hidden="true" />
              )}
            </IconButton>
          </Tooltip>
        )}

        {showCloseButton && onClose && (
          <Tooltip title="Close 3D Viewer" arrow>
            <IconButton
              size="small"
              onClick={onClose}
              aria-label="Close 3D Viewer"
              sx={{
                width: 36,
                height: 36,
                borderRadius: '8px',
                border: `1px solid ${studioTheme.borderStrong}`,
                bgcolor: studioTheme.panelMutedBg,
                color: studioTheme.inkPrimary,
                '&:hover': {
                  borderColor: studioTheme.dangerBorder,
                  bgcolor: studioTheme.dangerBg,
                  color: studioTheme.dangerText,
                },
              }}
            >
              <X size={16} strokeWidth={2.2} aria-hidden="true" />
            </IconButton>
          </Tooltip>
        )}
      </Box>
    </Box>
  );
};

export default StudioTopBar;
