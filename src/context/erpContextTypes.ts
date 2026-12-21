import {
  Company,
  CompanySettings,
  Branch,
  CostCenter,
  Client,
  ClientGroup,
  Supplier,
  SupplierGroup,
  Invoice,
  DocumentType,
  PurchaseInvoice,
  PurchaseDocumentType,
  InventoryItem,
  ItemGroup,
  ItemUnit,
  PriceListType,
  PriceList,
  ItemPrice,
  Warehouse,
  StockEntry,
  StockReconciliation,
  AccountNode,
  JournalEntry,
  PaymentMethod,
  PaymentEntry,
  Expense,
  CustodyRecord,
  CustodyTransaction,
  Project,
  Employee,
  ActivityLog,
  Language,
  ProjectContract,
  ProjectCertificate,
  CertificatePayment,
  ErpUser,
  UserRole,
  UserPermission,
  UserRoleConfig,
  LayoutMode,
  FixedAsset,
  AssetCategoryMaster,
  CompanyTransactionSummary,
  FiscalYear,
  SystemSettings,
  AttachmentItem,
  HrDepartment,
  WorkShift,
  HrCategory,
  AttendanceRecord,
  HrPenaltyReward,
  EmployeeExpenseClaim,
  HrLeaveRequest,
  SalarySlipRecord,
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
  MedicalDepartment,
  HealthcareServiceUnit,
  HealthcarePractitioner,
  AppointmentType,
  Patient,
  ReceptionBooking,
  ReceptionBookingServiceRow,
  HealthcareUserReceptionConfig,
  BuildDocTypeKey,
  PrintFormat,
  PrintFormatDocType,
  DocTypeCustomization,
  DocTypeFieldOverride,
  DocTypeCustomField,
  CustomReportDefinition,
  BuildScriptRule,
  BuildScriptTrigger,
  CustomTranslationEntry,
  WaPilotSettings,
  WaPilotNotificationRule,
  WaPilotMessageLog,
  WaPilotDocType,
  WaPilotNotificationEvent,
  MessagingChannel,
  EmailGatewayConfig,
  SmsGatewayConfig,
  OtpConfig,
  DocTypeChannelControl,
  BiometricDeviceConfig,
  BiometricSyncSettings,
  BiometricPunchEvent,
  BiometricSyncLog,
  ErpNotification,
  ErpNotificationCategory,
  ErpNotificationSeverity,
  NotificationToastItem,
  NotificationPreferences,
  ZatcaCompanyConfig,
  ZatcaInvoiceRecord,
  ZatcaLogEntry,
  ZatcaSubmissionType,
} from '../types/erp';
import { BuildRuleEvalResult } from '../utils/buildMetadata';
import { DuplicatePolicy, ExcelEntityKey, ExcelPublishResult } from '../utils/excelImportEngine';
import type { PrintableDocData } from '../components/Common/PrintableDocumentView';

export type AccountingSubTab =
  | 'receivables'
  | 'payables'
  | 'treasury'
  | 'custody'
  | 'ledger'
  | 'reports'
  | 'coa'
  | 'journals'
  | 'general_ledger'
  | 'payments'
  | 'payment_methods'
  | 'assets'
  | 'cost_centers'
  | 'companies'
  | 'settings';

export type SellingSubTab =
  | 'quotes'
  | 'orders'
  | 'invoices'
  | 'clients'
  | 'client_groups'
  | 'price_lists'
  | 'reports'
  | 'settings';

export type BuyingSubTab =
  | 'orders'
  | 'invoices'
  | 'suppliers'
  | 'supplier_groups'
  | 'price_lists'
  | 'reports'
  | 'settings';

export type StockSubTab =
  | 'catalog'
  | 'warehouses'
  | 'transfers'
  | 'reconciliation'
  | 'balance'
  | 'price_lists'
  | 'reports'
  | 'settings';

export type HrSubTab =
  | 'directory'
  | 'departments'
  | 'shifts'
  | 'categories'
  | 'attendance'
  | 'penalties'
  | 'expenses'
  | 'leaves'
  | 'reports'
  | 'settings';

export type PayrollSubTab =
  | 'register'
  | 'reports'
  | 'settings';

export type ProjectsSubTab =
  | 'projects'
  | 'tasks'
  | 'task_types'
  | 'contracts'
  | 'certificates'
  | 'reports'
  | 'settings';

export type ManufacturingSubTab =
  | 'work_orders'
  | 'boms'
  | 'workstations'
  | 'job_cards'
  | 'reports'
  | 'settings';

export type CrmSubTab =
  | 'leads'
  | 'opportunities'
  | 'activities'
  | 'campaigns'
  | 'reports'
  | 'settings';

export type MaintenanceSubTab =
  | 'schedules'
  | 'visits'
  | 'issues'
  | 'reports'
  | 'settings';

export type PosSubTab =
  | 'terminal'
  | 'invoices'
  | 'sessions'
  | 'profiles'
  | 'reports';

export type HealthcareSubTab =
  | 'reception'
  | 'patients'
  | 'practitioners'
  | 'services_setup'
  | 'reports'
  | 'settings';

export type BuildSubTab =
  | 'installed_apps'
  | 'print_formats'
  | 'doctypes'
  | 'reports'
  | 'scripts'
  | 'translations'
  | 'display_formatting'
  | 'data_transfer';

export type WaPilotSubTab =
  | 'inbox'
  | 'campaigns'
  | 'otp'
  | 'logs'
  | 'notifications'
  | 'doc_controls'
  | 'settings';

export type AiSubTab = 'assistant' | 'reports' | 'providers';

export type ZatcaSubTab = 'dashboard' | 'invoices' | 'setup' | 'logs' | 'reports';

export interface PendingOtpChallenge {
  userId: string;
  userName: string;
  targetCompanyId: string;
  channel: MessagingChannel;
  target: string;
  maskedTarget: string;
  companyName: string;
  settings: WaPilotSettings;
}

export interface EntityDeleteResult {
  ok: boolean;
  reason?: 'has_transactions' | 'not_found' | 'no_permission';
  linkedCount?: number;
  messageAr?: string;
  messageEn?: string;
}

export type NavTab =
  | 'apps'
  | 'dashboard'
  | 'accounting'
  | 'selling'
  | 'pos'
  | 'buying'
  | 'stock'
  | 'manufacturing'
  | 'crm'
  | 'maintenance'
  | 'projects'
  | 'hr'
  | 'payroll'
  | 'healthcare'
  | 'wa_pilot'
  | 'zatca'
  | 'ai'
  | 'users'
  | 'build'
  | 'settings';

export interface ErpContextType {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  accountingSubTab: AccountingSubTab;
  setAccountingSubTab: (tab: AccountingSubTab) => void;
  sellingSubTab: SellingSubTab;
  setSellingSubTab: (tab: SellingSubTab) => void;
  posSubTab: PosSubTab;
  setPosSubTab: (tab: PosSubTab) => void;
  buyingSubTab: BuyingSubTab;
  setBuyingSubTab: (tab: BuyingSubTab) => void;
  stockSubTab: StockSubTab;
  setStockSubTab: (tab: StockSubTab) => void;
  hrSubTab: HrSubTab;
  setHrSubTab: (tab: HrSubTab) => void;
  payrollSubTab: PayrollSubTab;
  setPayrollSubTab: (tab: PayrollSubTab) => void;
  projectsSubTab: ProjectsSubTab;
  setProjectsSubTab: (tab: ProjectsSubTab) => void;
  manufacturingSubTab: ManufacturingSubTab;
  setManufacturingSubTab: (tab: ManufacturingSubTab) => void;
  crmSubTab: CrmSubTab;
  setCrmSubTab: (tab: CrmSubTab) => void;
  maintenanceSubTab: MaintenanceSubTab;
  setMaintenanceSubTab: (tab: MaintenanceSubTab) => void;
  healthcareSubTab: HealthcareSubTab;
  setHealthcareSubTab: (tab: HealthcareSubTab) => void;
  buildSubTab: BuildSubTab;
  setBuildSubTab: (tab: BuildSubTab) => void;
  waPilotSubTab: WaPilotSubTab;
  setWaPilotSubTab: (tab: WaPilotSubTab) => void;
  aiSubTab: AiSubTab;
  setAiSubTab: (tab: AiSubTab) => void;
  zatcaSubTab: ZatcaSubTab;
  setZatcaSubTab: (tab: ZatcaSubTab) => void;
  focusedPrintFormatId: string | null;
  setFocusedPrintFormatId: (id: string | null) => void;
  openPrintFormatEditor: (docType?: PrintFormatDocType, formatId?: string) => void;
  focusedCompanyId: string | null;
  setFocusedCompanyId: (id: string | null) => void;
  companiesSection: 'companies' | 'branches';
  setCompaniesSection: (sec: 'companies' | 'branches') => void;
  openCompaniesDirectory: (companyId?: string, section?: 'companies' | 'branches') => void;
  layoutMode: LayoutMode;
  setLayoutMode: (mode: LayoutMode, options?: { navigate?: boolean }) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  darkMode: boolean;
  setDarkMode: (val: boolean | ((prev: boolean) => boolean)) => void;
  docTypeFullPage: boolean;
  setDocTypeFullPage: (val: boolean | ((prev: boolean) => boolean)) => void;
  formatCurrency: (amount: number) => string;

  // System Settings
  systemSettings: SystemSettings;
  updateSystemSettings: (newSysSettings: Partial<SystemSettings>) => void;
  resetSystemSettings: () => void;
  installedModules: string[];
  isModuleInstalled: (moduleKey: string) => boolean;
  installAppModule: (moduleKey: string) => void;
  uninstallAppModule: (moduleKey: string) => void;
  resetInstalledAppModules: () => void;

  // Multi-Company
  companies: Company[];
  allowedCompanies: Company[];
  activeCompany: Company;
  activeCompanyId: string;
  switchCompany: (companyId: string, options?: { preserveModal?: boolean }) => void;
  addCompany: (data: {
    code: string;
    abbr?: string;
    parentCompanyId?: string;
    isGroup?: boolean;
    settings: CompanySettings;
    createStarterSetup?: boolean;
    attachments?: AttachmentItem[];
  }) => Company;
  updateCompany: (
    id: string,
    updated: Partial<Omit<Company, 'settings'>> & { settings?: Partial<CompanySettings> }
  ) => void;
  deleteCompany: (id: string) => boolean;
  getCompanyTransactionSummary: (companyId: string) => CompanyTransactionSummary;
  clearCompanyTransactions: (companyId: string) => CompanyTransactionSummary;
  getCompanyAccounts: (companyId: string) => AccountNode[];
  getCompanyCostCenters: (companyId: string) => CostCenter[];
  getCompanyWarehouses: (companyId: string) => Warehouse[];
  getCompanyBranches: (companyId: string) => Branch[];
  getCompanyConnections: (companyId: string) => {
    branches: number;
    accounts: number;
    costCenters: number;
    warehouses: number;
    clients: number;
    suppliers: number;
    invoices: number;
    purchaseInvoices: number;
    stockEntries: number;
    journalEntries: number;
    paymentEntries: number;
    fixedAssets: number;
    employees: number;
    projects: number;
    zatcaInvoices: number;
  };

  // Branches
  allBranches: Branch[];
  branches: Branch[];
  addBranch: (branch: Omit<Branch, 'id' | 'createdAt' | 'companyId'> & { companyId?: string }) => Branch;
  updateBranch: (id: string, updated: Partial<Branch>) => void;
  deleteBranch: (id: string) => boolean;

  // Fiscal Years
  fiscalYears: FiscalYear[];
  allFiscalYears: FiscalYear[];
  addFiscalYear: (fy: Omit<FiscalYear, 'id'>) => FiscalYear;
  updateFiscalYear: (id: string, updated: Partial<FiscalYear>) => void;
  deleteFiscalYear: (id: string) => boolean;
  setDefaultFiscalYear: (id: string, companyId?: string) => void;

  // Settings
  settings: CompanySettings;
  updateSettings: (newSettings: Partial<CompanySettings>) => void;

  // Cost Centers
  costCenters: CostCenter[];
  addCostCenter: (cc: Omit<CostCenter, 'id' | 'createdAt' | 'companyId'>) => CostCenter;
  updateCostCenter: (id: string, updated: Partial<CostCenter>) => void;
  deleteCostCenter: (id: string) => boolean;

  // Selling
  clients: Client[];
  clientGroups: ClientGroup[];
  invoices: Invoice[];
  addClient: (c: Omit<Client, 'id' | 'createdAt' | 'totalBilled' | 'totalPaid' | 'balanceDue'>) => Client;
  updateClient: (id: string, updated: Partial<Client>) => void;
  deleteClient: (id: string) => EntityDeleteResult;
  getClientTransactionsCount: (id: string) => number;
  addClientGroup: (g: Omit<ClientGroup, 'id' | 'createdAt'>) => ClientGroup;
  updateClientGroup: (id: string, updated: Partial<ClientGroup>) => void;
  deleteClientGroup: (id: string) => void;
  addInvoice: (inv: Omit<Invoice, 'id' | 'createdAt'>) => Invoice;
  updateInvoice: (id: string, updated: Partial<Invoice>) => void;
  deleteInvoice: (id: string) => { ok: boolean; reason?: 'has_payments' | 'must_cancel_first' | 'no_permission' };
  cancelInvoice: (id: string, options?: { cancelPayments?: boolean }) => void;
  markInvoicePaid: (
    id: string,
    amount?: number,
    options?: {
      modeOfPayment?: string;
      bankOrCashAccountId?: string;
      referenceNumber?: string;
      remarks?: string;
      date?: string;
    }
  ) => PaymentEntry | undefined;
  convertQuoteToInvoice: (quoteId: string) => Invoice | undefined;
  convertQuoteToSalesOrder: (quoteId: string) => Invoice | undefined;
  convertSalesOrderToInvoice: (orderId: string) => Invoice | undefined;
  previewInvoice: Invoice | null;
  setPreviewInvoice: (inv: Invoice | null) => void;
  invoiceModalOpen: boolean;
  setInvoiceModalOpen: (open: boolean) => void;
  invoiceModalDocType: DocumentType;
  setInvoiceModalDocType: (type: DocumentType) => void;
  openInvoiceModal: (type: DocumentType, editing?: Invoice | null) => void;
  openInvoiceReturn: (originalInvoice: Invoice) => void;
  invoiceReturnTarget: Invoice | null;
  setInvoiceReturnTarget: (inv: Invoice | null) => void;
  editingInvoice: Invoice | null;
  setEditingInvoice: (inv: Invoice | null) => void;

  // Buying
  suppliers: Supplier[];
  supplierGroups: SupplierGroup[];
  purchaseInvoices: PurchaseInvoice[];
  addSupplier: (s: Omit<Supplier, 'id' | 'createdAt' | 'totalPurchased' | 'totalPaid' | 'balanceDue'>) => Supplier;
  updateSupplier: (id: string, updated: Partial<Supplier>) => void;
  deleteSupplier: (id: string) => EntityDeleteResult;
  getSupplierTransactionsCount: (id: string) => number;
  addSupplierGroup: (g: Omit<SupplierGroup, 'id' | 'createdAt'>) => SupplierGroup;
  updateSupplierGroup: (id: string, updated: Partial<SupplierGroup>) => void;
  deleteSupplierGroup: (id: string) => void;
  addPurchaseInvoice: (pinv: Omit<PurchaseInvoice, 'id' | 'createdAt'>) => PurchaseInvoice;
  updatePurchaseInvoice: (id: string, updated: Partial<PurchaseInvoice>) => void;
  deletePurchaseInvoice: (id: string) => { ok: boolean; reason?: 'has_payments' | 'must_cancel_first' | 'no_permission' };
  cancelPurchaseInvoice: (id: string, options?: { cancelPayments?: boolean }) => void;
  markPurchaseInvoicePaid: (
    id: string,
    amount?: number,
    options?: {
      modeOfPayment?: string;
      bankOrCashAccountId?: string;
      referenceNumber?: string;
      remarks?: string;
      date?: string;
    }
  ) => PaymentEntry | undefined;
  convertPurchaseOrderToInvoice: (orderId: string) => PurchaseInvoice | undefined;
  purchaseInvoiceModalOpen: boolean;
  purchaseInvoiceModalDocType: PurchaseDocumentType;
  purchaseInvoicePreselectedSupplierId: string;
  purchaseInvoiceStartAsReturn: boolean;
  purchaseInvoiceReturnTarget: PurchaseInvoice | null;
  editingPurchaseInvoice: PurchaseInvoice | null;
  openPurchaseInvoiceModal: (
    bill: PurchaseInvoice | null,
    options?: {
      docType?: PurchaseDocumentType;
      preselectedSupplierId?: string;
      startAsReturn?: boolean;
      returnAgainst?: PurchaseInvoice;
    }
  ) => void;
  closePurchaseInvoiceModal: () => void;
  focusedBuyingBillId: string | null;
  setFocusedBuyingBillId: (id: string | null) => void;

  // Stock
  inventory: InventoryItem[];
  warehouses: Warehouse[];
  stockEntries: StockEntry[];
  addInventoryItem: (item: Omit<InventoryItem, 'id'>) => InventoryItem;
  updateInventoryItem: (id: string, updated: Partial<InventoryItem>) => void;
  deleteInventoryItem: (id: string) => EntityDeleteResult;
  adjustStock: (id: string, delta: number, warehouseId?: string) => void;
  addStockEntry: (
    entry: Omit<StockEntry, 'id' | 'entryNumber' | 'createdAt' | 'companyId'> & {
      entryNumber?: string;
      companyId?: string;
    }
  ) => StockEntry;
  updateStockEntry: (id: string, updated: Partial<StockEntry>) => void;
  transferStock: (itemId: string, fromWh: string, toWh: string, qty: number) => void;
  deleteStockEntry: (id: string) => void;
  stockReconciliations: StockReconciliation[];
  addStockReconciliation: (
    doc: Omit<StockReconciliation, 'id' | 'reconciliationNumber' | 'createdAt' | 'companyId'> & {
      reconciliationNumber?: string;
      companyId?: string;
    }
  ) => StockReconciliation;
  updateStockReconciliation: (id: string, updated: Partial<StockReconciliation>) => void;
  submitStockReconciliation: (id: string) => void;
  cancelStockReconciliation: (id: string) => void;
  deleteStockReconciliation: (id: string) => { ok: boolean; reason?: 'must_cancel_first' | 'no_permission' };
  addWarehouse: (wh: Omit<Warehouse, 'id'>) => Warehouse;
  updateWarehouse: (id: string, updated: Partial<Warehouse>) => void;
  deleteWarehouse: (id: string) => EntityDeleteResult;
  itemGroups: ItemGroup[];
  addItemGroup: (group: Omit<ItemGroup, 'id' | 'createdAt'>) => ItemGroup;
  updateItemGroup: (id: string, updated: Partial<ItemGroup>) => void;
  deleteItemGroup: (id: string) => void;
  itemUnits: ItemUnit[];
  addItemUnit: (unit: Omit<ItemUnit, 'id' | 'createdAt'>) => ItemUnit;
  updateItemUnit: (id: string, updated: Partial<ItemUnit>) => void;
  deleteItemUnit: (id: string) => void;
  getDefaultItemAccounts: () => {
    incomeAccountId: string;
    incomeAccountName: string;
    expenseAccountId: string;
    expenseAccountName: string;
  };
  priceLists: PriceList[];
  sellingPriceLists: PriceList[];
  buyingPriceLists: PriceList[];
  itemPrices: ItemPrice[];
  addPriceList: (pl: Omit<PriceList, 'id' | 'createdAt'>) => PriceList;
  updatePriceList: (id: string, updated: Partial<PriceList>) => void;
  deletePriceList: (id: string) => void;
  upsertItemPrice: (entry: {
    priceListId: string;
    itemId: string;
    rate: number;
    type?: PriceListType;
    unit?: string;
  }) => ItemPrice | undefined;
  deleteItemPrice: (id: string) => void;
  getItemPriceForList: (itemId: string, type: PriceListType, priceListId?: string) => number | undefined;

  // Accounting
  chartOfAccounts: AccountNode[];
  journalEntries: JournalEntry[];
  paymentMethods: PaymentMethod[];
  paymentEntries: PaymentEntry[];
  expenses: Expense[];
  addPaymentMethod: (pm: Omit<PaymentMethod, 'id' | 'createdAt' | 'companyId'>) => PaymentMethod;
  updatePaymentMethod: (id: string, updated: Partial<PaymentMethod>) => void;
  deletePaymentMethod: (id: string) => boolean;
  getPaymentMethodLabel: (value: string) => string;
  expenseCategoryAccounts: AccountNode[];
  getExpenseCategoryLabel: (value: string) => string;
  addJournalEntry: (entry: Omit<JournalEntry, 'id' | 'createdAt'>) => JournalEntry;
  updateJournalEntry: (id: string, updated: Partial<JournalEntry>) => void;
  confirmJournalEntry: (id: string) => void;
  cancelJournalEntry: (id: string) => void;
  deleteJournalEntry: (id: string) => { ok: boolean; reason?: 'must_cancel_first' | 'no_permission' };
  addPaymentEntry: (
    entry: Omit<PaymentEntry, 'id' | 'createdAt'>,
    options?: { skipPartySync?: boolean }
  ) => PaymentEntry;
  updatePaymentEntry: (id: string, updated: Partial<PaymentEntry>) => void;
  confirmPaymentEntry: (id: string) => void;
  deletePaymentEntry: (id: string) => { ok: boolean; reason?: 'must_cancel_first' | 'no_permission' };
  focusedPaymentId: string | null;
  setFocusedPaymentId: (id: string | null) => void;
  openPaymentVoucher: (paymentIdOrEntry: string | PaymentEntry) => void;
  addAccountNode: (node: Omit<AccountNode, 'id' | 'balance'>) => AccountNode;
  updateAccountNode: (id: string, updated: Partial<AccountNode>) => void;
  deleteAccountNode: (id: string) => boolean;
  addExpense: (exp: Omit<Expense, 'id' | 'createdAt'>) => Expense;
  updateExpense: (id: string, updated: Partial<Expense>) => void;
  deleteExpense: (id: string) => void;

  // Custody / Petty Cash (العهدة)
  custodies: CustodyRecord[];
  addCustody: (
    custody: Omit<CustodyRecord, 'id' | 'createdAt' | 'companyId' | 'transactions' | 'status'> & {
      initialAmount?: number;
      initialDescription?: string;
      initialRef?: string;
      autoConfirm?: boolean;
    }
  ) => CustodyRecord;
  updateCustody: (id: string, updated: Partial<CustodyRecord>) => void;
  returnAssetCustody: (custodyId: string, returnedDate?: string, returnedNotes?: string) => void;
  deleteCustody: (id: string) => { ok: boolean; reason?: 'has_confirmed_tx' | 'no_permission' };
  addCustodyTransaction: (
    custodyId: string,
    tx: Omit<CustodyTransaction, 'id' | 'custodyId' | 'createdAt' | 'companyId'>
  ) => CustodyTransaction | null;
  updateCustodyTransaction: (
    custodyId: string,
    txId: string,
    updated: Partial<CustodyTransaction>
  ) => void;
  confirmCustodyTransaction: (custodyId: string, txId: string) => void;
  cancelCustodyTransaction: (custodyId: string, txId: string) => void;
  deleteCustodyTransaction: (custodyId: string, txId: string) => void;
  ensureCustodyAccount: () => AccountNode;

  // Fixed Assets
  fixedAssets: FixedAsset[];
  addFixedAsset: (
    asset: Omit<FixedAsset, 'id' | 'createdAt' | 'companyId'>,
    options?: { syncAccountBalance?: boolean }
  ) => FixedAsset;
  updateFixedAsset: (id: string, updated: Partial<FixedAsset>) => void;
  deleteFixedAsset: (id: string) => EntityDeleteResult;
  assetCategories: AssetCategoryMaster[];
  addAssetCategory: (
    cat: Omit<AssetCategoryMaster, 'id' | 'createdAt' | 'companyId'> & { companyId?: string }
  ) => AssetCategoryMaster;
  updateAssetCategory: (id: string, updated: Partial<AssetCategoryMaster>) => void;
  deleteAssetCategory: (id: string) => void;
  getAssetCategoryLabel: (val?: string) => string;

  // HR & Payroll
  employees: Employee[];
  addEmployee: (emp: Omit<Employee, 'id'>) => Employee;
  updateEmployee: (id: string, updated: Partial<Employee>) => void;
  deleteEmployee: (id: string) => EntityDeleteResult;
  getEmployeeTransactionsCount: (id: string) => number;
  setEmployeeAttendance: (empId: string, status: Employee['todayStatus']) => void;
  hrDepartments: HrDepartment[];
  addHrDepartment: (dept: Omit<HrDepartment, 'id' | 'createdAt'>) => HrDepartment;
  updateHrDepartment: (id: string, updated: Partial<HrDepartment>) => void;
  deleteHrDepartment: (id: string) => void;
  hrShifts: WorkShift[];
  addHrShift: (shift: Omit<WorkShift, 'id' | 'createdAt'>) => WorkShift;
  updateHrShift: (id: string, updated: Partial<WorkShift>) => void;
  deleteHrShift: (id: string) => void;
  hrCategories: HrCategory[];
  addHrCategory: (cat: Omit<HrCategory, 'id' | 'createdAt'>) => HrCategory;
  updateHrCategory: (id: string, updated: Partial<HrCategory>) => void;
  deleteHrCategory: (id: string) => void;
  getHrCategoryLabel: (idOrKey: string, isAr?: boolean) => string;
  attendanceRecords: AttendanceRecord[];
  upsertAttendanceRecord: (rec: Omit<AttendanceRecord, 'id' | 'createdAt'>) => AttendanceRecord;
  bulkMarkAttendance: (
    date: string,
    records: Array<Omit<AttendanceRecord, 'id' | 'createdAt' | 'date'>>
  ) => void;
  deleteAttendanceRecord: (id: string) => void;
  biometricDevices: BiometricDeviceConfig[];
  addBiometricDevice: (
    device: Omit<BiometricDeviceConfig, 'id' | 'createdAt' | 'companyId'> & {
      companyId?: string;
      credential?: string;
    }
  ) => BiometricDeviceConfig;
  updateBiometricDevice: (
    id: string,
    updated: Partial<BiometricDeviceConfig> & { credential?: string }
  ) => void;
  deleteBiometricDevice: (id: string) => void;
  setPrimaryBiometricDevice: (id: string) => void;
  biometricSettings: BiometricSyncSettings;
  updateBiometricSettings: (updated: Partial<BiometricSyncSettings>) => void;
  biometricSyncLogs: BiometricSyncLog[];
  clearBiometricSyncLogs: () => void;
  isBiometricSyncing: boolean;
  syncBiometricDevicesNow: (options?: {
    deviceId?: string;
    fromDate?: string;
    toDate?: string;
    trigger?: 'manual' | 'auto';
  }) => Promise<{ ok: boolean; punchesCount: number; updatedCount: number; unmatchedPins: string[]; message: string }>;
  importBiometricPunches: (
    punches: BiometricPunchEvent[],
    meta: { deviceName: string; trigger: 'file_import' | 'adms_push'; branchName?: string }
  ) => { punchesCount: number; updatedCount: number; unmatchedPins: string[]; message: string };
  hrPenaltiesRewards: HrPenaltyReward[];
  addHrPenaltyReward: (item: Omit<HrPenaltyReward, 'id' | 'createdAt'>) => HrPenaltyReward;
  updateHrPenaltyReward: (id: string, updated: Partial<HrPenaltyReward>) => void;
  deleteHrPenaltyReward: (id: string) => void;
  employeeExpenseClaims: EmployeeExpenseClaim[];
  addEmployeeExpenseClaim: (item: Omit<EmployeeExpenseClaim, 'id' | 'createdAt'>) => EmployeeExpenseClaim;
  updateEmployeeExpenseClaim: (id: string, updated: Partial<EmployeeExpenseClaim>) => void;
  deleteEmployeeExpenseClaim: (id: string) => void;
  hrLeaveRequests: HrLeaveRequest[];
  addHrLeaveRequest: (item: Omit<HrLeaveRequest, 'id' | 'createdAt'>) => HrLeaveRequest;
  updateHrLeaveRequest: (id: string, updated: Partial<HrLeaveRequest>) => void;
  deleteHrLeaveRequest: (id: string) => void;
  salarySlips: SalarySlipRecord[];
  upsertSalarySlip: (slip: SalarySlipRecord) => SalarySlipRecord;
  upsertManySalarySlips: (slips: SalarySlipRecord[]) => void;
  deleteSalarySlip: (id: string) => void;
  markSalarySlipsPosted: (slipIds: string[], journalEntryId: string) => void;

  // Projects & Contracts
  projects: Project[];
  addProject: (proj: Omit<Project, 'id'>) => Project;
  updateProject: (id: string, updated: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  toggleTask: (projectId: string, taskId: string) => void;
  projectTasks: ProjectTask[];
  addProjectTask: (task: Omit<ProjectTask, 'id' | 'createdAt'>) => ProjectTask;
  updateProjectTask: (id: string, updated: Partial<ProjectTask>) => void;
  deleteProjectTask: (id: string) => void;
  taskTypes: TaskTypeMaster[];
  addTaskType: (item: Omit<TaskTypeMaster, 'id' | 'createdAt'>) => TaskTypeMaster;
  updateTaskType: (id: string, updated: Partial<TaskTypeMaster>) => void;
  deleteTaskType: (id: string) => void;
  resolveTaskType: (val?: string) => TaskTypeMaster | undefined;
  getTaskTypeLabel: (val?: string, fallback?: string) => string;
  contracts: ProjectContract[];
  addContract: (c: Omit<ProjectContract, 'id' | 'createdAt'>) => ProjectContract;
  updateContract: (id: string, updated: Partial<ProjectContract>) => void;
  deleteContract: (id: string) => void;
  certificates: ProjectCertificate[];
  addCertificate: (cert: Omit<ProjectCertificate, 'id' | 'createdAt'>) => ProjectCertificate;
  updateCertificate: (id: string, updated: Partial<ProjectCertificate>) => void;
  deleteCertificate: (id: string) => void;
  addCertificatePayment: (certificateId: string, payment: Omit<CertificatePayment, 'id'>) => void;

  // Manufacturing
  boms: BillOfMaterials[];
  addBom: (bom: Omit<BillOfMaterials, 'id' | 'createdAt'>) => BillOfMaterials;
  updateBom: (id: string, updated: Partial<BillOfMaterials>) => void;
  deleteBom: (id: string) => void;
  workOrders: WorkOrder[];
  addWorkOrder: (wo: Omit<WorkOrder, 'id' | 'createdAt'>) => WorkOrder;
  updateWorkOrder: (id: string, updated: Partial<WorkOrder>) => void;
  deleteWorkOrder: (id: string) => void;
  checkWorkOrderMaterials: (params: {
    bomId?: string;
    qty: number;
    sourceWarehouseId?: string;
  }) => {
    ok: boolean;
    sourceWhId: string;
    sourceWhName: string;
    shortages: {
      itemId?: string;
      itemName: string;
      requiredQty: number;
      availableQty: number;
      shortageQty: number;
      unit: string;
      missingFromInventory?: boolean;
    }[];
    errorAr?: string;
    errorEn?: string;
  };
  transferWorkOrderMaterials: (id: string) => {
    ok: boolean;
    errorAr?: string;
    errorEn?: string;
    shortages?: {
      itemId?: string;
      itemName: string;
      requiredQty: number;
      availableQty: number;
      shortageQty: number;
      unit: string;
      missingFromInventory?: boolean;
    }[];
  };
  startWorkOrder: (id: string) => {
    ok: boolean;
    errorAr?: string;
    errorEn?: string;
    shortages?: {
      itemId?: string;
      itemName: string;
      requiredQty: number;
      availableQty: number;
      shortageQty: number;
      unit: string;
      missingFromInventory?: boolean;
    }[];
  };
  completeWorkOrder: (id: string, produceQty?: number) => {
    ok: boolean;
    errorAr?: string;
    errorEn?: string;
    shortages?: {
      itemId?: string;
      itemName: string;
      requiredQty: number;
      availableQty: number;
      shortageQty: number;
      unit: string;
      missingFromInventory?: boolean;
    }[];
  };
  cancelWorkOrder: (id: string) => void;
  workstations: Workstation[];
  addWorkstation: (ws: Omit<Workstation, 'id' | 'createdAt'>) => Workstation;
  updateWorkstation: (id: string, updated: Partial<Workstation>) => void;
  deleteWorkstation: (id: string) => void;
  jobCards: JobCard[];
  addJobCard: (jc: Omit<JobCard, 'id' | 'createdAt'>) => JobCard;
  updateJobCard: (id: string, updated: Partial<JobCard>) => void;
  deleteJobCard: (id: string) => void;

  // CRM
  crmLeads: CrmLead[];
  addCrmLead: (lead: Omit<CrmLead, 'id' | 'createdAt'>) => CrmLead;
  updateCrmLead: (id: string, updated: Partial<CrmLead>) => void;
  deleteCrmLead: (id: string) => void;
  convertLeadToClient: (leadId: string) => Client | null;
  crmOpportunities: CrmOpportunity[];
  addCrmOpportunity: (opp: Omit<CrmOpportunity, 'id' | 'createdAt'>) => CrmOpportunity;
  updateCrmOpportunity: (id: string, updated: Partial<CrmOpportunity>) => void;
  deleteCrmOpportunity: (id: string) => void;
  crmActivities: CrmActivity[];
  addCrmActivity: (act: Omit<CrmActivity, 'id' | 'createdAt'>) => CrmActivity;
  updateCrmActivity: (id: string, updated: Partial<CrmActivity>) => void;
  deleteCrmActivity: (id: string) => void;
  crmCampaigns: CrmCampaign[];
  addCrmCampaign: (camp: Omit<CrmCampaign, 'id' | 'createdAt'>) => CrmCampaign;
  updateCrmCampaign: (id: string, updated: Partial<CrmCampaign>) => void;
  deleteCrmCampaign: (id: string) => void;

  // Maintenance
  maintenanceSchedules: MaintenanceSchedule[];
  addMaintenanceSchedule: (sch: Omit<MaintenanceSchedule, 'id' | 'createdAt'>) => MaintenanceSchedule;
  updateMaintenanceSchedule: (id: string, updated: Partial<MaintenanceSchedule>) => void;
  deleteMaintenanceSchedule: (id: string) => void;
  maintenanceVisits: MaintenanceVisit[];
  addMaintenanceVisit: (visit: Omit<MaintenanceVisit, 'id' | 'createdAt'>) => MaintenanceVisit;
  updateMaintenanceVisit: (id: string, updated: Partial<MaintenanceVisit>) => void;
  deleteMaintenanceVisit: (id: string) => void;
  maintenanceIssues: MaintenanceIssue[];
  addMaintenanceIssue: (issue: Omit<MaintenanceIssue, 'id' | 'createdAt'>) => MaintenanceIssue;
  updateMaintenanceIssue: (id: string, updated: Partial<MaintenanceIssue>) => void;
  deleteMaintenanceIssue: (id: string) => void;

  // Point of Sale / POS
  allPosProfiles: PosProfile[];
  posProfiles: PosProfile[];
  addPosProfile: (profile: Omit<PosProfile, 'id' | 'createdAt'>) => PosProfile;
  updatePosProfile: (id: string, updated: Partial<PosProfile>) => void;
  deletePosProfile: (id: string) => void;
  posSessions: PosSession[];
  openPosSession: (data: {
    posProfileId: string;
    openingCash: number;
    notes?: string;
  }) => PosSession;
  closePosSession: (sessionId: string, countedCash: number, notes?: string) => void;
  deletePosSession: (id: string) => void;
  posInvoices: PosInvoice[];
  submitPosSale: (
    data: Omit<PosInvoice, 'id' | 'posInvoiceNo' | 'createdAt'>,
    options?: { replaceHeldId?: string }
  ) => PosInvoice;
  updatePosInvoice: (id: string, updated: Partial<PosInvoice>) => void;
  createPosReturn: (
    originalPosInvoiceId: string,
    reasonOrOptions?:
      | string
      | {
          reason?: string;
          items?: { id?: string; productId: string; quantity: number }[];
          paymentMethodId?: string;
        }
  ) => PosInvoice | null;
  deletePosInvoice: (id: string) => void;

  // Healthcare & Reception
  medicalDepartments: MedicalDepartment[];
  addMedicalDepartment: (data: Omit<MedicalDepartment, 'id' | 'companyId'>) => MedicalDepartment;
  updateMedicalDepartment: (id: string, updated: Partial<MedicalDepartment>) => void;
  deleteMedicalDepartment: (id: string) => void;
  healthcareServiceUnits: HealthcareServiceUnit[];
  addHealthcareServiceUnit: (data: Omit<HealthcareServiceUnit, 'id' | 'companyId'>) => HealthcareServiceUnit;
  updateHealthcareServiceUnit: (id: string, updated: Partial<HealthcareServiceUnit>) => void;
  deleteHealthcareServiceUnit: (id: string) => void;
  healthcarePractitioners: HealthcarePractitioner[];
  addHealthcarePractitioner: (data: Omit<HealthcarePractitioner, 'id' | 'companyId'>) => HealthcarePractitioner;
  updateHealthcarePractitioner: (id: string, updated: Partial<HealthcarePractitioner>) => void;
  deleteHealthcarePractitioner: (id: string) => void;
  appointmentTypes: AppointmentType[];
  addAppointmentType: (data: Omit<AppointmentType, 'id' | 'companyId'>) => AppointmentType;
  updateAppointmentType: (id: string, updated: Partial<AppointmentType>) => void;
  deleteAppointmentType: (id: string) => void;
  patients: Patient[];
  addPatient: (
    data: Omit<Patient, 'id' | 'companyId' | 'patientCode' | 'customerId' | 'createdAt'>
  ) => { ok: boolean; patient?: Patient; error?: string };
  updatePatient: (id: string, updated: Partial<Patient>) => { ok: boolean; error?: string };
  deletePatient: (id: string) => void;
  receptionBookings: ReceptionBooking[];
  createReceptionBooking: (
    data: Omit<
      ReceptionBooking,
      | 'id'
      | 'companyId'
      | 'bookingNumber'
      | 'queueNumber'
      | 'status'
      | 'paidAmount'
      | 'outstandingAmount'
      | 'invoiced'
      | 'paymentHistory'
      | 'createdAt'
    > & { initialPaymentAmount?: number }
  ) => { ok: boolean; booking?: ReceptionBooking; error?: string };
  collectReceptionPayment: (
    bookingId: string,
    payment: { amount: number; modeOfPayment: string; cashAccountId: string }
  ) => { ok: boolean; error?: string };
  reopenReceptionBookingForAmendment: (bookingId: string) => { ok: boolean; error?: string };
  saveAmendedReceptionBooking: (
    bookingId: string,
    updated: {
      appointmentFor: ReceptionBooking['appointmentFor'];
      serviceUnitId?: string;
      serviceUnitName?: string;
      departmentId?: string;
      departmentName?: string;
      practitionerId: string;
      practitionerName: string;
      bookingDate: string;
      bookingTime: string;
      services: ReceptionBookingServiceRow[];
      totalDuration: number;
      staffDiscountPercent: number;
      total: number;
      notes?: string;
    }
  ) => { ok: boolean; booking?: ReceptionBooking; error?: string };
  cancelReceptionBooking: (bookingId: string, reason: string) => { ok: boolean; error?: string };
  refundReceptionBookingPayment: (
    bookingId: string,
    amount: number,
    reason: string
  ) => { ok: boolean; error?: string };
  deleteReceptionBooking: (bookingId: string) => void;
  userReceptionConfigs: HealthcareUserReceptionConfig[];
  getUserReceptionConfig: (userId?: string) => HealthcareUserReceptionConfig | undefined;
  saveUserReceptionConfig: (config: Omit<HealthcareUserReceptionConfig, 'id'>) => void;
  seedHealthcareDemoData: () => void;

  // Users & Access Control
  users: ErpUser[];
  roles: UserRoleConfig[];
  addUser: (u: Omit<ErpUser, 'id' | 'createdAt'>) => ErpUser | null;
  updateUser: (id: string, updated: Partial<ErpUser>) => void;
  deleteUser: (id: string) => void;
  addRole: (
    data: Omit<UserRoleConfig, 'permissions' | 'isSystem' | 'role'> & {
      role?: string;
      baseRoleToClone?: UserRole;
      permissions?: Record<string, UserPermission>;
    }
  ) => UserRoleConfig;
  updateRole: (roleKey: UserRole, updated: Partial<UserRoleConfig>) => void;
  deleteRole: (roleKey: UserRole) => boolean;
  updateRolePermissions: (role: UserRole, permissions: Record<string, UserPermission>) => void;
  resetRolePermissions: (role?: UserRole) => void;
  currentUser: ErpUser;
  setCurrentUser: (u: ErpUser) => void;
  currentUserPermissions: Record<string, UserPermission>;
  hasPermission: (moduleKey: string, action?: keyof UserPermission) => boolean;
  isModuleEnabledForCompany: (moduleKey: string) => boolean;
  isAuthenticated: boolean;
  login: (
    identifier: string,
    password: string,
    options?: { mode?: 'auto' | 'account' | 'phone' }
  ) => {
    success: boolean;
    error?: string;
    user?: ErpUser;
    requiresOtp?: boolean;
    pendingOtp?: PendingOtpChallenge;
  };
  sendLoginOtp: (pendingOtp: PendingOtpChallenge) => Promise<{
    ok: boolean;
    challengeId?: string;
    maskedTarget?: string;
    expiresInSeconds?: number;
    resendCooldownSeconds?: number;
    retryAfterSeconds?: number;
    error?: string;
  }>;
  verifyLoginOtp: (
    pendingOtp: PendingOtpChallenge,
    challengeId: string,
    code: string
  ) => Promise<{
    success: boolean;
    user?: ErpUser;
    error?: string;
    expired?: boolean;
    attemptsLeft?: number;
    exhausted?: boolean;
  }>;
  logout: () => void;
  selectedUserProfileId: string | null;
  setSelectedUserProfileId: (id: string | null) => void;
  userProfileTab: 'info' | 'permissions' | 'notifications' | 'activity';
  setUserProfileTab: (tab: 'info' | 'permissions' | 'notifications' | 'activity') => void;
  openUserProfile: (userId: string, tab?: 'info' | 'permissions' | 'notifications' | 'activity') => void;

  // Build Studio & Customization
  printFormats: PrintFormat[];
  addPrintFormat: (pf: Omit<PrintFormat, 'id' | 'createdAt' | 'companyId'>) => PrintFormat;
  updatePrintFormat: (id: string, updated: Partial<PrintFormat>) => void;
  duplicatePrintFormat: (id: string, customNameAr?: string, customNameEn?: string) => PrintFormat | undefined;
  deletePrintFormat: (id: string) => boolean;
  setDefaultPrintFormat: (id: string) => void;
  getDefaultPrintFormat: (docType: PrintFormatDocType) => PrintFormat | undefined;
  resetSystemPrintFormat: (docType: PrintFormatDocType) => void;
  doctypeCustomizations: DocTypeCustomization[];
  getDocTypeConfig: (docType: BuildDocTypeKey) => DocTypeCustomization;
  upsertDocTypeStandardOverride: (docType: BuildDocTypeKey, fieldKey: string, override: DocTypeFieldOverride) => void;
  addDocTypeCustomField: (docType: BuildDocTypeKey, field: Omit<DocTypeCustomField, 'id'>) => DocTypeCustomField;
  updateDocTypeCustomField: (docType: BuildDocTypeKey, fieldId: string, updated: Partial<DocTypeCustomField>) => void;
  deleteDocTypeCustomField: (docType: BuildDocTypeKey, fieldId: string) => void;
  updateDocTypeSectionTitle: (docType: BuildDocTypeKey, titleAr: string, titleEn?: string) => void;
  customReports: CustomReportDefinition[];
  addCustomReport: (rep: Omit<CustomReportDefinition, 'id' | 'createdAt' | 'companyId'>) => CustomReportDefinition;
  updateCustomReport: (id: string, updated: Partial<CustomReportDefinition>) => void;
  deleteCustomReport: (id: string) => void;
  buildScripts: BuildScriptRule[];
  addBuildScript: (rule: Omit<BuildScriptRule, 'id' | 'createdAt' | 'companyId'>) => BuildScriptRule;
  updateBuildScript: (id: string, updated: Partial<BuildScriptRule>) => void;
  deleteBuildScript: (id: string) => void;
  evaluateBuildRules: (
    trigger: BuildScriptTrigger,
    docType: BuildDocTypeKey,
    docData: Record<string, unknown>
  ) => BuildRuleEvalResult;
  customTranslations: CustomTranslationEntry[];
  upsertCustomTranslation: (entry: CustomTranslationEntry) => void;
  addManualTranslation: (entry: Omit<CustomTranslationEntry, 'id' | 'isCustom' | 'updatedAt'>) => CustomTranslationEntry;
  deleteCustomTranslation: (id: string) => void;
  resetCustomTranslation: (id: string) => void;
  resetAllCustomTranslations: () => void;
  importCustomTranslations: (entries: CustomTranslationEntry[]) => void;
  exportBuildBundleJSON: () => void;
  importBuildBundleJSON: (jsonString: string) => boolean;

  // WhatsApp / WA Pilot
  waPilotSettings: WaPilotSettings;
  updateWaPilotSettings: (updated: Partial<WaPilotSettings>) => void;
  waPilotRules: WaPilotNotificationRule[];
  addWaPilotRule: (rule: Omit<WaPilotNotificationRule, 'id' | 'createdAt' | 'companyId'>) => WaPilotNotificationRule;
  updateWaPilotRule: (id: string, updated: Partial<WaPilotNotificationRule>) => void;
  deleteWaPilotRule: (id: string) => void;
  waPilotLogs: WaPilotMessageLog[];
  deleteWaPilotLog: (id: string) => void;
  clearWaPilotLogs: () => void;
  waPilotSendModal: {
    open: boolean;
    defaultChannel?: MessagingChannel;
    docType?: WaPilotDocType;
    docData?: Record<string, unknown>;
    printableDoc?: PrintableDocData;
    printFormatId?: string;
    customFieldDefs?: DocTypeCustomField[];
    referenceId?: string;
    referenceName?: string;
    defaultPhone?: string;
    defaultEmail?: string;
    defaultRecipientName?: string;
    defaultMessage?: string;
    printableElementId?: string;
    pdfPaperSize?: 'A4' | 'A5' | 'Letter' | 'Thermal80';
  } | null;
  openWaPilotSendModal: (payload: {
    defaultChannel?: MessagingChannel;
    docType?: WaPilotDocType;
    docData?: Record<string, unknown>;
    printableDoc?: PrintableDocData;
    printFormatId?: string;
    customFieldDefs?: DocTypeCustomField[];
    referenceId?: string;
    referenceName?: string;
    defaultPhone?: string;
    defaultEmail?: string;
    defaultRecipientName?: string;
    defaultMessage?: string;
    printableElementId?: string;
    pdfPaperSize?: 'A4' | 'A5' | 'Letter' | 'Thermal80';
  }) => void;
  closeWaPilotSendModal: () => void;
  testWaPilotConnection: (override?: Partial<WaPilotSettings>) => Promise<{ success: boolean; error?: string; instancePhone?: string; instance?: unknown }>;
  getWaPilotInstanceStatus: () => Promise<{ success: boolean; error?: string; statusPayload?: unknown }>;
  sendWaPilotMessage: (params: {
    phone: string;
    recipientName?: string;
    message: string;
    mediaType?: 'text' | 'image' | 'file' | 'video';
    fileBase64?: string;
    fileName?: string;
    mimeType?: string;
    referenceDocType?: WaPilotDocType;
    referenceId?: string;
    referenceName?: string;
    notificationRuleId?: string;
    notificationRuleName?: string;
    notificationEvent?: WaPilotNotificationEvent;
  }) => Promise<{ ok: boolean; log: WaPilotMessageLog; error?: string }>;
  refreshWaPilotLogStatus: (logId: string) => Promise<{ ok: boolean; status?: string; error?: string }>;
  syncAllWaPilotPendingStatuses: () => Promise<number>;
  retryWaPilotMessage: (logId: string) => Promise<{ ok: boolean; error?: string }>;
  syncWaPilotIncomingEvents: () => Promise<number>;
  updateEmailConfig: (updated: Partial<EmailGatewayConfig>) => void;
  updateSmsConfig: (updated: Partial<SmsGatewayConfig>) => void;
  updateOtpConfig: (updated: Partial<OtpConfig>) => void;
  updateDocTypeControl: (docType: WaPilotDocType, patch: Partial<DocTypeChannelControl>) => void;
  recordOtpLog: (params: {
    channel: MessagingChannel;
    target: string;
    recipientName?: string;
    ok: boolean;
    messageId?: string;
    httpStatus?: number;
    requestUrl?: string;
    errorMessage?: string;
    purpose?: 'login' | 'test';
  }) => void;
  testEmailConnection: (override?: Partial<EmailGatewayConfig>) => Promise<{ success: boolean; error?: string; info?: unknown }>;
  sendEmailMessage: (params: {
    to: string;
    recipientName?: string;
    subject: string;
    text: string;
    fileBase64?: string;
    fileName?: string;
    mimeType?: string;
    referenceDocType?: WaPilotDocType;
    referenceId?: string;
    referenceName?: string;
    notificationRuleId?: string;
    notificationRuleName?: string;
    notificationEvent?: WaPilotNotificationEvent;
  }) => Promise<{ ok: boolean; log: WaPilotMessageLog; error?: string }>;
  testSmsConnection: (override?: Partial<SmsGatewayConfig>) => Promise<{ success: boolean; error?: string; info?: unknown }>;
  getSmsStatus: () => Promise<{ success: boolean; error?: string; statusPayload?: unknown }>;
  sendSmsMessage: (params: {
    phone: string;
    recipientName?: string;
    message: string;
    referenceDocType?: WaPilotDocType;
    referenceId?: string;
    referenceName?: string;
    notificationRuleId?: string;
    notificationRuleName?: string;
    notificationEvent?: WaPilotNotificationEvent;
  }) => Promise<{ ok: boolean; log: WaPilotMessageLog; error?: string }>;

  // ZATCA E-Invoicing
  allZatcaConfigs: Record<string, ZatcaCompanyConfig>;
  allZatcaInvoices: ZatcaInvoiceRecord[];
  allZatcaLogs: ZatcaLogEntry[];
  allInvoices: Invoice[];
  allPosInvoices: PosInvoice[];
  allClients: Client[];
  zatcaConfig: ZatcaCompanyConfig;
  zatcaInvoices: ZatcaInvoiceRecord[];
  zatcaLogs: ZatcaLogEntry[];
  isZatcaBusy: boolean;
  getZatcaConfigForCompany: (companyId: string, settingsOverride?: CompanySettings) => ZatcaCompanyConfig;
  updateZatcaConfig: (patch: Partial<ZatcaCompanyConfig>, companyId?: string) => void;
  refreshZatcaServerStatus: (companyId?: string) => Promise<void>;
  saveZatcaCredentials: (
    creds: {
      privateKeyPem?: string;
      complianceToken?: string;
      complianceSecret?: string;
      complianceRequestId?: string;
      productionToken?: string;
      productionSecret?: string;
      productionRequestId?: string;
    },
    companyId?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  generateZatcaCsr: (companyId?: string) => Promise<{ ok: boolean; csrPem?: string; error?: string }>;
  requestZatcaComplianceCsid: (
    otp: string,
    simulateOffline?: boolean,
    companyId?: string
  ) => Promise<{ ok: boolean; simulated?: boolean; error?: string; requestID?: string }>;
  runZatcaComplianceCheck: (
    checkKind: string,
    simulateOffline?: boolean,
    companyId?: string
  ) => Promise<{ ok: boolean; status?: string; error?: string }>;
  requestZatcaProductionCsid: (
    simulateOffline?: boolean,
    companyId?: string
  ) => Promise<{ ok: boolean; simulated?: boolean; error?: string; requestID?: string }>;
  generateZatcaInvoiceXml: (
    sourceType: 'sales_invoice' | 'pos_invoice',
    sourceId: string,
    submissionTypeOverride?: ZatcaSubmissionType
  ) => Promise<{ ok: boolean; record?: ZatcaInvoiceRecord; error?: string }>;
  submitInvoiceToZatca: (
    sourceType: 'sales_invoice' | 'pos_invoice',
    sourceId: string,
    options?: { simulateOffline?: boolean; submissionTypeOverride?: ZatcaSubmissionType }
  ) => Promise<{ ok: boolean; record?: ZatcaInvoiceRecord; error?: string }>;
  batchSubmitToZatca: (
    items: { sourceType: 'sales_invoice' | 'pos_invoice'; sourceId: string }[],
    simulateOffline?: boolean
  ) => Promise<{ submitted: number; failed: number }>;
  clearZatcaLogs: (companyId?: string) => void;

  // System Notifications & Live Alerts
  notifications: ErpNotification[];
  unreadNotificationsCount: number;
  activeToasts: NotificationToastItem[];
  notificationPrefs: NotificationPreferences;
  notifyEvent: (params: {
    titleAr: string;
    titleEn?: string;
    messageAr: string;
    messageEn?: string;
    category: ErpNotificationCategory;
    severity?: ErpNotificationSeverity;
    targetTab?: NavTab;
    targetSubTab?: string;
    moduleKey?: string;
    refNumber?: string;
    companyId?: string;
    silent?: boolean;
  }) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  dismissNotification: (id: string) => void;
  clearReadNotifications: () => void;
  dismissToast: (toastId: string) => void;
  updateNotificationPrefs: (
    patch: Partial<NotificationPreferences> | ((prev: NotificationPreferences) => NotificationPreferences)
  ) => void;
  navigateFromNotification: (notification: ErpNotification) => void;

  // Utilities
  activityLogs: ActivityLog[];
  loadPreset: (
    type:
      | 'integrated'
      | 'financial'
      | 'healthcare'
      | 'contracting'
      | 'trading'
      | 'manufacturing'
      | 'services'
      | 'tech'
      | 'clinic'
  ) => void;
  resetToSampleData: () => void;
  startFreshSystem: () => void;
  exportDataJSON: () => void;
  getBackupDataJSON: () => string;
  importDataJSON: (jsonString: string) => boolean;
  publishExcelImport: (
    entityKey: ExcelEntityKey,
    rows: Record<string, unknown>[],
    options?: { duplicatePolicy?: DuplicatePolicy }
  ) => ExcelPublishResult;

  // Computed Business Statistics
  stats: {
    totalRevenue: number;
    totalCollected: number;
    outstandingReceivables: number;
    totalPurchases: number;
    totalPurchasesPaid: number;
    outstandingPayables: number;
    totalExpenses: number;
    netProfit: number;
    stockValuation: number;
    lowStockCount: number;
    activeProjectsCount: number;
  };
}
