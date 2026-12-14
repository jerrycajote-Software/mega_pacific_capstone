import React from 'react';
import { Box } from '@mui/material';

const resolveProductCadAsset = (product) => {
  const name = String(product?.name || '').toLowerCase();
  const type = String(product?.type || '').toLowerCase();

  if (name.includes('hermosa') || type.includes('tile')) {
    return '/assets/figma-home/profile-hermosa-tile.svg';
  }
  if (name.includes('hi-rib') || name.includes('s-rib') || name.includes('curved')) {
    return '/assets/figma-home/profile-mega-hi-rib.svg';
  }
  if (
    name.includes('gutter') ||
    name.includes('ridge') ||
    name.includes('flashing') ||
    name.includes('capping') ||
    name.includes('screw') ||
    type.includes('accessor') ||
    type.includes('fastener')
  ) {
    return '/assets/figma-home/profile-box-gutter.svg';
  }
  return '/assets/figma-home/profile-pico-rib-1220.svg';
};

// Technical steel profile CAD cross-section illustration fallback when a catalog item has no uploaded photo
const ProductProfileCadArtwork = ({ product }) => {
  const src = resolveProductCadAsset(product);

  return (
    <Box
      component="img"
      src={src}
      alt={`${product?.name || 'Steel roofing profile'} technical cross-section`}
      draggable={false}
      sx={{
        display: 'block',
        width: 302,
        height: 172,
        maxWidth: 'none',
      }}
    />
  );
};

export default ProductProfileCadArtwork;
