import {
  CurrencyCode,
  Company,
  CompanySettings,
  Branch,
  FiscalYear,
  CostCenter,
  Client,
  ClientGroup,
  Supplier,
  SupplierGroup,
  Invoice,
  PurchaseInvoice,
  InventoryItem,
  ItemGroup,
  ItemUnit,
  PriceList,
  ItemPrice,
  Warehouse,
  StockEntry,
  AccountNode,
  JournalEntry,
  PaymentMethod,
  PaymentEntry,
  Expense,
  Project,
  Employee,
  ActivityLog,
  ProjectContract,
  ProjectCertificate,
  ErpUser,
  UserRoleConfig,
  FixedAsset,
  AssetCategoryMaster,
  SystemSettings,
  HrDepartment,
  HrCategory,
  AttendanceRecord,
  HrPenaltyReward,
  EmployeeExpenseClaim,
  HrLeaveRequest,
  ProjectTask,
  TaskTypeMaster,
  BillOfMaterials,
  WorkOrder,
  Workstation,
  JobCard,
  CrmLead,
  CrmOpportunity,
  CrmActivity,
  CrmCampaign,
  MaintenanceSchedule,
  MaintenanceVisit,
  MaintenanceIssue,
  PosProfile,
  PosSession,
  PosInvoice,
  PrintFormat,
  PrintFormatDocType,
  DocTypeCustomization,
  CustomReportDefinition,
  BuildScriptRule
} from '../types/erp';
import { createDefaultBuilderSections, PRINT_DOC_CATALOG } from '../utils/printFormatCatalog';
import { DEFAULT_INSTALLED_MODULES } from '../utils/companyDomains';

export const defaultSystemSettings: SystemSettings = {
  country: 'مصر',
  timeZone: 'Africa/Cairo',
  defaultCurrency: 'EGP',
  enableOnboarding: true,
  disableDocumentSharing: false,
  dateFormat: 'DD-MM-YYYY',
  floatPrecision: 2,
  timeFormat: 'HH:mm:ss',
  currencyPrecision: '',
  numberFormat: '#,###.##',
  roundingMethod: 'banker',
  useNumberFormatFromCurrency: false,
  firstDayOfWeek: 'Sunday',
  applyStrictUserPermissions: false,
  showExternalLinksWarning: 'never',
  allowMultipleSessions: true,
  sessionExpiryMinutes: 480,
  allowLoginUsingEmail: true,
  allowLoginUsingUsername: true,
  enableTwoFactorAuth: false,
  enablePasswordPolicy: true,
  minPasswordLength: 6,
  passwordExpiryDays: 90,
  forcePasswordResetOnFirstLogin: false,
  emailSenderName: 'ERP Click',
  defaultOutgoingEmail: 'noreply@erpclick.eg',
  enableEmailNotifications: true,
  emailFooterText: 'تم الإرسال تلقائياً من نظام إدارة الموارد المؤسسية',
  backupLimit: 5,
  encryptBackups: false,
  cloudAutoBackupEnabled: true,
  cloudBackupFrequency: '1h',
  cloudBackupFilePrefix: 'erp_click_backup',
  cloudEnabledProviders: ['server_vault'],
  cloudLastBackupAt: '',
  cloudLastBackupFileName: '',
  cloudLastBackupProvider: '',
  googleDriveAutoBackupEnabled: false,
  googleDriveBackupFolderName: 'ERP Click Backups',
  googleDriveFilePrefix: 'erp_click_backup',
  googleDriveBackupFrequency: '1h',
  googleDriveLastBackupAt: '',
  googleDriveLastBackupFileName: '',
  defaultListView: 'table',
  hideQuickHelp: false,
  appName: 'ERP Click',
  appSubtitleAr: 'إدارة الشركات والمؤسسات',
  appSubtitleEn: 'Enterprise Resource Desk',
  enableAwesomeBar: true,
  systemBackgroundType: 'default',
  systemBackgroundColor: '#f8fafc',
  systemBackgroundGradient: 'linear-gradient(135deg, #eef2ff 0%, #f8fafc 50%, #ecfeff 100%)',
  systemBackgroundImageUrl: '',
  systemBackgroundOverlayOpacity: 35,
  applyBackgroundToLogin: true,
  systemLogoUrl: '',
  systemLogoSize: 'md',
  systemLogoRounded: true,
  systemLogoFit: 'contain',
  showLogoInSidebar: true,
  showLogoInLogin: true,
  customModuleIcons: {},
  installedModules: [...DEFAULT_INSTALLED_MODULES],
  maxFileSizeMb: 10,
  allowedFileExtensions: 'pdf, png, jpg, jpeg, xlsx, csv',
  optimizeImages: true,
  enableAuditLog: true,
  lockSubmittedDocuments: false,
  globalLowStockAlerts: true
};

export const defaultCompanySettings: CompanySettings = {
  name: 'شركة كليك لحلول الأعمال والتقنية',
  nameEn: 'Click Business & Tech Solutions',
  abbr: 'CBTS',
  country: 'مصر',
  domain: 'All Modules',
  dateOfEstablishment: '2020-01-15',
  slogan: 'حلول متكاملة لإدارة وتخطيط موارد الشركات والمؤسسات',
  taxNumber: '123-456-789',
  commercialRecord: '104523',
  phone: '+20 2 2795 8400',
  email: 'contact@erpclick.eg',
  address: 'شارع التسعين الشمالي، التجمع الخامس، القاهرة، جمهورية مصر العربية',
  website: 'www.erpclick.eg',
  currency: 'EGP',
  currencySymbol: 'ج.م',
  taxRate: 14,
  invoicePrefix: 'INV-2026-',
  quotePrefix: 'QUO-2026-',
  purchasePrefix: 'PINV-2026-',
  journalPrefix: 'JV-2026-',
  paymentPrefix: 'PAY-2026-',
  stockEntryPrefix: 'STE-2026-',
  assetPrefix: 'AST-2026-',
  bankName: 'البنك الأهلي المصري - فرع الشركات',
  bankIban: 'EG380002000100000001234567890',
  bankAccount: '000100000001234567890',
  fiscalYear: '2026',
  chartOfAccountsTemplate: 'standard_arabic',
  defaultCashAccountId: 'acc-111',
  defaultBankAccountId: 'acc-112',
  defaultReceivableAccountId: 'acc-113',
  defaultInventoryAccountId: 'acc-114',
  defaultPayableAccountId: 'acc-211',
  defaultTaxAccountId: 'acc-212',
  defaultIncomeAccountId: 'acc-410',
  defaultExpenseAccountId: 'acc-510',
  defaultPayrollAccountId: 'acc-521',
  defaultCostCenterId: 'cc-110',
  defaultWarehouseId: 'wh-1',
  stockValuationMethod: 'Moving Average',
  enablePerpetualInventory: true,
  allowNegativeStock: false,
  defaultPaymentTerms: 'صافي خلال 30 يوم',
  defaultLetterhead: 'الترويسة الرسمية - المقر الرئيسي',
  defaultHolidayList: 'العطلات الرسمية - مصر',
  reportingCurrency: 'EGP'
};

export const secondCompanySettings: CompanySettings = {
  name: 'شركة كليك للتجارة والتوريدات العامة',
  nameEn: 'Click General Trading & Supplies Co.',
  abbr: 'CGTS',
  country: 'المملكة العربية السعودية',
  domain: 'Trading & Distribution',
  dateOfEstablishment: '2022-05-01',
  slogan: 'شريككم الموثوق في التوريدات التجارية واللوجستية',
  taxNumber: '310888999000003',
  commercialRecord: '1010998877',
  phone: '+966 11 458 9200',
  email: 'trading@erpclick.sa',
  address: 'طريق الملك فهد، العليا، الرياض، المملكة العربية السعودية',
  website: 'www.clicktrading.sa',
  currency: 'SAR',
  currencySymbol: 'ر.س',
  taxRate: 15,
  invoicePrefix: 'TRD-INV-',
  quotePrefix: 'TRD-QUO-',
  purchasePrefix: 'TRD-PINV-',
  journalPrefix: 'TRD-JV-',
  paymentPrefix: 'TRD-PAY-',
  stockEntryPrefix: 'TRD-STE-',
  assetPrefix: 'TRD-AST-',
  bankName: 'مصرف الراجحي - قطاع الأعمال',
  bankIban: 'SA4480000000608010167519',
  bankAccount: '608010167519',
  fiscalYear: '2026',
  chartOfAccountsTemplate: 'saudi_vat',
  defaultCashAccountId: 'c2-acc-111',
  defaultBankAccountId: 'c2-acc-112',
  defaultReceivableAccountId: 'c2-acc-113',
  defaultInventoryAccountId: 'c2-acc-114',
  defaultPayableAccountId: 'c2-acc-211',
  defaultTaxAccountId: 'c2-acc-212',
  defaultIncomeAccountId: 'c2-acc-410',
  defaultExpenseAccountId: 'c2-acc-510',
  defaultPayrollAccountId: 'c2-acc-521',
  defaultCostCenterId: 'c2-cc-110',
  defaultWarehouseId: 'c2-wh-1',
  stockValuationMethod: 'FIFO',
  enablePerpetualInventory: true,
  allowNegativeStock: false,
  defaultPaymentTerms: 'دفع فوري / تحويل بنكي',
  defaultLetterhead: 'ترويسة فرع الرياض التجاري',
  defaultHolidayList: 'العطلات الرسمية - السعودية',
  reportingCurrency: 'SAR'
};

export const sampleCompanies: Company[] = [
  {
    id: 'comp-1',
    code: 'COMP-01',
    abbr: 'CBTS',
    isGroup: true,
    isActive: true,
    createdAt: '2025-01-01T08:00:00Z',
    settings: defaultCompanySettings
  },
  {
    id: 'comp-2',
    code: 'COMP-02',
    abbr: 'CGTS',
    parentCompanyId: 'comp-1',
    isGroup: false,
    isActive: true,
    createdAt: '2025-06-15T09:00:00Z',
    settings: secondCompanySettings
  }
];

export const sampleBranches: Branch[] = [
  {
    id: 'br-cairo',
    companyId: 'comp-1',
    code: 'BR-CAI',
    nameAr: 'فرع القاهرة',
    nameEn: 'Cairo Branch',
    city: 'القاهرة',
    address: 'شارع التسعين الشمالي، التجمع الخامس، القاهرة الجديدة',
    phone: '+20 2 2795 8400',
    managerName: 'أ. كريم محمود',
    costCenterId: 'cc-110',
    warehouseId: 'wh-1',
    isDefault: true,
    isActive: true,
    notes: 'الفرع الرئيسي ومقر العمليات التشغيلية بالقاهرة',
    createdAt: '2025-01-10T08:00:00Z'
  },
  {
    id: 'br-sharqia',
    companyId: 'comp-1',
    code: 'BR-SHQ',
    nameAr: 'فرع الشرقية',
    nameEn: 'Sharqia Branch',
    city: 'الزقازيق - الشرقية',
    address: 'حي القومية، الزقازيق، محافظة الشرقية',
    phone: '+20 55 234 9100',
    managerName: 'م. عمر عبد الرحمن',
    costCenterId: 'cc-120',
    warehouseId: 'wh-2',
    isDefault: false,
    isActive: true,
    notes: 'فرع الدلتا والشرقية للمبيعات وخدمة العملاء',
    createdAt: '2025-03-01T09:00:00Z'
  },
  {
    id: 'br-giza',
    companyId: 'comp-1',
    code: 'BR-GIZ',
    nameAr: 'فرع الجيزة',
    nameEn: 'Giza Branch',
    city: 'الجيزة',
    address: 'شارع جامعة الدول العربية، المهندسين، الجيزة',
    phone: '+20 2 3304 5120',
    managerName: 'أ. سارة طارق',
    costCenterId: 'cc-120',
    warehouseId: 'wh-1',
    isDefault: false,
    isActive: true,
    notes: 'فرع غرب القاهرة والجيزة',
    createdAt: '2025-04-15T10:00:00Z'
  },
  {
    id: 'br-riyadh',
    companyId: 'comp-2',
    code: 'BR-RUH',
    nameAr: 'فرع الرياض الرئيسي',
    nameEn: 'Riyadh Main Branch',
    city: 'الرياض',
    address: 'طريق الملك فهد، حي العليا، الرياض',
    phone: '+966 11 458 9200',
    managerName: 'أ. فهد القحطاني',
    costCenterId: 'c2-cc-110',
    warehouseId: 'c2-wh-1',
    isDefault: true,
    isActive: true,
    notes: 'الفرع التشغيلي الرئيسي بالرياض',
    createdAt: '2025-06-15T09:00:00Z'
  },
  {
    id: 'br-jeddah',
    companyId: 'comp-2',
    code: 'BR-JED',
    nameAr: 'فرع جدة',
    nameEn: 'Jeddah Branch',
    city: 'جدة',
    address: 'طريق المدينة المنورة، جدة',
    phone: '+966 12 652 4400',
    managerName: 'أ. طارق الحربي',
    costCenterId: 'c2-cc-110',
    warehouseId: 'c2-wh-1',
    isDefault: false,
    isActive: true,
    notes: 'فرع المنطقة الغربية - جدة',
    createdAt: '2025-08-01T10:00:00Z'
  }
];

export const sampleFiscalYears: FiscalYear[] = [
  {
    id: 'fy-2025-c1',
    companyId: 'comp-1',
    name: '2025',
    yearStartDate: '2025-01-01',
    yearEndDate: '2025-12-31',
    isClosed: true,
    isDefault: false
  },
  {
    id: 'fy-2026-c1',
    companyId: 'comp-1',
    name: '2026',
    yearStartDate: '2026-01-01',
    yearEndDate: '2026-12-31',
    isClosed: false,
    isDefault: true
  },
  {
    id: 'fy-2026-c2',
    companyId: 'comp-2',
    name: '2026',
    yearStartDate: '2026-01-01',
    yearEndDate: '2026-12-31',
    isClosed: false,
    isDefault: true
  }
];

// ----------------------------------------------------
// COST CENTERS (مراكز التكلفة)
// ----------------------------------------------------
export const sampleCostCenters: CostCenter[] = [
  // Company 1 Cost Centers
  {
    id: 'cc-100',
    companyId: 'comp-1',
    code: 'CC-100',
    nameAr: 'مراكز تكلفة الشركة الرئيسية',
    nameEn: 'Main Company Cost Centers',
    isGroup: true,
    managerName: 'م. أحمد ممدوح',
    budget: 250000,
    isActive: true,
    notes: 'المجموعة الرئيسية لمراكز تكلفة شركة حلول الأعمال والتقنية',
    createdAt: '2026-01-01T08:00:00Z'
  },
  {
    id: 'cc-110',
    companyId: 'comp-1',
    code: 'CC-110',
    nameAr: 'الإدارة العامة والمالية',
    nameEn: 'General & Finance Administration',
    parentId: 'cc-100',
    isGroup: false,
    managerName: 'أ. سارة فهمي',
    budget: 85000,
    isActive: true,
    notes: 'يشمل الإيجار والمرافق والمصروفات الإدارية والعمومية',
    createdAt: '2026-01-01T08:00:00Z'
  },
  {
    id: 'cc-200',
    companyId: 'comp-1',
    code: 'CC-200',
    nameAr: 'المبيعات والتسويق الرقمي',
    nameEn: 'Sales & Digital Marketing',
    parentId: 'cc-100',
    isGroup: false,
    managerName: 'أ. محمود الشريف',
    budget: 45000,
    isActive: true,
    notes: 'متابعة تكاليف الحملات الإعلانية وإيرادات المبيعات والاشتراكات',
    createdAt: '2026-01-01T08:00:00Z'
  },
  {
    id: 'cc-300',
    companyId: 'comp-1',
    code: 'CC-300',
    nameAr: 'قطاع المشاريع والتنفيذ البرمجي',
    nameEn: 'Projects & Software Delivery',
    parentId: 'cc-100',
    isGroup: false,
    managerName: 'م. أحمد كمال الدين',
    budget: 90000,
    isActive: true,
    notes: 'تتبع تكاليف التطوير والسيرفرات السحابية ومشاريع العملاء',
    createdAt: '2026-01-01T08:00:00Z'
  },
  {
    id: 'cc-400',
    companyId: 'comp-1',
    code: 'CC-400',
    nameAr: 'المستودعات وتوريد العتاد',
    nameEn: 'Warehouses & Hardware Supply',
    parentId: 'cc-100',
    isGroup: false,
    managerName: 'أ. إبراهيم فتحي',
    budget: 60000,
    isActive: true,
    notes: 'مشتريات وتوريدات الأجهزة والخوادم والموزعات الشبكية',
    createdAt: '2026-01-01T08:00:00Z'
  },

  // Company 2 Cost Centers
  {
    id: 'cc-2-100',
    companyId: 'comp-2',
    code: 'CC-100',
    nameAr: 'مراكز تكلفة قطاع التجارة',
    nameEn: 'Trading Group Cost Centers',
    isGroup: true,
    managerName: 'سعود القحطاني',
    budget: 300000,
    isActive: true,
    createdAt: '2026-01-01T08:00:00Z'
  },
  {
    id: 'cc-2-110',
    companyId: 'comp-2',
    code: 'CC-110',
    nameAr: 'الإدارة المركزية بالرياض',
    nameEn: 'Riyadh Head Office',
    parentId: 'cc-2-100',
    isGroup: false,
    managerName: 'سعود القحطاني',
    budget: 100000,
    isActive: true,
    createdAt: '2026-01-01T08:00:00Z'
  },
  {
    id: 'cc-2-200',
    companyId: 'comp-2',
    code: 'CC-200',
    nameAr: 'المعارض والمبيعات التجارية',
    nameEn: 'Showrooms & Commercial Sales',
    parentId: 'cc-2-100',
    isGroup: false,
    managerName: 'ماجد العتيبي',
    budget: 120000,
    isActive: true,
    createdAt: '2026-01-01T08:00:00Z'
  },
  {
    id: 'cc-2-300',
    companyId: 'comp-2',
    code: 'CC-300',
    nameAr: 'اللوجستيات والشحن الدولي',
    nameEn: 'Logistics & Freight',
    parentId: 'cc-2-100',
    isGroup: false,
    managerName: 'طارق الدوسري',
    budget: 80000,
    isActive: true,
    createdAt: '2026-01-01T08:00:00Z'
  }
];

export function createStarterCostCenters(companyId: string): CostCenter[] {
  const now = new Date().toISOString();
  const rootId = `cc-${companyId}-root`;
  return [
    {
      id: rootId,
      companyId,
      code: 'CC-100',
      nameAr: 'مراكز التكلفة الرئيسية',
      nameEn: 'Main Cost Centers',
      isGroup: true,
      budget: 0,
      isActive: true,
      createdAt: now
    },
    {
      id: `cc-${companyId}-admin`,
      companyId,
      code: 'CC-110',
      nameAr: 'الإدارة العامة والمالية',
      nameEn: 'General & Finance',
      parentId: rootId,
      isGroup: false,
      budget: 0,
      isActive: true,
      createdAt: now
    },
    {
      id: `cc-${companyId}-sales`,
      companyId,
      code: 'CC-200',
      nameAr: 'المبيعات والتسويق',
      nameEn: 'Sales & Marketing',
      parentId: rootId,
      isGroup: false,
      budget: 0,
      isActive: true,
      createdAt: now
    },
    {
      id: `cc-${companyId}-ops`,
      companyId,
      code: 'CC-300',
      nameAr: 'العمليات والتنفيذ',
      nameEn: 'Operations & Delivery',
      parentId: rootId,
      isGroup: false,
      budget: 0,
      isActive: true,
      createdAt: now
    }
  ];
}

// ----------------------------------------------------
// WAREHOUSES (المستودعات)
// ----------------------------------------------------
export const sampleWarehouses: Warehouse[] = [
  { id: 'wh-main', companyId: 'comp-1', code: 'WH-MAIN', name: 'المستودع المركزي الرئيسي - القاهرة', location: 'المنطقة الصناعية، العبور', managerName: 'إبراهيم فتحي', isDefault: true },
  { id: 'wh-show', companyId: 'comp-1', code: 'WH-SHOW', name: 'مستودع التجمع ونقطة التوزيع', location: 'التجمع الخامس، القاهرة', managerName: 'ماجد العتيبي', isDefault: false },
  { id: 'wh-transit', companyId: 'comp-1', code: 'WH-TRN', name: 'بضاعة بالطريق والشحن اللوجستي', location: 'الميناء الجاف', managerName: 'طارق الدوسري', isDefault: false },
  { id: 'wh-c2-main', companyId: 'comp-2', code: 'WH-RYD', name: 'المستودع التجاري المركزي - الرياض', location: 'حي السلي، الرياض', managerName: 'سعود القحطاني', isDefault: true },
  { id: 'wh-c2-jed', companyId: 'comp-2', code: 'WH-JED', name: 'مستودع المنطقة الغربية - جدة', location: 'المنطقة اللوجستية، جدة', managerName: 'فهد الحربي', isDefault: false }
];

// ----------------------------------------------------
// CHART OF ACCOUNTS (دليل الحسابات الشجري)
// ----------------------------------------------------
export const sampleChartOfAccounts: AccountNode[] = [
  // 1. Assets (الأصول)
  { id: 'acc-1', companyId: 'comp-1', code: '1000', nameAr: 'الأصول', nameEn: 'Assets', rootType: 'Asset', isGroup: true, balance: 485000 },
  { id: 'acc-11', companyId: 'comp-1', code: '1100', nameAr: 'الأصول المتداولة', nameEn: 'Current Assets', rootType: 'Asset', parentId: 'acc-1', isGroup: true, balance: 345000 },
  { id: 'acc-111', companyId: 'comp-1', code: '1110', nameAr: 'النقدية وما في حكمها - الخزينة الرئيسية', nameEn: 'Cash on Hand', rootType: 'Asset', parentId: 'acc-11', isGroup: false, balance: 45000 },
  { id: 'acc-112', companyId: 'comp-1', code: '1120', nameAr: 'حساب البنك الأهلي الجاري', nameEn: 'National Bank Current Account', rootType: 'Asset', parentId: 'acc-11', isGroup: false, balance: 185000 },
  { id: 'acc-113', companyId: 'comp-1', code: '1130', nameAr: 'حسابات الذمم المدينة (العملاء)', nameEn: 'Accounts Receivable (Debtors)', rootType: 'Asset', parentId: 'acc-11', isGroup: false, balance: 70500 },
  { id: 'acc-114', companyId: 'comp-1', code: '1140', nameAr: 'مخزون البضائع والمنتجات', nameEn: 'Stock in Hand / Inventory', rootType: 'Asset', parentId: 'acc-11', isGroup: false, balance: 44500 },
  { id: 'acc-116', companyId: 'comp-1', code: '1160', nameAr: 'العهد النقدية وسلف الموظفين', nameEn: 'Petty Cash & Custodies', rootType: 'Asset', parentId: 'acc-11', isGroup: false, balance: 0 },
  { id: 'acc-12', companyId: 'comp-1', code: '1200', nameAr: 'الأصول غير المتداولة (الثابتة)', nameEn: 'Fixed Assets', rootType: 'Asset', parentId: 'acc-1', isGroup: true, balance: 140000 },
  { id: 'acc-121', companyId: 'comp-1', code: '1210', nameAr: 'الأجهزة والمعدات والخوادم', nameEn: 'Office & IT Equipment', rootType: 'Asset', parentId: 'acc-12', isGroup: false, balance: 140000 },

  // 2. Liabilities (الخصوم / الالتزامات)
  { id: 'acc-2', companyId: 'comp-1', code: '2000', nameAr: 'الالتزامات والخصوم', nameEn: 'Liabilities', rootType: 'Liability', isGroup: true, balance: 95000 },
  { id: 'acc-21', companyId: 'comp-1', code: '2100', nameAr: 'الالتزامات المتداولة', nameEn: 'Current Liabilities', rootType: 'Liability', parentId: 'acc-2', isGroup: true, balance: 95000 },
  { id: 'acc-211', companyId: 'comp-1', code: '2110', nameAr: 'حسابات الذمم الدائنة (الموردين)', nameEn: 'Accounts Payable (Creditors)', rootType: 'Liability', parentId: 'acc-21', isGroup: false, balance: 68000 },
  { id: 'acc-212', companyId: 'comp-1', code: '2120', nameAr: 'ضريبة القيمة المضافة المستحقة (VAT)', nameEn: 'VAT Payable', rootType: 'Liability', parentId: 'acc-21', isGroup: false, balance: 27000 },

  // 3. Equity (حقوق الملكية)
  { id: 'acc-3', companyId: 'comp-1', code: '3000', nameAr: 'حقوق الملكية', nameEn: 'Equity', rootType: 'Equity', isGroup: true, balance: 250000 },
  { id: 'acc-31', companyId: 'comp-1', code: '3100', nameAr: 'رأس مال المنشأة', nameEn: 'Share Capital', rootType: 'Equity', parentId: 'acc-3', isGroup: false, balance: 200000 },
  { id: 'acc-32', companyId: 'comp-1', code: '3200', nameAr: 'الأرباح المبقاة والمدورة', nameEn: 'Retained Earnings', rootType: 'Equity', parentId: 'acc-3', isGroup: false, balance: 50000 },

  // 4. Income (الإيرادات)
  { id: 'acc-4', companyId: 'comp-1', code: '4000', nameAr: 'الإيرادات والمبيعات', nameEn: 'Income', rootType: 'Income', isGroup: true, balance: 285000 },
  { id: 'acc-41', companyId: 'comp-1', code: '4100', nameAr: 'إيرادات مبيعات الخدمات والحلول البرمجية', nameEn: 'Software & Service Revenue', rootType: 'Income', parentId: 'acc-4', isGroup: false, balance: 215000 },
  { id: 'acc-42', companyId: 'comp-1', code: '4200', nameAr: 'إيرادات مبيعات الأجهزة والعتاد', nameEn: 'Hardware Sales Revenue', rootType: 'Income', parentId: 'acc-4', isGroup: false, balance: 70000 },

  // 5. Expenses (المصروفات وتكلفة النشاط)
  { id: 'acc-5', companyId: 'comp-1', code: '5000', nameAr: 'المصروفات والتكاليف', nameEn: 'Expenses', rootType: 'Expense', isGroup: true, balance: 145000 },
  { id: 'acc-51', companyId: 'comp-1', code: '5100', nameAr: 'تكلفة البضاعة المباعة (COGS)', nameEn: 'Cost of Goods Sold', rootType: 'Expense', parentId: 'acc-5', isGroup: false, balance: 58000 },
  { id: 'acc-52', companyId: 'comp-1', code: '5200', nameAr: 'رواتب وأجور الموظفين والبدلات', nameEn: 'Salaries & Benefits', rootType: 'Expense', parentId: 'acc-5', isGroup: false, balance: 65000 },
  { id: 'acc-53', companyId: 'comp-1', code: '5300', nameAr: 'إيجارات ومرافق وخدمات عامة', nameEn: 'Rent & Utilities', rootType: 'Expense', parentId: 'acc-5', isGroup: false, balance: 22000 },

  // Company 2 Chart of Accounts
  { id: 'c2-acc-1', companyId: 'comp-2', code: '1000', nameAr: 'الأصول', nameEn: 'Assets', rootType: 'Asset', isGroup: true, balance: 420000 },
  { id: 'c2-acc-11', companyId: 'comp-2', code: '1100', nameAr: 'الأصول المتداولة', nameEn: 'Current Assets', rootType: 'Asset', parentId: 'c2-acc-1', isGroup: true, balance: 420000 },
  { id: 'c2-acc-111', companyId: 'comp-2', code: '1110', nameAr: 'خزينة المبيعات النقدية', nameEn: 'Main Cash Box', rootType: 'Asset', parentId: 'c2-acc-11', isGroup: false, balance: 35000 },
  { id: 'c2-acc-112', companyId: 'comp-2', code: '1120', nameAr: 'حساب مصرف الراجحي التجاري', nameEn: 'Al Rajhi Trading Bank', rootType: 'Asset', parentId: 'c2-acc-11', isGroup: false, balance: 215000 },
  { id: 'c2-acc-113', companyId: 'comp-2', code: '1130', nameAr: 'ذمم العملاء التجارية', nameEn: 'Trade Receivables', rootType: 'Asset', parentId: 'c2-acc-11', isGroup: false, balance: 55000 },
  { id: 'c2-acc-114', companyId: 'comp-2', code: '1140', nameAr: 'مخزون البضائع التجارية', nameEn: 'Trading Inventory', rootType: 'Asset', parentId: 'c2-acc-11', isGroup: false, balance: 115000 },
  { id: 'c2-acc-116', companyId: 'comp-2', code: '1160', nameAr: 'العهد النقدية وسلف الموظفين', nameEn: 'Petty Cash & Custodies', rootType: 'Asset', parentId: 'c2-acc-11', isGroup: false, balance: 0 },
  { id: 'c2-acc-2', companyId: 'comp-2', code: '2000', nameAr: 'الالتزامات', nameEn: 'Liabilities', rootType: 'Liability', isGroup: true, balance: 75000 },
  { id: 'c2-acc-21', companyId: 'comp-2', code: '2100', nameAr: 'الالتزامات المتداولة', nameEn: 'Current Liabilities', rootType: 'Liability', parentId: 'c2-acc-2', isGroup: true, balance: 75000 },
  { id: 'c2-acc-211', companyId: 'comp-2', code: '2110', nameAr: 'ذمم الموردين التجاريين', nameEn: 'Trade Payables', rootType: 'Liability', parentId: 'c2-acc-21', isGroup: false, balance: 55000 },
  { id: 'c2-acc-212', companyId: 'comp-2', code: '2120', nameAr: 'ضريبة القيمة المضافة', nameEn: 'VAT Payable', rootType: 'Liability', parentId: 'c2-acc-21', isGroup: false, balance: 20000 },
  { id: 'c2-acc-3', companyId: 'comp-2', code: '3000', nameAr: 'حقوق الملكية', nameEn: 'Equity', rootType: 'Equity', isGroup: true, balance: 260000 },
  { id: 'c2-acc-31', companyId: 'comp-2', code: '3100', nameAr: 'رأس مال الشركة التجارية', nameEn: 'Trading Share Capital', rootType: 'Equity', parentId: 'c2-acc-3', isGroup: false, balance: 260000 },
  { id: 'c2-acc-4', companyId: 'comp-2', code: '4000', nameAr: 'إيرادات المبيعات التجارية', nameEn: 'Trading Revenue', rootType: 'Income', isGroup: true, balance: 195000 },
  { id: 'c2-acc-41', companyId: 'comp-2', code: '4100', nameAr: 'مبيعات الجملة والتوريدات', nameEn: 'Wholesale & Supply Sales', rootType: 'Income', parentId: 'c2-acc-4', isGroup: false, balance: 195000 },
  { id: 'c2-acc-5', companyId: 'comp-2', code: '5000', nameAr: 'المصروفات والتكاليف التجارية', nameEn: 'Trading Expenses', rootType: 'Expense', isGroup: true, balance: 110000 },
  { id: 'c2-acc-51', companyId: 'comp-2', code: '5100', nameAr: 'تكلفة المشتريات المباعة', nameEn: 'Cost of Goods Sold', rootType: 'Expense', parentId: 'c2-acc-5', isGroup: false, balance: 75000 },
  { id: 'c2-acc-52', companyId: 'comp-2', code: '5200', nameAr: 'مصاريف الشحن والتشغيل والرواتب', nameEn: 'Freight, Ops & Salaries', rootType: 'Expense', parentId: 'c2-acc-5', isGroup: false, balance: 35000 }
];

export function createStarterChartOfAccounts(
  companyId: string,
  template: 'standard_arabic' | 'saudi_vat' | 'lean_starter' = 'standard_arabic'
): AccountNode[] {
  if (template === 'lean_starter') {
    const p = (id: string) => `${companyId}-${id}`;
    return [
      { id: p('acc-1'), companyId, code: '1000', nameAr: 'الأصول', nameEn: 'Assets', rootType: 'Asset', isGroup: true, balance: 0 },
      { id: p('acc-111'), companyId, code: '1110', nameAr: 'النقدية والصندوق', nameEn: 'Cash on Hand', rootType: 'Asset', parentId: p('acc-1'), isGroup: false, balance: 0 },
      { id: p('acc-112'), companyId, code: '1120', nameAr: 'الحساب البنكي', nameEn: 'Bank Account', rootType: 'Asset', parentId: p('acc-1'), isGroup: false, balance: 0 },
      { id: p('acc-113'), companyId, code: '1130', nameAr: 'ذمم العملاء', nameEn: 'Accounts Receivable', rootType: 'Asset', parentId: p('acc-1'), isGroup: false, balance: 0 },
      { id: p('acc-114'), companyId, code: '1140', nameAr: 'المخزون', nameEn: 'Inventory', rootType: 'Asset', parentId: p('acc-1'), isGroup: false, balance: 0 },
      { id: p('acc-116'), companyId, code: '1160', nameAr: 'العهد النقدية وسلف الموظفين', nameEn: 'Petty Cash & Custodies', rootType: 'Asset', parentId: p('acc-1'), isGroup: false, balance: 0 },
      { id: p('acc-2'), companyId, code: '2000', nameAr: 'الالتزامات', nameEn: 'Liabilities', rootType: 'Liability', isGroup: true, balance: 0 },
      { id: p('acc-211'), companyId, code: '2110', nameAr: 'ذمم الموردين', nameEn: 'Accounts Payable', rootType: 'Liability', parentId: p('acc-2'), isGroup: false, balance: 0 },
      { id: p('acc-212'), companyId, code: '2120', nameAr: 'ضريبة القيمة المضافة', nameEn: 'VAT Payable', rootType: 'Liability', parentId: p('acc-2'), isGroup: false, balance: 0 },
      { id: p('acc-3'), companyId, code: '3000', nameAr: 'حقوق الملكية', nameEn: 'Equity', rootType: 'Equity', isGroup: true, balance: 0 },
      { id: p('acc-31'), companyId, code: '3100', nameAr: 'رأس المال', nameEn: 'Share Capital', rootType: 'Equity', parentId: p('acc-3'), isGroup: false, balance: 0 },
      { id: p('acc-4'), companyId, code: '4000', nameAr: 'الإيرادات', nameEn: 'Income', rootType: 'Income', isGroup: true, balance: 0 },
      { id: p('acc-41'), companyId, code: '4100', nameAr: 'إيرادات النشاط والمبيعات', nameEn: 'Operating Revenue', rootType: 'Income', parentId: p('acc-4'), isGroup: false, balance: 0 },
      { id: p('acc-5'), companyId, code: '5000', nameAr: 'المصروفات والتكاليف', nameEn: 'Expenses', rootType: 'Expense', isGroup: true, balance: 0 },
      { id: p('acc-51'), companyId, code: '5100', nameAr: 'تكلفة المبيعات', nameEn: 'Cost of Goods Sold', rootType: 'Expense', parentId: p('acc-5'), isGroup: false, balance: 0 },
      { id: p('acc-521'), companyId, code: '5210', nameAr: 'الرواتب والمصروفات العمومية', nameEn: 'Payroll & General Expenses', rootType: 'Expense', parentId: p('acc-5'), isGroup: false, balance: 0 }
    ];
  }

  if (template === 'saudi_vat') {
    const p = (id: string) => `${companyId}-${id}`;
    return [
      { id: p('acc-1'), companyId, code: '1000', nameAr: 'الأصول', nameEn: 'Assets', rootType: 'Asset', isGroup: true, balance: 0 },
      { id: p('acc-11'), companyId, code: '1100', nameAr: 'الأصول المتداولة', nameEn: 'Current Assets', rootType: 'Asset', parentId: p('acc-1'), isGroup: true, balance: 0 },
      { id: p('acc-111'), companyId, code: '1110', nameAr: 'الصندوق النقدي الرئيسي', nameEn: 'Main Cash Box', rootType: 'Asset', parentId: p('acc-11'), isGroup: false, balance: 0 },
      { id: p('acc-112'), companyId, code: '1120', nameAr: 'الحساب البنكي التجاري', nameEn: 'Commercial Bank Account', rootType: 'Asset', parentId: p('acc-11'), isGroup: false, balance: 0 },
      { id: p('acc-113'), companyId, code: '1130', nameAr: 'ذمم العملاء المدينة', nameEn: 'Trade Receivables', rootType: 'Asset', parentId: p('acc-11'), isGroup: false, balance: 0 },
      { id: p('acc-114'), companyId, code: '1140', nameAr: 'مخزون البضائع والمواد', nameEn: 'Inventory Stock', rootType: 'Asset', parentId: p('acc-11'), isGroup: false, balance: 0 },
      { id: p('acc-115'), companyId, code: '1150', nameAr: 'ضريبة مدخلات قابلة للاسترداد (Input VAT)', nameEn: 'Input VAT Recoverable', rootType: 'Asset', parentId: p('acc-11'), isGroup: false, balance: 0 },
      { id: p('acc-116'), companyId, code: '1160', nameAr: 'العهد النقدية وسلف الموظفين', nameEn: 'Petty Cash & Custodies', rootType: 'Asset', parentId: p('acc-11'), isGroup: false, balance: 0 },
      { id: p('acc-12'), companyId, code: '1200', nameAr: 'الأصول الثابتة', nameEn: 'Fixed Assets', rootType: 'Asset', parentId: p('acc-1'), isGroup: true, balance: 0 },
      { id: p('acc-121'), companyId, code: '1210', nameAr: 'الممتلكات والآلات والمعدات', nameEn: 'Property & Equipment', rootType: 'Asset', parentId: p('acc-12'), isGroup: false, balance: 0 },
      { id: p('acc-2'), companyId, code: '2000', nameAr: 'الالتزامات والخصوم', nameEn: 'Liabilities', rootType: 'Liability', isGroup: true, balance: 0 },
      { id: p('acc-21'), companyId, code: '2100', nameAr: 'الالتزامات المتداولة', nameEn: 'Current Liabilities', rootType: 'Liability', parentId: p('acc-2'), isGroup: true, balance: 0 },
      { id: p('acc-211'), companyId, code: '2110', nameAr: 'ذمم الموردين الدائنة', nameEn: 'Trade Payables', rootType: 'Liability', parentId: p('acc-21'), isGroup: false, balance: 0 },
      { id: p('acc-212'), companyId, code: '2120', nameAr: 'ضريبة القيمة المضافة المستحقة (Output VAT)', nameEn: 'Output VAT Payable', rootType: 'Liability', parentId: p('acc-21'), isGroup: false, balance: 0 },
      { id: p('acc-3'), companyId, code: '3000', nameAr: 'حقوق الملكية', nameEn: 'Equity', rootType: 'Equity', isGroup: true, balance: 0 },
      { id: p('acc-31'), companyId, code: '3100', nameAr: 'رأس المال المدفوع', nameEn: 'Paid-in Capital', rootType: 'Equity', parentId: p('acc-3'), isGroup: false, balance: 0 },
      { id: p('acc-32'), companyId, code: '3200', nameAr: 'الأرباح المبقاة', nameEn: 'Retained Earnings', rootType: 'Equity', parentId: p('acc-3'), isGroup: false, balance: 0 },
      { id: p('acc-4'), companyId, code: '4000', nameAr: 'الإيرادات والمبيعات', nameEn: 'Revenue & Sales', rootType: 'Income', isGroup: true, balance: 0 },
      { id: p('acc-41'), companyId, code: '4100', nameAr: 'مبيعات البضائع والمنتجات', nameEn: 'Product Sales', rootType: 'Income', parentId: p('acc-4'), isGroup: false, balance: 0 },
      { id: p('acc-42'), companyId, code: '4200', nameAr: 'إيرادات الخدمات والاستشارات', nameEn: 'Service Revenue', rootType: 'Income', parentId: p('acc-4'), isGroup: false, balance: 0 },
      { id: p('acc-5'), companyId, code: '5000', nameAr: 'التكاليف والمصروفات', nameEn: 'Costs & Expenses', rootType: 'Expense', isGroup: true, balance: 0 },
      { id: p('acc-51'), companyId, code: '5100', nameAr: 'تكلفة البضاعة المباعة (COGS)', nameEn: 'Cost of Goods Sold', rootType: 'Expense', parentId: p('acc-5'), isGroup: false, balance: 0 },
      { id: p('acc-52'), companyId, code: '5210', nameAr: 'الرواتب والأجور ومزايا الموظفين', nameEn: 'Salaries & Wages', rootType: 'Expense', parentId: p('acc-5'), isGroup: false, balance: 0 },
      { id: p('acc-53'), companyId, code: '5300', nameAr: 'مصروفات التشغيل والإيجار والكهرباء', nameEn: 'Operating & Admin Expenses', rootType: 'Expense', parentId: p('acc-5'), isGroup: false, balance: 0 }
    ];
  }

  const baseNodes = sampleChartOfAccounts.filter(n => n.companyId === 'comp-1');
  const idMap: Record<string, string> = {};
  baseNodes.forEach(n => {
    idMap[n.id] = `${companyId}-${n.id}`;
  });
  return baseNodes.map(n => ({
    ...n,
    id: idMap[n.id],
    companyId,
    parentId: n.parentId ? idMap[n.parentId] : undefined,
    balance: 0
  }));
}

// ----------------------------------------------------
// SUPPLIERS (الموردين)
// ----------------------------------------------------
export const sampleSuppliers: Supplier[] = [
  {
    id: 'sup-1',
    companyId: 'comp-1',
    name: 'م. سليمان الرويس',
    companyName: 'شركة السيرفرات والعتاد المتقدم',
    email: 'info@advanced-hardware.sa',
    phone: '+966 11 234 5678',
    city: 'الرياض',
    address: 'شارع الضباب، حي العليا',
    taxNumber: '300998877100003',
    category: 'أجهزة وشبكات',
    totalPurchased: 84000,
    totalPaid: 54000,
    balanceDue: 30000,
    notes: 'المورد المعتمد لأجهزة الخوادم وحلول النسخ الاحتياطي',
    createdAt: '2026-01-05'
  },
  {
    id: 'sup-2',
    companyId: 'comp-1',
    name: 'خالد عبد الله النجار',
    companyName: 'مؤسسة التقنية السحابية وشبكات البيانات',
    email: 'contact@cloud-data.com',
    phone: '+966 12 654 3210',
    city: 'جدة',
    address: 'طريق المدينة المنورة',
    taxNumber: '301223344500003',
    category: 'سيرفرات واستضافة',
    totalPurchased: 45000,
    totalPaid: 45000,
    balanceDue: 0,
    notes: 'موزع تراخيص سحابية ومساحات تخزين',
    createdAt: '2026-01-12'
  },
  {
    id: 'sup-3',
    companyId: 'comp-1',
    name: 'أحمد نبيل العوضي',
    companyName: 'شركة النظم الذكية للاتصالات',
    email: 'sales@smart-telecom.sa',
    phone: '+966 13 887 6543',
    city: 'الدمام',
    address: 'طريق الظهران، الخبر',
    taxNumber: '302556677800003',
    category: 'كابلات وسويتشات',
    totalPurchased: 38000,
    totalPaid: 20000,
    balanceDue: 18000,
    notes: 'توريد كابلات الفايبر وموزعات الشبكة PoE',
    createdAt: '2026-02-01'
  },
  {
    id: 'c2-sup-1',
    companyId: 'comp-2',
    name: 'سلمان فهد الدوسري',
    companyName: 'شركة النخبة لتجهيزات المستودعات والباركود',
    email: 'supply@nokhba-pos.sa',
    phone: '+966 11 555 8899',
    city: 'الرياض',
    address: 'الحي الصناعي، طريق الخرج',
    taxNumber: '310445566700003',
    category: 'أجهزة نقاط بيع ومستودعات',
    totalPurchased: 51750,
    totalPaid: 51750,
    balanceDue: 0,
    notes: 'المورد الرئيسي لأجهزة الباركود والطابعات الحرارية',
    createdAt: '2026-01-15'
  }
];

// ----------------------------------------------------
// PURCHASE INVOICES (فواتير المشتريات)
// ----------------------------------------------------
export const samplePurchaseInvoices: PurchaseInvoice[] = [
  {
    id: 'pinv-001',
    companyId: 'comp-1',
    billNumber: 'PINV-2026-001',
    supplierInvoiceNo: 'SUP-INV-8812',
    supplierId: 'sup-1',
    supplierName: 'شركة السيرفرات والعتاد المتقدم',
    billDate: '2026-02-01',
    dueDate: '2026-03-01',
    warehouseId: 'wh-main',
    costCenterId: 'cc-400',
    costCenterName: 'المستودعات وتوريد العتاد',
    items: [
      {
        id: 'pi-1',
        description: 'جهاز خادم محلي مصغر (Mini Rack Server Quad-Core)',
        quantity: 5,
        unitPrice: 5900,
        discountPercent: 0,
        taxPercent: 14,
        total: 33630,
        productId: 'p4',
        warehouseId: 'wh-main'
      }
    ],
    subtotal: 29500,
    totalTax: 4130,
    grandTotal: 33630,
    amountPaid: 33630,
    status: 'paid',
    notes: 'تم استلام الشحنة وفحصها بالمستودع المركزي وسدادها بالكامل',
    createdAt: '2026-02-01T10:00:00Z'
  },
  {
    id: 'pinv-002',
    companyId: 'comp-1',
    billNumber: 'PINV-2026-002',
    supplierInvoiceNo: 'SUP-INV-9044',
    supplierId: 'sup-3',
    supplierName: 'شركة النظم الذكية للاتصالات',
    billDate: '2026-02-18',
    dueDate: '2026-03-18',
    warehouseId: 'wh-main',
    costCenterId: 'cc-400',
    costCenterName: 'المستودعات وتوريد العتاد',
    items: [
      {
        id: 'pi-2',
        description: 'موزع شبكة سويتش مدار 48 منفذ PoE Gigabit',
        quantity: 10,
        unitPrice: 2400,
        discountPercent: 5,
        taxPercent: 14,
        total: 25992,
        productId: 'p5',
        warehouseId: 'wh-main'
      }
    ],
    subtotal: 22800,
    totalTax: 3192,
    grandTotal: 25992,
    amountPaid: 10000,
    status: 'partial',
    notes: 'تم سداد دفعة مقدمة والمتبقي خلال 30 يوماً',
    createdAt: '2026-02-18T14:30:00Z'
  },
  {
    id: 'c2-pinv-001',
    companyId: 'comp-2',
    billNumber: 'TRD-PINV-001',
    supplierInvoiceNo: 'NKH-2026-410',
    supplierId: 'c2-sup-1',
    supplierName: 'شركة النخبة لتجهيزات المستودعات والباركود',
    billDate: '2026-02-12',
    dueDate: '2026-03-12',
    warehouseId: 'wh-c2-main',
    costCenterId: 'cc-2-300',
    costCenterName: 'اللوجستيات والشحن الدولي',
    items: [
      {
        id: 'c2-pi-1',
        description: 'جهاز قارئ باركود لاسلكي صناعي طويل المدى',
        quantity: 30,
        unitPrice: 1500,
        discountPercent: 0,
        taxPercent: 15,
        total: 51750,
        productId: 'c2-p1',
        warehouseId: 'wh-c2-main'
      }
    ],
    subtotal: 45000,
    totalTax: 6750,
    grandTotal: 51750,
    amountPaid: 51750,
    status: 'paid',
    notes: 'تم التوريد لمستودع الرياض وسداد القيمة كاملة بتحويل بنكي',
    createdAt: '2026-02-12T10:00:00Z'
  },
  {
    id: 'po-001',
    companyId: 'comp-1',
    docType: 'purchase_order',
    billNumber: 'PO-2026-001',
    supplierId: 'sup-2',
    supplierName: 'مؤسسة الحلول السحابية للبنية التحتية',
    billDate: '2026-03-04',
    dueDate: '2026-03-20',
    warehouseId: 'wh-main',
    costCenterId: 'cc-400',
    costCenterName: 'المستودعات وتوريد العتاد',
    items: [
      {
        id: 'po-i-1',
        description: 'موزع شبكة سويتش مدار 48 منفذ PoE Gigabit',
        quantity: 6,
        unitPrice: 2400,
        discountPercent: 0,
        taxPercent: 14,
        total: 16416,
        productId: 'p5',
        warehouseId: 'wh-main'
      }
    ],
    subtotal: 14400,
    totalTax: 2016,
    grandTotal: 16416,
    amountPaid: 0,
    status: 'submitted',
    notes: 'طلب شراء معتمد بانتظار توريد المورد وإصدار الفاتورة',
    createdAt: '2026-03-04T09:30:00Z'
  }
];

// ----------------------------------------------------
// JOURNAL ENTRIES (قيود اليومية المحاسبية)
// ----------------------------------------------------
export const sampleJournalEntries: JournalEntry[] = [
  {
    id: 'jv-001',
    companyId: 'comp-1',
    entryNumber: 'JV-2026-001',
    date: '2026-02-01',
    postingDate: '2026-02-01',
    status: 'submitted',
    remarks: 'قيد إثبات استلام وتوريد شحنة الخوادم إلى المستودع المركزي (PINV-2026-001)',
    reference: 'PINV-2026-001',
    totalDebit: 33925,
    totalCredit: 33925,
    lines: [
      { id: 'jl-1', accountId: 'acc-114', accountCode: '1140', accountName: 'مخزون البضائع والمنتجات', debit: 29500, credit: 0, costCenterId: 'cc-400', costCenterName: 'المستودعات وتوريد العتاد', notes: 'إضافة مخزون الخوادم' },
      { id: 'jl-2', accountId: 'acc-212', accountCode: '2120', accountName: 'ضريبة القيمة المضافة المستحقة (VAT)', debit: 4425, credit: 0, costCenterId: 'cc-110', costCenterName: 'الإدارة العامة والمالية', notes: 'ضريبة مدخلات قابلة للاسترداد' },
      { id: 'jl-3', accountId: 'acc-112', accountCode: '1120', accountName: 'حساب البنك الأهلي الجاري', debit: 0, credit: 33925, costCenterId: 'cc-400', costCenterName: 'المستودعات وتوريد العتاد', notes: 'سداد تحويل بنكي للمورد' }
    ],
    createdAt: '2026-02-01T11:00:00Z'
  },
  {
    id: 'jv-002',
    companyId: 'comp-1',
    entryNumber: 'JV-2026-002',
    date: '2026-02-15',
    postingDate: '2026-02-15',
    status: 'submitted',
    remarks: 'قيد إثبات إيراد فاتورة مبيعات مجموعة المدى وتكلفة البضاعة المباعة (SINV-2026-001)',
    reference: 'SINV-2026-001',
    totalDebit: 47932,
    totalCredit: 47932,
    lines: [
      { id: 'jl-4', accountId: 'acc-112', accountCode: '1120', accountName: 'حساب البنك الأهلي الجاري', debit: 47932, credit: 0, costCenterId: 'cc-200', costCenterName: 'المبيعات والتسويق الرقمي', notes: 'تحصيل قيمة الفاتورة بنكياً' },
      { id: 'jl-5', accountId: 'acc-41', accountCode: '4100', accountName: 'إيرادات مبيعات الخدمات والحلول البرمجية', debit: 0, credit: 41680, costCenterId: 'cc-300', costCenterName: 'قطاع المشاريع والتنفيذ البرمجي', notes: 'إيراد الخدمات' },
      { id: 'jl-6', accountId: 'acc-212', accountCode: '2120', accountName: 'ضريبة القيمة المضافة المستحقة (VAT)', debit: 0, credit: 6252, costCenterId: 'cc-110', costCenterName: 'الإدارة العامة والمالية', notes: 'ضريبة مخرجات مستحقة' }
    ],
    createdAt: '2026-02-15T10:30:00Z'
  },
  {
    id: 'jv-003',
    companyId: 'comp-1',
    entryNumber: 'JV-2026-003',
    date: '2026-03-01',
    postingDate: '2026-03-01',
    status: 'draft',
    remarks: 'قيد تسوية مصروفات إدارية وضيافة شهرية - بانتظار التأكيد والاعتماد',
    reference: 'ADJ-2026-03',
    totalDebit: 820,
    totalCredit: 820,
    lines: [
      { id: 'jl-7', accountId: 'acc-53', accountCode: '5300', accountName: 'إيجارات ومرافق وخدمات عامة', debit: 820, credit: 0, costCenterId: 'cc-110', costCenterName: 'الإدارة العامة والمالية', notes: 'مستلزمات مكتبية وضيافة' },
      { id: 'jl-8', accountId: 'acc-111', accountCode: '1110', accountName: 'النقدية وما في حكمها - الخزينة الرئيسية', debit: 0, credit: 820, costCenterId: 'cc-110', costCenterName: 'الإدارة العامة والمالية', notes: 'منصرف نقدي من الخزينة' }
    ],
    createdAt: '2026-03-01T12:00:00Z'
  },
  {
    id: 'c2-jv-001',
    companyId: 'comp-2',
    entryNumber: 'TRD-JV-001',
    date: '2026-02-12',
    postingDate: '2026-02-12',
    status: 'submitted',
    remarks: 'إثبات توريد شحنة التجهيزات اللوجستية لمستودع الرياض',
    reference: 'TRD-PINV-001',
    totalDebit: 51750,
    totalCredit: 51750,
    lines: [
      { id: 'c2-jl-1', accountId: 'c2-acc-114', accountCode: '1140', accountName: 'مخزون البضائع التجارية', debit: 45000, credit: 0, costCenterId: 'cc-2-300', costCenterName: 'اللوجستيات والشحن الدولي', notes: 'شحنة أجهزة قارئ باركود وطابعات' },
      { id: 'c2-jl-2', accountId: 'c2-acc-212', accountCode: '2120', accountName: 'ضريبة القيمة المضافة', debit: 6750, credit: 0, costCenterId: 'cc-2-110', costCenterName: 'الإدارة المركزية بالرياض', notes: 'ضريبة المدخلات' },
      { id: 'c2-jl-3', accountId: 'c2-acc-112', accountCode: '1120', accountName: 'حساب مصرف الراجحي التجاري', debit: 0, credit: 51750, costCenterId: 'cc-2-300', costCenterName: 'اللوجستيات والشحن الدولي', notes: 'تحويل للمورد' }
    ],
    createdAt: '2026-02-12T10:00:00Z'
  }
];

// ----------------------------------------------------
// PAYMENT ENTRIES (سندات القبض والصرف والمصروفات)
// ----------------------------------------------------
export const samplePaymentEntries: PaymentEntry[] = [
  {
    id: 'pay-001',
    companyId: 'comp-1',
    paymentNumber: 'REC-2026-001',
    type: 'receive',
    partyType: 'client',
    partyId: 'c1',
    partyName: 'مجموعة المدى للمقاولات والتطوير',
    costCenterId: 'cc-300',
    costCenterName: 'قطاع المشاريع والتنفيذ البرمجي',
    amount: 47932,
    date: '2026-02-15',
    modeOfPayment: 'bank_transfer',
    bankOrCashAccountId: 'acc-112',
    referenceNumber: 'TX-BNK-9901',
    remarks: 'سداد كامل مستحقات الفاتورة SINV-2026-001 عبر تحويل بنكي',
    status: 'confirmed',
    createdAt: '2026-02-15T12:00:00Z'
  },
  {
    id: 'pay-002',
    companyId: 'comp-1',
    paymentNumber: 'PAY-2026-001',
    type: 'pay',
    partyType: 'supplier',
    partyId: 'sup-1',
    partyName: 'شركة السيرفرات والعتاد المتقدم',
    costCenterId: 'cc-400',
    costCenterName: 'المستودعات وتوريد العتاد',
    amount: 33925,
    date: '2026-02-02',
    modeOfPayment: 'bank_transfer',
    bankOrCashAccountId: 'acc-112',
    referenceNumber: 'TX-SUP-1123',
    remarks: 'سداد قيمة أمر الشراء وفاتورة المورد PINV-2026-001',
    status: 'confirmed',
    createdAt: '2026-02-02T15:20:00Z'
  },
  {
    id: 'pay-exp-001',
    companyId: 'comp-1',
    paymentNumber: 'PAY-2026-002',
    type: 'pay',
    partyType: 'other',
    partyName: 'شركة الأفق العقارية',
    category: 'rent',
    costCenterId: 'cc-110',
    costCenterName: 'الإدارة العامة والمالية',
    amount: 18000,
    date: '2026-01-05',
    modeOfPayment: 'bank_transfer',
    bankOrCashAccountId: 'acc-112',
    referenceNumber: 'TX-RENT-2026-Q1',
    remarks: 'إيجار المقر المكتبي الرئيسي - الربع الأول (يناير وفبراير ومارس)',
    status: 'confirmed',
    createdAt: '2026-01-05T09:00:00Z'
  },
  {
    id: 'pay-exp-002',
    companyId: 'comp-1',
    paymentNumber: 'PAY-2026-003',
    type: 'pay',
    partyType: 'employee',
    partyName: 'التحويل الجماعي لحسابات الموظفين',
    category: 'salaries',
    costCenterId: 'cc-300',
    costCenterName: 'قطاع المشاريع والتنفيذ البرمجي',
    amount: 42500,
    date: '2026-02-27',
    modeOfPayment: 'bank_transfer',
    bankOrCashAccountId: 'acc-112',
    referenceNumber: 'PAYROLL-FEB-26',
    remarks: 'رواتب الموظفين لشهر فبراير 2026',
    status: 'confirmed',
    createdAt: '2026-02-27T16:00:00Z'
  },
  {
    id: 'pay-exp-003',
    companyId: 'comp-1',
    paymentNumber: 'PAY-2026-004',
    type: 'pay',
    partyType: 'other',
    partyName: 'خدمات الاستضافة السحابية AWS & Google Cloud',
    category: 'software',
    costCenterId: 'cc-300',
    costCenterName: 'قطاع المشاريع والتنفيذ البرمجي',
    amount: 2850,
    date: '2026-02-14',
    modeOfPayment: 'credit_card',
    bankOrCashAccountId: 'acc-112',
    referenceNumber: 'INV-AWS-88912',
    remarks: 'اشتراكات سحابية وسيرفرات واستضافة قواعد البيانات',
    status: 'confirmed',
    createdAt: '2026-02-14T12:20:00Z'
  },
  {
    id: 'pay-exp-004',
    companyId: 'comp-1',
    paymentNumber: 'PAY-2026-005',
    type: 'pay',
    partyType: 'other',
    partyName: 'شركة الاتصالات والإنترنت',
    category: 'utilities',
    costCenterId: 'cc-110',
    costCenterName: 'الإدارة العامة والمالية',
    amount: 1650,
    date: '2026-02-18',
    modeOfPayment: 'bank_transfer',
    bankOrCashAccountId: 'acc-112',
    referenceNumber: 'BILL-NET-4458',
    remarks: 'فواتير الاتصالات والألياف البصرية والإنترنت',
    status: 'confirmed',
    createdAt: '2026-02-18T10:15:00Z'
  },
  {
    id: 'pay-exp-005',
    companyId: 'comp-1',
    paymentNumber: 'PAY-2026-006',
    type: 'pay',
    partyType: 'other',
    partyName: 'منصات التسويق الرقمي وإعلانات جوجل',
    category: 'marketing',
    costCenterId: 'cc-200',
    costCenterName: 'المبيعات والتسويق الرقمي',
    amount: 4500,
    date: '2026-02-22',
    modeOfPayment: 'credit_card',
    bankOrCashAccountId: 'acc-112',
    referenceNumber: 'MKT-GADS-2026',
    remarks: 'حملات إعلانية وترويجية لخدمات التحول الرقمي',
    status: 'confirmed',
    createdAt: '2026-02-22T14:40:00Z'
  },
  {
    id: 'pay-exp-006',
    companyId: 'comp-1',
    paymentNumber: 'PAY-2026-007',
    type: 'pay',
    partyType: 'other',
    partyName: 'مورد الضيافة والمستلزمات المكتبية',
    category: 'supplies',
    costCenterId: 'cc-110',
    costCenterName: 'الإدارة العامة والمالية',
    amount: 820,
    date: '2026-03-01',
    modeOfPayment: 'cash',
    bankOrCashAccountId: 'acc-111',
    referenceNumber: 'CSH-0301',
    remarks: 'ضيافة ومستلزمات مكتبية للاجتماعات الشهرية',
    status: 'draft',
    createdAt: '2026-03-01T11:00:00Z'
  },
  {
    id: 'c2-pay-001',
    companyId: 'comp-2',
    paymentNumber: 'TRD-REC-001',
    type: 'receive',
    partyType: 'client',
    partyId: 'c2-cli-1',
    partyName: 'أسواق النخبة المركزية',
    costCenterId: 'cc-2-200',
    costCenterName: 'المعارض والمبيعات التجارية',
    amount: 69000,
    date: '2026-02-20',
    modeOfPayment: 'bank_transfer',
    bankOrCashAccountId: 'c2-acc-112',
    referenceNumber: 'TRD-BNK-551',
    remarks: 'تحصيل فاتورة التوريد التجارية TRD-INV-001',
    status: 'confirmed',
    createdAt: '2026-02-20T12:00:00Z'
  },
  {
    id: 'c2-pay-002',
    companyId: 'comp-2',
    paymentNumber: 'TRD-PAY-001',
    type: 'pay',
    partyType: 'other',
    partyName: 'شركة الشحن السريع للخدمات اللوجستية',
    category: 'logistics',
    costCenterId: 'cc-2-300',
    costCenterName: 'اللوجستيات والشحن الدولي',
    amount: 6200,
    date: '2026-02-21',
    modeOfPayment: 'bank_transfer',
    bankOrCashAccountId: 'c2-acc-112',
    referenceNumber: 'FRT-2201',
    remarks: 'مصاريف نقل وتوزيع الشحنات إلى معارض الرياض وجدة',
    status: 'confirmed',
    createdAt: '2026-02-21T15:00:00Z'
  }
];

// ----------------------------------------------------
// CLIENTS (العملاء)
// ----------------------------------------------------
export const sampleClients: Client[] = [
  {
    id: 'c1',
    companyId: 'comp-1',
    name: 'م. عبد العزيز الشمري',
    companyName: 'مجموعة المدى للمقاولات والتطوير',
    email: 'a.alshammari@mada-group.sa',
    phone: '+966 50 123 4567',
    city: 'الرياض',
    address: 'برج المدى، طريق الملك فهد',
    taxNumber: '300188942100003',
    creditLimit: 200000,
    paymentTerms: '30 يوم من تاريخ الفاتورة',
    notes: 'عميل استراتيجي - مشاريع بنية تحتية ومواقع',
    totalBilled: 125000,
    totalPaid: 105000,
    balanceDue: 20000,
    createdAt: '2026-01-10'
  },
  {
    id: 'c2',
    companyId: 'comp-1',
    name: 'سارة خالد المنصور',
    companyName: 'شركة فكرة للتسويق الرقمي',
    email: 'sara@fikra-agency.com',
    phone: '+966 55 987 6543',
    city: 'جدة',
    address: 'شارع الأمير سلطان، الروضة',
    taxNumber: '300921478500003',
    creditLimit: 100000,
    paymentTerms: 'سداد فوري عند الإصدار',
    notes: 'عقد اشتراك خدمات سحابية وصيانة برمجية شهرية',
    totalBilled: 42000,
    totalPaid: 42000,
    balanceDue: 0,
    createdAt: '2026-01-22'
  },
  {
    id: 'c3',
    companyId: 'comp-1',
    name: 'د. طارق الزهراني',
    companyName: 'مجمع واحة النخيل الطبي',
    email: 'info@nakheel-medical.sa',
    phone: '+966 54 332 1199',
    city: 'الدمام',
    address: 'حي الشاطئ، شارع الخليج',
    taxNumber: '301145789200003',
    creditLimit: 150000,
    paymentTerms: '15 يوم على دفعتين',
    notes: 'نظام إدارة حجوزات وعيادات متكامل مع دعم فني',
    totalBilled: 86000,
    totalPaid: 50000,
    balanceDue: 36000,
    createdAt: '2026-02-05'
  },
  {
    id: 'c4',
    companyId: 'comp-1',
    name: 'عمر نبيل عبد القادر',
    companyName: 'مؤسسة الآفاق اللوجستية',
    email: 'omar@al-afaq.com',
    phone: '+966 56 445 7788',
    city: 'الرياض',
    address: 'المنطقة الصناعية الثانية',
    taxNumber: '300456123900003',
    creditLimit: 80000,
    paymentTerms: 'سداد عند الاستلام',
    notes: 'توريد حواسيب محمولة وتجهيز شبكات',
    totalBilled: 68000,
    totalPaid: 68000,
    balanceDue: 0,
    createdAt: '2026-02-18'
  },
  {
    id: 'c5',
    companyId: 'comp-1',
    name: 'نورة فهد السبيعي',
    companyName: 'استوديو نسيج للتصميم المعماري',
    email: 'noura@naseej-design.com',
    phone: '+966 53 778 9900',
    city: 'الخبر',
    address: 'الكورنيش، مجمع الأعمال',
    taxNumber: '302399881100003',
    creditLimit: 50000,
    paymentTerms: '15 يوم',
    notes: 'بوابة إلكترونية وربط بوابات دفع سريعة',
    totalBilled: 34500,
    totalPaid: 20000,
    balanceDue: 14500,
    createdAt: '2026-03-01'
  },
  {
    id: 'c2-cli-1',
    companyId: 'comp-2',
    name: 'خالد عبد الرحمن الحربي',
    companyName: 'أسواق النخبة المركزية',
    email: 'procurement@elitestores.sa',
    phone: '+966 50 777 1212',
    city: 'الرياض',
    address: 'حي السليمانية، شارع التحلية',
    taxNumber: '310776655400003',
    creditLimit: 250000,
    paymentTerms: '30 يوم',
    notes: 'سلسلة أسواق تجارية كبرى - توريد أنظمة نقاط البيع والباركود',
    totalBilled: 69000,
    totalPaid: 69000,
    balanceDue: 0,
    createdAt: '2026-01-18'
  },
  {
    id: 'c2-cli-2',
    companyId: 'comp-2',
    name: 'وليد السالم',
    companyName: 'متاجر روابي الخليج',
    email: 'walid@rawabi-gulf.sa',
    phone: '+966 55 889 4411',
    city: 'جدة',
    address: 'حي الروضة، طريق الملك عبد العزيز',
    taxNumber: '310991122300003',
    creditLimit: 120000,
    paymentTerms: '15 يوم',
    notes: 'تجهيز فروع التجزئة بأجهزة الدفع والطابعات',
    totalBilled: 34500,
    totalPaid: 15000,
    balanceDue: 19500,
    createdAt: '2026-02-08'
  }
];

// ----------------------------------------------------
// INVENTORY & ITEMS (الأصناف والمخزون)
// ----------------------------------------------------
export const sampleInventory: InventoryItem[] = [
  {
    id: 'p1',
    companyId: 'comp-1',
    sku: 'SRV-DEV-01',
    barcode: '6281001001',
    name: 'تطوير تطبيق ويب ومنصة سحابية مخصصة',
    type: 'service',
    category: 'خدمات برمجية',
    unit: 'مشروع',
    salePrice: 28000,
    costPrice: 12000,
    stockQuantity: 99,
    minStockAlert: 5,
    warehouseId: 'wh-main',
    description: 'تصميم وبرمجة منصة ويب متجاوبة مع قواعد بيانات وسيرفرات سحابية',
    isActive: true
  },
  {
    id: 'p2',
    companyId: 'comp-1',
    sku: 'SRV-ERP-02',
    barcode: '6281001002',
    name: 'اشتراك سنوي في نظام إدارة الأعمال السحابي (5 مستخدمين)',
    type: 'service',
    category: 'اشتراكات سحابية',
    unit: 'سنة',
    salePrice: 14400,
    costPrice: 3200,
    stockQuantity: 99,
    minStockAlert: 5,
    warehouseId: 'wh-main',
    description: 'ترخيص سنوي شامل الاستضافة والنسخ الاحتياطي اليومي والدعم الفني',
    isActive: true
  },
  {
    id: 'p3',
    companyId: 'comp-1',
    sku: 'SRV-CONS-03',
    barcode: '6281001003',
    name: 'استشارات تحليل وتخطيط موارد المؤسسات (ERP)',
    type: 'service',
    category: 'استشارات',
    unit: 'ساعة',
    salePrice: 650,
    costPrice: 250,
    stockQuantity: 120,
    minStockAlert: 20,
    warehouseId: 'wh-main',
    description: 'جلسات استشارية مع مهندسي نظم وحسابات لضبط دورة العمل المستندية',
    isActive: true
  },
  {
    id: 'p4',
    companyId: 'comp-1',
    sku: 'HW-SRV-200',
    barcode: '6281002001',
    name: 'جهاز خادم محلي مصغر (Mini Rack Server Quad-Core)',
    type: 'product',
    category: 'أجهزة وشبكات',
    unit: 'جهاز',
    salePrice: 7800,
    costPrice: 5900,
    stockQuantity: 4,
    minStockAlert: 5,
    warehouseId: 'wh-main',
    description: 'سيرفر تخزين بيانات احتياطية محلي 64GB RAM مع حماية Raid 1',
    isActive: true
  },
  {
    id: 'p5',
    companyId: 'comp-1',
    sku: 'HW-SW-48P',
    barcode: '6281002002',
    name: 'موزع شبكة سويتش مدار 48 منفذ PoE Gigabit',
    type: 'product',
    category: 'أجهزة وشبكات',
    unit: 'قطعة',
    salePrice: 3200,
    costPrice: 2400,
    stockQuantity: 12,
    minStockAlert: 4,
    warehouseId: 'wh-main',
    description: 'سويتش شبكات عالي السرعة لدعم كاميرات المراقبة ونقاط الاتصال اللاسلكية',
    isActive: true
  },
  {
    id: 'p6',
    companyId: 'comp-1',
    sku: 'HW-UPS-3K',
    barcode: '6281002003',
    name: 'وحدة تغذية كهربائية غير منقطعة UPS 3000VA',
    type: 'product',
    category: 'أجهزة وشبكات',
    unit: 'قطعة',
    salePrice: 2450,
    costPrice: 1850,
    stockQuantity: 2,
    minStockAlert: 4,
    warehouseId: 'wh-show',
    description: 'حماية الأجهزة السيرفرية من تقلبات وانقطاع الكهرباء لمدة ساعتين',
    isActive: true
  },
  {
    id: 'c2-p1',
    companyId: 'comp-2',
    sku: 'TRD-SCN-101',
    barcode: '6282001001',
    name: 'جهاز قارئ باركود لاسلكي صناعي طويل المدى',
    type: 'product',
    category: 'تجهيزات نقاط البيع',
    unit: 'جهاز',
    salePrice: 2100,
    costPrice: 1500,
    stockQuantity: 24,
    minStockAlert: 8,
    warehouseId: 'wh-c2-main',
    description: 'قارئ باركود 2D عالي السرعة مقاوم للصدمات للمستودعات',
    isActive: true
  },
  {
    id: 'c2-p2',
    companyId: 'comp-2',
    sku: 'TRD-PRT-202',
    barcode: '6282001002',
    name: 'طابعة فواتير حرارية سريعة 80 ملم USB + LAN',
    type: 'product',
    category: 'تجهيزات نقاط البيع',
    unit: 'طابعة',
    salePrice: 950,
    costPrice: 640,
    stockQuantity: 18,
    minStockAlert: 5,
    warehouseId: 'wh-c2-jed',
    description: 'طابعة إيصالات حرارية مع قص آلي للورق ودعم طباعة الباركود',
    isActive: true
  }
];

// ----------------------------------------------------
// INVOICES & SALES (فواتير المبيعات)
// ----------------------------------------------------
export const sampleInvoices: Invoice[] = [
  {
    id: 'inv-001',
    companyId: 'comp-1',
    number: 'SINV-2026-001',
    type: 'invoice',
    clientId: 'c1',
    clientName: 'مجموعة المدى للمقاولات والتطوير',
    clientTaxNumber: '300188942100003',
    clientPhone: '+966 50 123 4567',
    clientEmail: 'a.alshammari@mada-group.sa',
    issueDate: '2026-02-15',
    dueDate: '2026-03-01',
    warehouseId: 'wh-main',
    costCenterId: 'cc-300',
    costCenterName: 'قطاع المشاريع والتنفيذ البرمجي',
    items: [
      {
        id: 'i1',
        description: 'تطوير تطبيق ويب ومنصة سحابية مخصصة',
        quantity: 1,
        unitPrice: 28000,
        discountPercent: 0,
        taxPercent: 14,
        total: 31920,
        productId: 'p1'
      },
      {
        id: 'i2',
        description: 'اشتراك سنوي في نظام إدارة الأعمال السحابي (5 مستخدمين)',
        quantity: 1,
        unitPrice: 14400,
        discountPercent: 5,
        taxPercent: 14,
        total: 15595.2,
        productId: 'p2'
      }
    ],
    subtotal: 41680,
    totalDiscount: 720,
    totalTax: 5835.2,
    grandTotal: 47515.2,
    amountPaid: 47515.2,
    status: 'paid',
    notes: 'تم استلام المبلغ بحوالة بنكية على البنك الأهلي',
    terms: 'الأسعار شاملة ضريبة القيمة المضافة 14%',
    paymentMethod: 'تحويل بنكي',
    createdAt: '2026-02-15T10:00:00Z'
  },
  {
    id: 'inv-002',
    companyId: 'comp-1',
    number: 'SINV-2026-002',
    type: 'invoice',
    clientId: 'c3',
    clientName: 'مجمع واحة النخيل الطبي',
    clientTaxNumber: '301145789200003',
    clientPhone: '+966 54 332 1199',
    clientEmail: 'info@nakheel-medical.sa',
    issueDate: '2026-02-28',
    dueDate: '2026-03-15',
    warehouseId: 'wh-main',
    costCenterId: 'cc-300',
    costCenterName: 'قطاع المشاريع والتنفيذ البرمجي',
    items: [
      {
        id: 'i3',
        description: 'نظام إدارة العيادات الشامل وملفات المرضى والمواعيد',
        quantity: 1,
        unitPrice: 35000,
        discountPercent: 0,
        taxPercent: 14,
        total: 39900,
        productId: 'p1'
      },
      {
        id: 'i4',
        description: 'جهاز خادم محلي مصغر (Mini Rack Server)',
        quantity: 1,
        unitPrice: 7800,
        discountPercent: 0,
        taxPercent: 14,
        total: 8892,
        productId: 'p4',
        warehouseId: 'wh-main'
      }
    ],
    subtotal: 42800,
    totalDiscount: 0,
    totalTax: 5992,
    grandTotal: 48792,
    amountPaid: 20000,
    status: 'partial',
    notes: 'الدفعة الأولى مسددة، المتبقي عند اكتمال التدريب',
    terms: 'استحقاق الدفعة المتبقية خلال 15 يوماً',
    paymentMethod: 'تحويل بنكي',
    createdAt: '2026-02-28T14:30:00Z'
  },
  {
    id: 'inv-003',
    companyId: 'comp-1',
    number: 'SINV-2026-003',
    type: 'invoice',
    clientId: 'c5',
    clientName: 'استوديو نسيج للتصميم المعماري',
    clientTaxNumber: '302399881100003',
    clientPhone: '+966 53 778 9900',
    clientEmail: 'noura@naseej-design.com',
    issueDate: '2026-02-10',
    dueDate: '2026-02-25',
    warehouseId: 'wh-main',
    costCenterId: 'cc-200',
    costCenterName: 'المبيعات والتسويق الرقمي',
    items: [
      {
        id: 'i5',
        description: 'بوابة إلكترونية تفاعلية وعرض المشاريع المعمارية',
        quantity: 1,
        unitPrice: 18000,
        discountPercent: 10,
        taxPercent: 14,
        total: 18468,
        productId: 'p1'
      }
    ],
    subtotal: 16200,
    totalDiscount: 1800,
    totalTax: 2268,
    grandTotal: 18468,
    amountPaid: 0,
    status: 'overdue',
    notes: 'يرجى مراجعة موعد الاستحقاق المنتهي لتسوية الفاتورة',
    terms: 'تطبق الشروط والأحكام المعتمدة',
    paymentMethod: 'في انتظار السداد',
    createdAt: '2026-02-10T09:15:00Z'
  },
  {
    id: 'inv-004',
    companyId: 'comp-1',
    number: 'QUO-2026-001',
    type: 'quote',
    clientId: 'c2',
    clientName: 'شركة فكرة للتسويق الرقمي',
    clientTaxNumber: '300921478500003',
    clientPhone: '+966 55 987 6543',
    clientEmail: 'sara@fikra-agency.com',
    issueDate: '2026-03-02',
    dueDate: '2026-03-20',
    warehouseId: 'wh-main',
    costCenterId: 'cc-200',
    costCenterName: 'المبيعات والتسويق الرقمي',
    items: [
      {
        id: 'i6',
        description: 'استشارات تحليل وتخطيط موارد المؤسسات (ERP)',
        quantity: 20,
        unitPrice: 650,
        discountPercent: 10,
        taxPercent: 14,
        total: 13338,
        productId: 'p3'
      }
    ],
    subtotal: 11700,
    totalDiscount: 1300,
    totalTax: 1638,
    grandTotal: 13338,
    amountPaid: 0,
    status: 'submitted',
    notes: 'عرض سعر صالح لمدة 15 يوماً من تاريخ الإصدار',
    terms: 'يبدأ التنفيذ فور التوقيع وسداد الدفعة المقدمة',
    createdAt: '2026-03-02T11:45:00Z'
  },
  {
    id: 'so-001',
    companyId: 'comp-1',
    number: 'SO-2026-001',
    type: 'sales_order',
    clientId: 'c1',
    clientName: 'مجموعة المدى للمقاولات والتطوير',
    clientTaxNumber: '300188942100003',
    clientPhone: '+966 50 123 4567',
    clientEmail: 'a.alshammari@mada-group.sa',
    issueDate: '2026-03-05',
    dueDate: '2026-03-25',
    warehouseId: 'wh-main',
    costCenterId: 'cc-300',
    costCenterName: 'قطاع المشاريع والتنفيذ البرمجي',
    items: [
      {
        id: 'so-i1',
        description: 'اشتراك سنوي في نظام إدارة الأعمال السحابي (5 مستخدمين)',
        quantity: 2,
        unitPrice: 14400,
        discountPercent: 0,
        taxPercent: 14,
        total: 32832,
        productId: 'p2'
      }
    ],
    subtotal: 28800,
    totalDiscount: 0,
    totalTax: 4032,
    grandTotal: 32832,
    amountPaid: 0,
    status: 'submitted',
    notes: 'طلب مبيعات مؤكد بانتظار التسليم وإصدار الفاتورة النهائية',
    terms: 'التسليم والتفعيل خلال 5 أيام عمل',
    createdAt: '2026-03-05T10:00:00Z'
  },
  {
    id: 'c2-inv-001',
    companyId: 'comp-2',
    number: 'TRD-INV-001',
    type: 'invoice',
    clientId: 'c2-cli-1',
    clientName: 'أسواق النخبة المركزية',
    clientTaxNumber: '310776655400003',
    clientPhone: '+966 50 777 1212',
    clientEmail: 'procurement@elitestores.sa',
    issueDate: '2026-02-20',
    dueDate: '2026-03-20',
    warehouseId: 'wh-c2-main',
    costCenterId: 'cc-2-200',
    costCenterName: 'المعارض والمبيعات التجارية',
    items: [
      {
        id: 'c2-i1',
        description: 'جهاز قارئ باركود لاسلكي صناعي طويل المدى',
        quantity: 20,
        unitPrice: 2100,
        discountPercent: 0,
        taxPercent: 15,
        total: 48300,
        productId: 'c2-p1',
        warehouseId: 'wh-c2-main'
      },
      {
        id: 'c2-i2',
        description: 'طابعة فواتير حرارية سريعة 80 ملم USB + LAN',
        quantity: 19,
        unitPrice: 950,
        discountPercent: 0,
        taxPercent: 15,
        total: 20700,
        productId: 'c2-p2',
        warehouseId: 'wh-c2-jed'
      }
    ],
    subtotal: 60000,
    totalDiscount: 0,
    totalTax: 9000,
    grandTotal: 69000,
    amountPaid: 69000,
    status: 'paid',
    notes: 'تم التسليم لفروع الرياض والتحصيل على مصرف الراجحي',
    terms: 'الأسعار شاملة ضريبة القيمة المضافة 15%',
    paymentMethod: 'تحويل بنكي',
    createdAt: '2026-02-20T11:00:00Z'
  },
  {
    id: 'c2-inv-002',
    companyId: 'comp-2',
    number: 'TRD-INV-002',
    type: 'invoice',
    clientId: 'c2-cli-2',
    clientName: 'متاجر روابي الخليج',
    clientTaxNumber: '310991122300003',
    clientPhone: '+966 55 889 4411',
    clientEmail: 'walid@rawabi-gulf.sa',
    issueDate: '2026-03-01',
    dueDate: '2026-03-16',
    warehouseId: 'wh-c2-jed',
    costCenterId: 'cc-2-200',
    costCenterName: 'المعارض والمبيعات التجارية',
    items: [
      {
        id: 'c2-i3',
        description: 'جهاز قارئ باركود لاسلكي صناعي طويل المدى',
        quantity: 10,
        unitPrice: 2100,
        discountPercent: 0,
        taxPercent: 15,
        total: 24150,
        productId: 'c2-p1',
        warehouseId: 'wh-c2-main'
      },
      {
        id: 'c2-i4',
        description: 'طابعة فواتير حرارية سريعة 80 ملم',
        quantity: 10,
        unitPrice: 900,
        discountPercent: 0,
        taxPercent: 15,
        total: 10350,
        productId: 'c2-p2',
        warehouseId: 'wh-c2-jed'
      }
    ],
    subtotal: 30000,
    totalDiscount: 0,
    totalTax: 4500,
    grandTotal: 34500,
    amountPaid: 15000,
    status: 'partial',
    notes: 'دفعة أولى محصلة ومتبقي 19,500 ر.س عند التركيب',
    terms: 'الأسعار شاملة ضريبة القيمة المضافة 15%',
    paymentMethod: 'تحويل بنكي',
    createdAt: '2026-03-01T13:00:00Z'
  }
];

// ----------------------------------------------------
// EXPENSES (المصروفات)
// ----------------------------------------------------
export const sampleExpenses: Expense[] = [
  {
    id: 'exp-001',
    companyId: 'comp-1',
    title: 'إيجار المقر المكتبي الرئيسي - الربع الأول',
    category: 'rent',
    amount: 18000,
    date: '2026-01-05',
    paymentMethod: 'bank_transfer',
    payee: 'شركة الأفق العقارية',
    referenceNumber: 'TX-RENT-2026-Q1',
    costCenterId: 'cc-110',
    costCenterName: 'الإدارة العامة والمالية',
    notes: 'إيجار المكاتب لشهور يناير وفبراير ومارس',
    taxDeductible: true,
    createdAt: '2026-01-05T09:00:00Z'
  },
  {
    id: 'exp-002',
    companyId: 'comp-1',
    title: 'رواتب الموظفين لشهر فبراير 2026',
    category: 'salaries',
    amount: 42500,
    date: '2026-02-27',
    paymentMethod: 'bank_transfer',
    payee: 'التحويل الجماعي لحسابات الموظفين',
    referenceNumber: 'PAYROLL-FEB-26',
    costCenterId: 'cc-300',
    costCenterName: 'قطاع المشاريع والتنفيذ البرمجي',
    notes: 'سداد رواتب الموظفين بنظام حماية الأجور (WPS)',
    taxDeductible: true,
    createdAt: '2026-02-27T16:00:00Z'
  },
  {
    id: 'exp-003',
    companyId: 'comp-1',
    title: 'اشتراكات سحابية وسيرفرات AWS & Google Cloud',
    category: 'software',
    amount: 2850,
    date: '2026-02-14',
    paymentMethod: 'credit_card',
    payee: 'Amazon Web Services / Google Cloud',
    referenceNumber: 'INV-AWS-88912',
    costCenterId: 'cc-300',
    costCenterName: 'قطاع المشاريع والتنفيذ البرمجي',
    notes: 'استضافة خوادم العملاء والنسخ الاحتياطي السحابي',
    taxDeductible: true,
    createdAt: '2026-02-14T12:20:00Z'
  },
  {
    id: 'exp-004',
    companyId: 'comp-1',
    title: 'فواتير الاتصالات والألياف البصرية والإنترنت',
    category: 'utilities',
    amount: 1650,
    date: '2026-02-18',
    paymentMethod: 'bank_transfer',
    payee: 'شركة الاتصالات',
    referenceNumber: 'BILL-NET-4458',
    costCenterId: 'cc-110',
    costCenterName: 'الإدارة العامة والمالية',
    notes: 'خدمة إنترنت أعمال فائقة السرعة مع IP ثابت',
    taxDeductible: true,
    createdAt: '2026-02-18T10:15:00Z'
  },
  {
    id: 'exp-005',
    companyId: 'comp-1',
    title: 'حملات إعلانات جوجل ولينكدإن للشهر الماضي',
    category: 'marketing',
    amount: 4500,
    date: '2026-02-22',
    paymentMethod: 'credit_card',
    payee: 'Google Ads & LinkedIn Marketing',
    referenceNumber: 'MKT-GADS-2026',
    costCenterId: 'cc-200',
    costCenterName: 'المبيعات والتسويق الرقمي',
    notes: 'حملة ترويجية لخدمات التحول الرقمي وأنظمة ERP',
    taxDeductible: true,
    createdAt: '2026-02-22T14:40:00Z'
  },
  {
    id: 'exp-006',
    companyId: 'comp-1',
    title: 'ضيافة ومستلزمات مكتبية وشاي وقهوة',
    category: 'supplies',
    amount: 820,
    date: '2026-03-01',
    paymentMethod: 'cash',
    payee: 'مورد الضيافة والمستلزمات',
    referenceNumber: 'CSH-0301',
    costCenterId: 'cc-110',
    costCenterName: 'الإدارة العامة والمالية',
    notes: 'مستلزمات الاجتماعات والضيافة الشهرية',
    taxDeductible: false,
    createdAt: '2026-03-01T11:00:00Z'
  }
];

// ----------------------------------------------------
// EMPLOYEES (الموظفون)
// ----------------------------------------------------
export const sampleEmployees: Employee[] = [
  {
    id: 'emp-1',
    companyId: 'comp-1',
    name: 'م. أحمد كمال الدين',
    position: 'رئيس الفريق التقني ومطور رئيسي',
    department: 'الهندسة والبرمجيات',
    costCenterId: 'cc-300',
    costCenterName: 'قطاع المشاريع والتنفيذ البرمجي',
    email: 'ahmed.kamal@erpclick.com',
    phone: '+966 55 111 2233',
    joinDate: '2024-05-01',
    basicSalary: 14000,
    housingAllowance: 3500,
    transportAllowance: 1500,
    todayStatus: 'present',
    isActive: true
  },
  {
    id: 'emp-2',
    companyId: 'comp-1',
    name: 'سارة التميمي',
    position: 'مديرة العمليات والموارد البشرية',
    department: 'الإدارة والتشغيل',
    costCenterId: 'cc-110',
    costCenterName: 'الإدارة العامة والمالية',
    email: 'sara.t@erpclick.com',
    phone: '+966 50 222 3344',
    joinDate: '2024-08-15',
    basicSalary: 11000,
    housingAllowance: 2750,
    transportAllowance: 1000,
    todayStatus: 'present',
    isActive: true
  },
  {
    id: 'emp-3',
    companyId: 'comp-1',
    name: 'م. حسام السيد',
    position: 'مطور واجهات أمامية وتطبيقات',
    department: 'الهندسة والبرمجيات',
    costCenterId: 'cc-300',
    costCenterName: 'قطاع المشاريع والتنفيذ البرمجي',
    email: 'hossam@erpclick.com',
    phone: '+966 54 333 4455',
    joinDate: '2025-02-01',
    basicSalary: 9500,
    housingAllowance: 2000,
    transportAllowance: 800,
    todayStatus: 'remote',
    isActive: true
  },
  {
    id: 'emp-4',
    companyId: 'comp-1',
    name: 'ريان فهد العتيبي',
    position: 'مصمم تجربة المستخدم وهوية رقمية',
    department: 'التصميم الإبداعي',
    costCenterId: 'cc-200',
    costCenterName: 'المبيعات والتسويق الرقمي',
    email: 'rayan@erpclick.com',
    phone: '+966 56 444 5566',
    joinDate: '2025-06-10',
    basicSalary: 9000,
    housingAllowance: 2000,
    transportAllowance: 800,
    todayStatus: 'present',
    isActive: true
  },
  {
    id: 'emp-5',
    companyId: 'comp-1',
    name: 'هند الجوهري',
    position: 'أخصائية ضمان الجودة واختبار البرمجيات',
    department: 'الهندسة والبرمجيات',
    costCenterId: 'cc-300',
    costCenterName: 'قطاع المشاريع والتنفيذ البرمجي',
    email: 'hind@erpclick.com',
    phone: '+966 53 555 6677',
    joinDate: '2025-09-01',
    basicSalary: 8000,
    housingAllowance: 1800,
    transportAllowance: 700,
    todayStatus: 'leave',
    isActive: true
  },
  {
    id: 'c2-emp-1',
    companyId: 'comp-2',
    name: 'ماجد فهد العتيبي',
    position: 'مدير المبيعات التجارية والمعارض',
    department: 'المبيعات والتوزيع',
    costCenterId: 'cc-2-200',
    costCenterName: 'المعارض والمبيعات التجارية',
    email: 'majed@clicktrading.sa',
    phone: '+966 50 911 2233',
    joinDate: '2025-01-10',
    basicSalary: 12000,
    housingAllowance: 3000,
    transportAllowance: 1200,
    todayStatus: 'present',
    isActive: true
  },
  {
    id: 'c2-emp-2',
    companyId: 'comp-2',
    name: 'طارق الدوسري',
    position: 'مشرف اللوجستيات والشحن',
    department: 'المستودعات والشحن',
    costCenterId: 'cc-2-300',
    costCenterName: 'اللوجستيات والشحن الدولي',
    email: 'tariq@clicktrading.sa',
    phone: '+966 55 422 8899',
    joinDate: '2025-04-01',
    basicSalary: 8500,
    housingAllowance: 2000,
    transportAllowance: 1000,
    todayStatus: 'present',
    isActive: true
  }
];

// ----------------------------------------------------
// PROJECTS (المشاريع)
// ----------------------------------------------------
export const sampleProjects: Project[] = [
  {
    id: 'proj-1',
    companyId: 'comp-1',
    title: 'تطوير البوابة الذكية لمجموعة المدى',
    clientId: 'c1',
    clientName: 'مجموعة المدى للمقاولات والتطوير',
    costCenterId: 'cc-300',
    costCenterName: 'قطاع المشاريع والتنفيذ البرمجي',
    budget: 45000,
    spent: 28000,
    startDate: '2026-01-15',
    deadline: '2026-03-30',
    status: 'in_progress',
    progressPercent: 75,
    description: 'بناء منصة متكاملة لمتابعة سير المشاريع وربط المقاولين بالاستشاريين',
    tasks: [
      { id: 't1', title: 'تصميم الواجهات وتجربة المستخدم (UI/UX)', completed: true, priority: 'high', assignedTo: 'ريان العتيبي' },
      { id: 't2', title: 'بناء قواعد البيانات ومحرك الصلاحيات', completed: true, priority: 'high', assignedTo: 'م. أحمد كمال' },
      { id: 't3', title: 'ربط بوابات الدفع الإلكتروني وفاتورة سداد', completed: false, priority: 'high', assignedTo: 'م. حسام السيد' },
      { id: 't4', title: 'اختبارات الأمان وفحص الثغرات النهائية', completed: false, priority: 'medium', assignedTo: 'هند الجوهري' }
    ]
  },
  {
    id: 'proj-2',
    companyId: 'comp-1',
    title: 'نظام إدارة المواعيد وملفات المرضى - مجمع واحة النخيل',
    clientId: 'c3',
    clientName: 'مجمع واحة النخيل الطبي',
    costCenterId: 'cc-300',
    costCenterName: 'قطاع المشاريع والتنفيذ البرمجي',
    budget: 35000,
    spent: 20000,
    startDate: '2026-02-01',
    deadline: '2026-04-10',
    status: 'in_progress',
    progressPercent: 50,
    description: 'نظام عيادات متقدم لحجز المواعيد وإرسال إشعارات وتتبع الفواتير الطبية',
    tasks: [
      { id: 't5', title: 'تخصيص جدول الأطباء وتوزيع العيادات', completed: true, priority: 'high', assignedTo: 'م. أحمد كمال' },
      { id: 't6', title: 'تكامل الرسائل النصية القصيرة SMS مع المراجعين', completed: false, priority: 'medium', assignedTo: 'م. حسام السيد' },
      { id: 't7', title: 'تدريب طاقم الاستقبال والممرضين على النظام', completed: false, priority: 'low', assignedTo: 'سارة التميمي' }
    ]
  },
  {
    id: 'proj-3',
    companyId: 'comp-1',
    title: 'إطلاق وتخصيص نظام ERP Click الداخلي',
    clientId: undefined,
    clientName: 'مشروع داخلي',
    costCenterId: 'cc-110',
    costCenterName: 'الإدارة العامة والمالية',
    budget: 20000,
    spent: 12500,
    startDate: '2026-01-01',
    deadline: '2026-03-15',
    status: 'review',
    progressPercent: 90,
    description: 'تطوير وإطلاق لوحة تحكم ERP Click لإدارة عمليات الشركة بالكامل',
    tasks: [
      { id: 't8', title: 'إعداد نماذج الفواتير والمصروفات والعملاء', completed: true, priority: 'high', assignedTo: 'م. أحمد كمال' },
      { id: 't9', title: 'دعم اللغتين العربية والإنجليزية وRTL', completed: true, priority: 'high', assignedTo: 'ريان العتيبي' },
      { id: 't10', title: 'التصدير للطباعة وPDF وقوائم الدخل', completed: false, priority: 'high', assignedTo: 'م. حسام السيد' }
    ]
  },
  {
    id: 'c2-proj-1',
    companyId: 'comp-2',
    title: 'تجهيز شبكة نقاط البيع لفروع أسواق النخبة',
    clientId: 'c2-cli-1',
    clientName: 'أسواق النخبة المركزية',
    costCenterId: 'cc-2-200',
    costCenterName: 'المعارض والمبيعات التجارية',
    budget: 75000,
    spent: 42000,
    startDate: '2026-02-05',
    deadline: '2026-04-15',
    status: 'in_progress',
    progressPercent: 65,
    description: 'تركيب وتهيئة أجهزة قراءة الباركود والطابعات الحرارية في 12 فرعاً',
    tasks: [
      { id: 'c2-t1', title: 'فحص ومعايرة أجهزة الباركود بالمستودع', completed: true, priority: 'high', assignedTo: 'طارق الدوسري' },
      { id: 'c2-t2', title: 'تسليم وتركيب فروع المنطقة الوسطى', completed: true, priority: 'high', assignedTo: 'ماجد العتيبي' },
      { id: 'c2-t3', title: 'تسليم واختبار فروع المنطقة الغربية', completed: false, priority: 'medium', assignedTo: 'طارق الدوسري' }
    ]
  }
];

export const sampleActivityLogs: ActivityLog[] = [
  {
    id: 'log-1',
    companyId: 'comp-1',
    timestamp: 'منذ ساعتين',
    action: 'سداد دفعة فاتورة مبيعات',
    details: 'تم تسجيل دفعة من مجمع واحة النخيل الطبي (REC-2026-001)',
    type: 'payment'
  },
  {
    id: 'log-2',
    companyId: 'comp-1',
    timestamp: 'اليوم، 10:15 ص',
    action: 'تسجيل فاتورة مشتريات مورد',
    details: 'استلام فاتورة توريد سويتشات شبكية من شركة النظم الذكية',
    type: 'purchase'
  },
  {
    id: 'log-3',
    companyId: 'comp-1',
    timestamp: 'أمس، 04:30 م',
    action: 'إصدار عرض سعر جديد',
    details: 'تم إصدار عرض سعر QUO-2026-001 لشركة فكرة للتسويق',
    type: 'invoice'
  },
  {
    id: 'log-4',
    companyId: 'comp-1',
    timestamp: 'أمس، 02:00 م',
    action: 'تسجيل قيد يومية مزدوج',
    details: 'ترحيل قيد استلام الخوادم JV-2026-001 وتحديث أرصدة الحسابات والأستاذ العام',
    type: 'journal'
  },
  {
    id: 'log-5',
    companyId: 'comp-1',
    timestamp: 'منذ يومين',
    action: 'تنبيه حد إعادة الطلب للمخزون',
    details: 'انخفض مخزون خادم Mini Rack Server إلى 4 أجهزة فقط في المستودع الرئيسي',
    type: 'stock'
  },
  {
    id: 'c2-log-1',
    companyId: 'comp-2',
    timestamp: 'اليوم، 11:30 ص',
    action: 'تحصيل فاتورة مبيعات تجارية',
    details: 'تم تحصيل كامل فاتورة أسواق النخبة المركزية TRD-INV-001 بمبلغ 69,000 ر.س',
    type: 'payment'
  }
];

// ----------------------------------------------------
// CONTRACTS (العقود والاتفاقيات)
// ----------------------------------------------------
export const sampleContracts: ProjectContract[] = [
  {
    id: 'cont-1',
    companyId: 'comp-1',
    contractNumber: 'CONT-2026-001',
    title: 'عقد توريد وتشغيل المنظومة السحابية والبنية الرقمية',
    projectId: 'proj-1',
    projectName: 'بوابة الدفع والتجارة الإلكترونية',
    clientId: 'c1',
    clientName: 'مجموعة المدى للمقاولات والتطوير',
    costCenterId: 'cc-300',
    costCenterName: 'قطاع المشاريع والتنفيذ البرمجي',
    totalAmount: 185000,
    startDate: '2026-01-15',
    endDate: '2026-06-30',
    status: 'active',
    paymentTerms: 'دفعة مقدمة 30%، 40% عند الانتهاء من المرحلة الأولى، 30% عند التسليم النهائي',
    scopeOfWork: 'تطوير وتكامل بوابات الدفع الإلكتروني، تهيئة الخوادم السحابية، وتقديم الدعم الفني لمدة 6 أشهر.',
    signedDate: '2026-01-12',
    notes: 'معتمد من الإدارة القانونية والمالية',
    createdAt: '2026-01-12T10:00:00Z'
  },
  {
    id: 'cont-2',
    companyId: 'comp-1',
    contractNumber: 'CONT-2026-002',
    title: 'عقد استشارات هندسية وتطوير أنظمة تتبع المخزون',
    projectId: 'proj-2',
    projectName: 'نظام إدارة المواعيد وملفات المرضى',
    clientId: 'c3',
    clientName: 'مجمع واحة النخيل الطبي',
    costCenterId: 'cc-300',
    costCenterName: 'قطاع المشاريع والتنفيذ البرمجي',
    totalAmount: 95000,
    startDate: '2026-02-01',
    endDate: '2026-04-30',
    status: 'active',
    paymentTerms: 'مستخلصات شهرية وفق جدول تسليم المراحل المعتمد',
    scopeOfWork: 'ربط أجهزة المسح الضوئي بأنظمة ERP Click وتدريب الطاقم الإداري.',
    signedDate: '2026-01-28',
    notes: 'الدفعة الأولى مسددة ومرحلة بالحسابات',
    createdAt: '2026-01-28T14:30:00Z'
  },
  {
    id: 'cont-3',
    companyId: 'comp-1',
    contractNumber: 'CONT-2026-003',
    title: 'عقد خدمات صيانة ودعم فني سنوي للبنية التحتية',
    projectId: 'proj-3',
    projectName: 'إطلاق وتخصيص نظام ERP Click الداخلي',
    clientId: 'c2',
    clientName: 'شركة فكرة للتسويق الرقمي',
    costCenterId: 'cc-200',
    costCenterName: 'المبيعات والتسويق الرقمي',
    totalAmount: 120000,
    startDate: '2025-06-01',
    endDate: '2026-05-31',
    status: 'active',
    paymentTerms: 'سداد ربع سنوي مقدم (30,000 ج.م كل 3 أشهر)',
    scopeOfWork: 'صيانة دورية وقائية وإدارة النسخ الاحتياطي التلقائي وسرعة استجابة خلال ساعتين.',
    signedDate: '2025-05-25',
    notes: 'ينتهي بعد 3 أشهر ومدرج للتجديد التلقائي',
    createdAt: '2025-05-25T09:00:00Z'
  },
  {
    id: 'cont-4',
    companyId: 'comp-1',
    contractNumber: 'CONT-2026-004',
    title: 'عقد تدريب الكوادر البشرية على الأنظمة المالية',
    projectId: 'proj-1',
    projectName: 'تطوير البوابة الذكية لمجموعة المدى',
    clientId: 'c1',
    clientName: 'مجموعة المدى للمقاولات والتطوير',
    costCenterId: 'cc-110',
    costCenterName: 'الإدارة العامة والمالية',
    totalAmount: 45000,
    startDate: '2025-11-01',
    endDate: '2026-01-15',
    status: 'completed',
    paymentTerms: 'مسدد بالكامل',
    scopeOfWork: 'تدريب 25 محاسب ومدير مبيعات وإصدار شهادات الإتمام.',
    signedDate: '2025-10-20',
    notes: 'تم التسليم النهائي وإغلاق العقد بنجاح',
    createdAt: '2025-10-20T11:00:00Z'
  },
  {
    id: 'c2-cont-1',
    companyId: 'comp-2',
    contractNumber: 'TRD-CONT-001',
    title: 'اتفاقية توريد أجهزة باركود وطابعات فواتير سنوية',
    projectId: 'c2-proj-1',
    projectName: 'تجهيز شبكة نقاط البيع لفروع أسواق النخبة',
    clientId: 'c2-cli-1',
    clientName: 'أسواق النخبة المركزية',
    costCenterId: 'cc-2-200',
    costCenterName: 'المعارض والمبيعات التجارية',
    totalAmount: 140000,
    startDate: '2026-02-01',
    endDate: '2027-01-31',
    status: 'active',
    paymentTerms: '50% عند التوريد و50% بعد التركيب والتشغيل',
    scopeOfWork: 'توريد أجهزة قراءة باركود وطابعات حرارية مع ضمان صيانة شامل لمدة عام.',
    signedDate: '2026-01-25',
    notes: 'عقد توريد رئيسي للمنطقة الوسطى والغربية',
    createdAt: '2026-01-25T10:00:00Z'
  }
];

// ----------------------------------------------------
// CONTRACTING CERTIFICATES (مستخلصات المقاولات والمشاريع)
// ----------------------------------------------------
export const sampleProjectCertificates: ProjectCertificate[] = [
  {
    id: 'cert-1',
    companyId: 'comp-1',
    certificateNumber: 'CERT-2026-001',
    sequenceNumber: 1,
    certificateType: 'progress',
    partyType: 'client',
    projectId: 'proj-1',
    projectName: 'تطوير البوابة الذكية لمجموعة المدى',
    contractId: 'cont-1',
    contractNumber: 'CONT-2026-001',
    partyId: 'c1',
    partyName: 'مجموعة المدى للمقاولات والتطوير',
    costCenterId: 'cc-300',
    costCenterName: 'قطاع المشاريع والتنفيذ البرمجي',
    date: '2026-02-15',
    periodFrom: '2026-01-15',
    periodTo: '2026-02-15',
    status: 'paid',
    items: [
      {
        id: 'ci-1',
        itemCode: '1.1',
        description: 'تجهيز البنية التحتية السحابية وقواعد البيانات الرئيسية',
        unit: 'مقطوعية',
        contractQuantity: 1,
        unitPrice: 45000,
        previousQuantity: 0,
        currentQuantity: 1,
        cumulativeQuantity: 1,
        completionPercent: 100,
        previousAmount: 0,
        currentAmount: 45000,
        cumulativeAmount: 45000
      },
      {
        id: 'ci-2',
        itemCode: '1.2',
        description: 'تصميم وتنفيذ وحدات متابعة المواقع والمستخلصات الميدانية',
        unit: 'مرحلة',
        contractQuantity: 4,
        unitPrice: 20000,
        previousQuantity: 0,
        currentQuantity: 2,
        cumulativeQuantity: 2,
        completionPercent: 50,
        previousAmount: 0,
        currentAmount: 40000,
        cumulativeAmount: 40000
      },
      {
        id: 'ci-3',
        itemCode: '1.3',
        description: 'تكامل بوابات الدفع والتحصيل وتقارير المراجعة الهندسية',
        unit: 'وحدة',
        contractQuantity: 3,
        unitPrice: 20000,
        previousQuantity: 0,
        currentQuantity: 0,
        cumulativeQuantity: 0,
        completionPercent: 0,
        previousAmount: 0,
        currentAmount: 0,
        cumulativeAmount: 0
      }
    ],
    previousWorksAmount: 0,
    currentWorksAmount: 85000,
    totalCumulativeWorks: 85000,
    advancePaymentTotal: 55500,
    advanceDeductionPercent: 20,
    advanceDeductionAmount: 17000,
    retentionPercent: 5,
    retentionAmount: 4250,
    otherDeductions: 0,
    taxPercent: 0,
    taxAmount: 0,
    netPayable: 63750,
    payments: [
      {
        id: 'cpay-1',
        date: '2026-02-20',
        amount: 63750,
        method: 'bank_transfer',
        reference: 'TRF-88412',
        notes: 'صرف كامل صافي المستخلص الجاري رقم 1 بعد استقطاع المقدم والضمان'
      }
    ],
    amountPaid: 63750,
    notes: 'مستخلص جاري رقم (1) - معتمد من الاستشاري ومكتب المشاريع',
    createdAt: '2026-02-15T10:00:00Z'
  },
  {
    id: 'cert-2',
    companyId: 'comp-1',
    certificateNumber: 'CERT-2026-002',
    sequenceNumber: 2,
    certificateType: 'progress',
    partyType: 'client',
    projectId: 'proj-1',
    projectName: 'تطوير البوابة الذكية لمجموعة المدى',
    contractId: 'cont-1',
    contractNumber: 'CONT-2026-001',
    partyId: 'c1',
    partyName: 'مجموعة المدى للمقاولات والتطوير',
    costCenterId: 'cc-300',
    costCenterName: 'قطاع المشاريع والتنفيذ البرمجي',
    date: '2026-03-10',
    periodFrom: '2026-02-16',
    periodTo: '2026-03-10',
    status: 'partial',
    items: [
      {
        id: 'ci-2-1',
        itemCode: '1.1',
        description: 'تجهيز البنية التحتية السحابية وقواعد البيانات الرئيسية',
        unit: 'مقطوعية',
        contractQuantity: 1,
        unitPrice: 45000,
        previousQuantity: 1,
        currentQuantity: 0,
        cumulativeQuantity: 1,
        completionPercent: 100,
        previousAmount: 45000,
        currentAmount: 0,
        cumulativeAmount: 45000
      },
      {
        id: 'ci-2-2',
        itemCode: '1.2',
        description: 'تصميم وتنفيذ وحدات متابعة المواقع والمستخلصات الميدانية',
        unit: 'مرحلة',
        contractQuantity: 4,
        unitPrice: 20000,
        previousQuantity: 2,
        currentQuantity: 1.5,
        cumulativeQuantity: 3.5,
        completionPercent: 87.5,
        previousAmount: 40000,
        currentAmount: 30000,
        cumulativeAmount: 70000
      },
      {
        id: 'ci-2-3',
        itemCode: '1.3',
        description: 'تكامل بوابات الدفع والتحصيل وتقارير المراجعة الهندسية',
        unit: 'وحدة',
        contractQuantity: 3,
        unitPrice: 20000,
        previousQuantity: 0,
        currentQuantity: 1.5,
        cumulativeQuantity: 1.5,
        completionPercent: 50,
        previousAmount: 0,
        currentAmount: 30000,
        cumulativeAmount: 30000
      }
    ],
    previousWorksAmount: 85000,
    currentWorksAmount: 60000,
    totalCumulativeWorks: 145000,
    advancePaymentTotal: 55500,
    advanceDeductionPercent: 20,
    advanceDeductionAmount: 12000,
    retentionPercent: 5,
    retentionAmount: 3000,
    otherDeductions: 0,
    taxPercent: 0,
    taxAmount: 0,
    netPayable: 45000,
    payments: [
      {
        id: 'cpay-2',
        date: '2026-03-14',
        amount: 25000,
        method: 'check',
        reference: 'CHK-50921',
        notes: 'دفعة أولى تحت حساب المستخلص رقم 2'
      }
    ],
    amountPaid: 25000,
    notes: 'مستخلص جاري رقم (2) - جاري استكمال المتبقي بعد التسليم الميداني',
    createdAt: '2026-03-10T11:30:00Z'
  }
];

// ----------------------------------------------------
// USERS & ROLES (المستخدمون والأدوار)
// ----------------------------------------------------
export const sampleRoles: UserRoleConfig[] = [
  {
    role: 'super_admin',
    nameAr: 'مدير النظام (صلاحيات كاملة)',
    nameEn: 'Super Administrator',
    descriptionAr: 'صلاحية غير مقيدة لجميع الموديولات والتقارير وإعدادات النظام الحساسة والمستخدمين',
    descriptionEn: 'Full unrestricted access to all modules, reports, system settings, and user management',
    badgeColor: 'text-indigo-700 bg-indigo-50 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    permissions: {
      accounting: { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true },
      selling: { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true },
      pos: { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true },
      buying: { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true },
      stock: { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true },
      projects: { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true },
      hr: { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true },
      payroll: { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true },
      manufacturing: { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true },
      crm: { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true },
      maintenance: { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true },
      healthcare: { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true },
      wa_pilot: { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true },
      zatca: { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true },
      ai: { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true },
      build: { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true },
      data_import: { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true },
      settings: { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true },
      users: { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true }
    }
  },
  {
    role: 'accountant',
    nameAr: 'المحاسب العام والمالي',
    nameEn: 'Chief Accountant',
    descriptionAr: 'إدارة شجرة الحسابات، قيود اليومية، سندات القبض والصرف، فواتير المبيعات والشراء والتقارير المالية',
    descriptionEn: 'Manage chart of accounts, journal entries, vouchers, invoices, and financial reports',
    badgeColor: 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    permissions: {
      accounting: { view: true, create: true, edit: true, delete: false, post: true, reports: true, settings: true },
      selling: { view: true, create: true, edit: true, delete: false, post: true, reports: true, settings: false },
      pos: { view: true, create: false, edit: false, delete: false, post: true, reports: true, settings: false },
      buying: { view: true, create: true, edit: true, delete: false, post: true, reports: true, settings: false },
      stock: { view: true, create: false, edit: false, delete: false, post: false, reports: true, settings: false },
      projects: { view: true, create: false, edit: false, delete: false, post: false, reports: true, settings: false },
      hr: { view: true, create: false, edit: false, delete: false, post: false, reports: true, settings: false },
      payroll: { view: true, create: true, edit: true, delete: false, post: true, reports: true, settings: false },
      healthcare: { view: true, create: false, edit: false, delete: false, post: false, reports: true, settings: false },
      zatca: { view: true, create: true, edit: true, delete: false, post: true, reports: true, settings: true },
      ai: { view: true, create: true, edit: false, delete: false, post: false, reports: true, settings: false },
      data_import: { view: true, create: true, edit: true, delete: false, post: true, reports: true, settings: false },
      settings: { view: true, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      users: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false }
    }
  },
  {
    role: 'sales_manager',
    nameAr: 'مسؤول المبيعات والعملاء',
    nameEn: 'Sales & CRM Manager',
    descriptionAr: 'إصدار الفواتير وعروض الأسعار، إدارة العملاء والاتفاقيات ومتابعة مديونيات العملاء',
    descriptionEn: 'Create invoices, quotes, manage customers and track accounts receivable',
    badgeColor: 'text-blue-700 bg-blue-50 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    permissions: {
      accounting: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      selling: { view: true, create: true, edit: true, delete: false, post: true, reports: true, settings: true },
      pos: { view: true, create: true, edit: true, delete: false, post: true, reports: true, settings: true },
      crm: { view: true, create: true, edit: true, delete: false, post: true, reports: true, settings: true },
      buying: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      stock: { view: true, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      projects: { view: true, create: true, edit: true, delete: false, post: false, reports: false, settings: false },
      hr: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      payroll: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      wa_pilot: { view: true, create: true, edit: true, delete: false, post: true, reports: false, settings: false },
      zatca: { view: true, create: true, edit: false, delete: false, post: true, reports: true, settings: false },
      ai: { view: true, create: true, edit: false, delete: false, post: false, reports: true, settings: false },
      data_import: { view: true, create: true, edit: false, delete: false, post: true, reports: true, settings: false },
      settings: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      users: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false }
    }
  },
  {
    role: 'warehouse_keeper',
    nameAr: 'أمين المستودع والمخازن',
    nameEn: 'Inventory Controller',
    descriptionAr: 'استلام البضائع، حركات المناقلة، الجرد الفعلي، ومراقبة حدود إعادة الطلب',
    descriptionEn: 'Receive inventory, goods transfers, stock taking, and re-order alerts',
    badgeColor: 'text-amber-700 bg-amber-50 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    permissions: {
      accounting: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      selling: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      buying: { view: true, create: true, edit: false, delete: false, post: false, reports: false, settings: false },
      stock: { view: true, create: true, edit: true, delete: false, post: true, reports: true, settings: true },
      manufacturing: { view: true, create: true, edit: true, delete: false, post: true, reports: true, settings: false },
      maintenance: { view: true, create: true, edit: true, delete: false, post: false, reports: true, settings: false },
      projects: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      hr: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      payroll: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      data_import: { view: true, create: true, edit: false, delete: false, post: true, reports: true, settings: false },
      settings: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      users: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false }
    }
  },
  {
    role: 'purchase_officer',
    nameAr: 'مسؤول المشتريات والموردين',
    nameEn: 'Procurement Officer',
    descriptionAr: 'إدارة الموردين وفواتير المشتريات وطلبات التوريد ومتابعة مستحقات الموردين',
    descriptionEn: 'Manage suppliers, purchase invoices, procurement orders, and vendor payables',
    badgeColor: 'text-teal-700 bg-teal-50 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
    permissions: {
      accounting: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      selling: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      buying: { view: true, create: true, edit: true, delete: false, post: true, reports: true, settings: true },
      stock: { view: true, create: true, edit: false, delete: false, post: false, reports: false, settings: false },
      projects: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      hr: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      payroll: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      data_import: { view: true, create: true, edit: false, delete: false, post: true, reports: true, settings: false },
      settings: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      users: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false }
    }
  },
  {
    role: 'hr_specialist',
    nameAr: 'أخصائي الموارد البشرية والرواتب',
    nameEn: 'HR & Payroll Specialist',
    descriptionAr: 'إدارة ملفات الموظفين، متابعة الحضور والانصراف، وإعداد واعتماد مسيرات الرواتب',
    descriptionEn: 'Manage employee profiles, attendance tracking, and monthly payroll processing',
    badgeColor: 'text-rose-700 bg-rose-50 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    permissions: {
      accounting: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      selling: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      buying: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      stock: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      projects: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      hr: { view: true, create: true, edit: true, delete: false, post: true, reports: true, settings: true },
      payroll: { view: true, create: true, edit: true, delete: false, post: true, reports: true, settings: true },
      data_import: { view: true, create: true, edit: false, delete: false, post: true, reports: true, settings: false },
      settings: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      users: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false }
    }
  },
  {
    role: 'project_manager',
    nameAr: 'مدير المشاريع والعقود',
    nameEn: 'Project & Contract Manager',
    descriptionAr: 'إنشاء ومتابعة المشاريع والعقود التعاقدية، وتعيين المهام، وتتبع الميزانية ونسب الإنجاز',
    descriptionEn: 'Manage projects, deliverables, contracts, milestone budgets, and tasks',
    badgeColor: 'text-purple-700 bg-purple-50 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
    permissions: {
      accounting: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      selling: { view: true, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      buying: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      stock: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      projects: { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true },
      hr: { view: true, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      payroll: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      data_import: { view: true, create: true, edit: false, delete: false, post: true, reports: true, settings: false },
      settings: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      users: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false }
    }
  },
  {
    role: 'healthcare_manager',
    nameAr: 'مدير الرعاية الصحية',
    nameEn: 'Healthcare Manager',
    descriptionAr: 'إدارة شاملة لموديول الرعاية الصحية: حجوزات الاستقبال، المرضى، الأطباء، الخدمات والوحدات، التقارير، وإعدادات الاستقبال',
    descriptionEn: 'Full management of Healthcare module: reception bookings, patients, doctors, services setup, reports, and reception settings',
    badgeColor: 'text-teal-700 bg-teal-50 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
    permissions: {
      accounting: { view: true, create: false, edit: false, delete: false, post: false, reports: true, settings: false },
      selling: { view: true, create: true, edit: false, delete: false, post: true, reports: true, settings: false },
      buying: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      stock: { view: true, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      projects: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      hr: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      payroll: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      healthcare: { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true },
      data_import: { view: true, create: false, edit: false, delete: false, post: false, reports: true, settings: false },
      settings: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      users: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false }
    }
  },
  {
    role: 'hc_receptionist',
    nameAr: 'موظف الاستقبال',
    nameEn: 'Healthcare Receptionist',
    descriptionAr: 'تسجيل ملفات المرضى، إنشاء حجوزات الاستقبال، تحصيل الدفعات وطباعة الإيصالات، وعرض تقارير الحركة اليومية ضمن الوحدات المصرح بها',
    descriptionEn: 'Register patients, manage reception bookings, collect payments, print receipts, and view allowed reception reports',
    badgeColor: 'text-cyan-700 bg-cyan-50 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800',
    permissions: {
      accounting: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      selling: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      buying: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      stock: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      projects: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      hr: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      payroll: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      healthcare: { view: true, create: true, edit: true, delete: false, post: true, reports: true, settings: false },
      data_import: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      settings: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false },
      users: { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false }
    }
  }
];

export const sampleUsers: ErpUser[] = [
  {
    id: 'user-1',
    name: 'Administrator',
    email: 'admin@erpclick.eg',
    username: 'Administrator',
    password: 'sha256$b34006d301efb7bcbd2a687d3a3cd917$66833e9bac82186816ba6d25bad5a0b67e26509bbc4ec468ff975723aeb3dc1c',
    role: 'super_admin',
    allowedCompanyIds: undefined,
    phone: '+20 10 1234 5678',
    branch: 'المقر الرئيسي - القاهرة',
    jobTitle: 'مدير النظام العام',
    department: 'الإدارة العليا وتقنية المعلومات',
    bio: 'الحساب الرئيسي لإدارة الشركات والمستخدمين والصلاحيات ومراجعة جميع العمليات المالية والتشغيلية.',
    status: 'active',
    lastLogin: 'الآن (نشط)',
    avatarColor: 'bg-indigo-600',
    createdAt: '2025-01-01T08:00:00Z'
  },
  {
    id: 'user-owner',
    name: 'Owner',
    email: 'owner@erpclick.eg',
    username: 'Owner',
    password: 'Owner',
    role: 'super_admin',
    allowedCompanyIds: undefined,
    phone: '+20 10 0000 0001',
    branch: 'المقر الرئيسي - القاهرة',
    jobTitle: 'مالك النظام',
    department: 'الإدارة العليا',
    bio: 'حساب مالك النظام بصلاحيات الإدارة الكاملة دون الوصول إلى استوديو البناء والتخصيص أو حساب مدير النظام.',
    status: 'active',
    lastLogin: 'نشط',
    avatarColor: 'bg-amber-600',
    createdAt: '2025-01-01T08:05:00Z'
  },
  {
    id: 'user-2',
    name: 'أ. سارة فهمي',
    email: 'sara.fahmy@erpclick.eg',
    username: 'sara.accountant',
    password: '123456',
    role: 'accountant',
    allowedCompanyIds: ['comp-1', 'comp-2'],
    phone: '+20 12 9876 5432',
    branch: 'المقر الرئيسي - القاهرة',
    jobTitle: 'رئيسة قسم المحاسبة',
    department: 'الإدارة المالية',
    bio: 'مسؤولة عن قيود اليومية، التسويات البنكية، ومراجعة الإقرارات الضريبية والتقارير الختامية.',
    status: 'active',
    lastLogin: 'اليوم، 10:15 ص',
    avatarColor: 'bg-emerald-600',
    createdAt: '2025-01-15T09:00:00Z'
  },
  {
    id: 'user-3',
    name: 'أ. محمود الشريف',
    email: 'm.elsharif@erpclick.eg',
    username: 'mahmoud.sales',
    password: '123456',
    role: 'sales_manager',
    allowedCompanyIds: ['comp-1'],
    phone: '+20 11 5544 3322',
    branch: 'فرع الإسكندرية',
    jobTitle: 'مدير المبيعات وتطوير الأعمال',
    department: 'المبيعات وخدمة العملاء',
    bio: 'متابعة حسابات كبار العملاء وإصدار عروض الأسعار واعتماد عقود التوريد.',
    status: 'active',
    lastLogin: 'أمس، 04:40 م',
    avatarColor: 'bg-blue-600',
    createdAt: '2025-02-01T10:00:00Z'
  },
  {
    id: 'user-4',
    name: 'أ. إبراهيم فتحي',
    email: 'ibrahim.fathy@erpclick.eg',
    username: 'ibrahim.stock',
    password: '123456',
    role: 'warehouse_keeper',
    allowedCompanyIds: ['comp-1'],
    phone: '+20 10 7766 5544',
    branch: 'المستودع المركزي - العبور',
    jobTitle: 'أمين المستودع المركزي',
    department: 'المخازن وسلاسل الإمداد',
    bio: 'إدارة أذون الاستلام والصرف المخزني، متابعة الجرد الدوري، وتنبيهات الحد الأدنى.',
    status: 'active',
    lastLogin: 'أمس، 02:15 م',
    avatarColor: 'bg-amber-600',
    createdAt: '2025-02-10T08:30:00Z'
  },
  {
    id: 'user-5',
    name: 'م. طارق العوضي',
    email: 'tarek.awady@erpclick.eg',
    username: 'tarek.projects',
    password: '123456',
    role: 'project_manager',
    allowedCompanyIds: ['comp-1', 'comp-2'],
    phone: '+20 15 2233 4455',
    branch: 'المقر الرئيسي - القاهرة',
    jobTitle: 'مدير تسليم المشاريع',
    department: 'إدارة المشاريع والتنفيذ',
    bio: 'الإشراف على خطط تنفيذ المشاريع التعاقدية وربط التكاليف بمراكز التكلفة.',
    status: 'active',
    lastLogin: 'منذ يومين',
    avatarColor: 'bg-purple-600',
    createdAt: '2025-03-01T11:00:00Z'
  }
];

// ----------------------------------------------------
// PAYMENT METHODS (طرق السداد)
// ----------------------------------------------------
export const samplePaymentMethods: PaymentMethod[] = [
  {
    id: 'pm-cash',
    companyId: 'comp-1',
    code: 'cash',
    nameAr: 'نقداً (خزينة الكاش)',
    nameEn: 'Cash',
    type: 'cash',
    defaultAccountId: 'acc-111',
    isActive: true,
    notes: 'السداد النقدي المباشر عبر الخزينة الرئيسية',
    createdAt: '2026-01-01T08:00:00Z'
  },
  {
    id: 'pm-bank',
    companyId: 'comp-1',
    code: 'bank_transfer',
    nameAr: 'تحويل بنكي',
    nameEn: 'Bank Transfer',
    type: 'bank',
    defaultAccountId: 'acc-112',
    isActive: true,
    notes: 'تحويلات الحساب البنكي للشركات',
    createdAt: '2026-01-01T08:00:00Z'
  },
  {
    id: 'pm-card',
    companyId: 'comp-1',
    code: 'credit_card',
    nameAr: 'بطاقة بنكية / فيزا',
    nameEn: 'Credit Card',
    type: 'card',
    defaultAccountId: 'acc-112',
    isActive: true,
    notes: 'نقاط البيع والدفع الإلكتروني بالبطاقات',
    createdAt: '2026-01-01T08:00:00Z'
  },
  {
    id: 'pm-check',
    companyId: 'comp-1',
    code: 'check',
    nameAr: 'شيك مصرفي',
    nameEn: 'Bank Check',
    type: 'check',
    defaultAccountId: 'acc-112',
    isActive: true,
    notes: 'شيكات بنكية صادرة وواردة',
    createdAt: '2026-01-01T08:00:00Z'
  },
  {
    id: 'pm-instapay',
    companyId: 'comp-1',
    code: 'instapay',
    nameAr: 'إنستاباي / محفظة إلكترونية',
    nameEn: 'InstaPay / E-Wallet',
    type: 'wallet',
    defaultAccountId: 'acc-112',
    isActive: true,
    notes: 'التحويل اللحظي والمحافظ الإلكترونية',
    createdAt: '2026-01-01T08:00:00Z'
  },
  {
    id: 'c2-pm-cash',
    companyId: 'comp-2',
    code: 'cash',
    nameAr: 'نقداً (خزينة الكاش)',
    nameEn: 'Cash',
    type: 'cash',
    defaultAccountId: 'c2-acc-111',
    isActive: true,
    createdAt: '2026-01-01T08:00:00Z'
  },
  {
    id: 'c2-pm-bank',
    companyId: 'comp-2',
    code: 'bank_transfer',
    nameAr: 'تحويل بنكي',
    nameEn: 'Bank Transfer',
    type: 'bank',
    defaultAccountId: 'c2-acc-112',
    isActive: true,
    createdAt: '2026-01-01T08:00:00Z'
  },
  {
    id: 'c2-pm-card',
    companyId: 'comp-2',
    code: 'credit_card',
    nameAr: 'بطاقة بنكية / مدى',
    nameEn: 'Credit / Mada Card',
    type: 'card',
    defaultAccountId: 'c2-acc-112',
    isActive: true,
    createdAt: '2026-01-01T08:00:00Z'
  },
  {
    id: 'c2-pm-check',
    companyId: 'comp-2',
    code: 'check',
    nameAr: 'شيك مصرفي',
    nameEn: 'Bank Check',
    type: 'check',
    defaultAccountId: 'c2-acc-112',
    isActive: true,
    createdAt: '2026-01-01T08:00:00Z'
  }
];

export function createStarterPaymentMethods(
  companyId: string,
  cashAccountId?: string,
  bankAccountId?: string
): PaymentMethod[] {
  const now = new Date().toISOString();
  return [
    {
      id: `pm-${companyId}-cash`,
      companyId,
      code: 'cash',
      nameAr: 'نقداً (خزينة الكاش)',
      nameEn: 'Cash',
      type: 'cash',
      defaultAccountId: cashAccountId,
      isActive: true,
      createdAt: now
    },
    {
      id: `pm-${companyId}-bank`,
      companyId,
      code: 'bank_transfer',
      nameAr: 'تحويل بنكي',
      nameEn: 'Bank Transfer',
      type: 'bank',
      defaultAccountId: bankAccountId,
      isActive: true,
      createdAt: now
    },
    {
      id: `pm-${companyId}-card`,
      companyId,
      code: 'credit_card',
      nameAr: 'بطاقة بنكية',
      nameEn: 'Credit Card',
      type: 'card',
      defaultAccountId: bankAccountId,
      isActive: true,
      createdAt: now
    },
    {
      id: `pm-${companyId}-check`,
      companyId,
      code: 'check',
      nameAr: 'شيك مصرفي',
      nameEn: 'Bank Check',
      type: 'check',
      defaultAccountId: bankAccountId,
      isActive: true,
      createdAt: now
    }
  ];
}

// ----------------------------------------------------
// SAMPLE FIXED ASSETS (الأصول الثابتة الافتراضية)
// ----------------------------------------------------
export const sampleFixedAssets: FixedAsset[] = [
  {
    id: 'ast-1',
    companyId: 'comp-1',
    assetCode: 'AST-001',
    name: 'خوادم Dell PowerEdge ومعدات الشبكة الرئيسية',
    category: 'computers',
    accountId: 'acc-121',
    purchaseDate: '2025-03-15',
    purchaseCost: 85000,
    accumulatedDepreciation: 12000,
    usefulLifeYears: 5,
    salvageValue: 5000,
    serialNumber: 'DL-PE-99210',
    location: 'غرفة الخوادم - المقر الرئيسي',
    custodianName: 'فهد القحطاني',
    costCenterId: 'cc-1',
    status: 'active',
    notes: 'خادمان رئيسيان لتشغيل الأنظمة السحابية وقواعد البيانات مع وحدات UPS.',
    createdAt: '2025-03-15T09:00:00Z'
  },
  {
    id: 'ast-2',
    companyId: 'comp-1',
    assetCode: 'AST-002',
    name: 'محطات عمل وأجهزة حاسوب محمولة لفريق التطوير',
    category: 'computers',
    accountId: 'acc-121',
    purchaseDate: '2025-06-01',
    purchaseCost: 35000,
    accumulatedDepreciation: 5000,
    usefulLifeYears: 4,
    salvageValue: 3000,
    serialNumber: 'WS-DEV-2025',
    location: 'قسم التطوير الهندسي',
    custodianName: 'م. طارق المنصور',
    costCenterId: 'cc-2',
    status: 'active',
    notes: '5 أجهزة محمولة عالية الأداء وشاشات احترافية لفريق البرمجة.',
    createdAt: '2025-06-01T10:30:00Z'
  },
  {
    id: 'ast-3',
    companyId: 'comp-1',
    assetCode: 'AST-003',
    name: 'تجهيزات وأثاث المكاتب الإدارية وقاعة الاجتماعات',
    category: 'furniture',
    accountId: 'acc-121',
    purchaseDate: '2025-01-20',
    purchaseCost: 20000,
    accumulatedDepreciation: 2000,
    usefulLifeYears: 10,
    salvageValue: 0,
    serialNumber: 'FRN-HQ-042',
    location: 'المقر الرئيسي - الدور الثالث',
    custodianName: 'سارة السبيعي',
    costCenterId: 'cc-1',
    status: 'active',
    notes: 'طاولات اجتماعات ومكاتب تنفيذية وكراسي طبية.',
    createdAt: '2025-01-20T08:00:00Z'
  }
];

// ----------------------------------------------------
// HR DEPARTMENTS, ATTENDANCE, PENALTIES & EXPENSE CLAIMS
// ----------------------------------------------------
const hrIsoDaysAgo = (days: number): string => {
  const dt = new Date();
  dt.setDate(dt.getDate() - days);
  return dt.toISOString().split('T')[0];
};
const hrCurrentMonth = new Date().toISOString().slice(0, 7);

export const sampleHrDepartments: HrDepartment[] = [
  {
    id: 'dept-eng',
    companyId: 'comp-1',
    code: 'DEP-ENG',
    nameAr: 'الهندسة والبرمجيات',
    nameEn: 'Engineering & Software',
    managerId: 'emp-1',
    managerName: 'م. أحمد كمال الدين',
    costCenterId: 'cc-300',
    costCenterName: 'قطاع المشاريع والتنفيذ البرمجي',
    defaultShiftStart: '09:00',
    defaultShiftEnd: '17:00',
    description: 'تطوير الأنظمة والتطبيقات وضمان الجودة',
    isActive: true,
    createdAt: '2024-05-01T08:00:00Z'
  },
  {
    id: 'dept-ops',
    companyId: 'comp-1',
    code: 'DEP-OPS',
    nameAr: 'الإدارة والتشغيل',
    nameEn: 'Administration & Operations',
    managerId: 'emp-2',
    managerName: 'سارة التميمي',
    costCenterId: 'cc-110',
    costCenterName: 'الإدارة العامة والمالية',
    defaultShiftStart: '09:00',
    defaultShiftEnd: '17:00',
    description: 'الموارد البشرية والشؤون الإدارية والتشغيل اليومي',
    isActive: true,
    createdAt: '2024-05-01T08:00:00Z'
  },
  {
    id: 'dept-des',
    companyId: 'comp-1',
    code: 'DEP-DES',
    nameAr: 'التصميم الإبداعي',
    nameEn: 'Creative Design',
    managerId: 'emp-4',
    managerName: 'ريان فهد العتيبي',
    costCenterId: 'cc-200',
    costCenterName: 'المبيعات والتسويق الرقمي',
    defaultShiftStart: '09:30',
    defaultShiftEnd: '17:30',
    description: 'تصميم واجهات المستخدم والهوية البصرية',
    isActive: true,
    createdAt: '2025-01-01T08:00:00Z'
  },
  {
    id: 'dept-c2-sales',
    companyId: 'comp-2',
    code: 'DEP-SLS',
    nameAr: 'المبيعات والتوزيع',
    nameEn: 'Sales & Distribution',
    managerId: 'c2-emp-1',
    managerName: 'ماجد فهد العتيبي',
    costCenterId: 'cc-2-200',
    costCenterName: 'المعارض والمبيعات التجارية',
    defaultShiftStart: '09:00',
    defaultShiftEnd: '17:00',
    isActive: true,
    createdAt: '2025-01-01T08:00:00Z'
  },
  {
    id: 'dept-c2-log',
    companyId: 'comp-2',
    code: 'DEP-LOG',
    nameAr: 'المستودعات والشحن',
    nameEn: 'Warehousing & Logistics',
    managerId: 'c2-emp-2',
    managerName: 'طارق الدوسري',
    costCenterId: 'cc-2-300',
    costCenterName: 'اللوجستيات والشحن الدولي',
    defaultShiftStart: '08:00',
    defaultShiftEnd: '16:00',
    isActive: true,
    createdAt: '2025-01-01T08:00:00Z'
  }
];

export const sampleAttendanceRecords: AttendanceRecord[] = [
  {
    id: 'att-1',
    companyId: 'comp-1',
    date: hrIsoDaysAgo(0),
    employeeId: 'emp-1',
    employeeName: 'م. أحمد كمال الدين',
    department: 'الهندسة والبرمجيات',
    status: 'present',
    checkIn: '08:55',
    checkOut: '17:10',
    lateMinutes: 0,
    overtimeMinutes: 10,
    workingHours: 8.25,
    notes: 'التزام كامل بالمواعيد',
    createdAt: new Date().toISOString()
  },
  {
    id: 'att-2',
    companyId: 'comp-1',
    date: hrIsoDaysAgo(0),
    employeeId: 'emp-2',
    employeeName: 'سارة التميمي',
    department: 'الإدارة والتشغيل',
    status: 'present',
    checkIn: '09:00',
    checkOut: '17:00',
    lateMinutes: 0,
    overtimeMinutes: 0,
    workingHours: 8,
    createdAt: new Date().toISOString()
  },
  {
    id: 'att-3',
    companyId: 'comp-1',
    date: hrIsoDaysAgo(0),
    employeeId: 'emp-3',
    employeeName: 'م. حسام السيد',
    department: 'الهندسة والبرمجيات',
    status: 'remote',
    checkIn: '09:15',
    checkOut: '17:00',
    lateMinutes: 15,
    overtimeMinutes: 0,
    workingHours: 7.75,
    notes: 'عمل عن بعد بالتنسيق مع مدير المشروع',
    createdAt: new Date().toISOString()
  },
  {
    id: 'att-4',
    companyId: 'comp-1',
    date: hrIsoDaysAgo(0),
    employeeId: 'emp-4',
    employeeName: 'ريان فهد العتيبي',
    department: 'التصميم الإبداعي',
    status: 'present',
    checkIn: '09:35',
    checkOut: '17:00',
    lateMinutes: 35,
    overtimeMinutes: 0,
    workingHours: 7.42,
    notes: 'تأخير صباحي 35 دقيقة',
    createdAt: new Date().toISOString()
  },
  {
    id: 'att-5',
    companyId: 'comp-1',
    date: hrIsoDaysAgo(0),
    employeeId: 'emp-5',
    employeeName: 'هند الجوهري',
    department: 'الهندسة والبرمجيات',
    status: 'leave',
    lateMinutes: 0,
    overtimeMinutes: 0,
    workingHours: 0,
    notes: 'إجازة سنوية معتمدة',
    createdAt: new Date().toISOString()
  },
  {
    id: 'att-6',
    companyId: 'comp-1',
    date: hrIsoDaysAgo(1),
    employeeId: 'emp-1',
    employeeName: 'م. أحمد كمال الدين',
    department: 'الهندسة والبرمجيات',
    status: 'present',
    checkIn: '08:50',
    checkOut: '18:00',
    lateMinutes: 0,
    overtimeMinutes: 60,
    workingHours: 9.17,
    notes: 'ساعة إضافية لإطلاق النسخة التجريبية',
    createdAt: new Date().toISOString()
  },
  {
    id: 'att-7',
    companyId: 'comp-1',
    date: hrIsoDaysAgo(1),
    employeeId: 'emp-4',
    employeeName: 'ريان فهد العتيبي',
    department: 'التصميم الإبداعي',
    status: 'absent',
    lateMinutes: 0,
    overtimeMinutes: 0,
    workingHours: 0,
    notes: 'غياب بدون إخطار مسبق',
    createdAt: new Date().toISOString()
  }
];

export const sampleHrPenaltiesRewards: HrPenaltyReward[] = [
  {
    id: 'pen-1',
    companyId: 'comp-1',
    referenceNumber: 'PEN-2026-001',
    date: hrIsoDaysAgo(1),
    month: hrCurrentMonth,
    employeeId: 'emp-4',
    employeeName: 'ريان فهد العتيبي',
    department: 'التصميم الإبداعي',
    recordType: 'penalty',
    category: 'absence',
    calculationMode: 'days',
    daysCount: 1,
    amount: 393,
    reason: 'خصم يوم غياب بدون إذن مسبق',
    status: 'approved',
    createdAt: new Date().toISOString()
  },
  {
    id: 'bon-1',
    companyId: 'comp-1',
    referenceNumber: 'BON-2026-001',
    date: hrIsoDaysAgo(2),
    month: hrCurrentMonth,
    employeeId: 'emp-1',
    employeeName: 'م. أحمد كمال الدين',
    department: 'الهندسة والبرمجيات',
    recordType: 'bonus',
    category: 'performance',
    calculationMode: 'fixed',
    amount: 1000,
    reason: 'مكافأة إنجاز وتسليم مرحلة المشروع قبل الموعد',
    status: 'approved',
    createdAt: new Date().toISOString()
  }
];

export const sampleEmployeeExpenseClaims: EmployeeExpenseClaim[] = [
  {
    id: 'eclm-1',
    companyId: 'comp-1',
    claimNumber: 'EC-2026-001',
    date: hrIsoDaysAgo(2),
    month: hrCurrentMonth,
    employeeId: 'emp-1',
    employeeName: 'م. أحمد كمال الدين',
    department: 'الهندسة والبرمجيات',
    costCenterId: 'cc-300',
    category: 'travel',
    description: 'انتقالات وزيارة ميدانية لمقر العميل لتركيب السيرفر',
    amount: 350,
    reimburseViaPayroll: true,
    status: 'approved',
    createdAt: new Date().toISOString()
  },
  {
    id: 'eclm-2',
    companyId: 'comp-1',
    claimNumber: 'EC-2026-002',
    date: hrIsoDaysAgo(3),
    month: hrCurrentMonth,
    employeeId: 'emp-2',
    employeeName: 'سارة التميمي',
    department: 'الإدارة والتشغيل',
    costCenterId: 'cc-110',
    category: 'supplies',
    description: 'شراء مستلزمات مكتبية وطباعة عقود التعاقدات',
    amount: 220,
    reimburseViaPayroll: true,
    status: 'approved',
    createdAt: new Date().toISOString()
  }
];

export const sampleHrLeaveRequests: HrLeaveRequest[] = [
  {
    id: 'lv-1',
    companyId: 'comp-1',
    employeeId: 'emp-5',
    employeeName: 'هند الجوهري',
    department: 'الهندسة والبرمجيات',
    leaveType: 'annual',
    fromDate: hrIsoDaysAgo(0),
    toDate: hrIsoDaysAgo(0),
    days: 1,
    reason: 'إجازة سنوية اعتيادية',
    status: 'approved',
    createdAt: new Date().toISOString()
  }
];
export const createStarterHrCategories = (companyId: string): HrCategory[] => {
  const prefixId = (key: string) => (companyId === 'comp-1' ? key : `${companyId}-${key}`);
  const nowIso = '2025-01-01T08:00:00Z';
  return [
    // Penalty categories
    {
      id: prefixId('lateness'),
      companyId,
      code: 'PEN-01',
      scope: 'penalty',
      nameAr: 'تأخير / انصراف مبكر',
      nameEn: 'Lateness / Early Leave',
      isActive: true,
      createdAt: nowIso
    },
    {
      id: prefixId('absence'),
      companyId,
      code: 'PEN-02',
      scope: 'penalty',
      nameAr: 'غياب بدون إذن',
      nameEn: 'Unexcused Absence',
      isActive: true,
      createdAt: nowIso
    },
    {
      id: prefixId('misconduct'),
      companyId,
      code: 'PEN-03',
      scope: 'penalty',
      nameAr: 'مخالفة إدارية / لائحة',
      nameEn: 'Policy Violation',
      isActive: true,
      createdAt: nowIso
    },
    {
      id: prefixId('advance'),
      companyId,
      code: 'PEN-04',
      scope: 'penalty',
      nameAr: 'سلفة / خصم مباشر',
      nameEn: 'Salary Advance / Deduction',
      isActive: true,
      createdAt: nowIso
    },
    // Bonus categories
    {
      id: prefixId('performance'),
      companyId,
      code: 'BON-01',
      scope: 'bonus',
      nameAr: 'مكافأة أداء وإنجاز',
      nameEn: 'Performance Bonus',
      isActive: true,
      createdAt: nowIso
    },
    {
      id: prefixId('overtime'),
      companyId,
      code: 'BON-02',
      scope: 'bonus',
      nameAr: 'بدل ساعات إضافية',
      nameEn: 'Overtime Pay',
      isActive: true,
      createdAt: nowIso
    },
    // Expense claim categories
    {
      id: prefixId('travel'),
      companyId,
      code: 'EXP-01',
      scope: 'expense',
      nameAr: 'انتقالات ومأموريات',
      nameEn: 'Travel & Errands',
      isActive: true,
      createdAt: nowIso
    },
    {
      id: prefixId('meals'),
      companyId,
      code: 'EXP-02',
      scope: 'expense',
      nameAr: 'ضيافة ووجبات عمل',
      nameEn: 'Meals & Hospitality',
      isActive: true,
      createdAt: nowIso
    },
    {
      id: prefixId('telecom'),
      companyId,
      code: 'EXP-03',
      scope: 'expense',
      nameAr: 'اتصالات وإنترنت',
      nameEn: 'Telecom & Internet',
      isActive: true,
      createdAt: nowIso
    },
    {
      id: prefixId('supplies'),
      companyId,
      code: 'EXP-04',
      scope: 'expense',
      nameAr: 'مشتريات ومستلزمات',
      nameEn: 'Supplies & Purchases',
      isActive: true,
      createdAt: nowIso
    },
    {
      id: prefixId('maintenance'),
      companyId,
      code: 'EXP-05',
      scope: 'expense',
      nameAr: 'صيانة وتشغيل',
      nameEn: 'Maintenance',
      isActive: true,
      createdAt: nowIso
    },
    {
      id: prefixId('other'),
      companyId,
      code: 'EXP-06',
      scope: 'expense',
      nameAr: 'مصروفات أخرى',
      nameEn: 'Other Expenses',
      isActive: true,
      createdAt: nowIso
    }
  ];
};

export const sampleHrCategories: HrCategory[] = [
  ...createStarterHrCategories('comp-1'),
  ...createStarterHrCategories('comp-2')
];

// ----------------------------------------------------
// TASK TYPES MASTER DATA (بيانات رئيسية لأنواع المهام)
// ----------------------------------------------------
export const createStarterTaskTypes = (companyId: string): TaskTypeMaster[] => {
  const prefixId = (slug: string) =>
    companyId === 'comp-1' ? `tt-${slug}` : `${companyId}-tt-${slug}`;
  const nowIso = '2026-01-01T00:00:00Z';

  return [
    {
      id: prefixId('photography'),
      companyId,
      code: 'TSK-PHOTO',
      nameAr: 'تصوير ميداني',
      nameEn: 'Photography',
      description: 'توثيق مرئي وتصوير فوتوغرافي أو فيديو في مواقع العملاء أو الاستوديو',
      color: 'purple',
      isActive: true,
      createdAt: nowIso
    },
    {
      id: prefixId('field_errand'),
      companyId,
      code: 'TSK-ERRAND',
      nameAr: 'مأمورية خارجية',
      nameEn: 'Field Errand',
      description: 'مهمة خارجية لتسليم مستندات أو مراجعة جهات رسمية وعملاء',
      color: 'amber',
      isActive: true,
      createdAt: nowIso
    },
    {
      id: prefixId('site_visit'),
      companyId,
      code: 'TSK-SITE',
      nameAr: 'زيارة موقع',
      nameEn: 'Site Visit',
      description: 'معاينة فنية أو متابعة تنفيذ في موقع العمل أو العميل',
      color: 'sky',
      isActive: true,
      createdAt: nowIso
    },
    {
      id: prefixId('delivery'),
      companyId,
      code: 'TSK-DLV',
      nameAr: 'تسليم / تحصيل',
      nameEn: 'Delivery & Collection',
      description: 'تسليم أجهزة أو مستلزمات أو تحصيل دفعات ومستخلصات',
      color: 'teal',
      isActive: true,
      createdAt: nowIso
    },
    {
      id: prefixId('technical'),
      companyId,
      code: 'TSK-TECH',
      nameAr: 'مهمة فنية / برمجية',
      nameEn: 'Technical / IT',
      description: 'أعمال فنية وبرمجية واختبارات جودة وتشغيل أنظمة',
      color: 'indigo',
      isActive: true,
      createdAt: nowIso
    },
    {
      id: prefixId('office'),
      companyId,
      code: 'TSK-OFF',
      nameAr: 'عمل مكتبي',
      nameEn: 'Office Work',
      description: 'إعداد تقارير أو مراجعات إدارية وتنسيقية داخل المقر',
      color: 'slate',
      isActive: true,
      createdAt: nowIso
    },
    {
      id: prefixId('other'),
      companyId,
      code: 'TSK-OTH',
      nameAr: 'أخرى',
      nameEn: 'Other',
      description: 'مهام متنوعة غير مصنفة ضمن القوائم الأساسية',
      color: 'slate',
      isActive: true,
      createdAt: nowIso
    }
  ];
};

export const sampleTaskTypes: TaskTypeMaster[] = [
  ...createStarterTaskTypes('comp-1'),
  ...createStarterTaskTypes('comp-2')
];

// ----------------------------------------------------
// PROJECT & STANDALONE TASKS (المهام)
// ----------------------------------------------------
export const sampleProjectTasks: ProjectTask[] = [
  {
    id: 'ptask-1',
    companyId: 'comp-1',
    taskNumber: 'TSK-2026-001',
    title: 'تصوير ميداني لمقر مجموعة المدى وتوثيق مراحل التنفيذ',
    description: 'تصوير فوتوغرافي وفيديو تعريفي للموقع والمرافق لصالح البوابة الإلكترونية للمشروع',
    taskType: 'tt-photography',
    taskTypeId: 'tt-photography',
    taskTypeName: 'تصوير ميداني',
    location: 'الرياض - حي الملقا - مقر مجموعة المدى',
    projectId: 'proj-1',
    projectName: 'تطوير البوابة الذكية لمجموعة المدى',
    clientId: 'c1',
    clientName: 'مجموعة المدى للمقاولات والتطوير',
    employeeId: 'emp-4',
    employeeName: 'ريان فهد العتيبي',
    priority: 'high',
    status: 'completed',
    startDate: '2026-02-10',
    dueDate: '2026-02-12',
    completedDate: '2026-02-12',
    notes: 'تم تسليم 45 صورة عالية الدقة ومقطعي فيديو',
    createdAt: '2026-02-09T09:00:00Z'
  },
  {
    id: 'ptask-2',
    companyId: 'comp-1',
    taskNumber: 'TSK-2026-002',
    title: 'تسليم أصل العقد والفواتير المعتمدة لمجمع واحة النخيل',
    description: 'توصيل المستندات الأصلية المختومة واستلام سند الاستلام من الإدارة المالية للعميل',
    taskType: 'tt-field_errand',
    taskTypeId: 'tt-field_errand',
    taskTypeName: 'مأمورية خارجية',
    location: 'الرياض - طريق العروبة - مجمع واحة النخيل الطبي',
    projectId: undefined,
    projectName: undefined,
    clientId: 'c3',
    clientName: 'مجمع واحة النخيل الطبي',
    employeeId: 'emp-2',
    employeeName: 'سارة التميمي',
    priority: 'high',
    status: 'completed',
    startDate: '2026-02-14',
    dueDate: '2026-02-15',
    completedDate: '2026-02-15',
    notes: 'مهمة مستقلة بدون مشروع - تم التوقيع والاستلام',
    createdAt: '2026-02-14T08:30:00Z'
  },
  {
    id: 'ptask-3',
    companyId: 'comp-1',
    taskNumber: 'TSK-2026-003',
    title: 'تصوير تجهيزات الاستقبال وغرف الأشعة لتحديث موقع العميل',
    description: 'تصوير ميداني لأقسام العيادات والأجهزة الطبية الحديثة',
    taskType: 'tt-photography',
    taskTypeId: 'tt-photography',
    taskTypeName: 'تصوير ميداني',
    location: 'الرياض - فرع النخيل الثاني',
    projectId: 'proj-2',
    projectName: 'نظام إدارة المواعيد وملفات المرضى - مجمع واحة النخيل',
    clientId: 'c3',
    clientName: 'مجمع واحة النخيل الطبي',
    employeeId: 'emp-4',
    employeeName: 'ريان فهد العتيبي',
    priority: 'medium',
    status: 'in_progress',
    startDate: '2026-02-18',
    dueDate: '2026-03-05',
    notes: 'جارٍ معالجة الصور وإعداد الألبوم النهائي',
    createdAt: '2026-02-18T10:00:00Z'
  },
  {
    id: 'ptask-4',
    companyId: 'comp-1',
    taskNumber: 'TSK-2026-004',
    title: 'فحص ومعاينة سيرفرات الشبكة بالموقع',
    description: 'زيارة موقعية لربط بوابات الدفع واختبار الشبكة الداخلية',
    taskType: 'tt-site_visit',
    taskTypeId: 'tt-site_visit',
    taskTypeName: 'زيارة موقع',
    location: 'الرياض - مركز الأعمال التجاري',
    projectId: 'proj-1',
    projectName: 'تطوير البوابة الذكية لمجموعة المدى',
    clientId: 'c1',
    clientName: 'مجموعة المدى للمقاولات والتطوير',
    employeeId: 'emp-3',
    employeeName: 'م. حسام السيد',
    priority: 'high',
    status: 'completed',
    startDate: '2026-02-20',
    dueDate: '2026-02-21',
    completedDate: '2026-02-21',
    createdAt: '2026-02-20T09:15:00Z'
  },
  {
    id: 'ptask-5',
    companyId: 'comp-1',
    taskNumber: 'TSK-2026-005',
    title: 'مراجعة التصاريح والغرفة التجارية',
    description: 'تجديد السجل والتصديق الإلكتروني للمستندات الإدارية',
    taskType: 'tt-field_errand',
    taskTypeId: 'tt-field_errand',
    taskTypeName: 'مأمورية خارجية',
    location: 'الرياض - الغرفة التجارية الصناعية',
    projectId: undefined,
    projectName: undefined,
    employeeId: 'emp-2',
    employeeName: 'سارة التميمي',
    priority: 'medium',
    status: 'pending',
    startDate: '2026-02-25',
    dueDate: '2026-03-10',
    notes: 'مهمة إدارية عامة بدون مشروع',
    createdAt: '2026-02-24T11:00:00Z'
  },
  {
    id: 'ptask-6',
    companyId: 'comp-1',
    taskNumber: 'TSK-2026-006',
    title: 'اختبار جودة نماذج الطباعة والتقارير المالية قبل الإطلاق',
    description: 'مراجعة نهائية لجميع شاشات النظام والتقارير المطبوعة',
    taskType: 'tt-technical',
    taskTypeId: 'tt-technical',
    taskTypeName: 'مهمة فنية / برمجية',
    location: 'المقر الرئيسي - قسم الجودة',
    projectId: 'proj-3',
    projectName: 'إطلاق وتخصيص نظام ERP Click الداخلي',
    employeeId: 'emp-5',
    employeeName: 'هند الجوهري',
    priority: 'high',
    status: 'completed',
    startDate: '2026-02-22',
    dueDate: '2026-02-26',
    completedDate: '2026-02-25',
    createdAt: '2026-02-22T08:00:00Z'
  },
  {
    id: 'ptask-7',
    companyId: 'comp-1',
    taskNumber: 'TSK-2026-007',
    title: 'تصوير جلسة تعريفية بفريق العمل لملف الشركة',
    description: 'تصوير بورتريهات رسمية ولقطات بيئة العمل في الاستوديو والمكتب',
    taskType: 'tt-photography',
    taskTypeId: 'tt-photography',
    taskTypeName: 'تصوير ميداني',
    location: 'المقر الرئيسي - الدور الثالث',
    projectId: undefined,
    projectName: undefined,
    employeeId: 'emp-4',
    employeeName: 'ريان فهد العتيبي',
    priority: 'low',
    status: 'pending',
    startDate: '2026-03-01',
    dueDate: '2026-03-18',
    createdAt: '2026-02-26T12:00:00Z'
  },
  {
    id: 'c2-ptask-1',
    companyId: 'comp-2',
    taskNumber: 'TSK-2026-001',
    title: 'توصيل وتركيب أجهزة نقاط البيع لفرع الشمال',
    description: 'مهمة ميدانية لتركيب وتجربة 4 نقاط بيع مع الطابعات الحرارية',
    taskType: 'comp-2-tt-delivery',
    taskTypeId: 'comp-2-tt-delivery',
    taskTypeName: 'تسليم / تحصيل',
    location: 'الرياض - فرع أسواق النخبة الشمالي',
    projectId: 'c2-proj-1',
    projectName: 'تجهيز شبكة نقاط البيع لفروع أسواق النخبة',
    clientId: 'c2-cli-1',
    clientName: 'أسواق النخبة المركزية',
    employeeId: 'c2-emp-2',
    employeeName: 'طارق الدوسري',
    priority: 'high',
    status: 'completed',
    startDate: '2026-02-12',
    dueDate: '2026-02-14',
    completedDate: '2026-02-14',
    createdAt: '2026-02-11T09:00:00Z'
  },
  {
    id: 'c2-ptask-2',
    companyId: 'comp-2',
    taskNumber: 'TSK-2026-002',
    title: 'زيارة عملاء جدد وتصوير عرض المنتجات بالمعرض',
    description: 'مهمة ميدانية تسويقية وتصوير المعروضات الجديدة',
    taskType: 'comp-2-tt-photography',
    taskTypeId: 'comp-2-tt-photography',
    taskTypeName: 'تصوير ميداني',
    location: 'معرض كليك التجاري - المنطقة الصناعية',
    projectId: undefined,
    projectName: undefined,
    employeeId: 'c2-emp-1',
    employeeName: 'ماجد فهد العتيبي',
    priority: 'medium',
    status: 'in_progress',
    startDate: '2026-02-24',
    dueDate: '2026-03-12',
    createdAt: '2026-02-24T10:30:00Z'
  }
];

// ----------------------------------------------------
// MANUFACTURING SAMPLE DATA (بيانات التصنيع)
// ----------------------------------------------------
export const sampleWorkstations: Workstation[] = [
  {
    id: 'ws-1',
    companyId: 'comp-1',
    code: 'WS-01',
    nameAr: 'محطة تجميع وإعداد الخوادم',
    nameEn: 'Server Rack Assembly Bay',
    workstationType: 'Assembly',
    hourRateElectricity: 25,
    hourRateLabor: 120,
    hourRateRent: 45,
    totalHourRate: 190,
    workingHoursPerDay: 8,
    productionCapacity: 4,
    status: 'active',
    description: 'محطة متخصصة لتجميع وتهيئة وحدات الخوادم والشبكات',
    createdAt: '2026-01-10T08:00:00Z'
  },
  {
    id: 'ws-2',
    companyId: 'comp-1',
    code: 'WS-02',
    nameAr: 'محطة الفحص والاختبار التقني',
    nameEn: 'QA & Burn-in Testing Station',
    workstationType: 'Quality Testing',
    hourRateElectricity: 18,
    hourRateLabor: 95,
    hourRateRent: 30,
    totalHourRate: 143,
    workingHoursPerDay: 8,
    productionCapacity: 6,
    status: 'active',
    description: 'اختبارات الإجهاد وتوافق الأنظمة قبل التسليم',
    createdAt: '2026-01-12T09:00:00Z'
  },
  {
    id: 'c2-ws-1',
    companyId: 'comp-2',
    code: 'WS-101',
    nameAr: 'خط تجهيز وتغليف أنظمة نقاط البيع',
    nameEn: 'POS Packaging & Firmware Line',
    workstationType: 'Assembly & Packing',
    hourRateElectricity: 20,
    hourRateLabor: 85,
    hourRateRent: 35,
    totalHourRate: 140,
    workingHoursPerDay: 8,
    productionCapacity: 10,
    status: 'active',
    createdAt: '2026-01-15T08:00:00Z'
  }
];

export const sampleBoms: BillOfMaterials[] = [
  {
    id: 'bom-1',
    companyId: 'comp-1',
    bomNo: 'BOM-SRV-001',
    itemId: 'inv-1',
    itemName: 'باقة تجهيز وحدة خادم متكاملة',
    quantity: 1,
    uom: 'وحدة',
    warehouseId: 'wh-1',
    warehouseName: 'المستودع الرئيسي',
    items: [
      {
        id: 'bomi-1',
        itemName: 'وحدة معالجة ومعالج مركزي',
        qty: 1,
        uom: 'قطعة',
        rate: 4200,
        amount: 4200
      },
      {
        id: 'bomi-2',
        itemName: 'ذاكرة تشغيل 64GB ECC',
        qty: 2,
        uom: 'قطعة',
        rate: 850,
        amount: 1700
      },
      {
        id: 'bomi-3',
        itemName: 'أقراص تخزين NVMe 2TB',
        qty: 2,
        uom: 'قطعة',
        rate: 900,
        amount: 1800
      }
    ],
    rawMaterialCost: 7700,
    operatingCost: 570,
    totalCost: 8270,
    unitCost: 8270,
    isActive: true,
    isDefault: true,
    description: 'قائمة المواد القياسية لتجميع وحدة خادم عالية الاعتمادية',
    createdAt: '2026-01-20T10:00:00Z'
  },
  {
    id: 'c2-bom-1',
    companyId: 'comp-2',
    bomNo: 'BOM-POS-001',
    itemId: 'c2-inv-1',
    itemName: 'طقم نقطة بيع ذكية متكامل',
    quantity: 1,
    uom: 'طقم',
    warehouseId: 'c2-wh-1',
    warehouseName: 'مستودع الرياض المركزي',
    items: [
      {
        id: 'c2-bomi-1',
        itemName: 'شاشة لمس 15 بوصة',
        qty: 1,
        uom: 'قطعة',
        rate: 1100,
        amount: 1100
      },
      {
        id: 'c2-bomi-2',
        itemName: 'طابعة فواتير حرارية 80mm',
        qty: 1,
        uom: 'قطعة',
        rate: 380,
        amount: 380
      },
      {
        id: 'c2-bomi-3',
        itemName: 'قارئ باركود لاسلكي',
        qty: 1,
        uom: 'قطعة',
        rate: 220,
        amount: 220
      }
    ],
    rawMaterialCost: 1700,
    operatingCost: 140,
    totalCost: 1840,
    unitCost: 1840,
    isActive: true,
    isDefault: true,
    createdAt: '2026-01-22T10:00:00Z'
  }
];

export const sampleWorkOrders: WorkOrder[] = [
  {
    id: 'wo-1',
    companyId: 'comp-1',
    workOrderNo: 'MFG-WO-2026-001',
    productionItemId: 'inv-1',
    productionItemName: 'باقة تجهيز وحدة خادم متكاملة',
    bomId: 'bom-1',
    bomNo: 'BOM-SRV-001',
    qtyToManufacture: 5,
    producedQty: 5,
    materialTransferredQty: 5,
    sourceWarehouseId: 'wh-1',
    sourceWarehouseName: 'المستودع الرئيسي',
    targetWarehouseId: 'wh-1',
    targetWarehouseName: 'المستودع الرئيسي',
    plannedStartDate: '2026-02-05',
    expectedDeliveryDate: '2026-02-12',
    actualEndDate: '2026-02-11',
    estimatedCost: 41350,
    actualCost: 41100,
    status: 'completed',
    notes: 'تم التصنيع والاختبار بالكامل وفق المواصفات',
    createdAt: '2026-02-04T09:00:00Z'
  },
  {
    id: 'wo-2',
    companyId: 'comp-1',
    workOrderNo: 'MFG-WO-2026-002',
    productionItemId: 'inv-1',
    productionItemName: 'باقة تجهيز وحدة خادم متكاملة',
    bomId: 'bom-1',
    bomNo: 'BOM-SRV-001',
    qtyToManufacture: 4,
    producedQty: 2,
    materialTransferredQty: 4,
    sourceWarehouseId: 'wh-1',
    sourceWarehouseName: 'المستودع الرئيسي',
    targetWarehouseId: 'wh-1',
    targetWarehouseName: 'المستودع الرئيسي',
    plannedStartDate: '2026-03-01',
    expectedDeliveryDate: '2026-03-14',
    estimatedCost: 33080,
    actualCost: 16540,
    status: 'in_progress',
    notes: 'وحدتان قيد الاختبار النهائي في محطة الفحص',
    createdAt: '2026-03-01T08:30:00Z'
  },
  {
    id: 'c2-wo-1',
    companyId: 'comp-2',
    workOrderNo: 'MFG-WO-2026-001',
    productionItemId: 'c2-inv-1',
    productionItemName: 'طقم نقطة بيع ذكية متكامل',
    bomId: 'c2-bom-1',
    bomNo: 'BOM-POS-001',
    qtyToManufacture: 15,
    producedQty: 10,
    materialTransferredQty: 15,
    sourceWarehouseId: 'c2-wh-1',
    sourceWarehouseName: 'مستودع الرياض المركزي',
    targetWarehouseId: 'c2-wh-1',
    targetWarehouseName: 'مستودع الرياض المركزي',
    plannedStartDate: '2026-02-20',
    expectedDeliveryDate: '2026-03-10',
    estimatedCost: 27600,
    actualCost: 18400,
    status: 'in_progress',
    createdAt: '2026-02-20T09:00:00Z'
  }
];

export const sampleJobCards: JobCard[] = [
  {
    id: 'jc-1',
    companyId: 'comp-1',
    jobCardNo: 'JC-2026-001',
    workOrderId: 'wo-2',
    workOrderNo: 'MFG-WO-2026-002',
    operationName: 'تجميع المكونات والأسلاك الداخلية',
    workstationId: 'ws-1',
    workstationName: 'محطة تجميع وإعداد الخوادم',
    employeeId: 'emp-2',
    employeeName: 'سارة محمد السالم',
    forQuantity: 4,
    completedQuantity: 4,
    timeSpentMinutes: 360,
    postingDate: '2026-03-02',
    status: 'completed',
    notes: 'تم إنهاء التجميع للدفعة كاملة',
    createdAt: '2026-03-02T10:00:00Z'
  },
  {
    id: 'jc-2',
    companyId: 'comp-1',
    jobCardNo: 'JC-2026-002',
    workOrderId: 'wo-2',
    workOrderNo: 'MFG-WO-2026-002',
    operationName: 'فحص الأداء واختبار الإجهاد الحراري',
    workstationId: 'ws-2',
    workstationName: 'محطة الفحص والاختبار التقني',
    employeeId: 'emp-3',
    employeeName: 'أحمد خالد الدوسري',
    forQuantity: 4,
    completedQuantity: 2,
    timeSpentMinutes: 195,
    postingDate: '2026-03-04',
    status: 'in_progress',
    notes: 'متبقي وحدتان تحت الاختبار',
    createdAt: '2026-03-04T11:00:00Z'
  }
];

// ----------------------------------------------------
// CRM SAMPLE DATA (بيانات إدارة علاقات العملاء)
// ----------------------------------------------------
export const sampleCrmCampaigns: CrmCampaign[] = [
  {
    id: 'camp-1',
    companyId: 'comp-1',
    code: 'CMP-2026-01',
    name: 'حملة التحول الرقمي للمؤسسات Q1',
    channel: 'LinkedIn & Search Ads',
    startDate: '2026-01-15',
    endDate: '2026-03-31',
    budget: 25000,
    actualCost: 14800,
    expectedRevenue: 240000,
    status: 'active',
    notes: 'استهداف شركات التوزيع والمقاولات المتوسطة',
    createdAt: '2026-01-15T08:00:00Z'
  },
  {
    id: 'c2-camp-1',
    companyId: 'comp-2',
    code: 'CMP-2026-01',
    name: 'معرض التجزئة والتجارة الحديثة',
    channel: 'معارض ومؤتمرات',
    startDate: '2026-02-01',
    endDate: '2026-02-28',
    budget: 18000,
    actualCost: 16500,
    expectedRevenue: 150000,
    status: 'completed',
    createdAt: '2026-02-01T08:00:00Z'
  }
];

export const sampleCrmLeads: CrmLead[] = [
  {
    id: 'lead-1',
    companyId: 'comp-1',
    leadNo: 'CRM-LEAD-2026-001',
    leadName: 'م. وليد الحربي',
    companyName: 'مجموعة المدار الهندسية',
    email: 'waleed@almadar-eng.sa',
    phone: '0551239876',
    source: 'campaign',
    campaignId: 'camp-1',
    campaignName: 'حملة التحول الرقمي للمؤسسات Q1',
    status: 'interested',
    industry: 'مقاولات وهندسة',
    territory: 'الرياض',
    estimatedValue: 95000,
    assignedToId: 'emp-1',
    assignedToName: 'خالد عبد الله العتيبي',
    notes: 'طلب عرضاً متكاملاً لربط 4 فروع بنظام ERP والمشاريع',
    createdAt: '2026-02-18T10:00:00Z'
  },
  {
    id: 'lead-2',
    companyId: 'comp-1',
    leadNo: 'CRM-LEAD-2026-002',
    leadName: 'أ. نورة القحطاني',
    companyName: 'مركز رعاية الشفاء التخصصي',
    email: 'noura@shifa-care.sa',
    phone: '0508877123',
    source: 'referral',
    status: 'open',
    industry: 'رعاية صحية',
    territory: 'جدة',
    estimatedValue: 64000,
    assignedToId: 'emp-4',
    assignedToName: 'ريان فهد العتيبي',
    notes: 'مهتمون بوحدة الموارد البشرية والرواتب والمحاسبة',
    createdAt: '2026-02-25T13:30:00Z'
  },
  {
    id: 'lead-3',
    companyId: 'comp-1',
    leadNo: 'CRM-LEAD-2026-003',
    leadName: 'أ. فيصل السبيعي',
    companyName: 'شركة روافد اللوجستية',
    email: 'faisal@rawafid.sa',
    phone: '0543321987',
    source: 'website',
    status: 'converted',
    industry: 'نقل ولوجستيات',
    territory: 'الدمام',
    estimatedValue: 120000,
    assignedToId: 'emp-1',
    assignedToName: 'خالد عبد الله العتيبي',
    convertedClientId: 'cli-1',
    createdAt: '2026-01-28T09:15:00Z'
  },
  {
    id: 'c2-lead-1',
    companyId: 'comp-2',
    leadNo: 'CRM-LEAD-2026-001',
    leadName: 'سلطان الشهري',
    companyName: 'سلسلة متاجر الواحة',
    phone: '0567711223',
    source: 'exhibition',
    status: 'interested',
    territory: 'الرياض',
    estimatedValue: 52000,
    assignedToId: 'c2-emp-1',
    assignedToName: 'ماجد فهد العتيبي',
    createdAt: '2026-02-14T11:00:00Z'
  }
];

export const sampleCrmOpportunities: CrmOpportunity[] = [
  {
    id: 'opp-1',
    companyId: 'comp-1',
    opportunityNo: 'CRM-OPP-2026-001',
    title: 'توريد وتطبيق نظام ERP والمستودعات لـ مجموعة المدار الهندسية',
    opportunityFrom: 'lead',
    partyId: 'lead-1',
    partyName: 'مجموعة المدار الهندسية',
    stage: 'proposal',
    probability: 65,
    opportunityAmount: 95000,
    expectedClosingDate: '2026-03-25',
    ownerId: 'emp-1',
    ownerName: 'خالد عبد الله العتيبي',
    source: 'campaign',
    nextStep: 'إرسال العرض المالي والفني المحدث قبل الخميس',
    createdAt: '2026-02-20T12:00:00Z'
  },
  {
    id: 'opp-2',
    companyId: 'comp-1',
    opportunityNo: 'CRM-OPP-2026-002',
    title: 'توسعة رخص الفروع الإضافية - النخبة للتقنية',
    opportunityFrom: 'client',
    partyId: 'cli-1',
    partyName: 'شركة النخبة للتقنية',
    stage: 'negotiation',
    probability: 85,
    opportunityAmount: 48000,
    expectedClosingDate: '2026-03-18',
    ownerId: 'emp-1',
    ownerName: 'خالد عبد الله العتيبي',
    source: 'referral',
    nextStep: 'مراجعة بنود اتفاقية الدعم السنوي',
    createdAt: '2026-02-23T09:40:00Z'
  },
  {
    id: 'opp-3',
    companyId: 'comp-1',
    opportunityNo: 'CRM-OPP-2026-003',
    title: 'عقد تجهيز البنية التحتية والخوادم',
    opportunityFrom: 'client',
    partyId: 'cli-2',
    partyName: 'مجموعة الرواد التجارية',
    stage: 'closed_won',
    probability: 100,
    opportunityAmount: 135000,
    expectedClosingDate: '2026-02-28',
    ownerId: 'emp-4',
    ownerName: 'ريان فهد العتيبي',
    source: 'website',
    nextStep: 'تم التوقيع والتسليم لفريق التنفيذ',
    createdAt: '2026-02-02T10:00:00Z'
  },
  {
    id: 'c2-opp-1',
    companyId: 'comp-2',
    opportunityNo: 'CRM-OPP-2026-001',
    title: 'توريد 12 جهاز نقاط بيع لمتاجر الواحة',
    opportunityFrom: 'lead',
    partyId: 'c2-lead-1',
    partyName: 'سلسلة متاجر الواحة',
    stage: 'qualification',
    probability: 50,
    opportunityAmount: 52000,
    expectedClosingDate: '2026-03-28',
    ownerId: 'c2-emp-1',
    ownerName: 'ماجد فهد العتيبي',
    createdAt: '2026-02-19T10:00:00Z'
  }
];

export const sampleCrmActivities: CrmActivity[] = [
  {
    id: 'act-1',
    companyId: 'comp-1',
    subject: 'اجتماع عرض توضيحي (Demo) لمديري المشاريع في المدار الهندسية',
    activityType: 'demo',
    referenceType: 'opportunity',
    referenceId: 'opp-1',
    referenceName: 'توريد وتطبيق نظام ERP والمستودعات لـ مجموعة المدار الهندسية',
    scheduledDate: '2026-03-08',
    assignedToId: 'emp-1',
    assignedToName: 'خالد عبد الله العتيبي',
    status: 'scheduled',
    summary: 'عرض مسار المستخلصات والعقود ومراكز التكلفة',
    createdAt: '2026-03-01T10:00:00Z'
  },
  {
    id: 'act-2',
    companyId: 'comp-1',
    subject: 'مكالمة متابعة العرض الأولي مع مركز رعاية الشفاء',
    activityType: 'call',
    referenceType: 'lead',
    referenceId: 'lead-2',
    referenceName: 'أ. نورة القحطاني - مركز رعاية الشفاء التخصصي',
    scheduledDate: '2026-03-02',
    assignedToId: 'emp-4',
    assignedToName: 'ريان فهد العتيبي',
    status: 'completed',
    summary: 'تم تحديد المتطلبات وإرسال جدول الحضور والانصراف النموذجي',
    createdAt: '2026-02-26T14:00:00Z'
  }
];

// ----------------------------------------------------
// MAINTENANCE SAMPLE DATA (بيانات الصيانة)
// ----------------------------------------------------
export const sampleMaintenanceSchedules: MaintenanceSchedule[] = [
  {
    id: 'msch-1',
    companyId: 'comp-1',
    scheduleNo: 'MNT-SCH-2026-001',
    title: 'صيانة دورية وتنظيف خوادم مركز البيانات الرئيسي',
    assetId: 'asset-1',
    assetName: 'خادم Dell PowerEdge R750 الرئيسي',
    maintenanceType: 'preventive',
    periodicity: 'quarterly',
    startDate: '2026-01-15',
    nextDueDate: '2026-04-15',
    lastCompletedDate: '2026-01-15',
    assignedToId: 'emp-3',
    assignedToName: 'أحمد خالد الدوسري',
    status: 'active',
    checklist: 'فحص مراوح التبريد · تحديث Firmware · اختبار وحدات UPS · فحص النسخ الاحتياطي',
    createdAt: '2026-01-10T09:00:00Z'
  },
  {
    id: 'msch-2',
    companyId: 'comp-1',
    scheduleNo: 'MNT-SCH-2026-002',
    title: 'فحص ومعايرة أجهزة التكييف والمركبات',
    assetId: 'asset-2',
    assetName: 'سيارة النقل المبردة - تويوتا هايس',
    maintenanceType: 'inspection',
    periodicity: 'monthly',
    startDate: '2026-02-01',
    nextDueDate: '2026-03-15',
    lastCompletedDate: '2026-02-15',
    assignedToId: 'emp-2',
    assignedToName: 'سارة محمد السالم',
    status: 'active',
    checklist: 'فحص ضغط الإطارات · تغيير زيت المحرك · فحص وحدة التبريد',
    createdAt: '2026-02-01T08:00:00Z'
  },
  {
    id: 'c2-msch-1',
    companyId: 'comp-2',
    scheduleNo: 'MNT-SCH-2026-001',
    title: 'صيانة وقائية لطابعات وأجهزة نقاط البيع',
    assetName: 'شبكة نقاط البيع - أسواق النخبة',
    customerId: 'c2-cli-1',
    customerName: 'أسواق النخبة المركزية',
    maintenanceType: 'preventive',
    periodicity: 'quarterly',
    startDate: '2026-02-01',
    nextDueDate: '2026-05-01',
    assignedToId: 'c2-emp-2',
    assignedToName: 'طارق الدوسري',
    status: 'active',
    createdAt: '2026-02-01T08:00:00Z'
  }
];

export const sampleMaintenanceVisits: MaintenanceVisit[] = [
  {
    id: 'mvst-1',
    companyId: 'comp-1',
    visitNo: 'MNT-VST-2026-001',
    scheduleId: 'msch-1',
    scheduleNo: 'MNT-SCH-2026-001',
    assetId: 'asset-1',
    assetName: 'خادم Dell PowerEdge R750 الرئيسي',
    visitDate: '2026-02-15',
    completionDate: '2026-02-15',
    technicianId: 'emp-3',
    technicianName: 'أحمد خالد الدوسري',
    maintenanceType: 'preventive',
    priority: 'medium',
    workPerformed: 'تم تنظيف فلاتر الهواء وتحديث وحدات التحكم واختبار استقرار RAID بنجاح.',
    sparePartsCost: 350,
    laborCost: 600,
    totalCost: 950,
    status: 'completed',
    createdAt: '2026-02-15T11:00:00Z'
  },
  {
    id: 'mvst-2',
    companyId: 'comp-1',
    visitNo: 'MNT-VST-2026-002',
    assetId: 'asset-2',
    assetName: 'سيارة النقل المبردة - تويوتا هايس',
    visitDate: '2026-03-07',
    technicianId: 'emp-3',
    technicianName: 'أحمد خالد الدوسري',
    maintenanceType: 'corrective',
    priority: 'high',
    workPerformed: 'فحص واستبدال حساس حرارة وحدة التبريد الخلفية',
    sparePartsCost: 820,
    laborCost: 450,
    totalCost: 1270,
    status: 'in_progress',
    createdAt: '2026-03-06T09:00:00Z'
  }
];

export const sampleMaintenanceIssues: MaintenanceIssue[] = [
  {
    id: 'miss-1',
    companyId: 'comp-1',
    issueNo: 'MNT-ISS-2026-001',
    subject: 'انخفاض كفاءة التبريد في السيارة رقم 2 أثناء النقل النهاري',
    assetId: 'asset-2',
    assetName: 'سيارة النقل المبردة - تويوتا هايس',
    serialNumber: 'VH-2025-8841',
    reportedBy: 'طارق السائق',
    reportedDate: '2026-03-05',
    priority: 'high',
    warrantyStatus: 'under_warranty',
    assignedToId: 'emp-3',
    assignedToName: 'أحمد خالد الدوسري',
    status: 'in_progress',
    notes: 'تم فتح زيارة صيانة رقم MNT-VST-2026-002 للمتابعة',
    createdAt: '2026-03-05T14:20:00Z'
  },
  {
    id: 'miss-2',
    companyId: 'comp-1',
    issueNo: 'MNT-ISS-2026-002',
    subject: 'تنبيه صوتي متكرر في وحدة الطاقة الاحتياطية UPS بالفرع',
    assetName: 'وحدة UPS APC 10kVA',
    serialNumber: 'APC-99201-SA',
    customerId: 'cli-1',
    customerName: 'شركة النخبة للتقنية',
    reportedBy: 'فريق الدعم الفني للعميل',
    reportedDate: '2026-03-06',
    priority: 'critical',
    warrantyStatus: 'out_of_warranty',
    assignedToId: 'emp-3',
    assignedToName: 'أحمد خالد الدوسري',
    status: 'open',
    notes: 'يتطلب فحص بطاريات الـ UPS واستبدال التالف منها',
    createdAt: '2026-03-06T16:10:00Z'
  }
];

// ----------------------------------------------------
// POINT OF SALE SAMPLE DATA (بيانات نقاط البيع POS)
// ----------------------------------------------------
export const samplePosProfiles: PosProfile[] = [
  {
    id: 'pos-prof-1',
    companyId: 'comp-1',
    code: 'POS-MAIN-01',
    nameAr: 'نقطة بيع المعرض الرئيسي - القاهرة',
    nameEn: 'Main Showroom POS - Cairo',
    branchId: 'br-cairo',
    branchName: 'فرع القاهرة',
    warehouseId: 'wh-main',
    warehouseName: 'المستودع المركزي الرئيسي - القاهرة',
    costCenterId: 'cc-200',
    costCenterName: 'قطاع المبيعات والتسويق',
    defaultClientName: 'عميل نقدي مباشر',
    allowedPaymentMethodIds: ['pm-cash', 'pm-card', 'pm-instapay', 'pm-bank'],
    applyTax: false,
    allowDiscount: true,
    maxDiscountPercent: 25,
    allowNegativeStock: false,
    autoPrintReceipt: true,
    isActive: true,
    notes: 'نقطة البيع الرئيسية لبيع الأجهزة والاشتراكات الفورية',
    createdAt: '2026-01-05T08:00:00Z'
  },
  {
    id: 'pos-prof-2',
    companyId: 'comp-1',
    code: 'POS-SHOW-02',
    nameAr: 'نقطة بيع فرع التجمع الخامس',
    nameEn: 'Fifth Settlement Branch POS',
    branchId: 'br-giza',
    branchName: 'فرع الجيزة',
    warehouseId: 'wh-show',
    warehouseName: 'مستودع التجمع ونقطة التوزيع',
    costCenterId: 'cc-200',
    costCenterName: 'قطاع المبيعات والتسويق',
    defaultClientName: 'عميل نقدي مباشر',
    allowedPaymentMethodIds: ['pm-cash', 'pm-card', 'pm-instapay'],
    applyTax: false,
    allowDiscount: true,
    maxDiscountPercent: 15,
    allowNegativeStock: false,
    autoPrintReceipt: false,
    isActive: true,
    createdAt: '2026-01-12T08:00:00Z'
  },
  {
    id: 'c2-pos-prof-1',
    companyId: 'comp-2',
    code: 'POS-RYD-01',
    nameAr: 'كاشير معرض الرياض التجاري',
    nameEn: 'Riyadh Retail POS Counter 1',
    branchId: 'br-riyadh',
    branchName: 'فرع الرياض الرئيسي',
    warehouseId: 'wh-c2-main',
    warehouseName: 'المستودع التجاري المركزي - الرياض',
    defaultClientName: 'عميل نقدي مباشر',
    allowedPaymentMethodIds: ['c2-pm-cash', 'c2-pm-card', 'c2-pm-bank'],
    applyTax: false,
    allowDiscount: true,
    maxDiscountPercent: 20,
    allowNegativeStock: false,
    autoPrintReceipt: true,
    isActive: true,
    createdAt: '2026-01-10T08:00:00Z'
  }
];

export const samplePosSessions: PosSession[] = [
  {
    id: 'pos-ses-1',
    companyId: 'comp-1',
    sessionNo: 'POS-SHF-2026-001',
    posProfileId: 'pos-prof-1',
    posProfileName: 'نقطة بيع المعرض الرئيسي - القاهرة',
    warehouseId: 'wh-main',
    warehouseName: 'المستودع المركزي الرئيسي - القاهرة',
    cashierId: 'user-1',
    cashierName: 'Administrator',
    openingDate: '2026-03-05',
    openingTime: '09:00',
    closingDate: '2026-03-05',
    closingTime: '22:00',
    status: 'closed',
    openingCash: 2000,
    totalSales: 16416,
    totalReturns: 0,
    netSales: 16416,
    invoicesCount: 1,
    expectedCash: 7000,
    countedCash: 7000,
    cashDifference: 0,
    paymentBalances: [
      { paymentMethodId: 'pm-cash', paymentMethodName: 'نقداً (خزينة الكاش)', modeCode: 'cash', amount: 5000 },
      { paymentMethodId: 'pm-card', paymentMethodName: 'بطاقة بنكية / فيزا', modeCode: 'credit_card', amount: 11416 }
    ],
    notes: 'تم جرد الخزينة وإغلاق الوردية بدون فروقات',
    createdAt: '2026-03-05T09:00:00Z'
  },
  {
    id: 'pos-ses-2',
    companyId: 'comp-1',
    sessionNo: 'POS-SHF-2026-002',
    posProfileId: 'pos-prof-1',
    posProfileName: 'نقطة بيع المعرض الرئيسي - القاهرة',
    warehouseId: 'wh-main',
    warehouseName: 'المستودع المركزي الرئيسي - القاهرة',
    cashierId: 'user-1',
    cashierName: 'Administrator',
    openingDate: '2026-03-06',
    openingTime: '09:15',
    status: 'open',
    openingCash: 2500,
    totalSales: 8892,
    totalReturns: 0,
    netSales: 8892,
    invoicesCount: 1,
    expectedCash: 11392,
    paymentBalances: [
      { paymentMethodId: 'pm-cash', paymentMethodName: 'نقداً (خزينة الكاش)', modeCode: 'cash', amount: 8892 }
    ],
    notes: 'الوردية النشطة الحالية',
    createdAt: '2026-03-06T09:15:00Z'
  },
  {
    id: 'c2-pos-ses-1',
    companyId: 'comp-2',
    sessionNo: 'POS-SHF-2026-001',
    posProfileId: 'c2-pos-prof-1',
    posProfileName: 'كاشير معرض الرياض التجاري',
    warehouseId: 'wh-c2-main',
    warehouseName: 'المستودع التجاري المركزي - الرياض',
    cashierId: 'user-1',
    cashierName: 'Administrator',
    openingDate: '2026-03-06',
    openingTime: '09:30',
    status: 'open',
    openingCash: 1500,
    totalSales: 0,
    totalReturns: 0,
    netSales: 0,
    invoicesCount: 0,
    expectedCash: 1500,
    paymentBalances: [],
    createdAt: '2026-03-06T09:30:00Z'
  }
];

export const samplePosInvoices: PosInvoice[] = [
  {
    id: 'pos-inv-1',
    companyId: 'comp-1',
    posInvoiceNo: 'POS-2026-0001',
    posProfileId: 'pos-prof-1',
    posProfileName: 'نقطة بيع المعرض الرئيسي - القاهرة',
    sessionId: 'pos-ses-1',
    sessionNo: 'POS-SHF-2026-001',
    warehouseId: 'wh-main',
    warehouseName: 'المستودع المركزي الرئيسي - القاهرة',
    cashierId: 'user-1',
    cashierName: 'Administrator',
    clientId: 'c2',
    clientName: 'شركة فكرة للتسويق الرقمي',
    clientPhone: '+966 55 987 6543',
    postingDate: '2026-03-05',
    postingTime: '14:25',
    items: [
      {
        id: 'pos-li-1',
        productId: 'p2',
        sku: 'SRV-ERP-02',
        barcode: '6281001002',
        name: 'اشتراك سنوي في نظام إدارة الأعمال السحابي (5 مستخدمين)',
        unit: 'سنة',
        quantity: 1,
        unitPrice: 14400,
        discountPercent: 0,
        discountAmount: 0,
        taxPercent: 14,
        taxAmount: 2016,
        lineTotal: 16416
      }
    ],
    subtotal: 14400,
    discountType: 'percent',
    discountValue: 0,
    totalDiscount: 0,
    taxPercent: 14,
    totalTax: 2016,
    grandTotal: 16416,
    payments: [
      { paymentMethodId: 'pm-cash', paymentMethodName: 'نقداً (خزينة الكاش)', modeCode: 'cash', amount: 5000 },
      { paymentMethodId: 'pm-card', paymentMethodName: 'بطاقة بنكية / فيزا', modeCode: 'credit_card', amount: 11416, reference: 'AUTH-44912' }
    ],
    paidAmount: 16416,
    changeDue: 0,
    status: 'paid',
    notes: 'دفع مقسم (نقدي + بطاقة فيزا)',
    createdAt: '2026-03-05T14:25:00Z'
  },
  {
    id: 'pos-inv-2',
    companyId: 'comp-1',
    posInvoiceNo: 'POS-2026-0002',
    posProfileId: 'pos-prof-1',
    posProfileName: 'نقطة بيع المعرض الرئيسي - القاهرة',
    sessionId: 'pos-ses-2',
    sessionNo: 'POS-SHF-2026-002',
    warehouseId: 'wh-main',
    warehouseName: 'المستودع المركزي الرئيسي - القاهرة',
    cashierId: 'user-1',
    cashierName: 'Administrator',
    clientName: 'عميل نقدي مباشر',
    postingDate: '2026-03-06',
    postingTime: '11:40',
    items: [
      {
        id: 'pos-li-2',
        productId: 'p4',
        sku: 'HW-SRV-200',
        barcode: '6281002001',
        name: 'جهاز خادم محلي مصغر (Mini Rack Server Quad-Core)',
        unit: 'جهاز',
        quantity: 1,
        unitPrice: 7800,
        discountPercent: 0,
        discountAmount: 0,
        taxPercent: 14,
        taxAmount: 1092,
        lineTotal: 8892
      }
    ],
    subtotal: 7800,
    discountType: 'percent',
    discountValue: 0,
    totalDiscount: 0,
    taxPercent: 14,
    totalTax: 1092,
    grandTotal: 8892,
    payments: [
      { paymentMethodId: 'pm-cash', paymentMethodName: 'نقداً (خزينة الكاش)', modeCode: 'cash', amount: 9000 }
    ],
    paidAmount: 9000,
    changeDue: 108,
    status: 'paid',
    createdAt: '2026-03-06T11:40:00Z'
  }
];

export const createStarterItemGroups = (companyId: string): ItemGroup[] => {
  const nowIso = new Date().toISOString();
  const prefixId = (slug: string) => (companyId === 'comp-1' ? `ig-${slug}` : `ig-${companyId}-${slug}`);
  return [
    {
      id: prefixId('goods'),
      companyId,
      code: 'GRP-01',
      nameAr: 'منتجات وبضائع',
      nameEn: 'Products & Goods',
      description: 'الأصناف والمنتجات المخزنية الجاهزة للبيع',
      isActive: true,
      createdAt: nowIso
    },
    {
      id: prefixId('electronics'),
      companyId,
      code: 'GRP-02',
      nameAr: 'أجهزة ومعدات',
      nameEn: 'Devices & Equipment',
      description: 'الأجهزة الإلكترونية والمعدات الفنية',
      isActive: true,
      createdAt: nowIso
    },
    {
      id: prefixId('consumables'),
      companyId,
      code: 'GRP-03',
      nameAr: 'مستلزمات ومواد خام',
      nameEn: 'Consumables & Raw Materials',
      description: 'مستلزمات التشغيل والمواد الأولية',
      isActive: true,
      createdAt: nowIso
    },
    {
      id: prefixId('services'),
      companyId,
      code: 'GRP-04',
      nameAr: 'خدمات واستشارات',
      nameEn: 'Services & Consulting',
      description: 'الخدمات والاستشارات غير المخزنية',
      isActive: true,
      createdAt: nowIso
    }
  ];
};

export const sampleItemGroups: ItemGroup[] = [
  ...createStarterItemGroups('comp-1'),
  ...createStarterItemGroups('comp-2')
];

export const createStarterItemUnits = (companyId: string): ItemUnit[] => {
  const nowIso = new Date().toISOString();
  const prefixId = (slug: string) => (companyId === 'comp-1' ? `uom-${slug}` : `uom-${companyId}-${slug}`);
  return [
    { id: prefixId('pcs'), companyId, code: 'UOM-01', nameAr: 'قطعة', nameEn: 'Piece', symbol: 'قطعة', isActive: true, createdAt: nowIso },
    { id: prefixId('box'), companyId, code: 'UOM-02', nameAr: 'علبة', nameEn: 'Box', symbol: 'علبة', isActive: true, createdAt: nowIso },
    { id: prefixId('carton'), companyId, code: 'UOM-03', nameAr: 'كرتونة', nameEn: 'Carton', symbol: 'كرتونة', isActive: true, createdAt: nowIso },
    { id: prefixId('kg'), companyId, code: 'UOM-04', nameAr: 'كيلو', nameEn: 'Kilogram', symbol: 'كجم', isActive: true, createdAt: nowIso },
    { id: prefixId('liter'), companyId, code: 'UOM-05', nameAr: 'لتر', nameEn: 'Liter', symbol: 'لتر', isActive: true, createdAt: nowIso },
    { id: prefixId('meter'), companyId, code: 'UOM-06', nameAr: 'متر', nameEn: 'Meter', symbol: 'م', isActive: true, createdAt: nowIso },
    { id: prefixId('hour'), companyId, code: 'UOM-07', nameAr: 'ساعة', nameEn: 'Hour', symbol: 'ساعة', isActive: true, createdAt: nowIso },
    { id: prefixId('service'), companyId, code: 'UOM-08', nameAr: 'خدمة', nameEn: 'Service', symbol: 'خدمة', isActive: true, createdAt: nowIso }
  ];
};

export const sampleItemUnits: ItemUnit[] = [
  ...createStarterItemUnits('comp-1'),
  ...createStarterItemUnits('comp-2')
];

export const createStarterClientGroups = (companyId: string): ClientGroup[] => {
  const nowIso = new Date().toISOString();
  const prefixId = (slug: string) => (companyId === 'comp-1' ? `cg-${slug}` : `cg-${companyId}-${slug}`);
  return [
    { id: prefixId('companies'), companyId, code: 'CG-01', nameAr: 'شركات ومؤسسات', nameEn: 'Commercial Companies', isActive: true, createdAt: nowIso },
    { id: prefixId('individuals'), companyId, code: 'CG-02', nameAr: 'عملاء أفراد وتجزئة', nameEn: 'Individual & Retail', isActive: true, createdAt: nowIso },
    { id: prefixId('government'), companyId, code: 'CG-03', nameAr: 'جهات حكومية وشبه حكومية', nameEn: 'Government Entities', isActive: true, createdAt: nowIso },
    { id: prefixId('vip'), companyId, code: 'CG-04', nameAr: 'كبار العملاء (VIP)', nameEn: 'Key Accounts (VIP)', isActive: true, createdAt: nowIso }
  ];
};

export const sampleClientGroups: ClientGroup[] = [
  ...createStarterClientGroups('comp-1'),
  ...createStarterClientGroups('comp-2')
];

export const createStarterSupplierGroups = (companyId: string): SupplierGroup[] => {
  const nowIso = new Date().toISOString();
  const prefixId = (slug: string) => (companyId === 'comp-1' ? `sg-${slug}` : `sg-${companyId}-${slug}`);
  return [
    { id: prefixId('hardware'), companyId, code: 'SG-01', nameAr: 'توريدات أجهزة ومعدات', nameEn: 'Hardware & Equipment', isActive: true, createdAt: nowIso },
    { id: prefixId('cloud'), companyId, code: 'SG-02', nameAr: 'خدمات سحابية واشتراكات', nameEn: 'Cloud & SaaS Services', isActive: true, createdAt: nowIso },
    { id: prefixId('supplies'), companyId, code: 'SG-03', nameAr: 'مواد ومستلزمات عامة', nameEn: 'General Supplies', isActive: true, createdAt: nowIso },
    { id: prefixId('distributors'), companyId, code: 'SG-04', nameAr: 'موزعون ومصانع محلية', nameEn: 'Local Manufacturers & Distributors', isActive: true, createdAt: nowIso }
  ];
};

export const sampleSupplierGroups: SupplierGroup[] = [
  ...createStarterSupplierGroups('comp-1'),
  ...createStarterSupplierGroups('comp-2')
];

export const createStarterPriceLists = (companyId: string, currency: CurrencyCode = 'EGP'): PriceList[] => {
  const nowIso = new Date().toISOString();
  const prefixId = (slug: string) => (companyId === 'comp-1' ? `pl-${slug}` : `pl-${companyId}-${slug}`);
  return [
    {
      id: prefixId('sell-std'),
      companyId,
      name: 'قائمة أسعار البيع القياسية',
      nameEn: 'Standard Selling Price List',
      type: 'selling',
      currency,
      isDefault: true,
      isActive: true,
      description: 'قائمة أسعار البيع الافتراضية — يُسجل فيها سعر البيع تلقائياً عند أول عملية بيع',
      createdAt: nowIso
    },
    {
      id: prefixId('buy-std'),
      companyId,
      name: 'قائمة أسعار الشراء القياسية',
      nameEn: 'Standard Buying Price List',
      type: 'buying',
      currency,
      isDefault: true,
      isActive: true,
      description: 'قائمة أسعار الشراء الافتراضية — يُسجل فيها سعر الشراء تلقائياً عند أول عملية شراء',
      createdAt: nowIso
    }
  ];
};

export const samplePriceLists: PriceList[] = [
  ...createStarterPriceLists('comp-1', 'EGP'),
  ...createStarterPriceLists('comp-2', 'SAR')
];

export const sampleItemPrices: ItemPrice[] = [];

// ----------------------------------------------------
// BUILD STUDIO STARTER DATA (استوديو البناء والتخصيص)
// ----------------------------------------------------
export const createStarterPrintFormats = (
  companyId: string,
  zatcaInstalled = DEFAULT_INSTALLED_MODULES.includes('zatca')
): PrintFormat[] => {
  const nowIso = new Date().toISOString();
  const buildId = (docType: PrintFormatDocType) => `pf-sys-${companyId}-${docType}`;

  return PRINT_DOC_CATALOG.map(entry => {
    const resolvedPreset =
      !zatcaInstalled && entry.defaultPreset === 'zatca_bilingual'
        ? 'classic'
        : entry.defaultPreset;
    const resolvedShowQr = zatcaInstalled ? entry.showQrCode : false;
    return {
    id: buildId(entry.docType),
    companyId,
    docType: entry.docType,
    nameAr: `النموذج الافتراضي للنظام - ${entry.labelAr}`,
    nameEn: `System Default - ${entry.labelEn}`,
    isSystem: true,
    isDefault: true,
    layoutPreset: resolvedPreset,
    paperSize: entry.defaultPaperSize,
    accentColor: entry.defaultAccentColor,
    fontScale: 'md',
    headerStyle: entry.defaultHeaderStyle,
    showLogo: true,
    showCompanyDetails: true,
    showVatCr: true,
    showQrCode: resolvedShowQr,
    showClientDetails: true,
    showCostCenter: true,
    showWarehouse: entry.showWarehouse,
    showPaymentMethod: entry.showPaymentMethod,
    showItemCode: false,
    showDiscountColumn: true,
    showTaxColumn: !entry.hideTaxTotals,
    showBankDetails: entry.showBankDetails,
    showNotes: true,
    showTerms: true,
    showCustomFields: true,
    showSignature: true,
    showSectionHeadings: false,
    fontFamily: 'sans',
    signatureLeftLabelAr: 'توقيع المستلم',
    signatureLeftLabelEn: 'Received By',
    signatureRightLabelAr: 'الختم والتوقيع المعتمد',
    signatureRightLabelEn: 'Authorized Signature',
    builderSections: createDefaultBuilderSections(entry.docType),
    tableColumns: entry.defaultTableColumns.map(c => ({ ...c })),
      createdAt: nowIso
    };
  });
};

export const samplePrintFormats: PrintFormat[] = [
  ...createStarterPrintFormats('comp-1'),
  ...createStarterPrintFormats('comp-2')
];

export const sampleDocTypeCustomizations: DocTypeCustomization[] = [];

export const sampleCustomReports: CustomReportDefinition[] = [
  {
    id: 'crep-sales-by-client-1',
    companyId: 'comp-1',
    nameAr: 'ملخص المبيعات والتحصيل حسب العميل',
    nameEn: 'Sales & Collection Summary by Customer',
    descriptionAr: 'تقرير مخصص يجمع إجمالي الفواتير والمسدد والمتبقي لكل عميل',
    descriptionEn: 'Custom summary grouping total sales, collected & balance per customer',
    source: 'sales_invoices',
    locations: ['selling', 'build'],
    mode: 'summary',
    groupByField: 'clientName',
    columns: [
      { key: 'clientName', labelAr: 'العميل', labelEn: 'Customer', format: 'text' },
      { key: 'grandTotal', labelAr: 'إجمالي المبيعات', labelEn: 'Total Sales', format: 'currency', isSummed: true },
      { key: 'amountPaid', labelAr: 'المسدد', labelEn: 'Collected', format: 'currency', isSummed: true },
      { key: 'balanceDue', labelAr: 'المتبقي', labelEn: 'Balance Due', format: 'currency', isSummed: true }
    ],
    statusFilter: 'all',
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'crep-stock-val-1',
    companyId: 'comp-1',
    nameAr: 'ملخص تقييم المخزون حسب التصنيف',
    nameEn: 'Inventory Valuation by Category',
    descriptionAr: 'تقرير مخصص لقيمة وكمية المخزون مجمعة حسب التصنيف',
    descriptionEn: 'Custom inventory quantity and valuation grouped by item category',
    source: 'inventory_items',
    locations: ['stock', 'build'],
    mode: 'summary',
    groupByField: 'category',
    columns: [
      { key: 'category', labelAr: 'التصنيف', labelEn: 'Category', format: 'text' },
      { key: 'stockQuantity', labelAr: 'إجمالي الكمية', labelEn: 'Total Qty', format: 'number', isSummed: true },
      { key: 'stockValue', labelAr: 'قيمة المخزون', labelEn: 'Stock Value', format: 'currency', isSummed: true }
    ],
    statusFilter: 'all',
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z'
  }
];

export const sampleBuildScripts: BuildScriptRule[] = [
  {
    id: 'bscr-sample-1',
    companyId: 'comp-1',
    nameAr: 'منع البيع بأقل من سعر التكلفة عند اعتماد الفاتورة',
    nameEn: 'Prevent Selling Below Cost on Submit',
    docType: 'sales_invoice',
    trigger: 'on_submit',
    conditionOp: 'always',
    actionType: 'block_below_cost',
    messageAr: 'لا يمكن تأكيد الفاتورة: يوجد صنف سعر بيعه أقل من التكلفة المسجلة.',
    messageEn: 'Cannot confirm invoice: an item selling price is below cost.',
    isActive: false,
    createdAt: '2026-01-01T00:00:00.000Z'
  }
];

export const createStarterAssetCategories = (companyId: string): AssetCategoryMaster[] => {
  const nowIso = new Date().toISOString();
  const idFor = (slug: string) => (companyId === 'comp-1' ? slug : `acat-${companyId}-${slug}`);
  return [
    { id: idFor('buildings'), companyId, code: 'ACAT-01', nameAr: 'مباني وأراضي وعقارات', nameEn: 'Buildings & Real Estate', defaultUsefulLifeYears: 20, isActive: true, createdAt: nowIso },
    { id: idFor('vehicles'), companyId, code: 'ACAT-02', nameAr: 'سيارات ومركبات نقل', nameEn: 'Vehicles & Fleet', defaultUsefulLifeYears: 5, isActive: true, createdAt: nowIso },
    { id: idFor('equipment'), companyId, code: 'ACAT-03', nameAr: 'آلات ومعدات تشغيلية', nameEn: 'Machinery & Equipment', defaultUsefulLifeYears: 7, isActive: true, createdAt: nowIso },
    { id: idFor('computers'), companyId, code: 'ACAT-04', nameAr: 'أجهزة حاسب وخوادم وشبكات', nameEn: 'Computers, IT & Servers', defaultUsefulLifeYears: 4, isActive: true, createdAt: nowIso },
    { id: idFor('furniture'), companyId, code: 'ACAT-05', nameAr: 'أثاث وتجهيزات مكتبية', nameEn: 'Furniture & Fixtures', defaultUsefulLifeYears: 10, isActive: true, createdAt: nowIso },
    { id: idFor('intangible'), companyId, code: 'ACAT-06', nameAr: 'أصول غير ملموسة وتراخيص', nameEn: 'Intangible Assets & Licenses', defaultUsefulLifeYears: 5, isActive: true, createdAt: nowIso },
    { id: idFor('other'), companyId, code: 'ACAT-07', nameAr: 'أصول أخرى', nameEn: 'Other Assets', defaultUsefulLifeYears: 5, isActive: true, createdAt: nowIso }
  ];
};

export const sampleAssetCategories: AssetCategoryMaster[] = [
  ...createStarterAssetCategories('comp-1'),
  ...createStarterAssetCategories('comp-2')
];

