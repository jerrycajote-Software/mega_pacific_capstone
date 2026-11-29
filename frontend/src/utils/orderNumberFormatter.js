// Format an order ID or order object consistently as #ORD-0001 across all frontend views and exports
export const formatOrderNumber = (orderOrId) => {
  if (orderOrId === null || orderOrId === undefined || orderOrId === '') {
    return 'N/A';
  }

  const rawValue = typeof orderOrId === 'object'
    ? (orderOrId.rawId ?? orderOrId.id)
    : orderOrId;

  if (rawValue === null || rawValue === undefined || rawValue === '') {
    return 'N/A';
  }

  const normalized = String(rawValue).trim().replace(/^#?ORD-/i, '');
  if (!normalized) {
    return 'N/A';
  }

  return `#ORD-${normalized.padStart(4, '0')}`;
};
