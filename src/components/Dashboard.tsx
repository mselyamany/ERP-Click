import React from 'react';
import { useErp, NavTab } from '../context/ErpContext';
import { getDomainLabel } from '../utils/companyDomains';
import { CustomReportsSection } from './Common/CustomReportsSection';
import {
  TrendingUp,
  Wallet,
  AlertTriangle,
  Clock,
  ArrowUpRight,
  FileText,
  Package,
  ShoppingBag,
  BookOpen,
  Building2,
  GitFork,
  Boxes,
  ArrowRightLeft,
  Users,
  Landmark,
  Stethoscope
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const {
    stats,
    formatCurrency,
    invoices,
    inventory,
    receptionBookings,
    activityLogs,
    activeCompany,
    allowedCompanies,
    settings,
    setActiveTab,
    openCompaniesDirectory,
    openInvoiceModal,
    setPreviewInvoice,
    getCompanyConnections,
    hasPermission,
    isModuleEnabledForCompany,
    language
  } = useErp();

  const isAr = language === 'ar';

  const recentInvoices = invoices.filter(i => i.type === 'invoice').slice(0, 5);
  const lowStockItems = inventory.filter(i => i.type !== 'service' && i.stockQuantity <= i.minStockAlert);
  const overdueInvoices = invoices.filter(i => i.status === 'overdue');
  const connections = getCompanyConnections(activeCompany.id);

  const monthlyData = [
    { monthAr: 'أكتوبر', monthEn: 'Oct', revenue: 65000, expenses: 38000 },
    { monthAr: 'نوفمبر', monthEn: 'Nov', revenue: 78000, expenses: 42000 },
    { monthAr: 'ديسمبر', monthEn: 'Dec', revenue: 92000, expenses: 51000 },
    { monthAr: 'يناير', monthEn: 'Jan', revenue: 84000, expenses: 46000 },
    { monthAr: 'فبراير', monthEn: 'Feb', revenue: 112000, expenses: 69000 },
    { monthAr: 'مارس (الحالي)', monthEn: 'Mar (Current)', revenue: stats.totalRevenue, expenses: stats.totalExpenses }
  ];

  const maxVal = Math.max(...monthlyData.map(d => Math.max(d.revenue, d.expenses)), 120000);

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'paid':
        return <span className="text-emerald-700 dark:text-emerald-400 font-semibold text-xs">{isAr ? 'مسددة بالكامل' : 'Paid'}</span>;
      case 'partial':
        return <span className="text-amber-700 dark:text-amber-400 font-semibold text-xs">{isAr ? 'مسددة جزئياً' : 'Partial'}</span>;
      case 'overdue':
        return <span className="text-rose-700 dark:text-rose-400 font-semibold text-xs">{isAr ? 'متأخرة السداد' : 'Overdue'}</span>;
      default:
        return <span className="text-slate-600 dark:text-slate-400 font-semibold text-xs">{isAr ? 'معلقة' : 'Pending'}</span>;
    }
  };

  const shortcuts: {
    id: string;
    labelAr: string;
    labelEn: string;
    count?: number;
    icon: React.ElementType;
    visible: boolean;
    onClick: () => void;
  }[] = [
    {
      id: 'sc-new-inv',
      labelAr: 'فاتورة مبيعات جديدة',
      labelEn: 'New Sales Invoice',
      count: connections.invoices,
      icon: FileText,
      visible: isModuleEnabledForCompany('selling') && hasPermission('selling', 'create'),
      onClick: () => openInvoiceModal('invoice')
    },
    {
      id: 'sc-healthcare',
      labelAr: 'حجوزات الاستقبال والعيادات',
      labelEn: 'Reception & Clinics',
      count: receptionBookings.length,
      icon: Stethoscope,
      visible: isModuleEnabledForCompany('healthcare') && hasPermission('healthcare', 'view'),
      onClick: () => setActiveTab('healthcare')
    },
    {
      id: 'sc-buy',
      labelAr: 'فواتير المشتريات',
      labelEn: 'Purchase Bills',
      count: connections.purchaseInvoices,
      icon: ShoppingBag,
      visible: isModuleEnabledForCompany('buying') && hasPermission('buying', 'view'),
      onClick: () => setActiveTab('buying')
    },
    {
      id: 'sc-stock',
      labelAr: 'قيود وأرصدة المخزون',
      labelEn: 'Stock Entries',
      count: connections.stockEntries,
      icon: ArrowRightLeft,
      visible: isModuleEnabledForCompany('stock') && hasPermission('stock', 'view'),
      onClick: () => setActiveTab('stock')
    },
    {
      id: 'sc-jv',
      labelAr: 'القيود والمحاسبة',
      labelEn: 'Journal & GL',
      count: connections.journalEntries,
      icon: BookOpen,
      visible: isModuleEnabledForCompany('accounting') && hasPermission('accounting', 'view'),
      onClick: () => setActiveTab('accounting')
    },
    {
      id: 'sc-company',
      labelAr: 'الشركات والفروع والحسابات الافتراضية',
      labelEn: 'Companies, Branches & Defaults',
      count: allowedCompanies.length,
      icon: GitFork,
      visible: isModuleEnabledForCompany('accounting') && hasPermission('accounting', 'view'),
      onClick: () => openCompaniesDirectory(activeCompany.id)
    }
  ];

  const masterColumns: {
    titleAr: string;
    titleEn: string;
    icon: React.ElementType;
    links: { labelAr: string; labelEn: string; count: number; tab: NavTab; onClick?: () => void }[];
  }[] = [
    {
      titleAr: 'المحاسبة والمالية',
      titleEn: 'Accounting',
      icon: Landmark,
      links: [
        { labelAr: 'شجرة الحسابات', labelEn: 'Chart of Accounts', count: connections.accounts, tab: 'accounting' },
        { labelAr: 'مراكز التكلفة', labelEn: 'Cost Centers', count: connections.costCenters, tab: 'accounting' },
        { labelAr: 'قيود اليومية', labelEn: 'Journal Entries', count: connections.journalEntries, tab: 'accounting' },
        { labelAr: 'سندات القبض والصرف', labelEn: 'Payment Entries', count: connections.paymentEntries, tab: 'accounting' }
      ]
    },
    {
      titleAr: 'المبيعات والمشتريات',
      titleEn: 'Selling & Buying',
      icon: ShoppingBag,
      links: [
        { labelAr: 'العملاء', labelEn: 'Customers', count: connections.clients, tab: 'selling' },
        { labelAr: 'فواتير وعروض المبيعات', labelEn: 'Sales Invoices', count: connections.invoices, tab: 'selling' },
        { labelAr: 'الموردون', labelEn: 'Suppliers', count: connections.suppliers, tab: 'buying' },
        { labelAr: 'فواتير الشراء', labelEn: 'Purchase Invoices', count: connections.purchaseInvoices, tab: 'buying' }
      ]
    },
    {
      titleAr: 'المخزون والأصول',
      titleEn: 'Stock & Assets',
      icon: Boxes,
      links: [
        { labelAr: 'الأصناف والمنتجات', labelEn: 'Items', count: inventory.length, tab: 'stock' },
        { labelAr: 'المستودعات', labelEn: 'Warehouses', count: connections.warehouses, tab: 'stock' },
        { labelAr: 'قيود المخزون', labelEn: 'Stock Entries', count: connections.stockEntries, tab: 'stock' },
        { labelAr: 'الأصول الثابتة', labelEn: 'Fixed Assets', count: connections.fixedAssets, tab: 'accounting' }
      ]
    },
    {
      titleAr: 'الشركة والموارد',
      titleEn: 'Organization & HR',
      icon: Users,
      links: [
        { labelAr: 'الموظفون والحضور', labelEn: 'Employees', count: connections.employees, tab: 'hr' },
        { labelAr: 'حجوزات الاستقبال', labelEn: 'Healthcare Reception', count: receptionBookings.length, tab: 'healthcare' },
        { labelAr: 'المشاريع والعقود', labelEn: 'Projects', count: connections.projects, tab: 'projects' },
        {
          labelAr: 'الشركات والفروع',
          labelEn: 'Companies & Branches',
          count: allowedCompanies.length,
          tab: 'accounting',
          onClick: () => openCompaniesDirectory()
        }
      ]
    }
  ];

  return (
    <div className="space-y-6">
      {/* ERPNext Active Company Context Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {isAr ? settings.name : settings.nameEn || settings.name}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {settings.domain && <span>{getDomainLabel(settings.domain, isAr)}</span>}
              {settings.domain && <span aria-hidden="true">·</span>}
              <span className="font-mono tabular-nums">
                {isAr ? 'السنة المالية:' : 'Fiscal Year:'} {settings.fiscalYear}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {settings.currency} (%{settings.taxRate})
              </span>
            </div>
          </div>
        </div>

        {isModuleEnabledForCompany('accounting') && hasPermission('accounting', 'view') && (
          <button
            type="button"
            onClick={() => openCompaniesDirectory(activeCompany.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors shrink-0"
          >
            <span>{isAr ? 'ملف الشركة والحسابات الافتراضية' : 'Company Profile & Defaults'}</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
          </button>
        )}
      </div>

      {/* Urgent Alerts */}
      {((isModuleEnabledForCompany('selling') && overdueInvoices.length > 0) ||
        (isModuleEnabledForCompany('stock') && lowStockItems.length > 0)) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {isModuleEnabledForCompany('selling') && overdueInvoices.length > 0 && (
            <div className="flex items-center justify-between p-3.5 bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 rounded-xl text-xs">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                <div>
                  <p className="font-semibold text-rose-900 dark:text-rose-200">
                    {isAr
                      ? `يوجد ${overdueInvoices.length} فاتورة متأخرة السداد`
                      : `${overdueInvoices.length} overdue invoices require attention`}
                  </p>
                  <p className="text-rose-700 dark:text-rose-400">
                    {isAr ? 'يرجى مراجعة العملاء لتسوية المبالغ المعلقة' : 'Review receivables with accounts'}
                  </p>
                </div>
              </div>
              {isModuleEnabledForCompany('selling') && hasPermission('selling', 'view') && (
                <button
                  onClick={() => setActiveTab('selling')}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs transition-colors shrink-0"
                >
                  {isAr ? 'عرض المبيعات' : 'View Invoices'}
                </button>
              )}
            </div>
          )}

          {lowStockItems.length > 0 && isModuleEnabledForCompany('stock') && (
            <div className="flex items-center justify-between p-3.5 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-xl text-xs">
              <div className="flex items-center gap-3">
                <Package className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                <div>
                  <p className="font-semibold text-amber-900 dark:text-amber-200">
                    {isAr
                      ? `${lowStockItems.length} عناصر وصلت للحد الأدنى للمخزون`
                      : `${lowStockItems.length} products reached low stock threshold`}
                  </p>
                  <p className="text-amber-700 dark:text-amber-400">
                    {isAr ? 'قم بإصدار أوامر شراء وتوريد لتفادي النقص' : 'Issue purchase orders to avoid stockout'}
                  </p>
                </div>
              </div>
              {hasPermission('stock', 'view') && (
                <button
                  onClick={() => setActiveTab('stock')}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-medium text-xs transition-colors shrink-0"
                >
                  {isAr ? 'إدارة المخزون' : 'View Inventory'}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* ERPNext "Your Shortcuts" Section */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
          {isAr ? 'اختصاراتك السريعة (Your Shortcuts)' : 'Your Shortcuts'}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {shortcuts
            .filter(s => s.visible)
            .map(sc => {
              const Icon = sc.icon;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={sc.onClick}
                  className="flex items-center justify-between gap-2 p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 rounded-xl text-start transition-colors group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate">
                      {isAr ? sc.labelAr : sc.labelEn}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {sc.count !== undefined && (
                      <span className="font-mono text-[11px] font-semibold text-slate-400 tabular-nums">
                        {sc.count}
                      </span>
                    )}
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500" />
                  </div>
                </button>
              );
            })}
        </div>
      </div>

      {/* Primary KPI Number Cards */}
      {(isModuleEnabledForCompany('selling') ||
        isModuleEnabledForCompany('buying') ||
        isModuleEnabledForCompany('accounting')) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {isModuleEnabledForCompany('selling') && (
            <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
                <span>{isAr ? 'إجمالي المبيعات' : 'Total Revenue'}</span>
                <TrendingUp className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums font-mono">
                  {formatCurrency(stats.totalRevenue)}
                </span>
              </div>
              <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <span className="text-emerald-600 dark:text-emerald-400 font-medium tabular-nums">
                  {formatCurrency(stats.totalCollected)} {isAr ? 'محصّل فعلي' : 'collected'}
                </span>
              </div>
            </div>
          )}

          {isModuleEnabledForCompany('selling') && (
            <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
                <span>{isAr ? 'مستحقات العملاء (المدينون)' : 'Accounts Receivable'}</span>
                <Clock className="w-4 h-4 text-amber-500" />
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold tracking-tight text-amber-600 dark:text-amber-400 tabular-nums font-mono">
                  {formatCurrency(stats.outstandingReceivables)}
                </span>
              </div>
              <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <span>{isAr ? 'فواتير غير مكتملة التحصيل' : 'pending client payments'}</span>
              </div>
            </div>
          )}

          {isModuleEnabledForCompany('buying') && (
            <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
                <span>{isAr ? 'المشتريات' : 'Total Purchases'}</span>
                <ShoppingBag className="w-4 h-4 text-sky-500" />
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums font-mono">
                  {formatCurrency(stats.totalPurchases)}
                </span>
              </div>
              <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <span className="text-rose-500 font-medium tabular-nums">
                  {formatCurrency(stats.outstandingPayables)} {isAr ? 'مستحق للموردين' : 'due to vendors'}
                </span>
              </div>
            </div>
          )}

          {isModuleEnabledForCompany('accounting') && (
            <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
                <span>{isAr ? 'صافي السيولة النقدية' : 'Net Cash Position'}</span>
                <Wallet className="w-4 h-4 text-indigo-500" />
              </div>
              <div className="mt-3">
                <span
                  className={`text-2xl font-bold tracking-tight tabular-nums font-mono ${
                    stats.netProfit >= 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatCurrency(stats.netProfit)}
                </span>
              </div>
              <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <span>{isAr ? 'المحصل نقداً ناقص المصروفات' : 'Cash in minus cash out'}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ERPNext Reports & Masters Grid */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
          {isAr ? 'التقارير والسجلات الرئيسية (Reports & Masters)' : 'Reports & Masters'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {masterColumns
            .map(col => ({
              ...col,
              visibleLinks: col.links.filter(
                link => isModuleEnabledForCompany(link.tab) && hasPermission(link.tab, 'view')
              )
            }))
            .filter(col => col.visibleLinks.length > 0)
            .map(col => {
            const ColIcon = col.icon;
            return (
              <div
                key={col.titleEn}
                className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2.5"
              >
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <ColIcon className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    {isAr ? col.titleAr : col.titleEn}
                  </h4>
                </div>
                <div className="space-y-1">
                  {col.visibleLinks.map(link => (
                    <button
                      key={link.labelEn}
                      type="button"
                      onClick={() => (link.onClick ? link.onClick() : setActiveTab(link.tab))}
                      className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                    >
                      <span className="truncate">{isAr ? link.labelAr : link.labelEn}</span>
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">{link.count}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Middle Section: Financial Chart & Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'حركة التدفق المالي (المبيعات مقابل المصروفات)' : 'Revenue vs. Expenses Flow'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr ? 'مقارنة شهرية منتظمة لحساب كفاءة التشغيل' : 'Monthly financial trajectory'}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-indigo-600"></span>
                <span className="text-slate-600 dark:text-slate-300">{isAr ? 'المبيعات' : 'Revenue'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-rose-400"></span>
                <span className="text-slate-600 dark:text-slate-300">{isAr ? 'المصروفات' : 'Expenses'}</span>
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {monthlyData.map((d, index) => (
              <div key={index} className="space-y-1">
                <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 font-medium">
                  <span>{isAr ? d.monthAr : d.monthEn}</span>
                  <div className="flex gap-4 tabular-nums font-mono">
                    <span className="text-indigo-600 dark:text-indigo-400">{formatCurrency(d.revenue)}</span>
                    <span className="text-rose-500">{formatCurrency(d.expenses)}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 h-4 bg-slate-100 dark:bg-slate-800 rounded-md p-0.5 overflow-hidden">
                  <div
                    className="bg-indigo-600 rounded-xs transition-all duration-300"
                    style={{ width: `${Math.min(100, (d.revenue / maxVal) * 100)}%` }}
                  />
                  <div
                    className="bg-rose-400 rounded-xs transition-all duration-300"
                    style={{ width: `${Math.min(100, (d.expenses / maxVal) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Activity Feed */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
            {isAr ? 'سجل العمليات الأخيرة' : 'Recent Activity'}
          </h2>
          <div className="mt-3 space-y-3">
            {activityLogs.slice(0, 6).map(log => (
              <div key={log.id} className="text-xs space-y-0.5 pb-2.5 border-b border-slate-100 dark:border-slate-800/60 last:border-b-0 last:pb-0">
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{log.action}</span>
                  <span className="text-[11px] font-mono">{log.timestamp}</span>
                </div>
                <p className="text-slate-600 dark:text-slate-400 line-clamp-1">{log.details}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Section: Clickable Recent Invoices Table (No redundant Actions column) */}
      {isModuleEnabledForCompany('selling') && hasPermission('selling', 'view') && (
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'آخر فواتير المبيعات الصادرة' : 'Recent Sales Invoices'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr ? 'اضغط على أي فاتورة لفتح المعاينة والطباعة والتعديل مباشرة' : 'Click any invoice row to preview, print, or edit'}
              </p>
            </div>
            <button
              onClick={() => setActiveTab('selling')}
              className="flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700"
            >
              <span>{isAr ? 'عرض الكل' : 'View All'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'رقم الفاتورة' : 'Invoice #'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'العميل' : 'Client'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'تاريخ الاستحقاق' : 'Due Date'}</th>
                  <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الإجمالي' : 'Total'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {recentInvoices.map(inv => (
                  <tr
                    key={inv.id}
                    onClick={() => setPreviewInvoice(inv)}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-3 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                      {inv.number}
                    </td>
                    <td className="py-3 px-3 text-slate-800 dark:text-slate-200 font-medium">{inv.clientName}</td>
                    <td className="py-3 px-3 text-slate-500 dark:text-slate-400 tabular-nums">{inv.dueDate}</td>
                    <td className="py-3 px-3 text-end font-semibold font-mono text-slate-900 dark:text-white tabular-nums">
                      {formatCurrency(inv.grandTotal)}
                    </td>
                    <td className="py-3 px-3 text-center">{getStatusLabel(inv.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <CustomReportsSection location="dashboard" />
    </div>
  );
};
