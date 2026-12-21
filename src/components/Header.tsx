import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useErp, NavTab } from '../context/ErpContext';
import { ModuleIconRenderer } from '../utils/moduleIcons';
import {
  Menu,
  Home,
  Moon,
  Sun,
  Languages,
  User,
  Search,
  BookOpen,
  ShoppingBag,
  TrendingUp,
  Package,
  FolderKanban,
  UserCheck,
  CreditCard,
  BarChart3,
  ShieldCheck,
  Settings,
  ArrowRight,
  ArrowLeft,
  X,
  Building2,
  ChevronDown,
  Check,
  Target,
  LayoutGrid,
  LogOut,
  PlusCircle,
  GitFork,
  Factory,
  Handshake,
  Wrench,
  Store,
  Stethoscope,
  Maximize2,
  Minimize2,
  Bot,
  Bell,
  QrCode,
  Wallet,
  Users,
  Truck,
  Hammer,
  Monitor,
  FileSpreadsheet
} from 'lucide-react';
import { WhatsAppIcon } from './Common/WhatsAppIcon';
import { NotificationsCenter } from './NotificationsCenter';

interface HeaderProps {
  onOpenMobileMenu: () => void;
}

interface NavItem {
  id: string;
  tab: NavTab;
  titleAr: string;
  titleEn: string;
  categoryAr: string;
  categoryEn: string;
  icon: React.ElementType;
  action?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobileMenu }) => {
  const {
    activeTab,
    setActiveTab,
    setAccountingSubTab,
    setBuildSubTab,
    layoutMode,
    language,
    setLanguage,
    darkMode,
    setDarkMode,
    docTypeFullPage,
    setDocTypeFullPage,
    currentUser,
    openUserProfile,
    logout,
    roles,
    allowedCompanies,
    activeCompany,
    switchCompany,
    openCompaniesDirectory,
    systemSettings,
    hasPermission,
    isModuleEnabledForCompany,
    openInvoiceModal
  } = useErp();

  const isAr = language === 'ar';
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const tabTitles: Record<NavTab, { titleAr: string; titleEn: string }> = {
    apps: { titleAr: 'التطبيقات', titleEn: 'Applications' },
    dashboard: { titleAr: 'مساحة العمل الرئيسية', titleEn: 'Home Workspace' },
    accounting: { titleAr: 'المحاسبة والمالية', titleEn: 'Accounting' },
    selling: { titleAr: 'المبيعات والعملاء', titleEn: 'Selling' },
    pos: { titleAr: 'نقاط البيع', titleEn: 'Point of Sale' },
    buying: { titleAr: 'المشتريات والموردون', titleEn: 'Buying' },
    stock: { titleAr: 'المخزون والمستودعات', titleEn: 'Stock' },
    manufacturing: { titleAr: 'التصنيع والإنتاج', titleEn: 'Manufacturing' },
    crm: { titleAr: 'إدارة علاقات العملاء', titleEn: 'CRM' },
    maintenance: { titleAr: 'إدارة الصيانة والأعطال', titleEn: 'Maintenance' },
    healthcare: { titleAr: 'الرعاية الصحية والاستقبال', titleEn: 'Healthcare & Reception' },
    projects: { titleAr: 'المشاريع والعقود', titleEn: 'Projects' },
    hr: { titleAr: 'الموارد البشرية', titleEn: 'Human Resources' },
    payroll: { titleAr: 'الرواتب والأجور', titleEn: 'Payroll' },
    wa_pilot: { titleAr: 'مركز الرسائل (واتساب / إيميل / SMS)', titleEn: 'Messaging (WhatsApp / Email / SMS)' },
    zatca: { titleAr: 'ZATCA', titleEn: 'ZATCA' },
    ai: { titleAr: 'الذكاء الاصطناعي وتحليل البيانات', titleEn: 'AI Intelligence & Analytics' },
    users: { titleAr: 'المستخدمون والصلاحيات', titleEn: 'Users & Permissions' },
    build: { titleAr: 'استوديو البناء والتخصيص', titleEn: 'Build Studio' },
    settings: { titleAr: 'إعدادات النظام', titleEn: 'System Settings' }
  };

  const allNavItems: NavItem[] = useMemo(
    () => [
      {
        id: 'new-inv',
        tab: 'selling',
        titleAr: '+ إنشاء فاتورة مبيعات جديدة',
        titleEn: '+ New Sales Invoice',
        categoryAr: 'اختصار إنشاء سريع (Awesome Bar)',
        categoryEn: 'Quick Action',
        icon: PlusCircle,
        action: () => openInvoiceModal('invoice')
      },
      {
        id: 'new-quo',
        tab: 'selling',
        titleAr: '+ إنشاء عرض سعر جديد',
        titleEn: '+ New Quotation',
        categoryAr: 'اختصار إنشاء سريع (Awesome Bar)',
        categoryEn: 'Quick Action',
        icon: PlusCircle,
        action: () => openInvoiceModal('quote')
      },
      {
        id: 'comp-tree',
        tab: 'accounting',
        titleAr: 'الشركات والفروع والهيكل المؤسسي',
        titleEn: 'Companies, Branches & Fiscal Years',
        categoryAr: 'الشركات',
        categoryEn: 'Companies',
        icon: GitFork,
        action: () => openCompaniesDirectory()
      },
      { id: 'apps', tab: 'apps', titleAr: 'التطبيقات', titleEn: 'Applications', categoryAr: 'الواجهة الرئيسية', categoryEn: 'Launcher', icon: LayoutGrid },
      { id: 'dash', tab: 'dashboard', titleAr: 'الصفحة الرئيسية والمؤشرات', titleEn: 'Home Workspace', categoryAr: 'مساحة العمل', categoryEn: 'Workspace', icon: Home },
      {
        id: 'coa',
        tab: 'accounting',
        titleAr: 'دليل الحسابات',
        titleEn: 'Chart of Accounts Tree',
        categoryAr: 'دليل الحسابات',
        categoryEn: 'Chart of Accounts',
        icon: BookOpen,
        action: () => {
          setAccountingSubTab('coa');
          setActiveTab('accounting');
        }
      },
      {
        id: 'acc-rec',
        tab: 'accounting',
        titleAr: 'حسابات مدينة - العملاء وفواتير المبيعات وسندات القبض',
        titleEn: 'Receivables - Clients, Sales Invoices & Receipts',
        categoryAr: 'المحاسبة والمالية',
        categoryEn: 'Accounting',
        icon: Users,
        action: () => {
          setAccountingSubTab('receivables');
          setActiveTab('accounting');
        }
      },
      {
        id: 'acc-pay',
        tab: 'accounting',
        titleAr: 'حسابات دائنة - الموردين وفواتير المشتريات وسندات الصرف',
        titleEn: 'Payables - Suppliers, Purchase Bills & Payments',
        categoryAr: 'المحاسبة والمالية',
        categoryEn: 'Accounting',
        icon: Truck,
        action: () => {
          setAccountingSubTab('payables');
          setActiveTab('accounting');
        }
      },
      {
        id: 'acc-trs',
        tab: 'accounting',
        titleAr: 'الخزنة - النقدية والبنوك وكشف حساب الخزنة',
        titleEn: 'Treasury - Cashboxes, Banks & Treasury Statement',
        categoryAr: 'المحاسبة والمالية',
        categoryEn: 'Accounting',
        icon: Wallet,
        action: () => {
          setAccountingSubTab('treasury');
          setActiveTab('accounting');
        }
      },
      {
        id: 'acc-custody',
        tab: 'accounting',
        titleAr: 'العهد - صرف وتسوية وإقفال عهد الموظفين',
        titleEn: 'Custody - Petty Cash & Employee Advances',
        categoryAr: 'المحاسبة والمالية',
        categoryEn: 'Accounting',
        icon: Wallet,
        action: () => {
          setAccountingSubTab('custody');
          setActiveTab('accounting');
        }
      },
      {
        id: 'pay-in',
        tab: 'accounting',
        titleAr: 'السندات - سندات القبض والصرف والنقل الداخلي',
        titleEn: 'Vouchers - Receipts, Payments & Internal Transfers',
        categoryAr: 'السندات',
        categoryEn: 'Vouchers',
        icon: CreditCard,
        action: () => {
          setAccountingSubTab('payments');
          setActiveTab('accounting');
        }
      },
      {
        id: 'jv',
        tab: 'accounting',
        titleAr: 'قيود اليومية',
        titleEn: 'Journal Entries Ledger',
        categoryAr: 'قيود اليومية',
        categoryEn: 'Journal Entries',
        icon: BookOpen,
        action: () => {
          setAccountingSubTab('journals');
          setActiveTab('accounting');
        }
      },
      {
        id: 'acc-assets',
        tab: 'accounting',
        titleAr: 'الأصول الثابتة والإهلاك',
        titleEn: 'Fixed Assets & Depreciation',
        categoryAr: 'الأصول الثابتة',
        categoryEn: 'Fixed Assets',
        icon: BookOpen,
        action: () => {
          setAccountingSubTab('assets');
          setActiveTab('accounting');
        }
      },
      {
        id: 'cc',
        tab: 'accounting',
        titleAr: 'مراكز التكلفة والربحية',
        titleEn: 'Cost Centers',
        categoryAr: 'مراكز التكلفة',
        categoryEn: 'Cost Centers',
        icon: Target,
        action: () => {
          setAccountingSubTab('cost_centers');
          setActiveTab('accounting');
        }
      },
      { id: 'inv', tab: 'selling', titleAr: 'فواتير المبيعات', titleEn: 'Sales Invoices', categoryAr: 'المبيعات', categoryEn: 'Selling', icon: TrendingUp },
      { id: 'pos-term', tab: 'pos', titleAr: 'شاشة الكاشير ونقاط البيع', titleEn: 'POS Cashier Terminal & Shifts', categoryAr: 'نقاط البيع', categoryEn: 'Point of Sale', icon: Store },
      { id: 'crm', tab: 'selling', titleAr: 'العملاء', titleEn: 'Customers', categoryAr: 'المبيعات', categoryEn: 'Selling', icon: TrendingUp },
      { id: 'pur', tab: 'buying', titleAr: 'فواتير المشتريات', titleEn: 'Purchase Invoices', categoryAr: 'المشتريات', categoryEn: 'Buying', icon: ShoppingBag },
      { id: 'sup', tab: 'buying', titleAr: 'الموردون', titleEn: 'Suppliers', categoryAr: 'المشتريات', categoryEn: 'Buying', icon: ShoppingBag },
      { id: 'cat', tab: 'stock', titleAr: 'الأصناف والمنتجات', titleEn: 'Item Master', categoryAr: 'المخزون', categoryEn: 'Stock', icon: Package },
      { id: 'wh', tab: 'stock', titleAr: 'المستودعات وأرصدة المخزن', titleEn: 'Warehouses & Stock Balance', categoryAr: 'المخزون', categoryEn: 'Stock', icon: Package },
      { id: 'mv', tab: 'stock', titleAr: 'قيود وحركات المخزون', titleEn: 'Stock Entries', categoryAr: 'المخزون', categoryEn: 'Stock', icon: Package },
      { id: 'mfg-wo', tab: 'manufacturing', titleAr: 'أوامر التصنيع وقوائم المواد', titleEn: 'Work Orders & BOM', categoryAr: 'التصنيع', categoryEn: 'Manufacturing', icon: Factory },
      { id: 'crm-leads', tab: 'crm', titleAr: 'العملاء المحتملون والفرص البيعية', titleEn: 'Leads & Opportunities', categoryAr: 'علاقات العملاء', categoryEn: 'CRM', icon: Handshake },
      { id: 'mnt-sch', tab: 'maintenance', titleAr: 'جداول وزيارات الصيانة والأعطال', titleEn: 'Maintenance Schedules & Visits', categoryAr: 'الصيانة', categoryEn: 'Maintenance', icon: Wrench },
      { id: 'hc-rec', tab: 'healthcare', titleAr: 'حجوزات الاستقبال والعيادات والمرضى', titleEn: 'Reception Bookings & Patients', categoryAr: 'الرعاية الصحية', categoryEn: 'Healthcare', icon: Stethoscope },
      { id: 'proj', tab: 'projects', titleAr: 'المشاريع', titleEn: 'Projects', categoryAr: 'المشاريع', categoryEn: 'Projects', icon: FolderKanban },
      { id: 'cont', tab: 'projects', titleAr: 'العقود والمستخلصات', titleEn: 'Contracts & Certificates', categoryAr: 'المشاريع', categoryEn: 'Projects', icon: FolderKanban },
      { id: 'emp', tab: 'hr', titleAr: 'الموظفون والحضور', titleEn: 'Employees & Attendance', categoryAr: 'الموارد البشرية', categoryEn: 'HR', icon: UserCheck },
      { id: 'pay', tab: 'payroll', titleAr: 'الرواتب والأجور', titleEn: 'Payroll', categoryAr: 'الرواتب والأجور', categoryEn: 'Payroll', icon: CreditCard },
      {
        id: 'acc-rep',
        tab: 'accounting',
        titleAr: 'التقارير المالية والمحاسبية والأرباح والميزانية والأستاذ العام',
        titleEn: 'Financial Statements, Trial Balance & General Ledger',
        categoryAr: 'التقارير المالية',
        categoryEn: 'Financial Reports',
        icon: BarChart3,
        action: () => {
          setAccountingSubTab('reports');
          setActiveTab('accounting');
        }
      },
      { id: 'sel-rep', tab: 'selling', titleAr: 'تقارير المبيعات والتحصيل', titleEn: 'Sales Reports', categoryAr: 'التقارير', categoryEn: 'Reports', icon: BarChart3 },
      { id: 'buy-rep', tab: 'buying', titleAr: 'تقارير المشتريات والموردين', titleEn: 'Purchase Reports', categoryAr: 'التقارير', categoryEn: 'Reports', icon: BarChart3 },
      { id: 'stk-rep', tab: 'stock', titleAr: 'تقارير المخزون والنواقص والأرصدة', titleEn: 'Stock Reports', categoryAr: 'التقارير', categoryEn: 'Reports', icon: BarChart3 },
      { id: 'wa-pilot', tab: 'wa_pilot', titleAr: 'الرسائل والتواصل - واتساب وإيميل و SMS والتنبيهات التلقائية', titleEn: 'Messaging - WhatsApp, Email, SMS & Notifications', categoryAr: 'الاتصالات', categoryEn: 'Messaging', icon: WhatsAppIcon },
      { id: 'zatca-mod', tab: 'zatca', titleAr: 'ZATCA - فاتورة، شهادات CSID، QR و UBL XML', titleEn: 'ZATCA - Fatoora, CSID, QR & UBL 2.1 XML', categoryAr: 'الامتثال الضريبي', categoryEn: 'Tax & Compliance', icon: QrCode },
      { id: 'ai-module', tab: 'ai', titleAr: 'الذكاء الاصطناعي - سؤال السيستم والتقارير وتحليل البيانات', titleEn: 'AI Intelligence - System Q&A, Reports & Analytics', categoryAr: 'الذكاء الاصطناعي', categoryEn: 'AI Intelligence', icon: Bot },
      { id: 'usr', tab: 'users', titleAr: 'المستخدمون والصلاحيات', titleEn: 'Users & Permissions', categoryAr: 'الإدارة', categoryEn: 'Administration', icon: ShieldCheck },
      {
        id: 'notif-settings',
        tab: 'users',
        titleAr: 'إعدادات الإشعارات - إشعارات النظام والمستندات المفتوحة والبريد',
        titleEn: 'Notification Settings - System Alerts, Open Documents & Email',
        categoryAr: 'تفضيلات المستخدم',
        categoryEn: 'Preferences',
        icon: Bell,
        action: () => {
          if (currentUser?.id) openUserProfile(currentUser.id, 'notifications');
        }
      },
      {
        id: 'data-imp',
        tab: 'build',
        titleAr: 'نقل البيانات - استيراد وتصدير بيانات الإكسيل',
        titleEn: 'Data Transfer - Excel Import & Export',
        categoryAr: 'البناء والتخصيص',
        categoryEn: 'Build Studio',
        icon: FileSpreadsheet,
        action: () => {
          setBuildSubTab('data_transfer');
          setActiveTab('build');
        }
      },
      {
        id: 'bld-display',
        tab: 'build',
        titleAr: 'العرض والتنسيق وهوية التطبيق والخلفية والشعار والأيقونات',
        titleEn: 'Display & Formatting, App Identity, Wallpaper & Icons',
        categoryAr: 'البناء والتخصيص',
        categoryEn: 'Build Studio',
        icon: Monitor,
        action: () => {
          setBuildSubTab('display_formatting');
          setActiveTab('build');
        }
      },
      {
        id: 'bld-apps',
        tab: 'build',
        titleAr: 'التطبيقات المثبتة - تثبيت وإلغاء تثبيت الموديولات',
        titleEn: 'Installed Apps - Install & Uninstall Modules',
        categoryAr: 'البناء والتخصيص',
        categoryEn: 'Build Studio',
        icon: LayoutGrid,
        action: () => {
          setBuildSubTab('installed_apps');
          setActiveTab('build');
        }
      },
      {
        id: 'bld',
        tab: 'build',
        titleAr: 'استوديو البناء والتخصيص - التطبيقات، الطباعة، الحقول، التقارير والترجمة',
        titleEn: 'Build Studio - Apps, Print Formats, Fields, Reports & Translations',
        categoryAr: 'البناء والتخصيص',
        categoryEn: 'Build',
        icon: Hammer
      },
      { id: 'set', tab: 'settings', titleAr: 'إعدادات النظام', titleEn: 'System Settings', categoryAr: 'إعدادات النظام', categoryEn: 'System Settings', icon: Settings }
    ],
    [openInvoiceModal, openCompaniesDirectory, setAccountingSubTab, setBuildSubTab, setActiveTab, openUserProfile, currentUser?.id]
  );

  const searchResults = useMemo(() => {
    const visibleItems = allNavItems.filter(item => {
      if (item.id === 'notif-settings') return Boolean(currentUser?.id);
      if (!isModuleEnabledForCompany(item.tab)) return false;
      if (item.id === 'new-inv' || item.id === 'new-quo') return hasPermission('selling', 'create');
      return item.tab === 'dashboard' || item.tab === 'apps' || hasPermission(item.tab, 'view');
    });
    if (!searchQuery.trim()) return visibleItems.slice(0, 9);
    const q = searchQuery.toLowerCase().trim();
    return visibleItems.filter(item => {
      return (
        item.titleAr.toLowerCase().includes(q) ||
        item.titleEn.toLowerCase().includes(q) ||
        item.categoryAr.toLowerCase().includes(q) ||
        item.categoryEn.toLowerCase().includes(q) ||
        item.tab.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, allNavItems, hasPermission, isModuleEnabledForCompany]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 50);
      } else if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setIsUserMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectNav = (item: NavItem) => {
    if (item.action) {
      item.action();
    } else {
      setActiveTab(item.tab);
    }
    setIsSearchOpen(false);
    setSearchQuery('');
  };

  const currentTabInfo = tabTitles[activeTab] || tabTitles.dashboard;

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between gap-3 px-4 sm:px-6 py-2.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 transition-colors">
      {/* Left: ERPNext-Style Desk Breadcrumb */}
      <div className="flex items-center gap-2 min-w-0">
        {layoutMode === 'sidebar' && (
          <button
            onClick={onOpenMobileMenu}
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden transition-colors"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        {layoutMode === 'icons' ? (
          <button
            type="button"
            onClick={() => setActiveTab('apps')}
            title={isAr ? 'العودة إلى قائمة التطبيقات' : 'All Applications'}
            className={`px-2 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 shrink-0 text-xs font-semibold ${
              activeTab === 'apps'
                ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400'
                : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <LayoutGrid className="w-4 h-4 shrink-0" />
            {activeTab !== 'apps' && (
              <span className="hidden sm:inline whitespace-nowrap">{isAr ? 'التطبيقات' : 'Apps'}</span>
            )}
          </button>
        ) : (
          <button
            onClick={() => setActiveTab('dashboard')}
            title={isAr ? 'الصفحة الرئيسية' : 'Home'}
            className={`p-1.5 rounded-lg transition-colors flex items-center justify-center shrink-0 ${
              activeTab === 'dashboard'
                ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400'
                : 'text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Home className="w-4 h-4" />
          </button>
        )}

        <span className="text-slate-300 dark:text-slate-700 font-light select-none">/</span>

        <h1 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
          {isAr ? currentTabInfo.titleAr : currentTabInfo.titleEn}
        </h1>
      </div>

      {/* Center: Awesome Bar (Search or Command Ctrl+K) */}
      {systemSettings.enableAwesomeBar ? (
      <div className="relative flex-1 max-w-md mx-2 sm:mx-4" ref={searchContainerRef}>
        <div className="relative">
          <Search
            className={`w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 text-slate-400 ${
              isAr ? 'right-2.5' : 'left-2.5'
            }`}
          />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onFocus={() => setIsSearchOpen(true)}
            onChange={e => {
              setSearchQuery(e.target.value);
              setIsSearchOpen(true);
            }}
            placeholder={
              isAr ? 'ابحث أو انتقل لأي شاشة / إجراء (Ctrl+K)...' : 'Search modules, DocTypes or actions (Ctrl+K)...'
            }
            className={`w-full py-1.5 text-xs bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-indigo-500 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:bg-white dark:focus:bg-slate-900 transition-all ${
              isAr ? 'pr-8 pl-8' : 'pl-8 pr-8'
            }`}
          />
          {searchQuery && (
            <button
              onClick={() => {
                setSearchQuery('');
                searchInputRef.current?.focus();
              }}
              className={`absolute top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 ${
                isAr ? 'left-2' : 'right-2'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {isSearchOpen && (
          <div className="absolute top-full mt-1.5 w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-100">
            <div className="p-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400 bg-slate-50/50 dark:bg-slate-800/40">
              <span>{isAr ? 'الانتقال السريع والاختصارات' : 'Awesome Bar · Quick Jump'}</span>
              <kbd className="px-1.5 py-0.5 text-[10px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded font-mono">
                ESC
              </kbd>
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60 p-1">
              {searchResults.map(item => {
                const IconComponent = item.icon;
                const isActive = !item.action && activeTab === item.tab;
                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelectNav(item)}
                    className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`p-1.5 rounded-lg shrink-0 ${
                          isActive
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {item.action ? (
                          <IconComponent className="w-3.5 h-3.5" />
                        ) : (
                          <ModuleIconRenderer
                            moduleId={item.tab}
                            fallbackIcon={item.icon}
                            customModuleIcons={systemSettings.customModuleIcons}
                            className="w-3.5 h-3.5"
                            imageClassName="w-3.5 h-3.5 rounded-xs object-contain"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{isAr ? item.titleAr : item.titleEn}</div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {isAr ? item.categoryAr : item.categoryEn}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isAr ? (
                        <ArrowLeft className="w-3.5 h-3.5 text-slate-400" />
                      ) : (
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </div>
                  </div>
                );
              })}

              {searchResults.length === 0 && (
                <div className="p-4 text-center text-xs text-slate-400">
                  {isAr ? `لم يتم العثور على "${searchQuery}"` : `No results for "${searchQuery}"`}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      ) : (
        <div className="flex-1" />
      )}

      {/* Right: User Menu (includes Active Company under User Details) + Utilities */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* User Menu Dropdown */}
        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => setIsUserMenuOpen(prev => !prev)}
            title={isAr ? 'بيانات المستخدم والشركة النشطة' : 'User Details & Active Company'}
            className="flex items-center gap-2 py-1 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors"
          >
            <div
              className={`w-5 h-5 rounded-md ${
                currentUser?.avatarColor || 'bg-indigo-600'
              } text-white flex items-center justify-center text-[10px] font-bold shrink-0`}
            >
              {currentUser?.name ? currentUser.name.charAt(0) : <User className="w-3 h-3" />}
            </div>
            <span className="hidden md:inline text-xs font-medium text-slate-800 dark:text-slate-200 max-w-[130px] truncate">
              {currentUser?.name || (isAr ? 'مدير النظام' : 'Admin')}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </button>

          {isUserMenuOpen && (
            <div
              className={`absolute top-full mt-1.5 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden z-50 ${
                isAr ? 'left-0' : 'right-0'
              }`}
            >
              {/* User Info */}
              <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50">
                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{currentUser?.name}</div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  <span className="font-mono">@{currentUser?.username}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">
                    {(() => {
                      const r = roles.find(item => item.role === currentUser?.role);
                      return isAr ? r?.nameAr || currentUser?.role : r?.nameEn || currentUser?.role;
                    })()}
                  </span>
                </div>
              </div>

              {/* User Details Action */}
              <div className="p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    openUserProfile(currentUser.id, 'info');
                    setIsUserMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-start"
                >
                  <User className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span>{isAr ? 'بيانات المستخدم' : 'User Details'}</span>
                </button>
              </div>

              {/* Active Company & Switcher directly under User Details */}
              <div className="px-2.5 py-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {isAr ? 'الشركة' : 'Company'}
                  </span>
                  {hasPermission('accounting', 'view') && (
                    <button
                      type="button"
                      onClick={() => {
                        openCompaniesDirectory();
                        setIsUserMenuOpen(false);
                      }}
                      className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      {isAr ? 'إدارة الشركات' : 'Manage'}
                    </button>
                  )}
                </div>

                <div className="max-h-44 overflow-y-auto space-y-1">
                  {allowedCompanies.map(comp => {
                    const isSelected = comp.id === activeCompany.id;
                    return (
                      <button
                        key={comp.id}
                        type="button"
                        onClick={() => {
                          switchCompany(comp.id);
                          setIsUserMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-start transition-colors ${
                          isSelected
                            ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-200'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {comp.settings.logoUrl ? (
                            <div className="w-6 h-6 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center overflow-hidden shrink-0">
                              <img
                                src={comp.settings.logoUrl}
                                alt={comp.settings.name}
                                className="w-full h-full object-contain p-0.5"
                              />
                            </div>
                          ) : (
                            <Building2
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isSelected ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'
                              }`}
                            />
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">
                              {isAr ? comp.settings.name : comp.settings.nameEn || comp.settings.name}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono truncate">
                              {comp.settings.currency} · {comp.settings.fiscalYear}
                            </div>
                          </div>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sign Out */}
              <div className="p-1.5 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors text-start"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Notifications Center Bell */}
        <NotificationsCenter />

        {/* Full-Page DocType Toggle */}
        <button
          type="button"
          onClick={() => setDocTypeFullPage(prev => !prev)}
          className={`p-1.5 rounded-lg transition-colors ${
            docTypeFullPage
              ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title={
            isAr
              ? docTypeFullPage
                ? 'وضع فتح المستندات: صفحة كاملة (انقر للرجوع للنافذة)'
                : 'تفعيل فتح جميع المستندات في صفحة كاملة'
              : docTypeFullPage
              ? 'DocType Mode: Full Page (Click for Modal)'
              : 'Always Open DocTypes in Full Page'
          }
        >
          {docTypeFullPage ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        {/* Dark Mode Toggle */}
        <button
          onClick={() => setDarkMode(prev => !prev)}
          className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={isAr ? (darkMode ? 'تفعيل الوضع المضيء' : 'تفعيل الوضع الداكن') : darkMode ? 'Light Mode' : 'Dark Mode'}
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>

        {/* Language Toggle */}
        <button
          onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
          className="flex items-center gap-1 py-1 px-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={isAr ? 'Switch to English' : 'التحويل للعربية'}
        >
          <Languages className="w-3.5 h-3.5" />
          <span className="uppercase text-[11px]">{language === 'ar' ? 'EN' : 'عربي'}</span>
        </button>
      </div>
    </header>
  );
};
