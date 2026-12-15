import React, { useEffect, useState } from 'react';
import { PdfExportPayload } from '../../utils/exportUtils';

export const PdfExportPortal: React.FC = () => {
  const [payload, setPayload] = useState<PdfExportPayload | null>(null);

  useEffect(() => {
    let printTimeout: number | undefined;

    const cleanupClass = () => {
      document.body.classList.remove('printing-export-sheet');
    };

    const handleAfterPrint = () => {
      cleanupClass();
    };

    const handleExportEvent = (e: Event) => {
      const customEvent = e as CustomEvent<PdfExportPayload>;
      if (!customEvent.detail) return;
      setPayload(customEvent.detail);
      document.body.classList.add('printing-export-sheet');
      if (printTimeout) window.clearTimeout(printTimeout);
      printTimeout = window.setTimeout(() => {
        window.print();
      }, 90);
    };

    window.addEventListener('erp-pdf-export', handleExportEvent);
    window.addEventListener('afterprint', handleAfterPrint);

    return () => {
      if (printTimeout) window.clearTimeout(printTimeout);
      window.removeEventListener('erp-pdf-export', handleExportEvent);
      window.removeEventListener('afterprint', handleAfterPrint);
      cleanupClass();
    };
  }, []);

  if (!payload) return null;

  const { title, subtitle, companyName, companyNameEn, taxNumber, isAr, columns, rows } = payload;
  const generatedAt = new Date().toLocaleDateString(isAr ? 'ar-SA' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

  return (
    <div
      id="printable-export-sheet"
      dir={isAr ? 'rtl' : 'ltr'}
      className="hidden print:block bg-white text-slate-900 p-6 space-y-5"
    >
      {/* Header */}
      <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
        <div>
          <h1 className="text-base font-black text-slate-900">{companyName}</h1>
          {companyNameEn && <p className="text-xs text-slate-500 mt-0.5">{companyNameEn}</p>}
          {taxNumber && (
            <p className="text-[11px] font-mono text-slate-600 mt-1">
              {isAr ? `الرقم الضريبي: ${taxNumber}` : `VAT #: ${taxNumber}`}
            </p>
          )}
        </div>
        <div className="text-end">
          <h2 className="text-sm font-black text-indigo-700">{title}</h2>
          {subtitle && <p className="text-xs text-slate-600 mt-0.5">{subtitle}</p>}
          <p className="text-[11px] text-slate-500 font-mono mt-1">
            {isAr ? `تاريخ التصدير: ${generatedAt} | عدد السجلات: ${rows.length}` : `Exported: ${generatedAt} | Records: ${rows.length}`}
          </p>
        </div>
      </div>

      {/* Data Table */}
      <div className="border border-slate-300 rounded-lg overflow-hidden">
        <table className="w-full text-[11px] text-start border-collapse">
          <thead>
            <tr className="bg-slate-100 text-slate-900 border-b border-slate-300">
              <th className="py-2 px-2.5 text-center font-bold border-e border-slate-200 w-9">#</th>
              {columns.map(col => (
                <th
                  key={col.key}
                  className="py-2 px-2.5 text-start font-bold border-e last:border-e-0 border-slate-200"
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {rows.map((row, idx) => (
              <tr key={idx} className={idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}>
                <td className="py-1.5 px-2.5 text-center font-mono text-slate-500 border-e border-slate-200 tabular-nums">
                  {idx + 1}
                </td>
                {columns.map(col => (
                  <td
                    key={col.key}
                    className="py-1.5 px-2.5 text-slate-800 border-e last:border-e-0 border-slate-200 tabular-nums"
                  >
                    {row[col.key] !== undefined && row[col.key] !== null && row[col.key] !== ''
                      ? String(row[col.key])
                      : '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-200 text-[10px] text-slate-500">
        <span>{companyName}</span>
        <span>{isAr ? 'مستند مصدر آلياً' : 'System Generated Export'}</span>
      </div>
    </div>
  );
};
