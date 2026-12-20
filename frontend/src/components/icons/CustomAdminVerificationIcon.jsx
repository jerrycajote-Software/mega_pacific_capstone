import React from 'react';
import './customIcons.css';

// Based on Icons8 Flat Color Icons (flat-color-icons:ok, MIT License)
const CustomAdminVerificationIcon = ({ size = 26, className = '', ...props }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`mpi-icon-base ${className}`}
      role="img"
      aria-label="Account Verification"
      {...props}
    >
      <circle cx="24" cy="24" r="21" fill="#4CAF50" />
      <path
        fill="#CCFF90"
        d="M34.6 14.6L21 28.2l-5.6-5.6l-2.8 2.8l8.4 8.4l16.4-16.4z"
      />
    </svg>
  );
};

export default CustomAdminVerificationIcon;
