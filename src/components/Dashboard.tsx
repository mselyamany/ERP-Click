import React, { useMemo, useState } from 'react';
import { useErp, NavTab } from '../context/ErpContext';
import { CustomReportsSection } from './Common/CustomReportsSection';
import {
  buildBankBalanceSeries,
  buildMonthlyCashFlowSeries,
  DashboardTimeframe
} from '../modules/dashboard/dashboardAnalytics';
import {
  BankBalanceChartCard,
  ProfitLossChartCard
} from '../modules/dashboard/InteractiveCharts';
import {
  AlertTriangle,
  ArrowUpLeft,
  ArrowUpRight,
  Filter,
  Package,
  Plus,
  RefreshCw
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const {
    stats,
    formatCurrency,
    invoices,
    purchaseInvoices,
    paymentEntries,
    expenses,
    clients,
    suppliers,
    inventory,
    chartOfAccounts,
    projectTasks,
    users,
    activityLogs,
    setActiveTab,
    setSellingSubTab,
    setBuyingSubTab,
    setStockSubTab,
    setAccountingSubTab,
    setProjectsSubTab,
    openInvoiceModal,
    setPreviewInvoice,
    hasPermission,
    isModuleEnabledForCompany,
    language
  } = useErp();

  const isAr = language === 'ar';
  const ShortcutArrow = isAr ? ArrowUpLeft : ArrowUpRight;

  const [timeframe, setTimeframe] = useState<DashboardTimeframe>('6m');
  const [bankInterval, setBankInterval] = useState<'monthly' | 'quarterly'>('monthly');
  const [invoiceListMode, setInvoiceListMode] = useState<'overdue' | 'unpaid'>('overdue');
  const [todoFilterMode, setTodoFilterMode] = useState<'open' | 'high'>('open');

  const lowStockItems = useMemo(
    () => inventory.filter(i => i.type !== 'service' && i.stockQuantity <= i.minStockAlert),
    [inventory]
  );
  const overdueInvoices = useMemo(
    () => invoices.filter(i => i.type === 'invoice' && i.status === 'overdue'),
    [invoices]
  );

  const unpaidInvoices = useMemo(
    () =>
      invoices.filter(
        i =>
          i.type === 'invoice' &&
          (i.status === 'overdue' ||
            i.status === 'partial' ||
            i.status === 'sent' ||
            i.status === 'submitted')
      ),
    [invoices]
  );

  const displayedInvoices = useMemo(
    () => (invoiceListMode === 'overdue' ? overdueInvoices : unpaidInvoices).slice(0, 6),
    [invoiceListMode, overdueInvoices, unpaidInvoices]
  );

  const openTodos = useMemo(() => {
    const active = projectTasks.filter(t => t.status === 'pending' || t.status === 'in_progress');
    return (todoFilterMode === 'high' ? active.filter(t => t.priority === 'high') : active).slice(
      0,
      6
    );
  }, [projectTasks, todoFilterMode]);

  const cashFlowSeries = useMemo(
    () =>
      buildMonthlyCashFlowSeries({
        invoices,
        purchaseInvoices,
        paymentEntries,
        expenses,
        timeframe
      }),
    [invoices, purchaseInvoices, paymentEntries, expenses, timeframe]
  );

  const bankSeriesData = useMemo(
    () =>
      buildBankBalanceSeries({
        paymentEntries,
        invoices,
        purchaseInvoices,
        expenses,
        chartOfAccounts,
        timeframe,
        interval: bankInterval
      }),
    [paymentEntries, invoices, purchaseInvoices, expenses, chartOfAccounts, timeframe, bankInterval]
  );

  const paymentsMadeTotal = useMemo(() => {
    const payEntriesSum = paymentEntries
      .filter(p => p.type === 'pay' && p.status !== 'draft' && p.status !== 'cancelled')
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);
    return payEntriesSum > 0 ? payEntriesSum : stats.totalPurchasesPaid + stats.totalExpenses;
  }, [paymentEntries, stats.totalPurchasesPaid, stats.totalExpenses]);

  const ordersToDeliverCount = useMemo(
    () =>
      invoices.filter(
        i => i.type === 'sales_order' && i.status !== 'cancelled' && i.status !== 'paid'
      ).length,
    [invoices]
  );

  const ordersToBillCount = useMemo(
    () =>
      invoices.filter(
        i =>
          (i.type === 'sales_order' || i.type === 'quote') &&
          i.status !== 'cancelled' &&
          i.status !== 'paid'
      ).length,
    [invoices]
  );

  const purchasesToReceiveCount = useMemo(
    () =>
      purchaseInvoices.filter(
        b => b.docType === 'purchase_order' && b.status !== 'cancelled' && b.status !== 'paid'
      ).length,
    [purchaseInvoices]
  );

  const purchasesToBillCount = useMemo(
    () =>
      purchaseInvoices.filter(
        b =>
          b.status !== 'cancelled' &&
          b.status !== 'paid' &&
          (b.docType === 'purchase_order' || (b.amountPaid || 0) < (b.grandTotal || 0))
      ).length,
    [purchaseInvoices]
  );

  const activeUsersCount = useMemo(
    () => users.filter(u => u.status === 'active').length,
    [users]
  );

  const totalAlertsCount = overdueInvoices.length + lowStockItems.length;

  const shortcuts: {
    id: string;
    labelAr: string;
    labelEn: string;
    visible: boolean;
    onClick: () => void;
  }[] = [
    {
      id: 'new-sales-inv',
      labelAr: 'فاتورة مبيعات جديدة',
      labelEn: 'New Sales Invoice',
      visible: isModuleEnabledForCompany('selling') && hasPermission('selling', 'create'),
      onClick: () => openInvoiceModal('invoice')
    },
    {
      id: 'new-purchase-inv',
      labelAr: 'فاتورة شراء جديدة',
      labelEn: 'New Purchase Invoice',
      visible: isModuleEnabledForCompany('buying') && hasPermission('buying', 'view'),
      onClick: () => {
        setBuyingSubTab('invoices');
        setActiveTab('buying');
      }
    },
    {
      id: 'new-payment-entry',
      labelAr: 'سند قبض أو دفع جديد',
      labelEn: 'New Payment Entry',
      visible: isModuleEnabledForCompany('accounting') && hasPermission('accounting', 'view'),
      onClick: () => {
        setAccountingSubTab('payments');
        setActiveTab('accounting');
      }
    },
    {
      id: 'new-journal-entry',
      labelAr: 'قيد يومية جديد',
      labelEn: 'New Journal Entry',
      visible: isModuleEnabledForCompany('accounting') && hasPermission('accounting', 'view'),
      onClick: () => {
        setAccountingSubTab('journals');
        setActiveTab('accounting');
      }
    },
    {
      id: 'new-customer',
      labelAr: 'عميل جديد',
      labelEn: 'New Customer',
      visible: isModuleEnabledForCompany('selling') && hasPermission('selling', 'view'),
      onClick: () => {
        setSellingSubTab('clients');
        setActiveTab('selling');
      }
    },
    {
      id: 'new-item',
      labelAr: 'صنف جديد',
      labelEn: 'New Item',
      visible: isModuleEnabledForCompany('stock') && hasPermission('stock', 'view'),
      onClick: () => {
        setStockSubTab('catalog');
        setActiveTab('stock');
      }
    }
  ];

  const visibleShortcuts = shortcuts.filter(s => s.visible);

  const kpiCards: {
    id: string;
    labelAr: string;
    labelEn: string;
    value: string | number;
    visible: boolean;
    onClick: () => void;
  }[] = [
    // Row 1: Financial Amounts
    {
      id: 'sales-invoiced',
      labelAr: 'فواتير المبيعات',
      labelEn: 'Sales Invoiced',
      value: formatCurrency(stats.totalRevenue),
      visible: isModuleEnabledForCompany('selling'),
      onClick: () => {
        if (hasPermission('selling', 'view')) {
          setSellingSubTab('invoices');
          setActiveTab('selling');
        }
      }
    },
    {
      id: 'payments-received',
      labelAr: 'المدفوعات المستلمة',
      labelEn: 'Payments Received',
      value: formatCurrency(stats.totalCollected),
      visible: isModuleEnabledForCompany('accounting') || isModuleEnabledForCompany('selling'),
      onClick: () => {
        if (hasPermission('accounting', 'view')) {
          setAccountingSubTab('payments');
          setActiveTab('accounting');
        }
      }
    },
    {
      id: 'purchases-billed',
      labelAr: 'فواتير المشتريات',
      labelEn: 'Purchases Billed',
      value: formatCurrency(stats.totalPurchases),
      visible: isModuleEnabledForCompany('buying'),
      onClick: () => {
        if (hasPermission('buying', 'view')) {
          setBuyingSubTab('invoices');
          setActiveTab('buying');
        }
      }
    },
    {
      id: 'payments-made',
      labelAr: 'المدفوعات الصادرة',
      labelEn: 'Payments Made',
      value: formatCurrency(paymentsMadeTotal),
      visible: isModuleEnabledForCompany('accounting') || isModuleEnabledForCompany('buying'),
      onClick: () => {
        if (hasPermission('accounting', 'view')) {
          setAccountingSubTab('payments');
          setActiveTab('accounting');
        }
      }
    },
    // Row 2: Fulfillment & Orders Counters
    {
      id: 'orders-to-deliver',
      labelAr: 'أوامر للتسليم',
      labelEn: 'Orders to Deliver',
      value: ordersToDeliverCount,
      visible: isModuleEnabledForCompany('selling'),
      onClick: () => {
        if (hasPermission('selling', 'view')) {
          setSellingSubTab('orders');
          setActiveTab('selling');
        }
      }
    },
    {
      id: 'orders-to-bill',
      labelAr: 'أوامر للفوترة',
      labelEn: 'Orders to Bill',
      value: ordersToBillCount,
      visible: isModuleEnabledForCompany('selling'),
      onClick: () => {
        if (hasPermission('selling', 'view')) {
          setSellingSubTab('orders');
          setActiveTab('selling');
        }
      }
    },
    {
      id: 'purchases-to-receive',
      labelAr: 'مشتريات للاستلام',
      labelEn: 'Purchases to Receive',
      value: purchasesToReceiveCount,
      visible: isModuleEnabledForCompany('buying'),
      onClick: () => {
        if (hasPermission('buying', 'view')) {
          setBuyingSubTab('orders');
          setActiveTab('buying');
        }
      }
    },
    {
      id: 'purchases-to-bill',
      labelAr: 'مشتريات للفوترة',
      labelEn: 'Purchases to Bill',
      value: purchasesToBillCount,
      visible: isModuleEnabledForCompany('buying'),
      onClick: () => {
        if (hasPermission('buying', 'view')) {
          setBuyingSubTab('invoices');
          setActiveTab('buying');
        }
      }
    },
    // Row 3: Masters & Stock Valuation
    {
      id: 'active-customers',
      labelAr: 'العملاء النشطون',
      labelEn: 'Active Customers',
      value: clients.length,
      visible: isModuleEnabledForCompany('selling'),
      onClick: () => {
        if (hasPermission('selling', 'view')) {
          setSellingSubTab('clients');
          setActiveTab('selling');
        }
      }
    },
    {
      id: 'active-suppliers',
      labelAr: 'الموردون النشطون',
      labelEn: 'Active Suppliers',
      value: suppliers.length,
      visible: isModuleEnabledForCompany('buying'),
      onClick: () => {
        if (hasPermission('buying', 'view')) {
          setBuyingSubTab('suppliers');
          setActiveTab('buying');
        }
      }
    },
    {
      id: 'active-items',
      labelAr: 'إجمالي الأصناف النشطة',
      labelEn: 'Total Active Items',
      value: inventory.length,
      visible: isModuleEnabledForCompany('stock'),
      onClick: () => {
        if (hasPermission('stock', 'view')) {
          setStockSubTab('catalog');
          setActiveTab('stock');
        }
      }
    },
    {
      id: 'stock-value',
      labelAr: 'إجمالي قيمة المخزون',
      labelEn: 'Total Stock Value',
      value: formatCurrency(stats.stockValuation),
      visible: isModuleEnabledForCompany('stock'),
      onClick: () => {
        if (hasPermission('stock', 'view')) {
          setStockSubTab('balance');
          setActiveTab('stock');
        }
      }
    }
  ];

  const visibleKpiCards = kpiCards.filter(c => c.visible);

  const navigateModule = (tab: NavTab) => {
    if (isModuleEnabledForCompany(tab) && hasPermission(tab, 'view')) {
      setActiveTab(tab);
    }
  };

  return (
    <div className="space-y-4">
      {/* Urgent Action Alerts (conditional: shown when overdue invoices or low stock exist) */}
      {((isModuleEnabledForCompany('selling') && overdueInvoices.length > 0) ||
        (isModuleEnabledForCompany('stock') && lowStockItems.length > 0)) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {isModuleEnabledForCompany('selling') && overdueInvoices.length > 0 && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 rounded-xl text-xs">
              <div className="flex items-center gap-3 min-w-0">
                <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold text-rose-900 dark:text-rose-200 truncate">
                    {isAr
                      ? `يوجد ${overdueInvoices.length} فاتورة متأخرة السداد`
                      : `${overdueInvoices.length} overdue sales invoices`}
                  </p>
                  <p className="text-rose-700 dark:text-rose-400 truncate">
                    {isAr
                      ? 'يرجى مراجعة العملاء لتسوية المبالغ المعلقة'
                      : 'Review customers to settle pending balances'}
                  </p>
                </div>
              </div>
              {hasPermission('selling', 'view') && (
                <button
                  type="button"
                  onClick={() => {
                    setSellingSubTab('invoices');
                    setActiveTab('selling');
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition-colors whitespace-nowrap shrink-0"
                >
                  {isAr ? 'عرض المبيعات' : 'View Sales'}
                </button>
              )}
            </div>
          )}

          {isModuleEnabledForCompany('stock') && lowStockItems.length > 0 && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-xl text-xs">
              <div className="flex items-center gap-3 min-w-0">
                <Package className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold text-amber-900 dark:text-amber-200 truncate">
                    {isAr
                      ? `${lowStockItems.length} عناصر وصلت للحد الأدنى للمخزون`
                      : `${lowStockItems.length} items reached minimum stock`}
                  </p>
                  <p className="text-amber-700 dark:text-amber-400 truncate">
                    {isAr
                      ? 'قم بإصدار أوامر شراء وتوريد لتفادي النقص'
                      : 'Issue purchase orders to avoid stockouts'}
                  </p>
                </div>
              </div>
              {hasPermission('stock', 'view') && (
                <button
                  type="button"
                  onClick={() => setActiveTab('stock')}
                  className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs transition-colors whitespace-nowrap shrink-0"
                >
                  {isAr ? 'إدارة المخزون' : 'Manage Stock'}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* 1. Top Quick Shortcut Tiles (3x2 grid) */}
      {visibleShortcuts.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleShortcuts.map(sc => (
            <button
              key={sc.id}
              type="button"
              onClick={sc.onClick}
              className="flex items-center justify-between gap-3 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors"
            >
              <span className="truncate">{isAr ? sc.labelAr : sc.labelEn}</span>
              <ShortcutArrow className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>
          ))}
        </div>
      )}

      {/* 2. Two Side-by-Side Interactive Charts: Profit & Loss + Bank Balance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        <ProfitLossChartCard
          series={cashFlowSeries}
          formatCurrency={formatCurrency}
          isAr={isAr}
          onOpenReports={() => {
            setAccountingSubTab('reports');
            navigateModule('accounting');
          }}
          onCreateInvoice={
            isModuleEnabledForCompany('selling') && hasPermission('selling', 'create')
              ? () => openInvoiceModal('invoice')
              : undefined
          }
        />

        <BankBalanceChartCard
          points={bankSeriesData.points}
          currentCashBankBalance={bankSeriesData.currentCashBankBalance}
          cashAccountCount={bankSeriesData.cashAccountCount}
          timeframe={timeframe}
          onTimeframeChange={setTimeframe}
          interval={bankInterval}
          onIntervalChange={setBankInterval}
          formatCurrency={formatCurrency}
          isAr={isAr}
          onOpenAccounts={() => {
            setAccountingSubTab('coa');
            navigateModule('accounting');
          }}
          onCreatePayment={() => {
            setAccountingSubTab('payments');
            navigateModule('accounting');
          }}
        />
      </div>

      {/* 3. 4-Column Metric Grid (12 ERPNext-style Number Cards) */}
      {visibleKpiCards.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {visibleKpiCards.map(card => (
            <button
              key={card.id}
              type="button"
              onClick={card.onClick}
              className="text-start bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-xl p-4 transition-colors"
            >
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {isAr ? card.labelAr : card.labelEn}
              </p>
              <p className="mt-2.5 text-xl font-bold tracking-tight text-slate-900 dark:text-white font-mono tabular-nums truncate">
                {card.value}
              </p>
            </button>
          ))}
        </div>
      )}

      {/* 4. Two Actionable Lists Side-by-Side: Overdue Sales Invoices + Open ToDos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        {/* Overdue Sales Invoices */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between min-h-[260px]">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {invoiceListMode === 'overdue'
                  ? isAr
                    ? 'فواتير المبيعات المتأخرة'
                    : 'Overdue Sales Invoices'
                  : isAr
                  ? 'فواتير قيد التحصيل'
                  : 'Unpaid Sales Invoices'}
              </h3>

              <div className="flex items-center gap-1.5 shrink-0">
                {isModuleEnabledForCompany('selling') && hasPermission('selling', 'create') && (
                  <button
                    type="button"
                    onClick={() => openInvoiceModal('invoice')}
                    title={isAr ? 'فاتورة جديدة' : 'New Invoice'}
                    className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 flex items-center justify-center transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setInvoiceListMode(m => (m === 'overdue' ? 'unpaid' : 'overdue'))
                  }
                  title={
                    invoiceListMode === 'overdue'
                      ? isAr
                        ? 'عرض كل الفواتير المعلقة والجزئية'
                        : 'Show all unpaid invoices'
                      : isAr
                      ? 'عرض المتأخرة فقط'
                      : 'Show overdue only'
                  }
                  className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 flex items-center justify-center transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSellingSubTab('invoices');
                    navigateModule('selling');
                  }}
                  title={isAr ? 'فتح فلاتر المبيعات' : 'Open Selling Filters'}
                  className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 flex items-center justify-center transition-colors"
                >
                  <Filter className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {displayedInvoices.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400 dark:text-slate-500">
                {isAr ? 'لا توجد بيانات...' : 'No data...'}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/70 border-t border-slate-100 dark:border-slate-800">
                {displayedInvoices.map(inv => {
                  const balance = Math.max(0, inv.grandTotal - inv.amountPaid);
                  return (
                    <button
                      key={inv.id}
                      type="button"
                      onClick={() => setPreviewInvoice(inv)}
                      className="w-full py-2.5 flex items-center justify-between gap-3 text-start hover:bg-slate-50 dark:hover:bg-slate-800/40 px-1.5 -mx-1.5 rounded-md transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono font-semibold text-slate-900 dark:text-white">
                            {inv.number}
                          </span>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                            ·
                          </span>
                          <span className="text-slate-700 dark:text-slate-300 truncate">
                            {inv.clientName}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                          {isAr ? 'الاستحقاق:' : 'Due:'} {inv.dueDate}
                        </p>
                      </div>
                      <span className="text-xs font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 shrink-0">
                        {formatCurrency(balance > 0 ? balance : inv.grandTotal)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setSellingSubTab('invoices');
              navigateModule('selling');
            }}
            className="mt-4 w-full py-2 rounded-lg bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 transition-colors"
          >
            {isAr ? 'عرض القائمة' : 'View List'}
          </button>
        </div>

        {/* Open ToDos / Project Tasks */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between min-h-[260px]">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {todoFilterMode === 'open'
                  ? isAr
                    ? 'المهام المفتوحة'
                    : 'Open ToDos'
                  : isAr
                  ? 'المهام عالية الأولوية'
                  : 'High Priority ToDos'}
              </h3>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setProjectsSubTab('tasks');
                    navigateModule('projects');
                  }}
                  title={isAr ? 'إضافة مهمة' : 'New ToDo'}
                  className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 flex items-center justify-center transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setTodoFilterMode(m => (m === 'open' ? 'high' : 'open'))}
                  title={isAr ? 'تبديل العرض' : 'Toggle filter'}
                  className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 flex items-center justify-center transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProjectsSubTab('tasks');
                    navigateModule('projects');
                  }}
                  title={isAr ? 'فتح جميع المهام' : 'Filter tasks'}
                  className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 flex items-center justify-center transition-colors"
                >
                  <Filter className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {openTodos.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400 dark:text-slate-500">
                {isAr ? 'لا توجد بيانات...' : 'No data...'}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/70 border-t border-slate-100 dark:border-slate-800">
                {openTodos.map(task => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => {
                      setProjectsSubTab('tasks');
                      navigateModule('projects');
                    }}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-start hover:bg-slate-50 dark:hover:bg-slate-800/40 px-1.5 -mx-1.5 rounded-md transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-slate-500 dark:text-slate-400">
                          {task.taskNumber}
                        </span>
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                          {task.title}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                        {task.employeeName} · {task.dueDate}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-semibold shrink-0 ${
                        task.priority === 'high'
                          ? 'text-rose-600 dark:text-rose-400'
                          : task.priority === 'medium'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {task.priority === 'high'
                        ? isAr
                          ? 'عاجل'
                          : 'High'
                        : task.priority === 'medium'
                        ? isAr
                          ? 'متوسط'
                          : 'Medium'
                        : isAr
                        ? 'عادي'
                        : 'Low'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setProjectsSubTab('tasks');
              navigateModule('projects');
            }}
            className="mt-4 w-full py-2 rounded-lg bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 transition-colors"
          >
            {isAr ? 'عرض القائمة' : 'View List'}
          </button>
        </div>
      </div>

      {/* 5. Bottom 3 Summary Cards (Users / Alerts / Activity) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => hasPermission('users', 'view') && setActiveTab('users')}
          className="text-start bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-xl p-4 transition-colors"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {isAr ? 'المستخدمون' : 'Users'}
          </p>
          <p className="mt-2.5 text-2xl font-bold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
            {users.length}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {isAr ? `${activeUsersCount} مستخدم نشط حالياً` : `${activeUsersCount} currently active`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            if (overdueInvoices.length > 0) {
              setSellingSubTab('invoices');
              navigateModule('selling');
            } else {
              navigateModule('stock');
            }
          }}
          className="text-start bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-xl p-4 transition-colors"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {isAr ? 'تنبيهات المتابعة والمخزون' : 'Open Attention Alerts'}
          </p>
          <p
            className={`mt-2.5 text-2xl font-bold font-mono tabular-nums ${
              totalAlertsCount > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {totalAlertsCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {isAr
              ? `${overdueInvoices.length} فواتير متأخرة · ${lowStockItems.length} نواقص مخزون`
              : `${overdueInvoices.length} overdue · ${lowStockItems.length} low stock`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setAccountingSubTab('journals');
            navigateModule('accounting');
          }}
          className="text-start bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-xl p-4 transition-colors"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {isAr ? 'سجل العمليات والنشاط' : 'Activity Log Entries'}
          </p>
          <p className="mt-2.5 text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
            {activityLogs.length}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {activityLogs[0]?.action || (isAr ? 'لا توجد عمليات مسجلة بعد' : 'No activity logged yet')}
          </p>
        </button>
      </div>

      <CustomReportsSection location="dashboard" />
    </div>
  );
};
