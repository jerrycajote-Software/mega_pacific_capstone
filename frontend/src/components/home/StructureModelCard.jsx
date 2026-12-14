import React from 'react';
import { Box, Button, Card, Typography } from '@mui/material';
import { isAguaCorr1220, isHermosaTile, isMegaCurvedRoof } from '../../services/roofModelRegistry';
import StructureBlueprintArtwork from './StructureBlueprintArtwork';

const getRoofStyleDescriptor = (model) => {
  const profile = String(model?.profileName || '');
  if (isMegaCurvedRoof(profile)) return 'Barrel Arch';
  if (isHermosaTile(profile)) return 'Step-Tile Roof';
  if (isAguaCorr1220(profile)) return 'Corrugated Roof';
  if (String(model?.name || '').includes('2-Storey')) return '2-Storey Gable';
  return 'Gable Roof';
};

// Individual architectural 3D structure preview card with blueprint CAD art and tabular specs
const StructureModelCard = ({ model, onCustomizeIn3D }) => {
  const floorAreaShort = String(model?.floorArea || '').split('(')[0].trim();
  const roofDescriptor = getRoofStyleDescriptor(model);

  const handleCustomizeStructureIn3D = () => {
    if (onCustomizeIn3D) {
      onCustomizeIn3D(model);
    }
  };

  return (
    <Card
      elevation={0}
      sx={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '12px',
        bgcolor: '#ffffff',
        border: '1px solid #e2e8f0',
        boxShadow: 'none',
        overflow: 'hidden',
        transition: 'border-color 0.2s ease, transform 0.2s ease',
        '&:hover': {
          borderColor: '#1e3a8a',
          transform: 'translateY(-2px)',
        },
      }}
    >
      <StructureBlueprintArtwork model={model} />

      <Box sx={{ p: '18px', flex: 1, display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '4px', minHeight: { sm: 64 } }}>
          <Typography
            sx={{
              fontFamily: '"Inter", sans-serif',
              fontWeight: 600,
              fontSize: '12px',
              lineHeight: '16px',
              color: '#1e3a8a',
            }}
          >
            {model?.profileName || 'Pico Rib 1220'} · {roofDescriptor}
          </Typography>

          <Typography
            component="h3"
            sx={{
              fontFamily: '"Montserrat", sans-serif',
              fontWeight: 700,
              fontSize: '16px',
              lineHeight: '22px',
              color: '#0f172a',
            }}
          >
            {model?.name}
          </Typography>
        </Box>

        <Box sx={{ height: '1px', width: '100%', bgcolor: '#f1f5f9' }} />

        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <Typography sx={{ fontFamily: '"Inter", sans-serif', fontWeight: 500, fontSize: '11px', lineHeight: '15px', color: '#64748b' }}>
              Floor Area
            </Typography>
            <Typography sx={{ fontFamily: '"Montserrat", sans-serif', fontWeight: 700, fontSize: '13px', lineHeight: '18px', color: '#0f172a' }}>
              {floorAreaShort}
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <Typography sx={{ fontFamily: '"Inter", sans-serif', fontWeight: 500, fontSize: '11px', lineHeight: '15px', color: '#64748b' }}>
              Roof Sheets
            </Typography>
            <Typography sx={{ fontFamily: '"Montserrat", sans-serif', fontWeight: 700, fontSize: '13px', lineHeight: '18px', color: '#0f172a' }}>
              {model?.totalSheets} pcs
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <Typography sx={{ fontFamily: '"Inter", sans-serif', fontWeight: 500, fontSize: '11px', lineHeight: '15px', color: '#64748b' }}>
              Cut Length
            </Typography>
            <Typography sx={{ fontFamily: '"Montserrat", sans-serif', fontWeight: 700, fontSize: '13px', lineHeight: '18px', color: '#0f172a' }}>
              {model?.recommendedLength} m
            </Typography>
          </Box>
        </Box>

        <Button
          fullWidth
          onClick={handleCustomizeStructureIn3D}
          sx={{
            mt: 'auto',
            background: 'none',
            bgcolor: '#eff6ff',
            color: '#1e3a8a',
            px: '18px',
            py: '10px',
            borderRadius: '8px',
            fontFamily: '"Montserrat", sans-serif',
            fontWeight: 700,
            fontSize: '13px',
            lineHeight: '19px',
            textTransform: 'none',
            boxShadow: 'none',
            '&:hover': {
              background: 'none',
              bgcolor: '#dbeafe',
              color: '#172554',
              boxShadow: 'none',
            },
          }}
        >
          Customize in 3D
        </Button>
      </Box>
    </Card>
  );
};

export default StructureModelCard;
