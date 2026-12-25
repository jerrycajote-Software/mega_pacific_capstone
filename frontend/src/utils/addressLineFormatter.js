// Combine house/street, optional barangay, and optional landmark into the existing address column
export const composeDeliveryAddress = ({ street = '', barangay = '', landmark = '' }) => {
  const cleanStreet = String(street || '').trim().replace(/,+\s*$/, '');
  if (!cleanStreet) return '';

  const parts = [cleanStreet];

  const cleanBarangay = String(barangay || '')
    .trim()
    .replace(/^brgy\.?\s+/i, '')
    .replace(/^barangay\s+/i, '');
  if (cleanBarangay) {
    parts.push(`Brgy. ${cleanBarangay}`);
  }

  const baseAddress = parts.join(', ');
  const cleanLandmark = String(landmark || '')
    .trim()
    .replace(/^\((.*)\)$/, '$1')
    .trim();

  return cleanLandmark ? `${baseAddress} (${cleanLandmark})` : baseAddress;
};

// Split a stored address string into editable street text and an optional trailing landmark
export const parseDeliveryAddress = (fullAddress = '') => {
  const trimmed = String(fullAddress || '').trim();
  if (!trimmed) {
    return { street: '', landmark: '' };
  }

  const match = trimmed.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
  if (match && match[1].trim()) {
    return {
      street: match[1].trim().replace(/,+\s*$/, ''),
      landmark: match[2].trim(),
    };
  }

  return { street: trimmed, landmark: '' };
};
