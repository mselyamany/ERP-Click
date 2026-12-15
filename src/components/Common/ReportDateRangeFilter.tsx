import React from 'react';
import { Calendar, X } from 'lucide-react';
import { useErp } from '../../context/ErpContext';

interface ReportDateRangeFilterProps {
  dateFrom: string;
  dateTo: string;
  onChangeFrom: (val: string) => void;
  onChangeTo: (val: string) => void;
  onReset: () => void;
}

export function isDateInRange(dateStr: string | undefined | null, from: string, to: string): boolean {
  if (!from && !to) return true;
  if (!dateStr) return false;
  const normalized = String(dateStr).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalized)) return false;
  if (from && normalized < from) return false;
  if (to && normalized > to) return false;
  return true;
}

export function formatReportPeriodLabel(from: string, to: string, isAr: boolean): string {
  if (from && to) {
    return isAr ? `الفترة: من ${from} إلى ${to}` : `Period: ${from} to ${to}`;
  }
  if (from) {
    return isAr ? `الفترة: من ${from}` : `Period: From ${from}`;
  }
  if (to) {
    return isAr ? `الفترة: حتى ${to}` : `Period: Up to ${to}`;
  }
  return isAr ? 'الفترة: كافة الفترات' : 'Period: All Time';
}

export const ReportDateRangeFilter: React.FC<ReportDateRangeFilterProps> = ({
  dateFrom,
  dateTo,
  onChangeFrom,
  onChangeTo,
  onReset
}) => {
  const { language } = useErp();
  const isAr = language === 'ar';
  const hasFilter = Boolean(dateFrom || dateTo);

  return (
    <div className="flex flex-wrap items-center gap-2 no-print">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
        <Calendar className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
        <span>{isAr ? 'الفترة:' : 'Period:'}</span>
      </div>

      <div className="flex items-center gap-1.5">
        <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
          {isAr ? 'من' : 'From'}
        </label>
        <input
          type="date"
          value={dateFrom}
          max={dateTo || undefined}
          onChange={e => onChangeFrom(e.target.value)}
          className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
        />
      </div>

      <div className="flex items-center gap-1.5">
        <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
          {isAr ? 'إلى' : 'To'}
        </label>
        <input
          type="date"
          value={dateTo}
          min={dateFrom || undefined}
          onChange={e => onChangeTo(e.target.value)}
          className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
        />
      </div>

      {hasFilter && (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
          title={isAr ? 'عرض كافة الفترات' : 'Clear date filter'}
        >
          <X className="w-3 h-3" />
          <span>{isAr ? 'الكل' : 'All'}</span>
        </button>
      )}
    </div>
  );
};
