import { CustomTranslationEntry } from '../types/erp';

export interface BuiltInTranslationSeed {
  id: string;
  module: string;
  sourceAr: string;
  sourceEn: string;
}

export const TRANSLATION_MODULES: { key: string; labelAr: string; labelEn: string }[] = [
  { key: 'all', labelAr: 'كل الشاشات والموديولات', labelEn: 'All Screens & Modules' },
  { key: 'common', labelAr: 'الأزرار والحالات العامة', labelEn: 'Common Actions & Statuses' },
  { key: 'navigation', labelAr: 'القائمة الجانبية والشريط العلوي', labelEn: 'Sidebar & Top Navigation' },
  { key: 'dashboard', labelAr: 'الصفحة الرئيسية', labelEn: 'Home Dashboard' },
  { key: 'accounting', labelAr: 'المحاسبة والمالية', labelEn: 'Accounting & Finance' },
  { key: 'selling', labelAr: 'المبيعات والعملاء', labelEn: 'Selling & Customers' },
  { key: 'pos', labelAr: 'نقاط البيع', labelEn: 'Point of Sale' },
  { key: 'buying', labelAr: 'المشتريات والموردون', labelEn: 'Buying & Suppliers' },
  { key: 'stock', labelAr: 'المخزون والمستودعات', labelEn: 'Stock & Warehouses' },
  { key: 'hr', labelAr: 'الموارد البشرية', labelEn: 'Human Resources' },
  { key: 'payroll', labelAr: 'الرواتب والأجور', labelEn: 'Payroll' },
  { key: 'projects', labelAr: 'المشاريع والعقود', labelEn: 'Projects & Contracts' },
  { key: 'manufacturing', labelAr: 'التصنيع والإنتاج', labelEn: 'Manufacturing' },
  { key: 'crm', labelAr: 'إدارة علاقات العملاء', labelEn: 'CRM' },
  { key: 'maintenance', labelAr: 'الصيانة والأعطال', labelEn: 'Maintenance' },
  { key: 'healthcare', labelAr: 'الرعاية الصحية والاستقبال', labelEn: 'Healthcare & Reception' },
  { key: 'users', labelAr: 'المستخدمون والصلاحيات', labelEn: 'Users & Permissions' },
  { key: 'settings', labelAr: 'إعدادات النظام والشركات', labelEn: 'System & Company Settings' },
  { key: 'build', labelAr: 'البناء والتخصيص', labelEn: 'Build Studio' },
  { key: 'custom', labelAr: 'ترجمات مضافة يدوياً', labelEn: 'Custom Manual Entries' }
];

export const BUILT_IN_TRANSLATIONS: BuiltInTranslationSeed[] = [
  // Common Actions & Statuses
  { id: 'tr-save', module: 'common', sourceAr: 'حفظ', sourceEn: 'Save' },
  { id: 'tr-save-changes', module: 'common', sourceAr: 'حفظ التغييرات', sourceEn: 'Save Changes' },
  { id: 'tr-close', module: 'common', sourceAr: 'إغلاق', sourceEn: 'Close' },
  { id: 'tr-cancel', module: 'common', sourceAr: 'إلغاء', sourceEn: 'Cancel' },
  { id: 'tr-add', module: 'common', sourceAr: 'إضافة', sourceEn: 'Create' },
  { id: 'tr-edit', module: 'common', sourceAr: 'تعديل', sourceEn: 'Edit' },
  { id: 'tr-delete', module: 'common', sourceAr: 'حذف', sourceEn: 'Delete' },
  { id: 'tr-view', module: 'common', sourceAr: 'عرض', sourceEn: 'View' },
  { id: 'tr-approve', module: 'common', sourceAr: 'اعتماد', sourceEn: 'Approve' },
  { id: 'tr-print', module: 'common', sourceAr: 'طباعة', sourceEn: 'Print' },
  { id: 'tr-details', module: 'common', sourceAr: 'تفاصيل', sourceEn: 'Details' },
  { id: 'tr-search', module: 'common', sourceAr: 'بحث', sourceEn: 'Search' },
  { id: 'tr-export-excel', module: 'common', sourceAr: 'تصدير إكسل', sourceEn: 'Export Excel' },
  { id: 'tr-export-pdf', module: 'common', sourceAr: 'تصدير PDF', sourceEn: 'Export PDF' },
  { id: 'tr-reports', module: 'common', sourceAr: 'تقارير', sourceEn: 'Reports' },
  { id: 'tr-settings', module: 'common', sourceAr: 'إعدادات', sourceEn: 'Settings' },
  { id: 'tr-actions', module: 'common', sourceAr: 'الإجراءات', sourceEn: 'Actions' },
  { id: 'tr-status', module: 'common', sourceAr: 'الحالة', sourceEn: 'Status' },
  { id: 'tr-date', module: 'common', sourceAr: 'التاريخ', sourceEn: 'Date' },
  { id: 'tr-notes', module: 'common', sourceAr: 'ملاحظات', sourceEn: 'Notes' },
  { id: 'tr-total', module: 'common', sourceAr: 'الإجمالي', sourceEn: 'Total' },
  { id: 'tr-subtotal', module: 'common', sourceAr: 'المجموع الفرعي', sourceEn: 'Subtotal' },
  { id: 'tr-tax', module: 'common', sourceAr: 'الضريبة', sourceEn: 'Tax' },
  { id: 'tr-discount', module: 'common', sourceAr: 'الخصم', sourceEn: 'Discount' },
  { id: 'tr-grand-total', module: 'common', sourceAr: 'الإجمالي النهائي', sourceEn: 'Grand Total' },
  { id: 'tr-paid', module: 'common', sourceAr: 'مدفوعة', sourceEn: 'Paid' },
  { id: 'tr-unpaid', module: 'common', sourceAr: 'غير مدفوعة', sourceEn: 'Unpaid' },
  { id: 'tr-draft', module: 'common', sourceAr: 'مسودة', sourceEn: 'Draft' },
  { id: 'tr-confirmed', module: 'common', sourceAr: 'معتمد', sourceEn: 'Confirmed' },
  { id: 'tr-cancelled', module: 'common', sourceAr: 'ملغاة', sourceEn: 'Cancelled' },
  { id: 'tr-active', module: 'common', sourceAr: 'نشط', sourceEn: 'Active' },
  { id: 'tr-inactive', module: 'common', sourceAr: 'غير نشط', sourceEn: 'Inactive' },
  { id: 'tr-currency', module: 'common', sourceAr: 'العملة', sourceEn: 'Currency' },
  { id: 'tr-branch', module: 'common', sourceAr: 'الفرع', sourceEn: 'Branch' },
  { id: 'tr-company', module: 'common', sourceAr: 'الشركة', sourceEn: 'Company' },

  // Navigation & Topbar
  { id: 'tr-nav-home', module: 'navigation', sourceAr: 'الصفحة الرئيسية', sourceEn: 'Home' },
  { id: 'tr-nav-apps', module: 'navigation', sourceAr: 'التطبيقات', sourceEn: 'Applications' },
  { id: 'tr-nav-workspace', module: 'navigation', sourceAr: 'مساحة العمل', sourceEn: 'Workspace' },
  { id: 'tr-nav-financials', module: 'navigation', sourceAr: 'المالية والمعاملات', sourceEn: 'Financials & Trade' },
  { id: 'tr-nav-people', module: 'navigation', sourceAr: 'الموارد والمشاريع', sourceEn: 'People & Projects' },
  { id: 'tr-nav-admin', module: 'navigation', sourceAr: 'النظام والإدارة', sourceEn: 'System & Admin' },
  { id: 'tr-nav-accounting', module: 'navigation', sourceAr: 'المحاسبة والمالية', sourceEn: 'Accounting' },
  { id: 'tr-nav-selling', module: 'navigation', sourceAr: 'المبيعات', sourceEn: 'Selling' },
  { id: 'tr-nav-pos', module: 'navigation', sourceAr: 'نقاط البيع', sourceEn: 'Point of Sale' },
  { id: 'tr-nav-buying', module: 'navigation', sourceAr: 'المشتريات', sourceEn: 'Buying' },
  { id: 'tr-nav-crm', module: 'navigation', sourceAr: 'إدارة علاقات العملاء', sourceEn: 'CRM' },
  { id: 'tr-nav-stock', module: 'navigation', sourceAr: 'المخزون', sourceEn: 'Stock' },
  { id: 'tr-nav-manufacturing', module: 'navigation', sourceAr: 'التصنيع', sourceEn: 'Manufacturing' },
  { id: 'tr-nav-hr', module: 'navigation', sourceAr: 'الموارد البشرية', sourceEn: 'Human Resources' },
  { id: 'tr-nav-payroll', module: 'navigation', sourceAr: 'الرواتب والأجور', sourceEn: 'Payroll' },
  { id: 'tr-nav-projects', module: 'navigation', sourceAr: 'المشاريع', sourceEn: 'Projects' },
  { id: 'tr-nav-maintenance', module: 'navigation', sourceAr: 'الصيانة', sourceEn: 'Maintenance' },
  { id: 'tr-nav-healthcare', module: 'navigation', sourceAr: 'الرعاية الصحية والاستقبال', sourceEn: 'Healthcare & Reception' },
  { id: 'tr-nav-users', module: 'navigation', sourceAr: 'المستخدمون', sourceEn: 'Users & Roles' },
  { id: 'tr-nav-build', module: 'navigation', sourceAr: 'البناء والتخصيص', sourceEn: 'Build Studio' },
  { id: 'tr-nav-settings', module: 'navigation', sourceAr: 'إعدادات النظام', sourceEn: 'System Settings' },
  { id: 'tr-logout', module: 'navigation', sourceAr: 'تسجيل الخروج', sourceEn: 'Logout' },

  // Dashboard
  { id: 'tr-dash-revenue', module: 'dashboard', sourceAr: 'إجمالي الإيرادات', sourceEn: 'Total Revenue' },
  { id: 'tr-dash-collected', module: 'dashboard', sourceAr: 'التحصيل الفعلي', sourceEn: 'Total Collected' },
  { id: 'tr-dash-receivables', module: 'dashboard', sourceAr: 'ذمم العملاء', sourceEn: 'Receivables' },
  { id: 'tr-dash-payables', module: 'dashboard', sourceAr: 'مستحقات الموردين', sourceEn: 'Payables' },
  { id: 'tr-dash-quick', module: 'dashboard', sourceAr: 'اختصارات سريعة', sourceEn: 'Quick Actions' },

  // Accounting
  { id: 'tr-acc-coa', module: 'accounting', sourceAr: 'دليل الحسابات', sourceEn: 'Chart of Accounts' },
  { id: 'tr-acc-journals', module: 'accounting', sourceAr: 'قيود اليومية', sourceEn: 'Journal Entries' },
  { id: 'tr-acc-gl', module: 'accounting', sourceAr: 'دفتر الأستاذ العام', sourceEn: 'General Ledger' },
  { id: 'tr-acc-vouchers', module: 'accounting', sourceAr: 'السندات', sourceEn: 'Vouchers' },
  { id: 'tr-acc-payment-methods', module: 'accounting', sourceAr: 'طرق السداد', sourceEn: 'Payment Methods' },
  { id: 'tr-acc-assets', module: 'accounting', sourceAr: 'الأصول', sourceEn: 'Fixed Assets' },
  { id: 'tr-acc-cost-centers', module: 'accounting', sourceAr: 'مراكز التكلفة', sourceEn: 'Cost Centers' },
  { id: 'tr-acc-companies', module: 'accounting', sourceAr: 'الشركات والفروع', sourceEn: 'Companies & Branches' },
  { id: 'tr-acc-reports', module: 'accounting', sourceAr: 'تقارير المحاسبة', sourceEn: 'Accounting Reports' },
  { id: 'tr-acc-receipt-voucher', module: 'accounting', sourceAr: 'سند قبض', sourceEn: 'Receipt Voucher' },
  { id: 'tr-acc-payment-voucher', module: 'accounting', sourceAr: 'سند صرف', sourceEn: 'Payment Voucher' },

  // Selling
  { id: 'tr-sel-quotes', module: 'selling', sourceAr: 'عروض الأسعار', sourceEn: 'Quotations' },
  { id: 'tr-sel-orders', module: 'selling', sourceAr: 'طلبات المبيعات', sourceEn: 'Sales Orders' },
  { id: 'tr-sel-invoices', module: 'selling', sourceAr: 'فواتير المبيعات', sourceEn: 'Sales Invoices' },
  { id: 'tr-sel-clients', module: 'selling', sourceAr: 'العملاء', sourceEn: 'Clients' },
  { id: 'tr-sel-client-groups', module: 'selling', sourceAr: 'مجموعات العملاء', sourceEn: 'Client Groups' },
  { id: 'tr-sel-price-lists', module: 'selling', sourceAr: 'قوائم أسعار البيع', sourceEn: 'Selling Price Lists' },
  { id: 'tr-sel-reports', module: 'selling', sourceAr: 'تقارير المبيعات', sourceEn: 'Sales Reports' },
  { id: 'tr-sel-new-invoice', module: 'selling', sourceAr: 'فاتورة مبيعات جديدة', sourceEn: 'New Sales Invoice' },
  { id: 'tr-sel-new-quote', module: 'selling', sourceAr: 'عرض سعر جديد', sourceEn: 'New Quotation' },
  { id: 'tr-sel-client', module: 'selling', sourceAr: 'العميل', sourceEn: 'Client' },

  // POS
  { id: 'tr-pos-terminal', module: 'pos', sourceAr: 'شاشة الكاشير', sourceEn: 'POS Terminal' },
  { id: 'tr-pos-cashier', module: 'pos', sourceAr: 'نقطة البيع (الكاشير)', sourceEn: 'POS Terminal' },
  { id: 'tr-pos-invoices', module: 'pos', sourceAr: 'فواتير نقاط البيع', sourceEn: 'POS Invoices' },
  { id: 'tr-pos-returns', module: 'pos', sourceAr: 'الفواتير والمرتجعات', sourceEn: 'POS Invoices & Returns' },
  { id: 'tr-pos-sessions', module: 'pos', sourceAr: 'الورديات والإغلاق', sourceEn: 'Shifts & Closing' },
  { id: 'tr-pos-profiles', module: 'pos', sourceAr: 'ملفات نقاط البيع', sourceEn: 'POS Profiles' },
  { id: 'tr-pos-reports', module: 'pos', sourceAr: 'تقارير نقاط البيع', sourceEn: 'POS Reports' },

  // Buying
  { id: 'tr-buy-orders', module: 'buying', sourceAr: 'طلبات الشراء', sourceEn: 'Purchase Orders' },
  { id: 'tr-buy-invoices', module: 'buying', sourceAr: 'فواتير الشراء', sourceEn: 'Purchase Invoices' },
  { id: 'tr-buy-suppliers', module: 'buying', sourceAr: 'الموردين', sourceEn: 'Suppliers' },
  { id: 'tr-buy-supplier-groups', module: 'buying', sourceAr: 'مجموعات الموردين', sourceEn: 'Supplier Groups' },
  { id: 'tr-buy-price-lists', module: 'buying', sourceAr: 'قوائم أسعار الشراء', sourceEn: 'Buying Price Lists' },
  { id: 'tr-buy-reports', module: 'buying', sourceAr: 'تقارير المشتريات', sourceEn: 'Purchase Reports' },
  { id: 'tr-buy-supplier', module: 'buying', sourceAr: 'المورد', sourceEn: 'Supplier' },

  // Stock
  { id: 'tr-stk-items', module: 'stock', sourceAr: 'الأصناف', sourceEn: 'Items' },
  { id: 'tr-stk-warehouses', module: 'stock', sourceAr: 'المستودعات', sourceEn: 'Warehouses' },
  { id: 'tr-stk-transfers', module: 'stock', sourceAr: 'قيود وحركات المخزون', sourceEn: 'Stock Entries' },
  { id: 'tr-stk-reconciliation', module: 'stock', sourceAr: 'جرد المخزن', sourceEn: 'Stock Reconciliation' },
  { id: 'tr-stk-balance', module: 'stock', sourceAr: 'رصيد المخزون', sourceEn: 'Stock Balance' },
  { id: 'tr-stk-price-lists', module: 'stock', sourceAr: 'قوائم الأسعار', sourceEn: 'Price Lists' },
  { id: 'tr-stk-reports', module: 'stock', sourceAr: 'تقارير المخزون', sourceEn: 'Stock Reports' },
  { id: 'tr-stk-settings', module: 'stock', sourceAr: 'إعدادات المخزون', sourceEn: 'Stock Settings' },

  // HR
  { id: 'tr-hr-employees', module: 'hr', sourceAr: 'الموظفون', sourceEn: 'Employees' },
  { id: 'tr-hr-departments', module: 'hr', sourceAr: 'الأقسام', sourceEn: 'Departments' },
  { id: 'tr-hr-categories', module: 'hr', sourceAr: 'التصنيفات', sourceEn: 'Categories' },
  { id: 'tr-hr-attendance', module: 'hr', sourceAr: 'الحضور والانصراف', sourceEn: 'Daily Attendance' },
  { id: 'tr-hr-penalties', module: 'hr', sourceAr: 'الجزاءات والمكافآت', sourceEn: 'Penalties & Bonuses' },
  { id: 'tr-hr-expenses', module: 'hr', sourceAr: 'مصروفات الموظف', sourceEn: 'Expense Claims' },
  { id: 'tr-hr-leaves', module: 'hr', sourceAr: 'الإجازات', sourceEn: 'Leaves' },
  { id: 'tr-hr-reports', module: 'hr', sourceAr: 'تقارير الموارد البشرية', sourceEn: 'HR Reports' },

  // Payroll
  { id: 'tr-pay-register', module: 'payroll', sourceAr: 'مسير وقسائم الرواتب', sourceEn: 'Payroll Register' },
  { id: 'tr-pay-reports', module: 'payroll', sourceAr: 'تقارير الأجور', sourceEn: 'Payroll Reports' },

  // Projects
  { id: 'tr-prj-projects', module: 'projects', sourceAr: 'المشاريع', sourceEn: 'Projects' },
  { id: 'tr-prj-tasks', module: 'projects', sourceAr: 'المهام', sourceEn: 'Tasks' },
  { id: 'tr-prj-task-types', module: 'projects', sourceAr: 'أنواع المهام', sourceEn: 'Task Types' },
  { id: 'tr-prj-contracts', module: 'projects', sourceAr: 'العقود', sourceEn: 'Contracts' },
  { id: 'tr-prj-certificates', module: 'projects', sourceAr: 'المستخلصات', sourceEn: 'Certificates' },
  { id: 'tr-prj-reports', module: 'projects', sourceAr: 'تقارير المشاريع والعقود', sourceEn: 'Projects Reports' },

  // Manufacturing
  { id: 'tr-mfg-work-orders', module: 'manufacturing', sourceAr: 'أوامر التصنيع', sourceEn: 'Work Orders' },
  { id: 'tr-mfg-boms', module: 'manufacturing', sourceAr: 'قوائم المواد', sourceEn: 'Bill of Materials' },
  { id: 'tr-mfg-workstations', module: 'manufacturing', sourceAr: 'محطات العمل', sourceEn: 'Workstations' },
  { id: 'tr-mfg-job-cards', module: 'manufacturing', sourceAr: 'بطاقات العمل', sourceEn: 'Job Cards' },
  { id: 'tr-mfg-reports', module: 'manufacturing', sourceAr: 'تقارير التصنيع', sourceEn: 'Manufacturing Reports' },

  // CRM
  { id: 'tr-crm-leads', module: 'crm', sourceAr: 'العملاء المحتملون', sourceEn: 'Leads' },
  { id: 'tr-crm-opportunities', module: 'crm', sourceAr: 'الفرص البيعية', sourceEn: 'Opportunities' },
  { id: 'tr-crm-activities', module: 'crm', sourceAr: 'الأنشطة والمتابعات', sourceEn: 'Activities' },
  { id: 'tr-crm-campaigns', module: 'crm', sourceAr: 'الحملات التسويقية', sourceEn: 'Campaigns' },
  { id: 'tr-crm-reports', module: 'crm', sourceAr: 'تقارير علاقات العملاء', sourceEn: 'CRM Reports' },

  // Maintenance
  { id: 'tr-mnt-schedules', module: 'maintenance', sourceAr: 'جداول الصيانة', sourceEn: 'Schedules' },
  { id: 'tr-mnt-visits', module: 'maintenance', sourceAr: 'زيارات الصيانة', sourceEn: 'Maintenance Visits' },
  { id: 'tr-mnt-issues', module: 'maintenance', sourceAr: 'بلاغات الأعطال والضمان', sourceEn: 'Issue Tickets' },
  { id: 'tr-mnt-reports', module: 'maintenance', sourceAr: 'تقارير الصيانة', sourceEn: 'Maintenance Reports' },

  // Healthcare
  { id: 'tr-hc-reception', module: 'healthcare', sourceAr: 'حجوزات الاستقبال', sourceEn: 'Reception Bookings' },
  { id: 'tr-hc-patients', module: 'healthcare', sourceAr: 'المرضى', sourceEn: 'Patients' },
  { id: 'tr-hc-doctors', module: 'healthcare', sourceAr: 'الأطباء', sourceEn: 'Doctors' },
  { id: 'tr-hc-services', module: 'healthcare', sourceAr: 'الخدمات والوحدات', sourceEn: 'Services & Units' },
  { id: 'tr-hc-reports', module: 'healthcare', sourceAr: 'تقارير الرعاية الصحية', sourceEn: 'Healthcare Reports' },
  { id: 'tr-hc-settings', module: 'healthcare', sourceAr: 'إعدادات الاستقبال', sourceEn: 'Reception Settings' },

  // Users & Permissions
  { id: 'tr-usr-users', module: 'users', sourceAr: 'المستخدمين', sourceEn: 'Users' },
  { id: 'tr-usr-permissions', module: 'users', sourceAr: 'الصلاحيات', sourceEn: 'Permissions' },
  { id: 'tr-usr-reports', module: 'users', sourceAr: 'تقارير المستخدمين', sourceEn: 'Users Reports' },
  { id: 'tr-usr-roles', module: 'users', sourceAr: 'الأدوار الوظيفية', sourceEn: 'Roles' },

  // Settings
  { id: 'tr-set-tax-config', module: 'settings', sourceAr: 'تهيئة الضرائب', sourceEn: 'Tax Configuration' },
  { id: 'tr-set-domain', module: 'settings', sourceAr: 'تخصص الشركة (Domain) والموديولات المفعّلة', sourceEn: 'Company Domain & Enabled Modules' },
  { id: 'tr-set-fiscal', module: 'settings', sourceAr: 'السنوات المالية', sourceEn: 'Fiscal Years' },

  // Build
  { id: 'tr-bld-studio', module: 'build', sourceAr: 'استوديو البناء والتخصيص', sourceEn: 'Build & Customization Studio' },
  { id: 'tr-bld-print', module: 'build', sourceAr: 'نماذج الطباعة', sourceEn: 'Print Formats' },
  { id: 'tr-bld-doctypes', module: 'build', sourceAr: 'تخصيص الحقول والنماذج', sourceEn: 'DocTypes & Fields' },
  { id: 'tr-bld-defaults', module: 'build', sourceAr: 'الافتراضيات والأكواد', sourceEn: 'Defaults & Series' },
  { id: 'tr-bld-reports', module: 'build', sourceAr: 'منشئ التقارير المخصصة', sourceEn: 'Report Builder' },
  { id: 'tr-bld-scripts', module: 'build', sourceAr: 'أتمتة وقواعد الخلفية', sourceEn: 'Backend Scripts' },
  { id: 'tr-bld-translations', module: 'build', sourceAr: 'الترجمة والمصطلحات', sourceEn: 'Translations' }
];

export function mergeBuiltInAndCustomTranslations(
  savedEntries: CustomTranslationEntry[]
): CustomTranslationEntry[] {
  const byId = new Map<string, CustomTranslationEntry>();
  for (const s of savedEntries) {
    byId.set(s.id, s);
  }

  const merged: CustomTranslationEntry[] = BUILT_IN_TRANSLATIONS.map(seed => {
    const existing = byId.get(seed.id);
    if (existing) {
      return {
        ...seed,
        ...existing,
        sourceAr: existing.sourceAr || seed.sourceAr,
        sourceEn: existing.sourceEn || seed.sourceEn,
        isCustom: false
      };
    }
    return {
      ...seed,
      targetAr: '',
      targetEn: '',
      matchMode: 'exact',
      isCustom: false
    };
  });

  // Append user-added manual entries
  for (const s of savedEntries) {
    if (!BUILT_IN_TRANSLATIONS.some(b => b.id === s.id)) {
      merged.push({
        ...s,
        isCustom: true,
        matchMode: s.matchMode || 'exact'
      });
    }
  }

  return merged;
}
