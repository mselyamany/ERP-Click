import { CompanySettings } from '../types/erp';

export type CompanyDomainModuleKey =
  | 'selling'
  | 'pos'
  | 'buying'
  | 'stock'
  | 'manufacturing'
  | 'projects'
  | 'crm'
  | 'maintenance'
  | 'healthcare';

export interface SelectableModuleMeta {
  id: CompanyDomainModuleKey;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
}

export interface InstallableModuleCatalogItem {
  id: string;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  category: 'core' | 'operations' | 'hr_services' | 'integrations';
  isDefaultInstalled: boolean;
  tileClass: string;
  featuresAr: string[];
  featuresEn: string[];
}

export interface CompanyDomainDefinition {
  value: string;
  ar: string;
  en: string;
  descAr: string;
  descEn: string;
  defaultModules: CompanyDomainModuleKey[];
}

/** System shell & customization views that always stay accessible */
export const ALWAYS_PINNED_SYSTEM_MODULES: readonly string[] = [
  'apps',
  'dashboard',
  'build'
];

/** Default installed ERP modules on fresh setup or reset */
export const DEFAULT_INSTALLED_MODULES: readonly string[] = [
  'accounting',
  'selling',
  'buying',
  'stock',
  'users',
  'settings'
];

export const CORE_MODULE_KEYS: readonly string[] = [
  'apps',
  'dashboard',
  'accounting',
  'wa_pilot',
  'zatca',
  'ai',
  'hr',
  'payroll',
  'users',
  'build',
  'settings'
];

export const ALL_DOMAIN_MODULE_KEYS: readonly CompanyDomainModuleKey[] = [
  'selling',
  'pos',
  'buying',
  'stock',
  'manufacturing',
  'projects',
  'crm',
  'maintenance',
  'healthcare'
];

export const INSTALLABLE_MODULES_CATALOG: InstallableModuleCatalogItem[] = [
  {
    id: 'accounting',
    labelAr: 'المحاسبة العامة',
    labelEn: 'Accounting & Finance',
    descAr: 'دليل الحسابات، القيود اليومية، السندات، مراكز التكلفة، الأصول والشركات',
    descEn: 'Chart of Accounts, Journal Entries, Vouchers, Cost Centers & Assets',
    category: 'core',
    isDefaultInstalled: true,
    tileClass: 'bg-emerald-600 text-white',
    featuresAr: ['دليل الحسابات', 'قيود اليومية', 'سندات القبض والصرف', 'الأصول والتقارير المالية'],
    featuresEn: ['Chart of Accounts', 'Journal Entries', 'Payment Vouchers', 'Financial Reports']
  },
  {
    id: 'selling',
    labelAr: 'المبيعات',
    labelEn: 'Sales & Customers',
    descAr: 'عروض الأسعار، طلبات البيع، فواتير المبيعات، العملاء وقوائم الأسعار',
    descEn: 'Quotations, Sales Orders, Invoices, Customers & Price Lists',
    category: 'core',
    isDefaultInstalled: true,
    tileClass: 'bg-blue-600 text-white',
    featuresAr: ['عروض الأسعار', 'طلبات وفواتير البيع', 'سجل العملاء', 'تقارير المبيعات'],
    featuresEn: ['Quotations', 'Sales Orders & Invoices', 'Customer Directory', 'Sales Reports']
  },
  {
    id: 'buying',
    labelAr: 'المشتريات',
    labelEn: 'Buying & Suppliers',
    descAr: 'طلبات الشراء، فواتير المشتريات، الموردون وقوائم أسعار الشراء',
    descEn: 'Purchase Orders, Purchase Bills, Suppliers & Buying Price Lists',
    category: 'core',
    isDefaultInstalled: true,
    tileClass: 'bg-amber-600 text-white',
    featuresAr: ['طلبات الشراء', 'فواتير الموردين', 'إدارة الموردين', 'تقارير المشتريات'],
    featuresEn: ['Purchase Orders', 'Purchase Bills', 'Supplier Directory', 'Buying Reports']
  },
  {
    id: 'stock',
    labelAr: 'المخازن',
    labelEn: 'Stock & Warehouses',
    descAr: 'الأصناف، المستودعات، حركات الصرف والإضافة والتحويل والجرد المخزني',
    descEn: 'Items, Warehouses, Stock Entries, Reconciliation & Stock Balance',
    category: 'core',
    isDefaultInstalled: true,
    tileClass: 'bg-teal-600 text-white',
    featuresAr: ['دليل الأصناف', 'المستودعات', 'قيود وحركات المخزون', 'الجرد والتقييم'],
    featuresEn: ['Items Master', 'Warehouses', 'Stock Entries', 'Reconciliation & Valuation']
  },
  {
    id: 'users',
    labelAr: 'المستخدمين',
    labelEn: 'Users & Permissions',
    descAr: 'حسابات المستخدمين، الأدوار الوظيفية ومصفوفة الصلاحيات التفصيلية',
    descEn: 'User accounts, roles, company/branch access and granular permissions',
    category: 'core',
    isDefaultInstalled: true,
    tileClass: 'bg-slate-700 text-white',
    featuresAr: ['دليل المستخدمين', 'الأدوار والصلاحيات', 'صلاحيات الشركات والفروع', 'تقارير النشاط'],
    featuresEn: ['User Directory', 'Roles & Matrix', 'Company/Branch Scope', 'Access Reports']
  },
  {
    id: 'settings',
    labelAr: 'إعدادات النظام',
    labelEn: 'System Settings',
    descAr: 'التنسيقات العامة، الأمان، كلمات المرور، الإشعارات والنسخ الاحتياطي',
    descEn: 'Regional formats, security policies, email settings and system backups',
    category: 'core',
    isDefaultInstalled: true,
    tileClass: 'bg-slate-800 text-white',
    featuresAr: ['التنسيق والعملة', 'سياسات الأمان والدخول', 'النسخ الاحتياطي JSON', 'إعدادات النظام'],
    featuresEn: ['Regional Formats', 'Login & Security', 'JSON Backups', 'System Preferences']
  },
  {
    id: 'pos',
    labelAr: 'نقاط البيع (POS)',
    labelEn: 'Point of Sale (POS)',
    descAr: 'شاشة كاشير سريعة، إدارة الورديات والإغلاق، ملفات POS وإيصالات حرارية',
    descEn: 'Fast cashier terminal, shifts opening/closing, POS profiles & thermal receipts',
    category: 'operations',
    isDefaultInstalled: false,
    tileClass: 'bg-fuchsia-600 text-white',
    featuresAr: ['شاشة الكاشير', 'الورديات والإغلاق', 'فواتير نقاط البيع', 'تقارير POS'],
    featuresEn: ['POS Terminal', 'Shifts & Closing', 'POS Receipts', 'POS Analytics']
  },
  {
    id: 'manufacturing',
    labelAr: 'التصنيع والإنتاج',
    labelEn: 'Manufacturing',
    descAr: 'قوائم المواد BOM، أوامر التصنيع، محطات العمل، بطاقات العمل والهالك',
    descEn: 'Bills of Materials, Work Orders, Workstations, Job Cards & Scrap tracking',
    category: 'operations',
    isDefaultInstalled: false,
    tileClass: 'bg-sky-600 text-white',
    featuresAr: ['أوامر التصنيع والتشغيل', 'قوائم المواد BOM', 'محطات وبطاقات العمل', 'احتساب الهالك والتكاليف'],
    featuresEn: ['Work Orders', 'Bill of Materials', 'Workstations & Job Cards', 'Scrap & Costing']
  },
  {
    id: 'crm',
    labelAr: 'علاقات العملاء (CRM)',
    labelEn: 'CRM & Pipeline',
    descAr: 'إدارة العملاء المحتملين، الفرص البيعية، المتابعات والحملات التسويقية',
    descEn: 'Leads, Sales Opportunities, Follow-up Activities & Marketing Campaigns',
    category: 'operations',
    isDefaultInstalled: false,
    tileClass: 'bg-rose-600 text-white',
    featuresAr: ['العملاء المحتملون', 'الفرص البيعية', 'الأنشطة والمتابعات', 'الحملات التسويقية'],
    featuresEn: ['Leads', 'Opportunities', 'Activities', 'Campaigns']
  },
  {
    id: 'projects',
    labelAr: 'المشاريع والمقاولات',
    labelEn: 'Projects & Contracts',
    descAr: 'متابعة المشاريع، المهام، العقود والمستخلصات وربطها بمراكز التكلفة',
    descEn: 'Projects, Tasks, Contracts, Progress Certificates & Cost Center linking',
    category: 'operations',
    isDefaultInstalled: false,
    tileClass: 'bg-orange-600 text-white',
    featuresAr: ['المشاريع والميزانيات', 'المهام وأنواعها', 'العقود', 'المستخلصات'],
    featuresEn: ['Projects', 'Tasks & Types', 'Contracts', 'Certificates']
  },
  {
    id: 'hr',
    labelAr: 'الموارد البشرية',
    labelEn: 'Human Resources',
    descAr: 'ملفات الموظفين، الأقسام، الحضور والانصراف، الإجازات والجزاءات والعهد',
    descEn: 'Employees, Departments, Attendance, Leaves, Penalties & Expense Claims',
    category: 'hr_services',
    isDefaultInstalled: false,
    tileClass: 'bg-cyan-600 text-white',
    featuresAr: ['سجل الموظفين والأقسام', 'الحضور والانصراف', 'الجزاءات والمكافآت', 'الإجازات والمصروفات'],
    featuresEn: ['Employees & Depts', 'Attendance', 'Penalties & Bonuses', 'Leaves & Claims']
  },
  {
    id: 'payroll',
    labelAr: 'الرواتب والأجور',
    labelEn: 'Payroll',
    descAr: 'إعداد مسيرات الرواتب الشهرية، قسائم الراتب، الاستحقاقات والاستقطاعات',
    descEn: 'Monthly Payroll Register, Payslips, Earnings, Deductions & GL Posting',
    category: 'hr_services',
    isDefaultInstalled: false,
    tileClass: 'bg-violet-600 text-white',
    featuresAr: ['مسير الرواتب الشهري', 'قسائم الرواتب', 'الترحيل المحاسبي', 'تقارير الأجور'],
    featuresEn: ['Payroll Register', 'Salary Slips', 'GL Posting', 'Payroll Reports']
  },
  {
    id: 'maintenance',
    labelAr: 'الصيانة والأعطال',
    labelEn: 'Maintenance',
    descAr: 'جداول الصيانة الوقائية، زيارات الصيانة الميدانية وبلاغات الأعطال والضمان',
    descEn: 'Preventive Schedules, Field Maintenance Visits & Warranty Issue Tickets',
    category: 'hr_services',
    isDefaultInstalled: false,
    tileClass: 'bg-purple-600 text-white',
    featuresAr: ['جداول الصيانة', 'زيارات الصيانة', 'بلاغات الأعطال', 'تقارير الصيانة'],
    featuresEn: ['Schedules', 'Visits', 'Issue Tickets', 'Maintenance Reports']
  },
  {
    id: 'healthcare',
    labelAr: 'الرعاية الصحية والاستقبال',
    labelEn: 'Healthcare & Reception',
    descAr: 'حجوزات العيادات والاستقبال، ملفات المرضى، الأطباء والوحدات الطبية',
    descEn: 'Clinic Reception Bookings, Patient Records, Practitioners & Medical Units',
    category: 'hr_services',
    isDefaultInstalled: false,
    tileClass: 'bg-teal-700 text-white',
    featuresAr: ['حجوزات الاستقبال', 'سجل المرضى', 'الأطباء والعيادات', 'الخدمات الطبية'],
    featuresEn: ['Reception Bookings', 'Patients', 'Doctors & Units', 'Healthcare Reports']
  },
  {
    id: 'wa_pilot',
    labelAr: 'واتساب',
    labelEn: 'WhatsApp',
    descAr: 'إرسال الفواتير والمستندات PDF، الإشعارات التلقائية، سجل الرسائل والوارد',
    descEn: 'Send Invoices & PDFs, Automated Event Alerts, Message Logs & Inbox',
    category: 'integrations',
    isDefaultInstalled: false,
    tileClass: 'bg-emerald-600 text-white',
    featuresAr: ['الإرسال السريع والوارد', 'إشعارات الأحداث التلقائية', 'زر واتساب بالمستندات', 'سجل الحالات'],
    featuresEn: ['Quick Send & Inbox', 'Event Notifications', 'Document Send Button', 'Delivery Logs']
  },
  {
    id: 'ai',
    labelAr: 'الذكاء الاصطناعي',
    labelEn: 'AI Intelligence',
    descAr: 'مساعد ذكي يقرأ جميع بيانات السيستم والطلبات والفواتير ويولد التقارير والتحليلات',
    descEn: 'Smart assistant with full ERP visibility, Q&A, data analytics and custom reports',
    category: 'integrations',
    isDefaultInstalled: false,
    tileClass: 'bg-slate-900 dark:bg-indigo-700 text-white',
    featuresAr: ['تحليل بيانات السيستم', 'الرد على الأسئلة والفواتير', 'تقارير ذكية فورية', 'ربط مزودين متعددين'],
    featuresEn: ['Full ERP Analytics', 'Invoices & Requests Q&A', 'AI Report Builder', 'Multi-Provider Connect']
  },
  {
    id: 'zatca',
    labelAr: 'ZATCA',
    labelEn: 'ZATCA',
    descAr: 'الربط مع هيئة الزكاة والضريبة والجمارك المرحلة الأولى والثانية، توليد UBL 2.1 XML، QR، والاعتماد والإبلاغ',
    descEn: 'Fatoora Phase 1 & 2 E-Invoicing, CSR & CSID onboarding, UBL 2.1 XML signing, Clearance & Reporting',
    category: 'integrations',
    isDefaultInstalled: false,
    tileClass: 'bg-emerald-700 text-white shadow-emerald-600/20',
    featuresAr: ['إعداد CSR وشهادات CSID', 'توليد وتوقيع UBL 2.1 XML', 'الاعتماد B2B والإبلاغ B2C', 'سجل وتقرير المطابقة'],
    featuresEn: ['CSR & CSID Onboarding', 'UBL 2.1 XML & ECDSA', 'B2B Clearance & B2C Reporting', 'Logs & Reconciliation']
  }
];

export const SELECTABLE_MODULES: SelectableModuleMeta[] = [
  {
    id: 'healthcare',
    labelAr: 'الرعاية الصحية والاستقبال',
    labelEn: 'Healthcare & Reception',
    descAr: 'الحجوزات، المرضى، الأطباء والعيادات',
    descEn: 'Reception bookings, patients & doctors'
  },
  {
    id: 'projects',
    labelAr: 'المشاريع والعقود والمقاولات',
    labelEn: 'Projects & Contracts',
    descAr: 'المشاريع، المهام، العقود والمستخلصات',
    descEn: 'Projects, tasks, contracts & certificates'
  },
  {
    id: 'stock',
    labelAr: 'المخزون والمستودعات',
    labelEn: 'Stock & Warehouses',
    descAr: 'الأصناف، المستودعات، الجرد وحركات المخزن',
    descEn: 'Items, warehouses, reconciliation & entries'
  },
  {
    id: 'buying',
    labelAr: 'المشتريات والموردون',
    labelEn: 'Buying & Suppliers',
    descAr: 'أوامر الشراء وفواتير الموردين',
    descEn: 'Purchase orders, bills & vendors'
  },
  {
    id: 'selling',
    labelAr: 'المبيعات والعملاء',
    labelEn: 'Selling & Customers',
    descAr: 'عروض الأسعار وطلبات وفواتير البيع',
    descEn: 'Quotes, sales orders & invoices'
  },
  {
    id: 'pos',
    labelAr: 'نقاط البيع',
    labelEn: 'Point of Sale (POS)',
    descAr: 'الكاشير الفوري والورديات والإيصالات',
    descEn: 'Cashier terminal, shifts & receipts'
  },
  {
    id: 'manufacturing',
    labelAr: 'التصنيع والإنتاج',
    labelEn: 'Manufacturing',
    descAr: 'أوامر التصنيع وقوائم المواد BOM ومحطات العمل',
    descEn: 'Work orders, BOM & workstations'
  },
  {
    id: 'crm',
    labelAr: 'إدارة علاقات العملاء',
    labelEn: 'CRM & Pipeline',
    descAr: 'العملاء المحتملون والفرص والحملات',
    descEn: 'Leads, opportunities & campaigns'
  },
  {
    id: 'maintenance',
    labelAr: 'الصيانة والأعطال',
    labelEn: 'Maintenance',
    descAr: 'جداول الصيانة والزيارات وبلاغات الأعطال',
    descEn: 'Schedules, visits & issue tickets'
  }
];

export const DOMAIN_CATALOG: CompanyDomainDefinition[] = [
  {
    value: 'All Modules',
    ar: 'النظام المتكامل (جميع الموديولات)',
    en: 'Integrated System (All Modules)',
    descAr: 'تفعيل كافة موديولات النظام المتكاملة',
    descEn: 'Enable all operational ERP modules',
    defaultModules: [...ALL_DOMAIN_MODULE_KEYS]
  },
  {
    value: 'Core Only',
    ar: 'مالي (المحاسبة والموارد البشرية)',
    en: 'Financial & Core HR',
    descAr: 'المحاسبة والمالية والموارد البشرية والرواتب',
    descEn: 'Accounting, Financials, HR and Payroll',
    defaultModules: []
  },
  {
    value: 'Healthcare & Clinics',
    ar: 'رعاية صحية (العيادات والمرضى)',
    en: 'Healthcare & Clinics',
    descAr: 'الأساسية + الرعاية الصحية والاستقبال والمرضى',
    descEn: 'Core + Healthcare, Reception & Patients',
    defaultModules: ['healthcare']
  },
  {
    value: 'Real Estate & Contracting',
    ar: 'مقاولات (المشاريع والعقود والمستخلصات)',
    en: 'Contracting & Real Estate',
    descAr: 'الأساسية + المشاريع والعقود والمستخلصات والمخزون والمشتريات والمبيعات',
    descEn: 'Core + Projects, Stock, Buying, Selling & CRM',
    defaultModules: ['projects', 'stock', 'buying', 'selling', 'crm']
  },
  {
    value: 'Trading & Distribution',
    ar: 'تجاري (المبيعات والمشتريات والمخزون وPOS)',
    en: 'Trading, Retail & POS',
    descAr: 'الأساسية + المبيعات، نقاط البيع، المشتريات، المخزون وCRM',
    descEn: 'Core + Selling, POS, Buying, Stock & CRM',
    defaultModules: ['selling', 'pos', 'buying', 'stock', 'crm']
  },
  {
    value: 'Manufacturing',
    ar: 'صناعي (التصنيع والإنتاج والمخزون)',
    en: 'Manufacturing & Industrial',
    descAr: 'الأساسية + التصنيع، المخزون، المشتريات، المبيعات والصيانة',
    descEn: 'Core + Manufacturing, Stock, Buying, Selling & Maintenance',
    defaultModules: ['manufacturing', 'stock', 'buying', 'selling', 'maintenance']
  },
  {
    value: 'Professional Services',
    ar: 'خدمي (الخدمات والمشاريع والاستشارات)',
    en: 'Services & Consulting',
    descAr: 'الأساسية + المشاريع، علاقات العملاء، المبيعات والمشتريات والصيانة',
    descEn: 'Core + Projects, CRM, Selling, Buying & Maintenance',
    defaultModules: ['projects', 'crm', 'selling', 'buying', 'maintenance']
  },
  {
    value: 'Information Technology',
    ar: 'تقنية المعلومات والبرمجيات',
    en: 'Information Technology',
    descAr: 'الأساسية + المشاريع، علاقات العملاء، المبيعات، المشتريات والصيانة',
    descEn: 'Core + Projects, CRM, Selling, Buying & Maintenance',
    defaultModules: ['projects', 'crm', 'selling', 'buying', 'maintenance']
  }
];

const LEGACY_DOMAIN_MAP: Record<string, string> = {
  'Contracting & Engineering': 'Real Estate & Contracting',
  'Technology & Services': 'Information Technology'
};

export function resolveBaseModuleKey(moduleKey: string): string {
  if (
    moduleKey === 'healthcare_setup' ||
    moduleKey === 'healthcare_reports' ||
    moduleKey === 'healthcare_settings'
  ) {
    return 'healthcare';
  }
  return moduleKey;
}

export function isModuleInstalledInSystem(
  moduleKey: string,
  installedModules?: readonly string[]
): boolean {
  const resolved = resolveBaseModuleKey(moduleKey);
  if (ALWAYS_PINNED_SYSTEM_MODULES.includes(resolved)) {
    return true;
  }
  const activeList = installedModules ?? DEFAULT_INSTALLED_MODULES;
  return activeList.includes(resolved);
}

export function normalizeDomainValue(domain?: string): string {
  if (!domain) return '';
  return LEGACY_DOMAIN_MAP[domain] || domain;
}

export function getDomainDefinition(domain?: string): CompanyDomainDefinition | undefined {
  const normalized = normalizeDomainValue(domain);
  return DOMAIN_CATALOG.find(d => d.value === normalized);
}

export function getDomainLabel(domain?: string, isAr = true): string {
  if (!domain) return '';
  const def = getDomainDefinition(domain);
  if (def) return isAr ? def.ar : def.en;
  return domain;
}

export function getDefaultModulesForDomain(domain?: string): CompanyDomainModuleKey[] {
  const def = getDomainDefinition(domain);
  if (def) return [...def.defaultModules];
  return [...ALL_DOMAIN_MODULE_KEYS];
}

export function isModuleEnabledForCompanySettings(
  moduleKey: string,
  settings?: CompanySettings,
  installedModules?: readonly string[]
): boolean {
  const resolvedKey = resolveBaseModuleKey(moduleKey);

  if (!isModuleInstalledInSystem(resolvedKey, installedModules)) {
    return false;
  }

  if (CORE_MODULE_KEYS.includes(resolvedKey)) {
    return true;
  }

  if (!settings) return true;

  if (Array.isArray(settings.enabledModules)) {
    return settings.enabledModules.includes(resolvedKey);
  }

  return true;
}
