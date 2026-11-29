import React from 'react';

// Simple house outline icon for Customer Portal Home navigation
const CustomCustomerHomeIcon = ({ size = 22, className = '', isActive = false }) => {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Home Icon"
    >
      <path
        d="M3 10.5L12 3L21 10.5V19.5C21 20.3284 20.3284 21 19.5 21H4.5C3.67157 21 3 20.3284 3 19.5V10.5Z"
        fill="currentColor"
        fillOpacity={isActive ? 0.14 : 0}
        stroke="currentColor"
        strokeWidth={isActive ? 2.1 : 1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 21V14.5C9.5 13.9477 9.94772 13.5 10.5 13.5H13.5C14.0523 13.5 14.5 13.9477 14.5 14.5V21"
        stroke="currentColor"
        strokeWidth={isActive ? 2.1 : 1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export default CustomCustomerHomeIcon;
