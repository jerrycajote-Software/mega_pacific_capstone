import React from 'react';
import { Box, Typography, Button, Chip, Tooltip, Stack } from '@mui/material';

// Top studio control bar allowing customers to switch between the 6 house models and available roof types
const StudioHouseRoofSelectorBar = ({
  houseArchitectures = [],
  selectedHouseId,
  onSelectHouseModel,
  availableRoofs = [],
  selectedRoofId,
  onSelectRoofType,
  activeModel,
  currentThickness,
  onExitStudio,
}) => {
  return (
    <Box
      sx={{
        px: { xs: 1.5, md: 3 },
        py: { xs: 1, md: 1.5 },
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        bgcolor: 'rgba(15, 23, 42, 0.96)',
        display: 'flex',
        flexDirection: 'column',
        gap: { xs: 0.9, md: 1.25 },
        zIndex: 10,
      }}
    >
      {/* Title Row & Exit Studio Button */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          flexWrap: 'wrap',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', minWidth: 0 }}>
          <Typography variant="subtitle1" fontWeight={800} sx={{ fontFamily: '"Montserrat", sans-serif', color: '#f8fafc', fontSize: { xs: '0.95rem', md: '1rem' } }}>
            3D Customization
          </Typography>
          {activeModel && (
            <Chip
              label={`${activeModel.shortLabel} • ${activeModel.floorArea.split('(')[0].trim()} • ${activeModel.profileName} • ${activeModel.recommendedLength}m Cut • ${currentThickness}`}
              size="small"
              sx={{
                bgcolor: 'rgba(30, 58, 138, 0.4)',
                color: '#bfdbfe',
                border: '1px solid rgba(96, 165, 250, 0.45)',
                borderRadius: '6px',
                fontWeight: 700,
                fontSize: { xs: '0.68rem', md: '0.72rem' },
                maxWidth: '100%',
                '& .MuiChip-label': {
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                },
              }}
            />
          )}
        </Box>

        <Button
          size="small"
          variant="outlined"
          onClick={onExitStudio}
          sx={{
            color: '#fca5a5',
            borderColor: 'rgba(248, 113, 113, 0.45)',
            bgcolor: 'rgba(127, 29, 29, 0.25)',
            borderRadius: '8px',
            px: 1.75,
            py: 0.45,
            fontFamily: '"Montserrat", sans-serif',
            fontSize: '0.76rem',
            fontWeight: 700,
            textTransform: 'none',
            '&:hover': {
              color: '#ffffff',
              borderColor: '#ef4444',
              bgcolor: 'rgba(220, 38, 38, 0.45)',
            },
          }}
        >
          Exit 3D Customization
        </Button>
      </Box>

      {/* House Model & Available Roof Type Selectors */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', lg: 'row' },
          alignItems: { xs: 'stretch', lg: 'center' },
          justifyContent: 'space-between',
          gap: { xs: 0.75, md: 1.25 },
        }}
      >
        {/* 6 Residential House Models (single-line scrollable strip on mobile/tablet) */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.8,
            minWidth: 0,
            overflowX: { xs: 'auto', lg: 'visible' },
            flexWrap: { xs: 'nowrap', lg: 'wrap' },
            pb: { xs: 0.25, lg: 0 },
            '&::-webkit-scrollbar': { height: 4 },
            '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(148, 163, 184, 0.35)', borderRadius: 2 },
          }}
        >
          <Typography
            variant="caption"
            sx={{
              color: '#94a3b8',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              mr: 0.25,
              flexShrink: 0,
              fontSize: { xs: '0.66rem', md: '0.72rem' },
            }}
          >
            House:
          </Typography>
          <Stack
            direction="row"
            spacing={0.6}
            sx={{
              flexWrap: { xs: 'nowrap', lg: 'wrap' },
              gap: 0.6,
            }}
          >
            {houseArchitectures.map((house) => {
              const isSelected = house.id === selectedHouseId;
              return (
                <Tooltip
                  key={house.id}
                  title={`${house.name} • ${house.floorArea} • ${house.roofLabel}`}
                  arrow
                >
                  <Button
                    size="small"
                    onClick={() => onSelectHouseModel(house.id)}
                    sx={{
                      py: 0.35,
                      px: 1.15,
                      minWidth: 0,
                      flexShrink: 0,
                      whiteSpace: 'nowrap',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      borderRadius: '6px',
                      textTransform: 'none',
                      color: isSelected ? '#ffffff' : '#cbd5e1',
                      bgcolor: isSelected ? '#1e3a8a' : 'rgba(30, 41, 59, 0.8)',
                      border: '1px solid',
                      borderColor: isSelected ? '#60a5fa' : 'rgba(255, 255, 255, 0.12)',
                      '&:hover': {
                        bgcolor: isSelected ? '#172554' : 'rgba(51, 65, 85, 0.9)',
                      },
                    }}
                  >
                    {house.shortLabel}
                  </Button>
                </Tooltip>
              );
            })}
          </Stack>
        </Box>

        {/* Active Catalog Roof Types (single-line scrollable strip on mobile/tablet) */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.8,
            minWidth: 0,
            overflowX: { xs: 'auto', lg: 'visible' },
            flexWrap: { xs: 'nowrap', lg: 'wrap' },
            pb: { xs: 0.25, lg: 0 },
            '&::-webkit-scrollbar': { height: 4 },
            '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(148, 163, 184, 0.35)', borderRadius: 2 },
          }}
        >
          <Typography
            variant="caption"
            sx={{
              color: '#94a3b8',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              mr: 0.25,
              flexShrink: 0,
              fontSize: { xs: '0.66rem', md: '0.72rem' },
            }}
          >
            Roof:
          </Typography>
          <Stack
            direction="row"
            spacing={0.6}
            sx={{
              flexWrap: { xs: 'nowrap', lg: 'wrap' },
              gap: 0.6,
            }}
          >
            {availableRoofs.map((roof) => {
              const isSelected = roof.id === selectedRoofId;
              return (
                <Tooltip
                  key={roof.id}
                  title={`${roof.name} — ${roof.profileTagline} (Linked to ${roof.product?.name || roof.name})`}
                  arrow
                >
                  <Button
                    size="small"
                    onClick={() => onSelectRoofType(roof.id)}
                    sx={{
                      py: 0.38,
                      px: 1.3,
                      minWidth: 0,
                      flexShrink: 0,
                      whiteSpace: 'nowrap',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      borderRadius: '6px',
                      textTransform: 'none',
                      color: isSelected ? '#ffffff' : '#e2e8f0',
                      bgcolor: isSelected ? '#1e3a8a' : 'rgba(30, 41, 59, 0.85)',
                      border: '1px solid',
                      borderColor: isSelected ? '#60a5fa' : 'rgba(255, 255, 255, 0.16)',
                      boxShadow: 'none',
                      '&:hover': {
                        bgcolor: isSelected ? '#172554' : 'rgba(51, 65, 85, 0.95)',
                      },
                    }}
                  >
                    {roof.name}
                  </Button>
                </Tooltip>
              );
            })}
          </Stack>
        </Box>
      </Box>
    </Box>
  );
};

export default StudioHouseRoofSelectorBar;
