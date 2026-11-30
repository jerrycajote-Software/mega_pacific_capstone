import React, { useMemo } from 'react';
import { Box } from '@mui/material';
import { parseSafeProductHtmlNodes } from '../../utils/productTextHelper';

const DEFAULT_FALLBACK_TEXT =
  'Detailed specifications and features will appear here once updated by our team.';

// Render allowlisted node descriptors as React elements without raw HTML injection
const renderSafeNodes = (nodes = [], keyPrefix = 'node') =>
  nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;
    if (node.type === 'text') {
      return node.text;
    }

    if (node.tag === 'br') {
      return React.createElement('br', { key });
    }

    const childElements = renderSafeNodes(node.children || [], key);
    return React.createElement(node.tag, { key, ...(node.attrs || {}) }, ...childElements);
  });

// Safely display rich-text product descriptions from the catalog editor
const SafeProductDescription = ({
  html,
  fallbackText = DEFAULT_FALLBACK_TEXT,
  sx = {},
}) => {
  const safeNodes = useMemo(() => parseSafeProductHtmlNodes(html), [html]);

  return (
    <Box sx={sx}>
      {safeNodes.length > 0 ? renderSafeNodes(safeNodes, 'desc') : <p>{fallbackText}</p>}
    </Box>
  );
};

export default SafeProductDescription;
