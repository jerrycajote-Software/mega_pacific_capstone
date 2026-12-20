import React from 'react';

// Based on Icons8 Flat Color Icons (flat-color-icons:todo-list, MIT License)
const CustomFulfillmentPlacedIcon = ({ size = 28, className = '', ...props }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Order Placed"
      {...props}
    >
      <path
        fill="#3F51B5"
        d="m17.8 18.1l-7.4 7.3l-4.2-4.1L4 23.5l6.4 6.4l9.6-9.6zm0-13l-7.4 7.3l-4.2-4.1L4 10.5l6.4 6.4L20 7.3zm0 26l-7.4 7.3l-4.2-4.1L4 36.5l6.4 6.4l9.6-9.6z"
      />
      <path
        fill="#90CAF9"
        d="M24 22h20v4H24zm0-13h20v4H24zm0 26h20v4H24z"
      />
    </svg>
  );
};

export default CustomFulfillmentPlacedIcon;
