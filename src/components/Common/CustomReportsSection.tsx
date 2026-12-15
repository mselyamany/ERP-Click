import React, { useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { BuildReportLocation, CustomReportDefinition } from '../../types/erp';
import { executeCustomReport, REPORT_SOURCES_META } from '../../utils/buildMetadata';
import { exportToExcel, triggerPdfExport } from '../../utils/exportUtils';
import { FileSpreadsheet, Printer, Search, Wrench } from 'lucide-react';

interface CustomReportsSectionProps {
  location: BuildReportLocation;
  titleAr?: string;
  titleEn?: string;
}

const SingleCustomReportCard: React.FC<{ report: CustomReportDefinition }> = ({ report }) => {
  const {
    invoices,
    purchaseInvoices,
    inventory,
    clients,
    suppliers,
    paymentEntries,
    journalEntries,
    stockEntries,
    warehouses,
    doctypeCustomizations,
    formatCurrency,
    language,
    settings,
    setActiveTab,
    setBuildSubTab,
    hasPermission
  } = useErp();

  const isAr = language === 'ar';
  const [searchTerm, setSearchTerm] = useState('');

  const executed = useMemo(
    () =>
      executeCustomReport(
        report,
        {
          invoices,
          purchaseInvoices,
          inventory,
          clients,
          suppliers,
          paymentEntries,
          journalEntries,
          stockEntries,
          warehouses
        },
        doctypeCustomizations,
        isAr
      ),
    [
      report,
      invoices,
      purchaseInvoices,
      inventory,
      clients,
      suppliers,
      paymentEntries,
      journalEntries,
      stockEntries,
      warehouses,
      doctypeCustomizations,
      isAr
    ]
  );

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return executed.rows;
    return executed.rows.filter(row =>
      executed.columns.some(col => String(row[col.key] ?? '').toLowerCase().includes(q))
    );
  }, [executed, searchTerm]);

  const sourceMeta = REPORT_SOURCES_META.find(s => s.key === report.source);
  const reportTitle = isAr ? report.nameAr : report.nameEn || report.nameAr;

  const formatCell = (val: string | number | undefined, format?: string) => {
    if (val === undefined || val === null) return '—';
    if (format === 'currency') return formatCurrency(Number(val || 0));
    if (format === 'number') return Number(val || 0).toLocaleString(isAr ? 'ar-SA' : 'en-US');
    return String(val);
  };

  const handleExcel = () => {
    exportToExcel({
      fileName: reportTitle.replace(/\s+/g, '_'),
      sheetName: reportTitle.slice(0, 28),
      columns: executed.columns.map(c => ({
        header: isAr ? c.labelAr : c.labelEn || c.labelAr,
        key: c.key
      })),
      rows: filteredRows,
      isAr
    });
  };

  const handlePdf = () => {
    triggerPdfExport({
      title: reportTitle,
      subtitle: isAr ? report.descriptionAr : report.descriptionEn,
      companyName: settings.name,
      companyNameEn: settings.nameEn,
      taxNumber: settings.taxNumber,
      isAr,
      columns: executed.columns.map(c => ({
        header: isAr ? c.labelAr : c.labelEn || c.labelAr,
        key: c.key
      })),
      rows: filteredRows.map(row => {
        const formatted: Record<string, string | number> = {};
        executed.columns.forEach(c => {
          formatted[c.key] = formatCell(row[c.key], c.format);
        });
        return formatted;
      })
    });
  };

  const hasTotals = Object.keys(executed.totals).length > 0;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
        <div className="min-w-0">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">{reportTitle}</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            <span>{isAr ? sourceMeta?.labelAr : sourceMeta?.labelEn}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>
              {report.mode === 'summary'
                ? isAr ? 'تقرير تجميعي' : 'Summary'
                : isAr ? 'تقرير جدولي' : 'Tabular'}
            </span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span className="tabular-nums">
              {filteredRows.length} {isAr ? 'سجل' : 'rows'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder={isAr ? 'بحث في التقرير...' : 'Search...'}
              className="ps-8 pe-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 w-40 sm:w-48 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="button"
            onClick={handleExcel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Excel</span>
          </button>
          <button
            type="button"
            onClick={handlePdf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5 text-indigo-600" />
            <span>PDF</span>
          </button>
          {hasPermission('build', 'view') && (
            <button
              type="button"
              onClick={() => {
                setBuildSubTab('reports');
                setActiveTab('build');
              }}
              title={isAr ? 'تعديل في البناء والتخصيص' : 'Edit in Build'}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              <Wrench className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs text-start">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
              <th className="py-2.5 px-4 text-center w-10">#</th>
              {executed.columns.map(col => (
                <th
                  key={col.key}
                  className={`py-2.5 px-4 font-semibold whitespace-nowrap ${
                    col.format === 'currency' || col.format === 'number' ? 'text-end' : 'text-start'
                  }`}
                >
                  {isAr ? col.labelAr : col.labelEn || col.labelAr}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredRows.length === 0 ? (
              <tr>
                <td
                  colSpan={executed.columns.length + 1}
                  className="py-8 text-center text-slate-500 dark:text-slate-400"
                >
                  {isAr ? 'لا توجد بيانات مطابقة حالياً.' : 'No matching records found.'}
                </td>
              </tr>
            ) : (
              filteredRows.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="py-2.5 px-4 text-center text-slate-400 font-mono tabular-nums">
                    {idx + 1}
                  </td>
                  {executed.columns.map(col => (
                    <td
                      key={col.key}
                      className={`py-2.5 px-4 text-slate-800 dark:text-slate-200 ${
                        col.format === 'currency' || col.format === 'number'
                          ? 'text-end font-mono tabular-nums font-medium'
                          : col.format === 'date'
                          ? 'font-mono tabular-nums whitespace-nowrap'
                          : ''
                      }`}
                    >
                      {formatCell(row[col.key], col.format)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
          {hasTotals && filteredRows.length > 0 && (
            <tfoot>
              <tr className="bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white">
                <td className="py-2.5 px-4 text-center">—</td>
                {executed.columns.map((col, idx) => (
                  <td
                    key={col.key}
                    className={`py-2.5 px-4 ${
                      col.format === 'currency' || col.format === 'number'
                        ? 'text-end font-mono tabular-nums'
                        : 'text-start'
                    }`}
                  >
                    {idx === 0 && executed.totals[col.key] === undefined
                      ? isAr
                        ? 'الإجمالي'
                        : 'Total'
                      : executed.totals[col.key] !== undefined
                      ? formatCell(
                          filteredRows.reduce((s, r) => s + Number(r[col.key] || 0), 0),
                          col.format
                        )
                      : ''}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
};

const REPORT_SOURCE_TO_MODULE: Record<string, string> = {
  sales_invoices: 'selling',
  quotations: 'selling',
  sales_orders: 'selling',
  clients: 'selling',
  purchase_invoices: 'buying',
  purchase_orders: 'buying',
  suppliers: 'buying',
  inventory_items: 'stock',
  stock_entries: 'stock',
  payment_entries: 'accounting',
  journal_entries: 'accounting'
};

export const CustomReportsSection: React.FC<CustomReportsSectionProps> = ({
  location,
  titleAr = 'التقارير المخصصة',
  titleEn = 'Custom Reports (Build)'
}) => {
  const { customReports, isModuleEnabledForCompany, language } = useErp();
  const isAr = language === 'ar';

  const matching = useMemo(
    () =>
      customReports.filter(
        r =>
          r.isActive &&
          r.locations.includes(location) &&
          isModuleEnabledForCompany(REPORT_SOURCE_TO_MODULE[r.source] || 'accounting')
      ),
    [customReports, location, isModuleEnabledForCompany]
  );

  if (matching.length === 0) return null;

  return (
    <section className="space-y-4 pt-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
          {isAr ? titleAr : titleEn}
        </h3>
        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {matching.length} {isAr ? 'تقرير مخصص' : 'custom reports'}
        </span>
      </div>
      <div className="space-y-4">
        {matching.map(rep => (
          <SingleCustomReportCard key={rep.id} report={rep} />
        ))}
      </div>
    </section>
  );
};
