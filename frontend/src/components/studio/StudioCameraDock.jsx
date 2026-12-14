import React from 'react';
import { Box, Button, IconButton, Tooltip } from '@mui/material';
import { Minus, Plus, RotateCcw, RotateCw } from 'lucide-react';
import { CUSTOMER_FONTS } from '../../config/customerThemeTokens';

const CAMERA_PRESETS = [
  { id: 'default', label: 'Default' },
  { id: 'front', label: 'Front' },
  { id: 'top', label: 'Roof Top' },
  { id: 'edge', label: 'Sheet Edge' },
  { id: 'internal', label: 'Truss View' },
];

// Bottom-center floating camera preset & navigation dock inside the 3D viewport
const StudioCameraDock = ({
  studioTheme,
  activeCameraView = 'default',
  touchpadControlsEnabled = true,
  showTouchpadToggle = true,
  onSetCameraView,
  onRotateCameraStep,
  onZoomIn,
  onZoomOut,
  onToggleTouchpadControls,
}) => {
  return (
    <Box
      sx={{
        position: 'absolute',
        bottom: { xs: 10, sm: 16 },
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 22,
        maxWidth: 'calc(100% - 20px)',
        pointerEvents: 'auto',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 0.45,
          px: 0.9,
          py: 0.55,
          borderRadius: '999px',
          bgcolor: studioTheme.hudBg,
          border: `1px solid ${studioTheme.borderStrong}`,
          backdropFilter: 'blur(10px)',
          boxShadow: studioTheme.isLight
            ? '0 8px 24px rgba(15, 23, 42, 0.1)'
            : '0 8px 24px rgba(0, 0, 0, 0.45)',
          overflowX: 'auto',
          '&::-webkit-scrollbar': { display: 'none' },
        }}
      >
        {CAMERA_PRESETS.map((preset) => {
          const isActive = activeCameraView === preset.id;
          return (
            <Button
              key={preset.id}
              size="small"
              onClick={() => onSetCameraView(preset.id)}
              sx={{
                px: { xs: 1.1, sm: 1.35 },
                py: 0.45,
                minWidth: 0,
                whiteSpace: 'nowrap',
                borderRadius: '999px',
                textTransform: 'none',
                fontFamily: CUSTOMER_FONTS.body,
                fontSize: { xs: '0.7rem', sm: '0.75rem' },
                fontWeight: isActive ? 700 : 600,
                bgcolor: isActive ? '#1e3a8a' : 'transparent',
                color: isActive ? '#ffffff' : studioTheme.inkSecondary,
                '&:hover': {
                  bgcolor: isActive ? '#172554' : studioTheme.accentTint,
                  color: isActive ? '#ffffff' : studioTheme.accentText,
                },
              }}
            >
              {preset.label}
            </Button>
          );
        })}

        <Box
          sx={{
            width: '1px',
            height: 18,
            bgcolor: studioTheme.borderStrong,
            mx: 0.5,
            flexShrink: 0,
          }}
        />

        <Tooltip title="Rotate Left 30°" arrow>
          <IconButton
            size="small"
            onClick={() => onRotateCameraStep(-30)}
            aria-label="Rotate camera left"
            sx={{ color: studioTheme.inkSecondary, p: 0.65 }}
          >
            <RotateCcw size={14} strokeWidth={2.1} />
          </IconButton>
        </Tooltip>

        <Tooltip title="Rotate Right 30°" arrow>
          <IconButton
            size="small"
            onClick={() => onRotateCameraStep(30)}
            aria-label="Rotate camera right"
            sx={{ color: studioTheme.inkSecondary, p: 0.65 }}
          >
            <RotateCw size={14} strokeWidth={2.1} />
          </IconButton>
        </Tooltip>

        <Tooltip title="Zoom In" arrow>
          <IconButton
            size="small"
            onClick={onZoomIn}
            aria-label="Zoom in closer"
            sx={{ color: studioTheme.inkSecondary, p: 0.65 }}
          >
            <Plus size={14} strokeWidth={2.2} />
          </IconButton>
        </Tooltip>

        <Tooltip title="Zoom Out" arrow>
          <IconButton
            size="small"
            onClick={onZoomOut}
            aria-label="Zoom out"
            sx={{ color: studioTheme.inkSecondary, p: 0.65 }}
          >
            <Minus size={14} strokeWidth={2.2} />
          </IconButton>
        </Tooltip>

        {showTouchpadToggle && (
          <Button
            size="small"
            onClick={onToggleTouchpadControls}
            sx={{
              display: { xs: 'none', sm: 'inline-flex' },
              ml: 0.35,
              px: 1.2,
              py: 0.4,
              minWidth: 0,
              whiteSpace: 'nowrap',
              borderRadius: '999px',
              textTransform: 'none',
              fontFamily: CUSTOMER_FONTS.body,
              fontSize: '0.72rem',
              fontWeight: 700,
              bgcolor: touchpadControlsEnabled ? studioTheme.accentTint : 'transparent',
              color: touchpadControlsEnabled ? studioTheme.accentText : studioTheme.inkMuted,
              border: `1px solid ${touchpadControlsEnabled ? studioTheme.accentBorder : studioTheme.border}`,
            }}
          >
            {touchpadControlsEnabled ? 'Touchpad: On' : 'Touchpad: Off'}
          </Button>
        )}
      </Box>
    </Box>
  );
};

export default StudioCameraDock;
