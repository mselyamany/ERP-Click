import React, { useState, useEffect } from 'react';
import {
  useErp,
  NavTab,
  AccountingSubTab,
  SellingSubTab,
  PosSubTab,
  BuyingSubTab,
  StockSubTab,
  HrSubTab,
  PayrollSubTab,
  ProjectsSubTab,
  ManufacturingSubTab,
  CrmSubTab,
  MaintenanceSubTab,
  HealthcareSubTab,
  WaPilotSubTab,
  AiSubTab,
  ZatcaSubTab,
  BuildSubTab
} from '../context/ErpContext';
import { UserPermission } from '../types/erp';
import { ModuleIconRenderer } from '../utils/moduleIcons';
import {
  LayoutDashboard,
  BookOpen,
  ShoppingBag,
  TrendingUp,
  Package,
  FolderKanban,
  UserCheck,
  CreditCard,
  Settings,
  ShieldCheck,
  Moon,
  Sun,
  Languages,
  Building2,
  LogOut,
  MousePointerClick,
  ChevronDown,
  FileSpreadsheet,
  Wallet,
  Landmark,
  Target,
  BarChart3,
  FileText,
  FileCheck2,
  ClipboardList,
  Users,
  Warehouse,
  ArrowRightLeft,
  Tags,
  ClipboardCheck,
  AlertTriangle,
  Receipt,
  CalendarCheck,
  CheckSquare,
  FileSignature,
  Factory,
  Handshake,
  Wrench,
  Layers,
  Cog,
  CalendarClock,
  Megaphone,
  UserPlus,
  Store,
  ScanBarcode,
  Clock,
  Sliders,
  Scale,
  Boxes,
  BookText,
  Stethoscope,
  Send,
  ScrollText,
  Bell,
  Bot,
  Plug,
  QrCode,
  Truck,
  Briefcase,
  Hammer,
  Printer,
  Code2,
  Palette,
  DatabaseBackup
} from 'lucide-react';
import { WhatsAppIcon } from './Common/WhatsAppIcon';

interface SidebarProps {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

interface SubMenuItem {
  id: string;
  labelAr: string;
  labelEn: string;
  icon: React.ElementType;
  permKey?: string;
  permAction?: keyof UserPermission;
}

interface NavGroup {
  groupAr: string;
  groupEn: string;
  items: {
    id: NavTab;
    labelAr: string;
    labelEn: string;
    icon: React.ElementType;
    badge?: number;
  }[];
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, setMobileOpen }) => {
  const {
    activeTab,
    setActiveTab,
    accountingSubTab,
    setAccountingSubTab,
    sellingSubTab,
    setSellingSubTab,
    posSubTab,
    setPosSubTab,
    buyingSubTab,
    setBuyingSubTab,
    stockSubTab,
    setStockSubTab,
    hrSubTab,
    setHrSubTab,
    payrollSubTab,
    setPayrollSubTab,
    projectsSubTab,
    setProjectsSubTab,
    manufacturingSubTab,
    setManufacturingSubTab,
    crmSubTab,
    setCrmSubTab,
    maintenanceSubTab,
    setMaintenanceSubTab,
    healthcareSubTab,
    setHealthcareSubTab,
    waPilotSubTab,
    setWaPilotSubTab,
    aiSubTab,
    setAiSubTab,
    zatcaSubTab,
    setZatcaSubTab,
    buildSubTab,
    setBuildSubTab,
    language,
    setLanguage,
    darkMode,
    setDarkMode,
    activeCompany,
    settings,
    systemSettings,
    allowedCompanies,
    stats,
    hasPermission,
    isModuleEnabledForCompany,
    openCompaniesDirectory,
    logout
  } = useErp();

  const isAr = language === 'ar';

  const [openMenus, setOpenMenus] = useState<Partial<Record<NavTab, boolean>>>(() => ({
    [activeTab]: true
  }));

  useEffect(() => {
    if (
      activeTab === 'accounting' ||
      activeTab === 'selling' ||
      activeTab === 'pos' ||
      activeTab === 'buying' ||
      activeTab === 'stock' ||
      activeTab === 'hr' ||
      activeTab === 'payroll' ||
      activeTab === 'projects' ||
      activeTab === 'manufacturing' ||
      activeTab === 'crm' ||
      activeTab === 'maintenance' ||
      activeTab === 'healthcare' ||
      activeTab === 'wa_pilot' ||
      activeTab === 'zatca' ||
      activeTab === 'ai' ||
      activeTab === 'build'
    ) {
      setOpenMenus(prev => ({ ...prev, [activeTab]: true }));
    }
  }, [activeTab]);

  const moduleSubMenus: Partial<Record<NavTab, SubMenuItem[]>> = {
    accounting: [
      { id: 'coa', labelAr: 'دليل الحسابات', labelEn: 'Chart of Accounts', icon: BookOpen },
      { id: 'receivables', labelAr: 'حسابات مدينة', labelEn: 'Receivables', icon: Users },
      { id: 'payables', labelAr: 'حسابات دائنة', labelEn: 'Payables', icon: Truck },
      { id: 'treasury', labelAr: 'الخزنة', labelEn: 'Treasury', icon: Wallet },
      { id: 'custody', labelAr: 'العهد', labelEn: 'Custody', icon: Briefcase },
      { id: 'payments', labelAr: 'السندات', labelEn: 'Vouchers', icon: Receipt },
      { id: 'journals', labelAr: 'قيود اليومية', labelEn: 'Journal Entries', icon: FileSpreadsheet },
      { id: 'assets', labelAr: 'الأصول الثابتة', labelEn: 'Fixed Assets', icon: Landmark },
      { id: 'reports', labelAr: 'التقارير المالية', labelEn: 'Financial Reports', icon: BarChart3, permKey: 'accounting', permAction: 'reports' },
      { id: 'cost_centers', labelAr: 'مراكز التكلفة', labelEn: 'Cost Centers', icon: Target },
      { id: 'companies', labelAr: 'الشركات', labelEn: 'Companies', icon: Building2 },
      { id: 'settings', labelAr: 'الإعدادات', labelEn: 'Settings', icon: Settings, permKey: 'accounting', permAction: 'settings' }
    ],
    selling: [
      { id: 'quotes', labelAr: 'عروض الأسعار', labelEn: 'Quotations', icon: FileCheck2 },
      { id: 'orders', labelAr: 'طلبات المبيعات', labelEn: 'Sales Orders', icon: ClipboardList },
      { id: 'invoices', labelAr: 'فواتير المبيعات', labelEn: 'Sales Invoices', icon: FileText },
      { id: 'clients', labelAr: 'العملاء', labelEn: 'Clients', icon: Users },
      { id: 'price_lists', labelAr: 'قوائم أسعار البيع', labelEn: 'Selling Price Lists', icon: Tags },
      { id: 'reports', labelAr: 'تقارير المبيعات', labelEn: 'Sales Reports', icon: BarChart3, permKey: 'selling', permAction: 'reports' },
      { id: 'settings', labelAr: 'الإعدادات', labelEn: 'Settings', icon: Settings, permKey: 'selling', permAction: 'settings' }
    ],
    pos: [
      { id: 'terminal', labelAr: 'شاشة الكاشير', labelEn: 'POS Terminal', icon: ScanBarcode },
      { id: 'invoices', labelAr: 'فواتير نقاط البيع', labelEn: 'POS Invoices', icon: Receipt },
      { id: 'sessions', labelAr: 'الورديات والإغلاق', labelEn: 'Shifts & Closing', icon: Clock },
      { id: 'profiles', labelAr: 'ملفات نقاط البيع', labelEn: 'POS Profiles', icon: Sliders, permKey: 'pos', permAction: 'settings' },
      { id: 'reports', labelAr: 'تقارير نقاط البيع', labelEn: 'POS Reports', icon: BarChart3, permKey: 'pos', permAction: 'reports' }
    ],
    buying: [
      { id: 'orders', labelAr: 'طلبات الشراء', labelEn: 'Purchase Orders', icon: ClipboardList },
      { id: 'invoices', labelAr: 'فواتير الشراء', labelEn: 'Purchase Invoices', icon: ShoppingBag },
      { id: 'suppliers', labelAr: 'الموردين', labelEn: 'Suppliers', icon: Users },
      { id: 'price_lists', labelAr: 'قوائم أسعار الشراء', labelEn: 'Buying Price Lists', icon: Tags },
      { id: 'reports', labelAr: 'تقارير المشتريات', labelEn: 'Purchase Reports', icon: BarChart3, permKey: 'buying', permAction: 'reports' },
      { id: 'settings', labelAr: 'الإعدادات', labelEn: 'Settings', icon: Settings, permKey: 'buying', permAction: 'settings' }
    ],
    stock: [
      { id: 'catalog', labelAr: 'الأصناف', labelEn: 'Items', icon: Package },
      { id: 'warehouses', labelAr: 'المستودعات', labelEn: 'Warehouses', icon: Warehouse },
      { id: 'transfers', labelAr: 'قيود وحركات المخزون', labelEn: 'Stock Entries', icon: ArrowRightLeft },
      { id: 'reconciliation', labelAr: 'جرد المخزن', labelEn: 'Stock Reconciliation', icon: Scale },
      { id: 'balance', labelAr: 'رصيد المخزون', labelEn: 'Stock Balance', icon: Boxes },
      { id: 'price_lists', labelAr: 'قوائم الأسعار', labelEn: 'Price Lists', icon: Tags },
      { id: 'reports', labelAr: 'تقارير المخزون', labelEn: 'Stock Reports', icon: BarChart3, permKey: 'stock', permAction: 'reports' },
      { id: 'settings', labelAr: 'إعدادات المخزون', labelEn: 'Stock Settings', icon: Settings, permKey: 'stock', permAction: 'settings' }
    ],
    hr: [
      { id: 'directory', labelAr: 'الموظفون', labelEn: 'Employees', icon: Users },
      { id: 'departments', labelAr: 'الأقسام', labelEn: 'Departments', icon: Building2 },
      { id: 'shifts', labelAr: 'الوراديات والدوام', labelEn: 'Work Shifts', icon: Clock },
      { id: 'categories', labelAr: 'التصنيفات', labelEn: 'Categories', icon: Tags },
      { id: 'attendance', labelAr: 'الحضور والانصراف', labelEn: 'Daily Attendance', icon: ClipboardCheck },
      { id: 'penalties', labelAr: 'الجزاءات والمكافآت', labelEn: 'Penalties & Bonuses', icon: AlertTriangle },
      { id: 'expenses', labelAr: 'مصروفات الموظف', labelEn: 'Expense Claims', icon: Receipt },
      { id: 'leaves', labelAr: 'الإجازات', labelEn: 'Leaves', icon: CalendarCheck },
      { id: 'reports', labelAr: 'تقارير الموارد البشرية', labelEn: 'HR Reports', icon: BarChart3, permKey: 'hr', permAction: 'reports' },
      { id: 'settings', labelAr: 'الإعدادات', labelEn: 'Settings', icon: Settings, permKey: 'hr', permAction: 'settings' }
    ],
    payroll: [
      { id: 'register', labelAr: 'مسير وقسائم الرواتب', labelEn: 'Payroll Register', icon: CreditCard },
      { id: 'reports', labelAr: 'تقارير الأجور', labelEn: 'Payroll Reports', icon: BarChart3, permKey: 'payroll', permAction: 'reports' },
      { id: 'settings', labelAr: 'الإعدادات', labelEn: 'Settings', icon: Settings, permKey: 'payroll', permAction: 'settings' }
    ],
    projects: [
      { id: 'projects', labelAr: 'المشاريع', labelEn: 'Projects', icon: FolderKanban },
      { id: 'tasks', labelAr: 'المهام', labelEn: 'Tasks', icon: CheckSquare },
      { id: 'task_types', labelAr: 'أنواع المهام', labelEn: 'Task Types', icon: Tags },
      { id: 'contracts', labelAr: 'العقود', labelEn: 'Contracts', icon: FileSignature },
      { id: 'certificates', labelAr: 'المستخلصات', labelEn: 'Certificates', icon: FileSpreadsheet },
      { id: 'reports', labelAr: 'تقارير المشاريع والعقود', labelEn: 'Projects Reports', icon: BarChart3, permKey: 'projects', permAction: 'reports' },
      { id: 'settings', labelAr: 'الإعدادات', labelEn: 'Settings', icon: Settings, permKey: 'projects', permAction: 'settings' }
    ],
    manufacturing: [
      { id: 'work_orders', labelAr: 'أوامر التصنيع', labelEn: 'Work Orders', icon: Factory },
      { id: 'boms', labelAr: 'قوائم المواد', labelEn: 'Bill of Materials', icon: Layers },
      { id: 'workstations', labelAr: 'محطات العمل', labelEn: 'Workstations', icon: Cog },
      { id: 'job_cards', labelAr: 'بطاقات العمل', labelEn: 'Job Cards', icon: ClipboardCheck },
      { id: 'reports', labelAr: 'تقارير التصنيع', labelEn: 'Manufacturing Reports', icon: BarChart3, permKey: 'manufacturing', permAction: 'reports' },
      { id: 'settings', labelAr: 'الإعدادات', labelEn: 'Settings', icon: Settings, permKey: 'manufacturing', permAction: 'settings' }
    ],
    crm: [
      { id: 'leads', labelAr: 'العملاء المحتملون', labelEn: 'Leads', icon: UserPlus },
      { id: 'opportunities', labelAr: 'الفرص البيعية', labelEn: 'Opportunities', icon: Target },
      { id: 'activities', labelAr: 'الأنشطة والمتابعات', labelEn: 'Activities', icon: CalendarClock },
      { id: 'campaigns', labelAr: 'الحملات التسويقية', labelEn: 'Campaigns', icon: Megaphone },
      { id: 'reports', labelAr: 'تقارير علاقات العملاء', labelEn: 'CRM Reports', icon: BarChart3, permKey: 'crm', permAction: 'reports' },
      { id: 'settings', labelAr: 'الإعدادات', labelEn: 'Settings', icon: Settings, permKey: 'crm', permAction: 'settings' }
    ],
    maintenance: [
      { id: 'schedules', labelAr: 'جداول الصيانة', labelEn: 'Schedules', icon: CalendarClock },
      { id: 'visits', labelAr: 'زيارات الصيانة', labelEn: 'Maintenance Visits', icon: Wrench },
      { id: 'issues', labelAr: 'بلاغات الأعطال والضمان', labelEn: 'Issue Tickets', icon: AlertTriangle },
      { id: 'reports', labelAr: 'تقارير الصيانة', labelEn: 'Maintenance Reports', icon: BarChart3, permKey: 'maintenance', permAction: 'reports' },
      { id: 'settings', labelAr: 'الإعدادات', labelEn: 'Settings', icon: Settings, permKey: 'maintenance', permAction: 'settings' }
    ],
    healthcare: [
      { id: 'reception', labelAr: 'حجوزات الاستقبال', labelEn: 'Reception Bookings', icon: CalendarCheck, permKey: 'healthcare', permAction: 'view' },
      { id: 'patients', labelAr: 'المرضى', labelEn: 'Patients', icon: Users, permKey: 'healthcare', permAction: 'view' },
      { id: 'practitioners', labelAr: 'الأطباء', labelEn: 'Doctors', icon: Stethoscope, permKey: 'healthcare', permAction: 'view' },
      { id: 'services_setup', labelAr: 'الخدمات والوحدات', labelEn: 'Services & Units', icon: Sliders, permKey: 'healthcare', permAction: 'view' },
      { id: 'reports', labelAr: 'تقارير الرعاية الصحية', labelEn: 'Healthcare Reports', icon: BarChart3, permKey: 'healthcare', permAction: 'reports' },
      { id: 'settings', labelAr: 'إعدادات الاستقبال', labelEn: 'Reception Settings', icon: Settings, permKey: 'healthcare', permAction: 'settings' }
    ],
    wa_pilot: [
      { id: 'inbox', labelAr: 'الإرسال السريع والوارد', labelEn: 'Quick Send & Inbox', icon: Send },
      { id: 'campaigns', labelAr: 'الحملات والبث الجماعي', labelEn: 'Campaigns & Broadcast', icon: Megaphone },
      { id: 'otp', labelAr: 'التحقق والدخول (OTP)', labelEn: 'OTP Configuration', icon: ShieldCheck, permKey: 'wa_pilot', permAction: 'settings' },
      { id: 'logs', labelAr: 'سجل الرسائل', labelEn: 'Message Logs', icon: ScrollText },
      { id: 'notifications', labelAr: 'الإشعارات التلقائية', labelEn: 'Notifications', icon: Bell },
      { id: 'doc_controls', labelAr: 'الظهور والأتمتة (DocTypes)', labelEn: 'Visibility & Auto', icon: Sliders, permKey: 'wa_pilot', permAction: 'settings' },
      { id: 'settings', labelAr: 'الإعدادات والربط', labelEn: 'Settings & Webhook', icon: Settings, permKey: 'wa_pilot', permAction: 'settings' }
    ],
    ai: [
      { id: 'assistant', labelAr: 'المساعد وتحليل البيانات', labelEn: 'AI Analyst & Chat', icon: Bot, permKey: 'ai', permAction: 'view' },
      { id: 'reports', labelAr: 'التقارير الذكية', labelEn: 'Smart Reports', icon: BarChart3, permKey: 'ai', permAction: 'reports' },
      { id: 'providers', labelAr: 'ربط المزودين', labelEn: 'Providers', icon: Plug, permKey: 'ai', permAction: 'settings' }
    ],
    zatca: [
      { id: 'dashboard', labelAr: 'نظرة عامة', labelEn: 'Overview', icon: LayoutDashboard, permKey: 'zatca', permAction: 'view' },
      { id: 'invoices', labelAr: 'الفواتير والاعتماد', labelEn: 'Invoices & Queue', icon: FileCheck2, permKey: 'zatca', permAction: 'view' },
      { id: 'setup', labelAr: 'الإعداد وشهادات CSID', labelEn: 'Onboarding & Setup', icon: Cog, permKey: 'zatca', permAction: 'settings' },
      { id: 'logs', labelAr: 'سجل عمليات Fatoora', labelEn: 'Fatoora Logs', icon: ScrollText, permKey: 'zatca', permAction: 'view' },
      { id: 'reports', labelAr: 'تقرير المطابقة الضريبية', labelEn: 'ZATCA vs ERP Report', icon: BarChart3, permKey: 'zatca', permAction: 'reports' }
    ],
    build: [
      { id: 'installed_apps', labelAr: 'التطبيقات المثبتة', labelEn: 'Installed Apps', icon: Boxes },
      { id: 'print_formats', labelAr: 'قوالب الطباعة', labelEn: 'Print Formats', icon: Printer },
      { id: 'doctypes', labelAr: 'تخصيص الحقول والنماذج', labelEn: 'DocTypes & Fields', icon: Sliders },
      { id: 'reports', labelAr: 'منشئ التقارير المخصصة', labelEn: 'Custom Reports', icon: BarChart3 },
      { id: 'scripts', labelAr: 'أتمتة وقواعد الخلفية', labelEn: 'Backend Scripts', icon: Code2 },
      { id: 'translations', labelAr: 'الترجمة والمصطلحات', labelEn: 'Translations', icon: Languages },
      { id: 'display_formatting', labelAr: 'المظهر والأيقونات والخلفية', labelEn: 'Display & Theme', icon: Palette },
      { id: 'data_transfer', labelAr: 'استيراد وتصدير البيانات', labelEn: 'Data Import & Export', icon: DatabaseBackup }
    ]
  };

  const getCurrentSubTabFor = (tabId: NavTab): string | undefined => {
    switch (tabId) {
      case 'accounting':
        if (accountingSubTab === 'payment_methods') return 'treasury';
        if (accountingSubTab === 'ledger') return 'journals';
        if (accountingSubTab === 'general_ledger') return 'reports';
        return accountingSubTab;
      case 'selling':
        return sellingSubTab;
      case 'pos':
        return posSubTab;
      case 'buying':
        return buyingSubTab;
      case 'stock':
        return stockSubTab;
      case 'hr':
        return hrSubTab;
      case 'payroll':
        return payrollSubTab;
      case 'projects':
        return projectsSubTab;
      case 'manufacturing':
        return manufacturingSubTab;
      case 'crm':
        return crmSubTab;
      case 'maintenance':
        return maintenanceSubTab;
      case 'healthcare':
        return healthcareSubTab;
      case 'wa_pilot':
        return waPilotSubTab;
      case 'ai':
        return aiSubTab;
      case 'zatca':
        return zatcaSubTab;
      case 'build':
        return buildSubTab;
      default:
        return undefined;
    }
  };

  const handleSelectSubTab = (tabId: NavTab, subId: string) => {
    switch (tabId) {
      case 'accounting':
        setAccountingSubTab(subId as AccountingSubTab);
        break;
      case 'selling':
        setSellingSubTab(subId as SellingSubTab);
        break;
      case 'pos':
        setPosSubTab(subId as PosSubTab);
        break;
      case 'buying':
        setBuyingSubTab(subId as BuyingSubTab);
        break;
      case 'stock':
        setStockSubTab(subId as StockSubTab);
        break;
      case 'hr':
        setHrSubTab(subId as HrSubTab);
        break;
      case 'payroll':
        setPayrollSubTab(subId as PayrollSubTab);
        break;
      case 'projects':
        setProjectsSubTab(subId as ProjectsSubTab);
        break;
      case 'manufacturing':
        setManufacturingSubTab(subId as ManufacturingSubTab);
        break;
      case 'crm':
        setCrmSubTab(subId as CrmSubTab);
        break;
      case 'maintenance':
        setMaintenanceSubTab(subId as MaintenanceSubTab);
        break;
      case 'healthcare':
        setHealthcareSubTab(subId as HealthcareSubTab);
        break;
      case 'wa_pilot':
        setWaPilotSubTab(subId as WaPilotSubTab);
        break;
      case 'ai':
        setAiSubTab(subId as AiSubTab);
        break;
      case 'zatca':
        setZatcaSubTab(subId as ZatcaSubTab);
        break;
      case 'build':
        setBuildSubTab(subId as BuildSubTab);
        break;
    }
    setActiveTab(tabId);
    setOpenMenus(prev => ({ ...prev, [tabId]: true }));
    setMobileOpen(false);
  };

  const navGroups: NavGroup[] = [
    {
      groupAr: 'مساحة العمل',
      groupEn: 'Workspace',
      items: [
        {
          id: 'dashboard',
          labelAr: 'الصفحة الرئيسية',
          labelEn: 'Home',
          icon: LayoutDashboard
        }
      ]
    },
    {
      groupAr: 'المالية والمعاملات',
      groupEn: 'Financials & Trade',
      items: [
        {
          id: 'accounting',
          labelAr: 'المحاسبة والمالية',
          labelEn: 'Accounting',
          icon: BookOpen
        },
        {
          id: 'selling',
          labelAr: 'المبيعات',
          labelEn: 'Selling',
          icon: TrendingUp
        },
        {
          id: 'pos',
          labelAr: 'نقاط البيع',
          labelEn: 'Point of Sale',
          icon: Store
        },
        {
          id: 'zatca',
          labelAr: 'ZATCA',
          labelEn: 'ZATCA',
          icon: QrCode
        },
        {
          id: 'buying',
          labelAr: 'المشتريات',
          labelEn: 'Buying',
          icon: ShoppingBag
        },
        {
          id: 'crm',
          labelAr: 'إدارة علاقات العملاء',
          labelEn: 'CRM',
          icon: Handshake
        },
        {
          id: 'stock',
          labelAr: 'المخزون',
          labelEn: 'Stock',
          icon: Package,
          badge: systemSettings.globalLowStockAlerts && stats.lowStockCount > 0 ? stats.lowStockCount : undefined
        },
        {
          id: 'manufacturing',
          labelAr: 'التصنيع',
          labelEn: 'Manufacturing',
          icon: Factory
        }
      ]
    },
    {
      groupAr: 'الموارد والمشاريع',
      groupEn: 'People & Projects',
      items: [
        {
          id: 'hr',
          labelAr: 'الموارد البشرية',
          labelEn: 'Human Resources',
          icon: UserCheck
        },
        {
          id: 'payroll',
          labelAr: 'الرواتب والأجور',
          labelEn: 'Payroll',
          icon: CreditCard
        },
        {
          id: 'projects',
          labelAr: 'المشاريع',
          labelEn: 'Projects',
          icon: FolderKanban,
          badge: stats.activeProjectsCount > 0 ? stats.activeProjectsCount : undefined
        },
        {
          id: 'maintenance',
          labelAr: 'الصيانة',
          labelEn: 'Maintenance',
          icon: Wrench
        },
        {
          id: 'healthcare',
          labelAr: 'الرعاية الصحية والاستقبال',
          labelEn: 'Healthcare & Reception',
          icon: Stethoscope
        }
      ]
    },
    {
      groupAr: 'النظام والإدارة',
      groupEn: 'System & Admin',
      items: [
        {
          id: 'wa_pilot',
          labelAr: 'الرسائل والتواصل',
          labelEn: 'Messaging Center',
          icon: WhatsAppIcon
        },
        {
          id: 'ai',
          labelAr: 'الذكاء الاصطناعي',
          labelEn: 'AI Intelligence',
          icon: Bot
        },
        {
          id: 'users',
          labelAr: 'المستخدمون',
          labelEn: 'Users & Roles',
          icon: ShieldCheck
        },
        {
          id: 'build',
          labelAr: 'البناء والتخصيص',
          labelEn: 'Build Studio',
          icon: Hammer
        },
        {
          id: 'settings',
          labelAr: 'إعدادات النظام',
          labelEn: 'System Settings',
          icon: Settings
        }
      ]
    }
  ];

  const handleNavClick = (tabId: NavTab) => {
    const hasSubMenu = Boolean(moduleSubMenus[tabId]);
    if (hasSubMenu) {
      if (activeTab !== tabId) {
        setActiveTab(tabId);
        setOpenMenus(prev => ({ ...prev, [tabId]: true }));
      } else {
        setOpenMenus(prev => ({ ...prev, [tabId]: !prev[tabId] }));
      }
      return;
    }
    setActiveTab(tabId);
    setMobileOpen(false);
  };

  return (
    <>
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 z-50 flex flex-col w-64 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-e border-slate-200 dark:border-slate-800 transition-transform duration-200 lg:translate-x-0 ${
          isAr ? 'right-0' : 'left-0'
        } ${
          mobileOpen
            ? 'translate-x-0'
            : isAr
            ? 'translate-x-full lg:translate-x-0'
            : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            {systemSettings.systemLogoUrl && systemSettings.showLogoInSidebar !== false ? (
              <div
                className={`flex items-center justify-center shrink-0 overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs ${
                  systemSettings.systemLogoSize === 'lg'
                    ? 'w-11 h-11'
                    : systemSettings.systemLogoSize === 'sm'
                    ? 'w-7 h-7'
                    : 'w-9 h-9'
                } ${systemSettings.systemLogoRounded === false ? 'rounded-md' : 'rounded-xl'}`}
              >
                <img
                  src={systemSettings.systemLogoUrl}
                  alt={systemSettings.appName || 'ERP'}
                  className={`w-full h-full ${
                    systemSettings.systemLogoFit === 'cover' ? 'object-cover' : 'object-contain p-0.5'
                  }`}
                />
              </div>
            ) : (
              <div
                className={`flex items-center justify-center bg-indigo-600 text-white shadow-xs shrink-0 ${
                  systemSettings.systemLogoSize === 'lg'
                    ? 'w-10 h-10'
                    : systemSettings.systemLogoSize === 'sm'
                    ? 'w-7 h-7'
                    : 'w-8 h-8'
                } ${systemSettings.systemLogoRounded === false ? 'rounded-md' : 'rounded-lg'}`}
              >
                <MousePointerClick className="w-4 h-4" />
              </div>
            )}
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white truncate">
                {systemSettings.appName || 'ERP Click'}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {isAr
                  ? systemSettings.appSubtitleAr || 'إدارة الشركات والمؤسسات'
                  : systemSettings.appSubtitleEn || 'Enterprise Resource Desk'}
              </span>
            </div>
          </div>
        </div>

        {/* Workspaces Navigation */}
        <nav className="flex-1 px-3 py-3 space-y-4 overflow-y-auto">
          {navGroups.map(group => {
            const visibleItems = group.items.filter(
              item =>
                item.id === 'dashboard' ||
                (isModuleEnabledForCompany(item.id) && hasPermission(item.id, 'view'))
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.groupEn} className="space-y-1">
                <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {isAr ? group.groupAr : group.groupEn}
                </div>

                {visibleItems.map(item => {
                  const subItems = moduleSubMenus[item.id];
                  const isMenuOpen = Boolean(openMenus[item.id]);
                  const isActive = activeTab === item.id;
                  const currentSub = isActive ? getCurrentSubTabFor(item.id) : undefined;
                  const itemLabel = isAr ? item.labelAr : item.labelEn;

                  return (
                    <div key={item.id} className="space-y-1">
                      <button
                        type="button"
                        onClick={() => handleNavClick(item.id)}
                        aria-expanded={subItems ? isMenuOpen : undefined}
                        className={`group w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                          isActive
                            ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ModuleIconRenderer
                            moduleId={item.id}
                            fallbackIcon={item.icon}
                            customModuleIcons={systemSettings.customModuleIcons}
                            className={`w-4 h-4 shrink-0 ${
                              isActive
                                ? 'text-indigo-600 dark:text-indigo-400'
                                : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300'
                            }`}
                            imageClassName="w-4 h-4 rounded-sm object-contain shrink-0"
                          />
                          <span className="truncate">{itemLabel}</span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {item.badge !== undefined && (
                            <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                              {item.badge}
                            </span>
                          )}
                          {subItems && (
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform duration-150 ${
                                isActive
                                  ? 'text-indigo-600 dark:text-indigo-400'
                                  : 'text-slate-400 dark:text-slate-500'
                              } ${
                                isMenuOpen
                                  ? 'rotate-0'
                                  : isAr
                                  ? 'rotate-90'
                                  : '-rotate-90'
                              }`}
                            />
                          )}
                        </div>
                      </button>

                      {/* Sub-Tabs List */}
                      {subItems && isMenuOpen && (
                        <div className="ms-3.5 ps-2.5 border-s border-slate-200 dark:border-slate-800 space-y-0.5 py-0.5">
                          {subItems
                            .filter(
                              sub =>
                                !sub.permKey || hasPermission(sub.permKey, sub.permAction || 'view')
                            )
                            .map(sub => {
                              const SubIcon = sub.icon;
                              const isSubActive = isActive && currentSub === sub.id;
                              return (
                                <button
                                  key={`${item.id}-${sub.id}`}
                                  type="button"
                                  onClick={() => handleSelectSubTab(item.id, sub.id)}
                                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[11px] transition-colors ${
                                    isSubActive
                                      ? 'bg-indigo-600 text-white font-semibold'
                                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                                  }`}
                                >
                                  <SubIcon
                                    className={`w-3.5 h-3.5 shrink-0 ${
                                      isSubActive ? 'text-white' : 'text-slate-400 dark:text-slate-500'
                                    }`}
                                  />
                                  <span className="truncate">
                                    {isAr ? sub.labelAr : sub.labelEn}
                                  </span>
                                </button>
                              );
                            })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Bottom Active Company Context & Utilities */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <button
            type="button"
            onClick={() => {
              if (isModuleEnabledForCompany('accounting') && hasPermission('accounting', 'view')) {
                openCompaniesDirectory(activeCompany.id);
                setMobileOpen(false);
              }
            }}
            className={`w-full text-start px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300 space-y-1.5 transition-colors ${
              isModuleEnabledForCompany('accounting') && hasPermission('accounting', 'view')
                ? 'hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-slate-100/80 dark:hover:bg-slate-800 cursor-pointer'
                : 'cursor-default'
            }`}
          >
            <div className="flex items-center justify-between gap-1.5 pb-1.5 border-b border-slate-200/80 dark:border-slate-700/80">
              <div className="flex items-center gap-2 min-w-0">
                {settings.logoUrl ? (
                  <div className="w-6 h-6 rounded-md border border-slate-200 dark:border-slate-700 bg-white flex items-center justify-center overflow-hidden shrink-0">
                    <img
                      src={settings.logoUrl}
                      alt={settings.name}
                      className="w-full h-full object-contain p-0.5"
                    />
                  </div>
                ) : (
                  <Building2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                )}
                <span className="font-bold text-slate-900 dark:text-white truncate">
                  {isAr ? settings.name : settings.nameEn || settings.name}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
              <span>
                {settings.currency} · %{settings.taxRate}
              </span>
              <span>
                {isAr ? 'سنة' : 'FY'} {settings.fiscalYear}
                {allowedCompanies.length > 1 ? ` · ${allowedCompanies.length}` : ''}
              </span>
            </div>
          </button>

          <div className="flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={() => setLanguage(isAr ? 'en' : 'ar')}
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              title={isAr ? 'Switch to English' : 'التبديل للعربية'}
            >
              <Languages className="w-3.5 h-3.5 shrink-0" />
              <span>{isAr ? 'English' : 'عربي'}</span>
            </button>

            <button
              type="button"
              onClick={() => setDarkMode(prev => !prev)}
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              title={darkMode ? (isAr ? 'الوضع النهاري' : 'Light Mode') : isAr ? 'الوضع الليلي' : 'Dark Mode'}
            >
              {darkMode ? <Sun className="w-3.5 h-3.5 shrink-0" /> : <Moon className="w-3.5 h-3.5 shrink-0" />}
              <span>{darkMode ? (isAr ? 'نهاري' : 'Light') : isAr ? 'ليلي' : 'Dark'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              logout();
            }}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/60 border border-rose-200/80 dark:border-rose-900/50 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>
    </>
  );
};
