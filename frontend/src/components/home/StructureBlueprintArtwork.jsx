import React from 'react';
import { Box } from '@mui/material';
import { isHermosaTile, isMegaCurvedRoof } from '../../services/roofModelRegistry';

const resolveBlueprintAsset = (model) => {
  const id = String(model?.id || '').toLowerCase();
  const name = String(model?.name || '').toLowerCase();
  const profile = String(model?.profileName || '');

  if (isMegaCurvedRoof(profile) || id.includes('curved')) {
    return '/assets/figma-home/blueprint-covered-court.svg';
  }
  if (isHermosaTile(profile) || id.includes('l_shape') || name.includes('l-shape') || name.includes('balcony')) {
    return '/assets/figma-home/blueprint-hermosa-balcony.svg';
  }
  if (id.includes('two_storey') || name.includes('2-storey')) {
    return '/assets/figma-home/blueprint-two-storey-8x6.svg';
  }
  return '/assets/figma-home/blueprint-starter-house-6x6.svg';
};

// Architectural CAD elevation blueprint stage for 3D House & Structure cards
const StructureBlueprintArtwork = ({ model }) => {
  const src = resolveBlueprintAsset(model);

  return (
    <Box
      sx={{
        width: '100%',
        height: 164,
        bgcolor: '#0f172a',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        flexShrink: 0,
      }}
    >
      <Box
        component="img"
        src={src}
        alt={`${model?.name || '3D Structure'} architectural blueprint`}
        draggable={false}
        sx={{
          display: 'block',
          width: 302,
          height: 164,
          maxWidth: 'none',
        }}
      />
    </Box>
  );
};

export default StructureBlueprintArtwork;
