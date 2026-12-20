import React from 'react';
import './customIcons.css';

// Based on Icons8 Flat Color Icons (flat-color-icons:view-details, MIT License)
const CustomLogisticsDetailsIcon = ({ size = 20, className = '', ...props }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`mpi-icon-base ${className}`}
      role="img"
      aria-label="Order Details"
      {...props}
    >
      <path fill="#BBDEFB" d="M7 4h34v40H7z" />
      <path
        fill="#2196F3"
        d="M13 26h4v4h-4zm0-8h4v4h-4zm0 16h4v4h-4zm0-24h4v4h-4zm8 16h14v4H21zm0-8h14v4H21zm0 16h14v4H21zm0-24h14v4H21z"
      />
    </svg>
  );
};

export default CustomLogisticsDetailsIcon;
