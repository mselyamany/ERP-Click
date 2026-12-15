import React from 'react';
import { CloudSolutionId } from '../../utils/cloudIntegrationsClient';

interface BrandIconProps {
  id: CloudSolutionId;
  className?: string;
}

export const GoogleGLogo: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </svg>
);

export const CloudSolutionBrandIcon: React.FC<BrandIconProps> = ({
  id,
  className = 'w-6 h-6'
}) => {
  switch (id) {
    case 'google_drive':
      return (
        <svg className={className} viewBox="0 0 87.3 78" aria-hidden="true">
          <path
            d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z"
            fill="#0066da"
          />
          <path
            d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44a9.06 9.06 0 0 0 -1.2 4.5h27.5z"
            fill="#00ac47"
          />
          <path
            d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.502l5.852 11.5z"
            fill="#ea4335"
          />
          <path
            d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z"
            fill="#00832d"
          />
          <path
            d="m59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z"
            fill="#2684fc"
          />
          <path
            d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z"
            fill="#ffba00"
          />
        </svg>
      );

    case 'github':
      return (
        <svg
          className={`${className} text-slate-900 dark:text-white`}
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 1.5C6.2 1.5 1.5 6.2 1.5 12c0 4.64 3.01 8.58 7.18 9.97.52.1.72-.22.72-.5 0-.25-.01-1.08-.01-1.96-2.92.63-3.54-1.24-3.54-1.24-.48-1.21-1.17-1.53-1.17-1.53-.96-.65.07-.64.07-.64 1.06.07 1.62 1.09 1.62 1.09.94 1.61 2.47 1.15 3.07.88.1-.68.37-1.15.67-1.41-2.33-.27-4.78-1.17-4.78-5.19 0-1.15.41-2.09 1.08-2.82-.11-.27-.47-1.34.1-2.79 0 0 .88-.28 2.89 1.08a10.02 10.02 0 0 1 5.26 0c2.01-1.36 2.89-1.08 2.89-1.08.57 1.45.21 2.52.1 2.79.67.73 1.08 1.67 1.08 2.82 0 4.03-2.46 4.92-4.8 5.18.38.33.72.97.72 1.96 0 1.41-.01 2.55-.01 2.9 0 .28.19.61.73.5A10.51 10.51 0 0 0 22.5 12c0-5.8-4.7-10.5-10.5-10.5z"
          />
        </svg>
      );

    case 'dropbox':
      return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6.5 3L1 6.5l5.5 3.5L12 6.5 6.5 3z" fill="#0061FF" />
          <path d="M17.5 3L12 6.5l5.5 3.5L23 6.5 17.5 3z" fill="#0061FF" />
          <path d="M1 13.5L6.5 17 12 13.5 6.5 10 1 13.5z" fill="#0061FF" />
          <path d="M17.5 10L12 13.5l5.5 3.5L23 13.5 17.5 10z" fill="#0061FF" />
          <path d="M12 14.8L6.5 18.3l5.5 3.5 5.5-3.5L12 14.8z" fill="#0061FF" />
        </svg>
      );

    case 's3':
      return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M4.5 6.5C4.5 4.84 7.86 3.5 12 3.5s7.5 1.34 7.5 3v11c0 1.66-3.36 3-7.5 3s-7.5-1.34-7.5-3v-11z"
            fill="#F97316"
            fillOpacity="0.16"
            stroke="#EA580C"
            strokeWidth="1.6"
          />
          <ellipse cx="12" cy="6.5" rx="7.5" ry="2.8" fill="#FB923C" stroke="#EA580C" strokeWidth="1.5" />
          <path d="M4.5 12c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3" stroke="#EA580C" strokeWidth="1.4" fill="none" />
          <path d="M12 4.5v15" stroke="#C2410C" strokeWidth="1.1" strokeOpacity="0.35" />
        </svg>
      );

    case 'webdav':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="4.2" stroke="#0082C9" strokeWidth="2.1" />
          <circle cx="5.2" cy="12" r="2.7" stroke="#0082C9" strokeWidth="2" />
          <circle cx="18.8" cy="12" r="2.7" stroke="#0082C9" strokeWidth="2" />
        </svg>
      );

    case 'webhook':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M15.5 6.5a3.5 3.5 0 1 0-5.2 3.06L7 15.3a3.5 3.5 0 1 0 3.2 4.9h4.6a3.5 3.5 0 1 0 0-7h-2.1"
            stroke="#7C3AED"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="6.5" r="1.7" fill="#7C3AED" />
          <circle cx="7" cy="17" r="1.7" fill="#7C3AED" />
          <circle cx="17.3" cy="16.7" r="1.7" fill="#7C3AED" />
        </svg>
      );

    case 'server_vault':
    default:
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect
            x="3"
            y="3.5"
            width="18"
            height="6.5"
            rx="1.8"
            fill="#10B981"
            fillOpacity="0.16"
            stroke="#059669"
            strokeWidth="1.6"
          />
          <rect
            x="3"
            y="14"
            width="18"
            height="6.5"
            rx="1.8"
            fill="#10B981"
            fillOpacity="0.16"
            stroke="#059669"
            strokeWidth="1.6"
          />
          <circle cx="7" cy="6.75" r="1.1" fill="#059669" />
          <circle cx="7" cy="17.25" r="1.1" fill="#059669" />
          <path d="M11 6.75h6M11 17.25h6" stroke="#059669" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
  }
};
