import React, { useState, useEffect } from 'react';
import { CheckSquare, Square, FileSpreadsheet, FileText, Trash2, X } from 'lucide-react';

interface SelectionExportBarProps {
  totalCount: number;
  selectedCount: number;
  onToggleSelectAll: () => void;
  onClearSelection: () => void;
  onExportExcel: () => void;
  onExportPdf: () => void;
  onDeleteSelected?: () => void;
  onDeleteAll?: () => void;
  isAr: boolean;
}

export const SelectionExportBar: React.FC<SelectionExportBarProps> = ({
  totalCount,
  selectedCount,
  onToggleSelectAll,
  onClearSelection,
  onExportExcel,
  onExportPdf,
  onDeleteSelected,
  onDeleteAll,
  isAr
}) => {
  const allSelected = totalCount > 0 && selectedCount >= totalCount;
  const [confirmingMode, setConfirmingMode] = useState<'none' | 'selected' | 'all'>('none');

  useEffect(() => {
    if (selectedCount === 0) {
      setConfirmingMode('none');
    }
  }, [selectedCount]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs text-xs no-print">
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleSelectAll}
          disabled={totalCount === 0}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors"
        >
          {allSelected ? (
            <CheckSquare className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
          ) : (
            <Square className="w-3.5 h-3.5 text-slate-400" />
          )}
          <span>
            {allSelected
              ? isAr ? 'إلغاء تحديد الكل' : 'Deselect All'
              : isAr ? 'تحديد الكل' : 'Select All'}
          </span>
        </button>

        {selectedCount > 0 ? (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-semibold tabular-nums">
            <span>
              {isAr ? `تم تحديد ${selectedCount} من ${totalCount}` : `${selectedCount} of ${totalCount} selected`}
            </span>
            <button
              type="button"
              onClick={onClearSelection}
              className="p-0.5 rounded hover:bg-indigo-100 dark:hover:bg-indigo-900/60"
              title={isAr ? 'مسح التحديد' : 'Clear'}
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ) : (
          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {isAr
              ? `إجمالي السجلات المعروضة: ${totalCount} (قم بتحديد العناصر أولاً لإظهار الإجراءات)`
              : `Showing ${totalCount} records (select items first for actions)`}
          </span>
        )}
      </div>

      {selectedCount > 0 && (
        <div className="flex flex-wrap items-center gap-2 animate-in fade-in duration-150">
          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800/80 transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>
              {isAr ? `تصدير Excel (${selectedCount})` : `Excel (${selectedCount})`}
            </span>
          </button>

          <button
            type="button"
            onClick={onExportPdf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-200 dark:border-amber-800/80 transition-colors whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>
              {isAr ? `تصدير PDF (${selectedCount})` : `PDF (${selectedCount})`}
            </span>
          </button>

          {onDeleteSelected && (
            confirmingMode === 'selected' ? (
              <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800">
                <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 px-1">
                  {allSelected
                    ? isAr ? `حذف الجميع (${selectedCount})؟` : `Delete All (${selectedCount})?`
                    : isAr ? `حذف المحدد (${selectedCount})؟` : `Delete (${selectedCount})?`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteSelected();
                    setConfirmingMode('none');
                  }}
                  className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold transition-colors"
                >
                  {isAr ? 'نعم، حذف' : 'Confirm'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingMode('none')}
                  className="px-2 py-0.5 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 text-[11px] font-medium transition-colors"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingMode('selected')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-800/80 transition-colors whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>
                  {allSelected
                    ? isAr ? `حذف الجميع (${selectedCount})` : `Delete All (${selectedCount})`
                    : isAr ? `حذف المحدد (${selectedCount})` : `Delete Selected (${selectedCount})`}
                </span>
              </button>
            )
          )}

          {onDeleteAll && !allSelected && totalCount > 1 && (
            confirmingMode === 'all' ? (
              <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-rose-100 dark:bg-rose-950/70 border border-rose-400 dark:border-rose-700">
                <span className="text-[11px] font-semibold text-rose-800 dark:text-rose-200 px-1">
                  {isAr ? `حذف الكل (${totalCount})؟` : `Delete All (${totalCount})?`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteAll();
                    setConfirmingMode('none');
                  }}
                  className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold transition-colors"
                >
                  {isAr ? 'تأكيد الكل' : 'Confirm All'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingMode('none')}
                  className="px-2 py-0.5 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 text-[11px] font-medium transition-colors"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingMode('all')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isAr ? `حذف الجميع (${totalCount})` : `Delete All (${totalCount})`}</span>
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
};
