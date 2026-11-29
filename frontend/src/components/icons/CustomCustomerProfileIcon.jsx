import React from 'react';

// Simple user outline icon for Customer Portal Profile navigation
const CustomCustomerProfileIcon = ({ size = 22, className = '', isActive = false }) => {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Profile Icon"
    >
      <circle
        cx="12"
        cy="8"
        r="4"
        fill="currentColor"
        fillOpacity={isActive ? 0.14 : 0}
        stroke="currentColor"
        strokeWidth={isActive ? 2.1 : 1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.5 20.5C4.5 16.9101 7.85786 14.5 12 14.5C16.1421 14.5 19.5 16.9101 19.5 20.5"
        fill="currentColor"
        fillOpacity={isActive ? 0.14 : 0}
        stroke="currentColor"
        strokeWidth={isActive ? 2.1 : 1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export default CustomCustomerProfileIcon;
