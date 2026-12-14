import React, { useState } from 'react';
import { Box, Typography } from '@mui/material';
import {
  AVAILABLE_3D_ROOF_MODELS,
  AVAILABLE_CURVED_ROOF_MODELS,
  AVAILABLE_HERMOSA_TILE_MODELS,
  AVAILABLE_AGUA_CORR_1220_MODELS,
  isPicoRib1220,
  isMegaCurvedRoof,
  isHermosaTile,
  isAguaCorr1220,
} from '../services/roofModelRegistry';
import StructureModelCard from './home/StructureModelCard';

const PROFILE_SHOWCASE_GROUPS = [
  { id: 'pico', label: 'Pico Rib 1220', matcher: (name) => isPicoRib1220(name) || String(name || '').trim().toLowerCase() === 'pico rib', models: AVAILABLE_3D_ROOF_MODELS },
  { id: 'hermosa', label: 'Hermosa Tile', matcher: isHermosaTile, models: AVAILABLE_HERMOSA_TILE_MODELS },
  { id: 'agua', label: 'Agua Corr', matcher: (name) => isAguaCorr1220(name) || String(name || '').trim().toLowerCase() === 'agua corr', models: AVAILABLE_AGUA_CORR_1220_MODELS },
  { id: 'curved', label: 'Mega Curved', matcher: isMegaCurvedRoof, models: AVAILABLE_CURVED_ROOF_MODELS },
];

// Architectural 3D House & Structure Models section matching the approved Figma specification
const Home3DModelsShowcase = ({ availableProducts = [], onCustomizeIn3D }) => {
  const [selectedProfileFilter, setSelectedProfileFilter] = useState('all');

  const activeGroups = PROFILE_SHOWCASE_GROUPS.filter(
    (group) =>
      Array.isArray(availableProducts) &&
      availableProducts.some((p) => group.matcher(p?.name))
  );

  const allAvailableModels = activeGroups.flatMap((group) => group.models);
  if (allAvailableModels.length === 0) return null;

  const activeFilter =
    selectedProfileFilter !== 'all' && !activeGroups.some((g) => g.id === selectedProfileFilter)
      ? 'all'
      : selectedProfileFilter;

  const displayedModels =
    activeFilter === 'all'
      ? allAvailableModels
      : activeGroups.find((g) => g.id === activeFilter)?.models || allAvailableModels;

  const handleSelectStructureFilter = (filterId) => {
    setSelectedProfileFilter(filterId);
  };

  return (
    <Box
      component="section"
      aria-label="Explore 3D House and Structure Models"
      sx={{
        width: '100%',
        bgcolor: '#f8fafc',
        px: { xs: 2, sm: 4, lg: '80px' },
        pt: { xs: 5, md: '64px' },
        pb: { xs: 5, md: '56px' },
      }}
    >
      <Box sx={{ maxWidth: 1280, mx: 'auto', display: 'flex', flexDirection: 'column', gap: '28px' }}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', lg: 'row' },
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', lg: 'flex-end' },
            gap: 2.5,
          }}
        >
          <Box sx={{ maxWidth: 580, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <Typography
              component="h2"
              sx={{
                fontFamily: '"Montserrat", sans-serif',
                fontWeight: 800,
                fontSize: { xs: '1.45rem', sm: '1.65rem', md: '28px' },
                lineHeight: { xs: 1.25, md: '36px' },
                letterSpacing: '-0.6px',
                color: '#0f172a',
              }}
            >
              Explore 3D House &amp; Structure Models
            </Typography>
            <Typography
              sx={{
                fontFamily: '"Inter", sans-serif',
                fontWeight: 400,
                fontSize: '14px',
                lineHeight: '21px',
                color: '#475569',
              }}
            >
              Open any residential layout or clear-span steel arch directly in 360° with pre-calculated sheet counts and cut lengths.
            </Typography>
          </Box>

          {activeGroups.length > 1 && (
            <Box
              role="tablist"
              aria-label="Filter 3D structures by roof profile"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '4px',
                p: '4px',
                borderRadius: '8px',
                bgcolor: '#f1f5f9',
                border: '1px solid #e2e8f0',
                maxWidth: '100%',
              }}
            >
              {[
                { id: 'all', label: `All Models (${allAvailableModels.length})` },
                ...activeGroups.map((g) => ({ id: g.id, label: g.label })),
              ].map((tab) => {
                const isActive = activeFilter === tab.id;
                return (
                  <Box
                    key={tab.id}
                    component="button"
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectStructureFilter(tab.id)}
                    sx={{
                      px: '14px',
                      py: '7px',
                      borderRadius: '6px',
                      border: isActive ? '1px solid #e2e8f0' : '1px solid transparent',
                      bgcolor: isActive ? '#ffffff' : 'transparent',
                      color: isActive ? '#0f172a' : '#475569',
                      fontFamily: '"Inter", sans-serif',
                      fontWeight: isActive ? 600 : 500,
                      fontSize: '13px',
                      lineHeight: 1.25,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      '&:hover': { color: '#0f172a' },
                    }}
                  >
                    {tab.label}
                  </Box>
                );
              })}
            </Box>
          )}
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, minmax(0, 1fr))',
              lg: 'repeat(4, minmax(0, 1fr))',
            },
            gap: '24px',
            alignItems: 'stretch',
          }}
        >
          {displayedModels.map((model) => (
            <StructureModelCard
              key={model.id}
              model={model}
              onCustomizeIn3D={onCustomizeIn3D}
            />
          ))}
        </Box>
      </Box>
    </Box>
  );
};

export default Home3DModelsShowcase;
