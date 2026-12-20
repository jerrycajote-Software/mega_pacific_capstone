import React from 'react';
import './customIcons.css';

// Based on Icons8 Flat Color Icons (flat-color-icons:factory, MIT License)
const CustomAdminFacilityIcon = ({ size = 26, className = '', ...props }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`mpi-icon-base ${className}`}
      role="img"
      aria-label="Manufacturing Facility"
      {...props}
    >
      <path fill="#BF360C" d="M41.2 5h-7.3L32 43h11z" />
      <path fill="#E64A19" d="M33 23h-4v-6l-12 6v-6L5 23v20h28z" />
      <path
        fill="#FFC107"
        d="M9 27h4v4H9zm8 0h4v4h-4zm8 0h4v4h-4zM9 35h4v4H9zm8 0h4v4h-4zm8 0h4v4h-4z"
      />
    </svg>
  );
};

export default CustomAdminFacilityIcon;
