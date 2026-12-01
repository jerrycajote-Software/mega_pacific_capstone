import React from 'react';

// Clean minimal green checkmark badge for the Order Placed Successfully screen
const CustomOrderSuccessIcon = ({ size = 80, className = '', ...props }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Order Placed Successfully"
      {...props}
    >
      <circle cx="32" cy="32" r="28" fill="#16a34a" fillOpacity="0.12" />
      <circle cx="32" cy="32" r="20" fill="#16a34a" />
      <path
        d="M23.5 32.5L29 38L40.5 26"
        stroke="#ffffff"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export default CustomOrderSuccessIcon;
