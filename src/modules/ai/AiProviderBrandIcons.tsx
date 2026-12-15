import React from 'react';
import { Server } from 'lucide-react';
import { AiProviderId } from './aiTypes';

export const AiHeaderBotIcon: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <path
      d="M7 9.5C7 7.01472 9.01472 5 11.5 5H24.5C26.9853 5 29 7.01472 29 9.5V20.5C29 22.9853 26.9853 25 24.5 25H21.2L18 28.8L14.8 25H11.5C9.01472 25 7 22.9853 7 20.5V9.5Z"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <circle cx="14.5" cy="14.5" r="1.8" fill="currentColor" />
    <circle cx="21.5" cy="14.5" r="1.8" fill="currentColor" />
  </svg>
);

export const AiProviderLogo: React.FC<{ providerId: AiProviderId; className?: string }> = ({
  providerId,
  className = 'w-5 h-5'
}) => {
  switch (providerId) {
    case 'claude':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-slate-900 dark:text-slate-100`} aria-hidden="true">
          <path d="M9.4 4.5h2.2l5 15h-2.3l-1.1-3.5H7.7L6.6 19.5H4.4l5-15Zm1.1 3.1L8.4 14h4.2l-2.1-6.4Zm7.3-3.1h2.1l-3.6 15h-2l3.5-15Z" />
        </svg>
      );
    case 'openai':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={`${className} text-slate-900 dark:text-slate-100`} aria-hidden="true">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 3.2c1.9 0 3.6 1 4.4 2.6a4.8 4.8 0 0 1 4.1 6.7 4.8 4.8 0 0 1-2.5 6.3 4.8 4.8 0 0 1-6.2 2 4.8 4.8 0 0 1-6.3-2.5 4.8 4.8 0 0 1-2-6.2A4.8 4.8 0 0 1 7.6 5.8 4.8 4.8 0 0 1 12 3.2Z"
          />
          <circle cx="12" cy="12" r="2.7" />
        </svg>
      );
    case 'gemini':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="geminiGrad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4285F4" />
              <stop offset="50%" stopColor="#9B72CB" />
              <stop offset="100%" stopColor="#D96570" />
            </linearGradient>
          </defs>
          <path
            d="M12 2.5C12.7 7.8 16.2 11.3 21.5 12C16.2 12.7 12.7 16.2 12 21.5C11.3 16.2 7.8 12.7 2.5 12C7.8 11.3 11.3 7.8 12 2.5Z"
            fill="url(#geminiGrad)"
          />
        </svg>
      );
    case 'openrouter':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" stroke="#84cc16" strokeWidth="2.8" />
          <path d="M12 6.5V12L17 15" stroke="#65a30d" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'grok':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-slate-900 dark:text-slate-100`} aria-hidden="true">
          <path d="M4.5 4.5h3.1l4.4 5.9 4.7-5.9h2.8l-6.1 7.6 6.4 7.4h-3.1l-4.7-6-4.9 6H4.3l6.3-7.6-6.1-7.4Z" />
        </svg>
      );
    case 'groq':
      return (
        <span className={`${className} inline-flex items-center justify-center font-bold text-lg leading-none text-slate-800 dark:text-slate-100`}>
          g
        </span>
      );
    case 'deepseek':
      return (
        <svg viewBox="0 0 24 24" fill="#2563eb" className={className} aria-hidden="true">
          <path d="M19.8 11.2c-1.5-2.6-4.7-4-8.1-3.7-3.4.3-6.4 2.5-7.4 5.6-.7 2.2.3 4.5 2.4 5.5 2.7 1.3 6.8 1 9.6-.9 2-1.3 3.7-3.6 3.5-6.5ZM9.2 12.3a1.1 1.1 0 1 1 0-2.2 1.1 1.1 0 0 1 0 2.2Z" />
        </svg>
      );
    case 'mistral':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="3" y="4" width="4" height="4" fill="#f59e0b" />
          <rect x="17" y="4" width="4" height="4" fill="#f59e0b" />
          <rect x="3" y="8" width="8" height="4" fill="#ea580c" />
          <rect x="13" y="8" width="8" height="4" fill="#ea580c" />
          <rect x="3" y="12" width="18" height="4" fill="#dc2626" />
          <rect x="3" y="16" width="4" height="4" fill="#b91c1c" />
          <rect x="10" y="16" width="4" height="4" fill="#b91c1c" />
          <rect x="17" y="16" width="4" height="4" fill="#b91c1c" />
        </svg>
      );
    case 'cerebras':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="#ea580c" strokeWidth="2.1" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8" />
          <path d="M15.5 9.2a4.5 4.5 0 1 0 0 5.6" strokeLinecap="round" />
        </svg>
      );
    case 'custom':
    default:
      return <Server className={`${className} text-slate-600 dark:text-slate-300`} />;
  }
};
