import React, { useMemo, useState, useEffect } from 'react';
import { useErp } from '../../context/ErpContext';
import {
  Printer,
  Search,
  BookText,
  TrendingUp,
  Scale,
  Receipt,
  FileSpreadsheet,
  Target,
  Landmark,
  Briefcase
} from 'lucide-react';
import { AssetCategory, AssetStatus } from './types';
import { ASSET_CATEGORY_LABELS, ASSET_STATUS_LABELS } from './FixedAssetsTab';
import {
  ReportDateRangeFilter,
  isDateInRange,
  formatReportPeriodLabel
} from '../../components/Common/ReportDateRangeFilter';
import { AccountingChartsPanel } from './AccountingChartsPanel';
import { CustomReportsSection } from '../../components/Common/CustomReportsSection';
import { computeCustodyTotals } from './CustodyTab';
import { GeneralLedgerTab } from './GeneralLedgerTab';

export type FinancialReportTabId =
  | 'gl'
  | 'pnl'
  | 'balance_sheet'
  | 'vat'
  | 'trial_balance'
  | 'cost_centers'
  | 'assets'
  | 'custodies';

export const AccountingReportsTab: React.FC<{ initialTab?: FinancialReportTabId }> = ({
  initialTab = 'gl'
}) => {
  const {
    stats,
    invoices,
    purchaseInvoices,
    paymentEntries,
    clients,
    inventory,
    chartOfAccounts,
    costCenters,
    journalEntries,
    employees,
    settings,
    formatCurrency,
    language,
    getExpenseCategoryLabel,
    fixedAssets,
    custodies
  } = useErp();

  const isAr = language === 'ar';
  const [reportTab, setReportTab] = useState<FinancialReportTabId>(initialTab);

  useEffect(() => {
    setReportTab(initialTab);
  }, [initialTab]);
  const [selectedCostCenterId, setSelectedCostCenterId] = useState<string>('all');
  const [assetSearch, setAssetSearch] = useState('');
  const [assetAccountFilter, setAssetAccountFilter] = useState<string>('all');
  const [assetCategoryFilter, setAssetCategoryFilter] = useState<AssetCategory | 'all'>('all');
  const [assetStatusFilter, setAssetStatusFilter] = useState<AssetStatus | 'all'>('all');
  const [custodySearch, setCustodySearch] = useState('');
  const [custodyKindFilter, setCustodyKindFilter] = useState<'all' | 'cash' | 'asset'>('all');
  const [custodyStatusFilter, setCustodyStatusFilter] = useState<'all' | 'open' | 'partially_settled' | 'closed'>('all');
  const [custodyCustodianFilter, setCustodyCustodianFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const hasDateFilter = Boolean(dateFrom || dateTo);
  const periodLabel = formatReportPeriodLabel(dateFrom, dateTo, isAr);

  const periodInvoices = useMemo(
    () => invoices.filter(i => isDateInRange(i.issueDate, dateFrom, dateTo)),
    [invoices, dateFrom, dateTo]
  );
  const periodPurchases = useMemo(
    () => purchaseInvoices.filter(b => isDateInRange(b.billDate, dateFrom, dateTo)),
    [purchaseInvoices, dateFrom, dateTo]
  );
  const periodPayments = useMemo(
    () => paymentEntries.filter(p => isDateInRange(p.date, dateFrom, dateTo)),
    [paymentEntries, dateFrom, dateTo]
  );
  const periodJournals = useMemo(
    () => journalEntries.filter(j => isDateInRange(j.postingDate || j.date, dateFrom, dateTo)),
    [journalEntries, dateFrom, dateTo]
  );
  const periodAssets = useMemo(
    () => fixedAssets.filter(a => isDateInRange(a.purchaseDate, dateFrom, dateTo)),
    [fixedAssets, dateFrom, dateTo]
  );
  const periodCustodies = useMemo(
    () => custodies.filter(c => isDateInRange(c.openedDate, dateFrom, dateTo)),
    [custodies, dateFrom, dateTo]
  );

  const validPeriodInvoices = periodInvoices.filter(i => i.type === 'invoice' && i.status !== 'cancelled');
  const validPeriodBills = periodPurchases.filter(
    b => (b.docType || 'purchase_invoice') === 'purchase_invoice' && b.status !== 'cancelled'
  );

  // Period-aware P&L & Cash metrics
  const pnlRevenue = hasDateFilter
    ? validPeriodInvoices.reduce((s, inv) => s + inv.grandTotal, 0)
    : stats.totalRevenue;
  const pnlCollected = hasDateFilter
    ? periodPayments
        .filter(p => p.type === 'receive' && p.status !== 'draft' && p.status !== 'cancelled')
        .reduce((s, p) => s + p.amount, 0)
    : stats.totalCollected;
  const pnlExpenses = hasDateFilter
    ? periodPayments
        .filter(p => p.type === 'pay' && p.status !== 'draft' && p.status !== 'cancelled' && p.partyType !== 'supplier')
        .reduce((s, p) => s + p.amount, 0)
    : stats.totalExpenses;
  const pnlReceivables = hasDateFilter
    ? Math.max(0, validPeriodInvoices.reduce((s, inv) => s + (inv.grandTotal - inv.amountPaid), 0))
    : stats.outstandingReceivables;

  // Calculate COGS
  const cogsTotal = periodInvoices
    .filter(i => i.type === 'invoice' && i.status !== 'cancelled')
    .reduce((sum, inv) => {
      const invCost = inv.items.reduce((itemSum, line) => {
        if (!line.productId) return itemSum;
        const prod = inventory.find(p => p.id === line.productId);
        const cost = prod ? prod.costPrice * line.quantity : 0;
        return itemSum + cost;
      }, 0);
      return sum + invCost;
    }, 0);

  const grossProfit = pnlRevenue - cogsTotal;
  const grossMargin = pnlRevenue > 0 ? Math.round((grossProfit / pnlRevenue) * 100) : 0;
  const netOperatingIncome = grossProfit - pnlExpenses;
  const netMargin = pnlRevenue > 0 ? Math.round((netOperatingIncome / pnlRevenue) * 100) : 0;

  const expenseByCategory: Record<string, number> = {};
  periodPayments
    .filter(p => p.type === 'pay' && p.status !== 'draft' && p.status !== 'cancelled' && p.partyType !== 'supplier')
    .forEach(p => {
      const cat = p.category || 'other';
      expenseByCategory[cat] = (expenseByCategory[cat] || 0) + p.amount;
    });

  const sortedClients = useMemo(() => {
    if (!hasDateFilter) {
      return [...clients].sort((a, b) => b.totalBilled - a.totalBilled).slice(0, 5);
    }
    const clientMap: Record<string, { id: string; name: string; totalBilled: number }> = {};
    validPeriodInvoices.forEach(inv => {
      const key = inv.clientId || inv.clientName;
      if (!clientMap[key]) {
        const matched = clients.find(c => c.id === inv.clientId);
        clientMap[key] = {
          id: key,
          name: matched ? matched.companyName || matched.name : inv.clientName,
          totalBilled: 0
        };
      }
      clientMap[key].totalBilled += inv.grandTotal;
    });
    return Object.values(clientMap)
      .sort((a, b) => b.totalBilled - a.totalBilled)
      .slice(0, 5)
      .map(c => ({ id: c.id, companyName: c.name, name: c.name, totalBilled: c.totalBilled }));
  }, [hasDateFilter, clients, validPeriodInvoices]);

  // VAT calculations
  const salesVat = validPeriodInvoices.reduce((s, inv) => s + (inv.totalTax || 0), 0);
  const purchasesVat = periodPurchases
    .filter(b => b.status !== 'cancelled')
    .reduce((s, pinv) => s + (pinv.totalTax || 0), 0);
  const netVatPayable = salesVat - purchasesVat;
  const taxableSales = pnlRevenue;
  const taxablePurchases = hasDateFilter
    ? validPeriodBills.reduce((s, b) => s + b.grandTotal, 0)
    : stats.totalPurchases;

  // Balance sheet groupings
  const assetAccounts = chartOfAccounts.filter(a => a.rootType === 'Asset' && !a.isGroup);
  const liabilityAccounts = chartOfAccounts.filter(a => a.rootType === 'Liability' && !a.isGroup);
  const equityAccounts = chartOfAccounts.filter(a => a.rootType === 'Equity' && !a.isGroup);

  const invAccId = settings.defaultInventoryAccountId || '1140';
  const invLedgerAcc = assetAccounts.find(a => a.id === invAccId || a.code === invAccId || a.code === '1140');
  const hasLedgerInventoryBalance = Math.abs(invLedgerAcc?.balance || 0) > 0.01;
  const totalAssets =
    assetAccounts.reduce((s, a) => s + a.balance, 0) + (hasLedgerInventoryBalance ? 0 : stats.stockValuation);
  const totalLiabilities = liabilityAccounts.reduce((s, a) => s + a.balance, 0);
  const totalEquity = totalAssets - totalLiabilities;
  const periodNetProfit = hasDateFilter ? netOperatingIncome : stats.netProfit;

  // Trial balance
  const leafAccounts = chartOfAccounts.filter(a => !a.isGroup);
  const trialRows = leafAccounts.map(acc => {
    const isDebitNormal = acc.rootType === 'Asset' || acc.rootType === 'Expense';
    return {
      ...acc,
      debit: isDebitNormal ? acc.balance : 0,
      credit: !isDebitNormal ? acc.balance : 0
    };
  });
  const totalTrialDebit = trialRows.reduce((s, r) => s + r.debit, 0);
  const totalTrialCredit = trialRows.reduce((s, r) => s + r.credit, 0);

  const assetAccountsForFilter = useMemo(
    () =>
      chartOfAccounts
        .filter(a => !a.isGroup && a.rootType === 'Asset')
        .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true })),
    [chartOfAccounts]
  );

  const reportTabs: {
    id: FinancialReportTabId;
    labelAr: string;
    labelEn: string;
    icon: React.ElementType;
  }[] = [
    { id: 'gl', labelAr: 'دفتر الأستاذ العام', labelEn: 'General Ledger', icon: BookText },
    { id: 'pnl', labelAr: 'قائمة الأرباح والخسائر', labelEn: 'Profit & Loss', icon: TrendingUp },
    { id: 'balance_sheet', labelAr: 'قائمة المركز المالي', labelEn: 'Balance Sheet', icon: Scale },
    { id: 'vat', labelAr: 'الإقرار الضريبي', labelEn: 'VAT Statement', icon: Receipt },
    { id: 'trial_balance', labelAr: 'ميزان المراجعة', labelEn: 'Trial Balance', icon: FileSpreadsheet },
    { id: 'cost_centers', labelAr: 'تقارير مراكز التكلفة', labelEn: 'Cost Centers', icon: Target },
    { id: 'assets', labelAr: 'تقارير الأصول', labelEn: 'Asset Reports', icon: Landmark },
    { id: 'custodies', labelAr: 'تقارير العهد', labelEn: 'Custody Reports', icon: Briefcase }
  ];

  return (
    <div className="space-y-4">
      {/* Unified Wrapping Report Selector (Zero Horizontal Scrollbar) */}
      <div className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl no-print">
        <div className="flex flex-wrap items-center gap-1.5">
          {reportTabs.map(tab => {
            const Icon = tab.icon;
            const active = reportTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setReportTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 bg-slate-50/70 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{isAr ? tab.labelAr : tab.labelEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Period Filter & Print Toolbar for Statement Reports */}
      {reportTab !== 'gl' && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl no-print">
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
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 py-1.5 px-3.5 rounded-lg text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 transition-colors whitespace-nowrap ms-auto"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isAr ? 'طباعة التقرير' : 'Print Report'}</span>
          </button>
        </div>
      )}

      {reportTab === 'gl' ? (
        <GeneralLedgerTab initialViewMode="gl" />
      ) : (
      <div id="printable-report" className="space-y-5">
        <AccountingChartsPanel dateFrom={dateFrom} dateTo={dateTo} />
        {/* PROFIT & LOSS */}
        {reportTab === 'pnl' && (
          <div className="space-y-5">
            <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-6">
              <div className="flex justify-between items-start pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 block">
                    {isAr ? 'قائمة الأرباح والخسائر' : 'Statement of Profit and Loss'}
                  </span>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                    {isAr ? settings.name : settings.nameEn}
                  </h3>
                  <p className="text-xs text-slate-500">{periodLabel}</p>
                </div>
                <div className="text-end">
                  <span className="text-xs text-slate-400 block">{isAr ? 'العملة المعتمدة' : 'Currency'}</span>
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {settings.currency} ({settings.currencySymbol})
                  </span>
                </div>
              </div>

              <div className="space-y-4 text-xs">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl space-y-2">
                  <div className="flex justify-between text-slate-700 dark:text-slate-300 font-semibold">
                    <span>{isAr ? '1. إجمالي الإيرادات والمبيعات' : '1. Gross Revenue'}</span>
                    <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                      {formatCurrency(pnlRevenue)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-500 ps-4">
                    <span>{isAr ? 'يخصم: تكلفة البضائع والخدمات المباشرة' : 'Less: Cost of Goods & Services'}</span>
                    <span className="font-mono tabular-nums text-rose-500">-{formatCurrency(cogsTotal)}</span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between font-bold text-slate-900 dark:text-white">
                    <span>{isAr ? '= مجمل الربح التشغيلي' : '= Gross Profit'}</span>
                    <span className="font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                      {formatCurrency(grossProfit)} ({grossMargin}%)
                    </span>
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl space-y-2">
                  <div className="flex justify-between text-slate-700 dark:text-slate-300 font-semibold">
                    <span>{isAr ? '2. المصروفات التشغيلية والإدارية' : '2. Operating Expenses'}</span>
                    <span className="font-mono tabular-nums font-bold text-rose-600 dark:text-rose-400">
                      {formatCurrency(pnlExpenses)}
                    </span>
                  </div>

                  {Object.keys(expenseByCategory).length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 text-[11px] text-slate-600 dark:text-slate-400">
                      {Object.entries(expenseByCategory).map(([cat, amt]) => (
                        <div key={cat} className="flex justify-between border-b border-slate-200 dark:border-slate-700 py-1">
                          <span>{getExpenseCategoryLabel(cat)}:</span>
                          <span className="font-mono tabular-nums font-semibold">{formatCurrency(amt)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-4 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-indigo-950 dark:text-indigo-200 block">
                      {isAr ? '= صافي الدخل التشغيلي قبل الضرائب' : '= Net Operating Income'}
                    </span>
                    <span className="text-[11px] text-indigo-700 dark:text-indigo-400">
                      {isAr ? `هامش الربح الصافي: %${netMargin}` : `Net Profit Margin: ${netMargin}%`}
                    </span>
                  </div>
                  <span
                    className={`text-xl font-black font-mono tabular-nums ${
                      netOperatingIncome >= 0 ? 'text-indigo-700 dark:text-indigo-300' : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatCurrency(netOperatingIncome)}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
                  {isAr ? 'أعلى العملاء مساهمة في الإيرادات' : 'Top Contributing Clients'}
                </h3>
                <div className="mt-3 space-y-3">
                  {sortedClients.map(c => {
                    const share = pnlRevenue > 0 ? Math.round((c.totalBilled / pnlRevenue) * 100) : 0;
                    return (
                      <div key={c.id} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">{c.companyName || c.name}</span>
                          <span className="font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                            {formatCurrency(c.totalBilled)} ({share}%)
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${share}%` }} />
                        </div>
                      </div>
                    );
                  })}
                  {sortedClients.length === 0 && (
                    <p className="text-xs text-slate-400 py-4 text-center">
                      {isAr ? 'لا توجد فواتير مبيعات في هذه الفترة' : 'No client sales in selected period'}
                    </p>
                  )}
                </div>
              </div>

              <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
                  {isAr ? 'ملخص الخزينة والسيولة النقدية' : 'Treasury & Cash Summary'}
                </h3>
                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800">
                    <span className="text-slate-600 dark:text-slate-400">{isAr ? 'المبالغ المحصلة فعلياً:' : 'Collected Cash:'}</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
                      {formatCurrency(pnlCollected)}
                    </span>
                  </div>
                  <div className="flex justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800">
                    <span className="text-slate-600 dark:text-slate-400">{isAr ? 'المصروفات المؤكدة المسددة:' : 'Paid Operating Expenses:'}</span>
                    <span className="font-bold text-rose-600 dark:text-rose-400 font-mono tabular-nums">
                      {formatCurrency(pnlExpenses)}
                    </span>
                  </div>
                  <div className="flex justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800">
                    <span className="text-slate-600 dark:text-slate-400">{isAr ? 'المستحقات لدى العملاء:' : 'Outstanding Receivables:'}</span>
                    <span className="font-bold text-amber-600 dark:text-amber-400 font-mono tabular-nums">
                      {formatCurrency(pnlReceivables)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* BALANCE SHEET */}
        {reportTab === 'balance_sheet' && (
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-6">
            <div className="flex justify-between items-start pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 block">
                  {isAr ? 'قائمة المركز المالي' : 'Balance Sheet'}
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                  {isAr ? settings.name : settings.nameEn}
                </h3>
                <p className="text-xs text-slate-500">
                  {isAr ? 'الأصول = الالتزامات + حقوق الملكية' : 'Assets = Liabilities + Equity'} · {periodLabel}
                </p>
              </div>
              <div className="text-end font-mono">
                <span className="text-xs text-slate-400 block">{isAr ? 'التاريخ' : 'As of'}</span>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {dateTo || new Date().toISOString().split('T')[0]}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
              <div className="space-y-3">
                <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white">
                  <span className="text-sm">{isAr ? 'الأصول' : 'Assets'}</span>
                  <span className="text-emerald-600 dark:text-emerald-400 tabular-nums font-mono text-sm">
                    {formatCurrency(totalAssets)}
                  </span>
                </div>

                <div className="space-y-2">
                  {assetAccounts.map(a => (
                    <div key={a.id} className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-slate-700 dark:text-slate-300">
                        {a.code} - {isAr ? a.nameAr : a.nameEn}
                      </span>
                      <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                        {formatCurrency(a.balance)}
                      </span>
                    </div>
                  ))}
                  {!hasLedgerInventoryBalance && (
                    <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-slate-700 dark:text-slate-300">
                        {isAr ? 'تقييم بضاعة المخزون الحالية' : 'Current Stock Valuation'}
                      </span>
                      <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                        {formatCurrency(stats.stockValuation)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-3">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white">
                    <span className="text-sm">{isAr ? 'الالتزامات' : 'Liabilities'}</span>
                    <span className="text-rose-600 dark:text-rose-400 tabular-nums font-mono text-sm">
                      {formatCurrency(totalLiabilities)}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {liabilityAccounts.map(a => (
                      <div key={a.id} className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-slate-700 dark:text-slate-300">
                          {a.code} - {isAr ? a.nameAr : a.nameEn}
                        </span>
                        <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                          {formatCurrency(a.balance)}
                        </span>
                      </div>
                    ))}
                    <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-slate-700 dark:text-slate-300">
                        {isAr ? 'مستحقات فواتير الموردين' : 'Accounts Payable'}
                      </span>
                      <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                        {formatCurrency(stats.outstandingPayables)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white">
                    <span className="text-sm">{isAr ? 'حقوق الملكية' : 'Equity'}</span>
                    <span className="text-indigo-600 dark:text-indigo-400 tabular-nums font-mono text-sm">
                      {formatCurrency(totalEquity)}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {equityAccounts.map(a => (
                      <div key={a.id} className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-slate-700 dark:text-slate-300">
                          {a.code} - {isAr ? a.nameAr : a.nameEn}
                        </span>
                        <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                          {formatCurrency(a.balance)}
                        </span>
                      </div>
                    ))}
                    <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800 font-semibold text-slate-900 dark:text-white">
                      <span>{isAr ? 'صافي أرباح الفترة المتراكمة' : 'Retained Period Net Profit'}</span>
                      <span className="font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                        {formatCurrency(periodNetProfit)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VAT STATEMENT */}
        {reportTab === 'vat' && (
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-6">
            <div className="flex justify-between items-start pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 block">
                  {isAr ? 'إقرار ضريبة القيمة المضافة' : 'VAT Return Statement'}
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                  {isAr ? settings.name : settings.nameEn}
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  {isAr ? `الرقم الضريبي: ${settings.taxNumber}` : `Tax #: ${settings.taxNumber}`} · {periodLabel}
                </p>
              </div>
              <div className="text-end">
                <span className="text-xs text-slate-400 block">{isAr ? 'نسبة الضريبة المعتمدة' : 'VAT Rate'}</span>
                <span className="text-sm font-bold font-mono text-slate-900 dark:text-white">%{settings.taxRate}</span>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl space-y-2">
                <div className="flex justify-between font-bold text-slate-900 dark:text-white">
                  <span>{isAr ? '1. ضريبة المخرجات على المبيعات' : '1. Sales Output VAT'}</span>
                  <span className="font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                    {formatCurrency(salesVat)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-500 ps-4">
                  <span>{isAr ? 'إجمالي المبيعات الخاضعة للضريبة:' : 'Taxable Sales Amount:'}</span>
                  <span className="font-mono tabular-nums">{formatCurrency(taxableSales)}</span>
                </div>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl space-y-2">
                <div className="flex justify-between font-bold text-slate-900 dark:text-white">
                  <span>{isAr ? '2. ضريبة المدخلات على المشتريات' : '2. Purchases Input VAT'}</span>
                  <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(purchasesVat)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-500 ps-4">
                  <span>{isAr ? 'إجمالي المشتريات الخاضعة للضريبة:' : 'Taxable Purchases Amount:'}</span>
                  <span className="font-mono tabular-nums">{formatCurrency(taxablePurchases)}</span>
                </div>
              </div>

              <div className="p-4 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-indigo-950 dark:text-indigo-200 block">
                    {isAr ? '= صافي الضريبة المستحقة السداد' : '= Net VAT Payable'}
                  </span>
                  <span className="text-[11px] text-indigo-700 dark:text-indigo-400">
                    {isAr ? 'ضريبة المخرجات مطروحاً منها ضريبة المدخلات' : 'Output VAT minus Input VAT'}
                  </span>
                </div>
                <span className="text-xl font-black font-mono tabular-nums text-indigo-700 dark:text-indigo-300">
                  {formatCurrency(netVatPayable)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* TRIAL BALANCE */}
        {reportTab === 'trial_balance' && (
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-5">
            <div className="flex justify-between items-start pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 block">
                  {isAr ? 'ميزان المراجعة بالأرصدة' : 'Trial Balance'}
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                  {isAr ? settings.name : settings.nameEn}
                </h3>
                <p className="text-xs text-slate-500">
                  {isAr ? 'كشف أرصدة الحسابات الفرعية المدينة والدائنة' : 'Debit and Credit balances across ledger accounts'} · {periodLabel}
                </p>
              </div>
              <div className="text-end font-mono">
                <span className="text-xs text-slate-400 block">{isAr ? 'عدد الحسابات' : 'Accounts'}</span>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{trialRows.length}</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'رمز الحساب' : 'Code'}</th>
                    <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'اسم الحساب' : 'Account Name'}</th>
                    <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'التصنيف' : 'Type'}</th>
                    <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'مدين' : 'Debit'}</th>
                    <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'دائن' : 'Credit'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {trialRows.map(acc => (
                    <tr key={acc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-400">{acc.code}</td>
                      <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white">
                        {isAr ? acc.nameAr : acc.nameEn}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400">
                        {acc.rootType === 'Asset' && (isAr ? 'أصول' : 'Asset')}
                        {acc.rootType === 'Liability' && (isAr ? 'التزامات' : 'Liability')}
                        {acc.rootType === 'Equity' && (isAr ? 'حقوق ملكية' : 'Equity')}
                        {acc.rootType === 'Income' && (isAr ? 'إيرادات' : 'Income')}
                        {acc.rootType === 'Expense' && (isAr ? 'مصروفات' : 'Expense')}
                      </td>
                      <td className="py-2.5 px-3 text-end font-mono tabular-nums text-slate-900 dark:text-white">
                        {acc.debit > 0 ? formatCurrency(acc.debit) : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-end font-mono tabular-nums text-slate-900 dark:text-white">
                        {acc.credit > 0 ? formatCurrency(acc.credit) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-bold">
                    <td colSpan={3} className="py-3 px-3 text-slate-900 dark:text-white">
                      {isAr ? 'الإجمالي العام' : 'Grand Total'}
                    </td>
                    <td className="py-3 px-3 text-end font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(totalTrialDebit)}
                    </td>
                    <td className="py-3 px-3 text-end font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                      {formatCurrency(totalTrialCredit)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* COST CENTERS REPORT */}
        {reportTab === 'cost_centers' && (() => {
          const rows = costCenters
            .filter(cc => !cc.isGroup)
            .filter(cc => selectedCostCenterId === 'all' || cc.id === selectedCostCenterId)
            .map(cc => {
              const salesRev = periodInvoices
                .filter(i => i.type === 'invoice' && i.status !== 'cancelled' && i.costCenterId === cc.id)
                .reduce((s, i) => s + i.grandTotal, 0);

              const directPurchases = periodPurchases
                .filter(b => b.status !== 'cancelled' && b.costCenterId === cc.id)
                .reduce((s, b) => s + b.grandTotal, 0);

              const voucherExpenses = periodPayments
                .filter(
                  p =>
                    p.status !== 'draft' &&
                    p.status !== 'cancelled' &&
                    p.type === 'pay' &&
                    p.partyType !== 'supplier' &&
                    p.costCenterId === cc.id
                )
                .reduce((s, p) => s + p.amount, 0);

              let journalRev = 0;
              let journalExp = 0;
              periodJournals
                .filter(j => j.status === 'submitted')
                .forEach(j => {
                  j.lines.forEach(line => {
                    if (line.costCenterId === cc.id) {
                      const prefix = line.accountCode?.charAt(0);
                      if (prefix === '4') journalRev += line.credit - line.debit;
                      if (prefix === '5') journalExp += line.debit - line.credit;
                    }
                  });
                });

              const payrollCost = employees
                .filter(e => e.isActive && e.costCenterId === cc.id)
                .reduce((s, e) => s + e.basicSalary + e.housingAllowance + e.transportAllowance, 0);

              const totalRev = salesRev + Math.max(0, journalRev);
              const totalExp = directPurchases + voucherExpenses + Math.max(0, journalExp);
              const netProfitLoss = totalRev - totalExp;
              const budget = cc.budget || 0;
              const variance = budget - totalExp;
              const usagePct = budget > 0 ? Math.round((totalExp / budget) * 100) : 0;

              return {
                cc,
                salesRev,
                directPurchases,
                voucherExpenses,
                journalNet: journalRev - journalExp,
                payrollCost,
                totalRev,
                totalExp,
                netProfitLoss,
                budget,
                variance,
                usagePct
              };
            });

          const sumRev = rows.reduce((s, r) => s + r.totalRev, 0);
          const sumPurchases = rows.reduce((s, r) => s + r.directPurchases, 0);
          const sumVouchers = rows.reduce((s, r) => s + r.voucherExpenses, 0);
          const sumPayroll = rows.reduce((s, r) => s + r.payrollCost, 0);
          const sumExp = rows.reduce((s, r) => s + r.totalExp, 0);
          const sumNet = rows.reduce((s, r) => s + r.netProfitLoss, 0);
          const sumBudget = rows.reduce((s, r) => s + r.budget, 0);

          return (
            <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 block">
                    {isAr ? 'تقرير ربحية وموازنات مراكز التكلفة' : 'Cost Centers Profitability & Budget Report'}
                  </span>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                    {isAr ? settings.name : settings.nameEn}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {isAr
                      ? 'تحليل الإيرادات والمشتريات والمصروفات والرواتب المرتبطة مقارنة بالموازنة المعتمدة لكل مركز تكلفة'
                      : 'Revenues, purchases, expenses, linked payroll vs approved budget per cost center'}{' '}
                    · {periodLabel}
                  </p>
                </div>

                <div className="flex items-center gap-2 no-print">
                  <select
                    value={selectedCostCenterId}
                    onChange={e => setSelectedCostCenterId(e.target.value)}
                    className="px-3 py-1.5 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100"
                  >
                    <option value="all">{isAr ? 'جميع مراكز التكلفة' : 'All Cost Centers'}</option>
                    {costCenters
                      .filter(cc => !cc.isGroup)
                      .map(cc => (
                        <option key={cc.id} value={cc.id}>
                          {cc.code} - {isAr ? cc.nameAr : cc.nameEn || cc.nameAr}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800">
                  <span className="text-slate-500 block">{isAr ? 'إجمالي الموازنات' : 'Total Budgets'}</span>
                  <span className="text-base font-black font-mono tabular-nums text-slate-900 dark:text-white mt-1 block">
                    {formatCurrency(sumBudget)}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/50">
                  <span className="text-emerald-700 dark:text-emerald-400 block">{isAr ? 'إيرادات المراكز' : 'Total Revenues'}</span>
                  <span className="text-base font-black font-mono tabular-nums text-emerald-700 dark:text-emerald-300 mt-1 block">
                    {formatCurrency(sumRev)}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200/70 dark:border-rose-900/50">
                  <span className="text-rose-700 dark:text-rose-400 block">{isAr ? 'تكاليف ومصروفات المراكز' : 'Total Costs'}</span>
                  <span className="text-base font-black font-mono tabular-nums text-rose-700 dark:text-rose-300 mt-1 block">
                    {formatCurrency(sumExp)}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/50">
                  <span className="text-indigo-700 dark:text-indigo-300 block">{isAr ? 'صافي ربح / خسارة المراكز' : 'Net Profit / Loss'}</span>
                  <span
                    className={`text-base font-black font-mono tabular-nums mt-1 block ${
                      sumNet >= 0 ? 'text-indigo-700 dark:text-indigo-300' : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatCurrency(sumNet)}
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-800/40">
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'المركز' : 'Cost Center'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الإيرادات' : 'Revenues'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المشتريات' : 'Purchases'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'سندات الصرف' : 'Expenses'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الرواتب الشهرية' : 'Payroll'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الصافي' : 'Net'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الموازنة' : 'Budget'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الانحراف / الاستهلاك' : 'Variance / %'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {rows.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-400">
                          {isAr ? 'لا توجد مراكز تكلفة متاحة لهذه الشركة' : 'No cost centers available'}
                        </td>
                      </tr>
                    ) : (
                      rows.map(r => (
                        <tr key={r.cc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="py-2.5 px-3">
                            <span className="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400 me-1.5">
                              {r.cc.code}
                            </span>
                            <span className="font-bold text-slate-900 dark:text-white">
                              {isAr ? r.cc.nameAr : r.cc.nameEn || r.cc.nameAr}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-end font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                            {formatCurrency(r.totalRev)}
                          </td>
                          <td className="py-2.5 px-3 text-end font-mono tabular-nums text-slate-700 dark:text-slate-300">
                            {formatCurrency(r.directPurchases)}
                          </td>
                          <td className="py-2.5 px-3 text-end font-mono tabular-nums text-rose-600 dark:text-rose-400">
                            {formatCurrency(r.voucherExpenses)}
                          </td>
                          <td className="py-2.5 px-3 text-end font-mono tabular-nums text-slate-600 dark:text-slate-400">
                            {formatCurrency(r.payrollCost)}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-end font-mono tabular-nums font-black ${
                              r.netProfitLoss >= 0
                                ? 'text-indigo-600 dark:text-indigo-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {formatCurrency(r.netProfitLoss)}
                          </td>
                          <td className="py-2.5 px-3 text-end font-mono tabular-nums text-slate-800 dark:text-slate-200">
                            {formatCurrency(r.budget)}
                          </td>
                          <td className="py-2.5 px-3 text-end font-mono tabular-nums">
                            <span
                              className={`font-bold ${
                                r.variance < 0
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              {formatCurrency(r.variance)}
                            </span>
                            <span className="text-[11px] text-slate-400 ms-1.5">({r.usagePct}%)</span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  {rows.length > 0 && (
                    <tfoot>
                      <tr className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-bold">
                        <td className="py-3 px-3 text-slate-900 dark:text-white">
                          {isAr ? 'الإجمالي العام' : 'Grand Total'}
                        </td>
                        <td className="py-3 px-3 text-end font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(sumRev)}
                        </td>
                        <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {formatCurrency(sumPurchases)}
                        </td>
                        <td className="py-3 px-3 text-end font-mono tabular-nums text-rose-600 dark:text-rose-400">
                          {formatCurrency(sumVouchers)}
                        </td>
                        <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {formatCurrency(sumPayroll)}
                        </td>
                        <td
                          className={`py-3 px-3 text-end font-mono tabular-nums ${
                            sumNet >= 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {formatCurrency(sumNet)}
                        </td>
                        <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-900 dark:text-white">
                          {formatCurrency(sumBudget)}
                        </td>
                        <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {formatCurrency(sumBudget - sumExp)}
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          );
        })()}

        {/* FIXED ASSETS REPORT */}
        {reportTab === 'assets' && (() => {
          const getAccountLabel = (accountId: string) => {
            const acc = chartOfAccounts.find(a => a.id === accountId);
            if (!acc) return isAr ? 'حساب غير محدد' : 'Unlinked Account';
            return `${acc.code} - ${isAr ? acc.nameAr : acc.nameEn || acc.nameAr}`;
          };

          const filteredAssets = periodAssets.filter(asset => {
            if (assetAccountFilter !== 'all' && asset.accountId !== assetAccountFilter) return false;
            if (assetCategoryFilter !== 'all' && asset.category !== assetCategoryFilter) return false;
            if (assetStatusFilter !== 'all' && asset.status !== assetStatusFilter) return false;
            const q = assetSearch.trim().toLowerCase();
            if (!q) return true;
            const accLabel = getAccountLabel(asset.accountId).toLowerCase();
            return (
              asset.assetCode.toLowerCase().includes(q) ||
              asset.name.toLowerCase().includes(q) ||
              (asset.serialNumber || '').toLowerCase().includes(q) ||
              (asset.location || '').toLowerCase().includes(q) ||
              (asset.custodianName || '').toLowerCase().includes(q) ||
              accLabel.includes(q)
            );
          });

          const totalCost = filteredAssets.reduce((s, a) => s + a.purchaseCost, 0);
          const totalDep = filteredAssets.reduce((s, a) => s + (a.accumulatedDepreciation || 0), 0);
          const totalNetValue = Math.max(0, totalCost - totalDep);
          const activeAssetsCount = filteredAssets.filter(a => a.status === 'active').length;

          // Group summary by linked Chart of Accounts node
          const groupedByAccount = Object.values(
            filteredAssets.reduce<
              Record<
                string,
                {
                  accountId: string;
                  label: string;
                  coaBalance: number;
                  count: number;
                  cost: number;
                  dep: number;
                  nbv: number;
                }
              >
            >((accMap, asset) => {
              const key = asset.accountId || 'unlinked';
              if (!accMap[key]) {
                const coaNode = chartOfAccounts.find(a => a.id === asset.accountId);
                accMap[key] = {
                  accountId: key,
                  label: getAccountLabel(asset.accountId),
                  coaBalance: coaNode?.balance || 0,
                  count: 0,
                  cost: 0,
                  dep: 0,
                  nbv: 0
                };
              }
              const nbv = Math.max(0, asset.purchaseCost - (asset.accumulatedDepreciation || 0));
              accMap[key].count += 1;
              accMap[key].cost += asset.purchaseCost;
              accMap[key].dep += asset.accumulatedDepreciation || 0;
              accMap[key].nbv += nbv;
              return accMap;
            }, {})
          );

          return (
            <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-5">
              {/* Report Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 block">
                    {isAr ? 'تقرير جرد وتقييم الأصول التفصيلي' : 'Fixed Assets Valuation & Detailed Report'}
                  </span>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                    {isAr ? settings.name : settings.nameEn}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {isAr
                      ? 'حصر جميع الأصول المسجلة، قيمتها الأصلية، مجمع الإهلاك، صافي القيمة الدفترية، والحساب المرتبط في شجرة الحسابات'
                      : 'Complete breakdown of registered assets, original cost, depreciation, net book value, and COA accounts'}{' '}
                    · {periodLabel}
                  </p>
                </div>
                <div className="text-end font-mono">
                  <span className="text-xs text-slate-400 block">{isAr ? 'تاريخ التقرير' : 'Report Date'}</span>
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {new Date().toISOString().split('T')[0]}
                  </span>
                </div>
              </div>

              {/* KPI Totals Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800">
                  <span className="text-slate-500 block">{isAr ? 'عدد الأصول المعروضة' : 'Total Assets'}</span>
                  <span className="text-base font-black font-mono tabular-nums text-slate-900 dark:text-white mt-1 block">
                    {filteredAssets.length}
                  </span>
                  <span className="text-[11px] text-slate-500 mt-0.5 block">
                    {isAr ? `${activeAssetsCount} أصل نشط بالخدمة` : `${activeAssetsCount} active`}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800">
                  <span className="text-slate-500 block">{isAr ? 'إجمالي قيمة الأصول (التكلفة)' : 'Total Original Cost'}</span>
                  <span className="text-base font-black font-mono tabular-nums text-slate-900 dark:text-white mt-1 block">
                    {formatCurrency(totalCost)}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/50">
                  <span className="text-amber-700 dark:text-amber-400 block">
                    {isAr ? 'إجمالي مجمع الإهلاك' : 'Accumulated Depreciation'}
                  </span>
                  <span className="text-base font-black font-mono tabular-nums text-amber-700 dark:text-amber-300 mt-1 block">
                    {formatCurrency(totalDep)}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/50">
                  <span className="text-indigo-700 dark:text-indigo-300 block">
                    {isAr ? 'إجمالي صافي القيمة الدفترية' : 'Total Net Book Value'}
                  </span>
                  <span className="text-base font-black font-mono tabular-nums text-indigo-700 dark:text-indigo-300 mt-1 block">
                    {formatCurrency(totalNetValue)}
                  </span>
                </div>
              </div>

              {/* Filter Controls (hidden on print) */}
              <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 no-print">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={assetSearch}
                    onChange={e => setAssetSearch(e.target.value)}
                    placeholder={isAr ? 'بحث باسم الأصل، الكود، الموقع، العهدة أو الحساب...' : 'Search asset details...'}
                    className="w-full ps-8 pe-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <select
                  value={assetAccountFilter}
                  onChange={e => setAssetAccountFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
                >
                  <option value="all">{isAr ? 'جميع حسابات شجرة الأصول' : 'All Asset Accounts'}</option>
                  {assetAccountsForFilter.map(acc => (
                    <option key={acc.id} value={acc.id}>
                      {acc.code} - {isAr ? acc.nameAr : acc.nameEn || acc.nameAr}
                    </option>
                  ))}
                </select>
                <select
                  value={assetCategoryFilter}
                  onChange={e => setAssetCategoryFilter(e.target.value as AssetCategory | 'all')}
                  className="px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
                >
                  <option value="all">{isAr ? 'كل التصنيفات' : 'All Categories'}</option>
                  {(Object.keys(ASSET_CATEGORY_LABELS) as AssetCategory[]).map(cat => (
                    <option key={cat} value={cat}>
                      {isAr ? ASSET_CATEGORY_LABELS[cat].ar : ASSET_CATEGORY_LABELS[cat].en}
                    </option>
                  ))}
                </select>
                <select
                  value={assetStatusFilter}
                  onChange={e => setAssetStatusFilter(e.target.value as AssetStatus | 'all')}
                  className="px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
                >
                  <option value="all">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
                  {(Object.keys(ASSET_STATUS_LABELS) as AssetStatus[]).map(st => (
                    <option key={st} value={st}>
                      {isAr ? ASSET_STATUS_LABELS[st].ar : ASSET_STATUS_LABELS[st].en}
                    </option>
                  ))}
                </select>
              </div>

              {/* Grouping by COA Account */}
              {groupedByAccount.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {isAr ? 'توزيع الأصول حسب حسابات شجرة الحسابات' : 'Breakdown by Chart of Accounts'}
                  </h4>
                  <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                    <table className="w-full text-xs text-start">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400">
                          <th className="py-2.5 px-3 text-start font-semibold">
                            {isAr ? 'الحساب في شجرة الحسابات' : 'COA Account'}
                          </th>
                          <th className="py-2.5 px-3 text-center font-semibold">
                            {isAr ? 'عدد الأصول' : 'Assets Count'}
                          </th>
                          <th className="py-2.5 px-3 text-end font-semibold">
                            {isAr ? 'إجمالي التكلفة' : 'Total Cost'}
                          </th>
                          <th className="py-2.5 px-3 text-end font-semibold">
                            {isAr ? 'مجمع الإهلاك' : 'Depreciation'}
                          </th>
                          <th className="py-2.5 px-3 text-end font-semibold">
                            {isAr ? 'صافي القيمة الدفترية' : 'Net Book Value'}
                          </th>
                          <th className="py-2.5 px-3 text-end font-semibold">
                            {isAr ? 'رصيد الحساب بالدليل' : 'Ledger Balance'}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                        {groupedByAccount.map(g => (
                          <tr key={g.accountId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">{g.label}</td>
                            <td className="py-2.5 px-3 text-center font-mono tabular-nums text-slate-700 dark:text-slate-300">
                              {g.count}
                            </td>
                            <td className="py-2.5 px-3 text-end font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                              {formatCurrency(g.cost)}
                            </td>
                            <td className="py-2.5 px-3 text-end font-mono tabular-nums text-amber-700 dark:text-amber-400">
                              {formatCurrency(g.dep)}
                            </td>
                            <td className="py-2.5 px-3 text-end font-mono tabular-nums font-bold text-indigo-600 dark:text-indigo-400">
                              {formatCurrency(g.nbv)}
                            </td>
                            <td className="py-2.5 px-3 text-end font-mono tabular-nums text-slate-600 dark:text-slate-400">
                              {formatCurrency(g.coaBalance)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Detailed Assets Table */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {isAr ? 'بيان تفاصيل كل الأصول وقيمتها' : 'Detailed Fixed Assets Schedule'}
                </h4>
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                  <table className="w-full text-xs text-start">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400">
                        <th className="py-2.5 px-3 text-start font-semibold whitespace-nowrap">
                          {isAr ? 'رمز الأصل' : 'Code'}
                        </th>
                        <th className="py-2.5 px-3 text-start font-semibold">
                          {isAr ? 'اسم الأصل وكامل التفاصيل' : 'Asset & Full Details'}
                        </th>
                        <th className="py-2.5 px-3 text-start font-semibold whitespace-nowrap">
                          {isAr ? 'الحساب المرتبط' : 'Linked Account'}
                        </th>
                        <th className="py-2.5 px-3 text-start font-semibold whitespace-nowrap">
                          {isAr ? 'تاريخ الشراء' : 'Date'}
                        </th>
                        <th className="py-2.5 px-3 text-start font-semibold whitespace-nowrap">
                          {isAr ? 'الحالة' : 'Status'}
                        </th>
                        <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">
                          {isAr ? 'قيمة الأصل' : 'Original Cost'}
                        </th>
                        <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">
                          {isAr ? 'مجمع الإهلاك' : 'Depreciation'}
                        </th>
                        <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">
                          {isAr ? 'صافي القيمة' : 'Net Book Value'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                      {filteredAssets.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-10 text-center text-slate-400">
                            {isAr ? 'لا توجد أصول مسجلة مطابقة للعرض' : 'No matching assets found'}
                          </td>
                        </tr>
                      ) : (
                        filteredAssets.map(asset => {
                          const nbv = Math.max(0, asset.purchaseCost - (asset.accumulatedDepreciation || 0));
                          const catLabel = isAr
                            ? ASSET_CATEGORY_LABELS[asset.category].ar
                            : ASSET_CATEGORY_LABELS[asset.category].en;
                          const statusLabel = isAr
                            ? ASSET_STATUS_LABELS[asset.status].ar
                            : ASSET_STATUS_LABELS[asset.status].en;
                          const cc = costCenters.find(c => c.id === asset.costCenterId);
                          const detailsLine = [
                            catLabel,
                            asset.serialNumber ? `${isAr ? 'ر.ت' : 'S/N'}: ${asset.serialNumber}` : '',
                            asset.location ? `${isAr ? 'الموقع' : 'Location'}: ${asset.location}` : '',
                            asset.custodianName ? `${isAr ? 'العهدة' : 'Custodian'}: ${asset.custodianName}` : '',
                            cc ? `${isAr ? 'مركز التكلفة' : 'CC'}: ${isAr ? cc.nameAr : cc.nameEn || cc.nameAr}` : '',
                            asset.usefulLifeYears
                              ? `${isAr ? 'العمر الإنتاجي' : 'Life'}: ${asset.usefulLifeYears} ${isAr ? 'سنوات' : 'yrs'}`
                              : ''
                          ].filter(Boolean);

                          return (
                            <tr key={asset.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 align-top">
                              <td className="py-3 px-3 font-mono font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                                {asset.assetCode}
                              </td>
                              <td className="py-3 px-3 min-w-[260px]">
                                <div className="font-bold text-slate-900 dark:text-white">{asset.name}</div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-x-1.5">
                                  {detailsLine.map((item, idx) => (
                                    <React.Fragment key={idx}>
                                      {idx > 0 && <span aria-hidden="true">·</span>}
                                      <span>{item}</span>
                                    </React.Fragment>
                                  ))}
                                </div>
                                {asset.notes && (
                                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                                    {asset.notes}
                                  </p>
                                )}
                              </td>
                              <td className="py-3 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                {getAccountLabel(asset.accountId)}
                              </td>
                              <td className="py-3 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                {asset.purchaseDate}
                              </td>
                              <td className="py-3 px-3 whitespace-nowrap">
                                <span
                                  className={`font-semibold ${
                                    asset.status === 'active'
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : asset.status === 'maintenance'
                                      ? 'text-amber-700 dark:text-amber-400'
                                      : 'text-slate-500 dark:text-slate-400'
                                  }`}
                                >
                                  {statusLabel}
                                </span>
                              </td>
                              <td className="py-3 px-3 text-end font-mono tabular-nums font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                                {formatCurrency(asset.purchaseCost)}
                              </td>
                              <td className="py-3 px-3 text-end font-mono tabular-nums text-amber-700 dark:text-amber-400 whitespace-nowrap">
                                {formatCurrency(asset.accumulatedDepreciation || 0)}
                              </td>
                              <td className="py-3 px-3 text-end font-mono tabular-nums font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                                {formatCurrency(nbv)}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                    {filteredAssets.length > 0 && (
                      <tfoot>
                        <tr className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-bold">
                          <td colSpan={5} className="py-3 px-3 text-slate-900 dark:text-white">
                            {isAr
                              ? `الإجمالي العام للأصول (${filteredAssets.length} أصل)`
                              : `Grand Total (${filteredAssets.length} assets)`}
                          </td>
                          <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                            {formatCurrency(totalCost)}
                          </td>
                          <td className="py-3 px-3 text-end font-mono tabular-nums text-amber-700 dark:text-amber-400 whitespace-nowrap">
                            {formatCurrency(totalDep)}
                          </td>
                          <td className="py-3 px-3 text-end font-mono tabular-nums text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                            {formatCurrency(totalNetValue)}
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>
            </div>
          );
        })()}

        {/* CUSTODIES REPORT */}
        {reportTab === 'custodies' && (() => {
          const uniqueCustodians = Array.from(
            new Set(periodCustodies.map(c => c.custodianName).filter(Boolean))
          ).sort((a, b) => a.localeCompare(b));

          const filteredCustodies = periodCustodies.filter(c => {
            const kind = c.custodyKind || 'cash';
            if (custodyKindFilter !== 'all' && kind !== custodyKindFilter) return false;
            if (custodyStatusFilter !== 'all' && c.status !== custodyStatusFilter) return false;
            if (custodyCustodianFilter !== 'all' && c.custodianName !== custodyCustodianFilter) return false;
            const q = custodySearch.trim().toLowerCase();
            if (!q) return true;
            return (
              c.custodyNumber.toLowerCase().includes(q) ||
              c.title.toLowerCase().includes(q) ||
              c.custodianName.toLowerCase().includes(q) ||
              (c.assetName || '').toLowerCase().includes(q) ||
              (c.assetCode || '').toLowerCase().includes(q) ||
              (c.branchName || '').toLowerCase().includes(q) ||
              (c.costCenterName || '').toLowerCase().includes(q) ||
              (c.notes || '').toLowerCase().includes(q)
            );
          });

          const cashCustodies = filteredCustodies.filter(c => (c.custodyKind || 'cash') === 'cash');
          const assetCustodies = filteredCustodies.filter(c => (c.custodyKind || 'cash') === 'asset');

          let totalCashIssued = 0;
          let totalCashSettled = 0;
          let totalCashReturned = 0;
          let totalCashRemaining = 0;

          cashCustodies.forEach(c => {
            const t = computeCustodyTotals(c);
            totalCashIssued += t.issued;
            totalCashSettled += t.settled;
            totalCashReturned += t.returned;
            totalCashRemaining += t.remaining;
          });

          const settlementPercent =
            totalCashIssued > 0 ? Math.round((totalCashSettled / totalCashIssued) * 100) : 0;

          const activeAssetCustodies = assetCustodies.filter(c => c.status !== 'closed');
          const returnedAssetCustodies = assetCustodies.filter(c => c.status === 'closed');
          const totalAssetBookValue = activeAssetCustodies.reduce((s, c) => s + (c.assetValue || 0), 0);

          const custodianSummary = Object.values(
            filteredCustodies.reduce<
              Record<
                string,
                {
                  custodianName: string;
                  cashCount: number;
                  assetCount: number;
                  activeAssetCount: number;
                  issued: number;
                  settled: number;
                  returned: number;
                  remaining: number;
                  assetValue: number;
                }
              >
            >((acc, c) => {
              const key = c.custodianName || (isAr ? 'غير محدد' : 'Unspecified');
              if (!acc[key]) {
                acc[key] = {
                  custodianName: key,
                  cashCount: 0,
                  assetCount: 0,
                  activeAssetCount: 0,
                  issued: 0,
                  settled: 0,
                  returned: 0,
                  remaining: 0,
                  assetValue: 0
                };
              }
              if ((c.custodyKind || 'cash') === 'asset') {
                acc[key].assetCount += 1;
                if (c.status !== 'closed') {
                  acc[key].activeAssetCount += 1;
                  acc[key].assetValue += c.assetValue || 0;
                }
              } else {
                const t = computeCustodyTotals(c);
                acc[key].cashCount += 1;
                acc[key].issued += t.issued;
                acc[key].settled += t.settled;
                acc[key].returned += t.returned;
                acc[key].remaining += t.remaining;
              }
              return acc;
            }, {})
          ).sort((a, b) => b.remaining + b.assetValue - (a.remaining + a.assetValue));

          const getStatusLabel = (status: string, isAsset: boolean) => {
            if (status === 'closed') {
              return isAr ? (isAsset ? 'مستردة / مغلقة' : 'مغلقة') : isAsset ? 'Returned' : 'Closed';
            }
            if (status === 'partially_settled') {
              return isAr ? 'مسواة جزئياً' : 'Partially Settled';
            }
            return isAr ? (isAsset ? 'بعهدة المستخدم' : 'مفتوحة') : isAsset ? 'Assigned' : 'Open';
          };

          return (
            <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-5">
              {/* Report Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 block">
                    {isAr ? 'تقرير العهد المالية والعينية التفصيلي' : 'Cash & Fixed Asset Custody Report'}
                  </span>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                    {isAr ? settings.name : settings.nameEn}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {isAr
                      ? 'متابعة جميع العهد المالية المنصرفة والتسويات والمرتجعات، بالإضافة إلى عهد الأصول الثابتة المسلمة للموظفين'
                      : 'Detailed tracking of cash custodies, settlements, returns, and fixed assets assigned to custodians'}{' '}
                    · {periodLabel}
                  </p>
                </div>
                <div className="text-end font-mono">
                  <span className="text-xs text-slate-400 block">{isAr ? 'تاريخ التقرير' : 'Report Date'}</span>
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {new Date().toISOString().split('T')[0]}
                  </span>
                </div>
              </div>

              {/* KPI Totals Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800">
                  <span className="text-slate-500 block">
                    {isAr ? 'إجمالي العهد المالية المنصرفة' : 'Total Cash Issued'}
                  </span>
                  <span className="text-base font-black font-mono tabular-nums text-slate-900 dark:text-white mt-1 block">
                    {formatCurrency(totalCashIssued)}
                  </span>
                  <span className="text-[11px] text-slate-500 mt-0.5 block">
                    {isAr ? `${cashCustodies.length} عهدة مالية` : `${cashCustodies.length} cash custodies`}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/50">
                  <span className="text-emerald-700 dark:text-emerald-400 block">
                    {isAr ? 'المصروفات المسواة من العهد' : 'Settled Expenses'}
                  </span>
                  <span className="text-base font-black font-mono tabular-nums text-emerald-700 dark:text-emerald-300 mt-1 block">
                    {formatCurrency(totalCashSettled)}
                  </span>
                  <span className="text-[11px] text-emerald-600/80 dark:text-emerald-400/80 mt-0.5 block">
                    {isAr ? `نسبة التسوية ${settlementPercent}%` : `${settlementPercent}% settled`}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/50">
                  <span className="text-amber-700 dark:text-amber-400 block">
                    {isAr ? 'الرصيد المفتوح المتبقي (نقدي)' : 'Open Cash Balance'}
                  </span>
                  <span className="text-base font-black font-mono tabular-nums text-amber-700 dark:text-amber-300 mt-1 block">
                    {formatCurrency(totalCashRemaining)}
                  </span>
                  <span className="text-[11px] text-amber-700/80 dark:text-amber-400/80 mt-0.5 block">
                    {isAr
                      ? `مرتجع للخزنة: ${formatCurrency(totalCashReturned)}`
                      : `Returned: ${formatCurrency(totalCashReturned)}`}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/50">
                  <span className="text-indigo-700 dark:text-indigo-300 block">
                    {isAr ? 'عهد الأصول الثابتة (العينية)' : 'Fixed Asset Custodies'}
                  </span>
                  <span className="text-base font-black font-mono tabular-nums text-indigo-700 dark:text-indigo-300 mt-1 block">
                    {isAr ? `${assetCustodies.length} عهدة أصل` : `${assetCustodies.length} assets`}
                  </span>
                  <span className="text-[11px] text-indigo-700/80 dark:text-indigo-300/80 mt-0.5 block">
                    {isAr
                      ? `${activeAssetCustodies.length} قيد الاستخدام · ${returnedAssetCustodies.length} مستردة (${formatCurrency(totalAssetBookValue)})`
                      : `${activeAssetCustodies.length} active · ${returnedAssetCustodies.length} returned`}
                  </span>
                </div>
              </div>

              {/* Filter Controls (hidden on print) */}
              <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 no-print">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={custodySearch}
                    onChange={e => setCustodySearch(e.target.value)}
                    placeholder={
                      isAr
                        ? 'بحث برقم العهدة، المسؤول، البيان، اسم الأصل أو الفرع...'
                        : 'Search custody number, custodian, asset...'
                    }
                    className="w-full ps-8 pe-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <select
                  value={custodyKindFilter}
                  onChange={e => setCustodyKindFilter(e.target.value as 'all' | 'cash' | 'asset')}
                  className="px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
                >
                  <option value="all">{isAr ? 'كل أنواع العهد' : 'All Types'}</option>
                  <option value="cash">{isAr ? 'عهد مالية' : 'Cash Custodies'}</option>
                  <option value="asset">{isAr ? 'عهد أصول ثابتة' : 'Fixed Asset Custodies'}</option>
                </select>
                <select
                  value={custodyStatusFilter}
                  onChange={e =>
                    setCustodyStatusFilter(e.target.value as 'all' | 'open' | 'partially_settled' | 'closed')
                  }
                  className="px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
                >
                  <option value="all">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
                  <option value="open">{isAr ? 'مفتوحة / قيد الاستخدام' : 'Open / Active'}</option>
                  <option value="partially_settled">{isAr ? 'مسواة جزئياً' : 'Partially Settled'}</option>
                  <option value="closed">{isAr ? 'مغلقة / مستردة' : 'Closed / Returned'}</option>
                </select>
                <select
                  value={custodyCustodianFilter}
                  onChange={e => setCustodyCustodianFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
                >
                  <option value="all">{isAr ? 'كل مسؤولي العهد' : 'All Custodians'}</option>
                  {uniqueCustodians.map(name => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Summary by Custodian */}
              {custodianSummary.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {isAr ? 'ملخص أرصدة وعهد كل مسؤول عهدة' : 'Summary by Custodian'}
                  </h4>
                  <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                    <table className="w-full text-xs text-start">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400">
                          <th className="py-2.5 px-3 text-start font-semibold">
                            {isAr ? 'مسؤول العهدة' : 'Custodian'}
                          </th>
                          <th className="py-2.5 px-3 text-center font-semibold">
                            {isAr ? 'عهد مالية' : 'Cash'}
                          </th>
                          <th className="py-2.5 px-3 text-center font-semibold">
                            {isAr ? 'عهد أصول (نشطة/كل)' : 'Assets (Active/Total)'}
                          </th>
                          <th className="py-2.5 px-3 text-end font-semibold">
                            {isAr ? 'المنصرف النقدي' : 'Issued'}
                          </th>
                          <th className="py-2.5 px-3 text-end font-semibold">
                            {isAr ? 'المسوى' : 'Settled'}
                          </th>
                          <th className="py-2.5 px-3 text-end font-semibold">
                            {isAr ? 'المرتجع للخزنة' : 'Returned'}
                          </th>
                          <th className="py-2.5 px-3 text-end font-semibold">
                            {isAr ? 'المتبقي المفتوح' : 'Remaining'}
                          </th>
                          <th className="py-2.5 px-3 text-end font-semibold">
                            {isAr ? 'قيمة الأصول بعهدته' : 'Active Asset Value'}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                        {custodianSummary.map(row => (
                          <tr key={row.custodianName} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                              {row.custodianName}
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono tabular-nums text-slate-700 dark:text-slate-300">
                              {row.cashCount}
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                              {row.activeAssetCount} / {row.assetCount}
                            </td>
                            <td className="py-2.5 px-3 text-end font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                              {formatCurrency(row.issued)}
                            </td>
                            <td className="py-2.5 px-3 text-end font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                              {formatCurrency(row.settled)}
                            </td>
                            <td className="py-2.5 px-3 text-end font-mono tabular-nums text-slate-600 dark:text-slate-400">
                              {formatCurrency(row.returned)}
                            </td>
                            <td className="py-2.5 px-3 text-end font-mono tabular-nums font-bold text-amber-700 dark:text-amber-400">
                              {formatCurrency(row.remaining)}
                            </td>
                            <td className="py-2.5 px-3 text-end font-mono tabular-nums font-semibold text-indigo-600 dark:text-indigo-400">
                              {formatCurrency(row.assetValue)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Detailed Custody Schedule Table */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {isAr ? 'بيان تفصيل العهد المالية والعينية' : 'Detailed Custodies Schedule'}
                </h4>
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                  <table className="w-full text-xs text-start">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400">
                        <th className="py-2.5 px-3 text-start font-semibold whitespace-nowrap">
                          {isAr ? 'رقم العهدة' : 'No.'}
                        </th>
                        <th className="py-2.5 px-3 text-start font-semibold whitespace-nowrap">
                          {isAr ? 'النوع' : 'Type'}
                        </th>
                        <th className="py-2.5 px-3 text-start font-semibold whitespace-nowrap">
                          {isAr ? 'مسؤول العهدة' : 'Custodian'}
                        </th>
                        <th className="py-2.5 px-3 text-start font-semibold">
                          {isAr ? 'البيان / الأصل وتفاصيله' : 'Description / Asset'}
                        </th>
                        <th className="py-2.5 px-3 text-start font-semibold whitespace-nowrap">
                          {isAr ? 'تاريخ الفتح' : 'Opened'}
                        </th>
                        <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">
                          {isAr ? 'المنصرف / القيمة' : 'Issued / Value'}
                        </th>
                        <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">
                          {isAr ? 'المسوى' : 'Settled'}
                        </th>
                        <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">
                          {isAr ? 'المرتجع / الاسترداد' : 'Returned'}
                        </th>
                        <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">
                          {isAr ? 'المتبقي الفعلي' : 'Remaining'}
                        </th>
                        <th className="py-2.5 px-3 text-start font-semibold whitespace-nowrap">
                          {isAr ? 'الحالة' : 'Status'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                      {filteredCustodies.length === 0 ? (
                        <tr>
                          <td colSpan={10} className="py-10 text-center text-slate-400">
                            {isAr ? 'لا توجد عهد مسجلة مطابقة للعرض' : 'No matching custodies found'}
                          </td>
                        </tr>
                      ) : (
                        filteredCustodies.map(c => {
                          const isAsset = (c.custodyKind || 'cash') === 'asset';
                          const totals = computeCustodyTotals(c);
                          const detailsLine = [
                            isAsset && c.assetCode ? `${c.assetCode} - ${c.assetName || ''}` : '',
                            c.branchName ? `${isAr ? 'الفرع' : 'Branch'}: ${c.branchName}` : '',
                            c.costCenterName ? `${isAr ? 'مركز التكلفة' : 'CC'}: ${c.costCenterName}` : '',
                            !isAsset && c.transactions?.length
                              ? `${c.transactions.filter(t => t.status === 'confirmed').length} ${isAr ? 'حركة مؤكدة' : 'txns'}`
                              : ''
                          ].filter(Boolean);

                          return (
                            <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 align-top">
                              <td className="py-3 px-3 font-mono font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                                {c.custodyNumber}
                              </td>
                              <td className="py-3 px-3 whitespace-nowrap">
                                <span
                                  className={`font-semibold ${
                                    isAsset
                                      ? 'text-indigo-700 dark:text-indigo-400'
                                      : 'text-emerald-700 dark:text-emerald-400'
                                  }`}
                                >
                                  {isAsset ? (isAr ? 'أصل ثابت' : 'Asset') : isAr ? 'عهدة مالية' : 'Cash'}
                                </span>
                              </td>
                              <td className="py-3 px-3 font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                {c.custodianName}
                              </td>
                              <td className="py-3 px-3 min-w-[220px]">
                                <div className="font-bold text-slate-900 dark:text-white">{c.title}</div>
                                {detailsLine.length > 0 && (
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-x-1.5">
                                    {detailsLine.map((item, idx) => (
                                      <React.Fragment key={idx}>
                                        {idx > 0 && <span aria-hidden="true">·</span>}
                                        <span>{item}</span>
                                      </React.Fragment>
                                    ))}
                                  </div>
                                )}
                                {c.notes && (
                                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">{c.notes}</p>
                                )}
                              </td>
                              <td className="py-3 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                {c.openedDate}
                              </td>
                              <td className="py-3 px-3 text-end font-mono tabular-nums font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                                {formatCurrency(isAsset ? c.assetValue || 0 : totals.issued)}
                              </td>
                              <td className="py-3 px-3 text-end font-mono tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                                {isAsset ? '—' : formatCurrency(totals.settled)}
                              </td>
                              <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                {isAsset ? c.returnedDate || '—' : formatCurrency(totals.returned)}
                              </td>
                              <td className="py-3 px-3 text-end font-mono tabular-nums font-bold text-amber-700 dark:text-amber-400 whitespace-nowrap">
                                {isAsset
                                  ? c.status === 'closed'
                                    ? isAr
                                      ? 'مسترد'
                                      : 'Returned'
                                    : formatCurrency(c.assetValue || 0)
                                  : formatCurrency(totals.remaining)}
                              </td>
                              <td className="py-3 px-3 whitespace-nowrap">
                                <span
                                  className={`font-semibold ${
                                    c.status === 'closed'
                                      ? 'text-slate-500 dark:text-slate-400'
                                      : c.status === 'partially_settled'
                                      ? 'text-amber-700 dark:text-amber-400'
                                      : 'text-emerald-700 dark:text-emerald-400'
                                  }`}
                                >
                                  {getStatusLabel(c.status, isAsset)}
                                </span>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                    {filteredCustodies.length > 0 && (
                      <tfoot>
                        <tr className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-bold">
                          <td colSpan={5} className="py-3 px-3 text-slate-900 dark:text-white">
                            {isAr
                              ? `إجمالي العهد المالية (${cashCustodies.length} مالية + ${assetCustodies.length} أصل)`
                              : `Grand Total (${cashCustodies.length} cash + ${assetCustodies.length} asset)`}
                          </td>
                          <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                            {formatCurrency(totalCashIssued)}
                          </td>
                          <td className="py-3 px-3 text-end font-mono tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                            {formatCurrency(totalCashSettled)}
                          </td>
                          <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                            {formatCurrency(totalCashReturned)}
                          </td>
                          <td className="py-3 px-3 text-end font-mono tabular-nums text-amber-700 dark:text-amber-400 whitespace-nowrap">
                            {formatCurrency(totalCashRemaining)}
                          </td>
                          <td className="py-3 px-3 text-start text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                            {activeAssetCustodies.length > 0
                              ? isAr
                                ? `+ أصول نشطة ${formatCurrency(totalAssetBookValue)}`
                                : `+ Active Assets ${formatCurrency(totalAssetBookValue)}`
                              : ''}
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
      )}
      <CustomReportsSection location="accounting" />
    </div>
  );
};
