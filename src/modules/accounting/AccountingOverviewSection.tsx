import React, { useMemo } from 'react';
import { useErp, AccountingSubTab } from '../../context/ErpContext';
import {
  Landmark,
  TrendingUp,
  TrendingDown,
  Wallet
} from 'lucide-react';

interface AccountingOverviewSectionProps {
  onNavigateSubTab: (tab: AccountingSubTab) => void;
}

export const AccountingOverviewSection: React.FC<AccountingOverviewSectionProps> = ({
  onNavigateSubTab
}) => {
  const {
    chartOfAccounts,
    paymentEntries,
    fixedAssets,
    stats,
    formatCurrency,
    language
  } = useErp();

  const isAr = language === 'ar';

  const metrics = useMemo(() => {
    const leafAccounts = chartOfAccounts.filter(a => !a.isGroup);
    const totalAssets = leafAccounts
      .filter(a => a.rootType === 'Asset')
      .reduce((sum, a) => sum + (a.balance || 0), 0);

    const incomeAccountsTotal = leafAccounts
      .filter(a => a.rootType === 'Income')
      .reduce((sum, a) => sum + (a.balance || 0), 0);

    const expenseAccountsTotal = leafAccounts
      .filter(a => a.rootType === 'Expense')
      .reduce((sum, a) => sum + (a.balance || 0), 0);

    const totalRevenue = stats.totalRevenue > 0 ? stats.totalRevenue : incomeAccountsTotal;
    const totalExpenses = stats.totalExpenses > 0 ? stats.totalExpenses : expenseAccountsTotal;
    const netProfitOrLoss = stats.netProfit;

    const confirmedReceiptsCount = paymentEntries.filter(
      p => p.type === 'receive' && p.status !== 'draft' && p.status !== 'cancelled'
    ).length;

    const confirmedPayVouchersCount = paymentEntries.filter(
      p => p.type === 'pay' && p.status !== 'draft' && p.status !== 'cancelled' && p.partyType !== 'supplier'
    ).length;

    return {
      leafAccountsCount: leafAccounts.length,
      totalAssets,
      totalRevenue,
      totalExpenses,
      netProfitOrLoss,
      confirmedReceiptsCount,
      confirmedPayVouchersCount
    };
  }, [chartOfAccounts, paymentEntries, stats]);

  const isProfit = metrics.netProfitOrLoss >= 0;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
      {/* 1. إجمالي الأصول */}
      <button
        type="button"
        onClick={() => onNavigateSubTab('coa')}
        className="text-start p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 rounded-xl shadow-xs transition-colors"
      >
        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
          <span className="text-xs font-medium">{isAr ? 'إجمالي الأصول' : 'Total Assets'}</span>
          <Landmark className="w-4 h-4 text-indigo-500" />
        </div>
        <div className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums truncate">
          {formatCurrency(metrics.totalAssets)}
        </div>
        <div className="text-[11px] text-slate-400 mt-1">
          {metrics.leafAccountsCount} {isAr ? 'حساب فرعي' : 'accounts'} · {fixedAssets.length}{' '}
          {isAr ? 'أصل ثابت' : 'assets'}
        </div>
      </button>

      {/* 2. الإيرادات */}
      <button
        type="button"
        onClick={() => onNavigateSubTab('reports')}
        className="text-start p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 rounded-xl shadow-xs transition-colors"
      >
        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
          <span className="text-xs font-medium">{isAr ? 'الإيرادات' : 'Total Revenue'}</span>
          <TrendingUp className="w-4 h-4 text-emerald-500" />
        </div>
        <div className="text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums truncate">
          {formatCurrency(metrics.totalRevenue)}
        </div>
        <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
          {formatCurrency(stats.totalCollected)} {isAr ? 'محصل فعلي' : 'collected'} · {metrics.confirmedReceiptsCount}{' '}
          {isAr ? 'سند قبض' : 'receipts'}
        </div>
      </button>

      {/* 3. المصروفات */}
      <button
        type="button"
        onClick={() => onNavigateSubTab('treasury')}
        className="text-start p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-rose-300 dark:hover:border-rose-700 rounded-xl shadow-xs transition-colors"
      >
        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
          <span className="text-xs font-medium">{isAr ? 'المصروفات' : 'Total Expenses'}</span>
          <TrendingDown className="w-4 h-4 text-rose-500" />
        </div>
        <div className="text-lg sm:text-xl font-bold text-rose-600 dark:text-rose-400 font-mono tabular-nums truncate">
          {formatCurrency(metrics.totalExpenses)}
        </div>
        <div className="text-[11px] text-slate-400 mt-1">
          {metrics.confirmedPayVouchersCount} {isAr ? 'سند صرف مصروفات مؤكد' : 'confirmed expense vouchers'}
        </div>
      </button>

      {/* 4. صافي الربح أو الخسارة */}
      <button
        type="button"
        onClick={() => onNavigateSubTab('reports')}
        className="text-start p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 rounded-xl shadow-xs transition-colors"
      >
        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
          <span className="text-xs font-medium">{isAr ? 'صافي الربح أو الخسارة' : 'Net Profit / Loss'}</span>
          <Wallet className={`w-4 h-4 ${isProfit ? 'text-emerald-500' : 'text-rose-500'}`} />
        </div>
        <div
          className={`text-lg sm:text-xl font-bold font-mono tabular-nums truncate ${
            isProfit ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
          }`}
        >
          {formatCurrency(metrics.netProfitOrLoss)}
        </div>
        <div
          className={`text-[11px] font-medium mt-1 ${
            isProfit ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
          }`}
        >
          {isProfit
            ? isAr
              ? 'صافي ربح تشغيلي'
              : 'Net Profit'
            : isAr
            ? 'صافي خسارة تشغيلية'
            : 'Net Loss'}
        </div>
      </button>
    </div>
  );
};
