import React from 'react'

export default function CustomCashIcon({ ...props }): JSX.Element {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      {...props}
    >
      <path
        d="M4.8 4.8C3.47452 4.8 2.4 5.87452 2.4 7.2V12C2.4 13.3255 3.47452 14.4 4.8 14.4L4.8 7.2H16.8C16.8 5.87452 15.7255 4.8 14.4 4.8H4.8Z"
        fill="#22C55E"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M7.2 12C7.2 10.6745 8.27452 9.6 9.6 9.6H19.2C20.5255 9.6 21.6 10.6745 21.6 12V16.8C21.6 18.1255 20.5255 19.2 19.2 19.2H9.6C8.27452 19.2 7.2 18.1255 7.2 16.8V12ZM14.4 16.8C15.7255 16.8 16.8 15.7255 16.8 14.4C16.8 13.0745 15.7255 12 14.4 12C13.0745 12 12 13.0745 12 14.4C12 15.7255 13.0745 16.8 14.4 16.8Z"
        fill="#22C55E"
      />
    </svg>
  )
}
