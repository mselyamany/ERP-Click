import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { ErpNotificationSeverity } from '../types/erp';

const getToastTone = (severity: ErpNotificationSeverity): string => {
  switch (severity) {
    case 'urgent':
      return 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/70 dark:border-rose-900/70';
    case 'warning':
      return 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200/70 dark:border-amber-900/70';
    case 'success':
      return 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-900/70';
    case 'info':
    default:
      return 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/70 dark:border-indigo-900/70';
  }
};

export const NotificationToasts: React.FC = () => {
  const { language, activeToasts, dismissToast, navigateFromNotification } = useErp();
  const isAr = language === 'ar';

  if (activeToasts.length === 0) return null;

  return (
    <div
      className={`fixed bottom-4 z-50 flex flex-col gap-2 w-[calc(100vw-2rem)] sm:w-96 pointer-events-none ${
        isAr ? 'left-4' : 'right-4'
      }`}
      role="region"
      aria-live="polite"
      aria-label={isAr ? 'التنبيهات الفورية' : 'Live notifications'}
    >
      {activeToasts.map(({ id, notification }) => {
        const IconComp =
          notification.severity === 'urgent' || notification.severity === 'warning'
            ? AlertTriangle
            : notification.severity === 'success'
            ? CheckCircle2
            : Info;

        return (
          <div
            key={id}
            onClick={() => {
              dismissToast(id);
              navigateFromNotification(notification);
            }}
            className="pointer-events-auto flex items-start gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg cursor-pointer hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
          >
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${getToastTone(
                notification.severity
              )}`}
            >
              <IconComp className="w-4 h-4" />
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {isAr ? notification.titleAr : notification.titleEn}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2 leading-snug">
                {isAr ? notification.messageAr : notification.messageEn}
              </p>
            </div>

            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                dismissToast(id);
              }}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
