import React from 'react';
import { Box, Typography } from '@mui/material';
import {
  buildDesignPreviewSummaryText,
  formatChangedPreviewFields,
} from '../../utils/capture3DDesignPreview';

// Compact saved-design details bar and mismatch note displayed beneath the product gallery
const ProductDesignPreviewBar = ({
  designPreview,
  previewMatch = { matches: true, changedFields: [] },
  isViewingDesignSlide = true,
  refreshActionHint = 'Return to 3D Customization',
}) => {
  if (!designPreview?.imageUrl) return null;

  const summaryText = buildDesignPreviewSummaryText(designPreview);
  const changedListText = formatChangedPreviewFields(previewMatch?.changedFields || []);

  return (
    <Box sx={{ mt: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
      <Box
        sx={{
          px: 1.5,
          py: 1.1,
          borderRadius: '6px',
          bgcolor: '#f8fafc',
          border: '1px solid #e2e8f0',
          display: 'flex',
          flexDirection: 'column',
          gap: 0.25,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
            flexWrap: 'wrap',
          }}
        >
          <Typography
            sx={{
              fontFamily: '"Roboto", sans-serif',
              fontSize: '12px',
              fontWeight: 700,
              color: '#0f172a',
            }}
          >
            Your Saved 3D Design Preview
          </Typography>
          {!isViewingDesignSlide && (
            <Typography
              sx={{
                fontFamily: '"Roboto", sans-serif',
                fontSize: '11.5px',
                fontWeight: 500,
                color: '#64748b',
              }}
            >
              Select the 3D thumbnail above to view it
            </Typography>
          )}
        </Box>
        {summaryText && (
          <Typography
            sx={{
              fontFamily: '"Roboto", sans-serif',
              fontSize: '12.5px',
              color: '#475569',
              lineHeight: 1.45,
            }}
          >
            {summaryText}
          </Typography>
        )}
      </Box>

      {!previewMatch?.matches && (
        <Box
          role="status"
          sx={{
            px: 1.5,
            py: 1,
            borderRadius: '6px',
            bgcolor: '#fffbeb',
            border: '1px solid #fde68a',
          }}
        >
          <Typography
            sx={{
              fontFamily: '"Roboto", sans-serif',
              fontSize: '12px',
              lineHeight: 1.5,
              color: '#92400e',
              fontWeight: 500,
            }}
          >
            You changed {changedListText} since this preview was saved. Click{' '}
            <Box component="span" sx={{ fontWeight: 700 }}>
              {refreshActionHint}
            </Box>{' '}
            to update the design image.
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default ProductDesignPreviewBar;
