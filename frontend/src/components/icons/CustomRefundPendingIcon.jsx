import React from 'react';
import './customIcons.css';

// Based on Icons8 Flat Color Icons (flat-color-icons:clock, MIT License)
const CustomRefundPendingIcon = ({ size = 28, className = '', ...props }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`mpi-icon-base ${className}`}
      role="img"
      aria-label="Pending Refunds"
      {...props}
    >
      <circle cx="24" cy="24" r="20" fill="#00ACC1" />
      <circle cx="24" cy="24" r="16" fill="#eeeeee" />
      <path fill="#37474F" d="M23 11h2v13h-2z" />
      <path fill="#37474F" d="M31.285 29.654L29.66 31.28l-6.504-6.504l1.626-1.627z" />
      <circle cx="24" cy="24" r="2" fill="#37474F" />
      <circle cx="24" cy="24" r="1" fill="#00ACC1" />
    </svg>
  );
};

export default CustomRefundPendingIcon;
