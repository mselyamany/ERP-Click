import React from 'react';

export interface WhatsAppIconProps extends React.SVGProps<SVGSVGElement> {
  className?: string;
}

/**
 * Standard WhatsApp emblem (speech bubble with telephone handset inside).
 * Adapts to `currentColor` across app tiles, sidebar items, KPI cards, and action buttons.
 */
export const WhatsAppIcon: React.FC<WhatsAppIconProps> = ({ className = 'w-4 h-4', ...props }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
    {...props}
  >
    <path
      d="M12 2.2a9.8 9.8 0 0 0-8.49 14.7L2.2 21.8l4.9-1.31A9.8 9.8 0 1 0 12 2.2Z"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M9.1 8.15c-.2-.45-.41-.46-.6-.47h-.51c-.18 0-.47.07-.72.34-.25.27-.94.92-.94 2.24 0 1.32.96 2.6 1.1 2.78.14.18 1.87 2.98 4.61 4.06 2.28.9 2.74.72 3.24.67.5-.05 1.6-.65 1.82-1.28.23-.63.23-1.17.16-1.28-.07-.11-.25-.18-.52-.32-.27-.14-1.6-.79-1.84-.88-.25-.09-.43-.14-.61.14-.18.27-.7.88-.86 1.06-.16.18-.32.2-.59.07-.27-.14-1.14-.42-2.18-1.34-.81-.72-1.35-1.61-1.51-1.88-.16-.27-.02-.42.12-.55.12-.12.27-.32.41-.47.14-.16.18-.27.27-.45.09-.18.05-.34-.02-.48-.07-.13-.59-1.46-.83-1.99Z"
      fill="currentColor"
    />
  </svg>
);
