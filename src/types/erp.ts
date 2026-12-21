export type CurrencyCode = 'SAR' | 'EGP' | 'AED' | 'KWD' | 'QAR' | 'USD' | 'EUR';
export type Language = 'ar' | 'en';

export interface FiscalYear {
  id: string;
  companyId?: string;
  name: string; // e.g. '2026' or 'FY 2026'
  yearStartDate: string;
  yearEndDate: string;
  isClosed: boolean;
  isDefault?: boolean;
}

export type StockBarcodeMethod = 'ean13_index' | 'prefix_index' | 'ean13_random' | 'item_code';

export interface StockNumberingSettings {
  itemCodeAutoGenerate: boolean;
  itemCodePrefix: string;
  itemCodeDigits: number;
  itemCodeNextIndex: number;
  barcodeEnabled: boolean;
  barcodeMethod: StockBarcodeMethod;
  barcodePrefix: string;
  barcodeDigits: number;
  barcodeNextIndex: number;
}

export interface CompanySettings {
  name: string;
  nameEn: string;
  abbr?: string;
  country?: string;
  domain?: string;
  enabledModules?: string[];
  dateOfEstablishment?: string;
  slogan: string;
  taxNumber: string;
  commercialRecord: string;
  phone: string;
  email: string;
  address: string;
  website: string;
  currency: CurrencyCode;
  currencySymbol: string;
  taxRate: number; // e.g. 15 for 15%
  invoicePrefix: string;
  quotePrefix: string;
  purchasePrefix: string;
  journalPrefix: string;
  paymentPrefix?: string;
  stockEntryPrefix?: string;
  assetPrefix?: string;
  logoUrl?: string;
  bankName: string;
  bankIban: string;
  bankAccount: string;
  fiscalYear: string;
  // ERPNext Default Accounts & Operational Defaults
  chartOfAccountsTemplate?: string;
  defaultBankAccountId?: string;
  defaultCashAccountId?: string;
  defaultReceivableAccountId?: string;
  defaultPayableAccountId?: string;
  defaultIncomeAccountId?: string;
  defaultExpenseAccountId?: string;
  defaultInventoryAccountId?: string;
  defaultPayrollAccountId?: string;
  defaultTaxAccountId?: string;
  defaultCostCenterId?: string;
  defaultWarehouseId?: string;
  stockValuationMethod?: 'FIFO' | 'Moving Average';
  enablePerpetualInventory?: boolean;
  allowNegativeStock?: boolean;
  stockNumbering?: StockNumberingSettings;
  defaultPaymentTerms?: string;
  defaultLetterhead?: string;
  defaultHolidayList?: string;
  reportingCurrency?: CurrencyCode;
  sellingSettings?: {
    defaultDueDays?: number;
    defaultPriceListId?: string;
    allowBelowCostSale?: boolean;
    requireCustomerTaxId?: boolean;
    autoCreateJournalOnSubmit?: boolean;
  };
  buyingSettings?: {
    defaultDueDays?: number;
    defaultPriceListId?: string;
    requireSupplierInvoiceNo?: boolean;
    autoReceiveStockOnSubmit?: boolean;
  };
  hrSettings?: {
    employeePrefix?: string;
    defaultShiftStart?: string;
    defaultShiftEnd?: string;
    workingDaysPerMonth?: number;
    annualLeaveDays?: number;
    gosiEnabled?: boolean;
    gosiEmployeeRate?: number;
    gosiEmployerRate?: number;
  };
  payrollSettings?: {
    overtimeMultiplier?: number;
    absenceDeductionBasis?: 'calendar_days' | 'working_days';
    autoPostJournalOnApprove?: boolean;
    defaultPaymentMethod?: string;
  };
  projectsSettings?: {
    contractPrefix?: string;
    certificatePrefix?: string;
    defaultRetentionPercent?: number;
    defaultAdvanceRecoveryPercent?: number;
  };
  manufacturingSettings?: {
    workOrderPrefix?: string;
    bomPrefix?: string;
    defaultWipWarehouseId?: string;
    defaultFinishedGoodsWarehouseId?: string;
    autoConsumeMaterials?: boolean;
  };
  crmSettings?: {
    leadPrefix?: string;
    opportunityPrefix?: string;
    defaultLeadSource?: string;
    defaultFollowUpDays?: number;
  };
  maintenanceSettings?: {
    ticketPrefix?: string;
    visitPrefix?: string;
    defaultWarrantyMonths?: number;
    preventiveAlertDays?: number;
  };
  posSettings?: {
    defaultOpeningFloat?: number;
    autoPrintReceipt?: boolean;
    allowPosDiscount?: boolean;
    receiptFooterNote?: string;
  };
  healthcareSettings?: {
    receiptLogoUrl?: string;
    receiptCenterName?: string;
    receiptFooterAddress?: string;
  };
}

export interface AttachmentItem {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
  uploadedAt: string;
  uploadedBy?: string;
}

export interface Company {
  id: string;
  code: string;
  abbr?: string;
  parentCompanyId?: string;
  isGroup?: boolean;
  isActive: boolean;
  createdAt: string;
  settings: CompanySettings;
  attachments?: AttachmentItem[];
}

// ----------------------------------------------------
// BRANCHES (إدارة الفروع التشغيلية المستقلة عن هيكل الشركات)
// ----------------------------------------------------
export interface Branch {
  id: string;
  companyId: string;
  code: string;
  nameAr: string;
  nameEn: string;
  city?: string;
  address?: string;
  phone?: string;
  managerName?: string;
  costCenterId?: string;
  warehouseId?: string;
  isDefault?: boolean;
  isActive: boolean;
  notes?: string;
  createdAt: string;
}

// ----------------------------------------------------
// SYSTEM SETTINGS (إعدادات النظام المستقلة عن الشركات)
// ----------------------------------------------------
export type SystemDateFormat = 'DD-MM-YYYY' | 'YYYY-MM-DD' | 'MM-DD-YYYY' | 'DD/MM/YYYY';
export type SystemTimeFormat = 'HH:mm:ss' | 'hh:mm A';
export type SystemNumberFormat = '#,###.##' | '#.###,##' | '#,##,###.##' | '####.##';
export type SystemRoundingMethod = 'banker' | 'half_up' | 'half_down';
export type WeekStartDay = 'Saturday' | 'Sunday' | 'Monday';
export type ExternalLinksWarning = 'never' | 'always' | 'untrusted';

export interface SystemSettings {
  // Details
  country: string;
  timeZone: string;
  defaultCurrency: CurrencyCode;
  enableOnboarding: boolean;
  disableDocumentSharing: boolean;
  dateFormat: SystemDateFormat;
  floatPrecision: number;
  timeFormat: SystemTimeFormat;
  currencyPrecision: number | '';
  numberFormat: SystemNumberFormat;
  roundingMethod: SystemRoundingMethod;
  useNumberFormatFromCurrency: boolean;
  firstDayOfWeek: WeekStartDay;
  applyStrictUserPermissions: boolean;
  showExternalLinksWarning: ExternalLinksWarning;
  // Login
  allowMultipleSessions: boolean;
  sessionExpiryMinutes: number;
  allowLoginUsingEmail: boolean;
  allowLoginUsingUsername: boolean;
  enableTwoFactorAuth: boolean;
  // Password
  enablePasswordPolicy: boolean;
  minPasswordLength: number;
  passwordExpiryDays: number;
  forcePasswordResetOnFirstLogin: boolean;
  // Email
  emailSenderName: string;
  defaultOutgoingEmail: string;
  enableEmailNotifications: boolean;
  emailFooterText: string;
  // Backups & Multi-Solution Cloud Integrations
  backupLimit: number;
  encryptBackups: boolean;
  cloudAutoBackupEnabled?: boolean;
  cloudBackupFrequency?: 'on_change' | '15m' | '30m' | '1h' | '6h' | '24h';
  cloudBackupFilePrefix?: string;
  cloudEnabledProviders?: string[];
  cloudLastBackupAt?: string;
  cloudLastBackupFileName?: string;
  cloudLastBackupProvider?: string;
  googleDriveAutoBackupEnabled?: boolean;
  googleDriveBackupFolderName?: string;
  googleDriveFilePrefix?: string;
  googleDriveBackupFrequency?: 'on_change' | '15m' | '30m' | '1h' | '6h' | '24h';
  googleDriveLastBackupAt?: string;
  googleDriveLastBackupFileName?: string;
  // Display
  defaultListView: 'table' | 'cards';
  hideQuickHelp: boolean;
  // App & Branding
  appName: string;
  appSubtitleAr: string;
  appSubtitleEn: string;
  enableAwesomeBar: boolean;
  // System Background, Logo & Module Icons
  systemBackgroundType?: 'default' | 'color' | 'gradient' | 'image';
  systemBackgroundColor?: string;
  systemBackgroundGradient?: string;
  systemBackgroundImageUrl?: string;
  systemBackgroundOverlayOpacity?: number;
  applyBackgroundToLogin?: boolean;
  systemLogoUrl?: string;
  systemLogoSize?: 'sm' | 'md' | 'lg';
  systemLogoRounded?: boolean;
  systemLogoFit?: 'contain' | 'cover';
  showLogoInSidebar?: boolean;
  showLogoInLogin?: boolean;
  customModuleIcons?: Record<
    string,
    {
      iconKey?: string;
      customImageUrl?: string;
      tileColor?: string;
      customColorHex?: string;
    }
  >;
  installedModules?: string[];
  // Files
  maxFileSizeMb: number;
  allowedFileExtensions: string;
  optimizeImages: boolean;
  // Advanced
  enableAuditLog: boolean;
  lockSubmittedDocuments: boolean;
  globalLowStockAlerts: boolean;
}

// ----------------------------------------------------
// COST CENTERS (مراكز التكلفة)
// ----------------------------------------------------
export interface CostCenter {
  id: string;
  companyId?: string;
  code: string;
  nameAr: string;
  nameEn: string;
  parentId?: string;
  isGroup: boolean;
  managerName?: string;
  budget?: number;
  isActive: boolean;
  notes?: string;
  createdAt: string;
}

// ----------------------------------------------------
// SELLING (المبيعات)
// ----------------------------------------------------
export type InvoiceStatus = 'draft' | 'submitted' | 'sent' | 'paid' | 'partial' | 'overdue' | 'cancelled';
export type DocumentType = 'invoice' | 'quote' | 'sales_order';
export type TaxDiscountLevel = 'item' | 'invoice';
export type TaxMode = 'item' | 'invoice' | 'none';
export type InvoiceDiscountType = 'percent' | 'amount';

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  taxPercent: number;
  total: number;
  productId?: string;
  warehouseId?: string;
}

export interface Invoice {
  id: string;
  companyId?: string;
  number: string;
  type: DocumentType;
  clientId: string;
  clientName: string;
  clientTaxNumber?: string;
  clientPhone?: string;
  clientEmail?: string;
  issueDate: string;
  dueDate: string;
  items: InvoiceItem[];
  subtotal: number;
  totalDiscount: number;
  totalTax: number;
  grandTotal: number;
  discountLevel?: TaxDiscountLevel;
  taxLevel?: TaxMode;
  invoiceDiscountType?: InvoiceDiscountType;
  invoiceDiscountValue?: number;
  invoiceTaxPercent?: number;
  amountPaid: number;
  status: InvoiceStatus;
  warehouseId?: string;
  branchId?: string;
  branchName?: string;
  costCenterId?: string;
  costCenterName?: string;
  notes?: string;
  terms?: string;
  paymentMethod?: string;
  isReturn?: boolean;
  returnAgainstId?: string;
  returnAgainstNo?: string;
  sourceQuoteId?: string;
  sourceQuoteNumber?: string;
  sourceOrderId?: string;
  sourceOrderNumber?: string;
  priceListId?: string;
  priceListName?: string;
  printFormatId?: string;
  customFields?: Record<string, string | number | boolean>;
  attachments?: AttachmentItem[];
  zatcaUuid?: string;
  zatcaStatus?: ZatcaSubmissionStatus;
  zatcaQrBase64?: string;
  zatcaIcv?: number;
  zatcaHash?: string;
  zatcaEnvironment?: ZatcaEnvironment;
  zatcaLastSubmittedAt?: string;
  createdAt: string;
}

export type PartyEntityType = 'company' | 'individual';

export interface ClientGroup {
  id: string;
  companyId?: string;
  code: string;
  nameAr: string;
  nameEn?: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
}

export interface SupplierGroup {
  id: string;
  companyId?: string;
  code: string;
  nameAr: string;
  nameEn?: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
}

export interface Client {
  id: string;
  companyId?: string;
  name: string;
  clientType?: PartyEntityType;
  groupId?: string;
  groupName?: string;
  companyName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  taxNumber: string;
  creditLimit: number;
  paymentTerms: string;
  notes?: string;
  totalBilled: number;
  totalPaid: number;
  balanceDue: number;
  crn?: string;
  buildingNo?: string;
  streetName?: string;
  district?: string;
  postalCode?: string;
  additionalNo?: string;
  countryCode?: string;
  customFields?: Record<string, string | number | boolean>;
  createdAt: string;
}

// ----------------------------------------------------
// BUYING (المشتريات)
// ----------------------------------------------------
export interface Supplier {
  id: string;
  companyId?: string;
  name: string;
  supplierType?: PartyEntityType;
  groupId?: string;
  groupName?: string;
  companyName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  taxNumber: string;
  category: string;
  totalPurchased: number;
  totalPaid: number;
  balanceDue: number;
  notes?: string;
  customFields?: Record<string, string | number | boolean>;
  createdAt: string;
}

export type PurchaseDocumentType = 'purchase_order' | 'purchase_invoice';

export interface PurchaseInvoice {
  id: string;
  companyId?: string;
  docType?: PurchaseDocumentType;
  billNumber: string;
  supplierInvoiceNo?: string;
  supplierId: string;
  supplierName: string;
  billDate: string;
  dueDate: string;
  items: InvoiceItem[];
  subtotal: number;
  totalDiscount?: number;
  totalTax: number;
  grandTotal: number;
  discountLevel?: TaxDiscountLevel;
  taxLevel?: TaxMode;
  invoiceDiscountType?: InvoiceDiscountType;
  invoiceDiscountValue?: number;
  invoiceTaxPercent?: number;
  amountPaid: number;
  status: 'draft' | 'submitted' | 'paid' | 'partial' | 'cancelled';
  warehouseId?: string;
  branchId?: string;
  branchName?: string;
  costCenterId?: string;
  costCenterName?: string;
  notes?: string;
  isReturn?: boolean;
  returnAgainstId?: string;
  returnAgainstNo?: string;
  sourceOrderId?: string;
  sourceOrderNumber?: string;
  priceListId?: string;
  priceListName?: string;
  printFormatId?: string;
  customFields?: Record<string, string | number | boolean>;
  attachments?: AttachmentItem[];
  createdAt: string;
}

// ----------------------------------------------------
// STOCK & WAREHOUSES (المخزون والمستودعات)
// ----------------------------------------------------
export interface Warehouse {
  id: string;
  companyId?: string;
  name: string;
  code: string;
  location: string;
  managerName?: string;
  isDefault: boolean;
}

export type ItemType = 'product' | 'raw_material' | 'service';

export interface InventoryItem {
  id: string;
  companyId?: string;
  sku: string;
  barcode?: string;
  name: string;
  type: ItemType;
  category: string;
  unit: string;
  salePrice: number;
  costPrice: number;
  stockQuantity: number;
  minStockAlert: number;
  warehouseId?: string;
  warehouseStocks?: Record<string, number>;
  incomeAccountId?: string;
  incomeAccountName?: string;
  expenseAccountId?: string;
  expenseAccountName?: string;
  imageUrl?: string;
  description?: string;
  customFields?: Record<string, string | number | boolean>;
  isActive: boolean;
}

export type PriceListType = 'selling' | 'buying';

export interface PriceList {
  id: string;
  companyId?: string;
  name: string;
  nameEn?: string;
  type: PriceListType;
  currency?: CurrencyCode;
  isDefault?: boolean;
  isActive: boolean;
  description?: string;
  createdAt: string;
}

export interface ItemPrice {
  id: string;
  companyId?: string;
  priceListId: string;
  priceListName?: string;
  type: PriceListType;
  itemId: string;
  itemName?: string;
  itemSku?: string;
  unit?: string;
  rate: number;
  updatedAt: string;
  createdAt: string;
}

export interface ItemGroup {
  id: string;
  companyId?: string;
  code: string;
  nameAr: string;
  nameEn?: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
}

export interface ItemUnit {
  id: string;
  companyId?: string;
  code: string;
  nameAr: string;
  nameEn?: string;
  symbol?: string;
  isActive: boolean;
  createdAt: string;
}

export type StockMovementType = 'receipt' | 'issue' | 'transfer';

export interface StockEntryItemLine {
  id: string;
  itemId: string;
  itemName: string;
  sku?: string;
  unit?: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
}

export interface StockEntry {
  id: string;
  companyId?: string;
  entryNumber: string;
  type: StockMovementType;
  date: string;
  sourceWarehouseId?: string;
  targetWarehouseId?: string;
  itemId: string;
  itemName: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  items?: StockEntryItemLine[];
  branchId?: string;
  branchName?: string;
  referenceDoc?: string; // e.g. PO-001 or INV-001
  notes?: string;
  attachments?: AttachmentItem[];
  createdAt: string;
}

export type StockReconciliationPurpose = 'opening_stock' | 'stock_reconciliation';
export type StockReconciliationStatus = 'draft' | 'submitted' | 'cancelled';

export interface StockReconciliationItem {
  id: string;
  itemId: string;
  itemName: string;
  sku?: string;
  unit?: string;
  warehouseId: string;
  warehouseName?: string;
  currentQty: number;
  qty: number;
  currentValuationRate: number;
  valuationRate: number;
  qtyDifference: number;
  amountDifference: number;
  batchNo?: string;
  notes?: string;
}

export interface StockReconciliation {
  id: string;
  companyId?: string;
  reconciliationNumber: string;
  purpose: StockReconciliationPurpose;
  postingDate: string;
  postingTime?: string;
  warehouseId?: string;
  branchId?: string;
  branchName?: string;
  expenseAccountId?: string;
  expenseAccountName?: string;
  costCenterId?: string;
  costCenterName?: string;
  status: StockReconciliationStatus;
  items: StockReconciliationItem[];
  totalDifferenceQty: number;
  totalDifferenceAmount: number;
  journalEntryId?: string;
  remarks?: string;
  attachments?: AttachmentItem[];
  createdAt: string;
}

// ----------------------------------------------------
// ACCOUNTING & FINANCE (المحاسبة والمالية)
// ----------------------------------------------------
export type AccountRootType = 'Asset' | 'Liability' | 'Equity' | 'Income' | 'Expense';

export interface AccountNode {
  id: string;
  companyId?: string;
  code: string;
  nameAr: string;
  nameEn: string;
  rootType: AccountRootType;
  parentId?: string;
  isGroup: boolean; // Group has children, ledger has transactions
  balance: number;
}

export interface JournalEntryLine {
  id: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  costCenterId?: string;
  costCenterName?: string;
  notes?: string;
}

export interface JournalEntry {
  id: string;
  companyId?: string;
  entryNumber: string;
  date: string;
  postingDate: string;
  lines: JournalEntryLine[];
  totalDebit: number;
  totalCredit: number;
  status: 'draft' | 'submitted' | 'cancelled';
  branchId?: string;
  branchName?: string;
  remarks: string;
  reference?: string;
  attachments?: AttachmentItem[];
  createdAt: string;
}

export type PaymentMethodCategory = 'cash' | 'bank' | 'card' | 'check' | 'wallet' | 'other';

export interface PaymentMethod {
  id: string;
  companyId?: string;
  code: string;
  nameAr: string;
  nameEn: string;
  type: PaymentMethodCategory;
  defaultAccountId?: string;
  isActive: boolean;
  notes?: string;
  createdAt: string;
}

export interface PaymentEntry {
  id: string;
  companyId?: string;
  paymentNumber: string;
  type: 'receive' | 'pay' | 'transfer'; // سند قبض أو سند صرف أو نقل داخلي
  partyType: 'client' | 'supplier' | 'employee' | 'other';
  partyId?: string;
  partyName: string;
  category?: ExpenseCategory;
  costCenterId?: string;
  costCenterName?: string;
  branchId?: string;
  branchName?: string;
  amount: number;
  date: string;
  modeOfPayment: string;
  bankOrCashAccountId: string;
  targetBankOrCashAccountId?: string; // لحركات النقل الداخلي بين حسابات الخزينة/البنوك
  referenceNumber?: string;
  remarks?: string;
  linkedInvoiceId?: string;
  linkedInvoiceNumber?: string;
  linkedDocType?: 'sales_invoice' | 'purchase_invoice';
  allocations?: { docId: string; amount: number }[];
  partyBalanceApplied?: boolean;
  status?: 'draft' | 'confirmed' | 'cancelled';
  attachments?: AttachmentItem[];
  createdAt: string;
}

export type CustodyKind = 'cash' | 'asset';
export type CustodyStatus = 'open' | 'partially_settled' | 'closed';
export type CustodyTransactionType = 'issue' | 'topup' | 'settlement' | 'return';

export interface CustodyTransaction {
  id: string;
  companyId?: string;
  custodyId: string;
  date: string;
  type: CustodyTransactionType;
  amount: number;
  status: 'draft' | 'confirmed' | 'cancelled';
  bankOrCashAccountId?: string; // الخزينة أو البنك المصدر (في الصرف/التعزيز/الرد)
  expenseAccountId?: string; // حساب المصروف عند تسوية العهدة
  expenseCategory?: string;
  costCenterId?: string;
  costCenterName?: string;
  branchId?: string;
  branchName?: string;
  referenceNumber?: string;
  description: string;
  attachments?: AttachmentItem[];
  createdAt: string;
}

export interface CustodyRecord {
  id: string;
  companyId?: string;
  custodyNumber: string;
  custodyKind?: CustodyKind; // 'cash' (افتراضي - عهدة مالية) | 'asset' (عهدة أصل ثابت)
  title: string;
  custodianType: 'employee' | 'other';
  custodianId?: string;
  custodianName: string;
  custodyAccountId: string; // حساب العهدة في دليل الحسابات (مثلاً 1160)
  sourceCashAccountId?: string; // الخزينة / البنك الافتراضي
  assetId?: string;
  assetCode?: string;
  assetName?: string;
  assetValue?: number; // القيمة الدفترية أو الشرائية للأصل للعرض فقط
  returnedDate?: string; // تاريخ استرداد / إخلاء طرف الأصل
  returnedNotes?: string;
  branchId?: string;
  branchName?: string;
  costCenterId?: string;
  costCenterName?: string;
  openedDate: string;
  closedDate?: string;
  notes?: string;
  transactions: CustodyTransaction[];
  status: CustodyStatus;
  createdAt: string;
}

export type ExpenseCategory = string;

export interface Expense {
  id: string;
  companyId?: string;
  title: string;
  category: ExpenseCategory;
  costCenterId?: string;
  costCenterName?: string;
  branchId?: string;
  branchName?: string;
  amount: number;
  date: string;
  paymentMethod: string;
  payee: string;
  referenceNumber?: string;
  notes?: string;
  taxDeductible: boolean;
  attachments?: AttachmentItem[];
  createdAt: string;
}

// ----------------------------------------------------
// FIXED ASSETS (الأصول الثابتة)
// ----------------------------------------------------
export type BuiltInAssetCategory =
  | 'buildings'
  | 'vehicles'
  | 'equipment'
  | 'computers'
  | 'furniture'
  | 'intangible'
  | 'other';

export type AssetCategory = BuiltInAssetCategory | (string & {});

export interface AssetCategoryMaster {
  id: string;
  companyId?: string;
  code: string;
  nameAr: string;
  nameEn: string;
  defaultUsefulLifeYears?: number;
  isActive: boolean;
  createdAt: string;
}

export interface CompanyTransactionSummary {
  invoices: number;
  purchaseInvoices: number;
  journalEntries: number;
  paymentEntries: number;
  expenses: number;
  posInvoices: number;
  posSessions: number;
  stockEntries: number;
  stockReconciliations: number;
  salarySlips: number;
  employeeExpenseClaims: number;
  hrPenaltiesRewards: number;
  receptionBookings: number;
  certificates: number;
  workOrders: number;
  jobCards: number;
  fixedAssets: number;
  custodies?: number;
  nonZeroBalances: number;
  total: number;
}

export type AssetStatus = 'active' | 'maintenance' | 'disposed';

export interface FixedAsset {
  id: string;
  companyId?: string;
  assetCode: string;
  name: string;
  category: AssetCategory;
  accountId: string; // Linked account in Chart of Accounts
  purchaseDate: string;
  purchaseCost: number;
  accumulatedDepreciation: number;
  usefulLifeYears?: number;
  salvageValue?: number;
  serialNumber?: string;
  location?: string;
  custodianName?: string;
  costCenterId?: string;
  status: AssetStatus;
  notes?: string;
  attachments?: AttachmentItem[];
  createdAt: string;
}

// ----------------------------------------------------
// HR & PAYROLL (الموارد البشرية والأجور - نمط ERPNext)
// ----------------------------------------------------
export type EmployeeStatus = 'present' | 'remote' | 'leave' | 'absent';
export type AttendanceStatus = 'present' | 'absent' | 'half_day' | 'leave' | 'remote';
export type EmploymentType = 'full_time' | 'part_time' | 'contract' | 'intern';
export type EmployeeLifecycleStatus = 'active' | 'on_leave' | 'suspended' | 'terminated';

export interface Employee {
  id: string;
  companyId?: string;
  employeeCode?: string;
  biometricUserId?: string;
  name: string;
  position: string;
  department: string;
  departmentId?: string;
  branchId?: string;
  branchName?: string;
  reportsToId?: string;
  reportsToName?: string;
  leaveApproverUserId?: string;
  leaveApproverName?: string;
  leaveApproverUserIds?: string[];
  leaveApproverNames?: string[];
  employmentType?: EmploymentType;
  employmentStatus?: EmployeeLifecycleStatus;
  costCenterId?: string;
  costCenterName?: string;
  email: string;
  phone: string;
  nationalId?: string;
  birthDate?: string;
  gender?: 'male' | 'female';
  address?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  joinDate: string;
  contractEndDate?: string;
  shiftId?: string;
  shiftName?: string;
  customShift?: boolean;
  shiftStart?: string;
  shiftEnd?: string;
  basicSalary: number;
  housingAllowance: number;
  transportAllowance: number;
  otherAllowancesDefault?: number;
  bankName?: string;
  bankIban?: string;
  gosiEnabled?: boolean;
  gosiRatePercent?: number;
  annualLeaveBalance?: number;
  leaveBalances?: Record<string, number>;
  todayStatus: EmployeeStatus;
  isActive: boolean;
  notes?: string;
  attachments?: AttachmentItem[];
}

export interface WorkShift {
  id: string;
  companyId?: string;
  code: string;
  nameAr: string;
  nameEn?: string;
  startTime: string;
  endTime: string;
  graceMinutes?: number;
  workDays?: string[];
  isDefault?: boolean;
  isActive: boolean;
  notes?: string;
  createdAt: string;
}

export interface HrDepartment {
  id: string;
  companyId?: string;
  code: string;
  nameAr: string;
  nameEn?: string;
  parentDepartmentId?: string;
  managerId?: string;
  managerName?: string;
  costCenterId?: string;
  costCenterName?: string;
  defaultShiftStart?: string;
  defaultShiftEnd?: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  companyId?: string;
  date: string; // YYYY-MM-DD
  employeeId: string;
  employeeName: string;
  department: string;
  branchId?: string;
  status: AttendanceStatus;
  checkIn?: string; // HH:mm
  checkOut?: string; // HH:mm
  lateMinutes?: number;
  earlyLeaveMinutes?: number;
  overtimeMinutes?: number;
  workingHours?: number;
  source?: 'manual' | 'biometric' | 'leave_sync' | 'import';
  biometricDeviceId?: string;
  biometricDeviceName?: string;
  rawPunchesCount?: number;
  notes?: string;
  createdAt: string;
}

export type BiometricBrand = 'zkteco' | 'hikvision' | 'biotime' | 'suprema' | 'anviz' | 'generic';
export type BiometricProtocol = 'rest_api' | 'adms_push' | 'zkteco_tcp' | 'hikvision_isapi';
export type BiometricPunchMode = 'first_in_last_out' | 'check_in_out_code' | 'nearest_shift';
export type BiometricSyncArchitecture = 'single_master' | 'multi_branch';
export type BiometricAuthType = 'none' | 'bearer' | 'api_key' | 'basic';

export interface BiometricDeviceConfig {
  id: string;
  companyId?: string;
  name: string;
  brand: BiometricBrand;
  protocol: BiometricProtocol;
  serialNumber?: string;
  hostOrUrl?: string;
  port?: number;
  authType: BiometricAuthType;
  authHeaderName?: string;
  username?: string;
  hasCredential?: boolean;
  maskedCredentialHint?: string;
  branchId?: string; // '' or 'all' => shared / master across branches
  branchName?: string;
  departmentId?: string;
  isPrimary: boolean;
  isEnabled: boolean;
  lastSyncAt?: string;
  lastSyncStatus?: 'idle' | 'success' | 'error';
  lastSyncMessage?: string;
  lastPulledCount?: number;
  notes?: string;
  createdAt: string;
}

export interface BiometricSyncSettings {
  companyId?: string;
  architectureMode: BiometricSyncArchitecture;
  primaryDeviceId?: string;
  autoSyncEnabled: boolean;
  syncIntervalMinutes: number;
  punchMode: BiometricPunchMode;
  graceLateMinutes: number;
  minPunchGapMinutes: number;
  autoMarkAbsentIfNoPunch: boolean;
  lastGlobalSyncAt?: string;
  lastGlobalSyncSummary?: string;
}

export interface BiometricPunchEvent {
  id: string;
  pin: string;
  timestamp: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  punchState?: 'in' | 'out' | 'break_out' | 'break_in' | 'ot_in' | 'ot_out' | 'unknown';
  verifyMode?: string;
  deviceId?: string;
  deviceName?: string;
  serialNumber?: string;
  branchId?: string;
}

export interface BiometricSyncLog {
  id: string;
  companyId?: string;
  timestamp: string;
  deviceId?: string;
  deviceName: string;
  branchName?: string;
  trigger: 'auto' | 'manual' | 'adms_push' | 'file_import';
  punchesFetched: number;
  recordsUpdated: number;
  unmatchedPins: string[];
  status: 'success' | 'partial' | 'error';
  message: string;
}

export type HrCategoryScope = 'penalty' | 'bonus' | 'expense' | 'leave';

export interface HrCategory {
  id: string;
  companyId?: string;
  code: string;
  scope: HrCategoryScope;
  nameAr: string;
  nameEn?: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
}

export type PenaltyRewardType = 'penalty' | 'bonus';
export type PenaltyRewardCategory =
  | 'lateness'
  | 'absence'
  | 'misconduct'
  | 'advance'
  | 'performance'
  | 'overtime'
  | 'other'
  | (string & {});

export interface HrPenaltyReward {
  id: string;
  companyId?: string;
  referenceNumber: string;
  date: string; // YYYY-MM-DD
  month: string; // YYYY-MM
  employeeId: string;
  employeeName: string;
  department: string;
  recordType: PenaltyRewardType;
  category: PenaltyRewardCategory;
  calculationMode: 'fixed' | 'days';
  daysCount?: number;
  amount: number;
  reason: string;
  status: 'pending' | 'approved' | 'cancelled';
  notes?: string;
  attachments?: AttachmentItem[];
  createdAt: string;
}

export type ExpenseClaimCategory =
  | 'travel'
  | 'meals'
  | 'telecom'
  | 'supplies'
  | 'maintenance'
  | 'other'
  | (string & {});

export interface EmployeeExpenseClaim {
  id: string;
  companyId?: string;
  claimNumber: string;
  date: string; // YYYY-MM-DD
  month: string; // YYYY-MM
  employeeId: string;
  employeeName: string;
  department: string;
  costCenterId?: string;
  category: ExpenseClaimCategory;
  description: string;
  amount: number;
  reimburseViaPayroll: boolean;
  status: 'draft' | 'approved' | 'paid' | 'rejected';
  postedToAccounting?: boolean;
  journalEntryId?: string;
  notes?: string;
  attachments?: AttachmentItem[];
  createdAt: string;
}

export type LeaveType = 'annual' | 'sick' | 'casual' | 'emergency' | 'unpaid' | (string & {});

export interface HrLeaveRequest {
  id: string;
  companyId?: string;
  employeeId: string;
  employeeName: string;
  department: string;
  leaveType: LeaveType;
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  approvedByUserId?: string;
  approvedByName?: string;
  decisionDate?: string;
  decisionNote?: string;
  createdAt: string;
}

export interface SalarySlipRecord {
  id: string;
  companyId?: string;
  slipNumber: string;
  employeeId: string;
  employeeName: string;
  employeeCode?: string;
  position: string;
  department: string;
  branchName?: string;
  costCenterId?: string;
  monthKey: string; // YYYY-MM e.g. '2026-03'
  month: string; // Display month e.g. 'مارس'
  year: number;
  workingDaysInMonth: number;
  presentDays: number;
  absentDays: number;
  leaveDays: number;
  lateMinutes: number;
  overtimeHours: number;
  basicSalary: number;
  housingAllowance: number;
  transportAllowance: number;
  otherAllowances: number;
  overtimeAmount: number;
  bonusesAmount: number;
  expenseReimbursement: number;
  grossSalary: number;
  absenceDeduction: number;
  lateDeduction: number;
  penaltiesDeduction: number;
  gosiDeduction: number;
  taxDeduction: number;
  otherDeductions: number;
  totalDeductions: number;
  netSalary: number;
  status: 'draft' | 'approved' | 'paid' | 'submitted';
  postedToAccounting?: boolean;
  journalEntryId?: string;
  paymentDate?: string;
  notes?: string;
  createdAt?: string;
}

// ----------------------------------------------------
// PROJECTS (المشاريع)
// ----------------------------------------------------
export type ProjectStatus = 'planning' | 'in_progress' | 'review' | 'completed' | 'on_hold';

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  dueDate?: string;
  assignedTo?: string;
  priority: 'low' | 'medium' | 'high';
}

export interface Project {
  id: string;
  companyId?: string;
  title: string;
  clientId?: string;
  clientName?: string;
  costCenterId?: string;
  costCenterName?: string;
  budget: number;
  spent: number;
  startDate: string;
  deadline: string;
  status: ProjectStatus;
  progressPercent: number;
  tasks: Task[];
  description?: string;
}

export type ProjectTaskType =
  | 'photography'
  | 'field_errand'
  | 'site_visit'
  | 'office'
  | 'delivery'
  | 'technical'
  | 'other'
  | (string & {});

export interface TaskTypeMaster {
  id: string;
  companyId?: string;
  code: string;
  nameAr: string;
  nameEn: string;
  description?: string;
  color?: 'indigo' | 'purple' | 'amber' | 'sky' | 'teal' | 'emerald' | 'rose' | 'slate';
  isActive: boolean;
  createdAt?: string;
}

export type ProjectTaskStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';

export interface ProjectTask {
  id: string;
  companyId?: string;
  taskNumber: string;
  title: string;
  description?: string;
  taskType: ProjectTaskType;
  taskTypeId?: string;
  taskTypeName?: string;
  location?: string;
  projectId?: string;
  projectName?: string;
  clientId?: string;
  clientName?: string;
  employeeId: string;
  employeeName: string;
  priority: 'low' | 'medium' | 'high';
  status: ProjectTaskStatus;
  startDate?: string;
  dueDate: string;
  completedDate?: string;
  notes?: string;
  attachments?: AttachmentItem[];
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  companyId?: string;
  timestamp: string;
  action: string;
  details: string;
  type: 'invoice' | 'purchase' | 'stock' | 'journal' | 'payment' | 'asset' | 'client' | 'project' | 'task' | 'contract' | 'certificate' | 'user' | 'company' | 'branch' | 'cost_center' | 'healthcare' | 'build' | 'zatca';
}

// ----------------------------------------------------
// CONTRACTS (العقود والاتفاقيات)
// ----------------------------------------------------
export type ContractStatus = 'active' | 'completed' | 'on_hold' | 'terminated';

export interface ContractClause {
  id: string;
  title?: string;
  content: string;
}

export interface ContractLegalDocument {
  contractDateText?: string;
  firstPartyText: string;
  firstPartyRepName?: string;
  firstPartyRepTitle?: string;
  secondPartyText: string;
  secondPartyRepName?: string;
  secondPartyRepTitle?: string;
  preambleText: string;
  agreementIntroText?: string;
  clauses: ContractClause[];
}

export interface ProjectContract {
  id: string;
  companyId?: string;
  contractNumber: string;
  title: string;
  projectId: string;
  projectName?: string;
  costCenterId?: string;
  costCenterName?: string;
  clientId: string;
  clientName?: string;
  totalAmount: number;
  startDate: string;
  endDate: string;
  status: ContractStatus;
  paymentTerms: string;
  scopeOfWork?: string;
  signedDate?: string;
  notes?: string;
  legalDocument?: ContractLegalDocument;
  attachments?: AttachmentItem[];
  createdAt: string;
}

// ----------------------------------------------------
// CONTRACTING CERTIFICATES (مستخلصات المقاولات والمشاريع)
// ----------------------------------------------------
export type CertificateType = 'progress' | 'final';
export type CertificatePartyType = 'client' | 'subcontractor';
export type CertificateStatus = 'draft' | 'approved' | 'partial' | 'paid';

export interface CertificateItem {
  id: string;
  itemCode: string;
  description: string;
  unit: string;
  contractQuantity: number;
  unitPrice: number;
  previousQuantity: number;
  currentQuantity: number;
  cumulativeQuantity: number;
  completionPercent: number;
  previousAmount: number;
  currentAmount: number;
  cumulativeAmount: number;
}

export interface CertificatePayment {
  id: string;
  date: string;
  amount: number;
  method: string;
  reference?: string;
  notes?: string;
}

export interface ProjectCertificate {
  id: string;
  companyId?: string;
  certificateNumber: string;
  sequenceNumber: number;
  certificateType: CertificateType;
  partyType: CertificatePartyType;
  projectId: string;
  projectName?: string;
  contractId?: string;
  contractNumber?: string;
  partyId: string;
  partyName: string;
  costCenterId?: string;
  costCenterName?: string;
  date: string;
  periodFrom?: string;
  periodTo?: string;
  status: CertificateStatus;
  items: CertificateItem[];
  previousWorksAmount: number;
  currentWorksAmount: number;
  totalCumulativeWorks: number;
  advancePaymentTotal: number;
  advanceDeductionPercent: number;
  advanceDeductionAmount: number;
  retentionPercent: number;
  retentionAmount: number;
  otherDeductions: number;
  taxPercent: number;
  taxAmount: number;
  netPayable: number;
  payments: CertificatePayment[];
  amountPaid: number;
  notes?: string;
  attachments?: AttachmentItem[];
  createdAt: string;
}

// ----------------------------------------------------
// USERS & ROLES (المستخدمون وصلاحيات الوصول)
// ----------------------------------------------------
export type BuiltInUserRole =
  | 'super_admin'
  | 'accountant'
  | 'sales_manager'
  | 'purchase_officer'
  | 'warehouse_keeper'
  | 'hr_specialist'
  | 'project_manager'
  | 'healthcare_manager'
  | 'hc_receptionist';

export type UserRole = BuiltInUserRole | (string & {});

export interface UserPermission {
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
  post: boolean;
  reports?: boolean;
  settings?: boolean;
}

export interface UserRoleConfig {
  role: UserRole;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  badgeColor: string;
  isSystem?: boolean;
  permissions: Record<string, UserPermission>;
}

export type LayoutMode = 'sidebar' | 'icons';

export interface ErpUser {
  id: string;
  name: string;
  email: string;
  username: string;
  password?: string;
  role: UserRole;
  allowedCompanyIds?: string[];
  allowedBranchIds?: string[];
  allowedPosProfileIds?: string[];
  phone?: string;
  branch?: string;
  jobTitle?: string;
  department?: string;
  bio?: string;
  customPermissions?: Record<string, UserPermission>;
  status: 'active' | 'inactive';
  lastLogin?: string;
  avatarColor?: string;
  createdAt: string;
}

// ----------------------------------------------------
// MANUFACTURING (التصنيع - نمط ERPNext)
// ----------------------------------------------------
export interface BomItemLine {
  id: string;
  itemId?: string;
  itemCode?: string;
  itemName: string;
  qty: number;
  uom: string;
  rate: number;
  amount: number;
}

export interface BillOfMaterials {
  id: string;
  companyId?: string;
  bomNo: string;
  itemId?: string;
  itemName: string;
  quantity: number;
  uom: string;
  warehouseId?: string;
  warehouseName?: string;
  items: BomItemLine[];
  rawMaterialCost: number;
  operatingCost: number;
  totalCost: number;
  unitCost: number;
  isActive: boolean;
  isDefault: boolean;
  description?: string;
  attachments?: AttachmentItem[];
  createdAt: string;
}

export type WorkOrderStatus = 'draft' | 'not_started' | 'in_progress' | 'completed' | 'stopped' | 'cancelled';

export interface WorkOrderScrapItem {
  id: string;
  itemId?: string;
  itemName: string;
  sku?: string;
  unit?: string;
  qty: number;
  unitCost: number;
  totalCost: number;
  notes?: string;
}

export interface WorkOrder {
  id: string;
  companyId?: string;
  workOrderNo: string;
  productionItemId?: string;
  productionItemName: string;
  bomId?: string;
  bomNo?: string;
  qtyToManufacture: number;
  producedQty: number;
  materialTransferredQty: number;
  sourceWarehouseId?: string;
  sourceWarehouseName?: string;
  targetWarehouseId?: string;
  targetWarehouseName?: string;
  plannedStartDate: string;
  expectedDeliveryDate: string;
  actualEndDate?: string;
  estimatedCost: number;
  actualCost: number;
  scrapItems?: WorkOrderScrapItem[];
  scrapCost?: number;
  status: WorkOrderStatus;
  salesOrderRef?: string;
  notes?: string;
  attachments?: AttachmentItem[];
  createdAt: string;
}

export interface Workstation {
  id: string;
  companyId?: string;
  code: string;
  nameAr: string;
  nameEn?: string;
  workstationType: string;
  hourRateElectricity: number;
  hourRateLabor: number;
  hourRateRent: number;
  totalHourRate: number;
  workingHoursPerDay: number;
  productionCapacity: number;
  status: 'active' | 'maintenance' | 'off';
  description?: string;
  createdAt: string;
}

export type JobCardStatus = 'open' | 'in_progress' | 'completed' | 'on_hold';

export interface JobCard {
  id: string;
  companyId?: string;
  jobCardNo: string;
  workOrderId?: string;
  workOrderNo?: string;
  operationName: string;
  workstationId?: string;
  workstationName?: string;
  employeeId?: string;
  employeeName?: string;
  forQuantity: number;
  completedQuantity: number;
  timeSpentMinutes: number;
  postingDate: string;
  status: JobCardStatus;
  notes?: string;
  createdAt: string;
}

// ----------------------------------------------------
// CRM (إدارة علاقات العملاء - نمط ERPNext)
// ----------------------------------------------------
export type CrmLeadStatus = 'lead' | 'open' | 'replied' | 'interested' | 'converted' | 'do_not_contact';
export type CrmLeadSource = 'website' | 'referral' | 'social' | 'cold_call' | 'exhibition' | 'campaign' | 'other';

export interface CrmLead {
  id: string;
  companyId?: string;
  leadNo: string;
  leadName: string;
  companyName?: string;
  email?: string;
  phone?: string;
  source: CrmLeadSource;
  campaignId?: string;
  campaignName?: string;
  status: CrmLeadStatus;
  industry?: string;
  territory?: string;
  estimatedValue: number;
  assignedToId?: string;
  assignedToName?: string;
  convertedClientId?: string;
  notes?: string;
  attachments?: AttachmentItem[];
  createdAt: string;
}

export type CrmOpportunityStage = 'qualification' | 'proposal' | 'negotiation' | 'closed_won' | 'closed_lost';

export interface CrmOpportunity {
  id: string;
  companyId?: string;
  opportunityNo: string;
  title: string;
  opportunityFrom: 'lead' | 'client';
  partyId?: string;
  partyName: string;
  stage: CrmOpportunityStage;
  probability: number;
  opportunityAmount: number;
  expectedClosingDate: string;
  ownerId?: string;
  ownerName?: string;
  source?: CrmLeadSource;
  nextStep?: string;
  linkedQuoteId?: string;
  notes?: string;
  attachments?: AttachmentItem[];
  createdAt: string;
}

export type CrmActivityType = 'call' | 'meeting' | 'email' | 'visit' | 'demo';
export type CrmActivityStatus = 'scheduled' | 'completed' | 'missed';

export interface CrmActivity {
  id: string;
  companyId?: string;
  subject: string;
  activityType: CrmActivityType;
  referenceType: 'lead' | 'opportunity' | 'client';
  referenceId?: string;
  referenceName: string;
  scheduledDate: string;
  assignedToId?: string;
  assignedToName?: string;
  status: CrmActivityStatus;
  summary?: string;
  createdAt: string;
}

export type CampaignAudience = 'clients' | 'suppliers' | 'employees' | 'leads' | 'all';

export interface CrmCampaign {
  id: string;
  companyId?: string;
  code: string;
  name: string;
  channel: string;
  targetAudience?: CampaignAudience;
  messagingChannel?: MessagingChannel;
  emailSubject?: string;
  messageTemplate?: string;
  lastSentAt?: string;
  lastSentCount?: number;
  lastFailedCount?: number;
  totalSentCount?: number;
  startDate: string;
  endDate?: string;
  budget: number;
  actualCost: number;
  expectedRevenue: number;
  status: 'planned' | 'active' | 'completed' | 'cancelled';
  notes?: string;
  createdAt: string;
}

// ----------------------------------------------------
// MAINTENANCE (الصيانة - نمط ERPNext)
// ----------------------------------------------------
export type MaintenanceType = 'preventive' | 'corrective' | 'calibration' | 'inspection';
export type MaintenancePeriodicity = 'weekly' | 'monthly' | 'quarterly' | 'semi_annual' | 'annual';
export type MaintenancePriority = 'low' | 'medium' | 'high' | 'critical';

export interface MaintenanceSchedule {
  id: string;
  companyId?: string;
  scheduleNo: string;
  title: string;
  assetId?: string;
  assetName: string;
  customerId?: string;
  customerName?: string;
  maintenanceType: MaintenanceType;
  periodicity: MaintenancePeriodicity;
  startDate: string;
  nextDueDate: string;
  lastCompletedDate?: string;
  assignedToId?: string;
  assignedToName?: string;
  status: 'active' | 'paused' | 'completed';
  checklist?: string;
  notes?: string;
  attachments?: AttachmentItem[];
  createdAt: string;
}

export type MaintenanceVisitStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
export type MaintenanceIssueResponsibility = 'customer' | 'company_warranty' | 'internal';

export interface MaintenanceVisit {
  id: string;
  companyId?: string;
  visitNo: string;
  scheduleId?: string;
  scheduleNo?: string;
  issueId?: string;
  assetId?: string;
  assetName: string;
  customerId?: string;
  customerName?: string;
  responsibilityParty?: MaintenanceIssueResponsibility;
  warehouseId?: string;
  visitDate: string;
  completionDate?: string;
  technicianId?: string;
  technicianName?: string;
  maintenanceType: MaintenanceType;
  priority: MaintenancePriority;
  workPerformed: string;
  items?: InvoiceItem[];
  discountLevel?: TaxDiscountLevel;
  taxLevel?: TaxMode;
  invoiceDiscountType?: InvoiceDiscountType;
  invoiceDiscountValue?: number;
  invoiceTaxPercent?: number;
  subtotal?: number;
  totalDiscount?: number;
  totalTax?: number;
  grandTotal?: number;
  sparePartsCost: number;
  laborCost: number;
  totalCost: number;
  invoiceId?: string;
  invoiceNumber?: string;
  status: MaintenanceVisitStatus;
  notes?: string;
  attachments?: AttachmentItem[];
  createdAt: string;
}

export type MaintenanceIssueStatus = 'open' | 'in_progress' | 'resolved' | 'closed';

export interface MaintenanceIssue {
  id: string;
  companyId?: string;
  issueNo: string;
  subject: string;
  assetId?: string;
  assetName: string;
  serialNumber?: string;
  customerId?: string;
  customerName?: string;
  responsibilityParty?: MaintenanceIssueResponsibility;
  reportedBy: string;
  reportedDate: string;
  priority: MaintenancePriority;
  warrantyStatus: 'under_warranty' | 'out_of_warranty';
  assignedToId?: string;
  assignedToName?: string;
  status: MaintenanceIssueStatus;
  resolutionDetails?: string;
  notes?: string;
  attachments?: AttachmentItem[];
  createdAt: string;
}

// ----------------------------------------------------
// POINT OF SALE / POS (نقاط البيع - نمط ERPNext)
// ----------------------------------------------------
export interface PosProfile {
  id: string;
  companyId?: string;
  code: string;
  nameAr: string;
  nameEn?: string;
  branchId?: string;
  branchName?: string;
  warehouseId: string;
  warehouseName: string;
  costCenterId?: string;
  costCenterName?: string;
  defaultClientId?: string;
  defaultClientName?: string;
  allowedPaymentMethodIds: string[];
  applyTax: boolean;
  allowDiscount: boolean;
  maxDiscountPercent: number;
  allowNegativeStock: boolean;
  autoPrintReceipt: boolean;
  defaultOpeningFloat?: number;
  receiptFooterNote?: string;
  isActive: boolean;
  notes?: string;
  createdAt: string;
}

export interface PosPaymentSplit {
  paymentMethodId: string;
  paymentMethodName: string;
  modeCode: string;
  amount: number;
  reference?: string;
}

export interface PosOpeningBalanceLine {
  paymentMethodId: string;
  paymentMethodName: string;
  openingAmount: number;
  expectedAmount?: number;
  closingAmount?: number;
  difference?: number;
}

export type PosSessionStatus = 'open' | 'closed';

export interface PosSession {
  id: string;
  companyId?: string;
  sessionNo: string;
  posProfileId: string;
  posProfileName: string;
  branchId?: string;
  branchName?: string;
  warehouseId?: string;
  warehouseName?: string;
  cashierId?: string;
  cashierName: string;
  openingDate: string;
  openingTime: string;
  closingDate?: string;
  closingTime?: string;
  status: PosSessionStatus;
  openingCash: number;
  totalSales: number;
  totalReturns: number;
  netSales: number;
  invoicesCount: number;
  expectedCash: number;
  countedCash?: number;
  cashDifference?: number;
  paymentBalances: PosPaymentSplit[];
  openingBalances?: PosOpeningBalanceLine[];
  notes?: string;
  createdAt: string;
}

export interface PosInvoiceItem {
  id: string;
  productId: string;
  sku?: string;
  barcode?: string;
  name: string;
  unit?: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  discountAmount: number;
  taxPercent: number;
  taxAmount: number;
  lineTotal: number;
}

export type PosInvoiceStatus = 'paid' | 'held' | 'return' | 'voided';

export interface PosInvoice {
  id: string;
  companyId?: string;
  posInvoiceNo: string;
  linkedInvoiceId?: string;
  linkedInvoiceNo?: string;
  returnAgainstId?: string;
  returnAgainstNo?: string;
  isReturn?: boolean;
  posProfileId: string;
  posProfileName: string;
  sessionId?: string;
  sessionNo?: string;
  warehouseId?: string;
  warehouseName?: string;
  branchId?: string;
  branchName?: string;
  cashierId?: string;
  cashierName: string;
  clientId?: string;
  clientName: string;
  clientPhone?: string;
  postingDate: string;
  postingTime: string;
  items: PosInvoiceItem[];
  subtotal: number;
  discountType: 'percent' | 'amount';
  discountValue: number;
  totalDiscount: number;
  taxPercent: number;
  totalTax: number;
  grandTotal: number;
  payments: PosPaymentSplit[];
  paidAmount: number;
  changeDue: number;
  status: PosInvoiceStatus;
  notes?: string;
  zatcaUuid?: string;
  zatcaStatus?: ZatcaSubmissionStatus;
  zatcaQrBase64?: string;
  zatcaIcv?: number;
  zatcaHash?: string;
  zatcaEnvironment?: ZatcaEnvironment;
  zatcaLastSubmittedAt?: string;
  createdAt: string;
}

// ----------------------------------------------------
// HEALTHCARE / MAGHFIRA HEALTHCARE (الرعاية الصحية والاستقبال)
// ----------------------------------------------------
export type PatientStaffCategory = 'عادي' | 'من العاملين' | 'من أقارب العاملين' | 'مؤدي الخدمات';
export type PatientGender = 'ذكر' | 'أنثى';

export interface Patient {
  id: string;
  companyId?: string;
  patientCode: string;
  patientName: string;
  sex: PatientGender;
  mobile: string;
  locality: string;
  fullAddress: string;
  staffCategory: PatientStaffCategory;
  customerId: string;
  dateOfBirth?: string;
  nationalId?: string;
  notes?: string;
  createdAt: string;
}

export interface MedicalDepartment {
  id: string;
  companyId?: string;
  name: string;
  nameEn?: string;
  description?: string;
  isActive: boolean;
}

export interface HealthcareServiceUnit {
  id: string;
  companyId?: string;
  name: string;
  departmentId?: string;
  departmentName?: string;
  allowAppointments: boolean;
  staffDiscountPercent: number;
  staffChildrenDiscountPercent: number;
  serviceProviderDiscountPercent?: number;
  isActive: boolean;
}

export interface PractitionerServiceRevenueShare {
  id: string;
  appointmentTypeId: string;
  appointmentTypeName: string;
  servicePrice: number;
  doctorPercentage: number;
  doctorAmount: number;
  centerPercentage: number;
  centerAmount: number;
}

export interface HealthcarePractitioner {
  id: string;
  companyId?: string;
  practitionerName: string;
  departmentId?: string;
  departmentName?: string;
  serviceUnitIds: string[];
  status: 'Active' | 'Inactive';
  opConsultingChargeItemId?: string;
  opConsultingChargeItemName?: string;
  opConsultingCharge?: number;
  serviceRevenueShares: PractitionerServiceRevenueShare[];
  mobile?: string;
  notes?: string;
}

export interface AppointmentTypeServiceItem {
  id: string;
  dt: 'Healthcare Service Unit' | 'Medical Department' | '';
  dn: string;
  billingItemId: string;
  billingItemName: string;
  rate: number;
  incomeAccountId: string;
  incomeAccountName?: string;
}

export interface AppointmentType {
  id: string;
  companyId?: string;
  name: string;
  allowBookingFor: 'Service Unit' | 'Department' | 'Practitioner';
  defaultDuration: number;
  serviceItems: AppointmentTypeServiceItem[];
  isActive: boolean;
}

export type ReceptionBookingStatus = 'Unpaid' | 'Partly Paid' | 'Paid' | 'Cancelled';
export type ReceptionAppointmentFor = 'Service Unit' | 'Department' | 'Practitioner';

export interface ReceptionBookingServiceRow {
  id: string;
  appointmentTypeId: string;
  appointmentTypeName: string;
  description: string;
  serviceItemId: string;
  serviceItemName: string;
  qty: number;
  rate: number;
  discountAmount: number;
  amount: number;
  incomeAccountId: string;
  incomeAccountName: string;
  duration: number;
}

export interface ReceptionBookingPaymentRecord {
  id: string;
  postingDate: string;
  voucherType: 'Sales Invoice' | 'Payment Entry' | 'Journal Entry';
  voucherNo: string;
  voucherId?: string;
  modeOfPayment: string;
  cashAccountId: string;
  cashAccountName: string;
  amount: number;
  notes?: string;
  createdByUserId?: string;
  createdByName?: string;
  createdAt?: string;
}

export interface ReceptionBooking {
  id: string;
  companyId?: string;
  bookingNumber: string;
  status: ReceptionBookingStatus;
  createdByUserId?: string;
  createdByName: string;
  appointmentFor: ReceptionAppointmentFor;
  serviceUnitId?: string;
  serviceUnitName?: string;
  departmentId?: string;
  departmentName?: string;
  practitionerId: string;
  practitionerName: string;
  bookingDate: string;
  bookingTime: string;
  queueNumber: number;
  patientId: string;
  patientName: string;
  patientSex: PatientGender;
  patientMobile: string;
  patientLocality: string;
  staffCategory: PatientStaffCategory;
  staffDiscountPercent: number;
  customerId: string;
  source?: string;
  referringPractitionerId?: string;
  referringPractitionerName?: string;
  services: ReceptionBookingServiceRow[];
  totalDuration: number;
  modeOfPayment?: string;
  cashAccountId?: string;
  cashAccountName?: string;
  total: number;
  paidAmount: number;
  outstandingAmount: number;
  invoiced: boolean;
  refSalesInvoiceId?: string;
  refSalesInvoiceNumber?: string;
  returnSalesInvoiceNumber?: string;
  paymentHistory: ReceptionBookingPaymentRecord[];
  amendmentOriginalPaidAmount?: number;
  amendmentRefundAmount?: number;
  cancelledPaidAmount?: number;
  cancelledAt?: string;
  cancelledByName?: string;
  cancellationReason?: string;
  notes?: string;
  createdAt: string;
}

export interface HealthcareUserReceptionConfig {
  id: string; // matches userId
  userId: string;
  companyId?: string;
  defaultModeOfPayment?: string;
  defaultCashAccountId?: string;
  laboratoryServiceUnitId?: string;
  allowedServiceUnitIds?: string[]; // undefined = unrestricted (all units); string[] = specific units
}

// ----------------------------------------------------
// BUILD STUDIO & CUSTOMIZATION (استوديو البناء والتخصيص)
// ----------------------------------------------------
export type BuildDocTypeKey =
  | 'sales_invoice'
  | 'quotation'
  | 'sales_order'
  | 'purchase_invoice'
  | 'purchase_order'
  | 'item'
  | 'client'
  | 'supplier'
  | 'healthcare_service_unit';

export type PrintFormatDocType =
  | 'sales_invoice'
  | 'quotation'
  | 'sales_order'
  | 'purchase_invoice'
  | 'purchase_order'
  | 'pos_receipt'
  | 'payment_voucher'
  | 'journal_entry'
  | 'expense_voucher'
  | 'stock_entry'
  | 'stock_reconciliation'
  | 'salary_slip'
  | 'project_contract'
  | 'project_certificate'
  | 'work_order'
  | 'bill_of_materials'
  | 'maintenance_visit'
  | 'reception_booking';

export type PrintFormatLayoutPreset = 'classic' | 'modern' | 'minimal' | 'thermal' | 'zatca_bilingual';
export type PrintFormatPaperSize = 'A4' | 'A5' | 'Letter' | 'Thermal80';
export type PrintFormatAccentColor = 'slate' | 'indigo' | 'emerald' | 'blue' | 'amber' | 'rose';
export type PrintFormatHeaderStyle = 'split' | 'centered' | 'banner';
export type PrintFormatFontScale = 'sm' | 'md' | 'lg';

export type PrintBuilderFieldType =
  | 'field'
  | 'custom_field'
  | 'custom_html'
  | 'divider'
  | 'spacer';

export interface PrintBuilderFieldItem {
  id: string;
  type: PrintBuilderFieldType;
  fieldKey: string;
  labelAr?: string;
  labelEn?: string;
  hideLabel?: boolean;
  bold?: boolean;
  align?: 'start' | 'center' | 'end';
  htmlContentAr?: string;
  htmlContentEn?: string;
}

export type PrintBuilderSectionKind = 'fields' | 'items_table' | 'totals' | 'signatures';

export interface PrintBuilderSection {
  id: string;
  kind: PrintBuilderSectionKind;
  headingAr?: string;
  headingEn?: string;
  columnsCount: 1 | 2 | 3 | 4;
  columns: PrintBuilderFieldItem[][];
  showBorder?: boolean;
  compact?: boolean;
  hidden?: boolean;
}

export interface PrintBuilderTableColumn {
  key: string;
  labelAr: string;
  labelEn: string;
  visible: boolean;
  align?: 'start' | 'center' | 'end';
  widthPercent?: number;
}

export interface PrintFormatExtraBlock {
  id: string;
  titleAr: string;
  titleEn: string;
  contentAr: string;
  contentEn: string;
  position: 'after_header' | 'after_items' | 'footer';
}

export interface PrintFormat {
  id: string;
  companyId?: string;
  docType: PrintFormatDocType;
  nameAr: string;
  nameEn: string;
  isSystem?: boolean;
  isDefault: boolean;
  layoutPreset: PrintFormatLayoutPreset;
  paperSize: PrintFormatPaperSize;
  accentColor: PrintFormatAccentColor;
  fontScale: PrintFormatFontScale;
  headerStyle: PrintFormatHeaderStyle;
  titleOverrideAr?: string;
  titleOverrideEn?: string;
  subtitleAr?: string;
  subtitleEn?: string;
  showLogo: boolean;
  showCompanyDetails: boolean;
  showVatCr: boolean;
  showQrCode: boolean;
  showClientDetails: boolean;
  showCostCenter: boolean;
  showWarehouse: boolean;
  showPaymentMethod: boolean;
  showItemCode: boolean;
  showDiscountColumn: boolean;
  showTaxColumn: boolean;
  showBankDetails: boolean;
  showNotes: boolean;
  showTerms: boolean;
  showCustomFields: boolean;
  showSignature: boolean;
  signatureLeftLabelAr?: string;
  signatureLeftLabelEn?: string;
  signatureRightLabelAr?: string;
  signatureRightLabelEn?: string;
  footerNoteAr?: string;
  footerNoteEn?: string;
  extraBlocks?: PrintFormatExtraBlock[];
  builderSections?: PrintBuilderSection[];
  tableColumns?: PrintBuilderTableColumn[];
  pageMarginsMm?: number;
  fontFamily?: 'sans' | 'cairo' | 'mono';
  showSectionHeadings?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type DocTypeCustomFieldType = 'text' | 'number' | 'date' | 'select' | 'checkbox' | 'textarea';

export interface DocTypeFieldOverride {
  fieldKey: string;
  labelAr?: string;
  labelEn?: string;
  defaultValue?: string | number | boolean;
  required?: boolean;
  hidden?: boolean;
}

export interface DocTypeCustomField {
  id: string;
  fieldKey: string;
  labelAr: string;
  labelEn: string;
  type: DocTypeCustomFieldType;
  options?: string[];
  defaultValue?: string | number | boolean;
  placeholderAr?: string;
  placeholderEn?: string;
  required?: boolean;
  showInList?: boolean;
  showInPrint?: boolean;
}

export interface DocTypeCustomization {
  id: string;
  companyId?: string;
  docType: BuildDocTypeKey;
  customSectionTitleAr?: string;
  customSectionTitleEn?: string;
  standardOverrides: Record<string, DocTypeFieldOverride>;
  customFields: DocTypeCustomField[];
  updatedAt: string;
}

export type BuildReportLocation = 'selling' | 'buying' | 'stock' | 'accounting' | 'dashboard' | 'build';

export type BuildReportSource =
  | 'sales_invoices'
  | 'quotations'
  | 'sales_orders'
  | 'purchase_invoices'
  | 'purchase_orders'
  | 'inventory_items'
  | 'clients'
  | 'suppliers'
  | 'payment_entries'
  | 'journal_entries'
  | 'stock_entries';

export interface CustomReportColumn {
  key: string;
  labelAr: string;
  labelEn: string;
  format?: 'text' | 'currency' | 'number' | 'date' | 'status';
  isSummed?: boolean;
}

export interface CustomReportDefinition {
  id: string;
  companyId?: string;
  nameAr: string;
  nameEn: string;
  descriptionAr?: string;
  descriptionEn?: string;
  source: BuildReportSource;
  locations: BuildReportLocation[];
  mode: 'tabular' | 'summary';
  groupByField?: string;
  columns: CustomReportColumn[];
  statusFilter?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type BuildScriptTrigger = 'before_save' | 'on_submit' | 'before_print';
export type BuildScriptActionType =
  | 'set_field'
  | 'require_field'
  | 'append_note'
  | 'min_amount_alert'
  | 'block_below_cost';

export interface BuildScriptRule {
  id: string;
  companyId?: string;
  nameAr: string;
  nameEn: string;
  docType: BuildDocTypeKey;
  trigger: BuildScriptTrigger;
  conditionField?: string;
  conditionOp?: 'always' | 'equals' | 'not_equals' | 'gt' | 'lt' | 'empty';
  conditionValue?: string;
  actionType: BuildScriptActionType;
  targetField?: string;
  actionValue?: string;
  messageAr?: string;
  messageEn?: string;
  isActive: boolean;
  createdAt: string;
}

export interface CustomTranslationEntry {
  id: string;
  module: string;
  sourceAr: string;
  sourceEn: string;
  targetAr?: string;
  targetEn?: string;
  matchMode?: 'exact' | 'contains';
  isCustom?: boolean;
  updatedAt?: string;
}

// ----------------------------------------------------
// WHATSAPP / WA PILOT INTEGRATION (واتساب - WA Pilot v2)
// ----------------------------------------------------
export type WaPilotDirection = 'Outgoing' | 'Incoming';
export type WaPilotMessageType = 'Text' | 'Image' | 'File' | 'Video' | 'Interactive List' | 'Webhook';
export type WaPilotMessageStatus =
  | 'Draft'
  | 'Queued'
  | 'Pending'
  | 'Sent'
  | 'Delivered'
  | 'Read'
  | 'Success'
  | 'Failed'
  | 'Canceled'
  | 'Received'
  | 'Unknown';

export type WaPilotDocType =
  | 'sales_invoice'
  | 'pos_invoice'
  | 'quotation'
  | 'sales_order'
  | 'purchase_order'
  | 'purchase_invoice'
  | 'payment_entry'
  | 'client'
  | 'supplier'
  | 'crm_lead'
  | 'maintenance_issue'
  | 'maintenance_visit'
  | 'work_order'
  | 'reception_booking'
  | 'campaign';

export type WaPilotNotificationEvent =
  | 'After Insert'
  | 'On Update'
  | 'On Submit'
  | 'On Cancel';

export type WaPilotPhoneSource = 'Auto Detect' | 'Document Field' | 'Fixed Number';

export type WhatsAppProviderType = 'wa_pilot' | 'ultramsg' | 'meta_cloud' | 'custom';
export type MessagingChannel = 'whatsapp' | 'email' | 'sms';
export type EmailProviderType = 'smtp' | 'resend' | 'sendgrid' | 'custom';
export type SmsProviderType = 'twilio' | 'unifonic' | 'taqnyat' | 'custom';

export interface DocTypeChannelControl {
  showSendButton: boolean;
  whatsapp: boolean;
  email: boolean;
  sms: boolean;
}

export interface EmailGatewayConfig {
  enabled: boolean;
  provider: EmailProviderType;
  fromName: string;
  fromEmail: string;
  replyTo?: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPass: string;
  apiKey: string;
  apiUrl: string;
  customBaseUrl?: string;
  customTestUrl?: string;
  customAuthType?: 'bearer' | 'x_api_key' | 'header_token' | 'none';
  lastTestAt?: string;
  lastTestStatus?: string;
}

export interface SmsGatewayConfig {
  enabled: boolean;
  provider: SmsProviderType;
  senderId: string;
  accountSid: string;
  authToken: string;
  apiBaseUrl: string;
  sendUrl: string;
  statusUrl: string;
  customAuthType?: 'bearer' | 'token_header' | 'x_api_key' | 'body_token' | 'query_token' | 'none';
  customContentType?: 'json' | 'form';
  customPhoneField?: string;
  customMessageField?: string;
  customSenderField?: string;
  lastTestAt?: string;
  lastTestStatus?: string;
}

export interface UltraMsgProviderConfig {
  apiBaseUrl: string;
  instanceId: string;
  apiToken: string;
  instancePhone: string;
  messageUrl?: string;
  documentUrl?: string;
  imageUrl?: string;
  videoUrl?: string;
  statusUrl?: string;
}

export interface MetaCloudProviderConfig {
  apiBaseUrl: string;
  phoneNumberId: string;
  wabaId?: string;
  apiToken: string;
  instancePhone: string;
  verifyToken?: string;
  messagesUrl?: string;
  mediaUrl?: string;
  statusUrl?: string;
}

export interface CustomWhatsAppProviderConfig {
  providerName: string;
  apiBaseUrl?: string;
  apiToken: string;
  instanceId: string;
  instancePhone: string;
  testUrl?: string;
  sendTextUrl: string;
  sendMediaUrl?: string;
  authType: 'bearer' | 'token_header' | 'x_api_key' | 'body_token' | 'query_token' | 'none';
  authHeaderName?: string;
  contentType: 'json' | 'form';
  phoneField: string;
  textField: string;
  mediaField: string;
  filenameField: string;
  captionField: string;
  extraHeadersJson?: string;
}

export interface OtpConfig {
  enabled: boolean;
  channel: MessagingChannel;
  allowPhoneLogin: boolean;
  codeLength: 4 | 6;
  expiryMinutes: number;
  maxAttempts: number;
  resendCooldownSeconds: number;
  emailSubject?: string;
  messageTemplate: string;
}

export interface WaPilotSettings {
  companyId?: string;
  enabled: boolean;
  provider?: WhatsAppProviderType;
  apiBaseUrl: string;
  apiToken: string;
  instanceId: string;
  instancePhone: string;
  messageUrl?: string;
  documentUrl?: string;
  imageUrl?: string;
  videoUrl?: string;
  statusUrl?: string;
  ultraMsg?: UltraMsgProviderConfig;
  metaCloud?: MetaCloudProviderConfig;
  customApi?: CustomWhatsAppProviderConfig;
  emailConfig?: EmailGatewayConfig;
  smsConfig?: SmsGatewayConfig;
  otpConfig?: OtpConfig;
  docTypeControls?: Partial<Record<WaPilotDocType, DocTypeChannelControl>>;
  defaultCountryCode: string;
  appendCUs: boolean;
  requestTimeout: number;
  webhookKey: string;
  webhookAllowAnySource?: boolean;
  incomingMessagesEnabled: boolean;
  pollMessageStatus: boolean;
  statusPollLimit: number;
  lastConnectionCheckAt?: string;
  lastConnectionStatus?: string;
}

export interface WaPilotNotificationRule {
  id: string;
  companyId?: string;
  enabled: boolean;
  channel?: MessagingChannel;
  ruleName: string;
  documentType: WaPilotDocType;
  event: WaPilotNotificationEvent;
  condition?: string;
  phoneSource: WaPilotPhoneSource;
  phoneFieldname?: string;
  fixedPhone?: string;
  emailSubject?: string;
  messageTemplate: string;
  attachPdf: boolean;
  preventDuplicate: boolean;
  skipIfNoPhone: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface WaPilotMessageLog {
  id: string;
  companyId?: string;
  channel?: MessagingChannel;
  provider?: WhatsAppProviderType;
  emailProvider?: EmailProviderType;
  smsProvider?: SmsProviderType;
  direction: WaPilotDirection;
  messageType: WaPilotMessageType;
  status: WaPilotMessageStatus;
  messageId?: string;
  idempotencyKey?: string;
  chatId?: string;
  phoneNumber: string;
  recipientEmail?: string;
  emailSubject?: string;
  recipientName?: string;
  text: string;
  referenceDocType?: WaPilotDocType | 'otp';
  referenceId?: string;
  referenceName?: string;
  fileName?: string;
  fileUrl?: string;
  requestUrl?: string;
  httpStatusCode?: number;
  requestJson?: string;
  responseJson?: string;
  errorMessage?: string;
  event?: string;
  notificationRuleId?: string;
  notificationRuleName?: string;
  notificationEvent?: WaPilotNotificationEvent;
  instanceId?: string;
  lastStatusCheck?: string;
  retryCount: number;
  createdAt: string;
}

// ----------------------------------------------------
// SYSTEM NOTIFICATIONS & SMART ALERTS (إشعارات وتنبيهات النظام)
// ----------------------------------------------------
export type ErpNotificationCategory =
  | 'finance'
  | 'selling'
  | 'buying'
  | 'stock'
  | 'hr'
  | 'healthcare'
  | 'maintenance'
  | 'projects'
  | 'system';

export type ErpNotificationSeverity = 'info' | 'success' | 'warning' | 'urgent';

export interface ErpNotification {
  id: string;
  companyId?: string;
  titleAr: string;
  titleEn: string;
  messageAr: string;
  messageEn: string;
  category: ErpNotificationCategory;
  severity: ErpNotificationSeverity;
  targetTab?: string;
  targetSubTab?: string;
  moduleKey?: string;
  refNumber?: string;
  createdAt: string;
  readAt?: string;
  dismissed?: boolean;
  isLiveAlert?: boolean;
}

export interface NotificationToastItem {
  id: string;
  notification: ErpNotification;
  expiresAt: number;
}

export interface EmailNotificationTypeFlags {
  alert: boolean;
  assignment: boolean;
  energyPoint: boolean;
  mention: boolean;
  share: boolean;
}

export interface NotificationPreferences {
  enableSystemNotification: boolean;
  openDocuments: string[];
  enableEmailNotifications: boolean;
  emailNotificationTypes: EmailNotificationTypeFlags;
  emailThreadsOnAssignedDocument: boolean;
  eventReminders: boolean;
  enableToasts: boolean;
  enableSound: boolean;
  enableDesktopPush: boolean;
  categories: Record<ErpNotificationCategory, boolean>;
}

// ----------------------------------------------------
// ZATCA E-INVOICING (الفوترة الإلكترونية - هيئة الزكاة والضريبة والجمارك)
// ----------------------------------------------------
export type ZatcaEnvironment = 'sandbox' | 'simulation' | 'production';
export type ZatcaOnboardingStage =
  | 'not_started'
  | 'csr_generated'
  | 'compliance_csid'
  | 'compliance_checked'
  | 'production_csid'
  | 'production_ready';
export type ZatcaInvoiceTypeCode = '388' | '381' | '383'; // Tax Invoice | Credit Note | Debit Note
export type ZatcaSubmissionType = 'standard' | 'simplified'; // 0100000 (B2B Clearance) | 0200000 (B2C Reporting)
export type ZatcaSubmissionStatus =
  | 'NOT_SENT'
  | 'GENERATED'
  | 'CLEARED'
  | 'REPORTED'
  | 'WARNING'
  | 'FAILED'
  | 'SIMULATED';
export type ZatcaTaxCategoryCode = 'S' | 'Z' | 'E' | 'O';

export interface ZatcaValidationMessage {
  type: 'INFO' | 'WARNING' | 'ERROR';
  code: string;
  category: string;
  message: string;
  status?: string;
}

export interface ZatcaCompanyConfig {
  companyId: string;
  enabled: boolean;
  environment: ZatcaEnvironment;
  autoSubmitOnInvoicePost: boolean;
  invoiceTypeCapability: '1100' | '1000' | '0100'; // 1100=Standard+Simplified, 1000=Standard, 0100=Simplified
  // Legal & National Address (ZATCA Phase 2 CSR + Seller Party)
  sellerNameAr: string;
  sellerNameEn: string;
  vatNumber: string; // 15 digits starting & ending with 3
  crn: string; // Commercial Registration Number
  crnScheme: 'CRN' | 'MOM' | 'MLS' | '700' | 'SAG' | 'OTH';
  organizationUnit: string; // Branch Name / EGS Unit
  egsSerialNumber: string; // 1-ERPClick|2-ZATCA|3-<uuid>
  commonName: string;
  businessCategory: string;
  countryCode: string; // SA
  city: string;
  district: string;
  streetName: string;
  buildingNo: string; // 4 digits
  additionalNo: string; // 4 digits (Plot ID)
  postalCode: string; // 5 digits
  defaultTaxCategory: ZatcaTaxCategoryCode;
  taxExemptionReasonCode?: string;
  taxExemptionReason?: string;
  // Chain & Onboarding Progress
  onboardingStage: ZatcaOnboardingStage;
  lastIcv: number;
  lastPih: string; // Base64 SHA-256 of previous invoice XML (or genesis hash)
  csrPem?: string;
  csrBase64?: string;
  lastGeneratedCsrPem?: string;
  lastGeneratedCsrBase64?: string;
  csrGeneratedAt?: string;
  complianceRequestId?: string;
  productionRequestId?: string;
  complianceChecksPassed?: Record<string, boolean>;
  hasServerPrivateKey?: boolean;
  hasComplianceCsid?: boolean;
  hasProductionCsid?: boolean;
  maskedTokenHint?: string;
  lastOnboardedAt?: string;
  updatedAt: string;
}

export interface ZatcaInvoiceRecord {
  id: string;
  companyId: string;
  sourceType: 'sales_invoice' | 'pos_invoice';
  sourceId: string;
  invoiceNumber: string;
  issueDate: string;
  issueTime?: string;
  partyName: string;
  partyTaxNumber?: string;
  clientName?: string;
  clientVatNumber?: string;
  submissionType: ZatcaSubmissionType; // standard B2B vs simplified B2C
  invoiceTypeCode: ZatcaInvoiceTypeCode; // 388 | 381 | 383
  taxCategory?: ZatcaTaxCategoryCode;
  currency: string;
  subtotal: number;
  vatAmount: number;
  grandTotal: number;
  uuid: string;
  icv: number;
  pih: string;
  invoiceHash: string;
  qrBase64: string;
  xmlContent?: string;
  clearedXmlContent?: string;
  status: ZatcaSubmissionStatus;
  environment: ZatcaEnvironment;
  clearanceStatus?: string;
  reportingStatus?: string;
  isSimulationMode?: boolean;
  warningsCount?: number;
  errorsCount?: number;
  validationMessages?: ZatcaValidationMessage[];
  errorMessage?: string;
  lastError?: string;
  submittedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ZatcaLogEntry {
  id: string;
  companyId: string;
  createdAt: string;
  timestamp?: string;
  action:
    | 'generate_csr'
    | 'compliance_csid'
    | 'compliance_check'
    | 'production_csid'
    | 'generate_xml'
    | 'clear_invoice'
    | 'report_invoice'
    | 'save_credentials'
    | 'clearance'
    | 'reporting';
  invoiceId?: string;
  invoiceNumber?: string;
  uuid?: string;
  submissionType?: ZatcaSubmissionType;
  environment: ZatcaEnvironment;
  status: 'success' | 'simulated' | 'warning' | 'error';
  httpStatus?: number;
  endpoint?: string;
  responseSummary?: string;
  errorMessage?: string;
  rawResponse?: string;
  summaryAr?: string;
  summaryEn?: string;
  validationMessages?: ZatcaValidationMessage[];
}






