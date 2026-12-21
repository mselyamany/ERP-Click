import React from 'react';
import { DocTypeCustomField } from '../../types/erp';

interface CustomFieldsSectionProps {
  fields: DocTypeCustomField[];
  values: Record<string, string | number | boolean>;
  onChange: (nextValues: Record<string, string | number | boolean>) => void;
  isAr: boolean;
  disabled?: boolean;
  titleAr?: string;
  titleEn?: string;
}

export function buildCustomFieldInitialValues(
  fields: DocTypeCustomField[],
  existing?: Record<string, string | number | boolean>
): Record<string, string | number | boolean> {
  const result: Record<string, string | number | boolean> = { ...(existing || {}) };
  fields.forEach(f => {
    if (result[f.fieldKey] === undefined && f.defaultValue !== undefined) {
      result[f.fieldKey] = f.defaultValue;
    }
  });
  return result;
}

export function validateRequiredCustomFields(
  fields: DocTypeCustomField[],
  values: Record<string, string | number | boolean>,
  isAr: boolean
): string | null {
  for (const field of fields) {
    if (!field.required) continue;
    const val = values[field.fieldKey];
    if (field.type === 'checkbox') continue;
    if (val === undefined || val === null || String(val).trim() === '') {
      return isAr
        ? `الحقل المخصص "${field.labelAr}" إلزامي ولا يمكن تركه فارغاً.`
        : `Custom field "${field.labelEn || field.labelAr}" is required.`;
    }
  }
  return null;
}

export const CustomFieldsSection: React.FC<CustomFieldsSectionProps> = ({
  fields,
  values,
  onChange,
  isAr,
  disabled = false,
  titleAr = 'الحقول المخصصة',
  titleEn = 'Custom Fields'
}) => {
  if (!fields || fields.length === 0) return null;

  const resolvedTitle = isAr
    ? titleAr?.trim() || 'الحقول المخصصة'
    : titleEn?.trim() || titleAr?.trim() || 'Custom Fields';

  const setField = (key: string, val: string | number | boolean) => {
    onChange({ ...values, [key]: val });
  };

  return (
    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200">
          {resolvedTitle}
        </h4>
        <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          {fields.length} {isAr ? 'حقل' : fields.length === 1 ? 'field' : 'fields'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {fields.map(field => {
          const label = isAr ? field.labelAr : field.labelEn || field.labelAr;
          const placeholder = isAr
            ? field.placeholderAr || ''
            : field.placeholderEn || field.placeholderAr || '';
          const rawVal = values[field.fieldKey] ?? field.defaultValue ?? (field.type === 'checkbox' ? false : '');

          if (field.type === 'checkbox') {
            return (
              <label
                key={field.id}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={Boolean(rawVal)}
                  disabled={disabled}
                  onChange={e => setField(field.fieldKey, e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="font-medium">
                  {label}
                  {field.required && <span className="text-rose-500 ms-1">*</span>}
                </span>
              </label>
            );
          }

          return (
            <div
              key={field.id}
              className={field.type === 'textarea' ? 'sm:col-span-2 lg:col-span-3' : ''}
            >
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {label}
                {field.required && <span className="text-rose-500 ms-1">*</span>}
              </label>

              {field.type === 'select' ? (
                <select
                  value={String(rawVal)}
                  disabled={disabled}
                  onChange={e => setField(field.fieldKey, e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
                >
                  <option value="">{isAr ? '-- اختر --' : '-- Select --'}</option>
                  {(field.options || []).map(opt => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : field.type === 'textarea' ? (
                <textarea
                  rows={2}
                  value={String(rawVal)}
                  disabled={disabled}
                  placeholder={placeholder}
                  onChange={e => setField(field.fieldKey, e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
                />
              ) : (
                <input
                  type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                  value={String(rawVal)}
                  disabled={disabled}
                  placeholder={placeholder}
                  onChange={e =>
                    setField(
                      field.fieldKey,
                      field.type === 'number'
                        ? e.target.value === ''
                          ? ''
                          : Number(e.target.value)
                        : e.target.value
                    )
                  }
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 disabled:opacity-60 tabular-nums"
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
