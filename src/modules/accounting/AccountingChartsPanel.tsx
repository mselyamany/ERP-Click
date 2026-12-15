import React, { useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { isDateInRange } from '../../components/Common/ReportDateRangeFilter';
import {
  BarChart3,
  PieChart,
  Landmark,
  Target,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface AccountingChartsPanelProps {
  dateFrom?: string;
  dateTo?: string;
}

export const AccountingChartsPanel: React.FC<AccountingChartsPanelProps> = ({
  dateFrom = '',
  dateTo = ''
}) => {
  const {
    chartOfAccounts,
    paymentEntries,
    fixedAssets,
    formatCurrency,
    getExpenseCategoryLabel,
    language
  } = useErp();

  const isAr = language === 'ar';
  const [expanded, setExpanded] = useState(false);

  const metrics = useMemo(() => {
    const leafAccounts = chartOfAccounts.filter(a => !a.isGroup);

    const sumByRoot = (rootType: 'Asset' | 'Liability' | 'Equity' | 'Income' | 'Expense') =>
      leafAccounts.filter(a => a.rootType === rootType).reduce((sum, a) => sum + (a.balance || 0), 0);

    const countByRoot = (rootType: 'Asset' | 'Liability' | 'Equity' | 'Income' | 'Expense') =>
      leafAccounts.filter(a => a.rootType === rootType).length;

    const totalAssets = sumByRoot('Asset');
    const totalLiabilities = sumByRoot('Liability');
    const totalEquity = sumByRoot('Equity');
    const totalIncome = sumByRoot('Income');
    const totalExpensesAcc = sumByRoot('Expense');

    const periodPayments = paymentEntries.filter(p => isDateInRange(p.date, dateFrom, dateTo));
    const periodAssets = fixedAssets.filter(a => isDateInRange(a.purchaseDate, dateFrom, dateTo));

    const confirmedReceipts = periodPayments.filter(
      p => p.type === 'receive' && p.status !== 'draft' && p.status !== 'cancelled'
    );
    const confirmedPayments = periodPayments.filter(
      p => p.type === 'pay' && p.status !== 'draft' && p.status !== 'cancelled'
    );

    const totalReceiptsAmount = confirmedReceipts.reduce((s, p) => s + (p.amount || 0), 0);
    const totalPaymentsAmount = confirmedPayments.reduce((s, p) => s + (p.amount || 0), 0);
    const netCashFlow = totalReceiptsAmount - totalPaymentsAmount;
    const totalVoucherFlow = totalReceiptsAmount + totalPaymentsAmount;
    const receiptSharePct =
      totalVoucherFlow > 0 ? Math.round((totalReceiptsAmount / totalVoucherFlow) * 100) : 50;

    const activeAssetsCost = periodAssets
      .filter(a => a.status !== 'disposed')
      .reduce((s, a) => s + (a.purchaseCost || 0), 0);
    const activeAssetsNetBook = periodAssets
      .filter(a => a.status !== 'disposed')
      .reduce((s, a) => s + Math.max(0, (a.purchaseCost || 0) - (a.accumulatedDepreciation || 0)), 0);

    const monthBuckets: Record<string, { month: string; receipts: number; payments: number }> = {};
    periodPayments
      .filter(p => p.status !== 'cancelled')
      .forEach(p => {
        const key = (p.date || '').slice(0, 7);
        if (!key) return;
        if (!monthBuckets[key]) {
          monthBuckets[key] = { month: key, receipts: 0, payments: 0 };
        }
        if (p.type === 'receive') monthBuckets[key].receipts += p.amount || 0;
        if (p.type === 'pay') monthBuckets[key].payments += p.amount || 0;
      });

    const monthlyCashFlow = Object.values(monthBuckets)
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6);
    const maxMonthlyVal = Math.max(
      1,
      ...monthlyCashFlow.map(m => Math.max(m.receipts, m.payments))
    );

    const expenseByCatMap: Record<string, number> = {};
    confirmedPayments.forEach(p => {
      const catKey = p.category || 'other';
      expenseByCatMap[catKey] = (expenseByCatMap[catKey] || 0) + (p.amount || 0);
    });
    const topExpenseCategories = Object.entries(expenseByCatMap)
      .map(([key, amount]) => ({
        key,
        label: getExpenseCategoryLabel(key),
        amount
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
    const maxCategoryExpense = Math.max(1, ...topExpenseCategories.map(c => c.amount));

    const rootBars = [
      {
        key: 'Asset',
        labelAr: 'الأصول',
        labelEn: 'Assets',
        amount: Math.abs(totalAssets),
        rawAmount: totalAssets,
        count: countByRoot('Asset'),
        barColor: 'bg-indigo-600 dark:bg-indigo-500',
        textColor: 'text-indigo-600 dark:text-indigo-400'
      },
      {
        key: 'Liability',
        labelAr: 'الالتزامات',
        labelEn: 'Liabilities',
        amount: Math.abs(totalLiabilities),
        rawAmount: totalLiabilities,
        count: countByRoot('Liability'),
        barColor: 'bg-amber-500 dark:bg-amber-400',
        textColor: 'text-amber-600 dark:text-amber-400'
      },
      {
        key: 'Equity',
        labelAr: 'حقوق الملكية',
        labelEn: 'Equity',
        amount: Math.abs(totalEquity),
        rawAmount: totalEquity,
        count: countByRoot('Equity'),
        barColor: 'bg-sky-500 dark:bg-sky-400',
        textColor: 'text-sky-600 dark:text-sky-400'
      },
      {
        key: 'Income',
        labelAr: 'الإيرادات',
        labelEn: 'Income',
        amount: Math.abs(totalIncome),
        rawAmount: totalIncome,
        count: countByRoot('Income'),
        barColor: 'bg-emerald-500 dark:bg-emerald-400',
        textColor: 'text-emerald-600 dark:text-emerald-400'
      },
      {
        key: 'Expense',
        labelAr: 'المصروفات',
        labelEn: 'Expenses',
        amount: Math.abs(totalExpensesAcc),
        rawAmount: totalExpensesAcc,
        count: countByRoot('Expense'),
        barColor: 'bg-rose-500 dark:bg-rose-400',
        textColor: 'text-rose-600 dark:text-rose-400'
      }
    ];
    const maxRootAmount = Math.max(1, ...rootBars.map(r => r.amount));

    return {
      totalReceiptsAmount,
      totalPaymentsAmount,
      netCashFlow,
      totalVoucherFlow,
      receiptSharePct,
      activeAssetsCost,
      activeAssetsNetBook,
      monthlyCashFlow,
      maxMonthlyVal,
      topExpenseCategories,
      maxCategoryExpense,
      rootBars,
      maxRootAmount
    };
  }, [chartOfAccounts, paymentEntries, fixedAssets, dateFrom, dateTo, getExpenseCategoryLabel]);

  const donutRadius = 42;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const receiptArc =
    metrics.totalVoucherFlow > 0
      ? (metrics.totalReceiptsAmount / metrics.totalVoucherFlow) * donutCircumference
      : donutCircumference / 2;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      <div className={`flex items-center justify-between px-4 py-3 ${expanded ? 'border-b border-slate-100 dark:border-slate-800' : ''}`}>
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
            {isAr ? 'الرسوم البيانية والمؤشرات المالية' : 'Accounting Charts & Visual Analytics'}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setExpanded(prev => !prev)}
          className="no-print flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
        >
          <span>{expanded ? (isAr ? 'إخفاء الرسوم' : 'Hide Charts') : isAr ? 'عرض الرسوم' : 'Show Charts'}</span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {expanded && (
        <div className="p-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* CHART 1: COA Balances by Root Classification */}
          <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {isAr ? 'توزيع أرصدة دليل الحسابات' : 'Account Balances by Root Type'}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isAr ? 'مقارنة المجموعات المحاسبية الخمس' : 'Comparison across 5 ledger roots'}
                </p>
              </div>
              <Landmark className="w-4 h-4 text-slate-400" />
            </div>

            <div className="space-y-2.5 pt-1">
              {metrics.rootBars.map(bar => {
                const widthPct = bar.amount > 0 ? Math.max(4, Math.round((bar.amount / metrics.maxRootAmount) * 100)) : 0;
                return (
                  <div key={bar.key} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {isAr ? bar.labelAr : bar.labelEn}{' '}
                        <span className="text-slate-400 font-normal">({bar.count})</span>
                      </span>
                      <span className={`font-mono font-semibold tabular-nums ${bar.textColor}`}>
                        {formatCurrency(bar.rawAmount)}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-200/80 dark:bg-slate-700/60 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${bar.barColor}`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* CHART 2: Cash Flow Donut + Monthly Receipts vs Payments */}
          <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {isAr ? 'تدفق السندات (القبض مقابل الصرف)' : 'Voucher Cash Flow (In vs Out)'}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isAr ? 'صافي التدفق النقدي والحركة الشهرية' : 'Net voucher balance & monthly trend'}
                </p>
              </div>
              <PieChart className="w-4 h-4 text-slate-400" />
            </div>

            <div className="flex items-center gap-4">
              <div className="relative w-24 h-24 shrink-0">
                <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
                  <circle
                    cx="55"
                    cy="55"
                    r={donutRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="12"
                    className="text-rose-400/80 dark:text-rose-500/70"
                  />
                  <circle
                    cx="55"
                    cy="55"
                    r={donutRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="12"
                    strokeDasharray={`${receiptArc} ${donutCircumference}`}
                    strokeLinecap="round"
                    className="text-emerald-500 dark:text-emerald-400 transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {isAr ? 'القبض' : 'Inflow'}
                  </span>
                  <span className="text-xs font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                    {metrics.totalVoucherFlow > 0 ? `${metrics.receiptSharePct}%` : '—'}
                  </span>
                </div>
              </div>

              <div className="flex-1 min-w-0 space-y-2 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 shrink-0" />
                    <span className="text-slate-600 dark:text-slate-300 truncate">
                      {isAr ? 'المقبوضات' : 'Receipts'}
                    </span>
                  </div>
                  <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {formatCurrency(metrics.totalReceiptsAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-xs bg-rose-400 shrink-0" />
                    <span className="text-slate-600 dark:text-slate-300 truncate">
                      {isAr ? 'المدفوعات' : 'Payments'}
                    </span>
                  </div>
                  <span className="font-mono font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    {formatCurrency(metrics.totalPaymentsAmount)}
                  </span>
                </div>
                <div className="pt-1.5 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {isAr ? 'صافي التدفق' : 'Net Flow'}
                  </span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      metrics.netCashFlow >= 0
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatCurrency(metrics.netCashFlow)}
                  </span>
                </div>
              </div>
            </div>

            {metrics.monthlyCashFlow.length > 0 && (
              <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/60 space-y-1.5">
                {metrics.monthlyCashFlow.map(m => (
                  <div key={m.month} className="flex items-center gap-2 text-[10px]">
                    <span className="w-14 font-mono text-slate-500 dark:text-slate-400 shrink-0">{m.month}</span>
                    <div className="flex-1 grid grid-cols-2 gap-1 h-2.5 bg-slate-200/70 dark:bg-slate-700/50 rounded-xs p-0.5">
                      <div
                        className="bg-emerald-500 rounded-xs"
                        style={{
                          width: `${m.receipts > 0 ? Math.max(6, Math.round((m.receipts / metrics.maxMonthlyVal) * 100)) : 0}%`
                        }}
                        title={`${isAr ? 'قبض' : 'Receipts'}: ${formatCurrency(m.receipts)}`}
                      />
                      <div
                        className="bg-rose-400 rounded-xs"
                        style={{
                          width: `${m.payments > 0 ? Math.max(6, Math.round((m.payments / metrics.maxMonthlyVal) * 100)) : 0}%`
                        }}
                        title={`${isAr ? 'صرف' : 'Payments'}: ${formatCurrency(m.payments)}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* CHART 3: Top Expense Categories & Fixed Assets Book Value */}
          <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {isAr ? 'توزيع بنود المصروفات والأصول' : 'Expense Categories & Fixed Assets'}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isAr ? 'أعلى بنود الصرف والقيمة الدفترية للأصول' : 'Top expense heads & asset valuation'}
                </p>
              </div>
              <Target className="w-4 h-4 text-slate-400" />
            </div>

            {metrics.topExpenseCategories.length === 0 ? (
              <div className="py-6 text-center text-[11px] text-slate-400">
                {isAr ? 'لا توجد سندات صرف مؤكدة لعرض التوزيع' : 'No confirmed payment vouchers yet'}
              </div>
            ) : (
              <div className="space-y-2 pt-1">
                {metrics.topExpenseCategories.map(cat => {
                  const widthPct = Math.max(6, Math.round((cat.amount / metrics.maxCategoryExpense) * 100));
                  return (
                    <div key={cat.key} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] gap-2">
                        <span className="text-slate-700 dark:text-slate-300 font-medium truncate">
                          {cat.label}
                        </span>
                        <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums shrink-0">
                          {formatCurrency(cat.amount)}
                        </span>
                      </div>
                      <div className="h-2 w-full bg-slate-200/80 dark:bg-slate-700/60 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-500 dark:bg-indigo-400 transition-all duration-300"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-2.5 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {isAr ? 'صافي القيمة الدفترية للأصول الثابتة' : 'Fixed Assets Net Book Value'}
                </span>
                <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {formatCurrency(metrics.activeAssetsNetBook)}
                </span>
              </div>
              <div className="h-2 w-full bg-slate-200/80 dark:bg-slate-700/60 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-sky-500 transition-all duration-300"
                  style={{
                    width: `${
                      metrics.activeAssetsCost > 0
                        ? Math.max(
                            5,
                            Math.min(100, Math.round((metrics.activeAssetsNetBook / metrics.activeAssetsCost) * 100))
                          )
                        : 0
                    }%`
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                <span>
                  {isAr ? 'تكلفة الشراء:' : 'Gross Cost:'}{' '}
                  <span className="font-mono tabular-nums">{formatCurrency(metrics.activeAssetsCost)}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
