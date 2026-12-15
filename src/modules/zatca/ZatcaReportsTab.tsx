import React, { useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { exportToExcel } from '../../utils/exportUtils';
import { Download } from 'lucide-react';

interface ZatcaReportsTabProps {
  companyFilterId?: string;
  onOpenInvoiceKey: (key: string) => void;
}

export const ZatcaReportsTab: React.FC<ZatcaReportsTabProps> = ({
  companyFilterId = 'all',
  onOpenInvoiceKey
}) => {
  const { language, allowedCompanies, allInvoices, allPosInvoices, allZatcaInvoices, formatCurrency } = useErp();
  const isAr = language === 'ar';

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const allowedCompanyIds = useMemo(
    () => new Set(allowedCompanies.map(c => c.id)),
    [allowedCompanies]
  );

  const companyNameMap = useMemo(() => {
    const map = new Map<string, string>();
    allowedCompanies.forEach(c => {
      map.set(c.id, isAr ? c.settings.name : c.settings.nameEn || c.settings.name);
    });
    return map;
  }, [allowedCompanies, isAr]);

  const rows = useMemo(() => {
    const matchesScope = (cid?: string) => {
      const id = cid || 'comp-1';
      if (companyFilterId === 'all') return allowedCompanyIds.has(id);
      return id === companyFilterId;
    };

    const recMap = new Map(
      allZatcaInvoices
        .filter(r => matchesScope(r.companyId))
        .map(r => [`${r.sourceType}:${r.sourceId}`, r])
    );

    const combined = [
      ...allInvoices
        .filter(
          i =>
            matchesScope(i.companyId) &&
            i.type === 'invoice' &&
            i.status !== 'draft' &&
            i.status !== 'cancelled'
        )
        .map(inv => {
          const cid = inv.companyId || 'comp-1';
          const rec = recMap.get(`sales_invoice:${inv.id}`);
          const erpTotal = Math.abs(inv.grandTotal);
          const erpVat = Math.abs(inv.totalTax);
          const isApproved =
            rec && (rec.status === 'CLEARED' || rec.status === 'REPORTED' || rec.status === 'SIMULATED');
          const zatcaTotal = isApproved ? Math.abs(rec.grandTotal) : 0;
          const zatcaVat = isApproved ? Math.abs(rec.vatAmount) : 0;
          return {
            key: `sales_invoice:${inv.id}`,
            companyName: companyNameMap.get(cid) || cid,
            invoiceNumber: inv.number,
            date: inv.issueDate,
            sourceLabel: isAr ? 'فاتورة مبيعات' : 'Sales Invoice',
            partyName: inv.clientName,
            erpTotal,
            erpVat,
            zatcaStatus: rec?.status || inv.zatcaStatus || 'NOT_SENT',
            zatcaTotal,
            zatcaVat,
            variance: Math.round((erpTotal - zatcaTotal) * 100) / 100
          };
        }),
      ...allPosInvoices
        .filter(p => matchesScope(p.companyId) && p.status !== 'held' && p.status !== 'voided')
        .map(pos => {
          const cid = pos.companyId || 'comp-1';
          const rec = recMap.get(`pos_invoice:${pos.id}`);
          const erpTotal = Math.abs(pos.grandTotal);
          const erpVat = Math.abs(pos.totalTax);
          const isApproved =
            rec && (rec.status === 'CLEARED' || rec.status === 'REPORTED' || rec.status === 'SIMULATED');
          const zatcaTotal = isApproved ? Math.abs(rec.grandTotal) : 0;
          const zatcaVat = isApproved ? Math.abs(rec.vatAmount) : 0;
          return {
            key: `pos_invoice:${pos.id}`,
            companyName: companyNameMap.get(cid) || cid,
            invoiceNumber: pos.posInvoiceNo,
            date: pos.postingDate,
            sourceLabel: isAr ? 'نقطة بيع POS' : 'POS Receipt',
            partyName: pos.clientName,
            erpTotal,
            erpVat,
            zatcaStatus: rec?.status || pos.zatcaStatus || 'NOT_SENT',
            zatcaTotal,
            zatcaVat,
            variance: Math.round((erpTotal - zatcaTotal) * 100) / 100
          };
        })
    ];

    return combined
      .filter(r => {
        if (fromDate && r.date < fromDate) return false;
        if (toDate && r.date > toDate) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [
    allInvoices,
    allPosInvoices,
    allZatcaInvoices,
    companyFilterId,
    allowedCompanyIds,
    companyNameMap,
    fromDate,
    toDate,
    isAr
  ]);

  const summary = useMemo(() => {
    return rows.reduce(
      (acc, r) => {
        acc.erpTotal += r.erpTotal;
        acc.erpVat += r.erpVat;
        acc.zatcaTotal += r.zatcaTotal;
        acc.zatcaVat += r.zatcaVat;
        acc.variance += r.variance;
        return acc;
      },
      { erpTotal: 0, erpVat: 0, zatcaTotal: 0, zatcaVat: 0, variance: 0 }
    );
  }, [rows]);

  const handleExport = () => {
    exportToExcel({
      fileName: `zatca_erp_reconciliation_${new Date().toISOString().slice(0, 10)}`,
      sheetName: 'ZATCA vs ERP',
      isAr,
      columns: [
        { header: isAr ? 'الشركة' : 'Company', key: 'companyName' },
        { header: isAr ? 'رقم الفاتورة' : 'Invoice #', key: 'invoiceNumber' },
        { header: isAr ? 'التاريخ' : 'Date', key: 'date' },
        { header: isAr ? 'المصدر' : 'Source', key: 'sourceLabel' },
        { header: isAr ? 'العميل' : 'Customer', key: 'partyName' },
        { header: isAr ? 'إجمالي ERP' : 'ERP Total', key: 'erpTotal' },
        { header: isAr ? 'ضريبة ERP' : 'ERP VAT', key: 'erpVat' },
        { header: isAr ? 'حالة ZATCA' : 'ZATCA Status', key: 'zatcaStatus' },
        { header: isAr ? 'إجمالي ZATCA' : 'ZATCA Total', key: 'zatcaTotal' },
        { header: isAr ? 'ضريبة ZATCA' : 'ZATCA VAT', key: 'zatcaVat' },
        { header: isAr ? 'الفرق' : 'Variance', key: 'variance' }
      ],
      rows
    });
  };

  return (
    <div className="space-y-5">
      {/* KPI Totals */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <span className="text-xs text-slate-500 block">{isAr ? 'إجمالي المبيعات في ERP' : 'Total ERP Invoiced'}</span>
          <span className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1 block">
            {formatCurrency(summary.erpTotal)}
          </span>
          <span className="text-[11px] font-mono text-slate-500">
            VAT: {formatCurrency(summary.erpVat)}
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <span className="text-xs text-slate-500 block">{isAr ? 'المعتمد في هيئة الزكاة' : 'ZATCA Reported Total'}</span>
          <span className="text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1 block">
            {formatCurrency(summary.zatcaTotal)}
          </span>
          <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
            VAT: {formatCurrency(summary.zatcaVat)}
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <span className="text-xs text-slate-500 block">{isAr ? 'فروقات غير مرسلة (Variance)' : 'Unreported Variance'}</span>
          <span
            className={`text-lg font-bold font-mono tabular-nums mt-1 block ${
              Math.abs(summary.variance) > 0.01 ? 'text-amber-600' : 'text-emerald-600'
            }`}
          >
            {formatCurrency(summary.variance)}
          </span>
          <span className="text-[11px] font-mono text-slate-500">
            VAT Diff: {formatCurrency(summary.erpVat - summary.zatcaVat)}
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <span className="text-xs text-slate-500 block">{isAr ? 'نسبة المطابقة' : 'Compliance Rate'}</span>
          <span className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1 block">
            {summary.erpTotal > 0 ? `${Math.round((summary.zatcaTotal / summary.erpTotal) * 100)}%` : '100%'}
          </span>
          <span className="text-[11px] text-slate-500">
            {rows.filter(r => r.variance <= 0.01).length} / {rows.length} {isAr ? 'مستند' : 'docs'}
          </span>
        </div>
      </div>

      {/* Filter & Export */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">{isAr ? 'من:' : 'From:'}</span>
            <input
              type="date"
              value={fromDate}
              onChange={e => setFromDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
            />
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">{isAr ? 'إلى:' : 'To:'}</span>
            <input
              type="date"
              value={toDate}
              onChange={e => setToDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{isAr ? 'تصدير إكسيل (ZATCA vs ERP)' : 'Export Excel'}</span>
        </button>
      </div>

      {/* Comparison Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 text-[11px] font-bold text-slate-500 uppercase">
                <th className="py-3 px-4 text-start">{isAr ? 'الفاتورة' : 'Invoice #'}</th>
                {companyFilterId === 'all' && (
                  <th className="py-3 px-4 text-start">{isAr ? 'الشركة' : 'Company'}</th>
                )}
                <th className="py-3 px-4 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                <th className="py-3 px-4 text-start">{isAr ? 'المصدر' : 'Source'}</th>
                <th className="py-3 px-4 text-end">{isAr ? 'إجمالي ERP' : 'ERP Total'}</th>
                <th className="py-3 px-4 text-end">{isAr ? 'ضريبة ERP' : 'ERP VAT'}</th>
                <th className="py-3 px-4 text-start">{isAr ? 'حالة ZATCA' : 'ZATCA Status'}</th>
                <th className="py-3 px-4 text-end">{isAr ? 'المبلغ المعتمد' : 'ZATCA Total'}</th>
                <th className="py-3 px-4 text-end">{isAr ? 'الفرق' : 'Variance'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
              {rows.map(r => (
                <tr
                  key={r.key}
                  onClick={() => onOpenInvoiceKey(r.key)}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                >
                  <td className="py-3 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                    {r.invoiceNumber}
                  </td>
                  {companyFilterId === 'all' && (
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{r.companyName}</td>
                  )}
                  <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300">{r.date}</td>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{r.sourceLabel}</td>
                  <td className="py-3 px-4 text-end font-mono tabular-nums">{formatCurrency(r.erpTotal)}</td>
                  <td className="py-3 px-4 text-end font-mono tabular-nums">{formatCurrency(r.erpVat)}</td>
                  <td className="py-3 px-4 font-mono text-[11px]">{r.zatcaStatus}</td>
                  <td className="py-3 px-4 text-end font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatCurrency(r.zatcaTotal)}
                  </td>
                  <td
                    className={`py-3 px-4 text-end font-mono tabular-nums font-bold ${
                      Math.abs(r.variance) > 0.01 ? 'text-amber-600' : 'text-emerald-600'
                    }`}
                  >
                    {formatCurrency(r.variance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
