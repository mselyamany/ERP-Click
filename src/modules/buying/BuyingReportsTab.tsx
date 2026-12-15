import React, { useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { Printer } from 'lucide-react';
import {
  ReportDateRangeFilter,
  isDateInRange,
  formatReportPeriodLabel
} from '../../components/Common/ReportDateRangeFilter';
import { CustomReportsSection } from '../../components/Common/CustomReportsSection';

export const BuyingReportsTab: React.FC = () => {
  const { purchaseInvoices, suppliers, warehouses, settings, formatCurrency, language } = useErp();
  const isAr = language === 'ar';
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const hasDateFilter = Boolean(dateFrom || dateTo);
  const periodLabel = formatReportPeriodLabel(dateFrom, dateTo, isAr);

  const periodDocs = purchaseInvoices.filter(b => isDateInRange(b.billDate, dateFrom, dateTo));
  const validBills = periodDocs.filter(b => (b.docType || 'purchase_invoice') === 'purchase_invoice');
  const purchaseOrders = periodDocs.filter(b => b.docType === 'purchase_order');

  const totalPurchases = validBills.reduce((s, b) => s + b.grandTotal, 0);
  const totalPaid = validBills.reduce((s, b) => s + b.amountPaid, 0);
  const totalDue = Math.max(0, totalPurchases - totalPaid);
  const totalVat = validBills.reduce((s, b) => s + (b.totalTax || 0), 0);
  const settlementRate = totalPurchases > 0 ? Math.round((totalPaid / totalPurchases) * 100) : 0;

  const sortedSuppliers = hasDateFilter
    ? Object.values(
        validBills.reduce<
          Record<
            string,
            { id: string; name: string; companyName?: string; groupName?: string; category: string; totalPurchased: number; totalPaid: number; balanceDue: number }
          >
        >((acc, bill) => {
          const key = bill.supplierId || bill.supplierName;
          const matched = suppliers.find(s => s.id === bill.supplierId);
          if (!acc[key]) {
            acc[key] = {
              id: key,
              name: matched ? matched.name || matched.companyName || bill.supplierName : bill.supplierName,
              companyName: matched?.companyName,
              groupName: matched?.groupName,
              category: matched?.groupName || matched?.category || (isAr ? 'مورد' : 'Supplier'),
              totalPurchased: 0,
              totalPaid: 0,
              balanceDue: 0
            };
          }
          acc[key].totalPurchased += bill.grandTotal;
          acc[key].totalPaid += bill.amountPaid;
          return acc;
        }, {})
      )
        .map(s => ({ ...s, balanceDue: Math.max(0, s.totalPurchased - s.totalPaid) }))
        .sort((a, b) => b.totalPurchased - a.totalPurchased)
    : [...suppliers].sort((a, b) => b.totalPurchased - a.totalPurchased);

  // Breakdown by warehouse
  const warehouseStats = warehouses.map(wh => {
    const bills = validBills.filter(b => b.warehouseId === wh.id);
    const amount = bills.reduce((s, b) => s + b.grandTotal, 0);
    return {
      id: wh.id,
      name: wh.name,
      count: bills.length,
      amount
    };
  });

  // Top purchased items
  const itemBuyMap: Record<string, { name: string; qty: number; cost: number }> = {};
  validBills.forEach(bill => {
    bill.items.forEach(line => {
      const key = line.productId || line.description;
      if (!itemBuyMap[key]) {
        itemBuyMap[key] = { name: line.description, qty: 0, cost: 0 };
      }
      itemBuyMap[key].qty += line.quantity;
      itemBuyMap[key].cost += line.total;
    });
  });
  const topPurchasedItems = Object.values(itemBuyMap).sort((a, b) => b.cost - a.cost).slice(0, 8);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl no-print">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {isAr ? 'تقارير المشتريات ومستحقات الموردين' : 'Purchases & Vendor Reports'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'تحليل فواتير المشتريات، كشف أرصدة الموردين، وتوزيع التوريدات على المستودعات' : 'Purchase bills analysis, supplier balances, and inbound warehouse breakdown'}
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
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-5">
          <div className="flex justify-between items-start pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 block">
                {isAr ? 'تقرير ملخص المشتريات والموردين' : 'Purchases Summary Report'}
              </span>
              <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                {isAr ? settings.name : settings.nameEn}
              </h3>
              <p className="text-xs text-slate-500">
                {isAr
                  ? `${validBills.length} فاتورة شراء · ${purchaseOrders.length} طلب شراء · ${suppliers.length} مورد مسجل`
                  : `${validBills.length} bills · ${purchaseOrders.length} purchase orders · ${suppliers.length} suppliers`}{' '}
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
              <span className="text-slate-500 block">{isAr ? 'إجمالي المشتريات' : 'Total Purchased'}</span>
              <span className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1 block">
                {formatCurrency(totalPurchases)}
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'المسدد للموردين' : 'Paid to Suppliers'}</span>
              <span className="text-base font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1 block">
                {formatCurrency(totalPaid)} ({settlementRate}%)
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'رصيد الموردين الدائن' : 'Payables Due'}</span>
              <span className="text-base font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-1 block">
                {formatCurrency(totalDue)}
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'ضريبة المدخلات' : 'Input VAT'}</span>
              <span className="text-base font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400 mt-1 block">
                {formatCurrency(totalVat)}
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-3">
              {isAr ? 'كشف أرصدة ومشتريات الموردين' : 'Supplier Balances Breakdown'}
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'المورد / الشركة' : 'Supplier'}</th>
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'التصنيف' : 'Category'}</th>
                    <th className="py-2 px-3 text-end font-semibold">{isAr ? 'إجمالي التوريدات' : 'Total Purchased'}</th>
                    <th className="py-2 px-3 text-end font-semibold">{isAr ? 'المسدد' : 'Paid'}</th>
                    <th className="py-2 px-3 text-end font-semibold">{isAr ? 'المتبقي له' : 'Balance Due'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {sortedSuppliers.map(s => (
                    <tr key={s.id}>
                      <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white">{s.name || s.companyName}</td>
                      <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400">{s.groupName || s.category}</td>
                      <td className="py-2.5 px-3 text-end font-mono tabular-nums">{formatCurrency(s.totalPurchased)}</td>
                      <td className="py-2.5 px-3 text-end font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(s.totalPaid)}
                      </td>
                      <td className="py-2.5 px-3 text-end font-mono tabular-nums text-rose-600 dark:text-rose-400 font-semibold">
                        {formatCurrency(s.balanceDue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
              {isAr ? 'توزيع المشتريات حسب المستودع' : 'Purchases by Warehouse'}
            </h4>
            <div className="space-y-2.5 text-xs">
              {warehouseStats.map(w => (
                <div key={w.id} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">{w.name}</div>
                    <div className="text-[11px] text-slate-400">{w.count} {isAr ? 'فاتورة توريد' : 'bills'}</div>
                  </div>
                  <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                    {formatCurrency(w.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
              {isAr ? 'الأصناف الأكثر شراءً وتكلفة' : 'Top Purchased Items'}
            </h4>
            {topPurchasedItems.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">{isAr ? 'لا توجد بنود مشتريات مسجلة' : 'No purchased items yet'}</p>
            ) : (
              <div className="space-y-3">
                {topPurchasedItems.map((item, idx) => {
                  const share = totalPurchases > 0 ? Math.min(100, Math.round((item.cost / totalPurchases) * 100)) : 0;
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[60%]">
                          {item.name} <span className="text-slate-400 font-mono">({item.qty})</span>
                        </span>
                        <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                          {formatCurrency(item.cost)}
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
      <CustomReportsSection location="buying" />
    </div>
  );
};
