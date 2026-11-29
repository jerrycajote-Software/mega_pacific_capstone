import React from 'react';

// Simple four-square grid icon for Customer Portal Catalog navigation
const CustomCustomerCatalogIcon = ({ size = 22, className = '', isActive = false }) => {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Products Catalog Icon"
    >
      <rect
        x="3.5"
        y="3.5"
        width="7"
        height="7"
        rx="1.75"
        fill="currentColor"
        fillOpacity={isActive ? 0.14 : 0}
        stroke="currentColor"
        strokeWidth={isActive ? 2.1 : 1.8}
      />
      <rect
        x="13.5"
        y="3.5"
        width="7"
        height="7"
        rx="1.75"
        fill="currentColor"
        fillOpacity={isActive ? 0.14 : 0}
        stroke="currentColor"
        strokeWidth={isActive ? 2.1 : 1.8}
      />
      <rect
        x="3.5"
        y="13.5"
        width="7"
        height="7"
        rx="1.75"
        fill="currentColor"
        fillOpacity={isActive ? 0.14 : 0}
        stroke="currentColor"
        strokeWidth={isActive ? 2.1 : 1.8}
      />
      <rect
        x="13.5"
        y="13.5"
        width="7"
        height="7"
        rx="1.75"
        fill="currentColor"
        fillOpacity={isActive ? 0.14 : 0}
        stroke="currentColor"
        strokeWidth={isActive ? 2.1 : 1.8}
      />
    </svg>
  );
};

export default CustomCustomerCatalogIcon;
