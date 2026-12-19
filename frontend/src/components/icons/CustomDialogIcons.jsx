import React from 'react';
import './customIcons.css';

// Based on Microsoft Fluent UI System Color Icons (fluent-color:warning-48, MIT License)
export const CustomDialogWarningIcon = ({ size = 56, className = '', ...props }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`mpi-icon mpi-dialog-warning-icon ${className}`}
      role="img"
      aria-label="Warning Alert"
      {...props}
    >
      <defs>
        <linearGradient id="mpiFluentWarnBg" x1="10.25" x2="34.452" y1="-1.938" y2="46.585" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffcd0f" />
          <stop offset="1" stopColor="#fe8401" />
        </linearGradient>
        <linearGradient id="mpiFluentWarnMark" x1="18.667" x2="28.274" y1="15" y2="35.496" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4a4a4a" />
          <stop offset="1" stopColor="#242424" />
        </linearGradient>
      </defs>
      <path
        fill="url(#mpiFluentWarnBg)"
        d="M20.471 6.228c1.617-2.99 5.916-2.966 7.5.042l15.533 29.502c1.49 2.83-.562 6.23-3.76 6.23H8.255c-3.22 0-5.27-3.44-3.738-6.272z"
      />
      <path
        fill="url(#mpiFluentWarnMark)"
        d="M24 15c.69 0 1.25.56 1.25 1.25v11.5a1.25 1.25 0 1 1-2.5 0v-11.5c0-.69.56-1.25 1.25-1.25m0 20a2 2 0 1 0 0-4a2 2 0 0 0 0 4"
      />
    </svg>
  );
};

// Based on Microsoft Fluent UI System Color Icons (fluent-color:checkmark-circle-48, MIT License)
export const CustomDialogSuccessIcon = ({ size = 56, className = '', ...props }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`mpi-icon mpi-dialog-success-icon ${className}`}
      role="img"
      aria-label="Success Alert"
      {...props}
    >
      <defs>
        <linearGradient id="mpiFluentSuccessBg" x1="5.429" x2="33.033" y1="11.5" y2="40.18" gradientUnits="userSpaceOnUse">
          <stop stopColor="#52d17c" />
          <stop offset="1" stopColor="#22918b" />
        </linearGradient>
        <linearGradient id="mpiFluentSuccessCheck" x1="18.375" x2="21.586" y1="18.627" y2="33.741" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor="#e3ffd9" />
        </linearGradient>
      </defs>
      <path
        fill="url(#mpiFluentSuccessBg)"
        d="M24 4c11.046 0 20 8.954 20 20s-8.954 20-20 20S4 35.046 4 24S12.954 4 24 4"
      />
      <path
        fill="url(#mpiFluentSuccessCheck)"
        d="M32.634 17.616a1.25 1.25 0 0 1 0 1.768l-11 11a1.25 1.25 0 0 1-1.768 0l-4.5-4.5a1.25 1.25 0 0 1 1.768-1.768l3.616 3.616l10.116-10.116a1.25 1.25 0 0 1 1.768 0"
      />
    </svg>
  );
};

// Based on Microsoft Fluent UI System Color Icons (fluent-color:dismiss-circle-48, MIT License)
export const CustomDialogDangerIcon = ({ size = 56, className = '', ...props }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`mpi-icon mpi-dialog-danger-icon ${className}`}
      role="img"
      aria-label="Danger Alert"
      {...props}
    >
      <defs>
        <linearGradient id="mpiFluentDangerBg" x1="10.25" x2="36.5" y1="6.5" y2="45.25" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f83f54" />
          <stop offset="1" stopColor="#ca2134" />
        </linearGradient>
        <linearGradient id="mpiFluentDangerCross" x1="16.708" x2="25.3" y1="24.729" y2="33.663" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fdfdfd" />
          <stop offset="1" stopColor="#fecbe6" />
        </linearGradient>
      </defs>
      <path
        fill="url(#mpiFluentDangerBg)"
        d="M24 4c11.046 0 20 8.954 20 20s-8.954 20-20 20S4 35.046 4 24S12.954 4 24 4"
      />
      <path
        fill="url(#mpiFluentDangerCross)"
        d="m17.782 16.025l.102.091L24 22.233l6.116-6.117a1.25 1.25 0 0 1 1.666-.091l.102.091a1.25 1.25 0 0 1 .091 1.666l-.091.102L25.767 24l6.117 6.116a1.25 1.25 0 0 1 .091 1.666l-.091.102a1.25 1.25 0 0 1-1.666.091l-.102-.091L24 25.767l-6.116 6.117a1.25 1.25 0 0 1-1.666.091l-.102-.091a1.25 1.25 0 0 1-.091-1.666l.091-.102L22.233 24l-6.117-6.116a1.25 1.25 0 0 1-.091-1.666l.091-.102a1.25 1.25 0 0 1 1.666-.091"
      />
    </svg>
  );
};

// Based on Icons8 Flat Color Icons (flat-color-icons:info, MIT License)
export const CustomDialogInfoIcon = ({ size = 56, className = '', ...props }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`mpi-icon mpi-dialog-info-icon ${className}`}
      role="img"
      aria-label="Information Alert"
      {...props}
    >
      <circle cx="24" cy="24" r="21" fill="#2196F3" />
      <path fill="#ffffff" d="M22 22h4v11h-4z" />
      <circle cx="24" cy="16.5" r="2.5" fill="#ffffff" />
    </svg>
  );
};
