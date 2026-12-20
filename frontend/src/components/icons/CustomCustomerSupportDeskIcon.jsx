import React from 'react';
import './customIcons.css';

// Based on Icons8 Flat Color Icons (flat-color-icons:sms, MIT License)
const CustomCustomerSupportDeskIcon = ({ size = 24, className = '', ...props }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`mpi-icon-base ${className}`}
      role="img"
      aria-label="Customer Support"
      {...props}
    >
      <path
        fill="#009688"
        d="M37 39H11l-6 6V11c0-3.3 2.7-6 6-6h26c3.3 0 6 2.7 6 6v22c0 3.3-2.7 6-6 6"
      />
      <g fill="#ffffff">
        <circle cx="24" cy="22" r="3" />
        <circle cx="34" cy="22" r="3" />
        <circle cx="14" cy="22" r="3" />
      </g>
    </svg>
  );
};

export default CustomCustomerSupportDeskIcon;
