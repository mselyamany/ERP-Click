import React, { useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { Printer } from 'lucide-react';
import {
  ReportDateRangeFilter,
  isDateInRange,
  formatReportPeriodLabel
} from '../../components/Common/ReportDateRangeFilter';
import { CustomReportsSection } from '../../components/Common/CustomReportsSection';

export const SellingReportsTab: React.FC = () => {
  const { invoices, clients, settings, formatCurrency, language } = useErp();
  const isAr = language === 'ar';
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const hasDateFilter = Boolean(dateFrom || dateTo);
  const periodLabel = formatReportPeriodLabel(dateFrom, dateTo, isAr);

  const periodDocs = invoices.filter(i => isDateInRange(i.issueDate, dateFrom, dateTo));
  const validInvoices = periodDocs.filter(i => i.type === 'invoice');
  const salesOrders = periodDocs.filter(i => i.type === 'sales_order');
  const quotes = periodDocs.filter(i => i.type === 'quote');

  const totalBilled = validInvoices.reduce((s, i) => s + i.grandTotal, 0);
  const totalCollected = validInvoices.reduce((s, i) => s + i.amountPaid, 0);
  const totalOutstanding = Math.max(0, totalBilled - totalCollected);
  const totalVat = validInvoices.reduce((s, i) => s + (i.totalTax || 0), 0);
  const collectionRate = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;

  // Invoice status breakdown
  const statusSummary = [
    {
      key: 'paid',
      label: isAr ? 'مسددة بالكامل' : 'Paid in Full',
      items: validInvoices.filter(i => !i.isReturn && i.grandTotal >= 0 && (i.status === 'paid' || i.amountPaid >= i.grandTotal)),
      color: 'text-emerald-600 dark:text-emerald-400'
    },
    {
      key: 'partial',
      label: isAr ? 'مسددة جزئياً' : 'Partially Paid',
      items: validInvoices.filter(i => !i.isReturn && i.status === 'partial'),
      color: 'text-amber-600 dark:text-amber-400'
    },
    {
      key: 'pending',
      label: isAr ? 'مؤكدة وبانتظار التحصيل' : 'Confirmed / Pending',
      items: validInvoices.filter(i => !i.isReturn && (i.status === 'submitted' || i.status === 'sent' || i.status === 'draft')),
      color: 'text-indigo-600 dark:text-indigo-400'
    },
    {
      key: 'overdue',
      label: isAr ? 'متأخرة السداد' : 'Overdue',
      items: validInvoices.filter(i => !i.isReturn && i.status === 'overdue'),
      color: 'text-rose-600 dark:text-rose-400'
    },
    {
      key: 'return',
      label: isAr ? 'مرتجعات المبيعات (إشعار دائن)' : 'Sales Returns (Credit Notes)',
      items: validInvoices.filter(i => Boolean(i.isReturn) || i.grandTotal < 0),
      color: 'text-rose-700 dark:text-rose-300'
    }
  ];

  // Top clients (from filtered invoices when date filter is active)
  const topClients = hasDateFilter
    ? Object.values(
        validInvoices.reduce<
          Record<string, { id: string; name: string; companyName?: string; totalBilled: number; totalPaid: number; balanceDue: number }>
        >((acc, inv) => {
          const key = inv.clientId || inv.clientName;
          const matched = clients.find(c => c.id === inv.clientId);
          if (!acc[key]) {
            acc[key] = {
              id: key,
              name: matched ? matched.name || matched.companyName || inv.clientName : inv.clientName,
              companyName: matched?.companyName,
              totalBilled: 0,
              totalPaid: 0,
              balanceDue: 0
            };
          }
          acc[key].totalBilled += inv.grandTotal;
          acc[key].totalPaid += inv.amountPaid;
          return acc;
        }, {})
      )
        .map(c => ({ ...c, balanceDue: Math.max(0, c.totalBilled - c.totalPaid) }))
        .sort((a, b) => b.totalBilled - a.totalBilled)
    : [...clients].sort((a, b) => b.totalBilled - a.totalBilled);

  // Top sold items aggregated from invoices
  const itemSalesMap: Record<string, { name: string; qty: number; revenue: number }> = {};
  validInvoices.forEach(inv => {
    inv.items.forEach(line => {
      const key = line.productId || line.description;
      if (!itemSalesMap[key]) {
        itemSalesMap[key] = { name: line.description, qty: 0, revenue: 0 };
      }
      itemSalesMap[key].qty += line.quantity;
      itemSalesMap[key].revenue += line.total;
    });
  });
  const topSoldItems = Object.values(itemSalesMap).sort((a, b) => b.revenue - a.revenue).slice(0, 8);

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl no-print">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {isAr ? 'تقارير أداء المبيعات والتحصيل' : 'Sales & Collections Reports'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'تحليل الفواتير، معدلات التحصيل، أرصدة العملاء والأصناف الأكثر مبيعاً' : 'Revenue breakdown, collection ratios, top clients, and best-selling items'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ReportDateRangeFilter
            dateFrom={dateFrom}
            dateTo={dateTo}
            onChangeFrom={setDateFrom}
            onChangeTo={setDateTo}
            onReset={() => {
              setDateFrom('');
              setDateTo('');
            }}
          />
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 py-1.5 px-3.5 rounded-lg text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isAr ? 'طباعة التقرير' : 'Print Report'}</span>
          </button>
        </div>
      </div>

      <div id="printable-report" className="space-y-5">
        {/* Report Header & Totals */}
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-5">
          <div className="flex justify-between items-start pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 block">
                {isAr ? 'تقرير ملخص المبيعات' : 'Sales Summary Report'}
              </span>
              <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                {isAr ? settings.name : settings.nameEn}
              </h3>
              <p className="text-xs text-slate-500">
                {isAr
                  ? `${validInvoices.length} فاتورة مبيعات · ${salesOrders.length} طلب مبيعات · ${quotes.length} عرض سعر`
                  : `${validInvoices.length} sales invoices · ${salesOrders.length} sales orders · ${quotes.length} quotations`}{' '}
                · {periodLabel}
              </p>
            </div>
            <div className="text-end font-mono text-xs text-slate-500">
              <div>{new Date().toISOString().split('T')[0]}</div>
              <div className="mt-1 font-semibold text-slate-800 dark:text-slate-200">{settings.currency}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'إجمالي المبيعات المعتمدة' : 'Total Billed'}</span>
              <span className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1 block">
                {formatCurrency(totalBilled)}
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'إجمالي التحصيل النقدي' : 'Collected'}</span>
              <span className="text-base font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1 block">
                {formatCurrency(totalCollected)} ({collectionRate}%)
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'ذمم العملاء المتبقية' : 'Receivables Due'}</span>
              <span className="text-base font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-1 block">
                {formatCurrency(totalOutstanding)}
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'ضريبة مبيعات الفواتير' : 'Sales VAT'}</span>
              <span className="text-base font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400 mt-1 block">
                {formatCurrency(totalVat)}
              </span>
            </div>
          </div>

          {/* Status Breakdown */}
          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-3">
              {isAr ? 'توزيع الفواتير حسب حالة التحصيل' : 'Invoices by Payment Status'}
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                    <th className="py-2 px-3 text-center font-semibold">{isAr ? 'العدد' : 'Count'}</th>
                    <th className="py-2 px-3 text-end font-semibold">{isAr ? 'إجمالي القيمة' : 'Total Value'}</th>
                    <th className="py-2 px-3 text-end font-semibold">{isAr ? 'المبلغ المتبقي' : 'Remaining Due'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {statusSummary.map(row => {
                    const rowTotal = row.items.reduce((s, i) => s + i.grandTotal, 0);
                    const rowDue =
                      row.key === 'return'
                        ? row.items.reduce((s, i) => s + (i.grandTotal - i.amountPaid), 0)
                        : row.items.reduce((s, i) => s + Math.max(0, i.grandTotal - i.amountPaid), 0);
                    return (
                      <tr key={row.key}>
                        <td className={`py-2.5 px-3 font-semibold ${row.color}`}>{row.label}</td>
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums">{row.items.length}</td>
                        <td className="py-2.5 px-3 text-end font-mono tabular-nums text-slate-900 dark:text-white">
                          {formatCurrency(rowTotal)}
                        </td>
                        <td className="py-2.5 px-3 text-end font-mono tabular-nums text-slate-600 dark:text-slate-400">
                          {formatCurrency(rowDue)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Two Columns: Client Balances & Top Selling Items */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
              {isAr ? 'تقرير أرصدة ومبيعات العملاء' : 'Client Revenue & Balance Report'}
            </h4>
            {topClients.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">{isAr ? 'لا توجد بيانات عملاء' : 'No client data'}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-2 px-2 text-start font-semibold">{isAr ? 'العميل' : 'Client'}</th>
                      <th className="py-2 px-2 text-end font-semibold">{isAr ? 'المبيعات' : 'Billed'}</th>
                      <th className="py-2 px-2 text-end font-semibold">{isAr ? 'المحصل' : 'Paid'}</th>
                      <th className="py-2 px-2 text-end font-semibold">{isAr ? 'المتبقي' : 'Due'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {topClients.map(c => (
                      <tr key={c.id}>
                        <td className="py-2 px-2 font-medium text-slate-900 dark:text-white">{c.name || c.companyName}</td>
                        <td className="py-2 px-2 text-end font-mono tabular-nums">{formatCurrency(c.totalBilled)}</td>
                        <td className="py-2 px-2 text-end font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(c.totalPaid)}
                        </td>
                        <td className="py-2 px-2 text-end font-mono tabular-nums text-rose-600 dark:text-rose-400 font-semibold">
                          {formatCurrency(c.balanceDue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
              {isAr ? 'الأصناف والخدمات الأكثر مبيعاً' : 'Top Selling Products & Services'}
            </h4>
            {topSoldItems.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">{isAr ? 'لا توجد بنود فواتير مسجلة' : 'No invoiced items yet'}</p>
            ) : (
              <div className="space-y-3">
                {topSoldItems.map((item, idx) => {
                  const share = totalBilled > 0 ? Math.min(100, Math.round((item.revenue / totalBilled) * 100)) : 0;
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[60%]">
                          {item.name} <span className="text-slate-400 font-mono">({item.qty})</span>
                        </span>
                        <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                          {formatCurrency(item.revenue)}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${share}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
      <CustomReportsSection location="selling" />
    </div>
  );
};
