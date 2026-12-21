import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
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
  InvoiceStatus,
  DocumentType,
  InvoiceItem,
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
  StockEntryItemLine,
  StockReconciliation,
  AccountNode,
  AccountRootType,
  JournalEntry,
  JournalEntryLine,
  PaymentMethod,
  PaymentEntry,
  Expense,
  CustodyRecord,
  CustodyTransaction,
  CustodyStatus,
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
  AssetCategory,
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
  BomItemLine,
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
  PosInvoiceItem,
  PosPaymentSplit,
  MedicalDepartment,
  HealthcareServiceUnit,
  HealthcarePractitioner,
  AppointmentType,
  Patient,
  ReceptionBooking,
  ReceptionBookingServiceRow,
  ReceptionBookingPaymentRecord,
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
  ZatcaSubmissionStatus
} from '../types/erp';
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  buildLiveErpAlerts,
  mapActivityLogToNotificationMeta,
  normalizeNotificationPreferences,
  playNotificationSound
} from '../utils/notificationEngine';
import {
  defaultCompanySettings,
  defaultSystemSettings,
  sampleCompanies,
  sampleBranches,
  sampleFiscalYears,
  sampleCostCenters,
  createStarterCostCenters,
  createStarterChartOfAccounts,
  createStarterPaymentMethods,
  createStarterHrCategories,
  createStarterClientGroups,
  createStarterSupplierGroups,
  sampleClients,
  sampleClientGroups,
  sampleSuppliers,
  sampleSupplierGroups,
  sampleInvoices,
  samplePurchaseInvoices,
  sampleInventory,
  sampleWarehouses,
  sampleChartOfAccounts,
  sampleJournalEntries,
  samplePaymentMethods,
  samplePaymentEntries,
  sampleExpenses,
  sampleProjects,
  sampleEmployees,
  sampleActivityLogs,
  sampleContracts,
  sampleProjectCertificates,
  sampleUsers,
  sampleRoles,
  sampleFixedAssets,
  sampleAssetCategories,
  createStarterAssetCategories,
  sampleHrDepartments,
  sampleHrCategories,
  sampleAttendanceRecords,
  sampleHrPenaltiesRewards,
  sampleEmployeeExpenseClaims,
  sampleHrLeaveRequests,
  sampleProjectTasks,
  sampleTaskTypes,
  createStarterTaskTypes,
  sampleItemGroups,
  createStarterItemGroups,
  sampleItemUnits,
  createStarterItemUnits,
  createStarterPriceLists,
  samplePriceLists,
  sampleItemPrices,
  sampleWorkstations,
  sampleBoms,
  sampleWorkOrders,
  sampleJobCards,
  sampleCrmCampaigns,
  sampleCrmLeads,
  sampleCrmOpportunities,
  sampleCrmActivities,
  sampleMaintenanceSchedules,
  sampleMaintenanceVisits,
  sampleMaintenanceIssues,
  samplePosProfiles,
  samplePosSessions,
  samplePosInvoices,
  createStarterPrintFormats,
  samplePrintFormats,
  sampleDocTypeCustomizations,
  sampleCustomReports,
  sampleBuildScripts
} from '../data/mockData';
import {
  normalizeEgyptianMobile,
  sampleMedicalDepartments,
  sampleHealthcareServiceUnits,
  sampleHealthcarePractitioners,
  sampleAppointmentTypes,
  samplePatients,
  sampleReceptionBookings,
  sampleUserReceptionConfigs,
  sampleHealthcareBillingItems,
  sampleHealthcareClients
} from '../data/healthcareData';
import {
  hashPassword,
  isHashedPassword,
  sanitizeUserForSession,
  verifyPassword
} from '../utils/securityUtils';
import {
  ALL_DOMAIN_MODULE_KEYS,
  ALWAYS_PINNED_SYSTEM_MODULES,
  DEFAULT_INSTALLED_MODULES,
  getDefaultModulesForDomain,
  isModuleEnabledForCompanySettings,
  isModuleInstalledInSystem,
  resolveBaseModuleKey
} from '../utils/companyDomains';
import {
  evaluateBuildRules as evaluateBuildRulesUtil,
  BuildRuleEvalResult
} from '../utils/buildMetadata';
import {
  DuplicatePolicy,
  ExcelEntityKey,
  ExcelPublishResult,
  normalizeBooleanValue,
  normalizeDateValue,
  normalizeItemTypeValue
} from '../utils/excelImportEngine';
import {
  createDefaultDocTypeChannelControl,
  createDefaultWaPilotSettings,
  createStarterWaPilotRules,
  evaluateWaPilotCondition,
  getActiveInstanceId,
  getActiveWhatsAppProvider,
  getDocTypeAllowedChannels,
  isOtpChannelConfigured,
  maskOtpTarget,
  normalizeWaPilotSettings,
  phoneNumbersMatch,
  renderWaPilotTemplate
} from '../utils/waPilotUtils';
import {
  apiFetchWaPilotWebhookEvents,
  apiGetSmsStatus,
  apiGetWaPilotInstanceStatus,
  apiGetWaPilotMessageStatus,
  apiRetryWaPilotMessage,
  apiSendEmail,
  apiSendOtp,
  apiSendSms,
  apiSendWaPilotMedia,
  apiSendWaPilotText,
  apiTestEmailConnection,
  apiTestSmsConnection,
  apiTestWaPilotConnection,
  apiVerifyOtp,
  registerWaPilotWebhookConfig,
  resolveAutoEmailFromDoc,
  resolveAutoPhoneFromDoc
} from '../utils/waPilotClient';
import { captureDocumentSummaryPdfBase64 } from '../utils/waPilotPdf';
import type { PrintableDocData } from '../components/Common/PrintableDocumentView';
import { aggregatePunchesToAttendance, generateNextBiometricPin } from '../modules/hr/hrLogic';
import { resolveEffectiveInvoiceStatus } from '../modules/selling/sellingLogic';
import {
  ZATCA_GENESIS_PIH,
  apiGenerateZatcaCsr,
  apiGenerateZatcaXml,
  apiGetZatcaStatus,
  apiRequestComplianceCsid,
  apiRequestProductionCsid,
  apiRunComplianceCheck,
  apiSaveZatcaCredentials,
  apiSubmitZatcaInvoice,
  buildZatcaPayloadFromPosInvoice,
  buildZatcaPayloadFromSalesInvoice,
  buildZatcaSellerPayload,
  createDefaultZatcaConfig
} from '../utils/zatcaClient';

import {
  DEFAULT_WORK_SHIFTS,
  createDefaultBiometricSyncSettings,
  maskBiometricHint,
  STORAGE_KEYS,
  isSystemAdministrator,
  FRESH_ADMIN_USER,
  FRESH_OWNER_USER,
} from './erpStorageKeys';
import type {
  AccountingSubTab,
  SellingSubTab,
  BuyingSubTab,
  StockSubTab,
  HrSubTab,
  PayrollSubTab,
  ProjectsSubTab,
  ManufacturingSubTab,
  CrmSubTab,
  MaintenanceSubTab,
  PosSubTab,
  HealthcareSubTab,
  BuildSubTab,
  WaPilotSubTab,
  AiSubTab,
  ZatcaSubTab,
  PendingOtpChallenge,
  EntityDeleteResult,
  NavTab,
  ErpContextType,
} from './erpContextTypes';

export type {
  LayoutMode,
  AccountingSubTab,
  SellingSubTab,
  BuyingSubTab,
  StockSubTab,
  HrSubTab,
  PayrollSubTab,
  ProjectsSubTab,
  ManufacturingSubTab,
  CrmSubTab,
  MaintenanceSubTab,
  PosSubTab,
  HealthcareSubTab,
  BuildSubTab,
  WaPilotSubTab,
  AiSubTab,
  ZatcaSubTab,
  PendingOtpChallenge,
  EntityDeleteResult,
  NavTab,
  ErpContextType,
};

const ErpContext = createContext<ErpContextType | undefined>(undefined);



const EMPTY_FALLBACK_COMPANY: Company = {
  id: '',
  code: '',
  abbr: '',
  isActive: true,
  createdAt: '',
  settings: {
    ...defaultCompanySettings,
    name: 'لم يتم إنشاء شركة بعد',
    nameEn: 'No Company Created Yet',
    abbr: '',
    slogan: '',
    taxNumber: '',
    commercialRecord: '',
    phone: '',
    email: '',
    address: '',
    website: '',
    bankName: '',
    bankIban: '',
    bankAccount: '',
    defaultCashAccountId: '',
    defaultBankAccountId: '',
    defaultReceivableAccountId: '',
    defaultInventoryAccountId: '',
    defaultPayableAccountId: '',
    defaultTaxAccountId: '',
    defaultIncomeAccountId: '',
    defaultExpenseAccountId: '',
    defaultPayrollAccountId: '',
    defaultCostCenterId: '',
    defaultWarehouseId: ''
  }
};

function wipeErpStorageForCleanSlate() {
  if (typeof localStorage === 'undefined') return;
  const preserveKeys = new Set<string>([STORAGE_KEYS.LANG, STORAGE_KEYS.DARK, STORAGE_KEYS.LAYOUT_MODE]);
  Object.values(STORAGE_KEYS).forEach(key => {
    if (!preserveKeys.has(key)) {
      localStorage.removeItem(key);
    }
  });
  localStorage.removeItem('erp_click_payments_exp_migrated');
  localStorage.setItem(STORAGE_KEYS.FRESH_INIT_DONE, 'true');
  localStorage.setItem(STORAGE_KEYS.CLEAN_SLATE_MODE, 'true');
  localStorage.setItem(STORAGE_KEYS.MULTI_COMPANY_MIGRATED, 'true');
  localStorage.setItem(STORAGE_KEYS.ADMIN_USER_MIGRATED, 'true');
  localStorage.setItem(STORAGE_KEYS.IS_AUTHENTICATED, 'false');
}

function ensureFreshBootInitialized() {
  if (typeof localStorage === 'undefined') return;
  if (!localStorage.getItem(STORAGE_KEYS.FRESH_INIT_DONE)) {
    wipeErpStorageForCleanSlate();
  }
}

ensureFreshBootInitialized();

function safeSetItem(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    console.warn(`[ERP Storage] Unable to persist "${key}" to localStorage:`, err);
  }
}

let __erpIdSeq = 0;

function createUniqueId(prefix: string): string {
  __erpIdSeq = (__erpIdSeq + 1) % 1000000;
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 5);
  return `${prefix}-${ts}-${__erpIdSeq}-${rand}`;
}

function deduplicateRecordsById<T extends { id: string }>(items: T[]): T[] {
  if (!Array.isArray(items) || items.length <= 1) return items;
  const seen = new Set<string>();
  let changed = false;
  const result = items.map((item, idx) => {
    if (!item || typeof item !== 'object') return item;
    const rawId = String(item.id || `rec-${idx}`);
    if (!seen.has(rawId)) {
      seen.add(rawId);
      return item;
    }
    changed = true;
    let suffix = 1;
    let nextId = `${rawId}-u${suffix}`;
    while (seen.has(nextId)) {
      suffix++;
      nextId = `${rawId}-u${suffix}`;
    }
    seen.add(nextId);
    return { ...item, id: nextId };
  });
  return changed ? result : items;
}

function mergeSampleRecordsById<T extends { id: string }>(
  existing: T[],
  samples: T[],
  shouldMergeSamples: boolean
): T[] {
  if (!shouldMergeSamples) return deduplicateRecordsById(existing);
  const existingIds = new Set(existing.map(item => item.id));
  const missing = samples.filter(s => !existingIds.has(s.id));
  return deduplicateRecordsById(missing.length > 0 ? [...existing, ...missing] : existing);
}

function loadListWithMigration<T extends { id: string }>(
  storageKey: string,
  samples: T[],
  needsMultiCompanyMigration: boolean
): T[] {
  const isCleanSlate = localStorage.getItem(STORAGE_KEYS.CLEAN_SLATE_MODE) === 'true';
  const saved = localStorage.getItem(storageKey);
  if (!saved) return isCleanSlate ? [] : deduplicateRecordsById(samples);
  try {
    const parsed: T[] = JSON.parse(saved);
    if (!Array.isArray(parsed)) return isCleanSlate ? [] : deduplicateRecordsById(samples);
    return mergeSampleRecordsById(parsed, samples, needsMultiCompanyMigration && !isCleanSlate);
  } catch {
    return isCleanSlate ? [] : deduplicateRecordsById(samples);
  }
}

export const ErpProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isCleanSlateMode = localStorage.getItem(STORAGE_KEYS.CLEAN_SLATE_MODE) === 'true';
  const needsAdminUserMigration = !localStorage.getItem(STORAGE_KEYS.ADMIN_USER_MIGRATED);

  const [currentUser, setCurrentUser] = useState<ErpUser>(() => {
    if (needsAdminUserMigration) {
      return sanitizeUserForSession(isCleanSlateMode ? FRESH_ADMIN_USER : sampleUsers[0]);
    }
    const saved = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (saved) {
      try {
        return sanitizeUserForSession(JSON.parse(saved));
      } catch {
        // fallback below
      }
    }
    return sanitizeUserForSession(isCleanSlateMode ? FRESH_ADMIN_USER : sampleUsers[0]);
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_KEYS.IS_AUTHENTICATED) === 'true';
  });

  const [layoutMode, setLayoutModeState] = useState<LayoutMode>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.LAYOUT_MODE);
    return saved === 'icons' ? 'icons' : 'sidebar';
  });
  const [activeTab, setActiveTabState] = useState<NavTab>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.LAYOUT_MODE);
    return saved === 'icons' ? 'apps' : 'dashboard';
  });
  const [accountingSubTab, setAccountingSubTab] = useState<AccountingSubTab>('coa');
  const [sellingSubTab, setSellingSubTab] = useState<SellingSubTab>('invoices');
  const [posSubTab, setPosSubTab] = useState<PosSubTab>('terminal');
  const [buyingSubTab, setBuyingSubTab] = useState<BuyingSubTab>('invoices');
  const [stockSubTab, setStockSubTab] = useState<StockSubTab>('catalog');
  const [hrSubTab, setHrSubTab] = useState<HrSubTab>('directory');
  const [payrollSubTab, setPayrollSubTab] = useState<PayrollSubTab>('register');
  const [projectsSubTab, setProjectsSubTab] = useState<ProjectsSubTab>('projects');
  const [manufacturingSubTab, setManufacturingSubTab] = useState<ManufacturingSubTab>('work_orders');
  const [crmSubTab, setCrmSubTab] = useState<CrmSubTab>('leads');
  const [maintenanceSubTab, setMaintenanceSubTab] = useState<MaintenanceSubTab>('schedules');
  const [healthcareSubTab, setHealthcareSubTab] = useState<HealthcareSubTab>('reception');
  const [buildSubTab, setBuildSubTab] = useState<BuildSubTab>('installed_apps');
  const [waPilotSubTab, setWaPilotSubTab] = useState<WaPilotSubTab>('inbox');
  const [aiSubTab, setAiSubTab] = useState<AiSubTab>('assistant');
  const [zatcaSubTab, setZatcaSubTab] = useState<ZatcaSubTab>('dashboard');
  const [focusedPrintFormatId, setFocusedPrintFormatId] = useState<string | null>(null);
  const [focusedCompanyId, setFocusedCompanyId] = useState<string | null>(null);
  const [companiesSection, setCompaniesSection] = useState<'companies' | 'branches'>('companies');
  const [selectedUserProfileId, setSelectedUserProfileId] = useState<string | null>(null);
  const [userProfileTab, setUserProfileTab] = useState<'info' | 'permissions' | 'notifications' | 'activity'>('info');
  const [focusedPaymentId, setFocusedPaymentId] = useState<string | null>(null);

  const setActiveTab = (tab: NavTab) => {
    if (tab === 'build' && !isSystemAdministrator(currentUser)) {
      return;
    }
    setSelectedUserProfileId(null);
    setActiveTabState(tab);
  };

  const openCompaniesDirectory = (companyId?: string, section: 'companies' | 'branches' = 'companies') => {
    setSelectedUserProfileId(null);
    setFocusedCompanyId(companyId || null);
    setCompaniesSection(section);
    setAccountingSubTab('companies');
    setActiveTabState('accounting');
  };

  const openUserProfile = (userId: string, tab: 'info' | 'permissions' | 'notifications' | 'activity' = 'info') => {
    const targetUser = users.find(u => u.id === userId);
    if (targetUser && isSystemAdministrator(targetUser) && !isSystemAdministrator(currentUser)) {
      return;
    }
    setUserProfileTab(tab);
    setSelectedUserProfileId(userId);
    setActiveTabState('users');
  };

  const openPaymentVoucher = (paymentIdOrEntry: string | PaymentEntry) => {
    const id = typeof paymentIdOrEntry === 'string' ? paymentIdOrEntry : paymentIdOrEntry.id;
    setFocusedPaymentId(id);
    setAccountingSubTab('payments');
    setActiveTabState('accounting');
  };

  const [language, setLanguageState] = useState<Language>(() => {
    return (localStorage.getItem(STORAGE_KEYS.LANG) as Language) || 'ar';
  });
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_KEYS.DARK) === 'true';
  });
  const [docTypeFullPage, setDocTypeFullPage] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_KEYS.DOCTYPE_FULL_PAGE) === 'true';
  });

  const [systemSettings, setSystemSettings] = useState<SystemSettings>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SYSTEM_SETTINGS);
    const coreDefaultFlag = 'erp_click_core_default_modules_v1';
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const alreadyResetToCoreDefaults = localStorage.getItem(coreDefaultFlag) === '1';
        const nextInstalledModules =
          !alreadyResetToCoreDefaults || !Array.isArray(parsed?.installedModules)
            ? [...DEFAULT_INSTALLED_MODULES]
            : parsed.installedModules;
        if (!alreadyResetToCoreDefaults) {
          localStorage.setItem(coreDefaultFlag, '1');
        }
        return {
          ...defaultSystemSettings,
          ...parsed,
          installedModules: nextInstalledModules
        };
      } catch {
        return defaultSystemSettings;
      }
    }
    localStorage.setItem(coreDefaultFlag, '1');
    return defaultSystemSettings;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SYSTEM_SETTINGS, JSON.stringify(systemSettings));
  }, [systemSettings]);

  const updateSystemSettings = (newSysSettings: Partial<SystemSettings>) => {
    setSystemSettings(prev => ({ ...prev, ...newSysSettings }));
  };

  const resetSystemSettings = () => {
    setSystemSettings(prev => ({
      ...defaultSystemSettings,
      installedModules:
        Array.isArray(prev.installedModules) && prev.installedModules.length > 0
          ? prev.installedModules
          : [...DEFAULT_INSTALLED_MODULES]
    }));
  };

  const setLayoutMode = (mode: LayoutMode, options?: { navigate?: boolean }) => {
    setLayoutModeState(mode);
    localStorage.setItem(STORAGE_KEYS.LAYOUT_MODE, mode);

    const shouldNavigate = options?.navigate ?? true;
    if (shouldNavigate) {
      if (mode === 'icons') {
        setActiveTab('apps');
      } else if (activeTab === 'apps') {
        setActiveTab('dashboard');
      }
    } else if (mode === 'sidebar' && activeTab === 'apps') {
      setActiveTab('dashboard');
    }
  };

  const [needsMultiCompanyMigration] = useState<boolean>(() => {
    return !localStorage.getItem(STORAGE_KEYS.MULTI_COMPANY_MIGRATED);
  });

  // Multi-Company state
  const [companies, setCompanies] = useState<Company[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.COMPANIES);
    if (saved) {
      try {
        const parsed: Company[] = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          if (parsed.length === 0 && isCleanSlateMode) return [];
          if (parsed.length > 0) {
            return parsed.map(c => {
              const sampleMatch = sampleCompanies.find(s => s.id === c.id);
              return {
                ...sampleMatch,
                ...c,
                abbr: c.abbr || c.settings?.abbr || sampleMatch?.abbr || c.code,
                settings: {
                  ...(sampleMatch?.settings || defaultCompanySettings),
                  ...c.settings,
                  abbr: c.settings?.abbr || c.abbr || sampleMatch?.abbr || c.code
                }
              };
            });
          }
        }
      } catch {
        // fallback below
      }
    }
    if (isCleanSlateMode) return [];
    const legacySettingsRaw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (legacySettingsRaw) {
      try {
        const legacy = JSON.parse(legacySettingsRaw);
        const migratedFirst: Company = {
          ...sampleCompanies[0],
          settings:
            legacy.currency === 'SAR' && legacy.taxRate === 15
              ? defaultCompanySettings
              : { ...defaultCompanySettings, ...legacy }
        };
        return [migratedFirst, ...sampleCompanies.slice(1)];
      } catch {
        return sampleCompanies;
      }
    }
    return sampleCompanies;
  });

  const [activeCompanyId, setActiveCompanyId] = useState<string>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_COMPANY_ID);
    if (saved !== null) {
      if (saved === '' && isCleanSlateMode) return '';
      if (saved) return saved;
    }
    return isCleanSlateMode ? '' : sampleCompanies[0].id;
  });

  const activeCompany = useMemo(() => {
    return companies.find(c => c.id === activeCompanyId) || companies[0] || EMPTY_FALLBACK_COMPANY;
  }, [companies, activeCompanyId]);

  const settings = activeCompany.settings;

  const [allBranches, setAllBranches] = useState<Branch[]>(() =>
    loadListWithMigration(STORAGE_KEYS.BRANCHES, sampleBranches, true)
  );

  const [allFiscalYears, setAllFiscalYears] = useState<FiscalYear[]>(() =>
    loadListWithMigration(STORAGE_KEYS.FISCAL_YEARS, sampleFiscalYears, true)
  );

  // Cost Centers
  const [allCostCenters, setAllCostCenters] = useState<CostCenter[]>(() =>
    loadListWithMigration(STORAGE_KEYS.COST_CENTERS, sampleCostCenters, needsMultiCompanyMigration)
  );

  // Selling data
  const [allClients, setAllClients] = useState<Client[]>(() =>
    loadListWithMigration(STORAGE_KEYS.CLIENTS, sampleClients, needsMultiCompanyMigration)
  );
  const [allClientGroups, setAllClientGroups] = useState<ClientGroup[]>(() =>
    loadListWithMigration(STORAGE_KEYS.CLIENT_GROUPS, sampleClientGroups, true)
  );
  const [allInvoices, setAllInvoices] = useState<Invoice[]>(() =>
    loadListWithMigration(STORAGE_KEYS.INVOICES, sampleInvoices, needsMultiCompanyMigration)
  );

  // Buying data
  const [allSuppliers, setAllSuppliers] = useState<Supplier[]>(() =>
    loadListWithMigration(STORAGE_KEYS.SUPPLIERS, sampleSuppliers, needsMultiCompanyMigration)
  );
  const [allSupplierGroups, setAllSupplierGroups] = useState<SupplierGroup[]>(() =>
    loadListWithMigration(STORAGE_KEYS.SUPPLIER_GROUPS, sampleSupplierGroups, true)
  );
  const [allPurchaseInvoices, setAllPurchaseInvoices] = useState<PurchaseInvoice[]>(() =>
    loadListWithMigration(STORAGE_KEYS.PURCHASE_INVOICES, samplePurchaseInvoices, needsMultiCompanyMigration)
  );

  // Stock data
  const [allInventory, setAllInventory] = useState<InventoryItem[]>(() =>
    loadListWithMigration(STORAGE_KEYS.INVENTORY, sampleInventory, needsMultiCompanyMigration)
  );
  const [allWarehouses, setAllWarehouses] = useState<Warehouse[]>(() =>
    loadListWithMigration(STORAGE_KEYS.WAREHOUSES, sampleWarehouses, needsMultiCompanyMigration)
  );
  const [allItemGroups, setAllItemGroups] = useState<ItemGroup[]>(() =>
    loadListWithMigration(STORAGE_KEYS.ITEM_GROUPS, sampleItemGroups, true)
  );
  const [allItemUnits, setAllItemUnits] = useState<ItemUnit[]>(() =>
    loadListWithMigration(STORAGE_KEYS.ITEM_UNITS, sampleItemUnits, true)
  );
  const [allPriceLists, setAllPriceLists] = useState<PriceList[]>(() =>
    loadListWithMigration(STORAGE_KEYS.PRICE_LISTS, samplePriceLists, true)
  );
  const [allItemPrices, setAllItemPrices] = useState<ItemPrice[]>(() =>
    loadListWithMigration(STORAGE_KEYS.ITEM_PRICES, sampleItemPrices, needsMultiCompanyMigration)
  );
  const [allStockEntries, setAllStockEntries] = useState<StockEntry[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.STOCK_ENTRIES);
    if (!saved) return [];
    try {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? deduplicateRecordsById(parsed) : [];
    } catch {
      return [];
    }
  });
  const [allStockReconciliations, setAllStockReconciliations] = useState<StockReconciliation[]>(() =>
    loadListWithMigration(STORAGE_KEYS.STOCK_RECONCILIATIONS, [], false)
  );

  // Accounting data
  const [allChartOfAccounts, setAllChartOfAccounts] = useState<AccountNode[]>(() =>
    loadListWithMigration(STORAGE_KEYS.COA, sampleChartOfAccounts, needsMultiCompanyMigration)
  );
  const [allJournalEntries, setAllJournalEntries] = useState<JournalEntry[]>(() =>
    loadListWithMigration(STORAGE_KEYS.JOURNALS, sampleJournalEntries, needsMultiCompanyMigration)
  );
  const [allPaymentMethods, setAllPaymentMethods] = useState<PaymentMethod[]>(() =>
    loadListWithMigration(STORAGE_KEYS.PAYMENT_METHODS, samplePaymentMethods, true)
  );
  const [allPaymentEntries, setAllPaymentEntries] = useState<PaymentEntry[]>(() =>
    loadListWithMigration(STORAGE_KEYS.PAYMENTS, samplePaymentEntries, needsMultiCompanyMigration)
  );
  const [allExpenses, setAllExpenses] = useState<Expense[]>(() =>
    loadListWithMigration(STORAGE_KEYS.EXPENSES, sampleExpenses, needsMultiCompanyMigration)
  );
  const [allCustodies, setAllCustodies] = useState<CustodyRecord[]>(() =>
    loadListWithMigration(STORAGE_KEYS.CUSTODIES, [], false)
  );
  const [allFixedAssets, setAllFixedAssets] = useState<FixedAsset[]>(() =>
    loadListWithMigration(STORAGE_KEYS.FIXED_ASSETS, sampleFixedAssets, true)
  );
  const [allAssetCategories, setAllAssetCategories] = useState<AssetCategoryMaster[]>(() =>
    loadListWithMigration(STORAGE_KEYS.ASSET_CATEGORIES, sampleAssetCategories, true)
  );

  // HR & Projects
  const [allEmployees, setAllEmployees] = useState<Employee[]>(() =>
    loadListWithMigration(STORAGE_KEYS.EMPLOYEES, sampleEmployees, needsMultiCompanyMigration)
  );
  const [allHrDepartments, setAllHrDepartments] = useState<HrDepartment[]>(() =>
    loadListWithMigration(STORAGE_KEYS.HR_DEPARTMENTS, sampleHrDepartments, true)
  );
  const [allHrShifts, setAllHrShifts] = useState<WorkShift[]>(() =>
    loadListWithMigration(STORAGE_KEYS.HR_SHIFTS, DEFAULT_WORK_SHIFTS, true)
  );
  const [allHrCategories, setAllHrCategories] = useState<HrCategory[]>(() =>
    loadListWithMigration(STORAGE_KEYS.HR_CATEGORIES, sampleHrCategories, true)
  );
  const [allAttendanceRecords, setAllAttendanceRecords] = useState<AttendanceRecord[]>(() =>
    loadListWithMigration(STORAGE_KEYS.ATTENDANCE_RECORDS, sampleAttendanceRecords, false)
  );
  const [allHrPenaltiesRewards, setAllHrPenaltiesRewards] = useState<HrPenaltyReward[]>(() =>
    loadListWithMigration(STORAGE_KEYS.HR_PENALTIES_REWARDS, sampleHrPenaltiesRewards, false)
  );
  const [allEmployeeExpenseClaims, setAllEmployeeExpenseClaims] = useState<EmployeeExpenseClaim[]>(() =>
    loadListWithMigration(STORAGE_KEYS.EMPLOYEE_EXPENSE_CLAIMS, sampleEmployeeExpenseClaims, false)
  );
  const [allHrLeaveRequests, setAllHrLeaveRequests] = useState<HrLeaveRequest[]>(() =>
    loadListWithMigration(STORAGE_KEYS.HR_LEAVE_REQUESTS, sampleHrLeaveRequests, false)
  );
  const [allSalarySlips, setAllSalarySlips] = useState<SalarySlipRecord[]>(() =>
    loadListWithMigration(STORAGE_KEYS.SALARY_SLIPS, [], false)
  );
  const [allProjects, setAllProjects] = useState<Project[]>(() =>
    loadListWithMigration(STORAGE_KEYS.PROJECTS, sampleProjects, needsMultiCompanyMigration)
  );
  const [allProjectTasks, setAllProjectTasks] = useState<ProjectTask[]>(() =>
    loadListWithMigration(STORAGE_KEYS.PROJECT_TASKS, sampleProjectTasks, true)
  );
  const [allTaskTypes, setAllTaskTypes] = useState<TaskTypeMaster[]>(() =>
    loadListWithMigration(STORAGE_KEYS.TASK_TYPES, sampleTaskTypes, true)
  );
  const [allContracts, setAllContracts] = useState<ProjectContract[]>(() =>
    loadListWithMigration(STORAGE_KEYS.CONTRACTS, sampleContracts, needsMultiCompanyMigration)
  );
  const [allCertificates, setAllCertificates] = useState<ProjectCertificate[]>(() =>
    loadListWithMigration(STORAGE_KEYS.CERTIFICATES, sampleProjectCertificates, needsMultiCompanyMigration)
  );

  // Manufacturing state
  const [allBoms, setAllBoms] = useState<BillOfMaterials[]>(() =>
    loadListWithMigration(STORAGE_KEYS.MFG_BOMS, sampleBoms, true)
  );
  const [allWorkOrders, setAllWorkOrders] = useState<WorkOrder[]>(() =>
    loadListWithMigration(STORAGE_KEYS.MFG_WORK_ORDERS, sampleWorkOrders, true)
  );
  const [allWorkstations, setAllWorkstations] = useState<Workstation[]>(() =>
    loadListWithMigration(STORAGE_KEYS.MFG_WORKSTATIONS, sampleWorkstations, true)
  );
  const [allJobCards, setAllJobCards] = useState<JobCard[]>(() =>
    loadListWithMigration(STORAGE_KEYS.MFG_JOB_CARDS, sampleJobCards, true)
  );

  // CRM state
  const [allCrmLeads, setAllCrmLeads] = useState<CrmLead[]>(() =>
    loadListWithMigration(STORAGE_KEYS.CRM_LEADS, sampleCrmLeads, true)
  );
  const [allCrmOpportunities, setAllCrmOpportunities] = useState<CrmOpportunity[]>(() =>
    loadListWithMigration(STORAGE_KEYS.CRM_OPPORTUNITIES, sampleCrmOpportunities, true)
  );
  const [allCrmActivities, setAllCrmActivities] = useState<CrmActivity[]>(() =>
    loadListWithMigration(STORAGE_KEYS.CRM_ACTIVITIES, sampleCrmActivities, true)
  );
  const [allCrmCampaigns, setAllCrmCampaigns] = useState<CrmCampaign[]>(() =>
    loadListWithMigration(STORAGE_KEYS.CRM_CAMPAIGNS, sampleCrmCampaigns, true)
  );

  // Maintenance state
  const [allMaintenanceSchedules, setAllMaintenanceSchedules] = useState<MaintenanceSchedule[]>(() =>
    loadListWithMigration(STORAGE_KEYS.MNT_SCHEDULES, sampleMaintenanceSchedules, true)
  );
  const [allMaintenanceVisits, setAllMaintenanceVisits] = useState<MaintenanceVisit[]>(() =>
    loadListWithMigration(STORAGE_KEYS.MNT_VISITS, sampleMaintenanceVisits, true)
  );
  const [allMaintenanceIssues, setAllMaintenanceIssues] = useState<MaintenanceIssue[]>(() =>
    loadListWithMigration(STORAGE_KEYS.MNT_ISSUES, sampleMaintenanceIssues, true)
  );

  // POS state
  const [allPosProfiles, setAllPosProfiles] = useState<PosProfile[]>(() =>
    loadListWithMigration(STORAGE_KEYS.POS_PROFILES, samplePosProfiles, true)
  );
  const [allPosSessions, setAllPosSessions] = useState<PosSession[]>(() =>
    loadListWithMigration(STORAGE_KEYS.POS_SESSIONS, samplePosSessions, true)
  );
  const [allPosInvoices, setAllPosInvoices] = useState<PosInvoice[]>(() =>
    loadListWithMigration(STORAGE_KEYS.POS_INVOICES, samplePosInvoices, true)
  );

  // Healthcare state (actual user data only — no demo seed records)
  const [allMedicalDepartments, setAllMedicalDepartments] = useState<MedicalDepartment[]>(() =>
    loadListWithMigration(STORAGE_KEYS.HC_DEPARTMENTS, [], false)
  );
  const [allHealthcareServiceUnits, setAllHealthcareServiceUnits] = useState<HealthcareServiceUnit[]>(() =>
    loadListWithMigration(STORAGE_KEYS.HC_SERVICE_UNITS, [], false)
  );

  // Build Studio & Customization state
  const [allPrintFormats, setAllPrintFormats] = useState<PrintFormat[]>(() => {
    const loaded = loadListWithMigration(STORAGE_KEYS.PRINT_FORMATS, samplePrintFormats, true);
    const hasZatcaInstalled = Array.isArray(systemSettings.installedModules)
      ? systemSettings.installedModules.includes('zatca')
      : DEFAULT_INSTALLED_MODULES.includes('zatca');
    const migFlag = 'erp_click_zatca_bilingual_print_v1';
    try {
      if (hasZatcaInstalled && !localStorage.getItem(migFlag)) {
        localStorage.setItem(migFlag, '1');
        const upgraded = loaded.map(pf =>
          pf.isSystem && pf.docType === 'sales_invoice' && pf.layoutPreset === 'classic'
            ? {
                ...pf,
                layoutPreset: 'zatca_bilingual' as const,
                titleOverrideAr: pf.titleOverrideAr || 'فاتورة ضريبية',
                titleOverrideEn: pf.titleOverrideEn || 'TAX INVOICE',
                showQrCode: true,
                showBankDetails: true
              }
            : pf
        );
        localStorage.setItem(STORAGE_KEYS.PRINT_FORMATS, JSON.stringify(upgraded));
        return upgraded;
      }
      if (!hasZatcaInstalled) {
        const cleaned = loaded.map(pf => {
          const needsCleanup =
            pf.layoutPreset === 'zatca_bilingual' ||
            pf.showQrCode ||
            (pf.isSystem &&
              pf.docType === 'sales_invoice' &&
              (pf.titleOverrideAr === 'فاتورة ضريبية' || pf.titleOverrideEn === 'TAX INVOICE'));
          if (!needsCleanup) return pf;
          return {
            ...pf,
            layoutPreset: pf.layoutPreset === 'zatca_bilingual' ? ('classic' as const) : pf.layoutPreset,
            showQrCode: false,
            titleOverrideAr:
              pf.isSystem && pf.docType === 'sales_invoice' && pf.titleOverrideAr === 'فاتورة ضريبية'
                ? undefined
                : pf.titleOverrideAr,
            titleOverrideEn:
              pf.isSystem && pf.docType === 'sales_invoice' && pf.titleOverrideEn === 'TAX INVOICE'
                ? undefined
                : pf.titleOverrideEn
          };
        });
        return cleaned;
      }
    } catch {
      // ignore storage errors
    }
    return loaded;
  });
  const [allDocTypeCustomizations, setAllDocTypeCustomizations] = useState<DocTypeCustomization[]>(() =>
    loadListWithMigration(STORAGE_KEYS.DOCTYPE_CUSTOMIZATIONS, sampleDocTypeCustomizations, false)
  );
  const [allCustomReports, setAllCustomReports] = useState<CustomReportDefinition[]>(() =>
    loadListWithMigration(STORAGE_KEYS.CUSTOM_REPORTS, sampleCustomReports, true)
  );
  const [allBuildScripts, setAllBuildScripts] = useState<BuildScriptRule[]>(() =>
    loadListWithMigration(STORAGE_KEYS.BUILD_SCRIPTS, sampleBuildScripts, true)
  );
  const [customTranslations, setCustomTranslations] = useState<CustomTranslationEntry[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CUSTOM_TRANSLATIONS);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [allHealthcarePractitioners, setAllHealthcarePractitioners] = useState<HealthcarePractitioner[]>(() =>
    loadListWithMigration(STORAGE_KEYS.HC_PRACTITIONERS, [], false)
  );
  const [allAppointmentTypes, setAllAppointmentTypes] = useState<AppointmentType[]>(() =>
    loadListWithMigration(STORAGE_KEYS.HC_APPOINTMENT_TYPES, [], false)
  );
  const [allPatients, setAllPatients] = useState<Patient[]>(() =>
    loadListWithMigration(STORAGE_KEYS.HC_PATIENTS, [], false)
  );
  const [allReceptionBookings, setAllReceptionBookings] = useState<ReceptionBooking[]>(() =>
    loadListWithMigration(STORAGE_KEYS.HC_BOOKINGS, [], false)
  );
  const [allUserReceptionConfigs, setAllUserReceptionConfigs] = useState<HealthcareUserReceptionConfig[]>(() =>
    loadListWithMigration(STORAGE_KEYS.HC_USER_CONFIGS, [], false)
  );

  // Users & Access Control
  const [users, setUsers] = useState<ErpUser[]>(() => {
    const ensureOwnerSeed = (list: ErpUser[]): ErpUser[] => {
      const hasOwner = list.some(
        u => u.id === 'user-owner' || u.username?.toLowerCase() === 'owner'
      );
      if (hasOwner) return list;
      const defaultOwner = sampleUsers.find(u => u.id === 'user-owner') || FRESH_OWNER_USER;
      return [list[0], defaultOwner, ...list.slice(1)].filter(Boolean);
    };

    const saved = localStorage.getItem(STORAGE_KEYS.USERS);
    if (!saved) return isCleanSlateMode ? [FRESH_ADMIN_USER, FRESH_OWNER_USER] : sampleUsers;
    try {
      const parsed: ErpUser[] = JSON.parse(saved);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        return isCleanSlateMode ? [FRESH_ADMIN_USER, FRESH_OWNER_USER] : sampleUsers;
      }
      const mapped = parsed.map(u => {
        const sampleMatch = sampleUsers.find(s => s.id === u.id);
        const base =
          needsAdminUserMigration && u.id === 'user-1'
            ? { ...u, name: 'Administrator', username: 'Administrator', email: 'admin@erpclick.eg', role: 'super_admin' as UserRole, status: 'active' as const }
            : u;
        return {
          ...base,
          password: base.password ?? (isCleanSlateMode ? '' : sampleMatch?.password),
          jobTitle: base.jobTitle ?? sampleMatch?.jobTitle,
          department: base.department ?? sampleMatch?.department,
          bio: base.bio ?? sampleMatch?.bio
        };
      });
      return ensureOwnerSeed(mapped);
    } catch {
      return isCleanSlateMode ? [FRESH_ADMIN_USER, FRESH_OWNER_USER] : sampleUsers;
    }
  });
  const [roles, setRoles] = useState<UserRoleConfig[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ROLES);
    if (!saved) return sampleRoles;
    try {
      const parsed: UserRoleConfig[] = JSON.parse(saved);
      const mergedExisting = parsed.map(r => {
        const sampleMatch = sampleRoles.find(sr => sr.role === r.role);
        const rawPerms = { ...(r.permissions || {}) };
        // Migrate legacy healthcare sub-permissions into unified healthcare permission if present
        if (rawPerms.healthcare || rawPerms.healthcare_reports || rawPerms.healthcare_settings) {
          const hc = rawPerms.healthcare || { view: false, create: false, edit: false, delete: false, post: false };
          rawPerms.healthcare = {
            ...hc,
            reports: hc.reports !== undefined ? hc.reports : Boolean(rawPerms.healthcare_reports?.view ?? hc.view),
            settings:
              hc.settings !== undefined
                ? hc.settings
                : Boolean(rawPerms.healthcare_settings?.view || rawPerms.healthcare_settings?.edit || hc.edit)
          };
          delete rawPerms.healthcare_setup;
          delete rawPerms.healthcare_reports;
          delete rawPerms.healthcare_settings;
        }
        if (sampleMatch) {
          const mergedPerms: Record<string, UserPermission> = { ...sampleMatch.permissions };
          for (const [modKey, modPerm] of Object.entries(rawPerms)) {
            const sampleMod = sampleMatch.permissions[modKey];
            mergedPerms[modKey] = {
              ...(sampleMod || { view: false, create: false, edit: false, delete: false, post: false }),
              ...modPerm,
              reports: modPerm.reports !== undefined ? Boolean(modPerm.reports) : Boolean(sampleMod?.reports ?? modPerm.view),
              settings: modPerm.settings !== undefined ? Boolean(modPerm.settings) : Boolean(sampleMod?.settings ?? modPerm.edit)
            };
          }
          return {
            ...r,
            permissions: mergedPerms
          };
        }
        const normalizedPerms: Record<string, UserPermission> = {};
        for (const [modKey, modPerm] of Object.entries(rawPerms)) {
          normalizedPerms[modKey] = {
            ...modPerm,
            reports: modPerm.reports !== undefined ? Boolean(modPerm.reports) : Boolean(modPerm.view),
            settings: modPerm.settings !== undefined ? Boolean(modPerm.settings) : Boolean(modPerm.edit)
          };
        }
        return {
          ...r,
          permissions: normalizedPerms
        };
      });
      const existingKeys = new Set(mergedExisting.map(r => r.role));
      const missing = sampleRoles.filter(r => !existingKeys.has(r.role));
      return missing.length > 0 ? [...mergedExisting, ...missing] : mergedExisting;
    } catch {
      return sampleRoles;
    }
  });

  const [allActivityLogs, setAllActivityLogs] = useState<ActivityLog[]>(() =>
    loadListWithMigration(STORAGE_KEYS.LOGS, sampleActivityLogs, needsMultiCompanyMigration)
  );

  // System Notifications & Live Alerts State
  const [allEventNotifications, setAllEventNotifications] = useState<ErpNotification[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS_EVENTS);
    if (!saved) return [];
    try {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [notificationReadMap, setNotificationReadMap] = useState<Record<string, string>>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS_READ_MAP);
    if (!saved) return {};
    try {
      const parsed = JSON.parse(saved);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  });
  const [notificationDismissedMap, setNotificationDismissedMap] = useState<Record<string, boolean>>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS_DISMISSED_MAP);
    if (!saved) return {};
    try {
      const parsed = JSON.parse(saved);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  });
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferences>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS_PREFS);
    if (!saved) return DEFAULT_NOTIFICATION_PREFERENCES;
    try {
      return normalizeNotificationPreferences(JSON.parse(saved));
    } catch {
      return DEFAULT_NOTIFICATION_PREFERENCES;
    }
  });
  const [activeToasts, setActiveToasts] = useState<NotificationToastItem[]>([]);

  // WhatsApp / WA Pilot State
  const [allWaPilotSettings, setAllWaPilotSettings] = useState<Record<string, WaPilotSettings>>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.WA_PILOT_SETTINGS);
    if (!saved) return {};
    try {
      const parsed = JSON.parse(saved);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  });
  const [allWaPilotRules, setAllWaPilotRules] = useState<WaPilotNotificationRule[]>(() =>
    loadListWithMigration(STORAGE_KEYS.WA_PILOT_RULES, [], false)
  );
  const [allWaPilotLogs, setAllWaPilotLogs] = useState<WaPilotMessageLog[]>(() =>
    loadListWithMigration(STORAGE_KEYS.WA_PILOT_LOGS, [], false)
  );
  const [waPilotSendModal, setWaPilotSendModal] = useState<ErpContextType['waPilotSendModal']>(null);
  const triggerWaPilotRulesRef = React.useRef<
    ((docType: WaPilotDocType, event: WaPilotNotificationEvent, docData: Record<string, unknown>) => void) | null
  >(null);

  // Biometric Attendance Integration State
  const [allBiometricDevices, setAllBiometricDevices] = useState<BiometricDeviceConfig[]>(() =>
    loadListWithMigration(STORAGE_KEYS.BIOMETRIC_DEVICES, [], false)
  );
  const [allBiometricSettings, setAllBiometricSettings] = useState<Record<string, BiometricSyncSettings>>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.BIOMETRIC_SETTINGS);
    if (!saved) return {};
    try {
      const parsed = JSON.parse(saved);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  });
  const [allBiometricSyncLogs, setAllBiometricSyncLogs] = useState<BiometricSyncLog[]>(() =>
    loadListWithMigration(STORAGE_KEYS.BIOMETRIC_SYNC_LOGS, [], false)
  );
  const [isBiometricSyncing, setIsBiometricSyncing] = useState(false);

  // ZATCA E-Invoicing (Fatoora Phase 1 & Phase 2) State
  const [allZatcaConfigs, setAllZatcaConfigs] = useState<Record<string, ZatcaCompanyConfig>>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ZATCA_CONFIGS);
    if (!saved) return {};
    try {
      const parsed = JSON.parse(saved);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  });
  const [allZatcaInvoices, setAllZatcaInvoices] = useState<ZatcaInvoiceRecord[]>(() =>
    loadListWithMigration(STORAGE_KEYS.ZATCA_INVOICES, [], false)
  );
  const [allZatcaLogs, setAllZatcaLogs] = useState<ZatcaLogEntry[]>(() =>
    loadListWithMigration(STORAGE_KEYS.ZATCA_LOGS, [], false)
  );
  const [isZatcaBusy, setIsZatcaBusy] = useState(false);

  // Modals state
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [invoiceModalDocType, setInvoiceModalDocType] = useState<DocumentType>('invoice');
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [invoiceReturnTarget, setInvoiceReturnTarget] = useState<Invoice | null>(null);
  const [purchaseInvoiceModalOpen, setPurchaseInvoiceModalOpen] = useState(false);
  const [purchaseInvoiceModalDocType, setPurchaseInvoiceModalDocType] = useState<PurchaseDocumentType>('purchase_invoice');
  const [purchaseInvoicePreselectedSupplierId, setPurchaseInvoicePreselectedSupplierId] = useState('');
  const [purchaseInvoiceStartAsReturn, setPurchaseInvoiceStartAsReturn] = useState(false);
  const [purchaseInvoiceReturnTarget, setPurchaseInvoiceReturnTarget] = useState<PurchaseInvoice | null>(null);
  const [editingPurchaseInvoice, setEditingPurchaseInvoice] = useState<PurchaseInvoice | null>(null);
  const [focusedBuyingBillId, setFocusedBuyingBillId] = useState<string | null>(null);

  const openInvoiceModal = (type: DocumentType, editing: Invoice | null = null) => {
    setInvoiceReturnTarget(null);
    setInvoiceModalDocType(editing ? editing.type : type);
    setEditingInvoice(editing);
    setInvoiceModalOpen(true);
  };

  const openInvoiceReturn = (originalInvoice: Invoice) => {
    setInvoiceModalDocType('invoice');
    setEditingInvoice(null);
    setInvoiceReturnTarget(originalInvoice);
    setInvoiceModalOpen(true);
  };

  const openPurchaseInvoiceModal = (
    bill: PurchaseInvoice | null,
    options?: {
      docType?: PurchaseDocumentType;
      preselectedSupplierId?: string;
      startAsReturn?: boolean;
      returnAgainst?: PurchaseInvoice;
    }
  ) => {
    if (!bill && !options) {
      setPurchaseInvoiceModalOpen(false);
      setEditingPurchaseInvoice(null);
      return;
    }
    if (bill) {
      setEditingPurchaseInvoice(bill);
      setPurchaseInvoiceModalDocType(bill.docType || 'purchase_invoice');
      setPurchaseInvoicePreselectedSupplierId('');
      setPurchaseInvoiceStartAsReturn(Boolean(bill.isReturn || bill.grandTotal < 0));
      setPurchaseInvoiceReturnTarget(null);
      setPurchaseInvoiceModalOpen(true);
      return;
    }
    const targetDocType = options?.docType || 'purchase_invoice';
    setEditingPurchaseInvoice(null);
    setPurchaseInvoiceModalDocType(targetDocType);
    setPurchaseInvoicePreselectedSupplierId(options?.preselectedSupplierId || '');
    setPurchaseInvoiceStartAsReturn(
      Boolean(options?.returnAgainst) || (targetDocType === 'purchase_invoice' && Boolean(options?.startAsReturn))
    );
    setPurchaseInvoiceReturnTarget(options?.returnAgainst || null);
    setPurchaseInvoiceModalOpen(true);
  };

  const closePurchaseInvoiceModal = () => {
    setPurchaseInvoiceModalOpen(false);
    setEditingPurchaseInvoice(null);
    setPurchaseInvoicePreselectedSupplierId('');
    setPurchaseInvoiceStartAsReturn(false);
    setPurchaseInvoiceReturnTarget(null);
  };

  useEffect(() => {
    if (needsMultiCompanyMigration) {
      localStorage.setItem(STORAGE_KEYS.MULTI_COMPANY_MIGRATED, 'true');
      localStorage.setItem('erp_click_payments_exp_migrated', 'true');
    }
    if (needsAdminUserMigration) {
      localStorage.setItem(STORAGE_KEYS.ADMIN_USER_MIGRATED, 'true');
    }
  }, [needsMultiCompanyMigration, needsAdminUserMigration]);

  // Sync to LocalStorage
  useEffect(() => {
    safeSetItem(STORAGE_KEYS.COMPANIES, JSON.stringify(companies));
  }, [companies]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.ACTIVE_COMPANY_ID, activeCompanyId);
    safeSetItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }, [activeCompanyId, settings]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.BRANCHES, JSON.stringify(allBranches));
  }, [allBranches]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.FISCAL_YEARS, JSON.stringify(allFiscalYears));
  }, [allFiscalYears]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.COST_CENTERS, JSON.stringify(allCostCenters));
  }, [allCostCenters]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.CLIENTS, JSON.stringify(allClients));
  }, [allClients]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.CLIENT_GROUPS, JSON.stringify(allClientGroups));
  }, [allClientGroups]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(allSuppliers));
  }, [allSuppliers]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.SUPPLIER_GROUPS, JSON.stringify(allSupplierGroups));
  }, [allSupplierGroups]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.INVOICES, JSON.stringify(allInvoices));
  }, [allInvoices]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.PURCHASE_INVOICES, JSON.stringify(allPurchaseInvoices));
  }, [allPurchaseInvoices]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.INVENTORY, JSON.stringify(allInventory));
  }, [allInventory]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.WAREHOUSES, JSON.stringify(allWarehouses));
  }, [allWarehouses]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.STOCK_ENTRIES, JSON.stringify(allStockEntries));
  }, [allStockEntries]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.STOCK_RECONCILIATIONS, JSON.stringify(allStockReconciliations));
  }, [allStockReconciliations]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.COA, JSON.stringify(allChartOfAccounts));
  }, [allChartOfAccounts]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.JOURNALS, JSON.stringify(allJournalEntries));
  }, [allJournalEntries]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.PAYMENT_METHODS, JSON.stringify(allPaymentMethods));
  }, [allPaymentMethods]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(allPaymentEntries));
  }, [allPaymentEntries]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.EXPENSES, JSON.stringify(allExpenses));
  }, [allExpenses]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.CUSTODIES, JSON.stringify(allCustodies));
  }, [allCustodies]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.FIXED_ASSETS, JSON.stringify(allFixedAssets));
  }, [allFixedAssets]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.ASSET_CATEGORIES, JSON.stringify(allAssetCategories));
  }, [allAssetCategories]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(allEmployees));
  }, [allEmployees]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.HR_DEPARTMENTS, JSON.stringify(allHrDepartments));
  }, [allHrDepartments]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.HR_SHIFTS, JSON.stringify(allHrShifts));
  }, [allHrShifts]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.HR_CATEGORIES, JSON.stringify(allHrCategories));
  }, [allHrCategories]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.ATTENDANCE_RECORDS, JSON.stringify(allAttendanceRecords));
  }, [allAttendanceRecords]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.HR_PENALTIES_REWARDS, JSON.stringify(allHrPenaltiesRewards));
  }, [allHrPenaltiesRewards]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.EMPLOYEE_EXPENSE_CLAIMS, JSON.stringify(allEmployeeExpenseClaims));
  }, [allEmployeeExpenseClaims]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.HR_LEAVE_REQUESTS, JSON.stringify(allHrLeaveRequests));
  }, [allHrLeaveRequests]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.SALARY_SLIPS, JSON.stringify(allSalarySlips));
  }, [allSalarySlips]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.PROJECTS, JSON.stringify(allProjects));
  }, [allProjects]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.PROJECT_TASKS, JSON.stringify(allProjectTasks));
  }, [allProjectTasks]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.TASK_TYPES, JSON.stringify(allTaskTypes));
  }, [allTaskTypes]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.ITEM_GROUPS, JSON.stringify(allItemGroups));
  }, [allItemGroups]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.ITEM_UNITS, JSON.stringify(allItemUnits));
  }, [allItemUnits]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.PRICE_LISTS, JSON.stringify(allPriceLists));
  }, [allPriceLists]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.ITEM_PRICES, JSON.stringify(allItemPrices));
  }, [allItemPrices]);

  useEffect(() => {
    if (!activeCompany.id) return;
    setAllPriceLists(prev => {
      const compLists = prev.filter(pl => (pl.companyId || 'comp-1') === activeCompany.id);
      const hasSelling = compLists.some(pl => pl.type === 'selling');
      const hasBuying = compLists.some(pl => pl.type === 'buying');
      if (hasSelling && hasBuying) return prev;
      const starters = createStarterPriceLists(activeCompany.id, activeCompany.settings.currency || 'SAR');
      const toAdd = starters.filter(
        st => (st.type === 'selling' && !hasSelling) || (st.type === 'buying' && !hasBuying)
      );
      return toAdd.length > 0 ? [...prev, ...toAdd] : prev;
    });
  }, [activeCompany.id, activeCompany.settings.currency]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.CONTRACTS, JSON.stringify(allContracts));
  }, [allContracts]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.CERTIFICATES, JSON.stringify(allCertificates));
  }, [allCertificates]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.MFG_BOMS, JSON.stringify(allBoms));
  }, [allBoms]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.MFG_WORK_ORDERS, JSON.stringify(allWorkOrders));
  }, [allWorkOrders]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.MFG_WORKSTATIONS, JSON.stringify(allWorkstations));
  }, [allWorkstations]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.MFG_JOB_CARDS, JSON.stringify(allJobCards));
  }, [allJobCards]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.CRM_LEADS, JSON.stringify(allCrmLeads));
  }, [allCrmLeads]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.CRM_OPPORTUNITIES, JSON.stringify(allCrmOpportunities));
  }, [allCrmOpportunities]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.CRM_ACTIVITIES, JSON.stringify(allCrmActivities));
  }, [allCrmActivities]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.CRM_CAMPAIGNS, JSON.stringify(allCrmCampaigns));
  }, [allCrmCampaigns]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.MNT_SCHEDULES, JSON.stringify(allMaintenanceSchedules));
  }, [allMaintenanceSchedules]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.MNT_VISITS, JSON.stringify(allMaintenanceVisits));
  }, [allMaintenanceVisits]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.MNT_ISSUES, JSON.stringify(allMaintenanceIssues));
  }, [allMaintenanceIssues]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.POS_PROFILES, JSON.stringify(allPosProfiles));
  }, [allPosProfiles]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.POS_SESSIONS, JSON.stringify(allPosSessions));
  }, [allPosSessions]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.POS_INVOICES, JSON.stringify(allPosInvoices));
  }, [allPosInvoices]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.HC_DEPARTMENTS, JSON.stringify(allMedicalDepartments));
  }, [allMedicalDepartments]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.HC_SERVICE_UNITS, JSON.stringify(allHealthcareServiceUnits));
  }, [allHealthcareServiceUnits]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.HC_PRACTITIONERS, JSON.stringify(allHealthcarePractitioners));
  }, [allHealthcarePractitioners]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.HC_APPOINTMENT_TYPES, JSON.stringify(allAppointmentTypes));
  }, [allAppointmentTypes]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.HC_PATIENTS, JSON.stringify(allPatients));
  }, [allPatients]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.HC_BOOKINGS, JSON.stringify(allReceptionBookings));
  }, [allReceptionBookings]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.HC_USER_CONFIGS, JSON.stringify(allUserReceptionConfigs));
  }, [allUserReceptionConfigs]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.PRINT_FORMATS, JSON.stringify(allPrintFormats));
  }, [allPrintFormats]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.DOCTYPE_CUSTOMIZATIONS, JSON.stringify(allDocTypeCustomizations));
  }, [allDocTypeCustomizations]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.CUSTOM_REPORTS, JSON.stringify(allCustomReports));
  }, [allCustomReports]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.BUILD_SCRIPTS, JSON.stringify(allBuildScripts));
  }, [allBuildScripts]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.CUSTOM_TRANSLATIONS, JSON.stringify(customTranslations));
  }, [customTranslations]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.WA_PILOT_SETTINGS, JSON.stringify(allWaPilotSettings));
  }, [allWaPilotSettings]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.WA_PILOT_RULES, JSON.stringify(allWaPilotRules));
  }, [allWaPilotRules]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.WA_PILOT_LOGS, JSON.stringify(allWaPilotLogs));
  }, [allWaPilotLogs]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.BIOMETRIC_DEVICES, JSON.stringify(allBiometricDevices));
  }, [allBiometricDevices]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.BIOMETRIC_SETTINGS, JSON.stringify(allBiometricSettings));
  }, [allBiometricSettings]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.BIOMETRIC_SYNC_LOGS, JSON.stringify(allBiometricSyncLogs));
  }, [allBiometricSyncLogs]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.ZATCA_CONFIGS, JSON.stringify(allZatcaConfigs));
  }, [allZatcaConfigs]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.ZATCA_INVOICES, JSON.stringify(allZatcaInvoices));
  }, [allZatcaInvoices]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.ZATCA_LOGS, JSON.stringify(allZatcaLogs.slice(0, 300)));
  }, [allZatcaLogs]);

  useEffect(() => {
    if (!activeCompany.id) return;
    const zatcaInstalledNow = isModuleInstalledInSystem('zatca', systemSettings.installedModules);
    setAllPrintFormats(prev => {
      const compFormats = prev.filter(pf => (pf.companyId || 'comp-1') === activeCompany.id);
      const starters = createStarterPrintFormats(activeCompany.id, zatcaInstalledNow);
      const missing = starters.filter(
        st => !compFormats.some(cf => cf.docType === st.docType)
      );
      if (missing.length === 0) return prev;
      const normalized = missing.map(m => ({
        ...m,
        isDefault: !compFormats.some(cf => cf.docType === m.docType && cf.isDefault)
      }));
      return [...prev, ...normalized];
    });
  }, [activeCompany.id, systemSettings.installedModules]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.ROLES, JSON.stringify(roles));
  }, [roles]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(sanitizeUserForSession(currentUser)));
  }, [currentUser]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.IS_AUTHENTICATED, String(isAuthenticated));
  }, [isAuthenticated]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.LOGS, JSON.stringify(allActivityLogs));
  }, [allActivityLogs]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.NOTIFICATIONS_EVENTS, JSON.stringify(allEventNotifications.slice(0, 120)));
  }, [allEventNotifications]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.NOTIFICATIONS_READ_MAP, JSON.stringify(notificationReadMap));
  }, [notificationReadMap]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.NOTIFICATIONS_DISMISSED_MAP, JSON.stringify(notificationDismissedMap));
  }, [notificationDismissedMap]);

  useEffect(() => {
    safeSetItem(STORAGE_KEYS.NOTIFICATIONS_PREFS, JSON.stringify(notificationPrefs));
  }, [notificationPrefs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LANG, language);
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.DARK, darkMode.toString());
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.DOCTYPE_FULL_PAGE, docTypeFullPage.toString());
  }, [docTypeFullPage]);

  const setLanguage = (lang: Language) => setLanguageState(lang);

  // Scope filter helper
  const inActiveCompany = <T extends { companyId?: string }>(item: T): boolean =>
    Boolean(activeCompany.id) && (item.companyId || 'comp-1') === activeCompany.id;

  // Company-scoped & user-permission-scoped slices exposed to modules
  const branches = useMemo(() => {
    const inComp = allBranches.filter(inActiveCompany);
    if (!currentUser || currentUser.allowedBranchIds === undefined) return inComp;
    const allowedSet = new Set(currentUser.allowedBranchIds);
    return inComp.filter(b => allowedSet.has(b.id));
  }, [allBranches, activeCompany.id, currentUser]);
  const fiscalYears = useMemo(() => allFiscalYears.filter(inActiveCompany), [allFiscalYears, activeCompany.id]);
  const costCenters = useMemo(() => allCostCenters.filter(inActiveCompany), [allCostCenters, activeCompany.id]);
  const clients = useMemo(() => allClients.filter(inActiveCompany), [allClients, activeCompany.id]);
  const clientGroups = useMemo(() => allClientGroups.filter(inActiveCompany), [allClientGroups, activeCompany.id]);
  const invoices = useMemo(
    () =>
      allInvoices
        .filter(inActiveCompany)
        .map(inv => {
          const effectiveStatus = resolveEffectiveInvoiceStatus(inv);
          return effectiveStatus === inv.status ? inv : { ...inv, status: effectiveStatus };
        }),
    [allInvoices, activeCompany.id]
  );
  const suppliers = useMemo(() => allSuppliers.filter(inActiveCompany), [allSuppliers, activeCompany.id]);
  const supplierGroups = useMemo(() => allSupplierGroups.filter(inActiveCompany), [allSupplierGroups, activeCompany.id]);
  const purchaseInvoices = useMemo(
    () => allPurchaseInvoices.filter(inActiveCompany),
    [allPurchaseInvoices, activeCompany.id]
  );
  const inventory = useMemo(() => allInventory.filter(inActiveCompany), [allInventory, activeCompany.id]);
  const warehouses = useMemo(() => allWarehouses.filter(inActiveCompany), [allWarehouses, activeCompany.id]);
  const itemGroups = useMemo(() => allItemGroups.filter(inActiveCompany), [allItemGroups, activeCompany.id]);
  const itemUnits = useMemo(() => allItemUnits.filter(inActiveCompany), [allItemUnits, activeCompany.id]);
  const priceLists = useMemo(() => allPriceLists.filter(inActiveCompany), [allPriceLists, activeCompany.id]);
  const sellingPriceLists = useMemo(() => priceLists.filter(pl => pl.type === 'selling'), [priceLists]);
  const buyingPriceLists = useMemo(() => priceLists.filter(pl => pl.type === 'buying'), [priceLists]);
  const itemPrices = useMemo(() => allItemPrices.filter(inActiveCompany), [allItemPrices, activeCompany.id]);
  const stockEntries = useMemo(() => allStockEntries.filter(inActiveCompany), [allStockEntries, activeCompany.id]);
  const stockReconciliations = useMemo(
    () => allStockReconciliations.filter(inActiveCompany),
    [allStockReconciliations, activeCompany.id]
  );
  const rawChartOfAccounts = useMemo(
    () => allChartOfAccounts.filter(inActiveCompany),
    [allChartOfAccounts, activeCompany.id]
  );

  const expenseCategoryAccounts = useMemo(() => {
    const root5000 =
      rawChartOfAccounts.find(a => a.code === '5000') ||
      rawChartOfAccounts.find(a => a.rootType === 'Expense' && a.isGroup && !a.parentId);

    const isUnder5000 = (node: AccountNode): boolean => {
      if (node.isGroup) return false;
      if (root5000) {
        let curr: AccountNode | undefined = node;
        const visited = new Set<string>();
        while (curr?.parentId) {
          if (visited.has(curr.id)) break;
          visited.add(curr.id);
          if (curr.parentId === root5000.id) return true;
          curr = rawChartOfAccounts.find(a => a.id === curr!.parentId);
        }
      }
      return node.rootType === 'Expense' && node.code !== '5000';
    };

    return rawChartOfAccounts
      .filter(isUnder5000)
      .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
  }, [rawChartOfAccounts]);
  const journalEntries = useMemo(
    () => allJournalEntries.filter(inActiveCompany),
    [allJournalEntries, activeCompany.id]
  );
  const paymentMethods = useMemo(
    () => allPaymentMethods.filter(inActiveCompany),
    [allPaymentMethods, activeCompany.id]
  );
  const paymentEntries = useMemo(
    () => allPaymentEntries.filter(inActiveCompany),
    [allPaymentEntries, activeCompany.id]
  );
  const expenses = useMemo(() => allExpenses.filter(inActiveCompany), [allExpenses, activeCompany.id]);
  const custodies = useMemo(() => allCustodies.filter(inActiveCompany), [allCustodies, activeCompany.id]);
  const fixedAssets = useMemo(() => allFixedAssets.filter(inActiveCompany), [allFixedAssets, activeCompany.id]);
  const assetCategories = useMemo(
    () => allAssetCategories.filter(inActiveCompany),
    [allAssetCategories, activeCompany.id]
  );
  const employees = useMemo(() => allEmployees.filter(inActiveCompany), [allEmployees, activeCompany.id]);
  const hrDepartments = useMemo(() => allHrDepartments.filter(inActiveCompany), [allHrDepartments, activeCompany.id]);
  const hrShifts = useMemo(() => allHrShifts.filter(inActiveCompany), [allHrShifts, activeCompany.id]);
  const hrCategories = useMemo(() => allHrCategories.filter(inActiveCompany), [allHrCategories, activeCompany.id]);
  const attendanceRecords = useMemo(() => allAttendanceRecords.filter(inActiveCompany), [allAttendanceRecords, activeCompany.id]);
  const hrPenaltiesRewards = useMemo(() => allHrPenaltiesRewards.filter(inActiveCompany), [allHrPenaltiesRewards, activeCompany.id]);
  const employeeExpenseClaims = useMemo(() => allEmployeeExpenseClaims.filter(inActiveCompany), [allEmployeeExpenseClaims, activeCompany.id]);
  const hrLeaveRequests = useMemo(() => allHrLeaveRequests.filter(inActiveCompany), [allHrLeaveRequests, activeCompany.id]);
  const salarySlips = useMemo(() => allSalarySlips.filter(inActiveCompany), [allSalarySlips, activeCompany.id]);
  const projects = useMemo(() => allProjects.filter(inActiveCompany), [allProjects, activeCompany.id]);
  const projectTasks = useMemo(() => allProjectTasks.filter(inActiveCompany), [allProjectTasks, activeCompany.id]);
  const taskTypes = useMemo(() => allTaskTypes.filter(inActiveCompany), [allTaskTypes, activeCompany.id]);
  const contracts = useMemo(() => allContracts.filter(inActiveCompany), [allContracts, activeCompany.id]);
  const certificates = useMemo(
    () => allCertificates.filter(inActiveCompany),
    [allCertificates, activeCompany.id]
  );
  const boms = useMemo(() => allBoms.filter(inActiveCompany), [allBoms, activeCompany.id]);
  const workOrders = useMemo(() => allWorkOrders.filter(inActiveCompany), [allWorkOrders, activeCompany.id]);
  const workstations = useMemo(() => allWorkstations.filter(inActiveCompany), [allWorkstations, activeCompany.id]);
  const jobCards = useMemo(() => allJobCards.filter(inActiveCompany), [allJobCards, activeCompany.id]);
  const crmLeads = useMemo(() => allCrmLeads.filter(inActiveCompany), [allCrmLeads, activeCompany.id]);
  const crmOpportunities = useMemo(
    () => allCrmOpportunities.filter(inActiveCompany),
    [allCrmOpportunities, activeCompany.id]
  );
  const crmActivities = useMemo(() => allCrmActivities.filter(inActiveCompany), [allCrmActivities, activeCompany.id]);
  const crmCampaigns = useMemo(() => allCrmCampaigns.filter(inActiveCompany), [allCrmCampaigns, activeCompany.id]);
  const maintenanceSchedules = useMemo(
    () => allMaintenanceSchedules.filter(inActiveCompany),
    [allMaintenanceSchedules, activeCompany.id]
  );
  const maintenanceVisits = useMemo(
    () => allMaintenanceVisits.filter(inActiveCompany),
    [allMaintenanceVisits, activeCompany.id]
  );
  const maintenanceIssues = useMemo(
    () => allMaintenanceIssues.filter(inActiveCompany),
    [allMaintenanceIssues, activeCompany.id]
  );
  const posProfiles = useMemo(() => {
    const inComp = allPosProfiles.filter(inActiveCompany);
    if (!currentUser) return inComp;
    if (currentUser.allowedPosProfileIds !== undefined) {
      const allowedPosSet = new Set(currentUser.allowedPosProfileIds);
      return inComp.filter(p => allowedPosSet.has(p.id));
    }
    if (currentUser.allowedBranchIds !== undefined) {
      const allowedBranchSet = new Set(currentUser.allowedBranchIds);
      return inComp.filter(p => !p.branchId || allowedBranchSet.has(p.branchId));
    }
    return inComp;
  }, [allPosProfiles, activeCompany.id, currentUser]);

  const allowedPosProfileIdSet = useMemo(() => new Set(posProfiles.map(p => p.id)), [posProfiles]);
  const isPosAccessRestricted = Boolean(
    currentUser &&
      (currentUser.allowedPosProfileIds !== undefined || currentUser.allowedBranchIds !== undefined)
  );

  const posSessions = useMemo(
    () =>
      allPosSessions.filter(
        s => inActiveCompany(s) && (!isPosAccessRestricted || allowedPosProfileIdSet.has(s.posProfileId))
      ),
    [allPosSessions, activeCompany.id, isPosAccessRestricted, allowedPosProfileIdSet]
  );
  const posInvoices = useMemo(
    () =>
      allPosInvoices.filter(
        inv => inActiveCompany(inv) && (!isPosAccessRestricted || allowedPosProfileIdSet.has(inv.posProfileId))
      ),
    [allPosInvoices, activeCompany.id, isPosAccessRestricted, allowedPosProfileIdSet]
  );

  const printFormats = useMemo(
    () => allPrintFormats.filter(inActiveCompany),
    [allPrintFormats, activeCompany.id]
  );
  const doctypeCustomizations = useMemo(
    () => allDocTypeCustomizations.filter(inActiveCompany),
    [allDocTypeCustomizations, activeCompany.id]
  );
  const customReports = useMemo(
    () => allCustomReports.filter(inActiveCompany),
    [allCustomReports, activeCompany.id]
  );
  const buildScripts = useMemo(
    () => allBuildScripts.filter(inActiveCompany),
    [allBuildScripts, activeCompany.id]
  );

  const waPilotSettings = useMemo<WaPilotSettings>(() => {
    const cid = activeCompany.id || 'comp-1';
    return normalizeWaPilotSettings(allWaPilotSettings[cid], cid);
  }, [allWaPilotSettings, activeCompany.id]);

  const waPilotRules = useMemo(
    () => allWaPilotRules.filter(inActiveCompany),
    [allWaPilotRules, activeCompany.id]
  );

  const waPilotLogs = useMemo(
    () => allWaPilotLogs.filter(inActiveCompany),
    [allWaPilotLogs, activeCompany.id]
  );

  const biometricDevices = useMemo(
    () => allBiometricDevices.filter(inActiveCompany),
    [allBiometricDevices, activeCompany.id]
  );

  const biometricSettings = useMemo<BiometricSyncSettings>(() => {
    const cid = activeCompany.id || 'comp-1';
    const base = createDefaultBiometricSyncSettings(cid);
    const saved = allBiometricSettings[cid];
    return saved ? { ...base, ...saved, companyId: cid } : base;
  }, [allBiometricSettings, activeCompany.id]);

  const biometricSyncLogs = useMemo(
    () => allBiometricSyncLogs.filter(inActiveCompany),
    [allBiometricSyncLogs, activeCompany.id]
  );

  const getZatcaConfigForCompany = (
    companyId: string,
    settingsOverride?: CompanySettings
  ): ZatcaCompanyConfig => {
    const cid = companyId || 'comp-1';
    const comp = companies.find(c => c.id === cid);
    const compSettings = settingsOverride || comp?.settings || settings;
    const base = createDefaultZatcaConfig(cid, compSettings);
    const saved = allZatcaConfigs[cid];
    return saved ? { ...base, ...saved, companyId: cid } : base;
  };

  const zatcaConfig = useMemo<ZatcaCompanyConfig>(
    () => getZatcaConfigForCompany(activeCompany.id || 'comp-1', settings),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allZatcaConfigs, activeCompany.id, settings, companies]
  );

  const zatcaInvoices = useMemo(
    () => allZatcaInvoices.filter(inActiveCompany),
    [allZatcaInvoices, activeCompany.id]
  );

  const zatcaLogs = useMemo(
    () => allZatcaLogs.filter(inActiveCompany),
    [allZatcaLogs, activeCompany.id]
  );

  // Live Double-Entry Book Balance Computation for Chart of Accounts (الرصيد الدفتري الفعلي)
  const chartOfAccounts = useMemo<AccountNode[]>(() => {
    if (rawChartOfAccounts.length === 0) return [];
    const round2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100;
    const netByAccountId: Record<string, number> = {};

    const resolveLeaf = (
      idOrCode?: string,
      fallbackCode?: string,
      fallbackRootType?: AccountNode['rootType']
    ): AccountNode | undefined => {
      if (idOrCode) {
        const directLeaf = rawChartOfAccounts.find(a => a.id === idOrCode && !a.isGroup);
        if (directLeaf) return directLeaf;
        const byCode = rawChartOfAccounts.find(a => a.code === idOrCode && !a.isGroup);
        if (byCode) return byCode;
        const directAny = rawChartOfAccounts.find(a => a.id === idOrCode);
        if (directAny) return directAny;
        if (idOrCode === 'salaries') {
          return (
            rawChartOfAccounts.find(a => a.code === '5210' && !a.isGroup) ||
            rawChartOfAccounts.find(a => a.code === '5200' && !a.isGroup)
          );
        }
        if (['rent', 'utilities', 'marketing', 'software', 'supplies', 'maintenance', 'taxes', 'logistics', 'other'].includes(idOrCode)) {
          return (
            rawChartOfAccounts.find(a => a.code === '5300' && !a.isGroup) ||
            rawChartOfAccounts.find(a => a.code === '5200' && !a.isGroup)
          );
        }
      }
      if (fallbackCode) {
        const fb = rawChartOfAccounts.find(a => a.code === fallbackCode && !a.isGroup);
        if (fb) return fb;
      }
      if (fallbackRootType) {
        return rawChartOfAccounts.find(a => !a.isGroup && a.rootType === fallbackRootType);
      }
      return undefined;
    };

    const post = (accId: string | undefined, debit: number, credit: number) => {
      if (!accId) return;
      const d = round2(debit);
      const c = round2(credit);
      if (d === 0 && c === 0) return;
      netByAccountId[accId] = (netByAccountId[accId] || 0) + (d - c);
    };

    const journalRefs = new Set<string>();
    const activeCompanyJournals = allJournalEntries.filter(inActiveCompany);
    const activeCompanyPayments = allPaymentEntries.filter(inActiveCompany);
    const activeCompanyInvoices = allInvoices.filter(inActiveCompany);
    const activeCompanyPurchaseInvoices = allPurchaseInvoices.filter(inActiveCompany);
    const activeCompanyPosInvoices = allPosInvoices.filter(inActiveCompany);
    const activeCompanyPaymentMethods = allPaymentMethods.filter(inActiveCompany);
    const inventoryById = new Map<string, InventoryItem>(
      allInventory.filter(inActiveCompany).map(it => [it.id, it])
    );

    // 1. Submitted Journal Entries
    activeCompanyJournals
      .filter(j => j.status === 'submitted')
      .forEach(je => {
        if (je.reference) journalRefs.add(je.reference);
        je.lines.forEach(line => {
          const acc = resolveLeaf(line.accountId, line.accountCode);
          post(acc?.id, line.debit, line.credit);
        });
      });

    // 2. Confirmed Payment Entries (excluding Healthcare duplicates already in Journal Entries)
    activeCompanyPayments
      .filter(
        p =>
          p.status !== 'draft' &&
          p.status !== 'cancelled' &&
          !journalRefs.has(p.paymentNumber) &&
          !(p.paymentNumber.startsWith('REC-HC-') && p.referenceNumber && journalRefs.has(p.referenceNumber))
      )
      .forEach(pay => {
        const amt = round2(pay.amount);
        if (amt <= 0) return;
        const cashOrBank = resolveLeaf(
          pay.bankOrCashAccountId,
          pay.modeOfPayment === 'cash' ? '1110' : '1120',
          'Asset'
        );

        if (pay.type === 'transfer') {
          const targetCashOrBank = resolveLeaf(
            pay.targetBankOrCashAccountId,
            cashOrBank?.code === '1110' ? '1120' : '1110',
            'Asset'
          );
          post(cashOrBank?.id, 0, amt);
          post(targetCashOrBank?.id, amt, 0);
          return;
        }

        const counterAcc =
          pay.partyType === 'client'
            ? resolveLeaf(activeCompany.settings.defaultReceivableAccountId, '1130', 'Asset')
            : pay.partyType === 'supplier'
            ? resolveLeaf(activeCompany.settings.defaultPayableAccountId, '2110', 'Liability')
            : resolveLeaf(pay.category, '5300', 'Expense') || resolveLeaf(undefined, '5200', 'Expense');

        const isReceive = pay.type === 'receive';
        post(cashOrBank?.id, isReceive ? amt : 0, isReceive ? 0 : amt);
        post(counterAcc?.id, isReceive ? 0 : amt, isReceive ? amt : 0);
      });

    // 2B. Confirmed Petty Cash / Custody Transactions (العهد النقدية فقط)
    allCustodies
      .filter(inActiveCompany)
      .filter(custody => (custody.custodyKind || 'cash') !== 'asset')
      .forEach(custody => {
        const custodyAcc =
          resolveLeaf(custody.custodyAccountId, '1160', 'Asset') ||
          resolveLeaf(undefined, '1110', 'Asset');
        (custody.transactions || [])
          .filter(tx => tx.status === 'confirmed')
          .forEach(tx => {
            const amt = round2(tx.amount);
            if (amt <= 0) return;
            if (tx.type === 'issue' || tx.type === 'topup') {
              const srcCash = resolveLeaf(
                tx.bankOrCashAccountId || custody.sourceCashAccountId,
                '1110',
                'Asset'
              );
              post(custodyAcc?.id, amt, 0);
              post(srcCash?.id, 0, amt);
            } else if (tx.type === 'settlement') {
              const expAcc =
                resolveLeaf(tx.expenseAccountId || tx.expenseCategory, '5300', 'Expense') ||
                resolveLeaf(undefined, '5200', 'Expense');
              post(expAcc?.id, amt, 0);
              post(custodyAcc?.id, 0, amt);
            } else if (tx.type === 'return') {
              const retCash = resolveLeaf(
                tx.bankOrCashAccountId || custody.sourceCashAccountId,
                '1110',
                'Asset'
              );
              post(retCash?.id, amt, 0);
              post(custodyAcc?.id, 0, amt);
            }
          });
      });

    // 3. Active Sales Invoices & Sales Returns (Item Default Income Account aware)
    const activeInvoiceIds = new Set<string>();
    activeCompanyInvoices
      .filter(inv => inv.type === 'invoice' && inv.status !== 'draft' && inv.status !== 'cancelled')
      .forEach(inv => {
        activeInvoiceIds.add(inv.id);
        if (journalRefs.has(inv.number)) return;
        const grandTotal = round2(inv.grandTotal);
        if (grandTotal === 0) return;
        const taxAmt = round2(inv.totalTax);
        const netSales = round2(grandTotal - taxAmt);

        const arAcc = resolveLeaf(activeCompany.settings.defaultReceivableAccountId, '1130', 'Asset');
        const defaultSalesAcc = resolveLeaf(activeCompany.settings.defaultIncomeAccountId, '4100', 'Income');
        const vatAcc = resolveLeaf(activeCompany.settings.defaultTaxAccountId, '2120', 'Liability');

        const postNetSalesByItemAccount = (totalNetAbs: number, isReturnEntry: boolean) => {
          if (totalNetAbs <= 0) return;
          const weights = (inv.items || []).map(line => {
            const prod = line.productId ? inventoryById.get(line.productId) : undefined;
            const acc = resolveLeaf(
              prod?.incomeAccountId || activeCompany.settings.defaultIncomeAccountId,
              '4100',
              'Income'
            );
            const w = Math.max(0, Math.abs(line.total || line.quantity * line.unitPrice || 0));
            return { accId: acc?.id || defaultSalesAcc?.id, w };
          });
          const sumW = weights.reduce((s, item) => s + item.w, 0);
          if (weights.length === 0 || sumW <= 0) {
            post(defaultSalesAcc?.id, isReturnEntry ? totalNetAbs : 0, isReturnEntry ? 0 : totalNetAbs);
            return;
          }
          const grouped: Record<string, number> = {};
          weights.forEach(({ accId, w }) => {
            if (!accId || w <= 0) return;
            grouped[accId] = (grouped[accId] || 0) + w;
          });
          const entries = Object.entries(grouped);
          if (entries.length === 0) {
            post(defaultSalesAcc?.id, isReturnEntry ? totalNetAbs : 0, isReturnEntry ? 0 : totalNetAbs);
            return;
          }
          let allocated = 0;
          entries.forEach(([accId, w], idx) => {
            const amt =
              idx === entries.length - 1
                ? round2(totalNetAbs - allocated)
                : round2((totalNetAbs * w) / sumW);
            allocated = round2(allocated + amt);
            if (amt > 0) post(accId, isReturnEntry ? amt : 0, isReturnEntry ? 0 : amt);
          });
        };

        if (grandTotal > 0) {
          post(arAcc?.id, grandTotal, 0);
          if (netSales > 0) postNetSalesByItemAccount(netSales, false);
          if (taxAmt > 0) post(vatAcc?.id, 0, taxAmt);
        } else {
          const absG = Math.abs(grandTotal);
          const absT = Math.abs(taxAmt);
          const absNet = Math.max(0, Math.abs(netSales));
          post(arAcc?.id, 0, absG);
          if (absNet > 0) postNetSalesByItemAccount(absNet, true);
          if (absT > 0) post(vatAcc?.id, absT, 0);
        }
      });

    // 4. Active Purchase Invoices & Purchase Returns (Item Default Cost/Expense Account aware)
    const isPerpetualInventory = activeCompany.settings.enablePerpetualInventory !== false;
    activeCompanyPurchaseInvoices
      .filter(
        bill =>
          (bill.docType || 'purchase_invoice') === 'purchase_invoice' &&
          bill.status !== 'draft' &&
          bill.status !== 'cancelled' &&
          !journalRefs.has(bill.billNumber)
      )
      .forEach(bill => {
        const grandTotal = round2(bill.grandTotal);
        if (grandTotal === 0) return;
        const taxAmt = round2(bill.totalTax);
        const netPurchase = round2(grandTotal - taxAmt);

        const invAcc = resolveLeaf(activeCompany.settings.defaultInventoryAccountId, '1140', 'Asset');
        const defaultExpAcc = resolveLeaf(
          rawChartOfAccounts.find(a => a.code === '5100' && !a.isGroup)?.id ||
            activeCompany.settings.defaultExpenseAccountId,
          '5100',
          'Expense'
        );
        const vatAcc = resolveLeaf(activeCompany.settings.defaultTaxAccountId, '2120', 'Liability');
        const apAcc = resolveLeaf(activeCompany.settings.defaultPayableAccountId, '2110', 'Liability');

        const postNetPurchaseByItemAccount = (totalNetAbs: number, isReturnEntry: boolean) => {
          if (totalNetAbs <= 0) return;
          const weights = (bill.items || []).map(line => {
            const prod = line.productId ? inventoryById.get(line.productId) : undefined;
            const useExpenseAcc = prod?.type === 'service' || !isPerpetualInventory;
            const targetAcc = useExpenseAcc
              ? resolveLeaf(
                  prod?.expenseAccountId || defaultExpAcc?.id || activeCompany.settings.defaultExpenseAccountId,
                  '5100',
                  'Expense'
                )
              : invAcc;
            const w = Math.max(0, Math.abs(line.total || line.quantity * line.unitPrice || 0));
            return { accId: targetAcc?.id || (useExpenseAcc ? defaultExpAcc?.id : invAcc?.id), w };
          });
          const sumW = weights.reduce((s, item) => s + item.w, 0);
          const fallbackAccId = isPerpetualInventory ? invAcc?.id : defaultExpAcc?.id || invAcc?.id;
          if (weights.length === 0 || sumW <= 0) {
            post(fallbackAccId, isReturnEntry ? 0 : totalNetAbs, isReturnEntry ? totalNetAbs : 0);
            return;
          }
          const grouped: Record<string, number> = {};
          weights.forEach(({ accId, w }) => {
            if (!accId || w <= 0) return;
            grouped[accId] = (grouped[accId] || 0) + w;
          });
          const entries = Object.entries(grouped);
          if (entries.length === 0) {
            post(fallbackAccId, isReturnEntry ? 0 : totalNetAbs, isReturnEntry ? totalNetAbs : 0);
            return;
          }
          let allocated = 0;
          entries.forEach(([accId, w], idx) => {
            const amt =
              idx === entries.length - 1
                ? round2(totalNetAbs - allocated)
                : round2((totalNetAbs * w) / sumW);
            allocated = round2(allocated + amt);
            if (amt > 0) post(accId, isReturnEntry ? 0 : amt, isReturnEntry ? amt : 0);
          });
        };

        if (grandTotal > 0) {
          if (netPurchase > 0) postNetPurchaseByItemAccount(netPurchase, false);
          if (taxAmt > 0) post(vatAcc?.id, taxAmt, 0);
          post(apAcc?.id, 0, grandTotal);
        } else {
          const absG = Math.abs(grandTotal);
          const absT = Math.abs(taxAmt);
          const absNet = Math.max(0, Math.abs(netPurchase));
          if (absNet > 0) postNetPurchaseByItemAccount(absNet, true);
          if (absT > 0) post(vatAcc?.id, 0, absT);
          post(apAcc?.id, absG, 0);
        }
      });

    // 5. Active unlinked POS Invoices & Returns (Item Default Income Account aware)
    activeCompanyPosInvoices
      .filter(
        p =>
          (p.status === 'paid' || p.status === 'return') &&
          (!p.linkedInvoiceId || !activeInvoiceIds.has(p.linkedInvoiceId)) &&
          !journalRefs.has(p.posInvoiceNo)
      )
      .forEach(pos => {
        const isReturn = pos.status === 'return' || pos.isReturn;
        const absG = Math.abs(round2(pos.grandTotal));
        const absT = Math.abs(round2(pos.totalTax));
        const absNet = Math.max(0, round2(absG - absT));
        if (absG <= 0) return;

        const firstPayment = pos.payments[0];
        const pm = firstPayment
          ? activeCompanyPaymentMethods.find(
              m => m.id === firstPayment.paymentMethodId || m.code === firstPayment.paymentMethodId
            )
          : undefined;
        const cashAcc = resolveLeaf(
          pm?.defaultAccountId,
          pm?.type === 'bank' || pm?.type === 'card' ? '1120' : '1110',
          'Asset'
        );
        const defaultSalesAcc = resolveLeaf(activeCompany.settings.defaultIncomeAccountId, '4100', 'Income');
        const vatAcc = resolveLeaf(activeCompany.settings.defaultTaxAccountId, '2120', 'Liability');

        post(cashAcc?.id, isReturn ? 0 : absG, isReturn ? absG : 0);
        if (absNet > 0) {
          const weights = (pos.items || []).map(line => {
            const prod = line.productId ? inventoryById.get(line.productId) : undefined;
            const acc = resolveLeaf(
              prod?.incomeAccountId || activeCompany.settings.defaultIncomeAccountId,
              '4100',
              'Income'
            );
            const w = Math.max(0, Math.abs(line.lineTotal || line.quantity * line.unitPrice || 0));
            return { accId: acc?.id || defaultSalesAcc?.id, w };
          });
          const sumW = weights.reduce((s, item) => s + item.w, 0);
          if (weights.length === 0 || sumW <= 0) {
            post(defaultSalesAcc?.id, isReturn ? absNet : 0, isReturn ? 0 : absNet);
          } else {
            const grouped: Record<string, number> = {};
            weights.forEach(({ accId, w }) => {
              if (!accId || w <= 0) return;
              grouped[accId] = (grouped[accId] || 0) + w;
            });
            const entries = Object.entries(grouped);
            if (entries.length === 0) {
              post(defaultSalesAcc?.id, isReturn ? absNet : 0, isReturn ? 0 : absNet);
            } else {
              let allocated = 0;
              entries.forEach(([accId, w], idx) => {
                const amt =
                  idx === entries.length - 1
                    ? round2(absNet - allocated)
                    : round2((absNet * w) / sumW);
                allocated = round2(allocated + amt);
                if (amt > 0) post(accId, isReturn ? amt : 0, isReturn ? 0 : amt);
              });
            }
          }
        }
        if (absT > 0) post(vatAcc?.id, isReturn ? absT : 0, isReturn ? 0 : absT);
      });

    // Recursive roll-up of net (debit - credit) from leaf accounts into parent Group accounts
    const childrenByParentId: Record<string, AccountNode[]> = {};
    rawChartOfAccounts.forEach(node => {
      if (node.parentId) {
        if (!childrenByParentId[node.parentId]) childrenByParentId[node.parentId] = [];
        childrenByParentId[node.parentId].push(node);
      }
    });

    const netCache: Record<string, number> = {};
    const computeSubtreeNet = (accId: string, visited = new Set<string>()): number => {
      if (accId in netCache) return netCache[accId];
      if (visited.has(accId)) return 0;
      visited.add(accId);
      let totalNet = netByAccountId[accId] || 0;
      const children = childrenByParentId[accId] || [];
      children.forEach(child => {
        totalNet += computeSubtreeNet(child.id, visited);
      });
      netCache[accId] = totalNet;
      return totalNet;
    };

    return rawChartOfAccounts.map(acc => {
      const subtreeNet = computeSubtreeNet(acc.id);
      const isDebitNormal = acc.rootType === 'Asset' || acc.rootType === 'Expense';
      const bookBalance = round2(isDebitNormal ? subtreeNet : -subtreeNet);
      return {
        ...acc,
        balance: bookBalance
      };
    });
  }, [
    rawChartOfAccounts,
    allInventory,
    allJournalEntries,
    allPaymentEntries,
    allCustodies,
    allInvoices,
    allPurchaseInvoices,
    allPosInvoices,
    allPaymentMethods,
    activeCompany.id,
    activeCompany.settings
  ]);

  // Healthcare company-scoped slices
  const medicalDepartments = useMemo(
    () => allMedicalDepartments.filter(inActiveCompany),
    [allMedicalDepartments, activeCompany.id]
  );
  const healthcareServiceUnits = useMemo(
    () => allHealthcareServiceUnits.filter(inActiveCompany),
    [allHealthcareServiceUnits, activeCompany.id]
  );
  const healthcarePractitioners = useMemo(
    () => allHealthcarePractitioners.filter(inActiveCompany),
    [allHealthcarePractitioners, activeCompany.id]
  );
  const appointmentTypes = useMemo(
    () => allAppointmentTypes.filter(inActiveCompany),
    [allAppointmentTypes, activeCompany.id]
  );
  const patients = useMemo(
    () => allPatients.filter(inActiveCompany),
    [allPatients, activeCompany.id]
  );
  const receptionBookings = useMemo(() => {
    const inComp = allReceptionBookings.filter(inActiveCompany);
    const cfg = allUserReceptionConfigs.find(
      c => c.userId === currentUser?.id && (!c.companyId || c.companyId === activeCompany.id)
    );
    if (currentUser?.role !== 'super_admin' && cfg) {
      if (Array.isArray(cfg.allowedServiceUnitIds)) {
        return inComp.filter(b =>
          b.serviceUnitId ? cfg.allowedServiceUnitIds!.includes(b.serviceUnitId) : false
        );
      }
      if (cfg.laboratoryServiceUnitId) {
        return inComp.filter(b => b.serviceUnitId === cfg.laboratoryServiceUnitId);
      }
    }
    return inComp;
  }, [allReceptionBookings, allUserReceptionConfigs, activeCompany.id, currentUser]);
  const userReceptionConfigs = useMemo(
    () => allUserReceptionConfigs.filter(c => !c.companyId || c.companyId === activeCompany.id),
    [allUserReceptionConfigs, activeCompany.id]
  );
  const visibleUsers = useMemo(
    () => (isSystemAdministrator(currentUser) ? users : users.filter(u => !isSystemAdministrator(u))),
    [users, currentUser]
  );

  const activityLogs = useMemo(() => {
    const scoped = allActivityLogs.filter(inActiveCompany);
    if (isSystemAdministrator(currentUser)) return scoped;
    return scoped.filter(log => {
      const txt = `${log.action || ''} ${log.details || ''}`.toLowerCase();
      return !txt.includes('@administrator') && !txt.includes('administrator (') && log.details !== 'user-1';
    });
  }, [allActivityLogs, activeCompany.id, currentUser]);

  const dismissToast = (toastId: string) => {
    setActiveToasts(prev => prev.filter(t => t.id !== toastId));
  };

  const updateNotificationPrefs: ErpContextType['updateNotificationPrefs'] = patch => {
    setNotificationPrefs(prev =>
      normalizeNotificationPreferences(typeof patch === 'function' ? patch(prev) : { ...prev, ...patch })
    );
  };

  const notifyEvent: ErpContextType['notifyEvent'] = params => {
    const companyId = params.companyId || activeCompany.id;
    const category = params.category;
    const severity: ErpNotificationSeverity = params.severity || 'info';
    const nowIso = new Date().toISOString();
    const titleEn = params.titleEn || params.titleAr;
    const messageEn = params.messageEn || params.messageAr;
    const notif: ErpNotification = {
      id: `ntf-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      companyId,
      titleAr: params.titleAr,
      titleEn,
      messageAr: params.messageAr,
      messageEn,
      category,
      severity,
      targetTab: params.targetTab,
      targetSubTab: params.targetSubTab,
      moduleKey: params.moduleKey || params.targetTab,
      refNumber: params.refNumber,
      createdAt: nowIso,
      isLiveAlert: false
    };

    setAllEventNotifications(prev => {
      const latest = prev[0];
      if (
        latest &&
        latest.companyId === companyId &&
        latest.titleAr === notif.titleAr &&
        latest.messageAr === notif.messageAr &&
        Date.now() - Date.parse(latest.createdAt) < 1500
      ) {
        return prev;
      }
      return [notif, ...prev.slice(0, 119)];
    });

    const isCategoryEnabled =
      notificationPrefs.enableSystemNotification !== false &&
      notificationPrefs.categories[category] !== false;
    if (!params.silent && isCategoryEnabled) {
      if (notificationPrefs.enableToasts) {
        const toastId = `toast-${notif.id}`;
        setActiveToasts(prev => [{ id: toastId, notification: notif, expiresAt: Date.now() + 4800 }, ...prev].slice(0, 3));
        window.setTimeout(() => {
          setActiveToasts(prev => prev.filter(t => t.id !== toastId));
        }, 4800);
      }
      if (notificationPrefs.enableSound) {
        playNotificationSound(severity);
      }
      if (
        notificationPrefs.enableDesktopPush &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        window.Notification.permission === 'granted'
      ) {
        try {
          new window.Notification(language === 'ar' ? notif.titleAr : notif.titleEn, {
            body: language === 'ar' ? notif.messageAr : notif.messageEn
          });
        } catch {
          // Ignore browser desktop notification restriction
        }
      }
    }
  };

  const addLog = (action: string, details: string, type: ActivityLog['type'], overrideCompanyId?: string) => {
    const targetCompId = overrideCompanyId || activeCompany.id;
    const newLog: ActivityLog = {
      id: 'log-' + Date.now() + '-' + Math.floor(Math.random() * 100),
      companyId: targetCompId,
      timestamp: language === 'ar' ? 'الآن' : 'Just now',
      action,
      details,
      type
    };
    setAllActivityLogs(prev => [newLog, ...prev.slice(0, 60)]);
    const meta = mapActivityLogToNotificationMeta(type, action);
    notifyEvent({
      titleAr: action,
      titleEn: action,
      messageAr: details || action,
      messageEn: details || action,
      category: meta.category,
      severity: meta.severity,
      targetTab: meta.targetTab as NavTab,
      targetSubTab: meta.targetSubTab,
      moduleKey: meta.moduleKey,
      companyId: targetCompId
    });
  };

  const formatCurrency = (amount: number): string => {
    const precision =
      systemSettings.currencyPrecision !== '' && systemSettings.currencyPrecision !== undefined
        ? Number(systemSettings.currencyPrecision)
        : Number(systemSettings.floatPrecision ?? 2);
    const maxDigits = Number.isFinite(precision) ? Math.min(Math.max(precision, 0), 4) : 2;
    const formatted = new Intl.NumberFormat(language === 'ar' ? 'ar-SA' : 'en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: maxDigits
    }).format(amount);
    return `${formatted} ${settings.currencySymbol}`;
  };

  // User permissions & allowed companies
  const allowedCompanies = useMemo(() => {
    if (!currentUser || currentUser.allowedCompanyIds === undefined) {
      return companies;
    }
    const allowedSet = new Set(currentUser.allowedCompanyIds);
    return companies.filter(c => allowedSet.has(c.id));
  }, [companies, currentUser]);

  const currentUserPermissions = useMemo<Record<string, UserPermission>>(() => {
    const roleCfg = roles.find(r => r.role === currentUser?.role);
    return currentUser?.customPermissions || roleCfg?.permissions || {};
  }, [roles, currentUser]);

  const hasPermission = (moduleKey: string, action: keyof UserPermission = 'view'): boolean => {
    if (!currentUser) return false;
    if (moduleKey === 'build') {
      return isSystemAdministrator(currentUser);
    }
    if (currentUser.role === 'super_admin' && !currentUser.customPermissions) {
      return true;
    }

    // Legacy alias resolution for any healthcare sub-keys
    let targetModule = moduleKey;
    let targetAction: keyof UserPermission = action;
    if (moduleKey === 'healthcare_setup') {
      targetModule = 'healthcare';
    } else if (moduleKey === 'healthcare_reports') {
      targetModule = 'healthcare';
      targetAction = 'reports';
    } else if (moduleKey === 'healthcare_settings') {
      targetModule = 'healthcare';
      targetAction = 'settings';
    }

    const perm = currentUserPermissions[targetModule];
    if (perm !== undefined) {
      if (targetAction === 'reports') {
        if (perm.reports !== undefined) return Boolean(perm.reports);
        if (targetModule === 'healthcare' && currentUserPermissions.healthcare_reports) {
          return Boolean(currentUserPermissions.healthcare_reports.view);
        }
        return Boolean(perm.view);
      }
      if (targetAction === 'settings') {
        if (perm.settings !== undefined) return Boolean(perm.settings);
        if (targetModule === 'healthcare' && currentUserPermissions.healthcare_settings) {
          return Boolean(
            currentUserPermissions.healthcare_settings.view ||
              currentUserPermissions.healthcare_settings.edit
          );
        }
        return Boolean(perm.edit);
      }
      return Boolean(perm[targetAction]);
    }
    return false;
  };

  const installedModules = useMemo<string[]>(() => {
    return Array.isArray(systemSettings.installedModules)
      ? systemSettings.installedModules
      : [...DEFAULT_INSTALLED_MODULES];
  }, [systemSettings.installedModules]);

  const isModuleInstalled = (moduleKey: string): boolean =>
    isModuleInstalledInSystem(moduleKey, installedModules);

  const isModuleEnabledForCompany = (moduleKey: string): boolean =>
    isModuleEnabledForCompanySettings(moduleKey, settings, installedModules);

  const installAppModule = (moduleKey: string) => {
    const resolved = resolveBaseModuleKey(moduleKey);
    if (!resolved) return;
    setSystemSettings(prev => {
      const current = Array.isArray(prev.installedModules)
        ? prev.installedModules
        : [...DEFAULT_INSTALLED_MODULES];
      if (current.includes(resolved)) return prev;
      return {
        ...prev,
        installedModules: [...current, resolved]
      };
    });
    if (resolved === 'zatca') {
      setAllPrintFormats(prev =>
        prev.map(pf => {
          if (pf.isSystem && pf.docType === 'sales_invoice' && pf.layoutPreset === 'classic') {
            return {
              ...pf,
              layoutPreset: 'zatca_bilingual' as const,
              titleOverrideAr: pf.titleOverrideAr || 'فاتورة ضريبية',
              titleOverrideEn: pf.titleOverrideEn || 'TAX INVOICE',
              showQrCode: true,
              showBankDetails: true
            };
          }
          if (pf.isSystem && pf.docType === 'pos_receipt') {
            return { ...pf, showQrCode: true };
          }
          return pf;
        })
      );
    }
    if ((ALL_DOMAIN_MODULE_KEYS as readonly string[]).includes(resolved)) {
      setCompanies(prev =>
        prev.map(comp => {
          const existing = comp.settings.enabledModules;
          if (Array.isArray(existing) && !existing.includes(resolved)) {
            return {
              ...comp,
              settings: {
                ...comp.settings,
                enabledModules: [...existing, resolved]
              }
            };
          }
          return comp;
        })
      );
    }
    addLog('تثبيت تطبيق / موديول في النظام', resolved, 'build');
  };

  const uninstallAppModule = (moduleKey: string) => {
    const resolved = resolveBaseModuleKey(moduleKey);
    if (!resolved || ALWAYS_PINNED_SYSTEM_MODULES.includes(resolved)) return;
    setSystemSettings(prev => {
      const current = Array.isArray(prev.installedModules)
        ? prev.installedModules
        : [...DEFAULT_INSTALLED_MODULES];
      return {
        ...prev,
        installedModules: current.filter(m => m !== resolved)
      };
    });
    if (resolved === 'zatca') {
      setAllPrintFormats(prev =>
        prev.map(pf => {
          const isZatcaPreset = pf.layoutPreset === 'zatca_bilingual';
          const isZatcaSysTitle =
            pf.isSystem &&
            pf.docType === 'sales_invoice' &&
            (pf.titleOverrideAr === 'فاتورة ضريبية' || pf.titleOverrideEn === 'TAX INVOICE');
          if (!isZatcaPreset && !pf.showQrCode && !isZatcaSysTitle) return pf;
          return {
            ...pf,
            layoutPreset: isZatcaPreset ? ('classic' as const) : pf.layoutPreset,
            showQrCode: false,
            titleOverrideAr:
              pf.isSystem && pf.docType === 'sales_invoice' && pf.titleOverrideAr === 'فاتورة ضريبية'
                ? undefined
                : pf.titleOverrideAr,
            titleOverrideEn:
              pf.isSystem && pf.docType === 'sales_invoice' && pf.titleOverrideEn === 'TAX INVOICE'
                ? undefined
                : pf.titleOverrideEn
          };
        })
      );
    }
    if (resolveBaseModuleKey(activeTab) === resolved) {
      if (isSystemAdministrator(currentUser)) {
        setActiveTabState('build');
        setBuildSubTab('installed_apps');
      } else {
        setActiveTabState(layoutMode === 'icons' ? 'apps' : 'dashboard');
      }
    }
    addLog('إلغاء تثبيت تطبيق / موديول من النظام', resolved, 'build');
  };

  const resetInstalledAppModules = () => {
    setSystemSettings(prev => ({
      ...prev,
      installedModules: [...DEFAULT_INSTALLED_MODULES]
    }));
    if (DEFAULT_INSTALLED_MODULES.includes('zatca')) {
      setAllPrintFormats(prev =>
        prev.map(pf => {
          if (pf.isSystem && pf.docType === 'sales_invoice' && pf.layoutPreset === 'classic') {
            return {
              ...pf,
              layoutPreset: 'zatca_bilingual' as const,
              titleOverrideAr: pf.titleOverrideAr || 'فاتورة ضريبية',
              titleOverrideEn: pf.titleOverrideEn || 'TAX INVOICE',
              showQrCode: true,
              showBankDetails: true
            };
          }
          if (pf.isSystem && pf.docType === 'pos_receipt') {
            return { ...pf, showQrCode: true };
          }
          return pf;
        })
      );
    } else {
      setAllPrintFormats(prev =>
        prev.map(pf => {
          const isZatcaPreset = pf.layoutPreset === 'zatca_bilingual';
          const isZatcaSysTitle =
            pf.isSystem &&
            pf.docType === 'sales_invoice' &&
            (pf.titleOverrideAr === 'فاتورة ضريبية' || pf.titleOverrideEn === 'TAX INVOICE');
          if (!isZatcaPreset && !pf.showQrCode && !isZatcaSysTitle) return pf;
          return {
            ...pf,
            layoutPreset: isZatcaPreset ? ('classic' as const) : pf.layoutPreset,
            showQrCode: false,
            titleOverrideAr:
              pf.isSystem && pf.docType === 'sales_invoice' && pf.titleOverrideAr === 'فاتورة ضريبية'
                ? undefined
                : pf.titleOverrideAr,
            titleOverrideEn:
              pf.isSystem && pf.docType === 'sales_invoice' && pf.titleOverrideEn === 'TAX INVOICE'
                ? undefined
                : pf.titleOverrideEn
          };
        })
      );
    }
    addLog('استعادة التطبيقات المثبتة الافتراضية', DEFAULT_INSTALLED_MODULES.join(', '), 'build');
  };

  // Real-time Notifications (Live ERP Monitors + Action Events scoped by company & RBAC)
  const scopedNotificationKey = (id: string) =>
    `${activeCompany.id}::${currentUser?.id || 'anon'}::${id}`;

  const rawLiveAlerts = useMemo(
    () =>
      buildLiveErpAlerts({
        companyId: activeCompany.id,
        currencySymbol: settings.currencySymbol,
        systemSettings,
        inventory,
        invoices,
        purchaseInvoices,
        hrLeaveRequests,
        employeeExpenseClaims,
        biometricSyncLogs,
        maintenanceIssues,
        receptionBookings,
        projects,
        waPilotLogs,
        eventReminders: notificationPrefs.eventReminders,
        openDocuments: notificationPrefs.openDocuments
      }),
    [
      activeCompany.id,
      settings.currencySymbol,
      systemSettings,
      inventory,
      invoices,
      purchaseInvoices,
      hrLeaveRequests,
      employeeExpenseClaims,
      biometricSyncLogs,
      maintenanceIssues,
      receptionBookings,
      projects,
      waPilotLogs,
      notificationPrefs.eventReminders,
      notificationPrefs.openDocuments
    ]
  );

  const notifications = useMemo<ErpNotification[]>(() => {
    if (notificationPrefs.enableSystemNotification === false) return [];
    const scopedEvents = allEventNotifications.filter(inActiveCompany);
    const merged = [...rawLiveAlerts, ...scopedEvents];
    return merged
      .filter(item => {
        if (notificationPrefs.categories[item.category] === false) return false;
        const key = scopedNotificationKey(item.id);
        if (notificationDismissedMap[key]) return false;
        const mod = item.moduleKey || item.targetTab || 'dashboard';
        if (mod !== 'dashboard' && mod !== 'apps') {
          if (!isModuleEnabledForCompany(mod)) return false;
          if (!hasPermission(mod, 'view')) return false;
        }
        return true;
      })
      .map(item => {
        const key = scopedNotificationKey(item.id);
        return {
          ...item,
          readAt: item.readAt || notificationReadMap[key]
        };
      })
      .sort((a, b) => {
        const aUnread = a.readAt ? 0 : 1;
        const bUnread = b.readAt ? 0 : 1;
        if (aUnread !== bUnread) return bUnread - aUnread;
        const sevRank: Record<ErpNotificationSeverity, number> = {
          urgent: 4,
          warning: 3,
          success: 2,
          info: 1
        };
        if (a.isLiveAlert && b.isLiveAlert && sevRank[a.severity] !== sevRank[b.severity]) {
          return sevRank[b.severity] - sevRank[a.severity];
        }
        return Date.parse(b.createdAt) - Date.parse(a.createdAt);
      });
  }, [
    rawLiveAlerts,
    allEventNotifications,
    activeCompany.id,
    currentUser?.id,
    notificationPrefs.enableSystemNotification,
    notificationPrefs.categories,
    notificationDismissedMap,
    notificationReadMap,
    roles,
    currentUser,
    settings,
    installedModules
  ]);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter(n => !n.readAt).length,
    [notifications]
  );

  const markNotificationRead = (id: string) => {
    const key = scopedNotificationKey(id);
    const nowIso = new Date().toISOString();
    setNotificationReadMap(prev => (prev[key] ? prev : { ...prev, [key]: nowIso }));
  };

  const markAllNotificationsRead = () => {
    const nowIso = new Date().toISOString();
    setNotificationReadMap(prev => {
      const next = { ...prev };
      notifications.forEach(n => {
        const key = scopedNotificationKey(n.id);
        if (!next[key]) next[key] = nowIso;
      });
      return next;
    });
  };

  const dismissNotification = (id: string) => {
    const key = scopedNotificationKey(id);
    setNotificationDismissedMap(prev => ({ ...prev, [key]: true }));
    setAllEventNotifications(prev => prev.filter(n => n.id !== id));
  };

  const clearReadNotifications = () => {
    const readEventIds = new Set(notifications.filter(n => Boolean(n.readAt) && !n.isLiveAlert).map(n => n.id));
    setNotificationDismissedMap(prev => {
      const next = { ...prev };
      notifications
        .filter(n => Boolean(n.readAt))
        .forEach(n => {
          next[scopedNotificationKey(n.id)] = true;
        });
      return next;
    });
    if (readEventIds.size > 0) {
      setAllEventNotifications(prev => prev.filter(n => !readEventIds.has(n.id)));
    }
  };

  const navigateFromNotification = (notification: ErpNotification) => {
    markNotificationRead(notification.id);
    const target = (notification.targetTab || 'dashboard') as NavTab;
    const sub = notification.targetSubTab;
    if (sub) {
      switch (target) {
        case 'accounting':
          setAccountingSubTab(sub as AccountingSubTab);
          break;
        case 'selling':
          setSellingSubTab(sub as SellingSubTab);
          break;
        case 'buying':
          setBuyingSubTab(sub as BuyingSubTab);
          break;
        case 'stock':
          setStockSubTab(sub as StockSubTab);
          break;
        case 'hr':
          setHrSubTab(sub as HrSubTab);
          break;
        case 'payroll':
          setPayrollSubTab(sub as PayrollSubTab);
          break;
        case 'projects':
          setProjectsSubTab(sub as ProjectsSubTab);
          break;
        case 'manufacturing':
          setManufacturingSubTab(sub as ManufacturingSubTab);
          break;
        case 'crm':
          setCrmSubTab(sub as CrmSubTab);
          break;
        case 'maintenance':
          setMaintenanceSubTab(sub as MaintenanceSubTab);
          break;
        case 'healthcare':
          setHealthcareSubTab(sub as HealthcareSubTab);
          break;
        case 'wa_pilot':
          setWaPilotSubTab(sub as WaPilotSubTab);
          break;
        case 'ai':
          setAiSubTab(sub as AiSubTab);
          break;
        default:
          break;
      }
    }
    setActiveTab(target);
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    if (allowedCompanies.length > 0 && !allowedCompanies.some(c => c.id === activeCompanyId)) {
      setActiveCompanyId(allowedCompanies[0].id);
    }
  }, [isAuthenticated, allowedCompanies, activeCompanyId]);

  // ----------------------------------------------------
  // MULTI-COMPANY ACTIONS
  // ----------------------------------------------------
  const switchCompany = (companyId: string, options?: { preserveModal?: boolean }) => {
    const target = allowedCompanies.find(c => c.id === companyId);
    if (!target) return;
    setActiveCompanyId(companyId);
    if (!isModuleEnabledForCompanySettings(activeTab, target.settings, installedModules)) {
      setActiveTabState(layoutMode === 'icons' ? 'apps' : 'dashboard');
    }
    if (!options?.preserveModal) {
      setPreviewInvoice(null);
      setEditingInvoice(null);
      setInvoiceModalOpen(false);
    }
  };

  const addCompany = (data: {
    code: string;
    abbr?: string;
    parentCompanyId?: string;
    isGroup?: boolean;
    settings: CompanySettings;
    createStarterSetup?: boolean;
    attachments?: AttachmentItem[];
  }): Company => {
    const newId = 'comp-' + Date.now().toString().slice(-5);
    const derivedAbbr = (
      data.abbr ||
      data.settings.abbr ||
      data.code.replace(/[^A-Za-z0-9]/g, '').slice(0, 5) ||
      'COMP'
    ).toUpperCase();

    let enrichedSettings: CompanySettings = {
      ...data.settings,
      abbr: derivedAbbr,
      fiscalYear: data.settings.fiscalYear || '2026'
    };

    const starterFy: FiscalYear = {
      id: `fy-${newId}-2026`,
      companyId: newId,
      name: enrichedSettings.fiscalYear || '2026',
      yearStartDate: `${enrichedSettings.fiscalYear || '2026'}-01-01`,
      yearEndDate: `${enrichedSettings.fiscalYear || '2026'}-12-31`,
      isClosed: false,
      isDefault: true
    };
    setAllFiscalYears(prev => [...prev, starterFy]);

    if (data.createStarterSetup !== false) {
      const starterCoa = createStarterChartOfAccounts(newId);
      const starterCCs = createStarterCostCenters(newId);
      const cashAcc = starterCoa.find(a => a.code === '1110')?.id;
      const bankAcc = starterCoa.find(a => a.code === '1120')?.id;
      const arAcc = starterCoa.find(a => a.code === '1130')?.id;
      const invAcc = starterCoa.find(a => a.code === '1140')?.id;
      const apAcc = starterCoa.find(a => a.code === '2110')?.id;
      const taxAcc = starterCoa.find(a => a.code === '2120')?.id;
      const incAcc = starterCoa.find(a => a.code === '4100')?.id;
      const expAcc = starterCoa.find(a => a.code === '5100')?.id;
      const payAcc = starterCoa.find(a => a.code === '5210')?.id;
      const defaultLeafCC = starterCCs.find(cc => !cc.isGroup)?.id;

      const starterPaymentMethods = createStarterPaymentMethods(newId, cashAcc, bankAcc);
      const starterWarehouse: Warehouse = {
        id: `wh-${newId}-main`,
        companyId: newId,
        code: 'WH-01',
        name: language === 'ar' ? `المستودع الرئيسي - ${data.settings.name}` : `Main Warehouse - ${data.settings.nameEn || data.settings.name}`,
        location: data.settings.address || 'المقر الرئيسي',
        isDefault: true
      };

      const starterBranch: Branch = {
        id: `br-${newId}-main`,
        companyId: newId,
        code: `BR-${derivedAbbr.slice(0, 3)}-01`,
        nameAr: `الفرع الرئيسي - ${data.settings.name}`,
        nameEn: `Main Branch - ${data.settings.nameEn || data.settings.name}`,
        city: data.settings.country || '',
        address: data.settings.address || '',
        phone: data.settings.phone || '',
        costCenterId: defaultLeafCC,
        warehouseId: starterWarehouse.id,
        isDefault: true,
        isActive: true,
        createdAt: new Date().toISOString()
      };

      enrichedSettings = {
        ...enrichedSettings,
        chartOfAccountsTemplate: enrichedSettings.chartOfAccountsTemplate || 'standard_arabic',
        defaultCashAccountId: enrichedSettings.defaultCashAccountId || cashAcc,
        defaultBankAccountId: enrichedSettings.defaultBankAccountId || bankAcc,
        defaultReceivableAccountId: enrichedSettings.defaultReceivableAccountId || arAcc,
        defaultInventoryAccountId: enrichedSettings.defaultInventoryAccountId || invAcc,
        defaultPayableAccountId: enrichedSettings.defaultPayableAccountId || apAcc,
        defaultTaxAccountId: enrichedSettings.defaultTaxAccountId || taxAcc,
        defaultIncomeAccountId: enrichedSettings.defaultIncomeAccountId || incAcc,
        defaultExpenseAccountId: enrichedSettings.defaultExpenseAccountId || expAcc,
        defaultPayrollAccountId: enrichedSettings.defaultPayrollAccountId || payAcc,
        defaultCostCenterId: enrichedSettings.defaultCostCenterId || defaultLeafCC,
        defaultWarehouseId: enrichedSettings.defaultWarehouseId || starterWarehouse.id,
        stockValuationMethod: enrichedSettings.stockValuationMethod || 'Moving Average',
        enablePerpetualInventory: enrichedSettings.enablePerpetualInventory ?? true,
        allowNegativeStock: enrichedSettings.allowNegativeStock ?? false
      };

      setAllChartOfAccounts(prev => [...prev, ...starterCoa]);
      setAllCostCenters(prev => [...prev, ...starterCCs]);
      setAllPaymentMethods(prev => [...prev, ...starterPaymentMethods]);
      setAllWarehouses(prev => [...prev, starterWarehouse]);
      setAllBranches(prev => [...prev, starterBranch]);
      setAllHrCategories(prev => [...prev, ...createStarterHrCategories(newId)]);
      setAllTaskTypes(prev => [...prev, ...createStarterTaskTypes(newId)]);
      setAllItemGroups(prev => [...prev, ...createStarterItemGroups(newId)]);
      setAllItemUnits(prev => [...prev, ...createStarterItemUnits(newId)]);
      setAllClientGroups(prev => [...prev, ...createStarterClientGroups(newId)]);
      setAllSupplierGroups(prev => [...prev, ...createStarterSupplierGroups(newId)]);
      setAllPriceLists(prev => [
        ...prev,
        ...createStarterPriceLists(newId, enrichedSettings.currency || 'SAR')
      ]);
      setAllAssetCategories(prev => [...prev, ...createStarterAssetCategories(newId)]);
      setAllPrintFormats(prev => [
        ...prev,
        ...createStarterPrintFormats(newId, isModuleInstalled('zatca'))
      ]);
    }

    const newCompany: Company = {
      id: newId,
      code: data.code || `COMP-${companies.length + 1}`,
      abbr: derivedAbbr,
      parentCompanyId: data.parentCompanyId || undefined,
      isGroup: Boolean(data.isGroup),
      isActive: true,
      createdAt: new Date().toISOString(),
      settings: enrichedSettings,
      attachments: data.attachments
    };
    setCompanies(prev => [...prev, newCompany]);
    setAllZatcaConfigs(prev => ({
      ...prev,
      [newId]: createDefaultZatcaConfig(newId, enrichedSettings)
    }));
    if (companies.length === 0 || !activeCompanyId) {
      setActiveCompanyId(newId);
    }

    if (currentUser && Array.isArray(currentUser.allowedCompanyIds)) {
      const nextIds = [...currentUser.allowedCompanyIds, newId];
      setCurrentUser(prev => ({ ...prev, allowedCompanyIds: nextIds }));
      setUsers(prev =>
        prev.map(u => (u.id === currentUser.id ? { ...u, allowedCompanyIds: nextIds } : u))
      );
    }

    addLog('إضافة شركة جديدة للنظام', `${newCompany.settings.name} (${derivedAbbr})`, 'company', newId);
    return newCompany;
  };

  const updateCompany = (
    id: string,
    updated: Partial<Omit<Company, 'settings'>> & { settings?: Partial<CompanySettings> }
  ) => {
    setCompanies(prev =>
      prev.map(c => {
        if (c.id !== id) return c;
        const nextSettings = updated.settings ? { ...c.settings, ...updated.settings } : c.settings;
        const nextAbbr = c.abbr || nextSettings.abbr || updated.abbr || updated.settings?.abbr;
        return {
          ...c,
          ...updated,
          code: c.code,
          abbr: nextAbbr,
          settings: { ...nextSettings, abbr: nextAbbr }
        };
      })
    );
    addLog('تحديث بيانات شركة', updated.settings?.name || id, 'company', id);
  };

  const getCompanyTransactionSummary = (companyId: string): CompanyTransactionSummary => {
    const match = <T extends { companyId?: string }>(item: T) => (item.companyId || 'comp-1') === companyId;
    const invoicesCount = allInvoices.filter(match).length;
    const purchaseInvoicesCount = allPurchaseInvoices.filter(match).length;
    const journalEntriesCount = allJournalEntries.filter(match).length;
    const paymentEntriesCount = allPaymentEntries.filter(match).length;
    const expensesCount = allExpenses.filter(match).length;
    const posInvoicesCount = allPosInvoices.filter(match).length;
    const posSessionsCount = allPosSessions.filter(match).length;
    const stockEntriesCount = allStockEntries.filter(match).length;
    const stockReconciliationsCount = allStockReconciliations.filter(match).length;
    const salarySlipsCount = allSalarySlips.filter(match).length;
    const employeeExpenseClaimsCount = allEmployeeExpenseClaims.filter(match).length;
    const hrPenaltiesRewardsCount = allHrPenaltiesRewards.filter(match).length;
    const receptionBookingsCount = allReceptionBookings.filter(match).length;
    const certificatesCount = allCertificates.filter(match).length;
    const workOrdersCount = allWorkOrders.filter(match).length;
    const jobCardsCount = allJobCards.filter(match).length;
    const fixedAssetsCount = allFixedAssets.filter(match).length;
    const custodiesCount = allCustodies.filter(match).length;

    const nonZeroBalancesCount =
      allClients.filter(c => match(c) && ((c.totalBilled || 0) !== 0 || (c.totalPaid || 0) !== 0 || (c.balanceDue || 0) !== 0)).length +
      allSuppliers.filter(s => match(s) && ((s.totalPurchased || 0) !== 0 || (s.totalPaid || 0) !== 0 || (s.balanceDue || 0) !== 0)).length +
      allInventory.filter(it => match(it) && (it.stockQuantity || 0) !== 0).length +
      allChartOfAccounts.filter(acc => match(acc) && (acc.balance || 0) !== 0).length +
      allProjects.filter(p => match(p) && (p.spent || 0) !== 0).length;

    const total =
      invoicesCount +
      purchaseInvoicesCount +
      journalEntriesCount +
      paymentEntriesCount +
      expensesCount +
      custodiesCount +
      posInvoicesCount +
      posSessionsCount +
      stockEntriesCount +
      stockReconciliationsCount +
      salarySlipsCount +
      employeeExpenseClaimsCount +
      hrPenaltiesRewardsCount +
      receptionBookingsCount +
      certificatesCount +
      workOrdersCount +
      jobCardsCount +
      fixedAssetsCount +
      nonZeroBalancesCount;

    return {
      invoices: invoicesCount,
      purchaseInvoices: purchaseInvoicesCount,
      journalEntries: journalEntriesCount,
      paymentEntries: paymentEntriesCount,
      expenses: expensesCount,
      posInvoices: posInvoicesCount,
      posSessions: posSessionsCount,
      stockEntries: stockEntriesCount,
      stockReconciliations: stockReconciliationsCount,
      salarySlips: salarySlipsCount,
      employeeExpenseClaims: employeeExpenseClaimsCount,
      hrPenaltiesRewards: hrPenaltiesRewardsCount,
      receptionBookings: receptionBookingsCount,
      certificates: certificatesCount,
      workOrders: workOrdersCount,
      jobCards: jobCardsCount,
      fixedAssets: fixedAssetsCount,
      custodies: custodiesCount,
      nonZeroBalances: nonZeroBalancesCount,
      total
    };
  };

  const clearCompanyTransactions = (companyId: string): CompanyTransactionSummary => {
    const summary = getCompanyTransactionSummary(companyId);
    const keepOther = <T extends { companyId?: string }>(item: T) => (item.companyId || 'comp-1') !== companyId;
    const isTarget = <T extends { companyId?: string }>(item: T) => (item.companyId || 'comp-1') === companyId;

    setAllInvoices(prev => prev.filter(keepOther));
    setAllPurchaseInvoices(prev => prev.filter(keepOther));
    setAllJournalEntries(prev => prev.filter(keepOther));
    setAllPaymentEntries(prev => prev.filter(keepOther));
    setAllExpenses(prev => prev.filter(keepOther));
    setAllCustodies(prev => prev.filter(keepOther));
    setAllPosInvoices(prev => prev.filter(keepOther));
    setAllPosSessions(prev => prev.filter(keepOther));
    setAllStockEntries(prev => prev.filter(keepOther));
    setAllStockReconciliations(prev => prev.filter(keepOther));
    setAllSalarySlips(prev => prev.filter(keepOther));
    setAllEmployeeExpenseClaims(prev => prev.filter(keepOther));
    setAllHrPenaltiesRewards(prev => prev.filter(keepOther));
    setAllReceptionBookings(prev => prev.filter(keepOther));
    setAllCertificates(prev => prev.filter(keepOther));
    setAllWorkOrders(prev => prev.filter(keepOther));
    setAllJobCards(prev => prev.filter(keepOther));
    setAllFixedAssets(prev => prev.filter(keepOther));
    setAllZatcaInvoices(prev => prev.filter(keepOther));
    setAllZatcaLogs(prev => prev.filter(keepOther));

    // Zero out financial & quantity balances for master records of this company
    setAllChartOfAccounts(prev => prev.map(acc => (isTarget(acc) ? { ...acc, balance: 0 } : acc)));
    setAllClients(prev => prev.map(c => (isTarget(c) ? { ...c, totalBilled: 0, totalPaid: 0, balanceDue: 0 } : c)));
    setAllSuppliers(prev => prev.map(s => (isTarget(s) ? { ...s, totalPurchased: 0, totalPaid: 0, balanceDue: 0 } : s)));
    setAllInventory(prev => prev.map(it => (isTarget(it) ? { ...it, stockQuantity: 0 } : it)));
    setAllProjects(prev => prev.map(p => (isTarget(p) ? { ...p, spent: 0 } : p)));

    if (previewInvoice && (previewInvoice.companyId || 'comp-1') === companyId) {
      setPreviewInvoice(null);
    }
    if (editingInvoice && (editingInvoice.companyId || 'comp-1') === companyId) {
      setEditingInvoice(null);
      setInvoiceModalOpen(false);
    }
    if (focusedPaymentId) {
      const targetPay = allPaymentEntries.find(p => p.id === focusedPaymentId);
      if (targetPay && (targetPay.companyId || 'comp-1') === companyId) {
        setFocusedPaymentId(null);
      }
    }

    const targetComp = companies.find(c => c.id === companyId);
    addLog(
      'حذف معاملات الشركة وتصفير الأرصدة',
      `${targetComp?.settings.name || companyId} (${summary.total})`,
      'company',
      companyId
    );
    return summary;
  };

  const deleteCompany = (id: string): boolean => {
    if (companies.length <= 1) return false;
    if (companies.some(c => c.parentCompanyId === id)) return false;
    if (getCompanyTransactionSummary(id).total > 0) return false;
    const target = companies.find(c => c.id === id);
    const remaining = companies.filter(c => c.id !== id);
    const keepOther = <T extends { companyId?: string }>(item: T) => (item.companyId || 'comp-1') !== id;
    setCompanies(remaining);
    setAllFiscalYears(prev => prev.filter(fy => fy.companyId !== id));
    setAllBranches(prev => prev.filter(b => b.companyId !== id));
    setAllCostCenters(prev => prev.filter(keepOther));
    setAllChartOfAccounts(prev => prev.filter(keepOther));
    setAllPaymentMethods(prev => prev.filter(keepOther));
    setAllWarehouses(prev => prev.filter(keepOther));
    setAllItemGroups(prev => prev.filter(keepOther));
    setAllItemUnits(prev => prev.filter(keepOther));
    setAllClientGroups(prev => prev.filter(keepOther));
    setAllSupplierGroups(prev => prev.filter(keepOther));
    setAllPriceLists(prev => prev.filter(keepOther));
    setAllAssetCategories(prev => prev.filter(keepOther));
    setAllHrDepartments(prev => prev.filter(keepOther));
    setAllHrShifts(prev => prev.filter(keepOther));
    setAllHrCategories(prev => prev.filter(keepOther));
    setAllTaskTypes(prev => prev.filter(keepOther));
    setAllPrintFormats(prev => prev.filter(keepOther));
    setAllZatcaConfigs(prev => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    if (activeCompany.id === id && remaining.length > 0) {
      setActiveCompanyId(remaining[0].id);
    }
    if (target) {
      addLog('حذف شركة من النظام', target.settings.name, 'company', remaining[0]?.id);
    }
    return true;
  };

  const getCompanyAccounts = (companyId: string) =>
    allChartOfAccounts.filter(a => (a.companyId || 'comp-1') === companyId);

  const getCompanyCostCenters = (companyId: string) =>
    allCostCenters.filter(cc => (cc.companyId || 'comp-1') === companyId);

  const getCompanyWarehouses = (companyId: string) =>
    allWarehouses.filter(wh => (wh.companyId || 'comp-1') === companyId);

  const getCompanyBranches = (companyId: string) =>
    allBranches.filter(br => (br.companyId || 'comp-1') === companyId);

  const getCompanyConnections = (companyId: string) => {
    const match = <T extends { companyId?: string }>(item: T) => (item.companyId || 'comp-1') === companyId;
    return {
      branches: allBranches.filter(match).length,
      accounts: allChartOfAccounts.filter(match).length,
      costCenters: allCostCenters.filter(match).length,
      warehouses: allWarehouses.filter(match).length,
      clients: allClients.filter(match).length,
      suppliers: allSuppliers.filter(match).length,
      invoices: allInvoices.filter(match).length,
      purchaseInvoices: allPurchaseInvoices.filter(match).length,
      stockEntries: allStockEntries.filter(match).length,
      journalEntries: allJournalEntries.filter(match).length,
      paymentEntries: allPaymentEntries.filter(match).length,
      fixedAssets: allFixedAssets.filter(match).length,
      employees: allEmployees.filter(match).length,
      projects: allProjects.filter(match).length,
      zatcaInvoices: allZatcaInvoices.filter(match).length
    };
  };

  // Branches Actions (إدارة الفروع التشغيلية المستقلة)
  const addBranch = (
    branch: Omit<Branch, 'id' | 'createdAt' | 'companyId'> & { companyId?: string }
  ): Branch => {
    const targetCompanyId = branch.companyId || activeCompany.id;
    const newBranch: Branch = {
      ...branch,
      companyId: targetCompanyId,
      id: 'br-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString()
    };
    setAllBranches(prev => {
      const base = newBranch.isDefault
        ? prev.map(b => (b.companyId === targetCompanyId ? { ...b, isDefault: false } : b))
        : prev;
      return [...base, newBranch];
    });
    if (currentUser && Array.isArray(currentUser.allowedBranchIds)) {
      const nextBranchIds = [...currentUser.allowedBranchIds, newBranch.id];
      setCurrentUser(prev => ({ ...prev, allowedBranchIds: nextBranchIds }));
      setUsers(prev =>
        prev.map(u => (u.id === currentUser.id ? { ...u, allowedBranchIds: nextBranchIds } : u))
      );
    }
    addLog('إضافة فرع جديد', `${newBranch.nameAr} (${newBranch.code})`, 'branch', targetCompanyId);
    return newBranch;
  };

  const updateBranch = (id: string, updated: Partial<Branch>) => {
    let changedBranch: Branch | undefined;
    setAllBranches(prev => {
      const target = prev.find(b => b.id === id);
      const targetCompanyId = updated.companyId || target?.companyId || activeCompany.id;
      return prev.map(b => {
        if (b.id === id) {
          changedBranch = { ...b, ...updated, code: b.code };
          return changedBranch;
        }
        if (updated.isDefault === true && b.companyId === targetCompanyId) {
          return { ...b, isDefault: false };
        }
        return b;
      });
    });
    if (changedBranch) {
      addLog('تحديث بيانات فرع', changedBranch.nameAr, 'branch', changedBranch.companyId);
    }
  };

  const deleteBranch = (id: string): boolean => {
    const target = allBranches.find(b => b.id === id);
    if (!target) return false;
    setAllBranches(prev => prev.filter(b => b.id !== id));
    addLog('حذف فرع', `${target.nameAr} (${target.code})`, 'branch', target.companyId);
    return true;
  };

  // Fiscal Years Actions
  const addFiscalYear = (fy: Omit<FiscalYear, 'id'>): FiscalYear => {
    const targetCompanyId = fy.companyId || activeCompany.id;
    const newFy: FiscalYear = {
      ...fy,
      companyId: targetCompanyId,
      id: 'fy-' + Date.now().toString().slice(-6)
    };
    setAllFiscalYears(prev => {
      const updatedPrev = fy.isDefault
        ? prev.map(item => ((item.companyId || 'comp-1') === targetCompanyId ? { ...item, isDefault: false } : item))
        : prev;
      return [...updatedPrev, newFy];
    });
    if (fy.isDefault) {
      updateCompany(targetCompanyId, { settings: { fiscalYear: newFy.name } });
    }
    addLog('إضافة سنة مالية', `${newFy.name}`, 'company', targetCompanyId);
    return newFy;
  };

  const updateFiscalYear = (id: string, updated: Partial<FiscalYear>) => {
    setAllFiscalYears(prev => prev.map(fy => (fy.id === id ? { ...fy, ...updated } : fy)));
  };

  const deleteFiscalYear = (id: string): boolean => {
    const target = allFiscalYears.find(f => f.id === id);
    if (!target) return false;
    const compId = target.companyId || 'comp-1';
    const companyYears = allFiscalYears.filter(f => (f.companyId || 'comp-1') === compId);
    if (companyYears.length <= 1) return false;
    setAllFiscalYears(prev => prev.filter(f => f.id !== id));
    return true;
  };

  const setDefaultFiscalYear = (id: string, companyId?: string) => {
    const target = allFiscalYears.find(f => f.id === id);
    if (!target) return;
    const compId = companyId || target.companyId || activeCompany.id;
    setAllFiscalYears(prev =>
      prev.map(fy => {
        if ((fy.companyId || 'comp-1') !== compId) return fy;
        return { ...fy, isDefault: fy.id === id };
      })
    );
    updateCompany(compId, { settings: { fiscalYear: target.name } });
  };

  const updateSettings = (newSettings: Partial<CompanySettings>) => {
    setCompanies(prev =>
      prev.map(c => {
        if (c.id !== activeCompany.id) return c;
        const merged = { ...c.settings, ...newSettings };
        return {
          ...c,
          abbr: newSettings.abbr || c.abbr || merged.abbr,
          settings: merged
        };
      })
    );
  };

  // ----------------------------------------------------
  // COST CENTERS ACTIONS (مراكز التكلفة)
  // ----------------------------------------------------
  const addCostCenter = (data: Omit<CostCenter, 'id' | 'createdAt' | 'companyId'>): CostCenter => {
    const newCC: CostCenter = {
      ...data,
      id: 'cc-' + Date.now().toString().slice(-5),
      companyId: activeCompany.id,
      createdAt: new Date().toISOString()
    };
    setAllCostCenters(prev => [...prev, newCC]);
    addLog('إضافة مركز تكلفة جديد', `${newCC.code} - ${newCC.nameAr}`, 'cost_center');
    return newCC;
  };

  const updateCostCenter = (id: string, updated: Partial<CostCenter>) => {
    setAllCostCenters(prev => prev.map(cc => (cc.id === id ? { ...cc, ...updated, code: cc.code } : cc)));
    addLog('تحديث مركز تكلفة', updated.nameAr || id, 'cost_center');
  };

  const deleteCostCenter = (id: string): boolean => {
    const hasChildren = allCostCenters.some(cc => inActiveCompany(cc) && cc.parentId === id);
    if (hasChildren) return false;
    const target = allCostCenters.find(cc => cc.id === id);
    setAllCostCenters(prev => prev.filter(cc => cc.id !== id));
    addLog('حذف مركز تكلفة', target ? `${target.code} - ${target.nameAr}` : id, 'cost_center');
    return true;
  };

  // Helper for default company bank/cash account
  const getDefaultCompanyBankAccountId = () => {
    if (activeCompany.settings.defaultBankAccountId) {
      const configured = chartOfAccounts.find(a => a.id === activeCompany.settings.defaultBankAccountId && !a.isGroup);
      if (configured) return configured.id;
    }
    if (activeCompany.settings.defaultCashAccountId) {
      const configuredCash = chartOfAccounts.find(a => a.id === activeCompany.settings.defaultCashAccountId && !a.isGroup);
      if (configuredCash) return configuredCash.id;
    }
    const bankAcc =
      chartOfAccounts.find(a => !a.isGroup && a.code === '1120') ||
      chartOfAccounts.find(a => !a.isGroup && a.code === '1110') ||
      chartOfAccounts.find(a => !a.isGroup && a.rootType === 'Asset');
    return bankAcc?.id || 'acc-112';
  };

  // ----------------------------------------------------
  // SELLING ACTIONS
  // ----------------------------------------------------
  const refreshClientBalances = (
    nextInvoices: Invoice[],
    currentClients: Client[],
    prevInvoices: Invoice[] = allInvoices
  ) => {
    const sumForClient = (list: Invoice[], clientId: string, companyId: string) => {
      let billed = 0;
      let paid = 0;
      list.forEach(inv => {
        if (
          (inv.companyId || 'comp-1') === (companyId || 'comp-1') &&
          inv.clientId === clientId &&
          inv.type === 'invoice' &&
          inv.status !== 'draft' &&
          inv.status !== 'cancelled'
        ) {
          billed += Number(inv.grandTotal) || 0;
          paid += Number(inv.amountPaid) || 0;
        }
      });
      return { billed, paid };
    };
    const r2 = (n: number) => Math.round(n * 100) / 100;
    return currentClients.map(c => {
      const compId = c.companyId || activeCompany.id;
      const prev = sumForClient(prevInvoices, c.id, compId);
      const next = sumForClient(nextInvoices, c.id, compId);
      const deltaBilled = next.billed - prev.billed;
      const deltaPaid = next.paid - prev.paid;
      if (Math.abs(deltaBilled) < 0.005 && Math.abs(deltaPaid) < 0.005) return c;
      const totalBilled = Math.max(0, r2((Number(c.totalBilled) || 0) + deltaBilled));
      const totalPaid = r2((Number(c.totalPaid) || 0) + deltaPaid);
      return {
        ...c,
        totalBilled,
        totalPaid,
        balanceDue: Math.max(0, r2(totalBilled - totalPaid))
      };
    });
  };

  const getDefaultItemAccounts = () => {
    const incNode =
      (activeCompany.settings.defaultIncomeAccountId &&
        rawChartOfAccounts.find(
          a => a.id === activeCompany.settings.defaultIncomeAccountId && !a.isGroup
        )) ||
      rawChartOfAccounts.find(a => a.code === '4100' && !a.isGroup) ||
      rawChartOfAccounts.find(a => !a.isGroup && a.rootType === 'Income');

    const expNode =
      rawChartOfAccounts.find(a => a.code === '5100' && !a.isGroup) ||
      (activeCompany.settings.defaultExpenseAccountId &&
        rawChartOfAccounts.find(
          a => a.id === activeCompany.settings.defaultExpenseAccountId && !a.isGroup
        )) ||
      rawChartOfAccounts.find(a => !a.isGroup && a.rootType === 'Expense');

    return {
      incomeAccountId: incNode?.id || '',
      incomeAccountName: incNode
        ? language === 'ar'
          ? incNode.nameAr
          : incNode.nameEn || incNode.nameAr
        : '',
      expenseAccountId: expNode?.id || '',
      expenseAccountName: expNode
        ? language === 'ar'
          ? expNode.nameAr
          : expNode.nameEn || expNode.nameAr
        : ''
    };
  };

  const resolveDefaultPriceList = (
    companyId: string,
    type: PriceListType,
    explicitId?: string
  ): PriceList | undefined => {
    const lists = allPriceLists.filter(
      pl => (pl.companyId || 'comp-1') === companyId && pl.type === type
    );
    if (explicitId) {
      const exact = lists.find(pl => pl.id === explicitId);
      if (exact) return exact;
    }
    return (
      lists.find(pl => pl.isDefault && pl.isActive) ||
      lists.find(pl => pl.isActive) ||
      lists.find(pl => pl.isDefault) ||
      lists[0]
    );
  };

  const addPriceList = (data: Omit<PriceList, 'id' | 'createdAt'>): PriceList => {
    const targetCompanyId = data.companyId || activeCompany.id;
    const newPl: PriceList = {
      ...data,
      companyId: targetCompanyId,
      currency: data.currency || activeCompany.settings.currency || 'SAR',
      id: `pl-${data.type === 'selling' ? 'sell' : 'buy'}-${Date.now().toString().slice(-6)}`,
      createdAt: new Date().toISOString()
    };
    setAllPriceLists(prev => {
      const base = newPl.isDefault
        ? prev.map(pl =>
            (pl.companyId || 'comp-1') === targetCompanyId && pl.type === newPl.type
              ? { ...pl, isDefault: false }
              : pl
          )
        : prev;
      return [...base, newPl];
    });
    addLog(
      newPl.type === 'selling' ? 'إضافة قائمة أسعار بيع' : 'إضافة قائمة أسعار شراء',
      newPl.name,
      'stock',
      targetCompanyId
    );
    return newPl;
  };

  const updatePriceList = (id: string, updated: Partial<PriceList>) => {
    const target = allPriceLists.find(p => p.id === id);
    if (!target) return;
    const compId = updated.companyId || target.companyId || activeCompany.id;
    const nextType = updated.type || target.type;
    setAllPriceLists(prev =>
      prev.map(pl => {
        if (pl.id === id) return { ...pl, ...updated };
        if (
          updated.isDefault === true &&
          (pl.companyId || 'comp-1') === compId &&
          pl.type === nextType
        ) {
          return { ...pl, isDefault: false };
        }
        return pl;
      })
    );
    if (updated.name) {
      setAllItemPrices(prev =>
        prev.map(ip => (ip.priceListId === id ? { ...ip, priceListName: updated.name } : ip))
      );
    }
  };

  const deletePriceList = (id: string) => {
    setAllPriceLists(prev => prev.filter(pl => pl.id !== id));
    setAllItemPrices(prev => prev.filter(ip => ip.priceListId !== id));
  };

  const upsertItemPrice = (entry: {
    priceListId: string;
    itemId: string;
    rate: number;
    type?: PriceListType;
    unit?: string;
  }): ItemPrice | undefined => {
    const pl = allPriceLists.find(p => p.id === entry.priceListId);
    const item = allInventory.find(i => i.id === entry.itemId);
    if (!pl || !item) return undefined;
    const targetCompanyId = pl.companyId || activeCompany.id;
    const resolvedType = entry.type || pl.type;
    const cleanRate = Math.max(0, Math.round((Number(entry.rate) || 0) * 100) / 100);
    const nowIso = new Date().toISOString();

    const existing = allItemPrices.find(
      ip =>
        (ip.companyId || 'comp-1') === targetCompanyId &&
        ip.priceListId === pl.id &&
        ip.itemId === item.id
    );
    if (existing) {
      const updatedRec: ItemPrice = {
        ...existing,
        priceListName: pl.name,
        itemName: item.name,
        itemSku: item.sku,
        unit: entry.unit || item.unit,
        rate: cleanRate,
        updatedAt: nowIso
      };
      setAllItemPrices(prev => prev.map(ip => (ip.id === existing.id ? updatedRec : ip)));
      return updatedRec;
    }

    const created: ItemPrice = {
      id: `ip-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 5)}`,
      companyId: targetCompanyId,
      priceListId: pl.id,
      priceListName: pl.name,
      type: resolvedType,
      itemId: item.id,
      itemName: item.name,
      itemSku: item.sku,
      unit: entry.unit || item.unit,
      rate: cleanRate,
      updatedAt: nowIso,
      createdAt: nowIso
    };
    setAllItemPrices(prev => [created, ...prev]);
    return created;
  };

  const deleteItemPrice = (id: string) => {
    setAllItemPrices(prev => prev.filter(ip => ip.id !== id));
  };

  const getItemPriceForList = (
    itemId: string,
    type: PriceListType,
    priceListId?: string
  ): number | undefined => {
    if (!itemId || !activeCompany.id) return undefined;
    const targetPl = resolveDefaultPriceList(activeCompany.id, type, priceListId);
    if (!targetPl) return undefined;
    const found = itemPrices.find(
      ip => ip.priceListId === targetPl.id && ip.itemId === itemId
    );
    return found ? found.rate : undefined;
  };

  const recordFirstPricesFromLines = (
    companyId: string,
    type: PriceListType,
    lines: Array<{ productId?: string; unitPrice?: number; description?: string; name?: string }>,
    explicitPriceListId?: string
  ) => {
    if (!companyId || !lines || lines.length === 0) return;
    let targetPl = resolveDefaultPriceList(companyId, type, explicitPriceListId);
    if (!targetPl) {
      const comp = companies.find(c => c.id === companyId) || activeCompany;
      const starters = createStarterPriceLists(companyId, comp.settings.currency || 'SAR');
      targetPl = starters.find(s => s.type === type) || starters[0];
      if (targetPl) {
        const createdPl = targetPl;
        setAllPriceLists(prev =>
          prev.some(pl => pl.id === createdPl.id) ? prev : [...prev, createdPl]
        );
      }
    }
    if (!targetPl) return;
    const resolvedPl = targetPl;
    const nowIso = new Date().toISOString();

    setAllItemPrices(prev => {
      const additions: ItemPrice[] = [];
      const seenItemIds = new Set<string>();
      lines.forEach((line, idx) => {
        const itemId = line.productId;
        const rate = Math.round((Number(line.unitPrice) || 0) * 100) / 100;
        if (!itemId || rate <= 0 || seenItemIds.has(itemId)) return;
        const alreadyExists = prev.some(
          ip =>
            (ip.companyId || 'comp-1') === companyId &&
            ip.priceListId === resolvedPl.id &&
            ip.itemId === itemId
        );
        if (alreadyExists) return;
        seenItemIds.add(itemId);
        const invItem = allInventory.find(it => it.id === itemId);
        additions.push({
          id: `ip-auto-${Date.now().toString().slice(-5)}-${idx}-${Math.random().toString(36).slice(2, 4)}`,
          companyId,
          priceListId: resolvedPl.id,
          priceListName: resolvedPl.name,
          type,
          itemId,
          itemName: invItem?.name || line.description || line.name || itemId,
          itemSku: invItem?.sku,
          unit: invItem?.unit,
          rate,
          updatedAt: nowIso,
          createdAt: nowIso
        });
      });
      return additions.length > 0 ? [...additions, ...prev] : prev;
    });
  };

  const addInvoice = (data: Omit<Invoice, 'id' | 'createdAt'>): Invoice => {
    const targetCompanyId = data.companyId || activeCompany.id;
    const targetCompany = companies.find(c => c.id === targetCompanyId) || activeCompany;
    const isReturnDoc = Boolean(data.isReturn);
    const prefix =
      data.type === 'quote'
        ? targetCompany.settings.quotePrefix
        : data.type === 'sales_order'
        ? 'SO-'
        : isReturnDoc
        ? `RET-${targetCompany.settings.invoicePrefix}`
        : targetCompany.settings.invoicePrefix;
    const count =
      allInvoices.filter(
        i =>
          (i.companyId || 'comp-1') === targetCompanyId &&
          i.type === data.type &&
          Boolean(i.isReturn) === isReturnDoc
      ).length + 1;
    const newId = createUniqueId(
      data.type === 'quote'
        ? 'quo'
        : data.type === 'sales_order'
        ? 'so'
        : isReturnDoc
        ? 'sret'
        : 'sinv'
    );
    const totalAbs = Math.abs(data.grandTotal || 0);
    const requestedPaidAbs =
      data.type === 'invoice' && data.status !== 'draft' && data.status !== 'cancelled'
        ? Math.min(totalAbs, Math.round(Math.abs(data.amountPaid || 0) * 100) / 100)
        : 0;
    const computedStatus: InvoiceStatus = resolveEffectiveInvoiceStatus({
      type: data.type,
      status: data.status || 'sent',
      isReturn: isReturnDoc,
      grandTotal: data.grandTotal,
      amountPaid: requestedPaidAbs,
      dueDate: data.dueDate
    });

    const newInv: Invoice = {
      ...data,
      companyId: targetCompanyId,
      number: data.number || prefix + String(count).padStart(3, '0'),
      amountPaid: requestedPaidAbs > 0 ? (isReturnDoc ? -requestedPaidAbs : requestedPaidAbs) : 0,
      status: computedStatus,
      id: newId,
      createdAt: new Date().toISOString()
    };
    const updatedAll = [newInv, ...allInvoices];
    setAllInvoices(updatedAll);
    setAllClients(prev => refreshClientBalances(updatedAll, prev));

    if (data.type === 'invoice' && newInv.status !== 'draft' && newInv.status !== 'cancelled') {
      data.items.forEach(line => {
        if (line.productId) {
          adjustStock(line.productId, -line.quantity, line.warehouseId || data.warehouseId);
        }
      });
      if (!isReturnDoc) {
        recordFirstPricesFromLines(targetCompanyId, 'selling', data.items, data.priceListId);
      }
      if (requestedPaidAbs > 0.01) {
        addPaymentEntry(
          {
            companyId: targetCompanyId,
            paymentNumber: `${isReturnDoc ? 'REF' : 'REC'}-${Date.now().toString().slice(-4)}`,
            type: isReturnDoc ? 'pay' : 'receive',
            partyType: 'client',
            partyId: newInv.clientId,
            partyName: newInv.clientName,
            branchId: newInv.branchId,
            branchName: newInv.branchName,
            costCenterId: newInv.costCenterId,
            costCenterName: newInv.costCenterName,
            amount: requestedPaidAbs,
            date: newInv.issueDate || new Date().toISOString().split('T')[0],
            modeOfPayment: newInv.paymentMethod || 'cash',
            bankOrCashAccountId: getDefaultCompanyBankAccountId(),
            remarks: isReturnDoc
              ? `صرف مسترد مرتجع المبيعات ${newInv.number}`
              : computedStatus === 'paid'
              ? `سداد قيمة الفاتورة ${newInv.number}`
              : `دفعة مقدمة من الفاتورة ${newInv.number}`,
            linkedInvoiceId: newInv.id,
            linkedInvoiceNumber: newInv.number,
            linkedDocType: 'sales_invoice',
            allocations: [{ docId: newInv.id, amount: requestedPaidAbs }],
            partyBalanceApplied: true,
            status: 'confirmed'
          },
          { skipPartySync: true }
        );
      }
    }

    const logTitle =
      data.type === 'quote'
        ? 'إصدار عرض سعر'
        : data.type === 'sales_order'
        ? 'إنشاء طلب مبيعات'
        : isReturnDoc
        ? 'إصدار مرتجع مبيعات (إشعار دائن)'
        : 'إنشاء فاتورة مبيعات';

    addLog(logTitle, `${newInv.number} - ${data.clientName} (${formatCurrency(data.grandTotal)})`, 'invoice', targetCompanyId);
    const waDocType: WaPilotDocType =
      data.type === 'quote' ? 'quotation' : data.type === 'sales_order' ? 'sales_order' : 'sales_invoice';
    triggerWaPilotRulesRef.current?.(waDocType, 'After Insert', newInv as unknown as Record<string, unknown>);
    if (newInv.status !== 'draft' && newInv.status !== 'cancelled') {
      triggerWaPilotRulesRef.current?.(waDocType, 'On Submit', newInv as unknown as Record<string, unknown>);
    }
    return newInv;
  };

  const updateInvoice = (id: string, updated: Partial<Invoice>) => {
    const prevInv = allInvoices.find(i => i.id === id);
    if (prevInv && prevInv.status !== 'draft') {
      const safePatch: Partial<Invoice> = {};
      if (updated.printFormatId !== undefined && updated.printFormatId !== prevInv.printFormatId) {
        safePatch.printFormatId = updated.printFormatId;
      }
      if (updated.attachments !== undefined) {
        safePatch.attachments = updated.attachments;
      }
      if (Object.keys(safePatch).length > 0) {
        const nextAllSafe = allInvoices.map(i => (i.id === id ? { ...i, ...safePatch } : i));
        setAllInvoices(nextAllSafe);
        if (editingInvoice?.id === id) {
          setEditingInvoice({ ...prevInv, ...safePatch });
        }
      }
      return;
    }
    const nextAll = allInvoices.map(i => (i.id === id ? { ...i, ...updated, number: i.number } : i));
    setAllInvoices(nextAll);
    setAllClients(prev => refreshClientBalances(nextAll, prev));
    if (
      prevInv &&
      prevInv.type === 'invoice' &&
      prevInv.status === 'draft' &&
      updated.status &&
      updated.status !== 'draft' &&
      updated.status !== 'cancelled'
    ) {
      const itemsToAdjust = updated.items || prevInv.items;
      const whId = updated.warehouseId !== undefined ? updated.warehouseId : prevInv.warehouseId;
      itemsToAdjust.forEach(line => {
        if (line.productId) {
          adjustStock(line.productId, -line.quantity, line.warehouseId || whId);
        }
      });
      const isReturnDoc = updated.isReturn !== undefined ? updated.isReturn : prevInv.isReturn;
      if (!isReturnDoc) {
        recordFirstPricesFromLines(
          prevInv.companyId || activeCompany.id,
          'selling',
          itemsToAdjust,
          updated.priceListId !== undefined ? updated.priceListId : prevInv.priceListId
        );
      }
    }
    if (prevInv) {
      const mergedInv = { ...prevInv, ...updated };
      const waDocType: WaPilotDocType =
        mergedInv.type === 'quote' ? 'quotation' : mergedInv.type === 'sales_order' ? 'sales_order' : 'sales_invoice';
      if (prevInv.status === 'draft' && mergedInv.status !== 'draft' && mergedInv.status !== 'cancelled') {
        triggerWaPilotRulesRef.current?.(waDocType, 'On Submit', mergedInv as unknown as Record<string, unknown>);
      } else {
        triggerWaPilotRulesRef.current?.(waDocType, 'On Update', mergedInv as unknown as Record<string, unknown>);
      }
    }
    if (prevInv && editingInvoice?.id === id) {
      setEditingInvoice({ ...prevInv, ...updated });
    }
  };

  const doesPaymentMatchSalesInvoice = (p: PaymentEntry, inv: Invoice): boolean => {
    if ((p.companyId || 'comp-1') !== (inv.companyId || 'comp-1')) return false;
    if (p.linkedInvoiceId) return p.linkedInvoiceId === inv.id;
    if (p.linkedInvoiceNumber && p.linkedInvoiceNumber === inv.number) return true;
    if (
      p.partyType === 'client' &&
      p.partyId === inv.clientId &&
      Boolean(inv.number) &&
      (p.remarks || '').includes(inv.number)
    ) {
      return true;
    }
    return false;
  };

  const doesPaymentMatchPurchaseBill = (p: PaymentEntry, bill: PurchaseInvoice): boolean => {
    if ((p.companyId || 'comp-1') !== (bill.companyId || 'comp-1')) return false;
    if (p.linkedInvoiceId) return p.linkedInvoiceId === bill.id;
    if (p.linkedInvoiceNumber && p.linkedInvoiceNumber === bill.billNumber) return true;
    if (
      p.partyType === 'supplier' &&
      p.partyId === bill.supplierId &&
      Boolean(bill.billNumber) &&
      (p.remarks || '').includes(bill.billNumber)
    ) {
      return true;
    }
    return false;
  };

  const deleteInvoice = (
    id: string
  ): { ok: boolean; reason?: 'has_payments' | 'must_cancel_first' | 'no_permission' } => {
    if (!hasPermission('selling', 'delete')) {
      return { ok: false, reason: 'no_permission' };
    }
    const inv = allInvoices.find(i => i.id === id);
    if (!inv) return { ok: true };

    if (inv.status !== 'draft' && inv.status !== 'cancelled') {
      return { ok: false, reason: 'must_cancel_first' };
    }

    if (inv.type === 'invoice' && inv.status !== 'cancelled') {
      const hasActivePayments =
        allPaymentEntries.some(p => p.status !== 'cancelled' && doesPaymentMatchSalesInvoice(p, inv)) ||
        Math.abs(inv.amountPaid || 0) > 0.01;
      if (hasActivePayments) {
        return { ok: false, reason: 'has_payments' };
      }
    }

    const filtered = allInvoices.filter(i => i.id !== id);
    setAllInvoices(filtered);
    setAllClients(prev => refreshClientBalances(filtered, prev));
    if (editingInvoice?.id === id) {
      setEditingInvoice(null);
    }
    addLog('حذف مستند مبيعات', `${inv.number} - ${inv.clientName}`, 'invoice', inv.companyId);
    return { ok: true };
  };

  const cancelInvoice = (id: string, options?: { cancelPayments?: boolean }) => {
    if (!hasPermission('selling', 'post')) return;
    const inv = allInvoices.find(i => i.id === id);
    if (!inv || inv.status === 'cancelled') return;

    const cancelPayments = options?.cancelPayments !== false;
    if (inv.type === 'invoice' && inv.status !== 'draft') {
      inv.items.forEach(line => {
        if (line.productId) {
          adjustStock(line.productId, line.quantity, line.warehouseId || inv.warehouseId);
        }
      });
    }

    const nextInv: Invoice = {
      ...inv,
      status: 'cancelled',
      amountPaid: cancelPayments ? 0 : inv.amountPaid
    };
    const nextAll = allInvoices.map(i => (i.id === id ? nextInv : i));
    setAllInvoices(nextAll);
    setAllClients(prev => refreshClientBalances(nextAll, prev));

    if (cancelPayments) {
      setAllPaymentEntries(prev =>
        prev.map(p =>
          p.status !== 'cancelled' && doesPaymentMatchSalesInvoice(p, inv)
            ? { ...p, status: 'cancelled' }
            : p
        )
      );
    }

    if (editingInvoice?.id === id) {
      setEditingInvoice(nextInv);
    }
    addLog('إلغاء فاتورة / مستند مبيعات', `${inv.number} - ${inv.clientName}`, 'invoice', inv.companyId);
    const waDocType: WaPilotDocType =
      inv.type === 'quote' ? 'quotation' : inv.type === 'sales_order' ? 'sales_order' : 'sales_invoice';
    triggerWaPilotRulesRef.current?.(waDocType, 'On Cancel', nextInv as unknown as Record<string, unknown>);
  };

  const markInvoicePaid = (
    id: string,
    amount?: number,
    options?: {
      modeOfPayment?: string;
      bankOrCashAccountId?: string;
      referenceNumber?: string;
      remarks?: string;
      date?: string;
    }
  ): PaymentEntry | undefined => {
    const inv = allInvoices.find(i => i.id === id);
    if (!inv || inv.status === 'draft' || inv.status === 'cancelled') return undefined;
    const isReturnDoc = Boolean(inv.isReturn || inv.grandTotal < 0);
    const totalAbs = Math.abs(inv.grandTotal);
    const alreadyPaidAbs = Math.abs(inv.amountPaid || 0);
    const remainingAbs = Math.max(0, Math.round((totalAbs - alreadyPaidAbs) * 100) / 100);
    const installmentAbs =
      amount !== undefined
        ? Math.min(remainingAbs > 0 ? remainingAbs : totalAbs, Math.max(0, Math.round(Math.abs(amount) * 100) / 100))
        : remainingAbs;
    if (installmentAbs <= 0) return undefined;

    const newTotalPaidAbs = Math.min(totalAbs, Math.round((alreadyPaidAbs + installmentAbs) * 100) / 100);
    const isFull = newTotalPaidAbs >= totalAbs - 0.01;
    const finalPaidAbs = isFull ? totalAbs : newTotalPaidAbs;
    const signedNewTotalPaid = isReturnDoc ? -finalPaidAbs : finalPaidAbs;

    let updatedTarget: Invoice | null = null;
    const nextAll = allInvoices.map(i => {
      if (i.id === id) {
        updatedTarget = {
          ...i,
          amountPaid: signedNewTotalPaid,
          status: resolveEffectiveInvoiceStatus({
            ...i,
            amountPaid: signedNewTotalPaid,
            status: isFull ? 'paid' : 'partial'
          })
        };
        return updatedTarget;
      }
      return i;
    });

    setAllInvoices(nextAll);
    setAllClients(prev => refreshClientBalances(nextAll, prev));
    if (updatedTarget && editingInvoice?.id === id) {
      setEditingInvoice(updatedTarget);
    }

    const createdPayment = addPaymentEntry(
      {
        companyId: inv.companyId || activeCompany.id,
        paymentNumber: `${isReturnDoc ? 'REF' : 'REC'}-${Date.now().toString().slice(-4)}`,
        type: isReturnDoc ? 'pay' : 'receive',
        partyType: 'client',
        partyId: inv.clientId,
        partyName: inv.clientName,
        branchId: inv.branchId,
        branchName: inv.branchName,
        costCenterId: inv.costCenterId,
        costCenterName: inv.costCenterName,
        amount: installmentAbs,
        date: options?.date || new Date().toISOString().split('T')[0],
        modeOfPayment: options?.modeOfPayment || inv.paymentMethod || 'bank_transfer',
        bankOrCashAccountId: options?.bankOrCashAccountId || getDefaultCompanyBankAccountId(),
        referenceNumber: options?.referenceNumber,
        remarks:
          options?.remarks ||
          (isReturnDoc
            ? `صرف مسترد مرتجع المبيعات ${inv.number}`
            : isFull && alreadyPaidAbs === 0
            ? `سداد قيمة الفاتورة ${inv.number}`
            : `دفعة من الفاتورة ${inv.number}`),
        linkedInvoiceId: inv.id,
        linkedInvoiceNumber: inv.number,
        linkedDocType: 'sales_invoice',
        allocations: [{ docId: inv.id, amount: installmentAbs }],
        partyBalanceApplied: true,
        status: 'confirmed'
      },
      { skipPartySync: true }
    );

    addLog(
      isReturnDoc ? 'صرف مسترد مرتجع مبيعات' : 'تسجيل سداد فاتورة مبيعات',
      `${inv.number} - ${formatCurrency(installmentAbs)}`,
      'payment'
    );
    return createdPayment;
  };

  const convertQuoteToSalesOrder = (quoteId: string): Invoice | undefined => {
    const quote = allInvoices.find(i => i.id === quoteId);
    if (!quote || quote.status === 'draft' || quote.status === 'cancelled') return undefined;
    const newNumber = 'SO-' + String(invoices.filter(i => i.type === 'sales_order').length + 1).padStart(3, '0');
    const newOrder: Invoice = {
      ...quote,
      companyId: quote.companyId || activeCompany.id,
      id: createUniqueId('so'),
      type: 'sales_order',
      number: newNumber,
      status: 'submitted',
      amountPaid: 0,
      sourceQuoteId: quote.id,
      sourceQuoteNumber: quote.number,
      createdAt: new Date().toISOString()
    };
    const updatedAll = [newOrder, ...allInvoices];
    setAllInvoices(updatedAll);
    addLog('تحويل عرض سعر إلى طلب مبيعات', `تم تحويل ${quote.number} إلى طلب المبيعات ${newNumber}`, 'invoice');
    return newOrder;
  };

  const convertSalesOrderToInvoice = (orderId: string): Invoice | undefined => {
    const order = allInvoices.find(i => i.id === orderId);
    if (!order || order.status === 'draft' || order.status === 'cancelled') return undefined;
    const newNumber =
      settings.invoicePrefix + String(invoices.filter(i => i.type === 'invoice').length + 1).padStart(3, '0');
    const newInvoice: Invoice = {
      ...order,
      companyId: order.companyId || activeCompany.id,
      id: createUniqueId('sinv'),
      type: 'invoice',
      number: newNumber,
      status: 'submitted',
      amountPaid: 0,
      sourceOrderId: order.id,
      sourceOrderNumber: order.number,
      sourceQuoteId: order.sourceQuoteId,
      sourceQuoteNumber: order.sourceQuoteNumber,
      createdAt: new Date().toISOString()
    };
    const updatedAll = [newInvoice, ...allInvoices];
    setAllInvoices(updatedAll);
    setAllClients(prev => refreshClientBalances(updatedAll, prev));
    order.items.forEach(line => {
      if (line.productId) {
        adjustStock(line.productId, -line.quantity, line.warehouseId || order.warehouseId);
      }
    });
    if (!newInvoice.isReturn) {
      recordFirstPricesFromLines(
        newInvoice.companyId || activeCompany.id,
        'selling',
        newInvoice.items,
        newInvoice.priceListId
      );
    }
    addLog('تحويل طلب مبيعات إلى فاتورة مبيعات', `تم تحويل ${order.number} إلى الفاتورة ${newNumber}`, 'invoice');
    return newInvoice;
  };

  const convertQuoteToInvoice = (quoteId: string): Invoice | undefined => {
    const quote = allInvoices.find(i => i.id === quoteId);
    if (!quote || quote.status === 'draft' || quote.status === 'cancelled') return undefined;
    const newNumber =
      settings.invoicePrefix + String(invoices.filter(i => i.type === 'invoice').length + 1).padStart(3, '0');
    const newInvoice: Invoice = {
      ...quote,
      companyId: quote.companyId || activeCompany.id,
      id: createUniqueId('sinv'),
      type: 'invoice',
      number: newNumber,
      status: 'submitted',
      amountPaid: 0,
      sourceQuoteId: quote.id,
      sourceQuoteNumber: quote.number,
      createdAt: new Date().toISOString()
    };
    const updatedAll = [newInvoice, ...allInvoices];
    setAllInvoices(updatedAll);
    setAllClients(prev => refreshClientBalances(updatedAll, prev));
    quote.items.forEach(line => {
      if (line.productId) {
        adjustStock(line.productId, -line.quantity, line.warehouseId || quote.warehouseId);
      }
    });
    if (!newInvoice.isReturn) {
      recordFirstPricesFromLines(
        newInvoice.companyId || activeCompany.id,
        'selling',
        newInvoice.items,
        newInvoice.priceListId
      );
    }
    addLog('تحويل عرض سعر إلى فاتورة مبيعات', `تم تحويل ${quote.number} إلى الفاتورة ${newNumber}`, 'invoice');
    return newInvoice;
  };

  const addClient = (data: Omit<Client, 'id' | 'createdAt' | 'totalBilled' | 'totalPaid' | 'balanceDue'>) => {
    const newClient: Client = {
      ...data,
      companyId: activeCompany.id,
      id: createUniqueId('c'),
      creditLimit: data.creditLimit || 50000,
      paymentTerms: data.paymentTerms || '30 يوم',
      totalBilled: 0,
      totalPaid: 0,
      balanceDue: 0,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setAllClients(prev => [newClient, ...prev]);
    addLog('إضافة عميل جديد', `${newClient.name}${newClient.groupName ? ` (${newClient.groupName})` : ''}`, 'client');
    return newClient;
  };

  const updateClient = (id: string, updated: Partial<Client>) => {
    setAllClients(prev => prev.map(c => (c.id === id ? { ...c, ...updated } : c)));
  };

  const inspectClientLinks = (id: string) => {
    const client = allClients.find(c => c.id === id);
    const invCount = allInvoices.filter(i => i.clientId === id).length;
    const posCount = allPosInvoices.filter(p => p.clientId === id).length;
    const payCount = allPaymentEntries.filter(p => p.partyType === 'client' && p.partyId === id).length;
    const projCount = allProjects.filter(p => p.clientId === id).length + allProjectTasks.filter(t => t.clientId === id).length;
    const contractCount = allContracts.filter(c => c.clientId === id).length;
    const certCount = allCertificates.filter(c => c.partyType === 'client' && c.partyId === id).length;
    const maintCount =
      allMaintenanceSchedules.filter(s => s.customerId === id).length +
      allMaintenanceVisits.filter(v => v.customerId === id).length +
      allMaintenanceIssues.filter(i => i.customerId === id).length;
    const healthCount =
      allPatients.filter(p => p.customerId === id).length +
      allReceptionBookings.filter(b => b.customerId === id).length;
    const crmCount =
      allCrmOpportunities.filter(o => o.opportunityFrom === 'client' && o.partyId === id).length +
      allCrmActivities.filter(a => a.referenceType === 'client' && a.referenceId === id).length;
    const hasBalanceHistory = Boolean(
      client &&
        (Math.abs(Number(client.balanceDue) || 0) > 0.01 ||
          (Number(client.totalBilled) || 0) > 0.01 ||
          (Number(client.totalPaid) || 0) > 0.01)
    );
    const linkedCount =
      invCount + posCount + payCount + projCount + contractCount + certCount + maintCount + healthCount + crmCount;

    const partsAr: string[] = [];
    const partsEn: string[] = [];
    if (invCount > 0) {
      partsAr.push(`${invCount} فاتورة / عرض مبيعات`);
      partsEn.push(`${invCount} sales document(s)`);
    }
    if (posCount > 0) {
      partsAr.push(`${posCount} فاتورة نقطة بيع`);
      partsEn.push(`${posCount} POS invoice(s)`);
    }
    if (payCount > 0) {
      partsAr.push(`${payCount} سند قبض / صرف`);
      partsEn.push(`${payCount} payment voucher(s)`);
    }
    if (projCount + contractCount + certCount > 0) {
      const cnt = projCount + contractCount + certCount;
      partsAr.push(`${cnt} مشروع / عقد / مستخلص`);
      partsEn.push(`${cnt} project/contract/certificate(s)`);
    }
    if (maintCount > 0) {
      partsAr.push(`${maintCount} سجل صيانة`);
      partsEn.push(`${maintCount} maintenance record(s)`);
    }
    if (healthCount > 0) {
      partsAr.push(`${healthCount} ملف طبي / حجز`);
      partsEn.push(`${healthCount} healthcare record(s)`);
    }
    if (crmCount > 0) {
      partsAr.push(`${crmCount} فرصة / نشاط CRM`);
      partsEn.push(`${crmCount} CRM record(s)`);
    }
    if (linkedCount === 0 && hasBalanceHistory) {
      partsAr.push('رصيد أو إجمالي معاملات مسجل');
      partsEn.push('recorded financial balance');
    }

    return {
      client,
      hasLinks: linkedCount > 0 || hasBalanceHistory,
      linkedCount: linkedCount || (hasBalanceHistory ? 1 : 0),
      partsAr,
      partsEn
    };
  };

  const getClientTransactionsCount = (id: string) => inspectClientLinks(id).linkedCount;

  const deleteClient = (id: string): EntityDeleteResult => {
    const info = inspectClientLinks(id);
    if (!info.client) {
      return { ok: false, reason: 'not_found', messageAr: 'العميل غير موجود.', messageEn: 'Client not found.' };
    }
    if (info.hasLinks) {
      const label = info.client.name;
      return {
        ok: false,
        reason: 'has_transactions',
        linkedCount: info.linkedCount,
        messageAr: `لا يمكن حذف العميل «${label}» لوجود معاملات فعلية مرتبطة به على النظام (${info.partsAr.join('، ')}).`,
        messageEn: `Cannot delete client "${label}" because they have linked transactions (${info.partsEn.join(', ')}).`
      };
    }
    setAllClients(prev => prev.filter(item => item.id !== id));
    addLog('حذف عميل', info.client.name, 'client');
    return { ok: true };
  };

  const addClientGroup = (data: Omit<ClientGroup, 'id' | 'createdAt'>): ClientGroup => {
    const newGroup: ClientGroup = {
      ...data,
      companyId: data.companyId || activeCompany.id,
      id: createUniqueId('cg'),
      createdAt: new Date().toISOString()
    };
    setAllClientGroups(prev => [...prev, newGroup]);
    addLog('إضافة مجموعة عملاء جديدة', `${newGroup.code} — ${newGroup.nameAr}`, 'client');
    return newGroup;
  };

  const updateClientGroup = (id: string, updated: Partial<ClientGroup>) => {
    setAllClientGroups(prev => prev.map(g => (g.id === id ? { ...g, ...updated, code: g.code } : g)));
  };

  const deleteClientGroup = (id: string) => {
    setAllClientGroups(prev => prev.filter(g => g.id !== id));
  };

  // ----------------------------------------------------
  // BUYING ACTIONS
  // ----------------------------------------------------
  const refreshSupplierBalances = (
    nextBills: PurchaseInvoice[],
    currentSuppliers: Supplier[],
    prevBills: PurchaseInvoice[] = allPurchaseInvoices
  ) => {
    const sumForSupplier = (list: PurchaseInvoice[], supplierId: string, companyId: string) => {
      let purchased = 0;
      let paid = 0;
      list.forEach(b => {
        if (
          (b.companyId || 'comp-1') === (companyId || 'comp-1') &&
          b.supplierId === supplierId &&
          (b.docType || 'purchase_invoice') === 'purchase_invoice' &&
          b.status !== 'draft' &&
          b.status !== 'cancelled'
        ) {
          purchased += Number(b.grandTotal) || 0;
          paid += Number(b.amountPaid) || 0;
        }
      });
      return { purchased, paid };
    };
    const r2 = (n: number) => Math.round(n * 100) / 100;
    return currentSuppliers.map(s => {
      const compId = s.companyId || activeCompany.id;
      const prev = sumForSupplier(prevBills, s.id, compId);
      const next = sumForSupplier(nextBills, s.id, compId);
      const deltaPurchased = next.purchased - prev.purchased;
      const deltaPaid = next.paid - prev.paid;
      if (Math.abs(deltaPurchased) < 0.005 && Math.abs(deltaPaid) < 0.005) return s;
      const totalPurchased = Math.max(0, r2((Number(s.totalPurchased) || 0) + deltaPurchased));
      const totalPaid = r2((Number(s.totalPaid) || 0) + deltaPaid);
      return {
        ...s,
        totalPurchased,
        totalPaid,
        balanceDue: Math.max(0, r2(totalPurchased - totalPaid))
      };
    });
  };

  const addSupplier = (
    data: Omit<Supplier, 'id' | 'createdAt' | 'totalPurchased' | 'totalPaid' | 'balanceDue'>
  ): Supplier => {
    const newSup: Supplier = {
      ...data,
      companyId: activeCompany.id,
      id: createUniqueId('sup'),
      totalPurchased: 0,
      totalPaid: 0,
      balanceDue: 0,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setAllSuppliers(prev => [newSup, ...prev]);
    addLog('إضافة مورد جديد', `${newSup.name}${newSup.groupName ? ` (${newSup.groupName})` : ''}`, 'purchase');
    return newSup;
  };

  const updateSupplier = (id: string, updated: Partial<Supplier>) => {
    setAllSuppliers(prev => prev.map(s => (s.id === id ? { ...s, ...updated } : s)));
  };

  const inspectSupplierLinks = (id: string) => {
    const supplier = allSuppliers.find(s => s.id === id);
    const billCount = allPurchaseInvoices.filter(b => b.supplierId === id).length;
    const payCount = allPaymentEntries.filter(p => p.partyType === 'supplier' && p.partyId === id).length;
    const certCount = allCertificates.filter(c => c.partyType === 'subcontractor' && c.partyId === id).length;
    const hasBalanceHistory = Boolean(
      supplier &&
        (Math.abs(Number(supplier.balanceDue) || 0) > 0.01 ||
          (Number(supplier.totalPurchased) || 0) > 0.01 ||
          (Number(supplier.totalPaid) || 0) > 0.01)
    );
    const linkedCount = billCount + payCount + certCount;
    const partsAr: string[] = [];
    const partsEn: string[] = [];
    if (billCount > 0) {
      partsAr.push(`${billCount} فاتورة / أمر شراء`);
      partsEn.push(`${billCount} purchase document(s)`);
    }
    if (payCount > 0) {
      partsAr.push(`${payCount} سند صرف / قبض`);
      partsEn.push(`${payCount} payment voucher(s)`);
    }
    if (certCount > 0) {
      partsAr.push(`${certCount} مستخلص مقاول`);
      partsEn.push(`${certCount} subcontractor certificate(s)`);
    }
    if (linkedCount === 0 && hasBalanceHistory) {
      partsAr.push('رصيد أو إجمالي معاملات مسجل');
      partsEn.push('recorded financial balance');
    }
    return {
      supplier,
      hasLinks: linkedCount > 0 || hasBalanceHistory,
      linkedCount: linkedCount || (hasBalanceHistory ? 1 : 0),
      partsAr,
      partsEn
    };
  };

  const getSupplierTransactionsCount = (id: string) => inspectSupplierLinks(id).linkedCount;

  const deleteSupplier = (id: string): EntityDeleteResult => {
    const info = inspectSupplierLinks(id);
    if (!info.supplier) {
      return { ok: false, reason: 'not_found', messageAr: 'المورد غير موجود.', messageEn: 'Supplier not found.' };
    }
    if (info.hasLinks) {
      const label = info.supplier.name;
      return {
        ok: false,
        reason: 'has_transactions',
        linkedCount: info.linkedCount,
        messageAr: `لا يمكن حذف المورد «${label}» لوجود معاملات فعلية مرتبطة به على النظام (${info.partsAr.join('، ')}).`,
        messageEn: `Cannot delete supplier "${label}" because they have linked transactions (${info.partsEn.join(', ')}).`
      };
    }
    setAllSuppliers(prev => prev.filter(s => s.id !== id));
    addLog('حذف مورد', info.supplier.name, 'purchase');
    return { ok: true };
  };

  const addSupplierGroup = (data: Omit<SupplierGroup, 'id' | 'createdAt'>): SupplierGroup => {
    const newGroup: SupplierGroup = {
      ...data,
      companyId: data.companyId || activeCompany.id,
      id: createUniqueId('sg'),
      createdAt: new Date().toISOString()
    };
    setAllSupplierGroups(prev => [...prev, newGroup]);
    addLog('إضافة مجموعة موردين جديدة', `${newGroup.code} — ${newGroup.nameAr}`, 'purchase');
    return newGroup;
  };

  const updateSupplierGroup = (id: string, updated: Partial<SupplierGroup>) => {
    setAllSupplierGroups(prev => prev.map(g => (g.id === id ? { ...g, ...updated, code: g.code } : g)));
  };

  const deleteSupplierGroup = (id: string) => {
    setAllSupplierGroups(prev => prev.filter(g => g.id !== id));
  };

  const addPurchaseInvoice = (data: Omit<PurchaseInvoice, 'id' | 'createdAt'>): PurchaseInvoice => {
    const docType = data.docType || 'purchase_invoice';
    const isReturnDoc = Boolean(data.isReturn);
    const targetCompanyId = data.companyId || activeCompany.id;
    const newBill: PurchaseInvoice = {
      ...data,
      docType,
      companyId: targetCompanyId,
      id: createUniqueId(docType === 'purchase_order' ? 'po' : isReturnDoc ? 'pret' : 'pinv'),
      createdAt: new Date().toISOString()
    };
    const nextAllBills = [newBill, ...allPurchaseInvoices];
    setAllPurchaseInvoices(nextAllBills);
    setAllSuppliers(prev => refreshSupplierBalances(nextAllBills, prev));

    if (docType === 'purchase_invoice' && data.status !== 'draft' && data.status !== 'cancelled') {
      data.items.forEach(line => {
        if (line.productId) {
          adjustStock(line.productId, line.quantity, line.warehouseId || data.warehouseId);
        }
      });
      if (!isReturnDoc) {
        recordFirstPricesFromLines(targetCompanyId, 'buying', data.items, data.priceListId);
      }
    }

    addLog(
      docType === 'purchase_order'
        ? 'إنشاء طلب شراء'
        : isReturnDoc
        ? 'إصدار مرتجع مشتريات (إشعار مدين)'
        : 'إصدار فاتورة مشتريات',
      `${newBill.billNumber} - ${newBill.supplierName}`,
      'purchase',
      targetCompanyId
    );
    const waPurchaseType: WaPilotDocType =
      docType === 'purchase_order' ? 'purchase_order' : 'purchase_invoice';
    triggerWaPilotRulesRef.current?.(waPurchaseType, 'After Insert', newBill as unknown as Record<string, unknown>);
    if (newBill.status !== 'draft' && newBill.status !== 'cancelled') {
      triggerWaPilotRulesRef.current?.(waPurchaseType, 'On Submit', newBill as unknown as Record<string, unknown>);
    }
    return newBill;
  };

  const convertPurchaseOrderToInvoice = (orderId: string): PurchaseInvoice | undefined => {
    const order = allPurchaseInvoices.find(b => b.id === orderId);
    if (!order || order.status === 'draft' || order.status === 'cancelled') return undefined;
    const count =
      purchaseInvoices.filter(b => (b.docType || 'purchase_invoice') === 'purchase_invoice').length + 1;
    const newBillNumber = `${settings.purchasePrefix}-${String(count).padStart(3, '0')}`;
    const newInvoice: PurchaseInvoice = {
      ...order,
      id: createUniqueId('pinv'),
      docType: 'purchase_invoice',
      billNumber: newBillNumber,
      status: 'submitted',
      amountPaid: 0,
      sourceOrderId: order.id,
      sourceOrderNumber: order.billNumber,
      createdAt: new Date().toISOString()
    };
    const nextAllBills = [newInvoice, ...allPurchaseInvoices];
    setAllPurchaseInvoices(nextAllBills);
    setAllSuppliers(prev => refreshSupplierBalances(nextAllBills, prev));
    order.items.forEach(line => {
      if (line.productId) {
        adjustStock(line.productId, line.quantity, line.warehouseId || order.warehouseId);
      }
    });
    if (!newInvoice.isReturn) {
      recordFirstPricesFromLines(
        newInvoice.companyId || activeCompany.id,
        'buying',
        newInvoice.items,
        newInvoice.priceListId
      );
    }
    addLog('تحويل طلب شراء إلى فاتورة شراء', `${order.billNumber} -> ${newBillNumber}`, 'purchase');
    return newInvoice;
  };

  const updatePurchaseInvoice = (id: string, updated: Partial<PurchaseInvoice>) => {
    const prevBill = allPurchaseInvoices.find(p => p.id === id);
    if (prevBill && prevBill.status !== 'draft') {
      const safePatch: Partial<PurchaseInvoice> = {};
      if (updated.printFormatId !== undefined && updated.printFormatId !== prevBill.printFormatId) {
        safePatch.printFormatId = updated.printFormatId;
      }
      if (updated.attachments !== undefined) {
        safePatch.attachments = updated.attachments;
      }
      if (updated.dueDate !== undefined && updated.dueDate !== prevBill.dueDate) {
        safePatch.dueDate = updated.dueDate;
      }
      if (updated.supplierInvoiceNo !== undefined && updated.supplierInvoiceNo !== prevBill.supplierInvoiceNo) {
        safePatch.supplierInvoiceNo = updated.supplierInvoiceNo;
      }
      if (updated.notes !== undefined && updated.notes !== prevBill.notes) {
        safePatch.notes = updated.notes;
      }
      if (updated.costCenterId !== undefined && updated.costCenterId !== prevBill.costCenterId) {
        safePatch.costCenterId = updated.costCenterId;
      }
      if (updated.costCenterName !== undefined && updated.costCenterName !== prevBill.costCenterName) {
        safePatch.costCenterName = updated.costCenterName;
      }
      if (Object.keys(safePatch).length > 0) {
        setAllPurchaseInvoices(prev =>
          prev.map(p => (p.id === id ? { ...p, ...safePatch } : p))
        );
      }
      return;
    }
    const nextAll = allPurchaseInvoices.map(p => (p.id === id ? { ...p, ...updated, billNumber: p.billNumber } : p));
    setAllPurchaseInvoices(nextAll);
    setAllSuppliers(prev => refreshSupplierBalances(nextAll, prev));
    if (
      prevBill &&
      (prevBill.docType || 'purchase_invoice') === 'purchase_invoice' &&
      prevBill.status === 'draft' &&
      updated.status &&
      updated.status !== 'draft' &&
      updated.status !== 'cancelled'
    ) {
      const itemsToAdjust = updated.items || prevBill.items;
      const whId = updated.warehouseId !== undefined ? updated.warehouseId : prevBill.warehouseId;
      itemsToAdjust.forEach(line => {
        if (line.productId) {
          adjustStock(line.productId, line.quantity, line.warehouseId || whId);
        }
      });
      const isReturnDoc = updated.isReturn !== undefined ? updated.isReturn : prevBill.isReturn;
      if (!isReturnDoc) {
        recordFirstPricesFromLines(
          prevBill.companyId || activeCompany.id,
          'buying',
          itemsToAdjust,
          updated.priceListId !== undefined ? updated.priceListId : prevBill.priceListId
        );
      }
    }
  };

  const deletePurchaseInvoice = (
    id: string
  ): { ok: boolean; reason?: 'has_payments' | 'must_cancel_first' | 'no_permission' } => {
    if (!hasPermission('buying', 'delete')) {
      return { ok: false, reason: 'no_permission' };
    }
    const bill = allPurchaseInvoices.find(p => p.id === id);
    if (!bill) return { ok: true };

    if (bill.status !== 'draft' && bill.status !== 'cancelled') {
      return { ok: false, reason: 'must_cancel_first' };
    }

    if ((bill.docType || 'purchase_invoice') === 'purchase_invoice' && bill.status !== 'cancelled') {
      const hasActivePayments =
        allPaymentEntries.some(p => p.status !== 'cancelled' && doesPaymentMatchPurchaseBill(p, bill)) ||
        Math.abs(bill.amountPaid || 0) > 0.01;
      if (hasActivePayments) {
        return { ok: false, reason: 'has_payments' };
      }
    }

    const filtered = allPurchaseInvoices.filter(p => p.id !== id);
    setAllPurchaseInvoices(filtered);
    setAllSuppliers(prev => refreshSupplierBalances(filtered, prev));
    addLog('حذف مستند مشتريات', `${bill.billNumber} - ${bill.supplierName}`, 'purchase', bill.companyId);
    return { ok: true };
  };

  const cancelPurchaseInvoice = (id: string, options?: { cancelPayments?: boolean }) => {
    if (!hasPermission('buying', 'post')) return;
    const bill = allPurchaseInvoices.find(b => b.id === id);
    if (!bill || bill.status === 'cancelled') return;

    const cancelPayments = options?.cancelPayments !== false;
    if ((bill.docType || 'purchase_invoice') === 'purchase_invoice' && bill.status !== 'draft') {
      bill.items.forEach(line => {
        if (line.productId) {
          adjustStock(line.productId, -line.quantity, line.warehouseId || bill.warehouseId);
        }
      });
    }

    const nextBill: PurchaseInvoice = {
      ...bill,
      status: 'cancelled',
      amountPaid: cancelPayments ? 0 : bill.amountPaid
    };
    const nextAll = allPurchaseInvoices.map(b => (b.id === id ? nextBill : b));
    setAllPurchaseInvoices(nextAll);
    setAllSuppliers(prev => refreshSupplierBalances(nextAll, prev));

    if (cancelPayments) {
      setAllPaymentEntries(prev =>
        prev.map(p =>
          p.status !== 'cancelled' && doesPaymentMatchPurchaseBill(p, bill)
            ? { ...p, status: 'cancelled' }
            : p
        )
      );
    }

    addLog('إلغاء فاتورة / مستند مشتريات', `${bill.billNumber} - ${bill.supplierName}`, 'purchase', bill.companyId);
  };

  const markPurchaseInvoicePaid = (
    id: string,
    amount?: number,
    options?: {
      modeOfPayment?: string;
      bankOrCashAccountId?: string;
      referenceNumber?: string;
      remarks?: string;
      date?: string;
    }
  ): PaymentEntry | undefined => {
    const bill = allPurchaseInvoices.find(b => b.id === id);
    if (!bill || bill.status === 'draft' || bill.status === 'cancelled') return undefined;
    const isReturnDoc = Boolean(bill.isReturn || bill.grandTotal < 0);
    const totalAbs = Math.abs(bill.grandTotal);
    const alreadyPaidAbs = Math.abs(bill.amountPaid || 0);
    const remainingAbs = Math.max(0, Math.round((totalAbs - alreadyPaidAbs) * 100) / 100);
    const installmentAbs =
      amount !== undefined
        ? Math.min(remainingAbs > 0 ? remainingAbs : totalAbs, Math.max(0, Math.round(Math.abs(amount) * 100) / 100))
        : remainingAbs;
    if (installmentAbs <= 0) return undefined;

    const newTotalPaidAbs = Math.min(totalAbs, Math.round((alreadyPaidAbs + installmentAbs) * 100) / 100);
    const isFull = newTotalPaidAbs >= totalAbs - 0.01;
    const finalPaidAbs = isFull ? totalAbs : newTotalPaidAbs;
    const signedNewTotalPaid = isReturnDoc ? -finalPaidAbs : finalPaidAbs;

    const nextAll = allPurchaseInvoices.map(b => {
      if (b.id === id) {
        return {
          ...b,
          amountPaid: signedNewTotalPaid,
          status: isFull ? ('paid' as const) : ('partial' as const)
        };
      }
      return b;
    });

    setAllPurchaseInvoices(nextAll);
    setAllSuppliers(prev => refreshSupplierBalances(nextAll, prev));

    const createdPayment = addPaymentEntry(
      {
        companyId: bill.companyId || activeCompany.id,
        paymentNumber: `${isReturnDoc ? 'REC' : 'PAY'}-${Date.now().toString().slice(-4)}`,
        type: isReturnDoc ? 'receive' : 'pay',
        partyType: 'supplier',
        partyId: bill.supplierId,
        partyName: bill.supplierName,
        branchId: bill.branchId,
        branchName: bill.branchName,
        costCenterId: bill.costCenterId,
        costCenterName: bill.costCenterName,
        amount: installmentAbs,
        date: options?.date || new Date().toISOString().split('T')[0],
        modeOfPayment: options?.modeOfPayment || 'bank_transfer',
        bankOrCashAccountId: options?.bankOrCashAccountId || getDefaultCompanyBankAccountId(),
        referenceNumber: options?.referenceNumber,
        remarks:
          options?.remarks ||
          (isReturnDoc
            ? `تحصيل مسترد مرتجع المشتريات ${bill.billNumber}`
            : isFull && alreadyPaidAbs === 0
            ? `سداد مستحقات فاتورة الشراء ${bill.billNumber}`
            : `دفعة من فاتورة الشراء ${bill.billNumber}`),
        linkedInvoiceId: bill.id,
        linkedInvoiceNumber: bill.billNumber,
        linkedDocType: 'purchase_invoice',
        allocations: [{ docId: bill.id, amount: installmentAbs }],
        partyBalanceApplied: true,
        status: 'confirmed'
      },
      { skipPartySync: true }
    );

    addLog(
      isReturnDoc ? 'تحصيل مسترد مرتجع مشتريات' : 'سداد فاتورة مشتريات مورد',
      `${bill.billNumber} - ${formatCurrency(installmentAbs)}`,
      'payment'
    );
    return createdPayment;
  };

  // ----------------------------------------------------
  // STOCK ACTIONS
  // ----------------------------------------------------
  const resolveCompanyDefaultWhId = (companyId: string) => {
    const compWhs = allWarehouses.filter(w => (w.companyId || 'comp-1') === companyId);
    return compWhs.find(w => w.isDefault)?.id || compWhs[0]?.id || 'wh-main';
  };

  const buildNormalizedWarehouseStocks = (
    item: InventoryItem,
    companyWhs: Warehouse[]
  ): Record<string, number> => {
    const defWh =
      item.warehouseId && companyWhs.some(w => w.id === item.warehouseId)
        ? item.warehouseId
        : companyWhs.find(w => w.isDefault)?.id || companyWhs[0]?.id || 'wh-main';
    const stocks: Record<string, number> = {};
    companyWhs.forEach(w => {
      stocks[w.id] = 0;
    });
    if (item.warehouseStocks && Object.keys(item.warehouseStocks).length > 0) {
      Object.entries(item.warehouseStocks).forEach(([k, v]) => {
        stocks[k] = Number(v) || 0;
      });
    } else {
      stocks[defWh] = item.stockQuantity || 0;
    }
    return stocks;
  };

  const applyStockEntryToInventoryList = (
    itemsList: InventoryItem[],
    entry: StockEntry,
    direction: 1 | -1
  ): InventoryItem[] => {
    const coId = entry.companyId || activeCompany.id;
    const companyWhs = allWarehouses.filter(w => (w.companyId || 'comp-1') === coId);

    const qtyByItemId: Record<string, number> = {};
    if (entry.items && entry.items.length > 0) {
      entry.items.forEach(line => {
        if (!line.itemId) return;
        qtyByItemId[line.itemId] = (qtyByItemId[line.itemId] || 0) + (Number(line.quantity) || 0);
      });
    } else if (entry.itemId) {
      qtyByItemId[entry.itemId] = Number(entry.quantity) || 0;
    }

    return itemsList.map(item => {
      const qty = qtyByItemId[item.id] || 0;
      if (!qty) return item;

      const stocks = buildNormalizedWarehouseStocks(item, companyWhs);

      if (entry.type === 'receipt' && entry.targetWarehouseId) {
        stocks[entry.targetWarehouseId] = Math.max(
          0,
          (stocks[entry.targetWarehouseId] || 0) + direction * qty
        );
      } else if (entry.type === 'issue' && entry.sourceWarehouseId) {
        stocks[entry.sourceWarehouseId] = Math.max(
          0,
          (stocks[entry.sourceWarehouseId] || 0) - direction * qty
        );
      } else if (entry.type === 'transfer' && entry.sourceWarehouseId && entry.targetWarehouseId) {
        stocks[entry.sourceWarehouseId] = Math.max(
          0,
          (stocks[entry.sourceWarehouseId] || 0) - direction * qty
        );
        stocks[entry.targetWarehouseId] = Math.max(
          0,
          (stocks[entry.targetWarehouseId] || 0) + direction * qty
        );
      }

      const totalQty = Object.values(stocks).reduce((s, val) => s + (Number(val) || 0), 0);
      return {
        ...item,
        warehouseStocks: stocks,
        stockQuantity: totalQty
      };
    });
  };

  const addInventoryItem = (data: Omit<InventoryItem, 'id'>): InventoryItem => {
    const defWhId = data.warehouseId || resolveCompanyDefaultWhId(activeCompany.id);
    const qty = Number(data.stockQuantity) || 0;
    const defaults = getDefaultItemAccounts();
    const resolvedIncomeAccId = data.incomeAccountId || defaults.incomeAccountId;
    const resolvedIncomeAccNode = resolvedIncomeAccId
      ? rawChartOfAccounts.find(a => a.id === resolvedIncomeAccId)
      : undefined;
    const resolvedExpenseAccId = data.expenseAccountId || defaults.expenseAccountId;
    const resolvedExpenseAccNode = resolvedExpenseAccId
      ? rawChartOfAccounts.find(a => a.id === resolvedExpenseAccId)
      : undefined;
    const newItem: InventoryItem = {
      ...data,
      incomeAccountId: resolvedIncomeAccId || undefined,
      incomeAccountName:
        data.incomeAccountName ||
        (resolvedIncomeAccNode
          ? language === 'ar'
            ? resolvedIncomeAccNode.nameAr
            : resolvedIncomeAccNode.nameEn || resolvedIncomeAccNode.nameAr
          : defaults.incomeAccountName || undefined),
      expenseAccountId: resolvedExpenseAccId || undefined,
      expenseAccountName:
        data.expenseAccountName ||
        (resolvedExpenseAccNode
          ? language === 'ar'
            ? resolvedExpenseAccNode.nameAr
            : resolvedExpenseAccNode.nameEn || resolvedExpenseAccNode.nameAr
          : defaults.expenseAccountName || undefined),
      minStockAlert: Math.max(0, Number(data.minStockAlert) || 0),
      warehouseId: defWhId,
      warehouseStocks: data.warehouseStocks || { [defWhId]: qty },
      companyId: activeCompany.id,
      id: createUniqueId('p')
    };
    setAllInventory(prev => [newItem, ...prev]);
    addLog('إضافة صنف جديد في الكتالوج', `${newItem.name}`, 'stock');
    return newItem;
  };

  const updateInventoryItem = (id: string, updated: Partial<InventoryItem>) => {
    setAllInventory(prev =>
      prev.map(item => {
        if (item.id !== id) return item;
        const coId = item.companyId || activeCompany.id;
        const companyWhs = allWarehouses.filter(w => (w.companyId || 'comp-1') === coId);
        const defWhId = updated.warehouseId || item.warehouseId || resolveCompanyDefaultWhId(coId);
        let nextStocks = updated.warehouseStocks
          ? { ...updated.warehouseStocks }
          : buildNormalizedWarehouseStocks(item, companyWhs);

        if (updated.stockQuantity !== undefined && !updated.warehouseStocks) {
          const oldTotal = item.stockQuantity || 0;
          const delta = Number(updated.stockQuantity) - oldTotal;
          nextStocks[defWhId] = Math.max(0, (nextStocks[defWhId] || 0) + delta);
        }

        const totalQty = Object.values(nextStocks).reduce((s, v) => s + (Number(v) || 0), 0);
        return {
          ...item,
          ...updated,
          sku: item.sku || updated.sku || '',
          warehouseId: defWhId,
          warehouseStocks: nextStocks,
          stockQuantity: updated.stockQuantity !== undefined ? totalQty : item.stockQuantity
        };
      })
    );
  };

  const deleteInventoryItem = (id: string): EntityDeleteResult => {
    const target = allInventory.find(i => i.id === id);
    if (!target) {
      return { ok: false, reason: 'not_found', messageAr: 'الصنف غير موجود.', messageEn: 'Item not found.' };
    }
    const salesRef = allInvoices.filter(inv => inv.items.some(it => it.productId === id)).length;
    const purchRef = allPurchaseInvoices.filter(b => b.items.some(it => it.productId === id)).length;
    const posRef = allPosInvoices.filter(p => p.items.some(it => it.productId === id)).length;
    const stkRef = allStockEntries.filter(
      e => e.itemId === id || (e.items && e.items.some(it => it.itemId === id))
    ).length;
    const recRef = allStockReconciliations.filter(r => r.items.some(it => it.itemId === id)).length;
    const bomRef = allBoms.filter(b => b.itemId === id || b.items.some(m => m.itemId === id)).length;
    const linkedCount = salesRef + purchRef + posRef + stkRef + recRef + bomRef;
    if (linkedCount > 0) {
      return {
        ok: false,
        reason: 'has_transactions',
        linkedCount,
        messageAr: `لا يمكن حذف الصنف «${target.name}» لوجود ${linkedCount} معاملة/سجل مرتبط به على النظام.`,
        messageEn: `Cannot delete item "${target.name}" with ${linkedCount} linked transaction(s).`
      };
    }
    setAllInventory(prev => prev.filter(item => item.id !== id));
    addLog('حذف صنف مخزني', target.name, 'stock');
    return { ok: true };
  };

  const adjustStock = (id: string, delta: number, warehouseId?: string) => {
    setAllInventory(prev =>
      prev.map(item => {
        if (item.id !== id || item.type === 'service') return item;
        const coId = item.companyId || activeCompany.id;
        const companyWhs = allWarehouses.filter(w => (w.companyId || 'comp-1') === coId);
        const defWhId = warehouseId || item.warehouseId || resolveCompanyDefaultWhId(coId);
        const stocks = buildNormalizedWarehouseStocks(item, companyWhs);
        stocks[defWhId] = Math.max(0, (stocks[defWhId] || 0) + delta);
        const nextStock = Object.values(stocks).reduce((s, v) => s + (Number(v) || 0), 0);
        return { ...item, warehouseStocks: stocks, stockQuantity: nextStock };
      })
    );
  };

  const addStockEntry = (
    data: Omit<StockEntry, 'id' | 'entryNumber' | 'createdAt' | 'companyId'> & {
      entryNumber?: string;
      companyId?: string;
    }
  ): StockEntry => {
    const targetCompanyId = data.companyId || activeCompany.id;
    const prefix = data.type === 'receipt' ? 'STR' : data.type === 'issue' ? 'STI' : 'STE';
    const uniqSuffix = Math.random().toString(36).slice(2, 5);
    const newEntry: StockEntry = {
      ...data,
      companyId: targetCompanyId,
      id: `stk-${Date.now().toString().slice(-6)}-${uniqSuffix}`,
      entryNumber: data.entryNumber || `${prefix}-${Date.now().toString().slice(-4)}-${uniqSuffix.toUpperCase()}`,
      createdAt: new Date().toISOString()
    };

    setAllStockEntries(prev => [newEntry, ...prev]);
    setAllInventory(prev => applyStockEntryToInventoryList(prev, newEntry, 1));

    const logTitle =
      newEntry.type === 'receipt'
        ? 'قيد استلام مواد مخزني'
        : newEntry.type === 'issue'
        ? 'قيد صرف مواد مخزني'
        : 'قيد نقل مواد بين المستودعات';
    addLog(logTitle, `${newEntry.itemName} (${newEntry.quantity} وحدة)`, 'stock', targetCompanyId);
    return newEntry;
  };

  const updateStockEntry = (id: string, updated: Partial<StockEntry>) => {
    const oldEntry = allStockEntries.find(e => e.id === id);
    if (!oldEntry) return;
    const nextEntry: StockEntry = { ...oldEntry, ...updated, entryNumber: oldEntry.entryNumber };

    setAllInventory(prev => {
      const reverted = applyStockEntryToInventoryList(prev, oldEntry, -1);
      return applyStockEntryToInventoryList(reverted, nextEntry, 1);
    });
    setAllStockEntries(prev => prev.map(e => (e.id === id ? nextEntry : e)));
    addLog('تعديل قيد مخزون', `${nextEntry.entryNumber} - ${nextEntry.itemName}`, 'stock');
  };

  const transferStock = (itemId: string, sourceWhId: string, targetWhId: string, qty: number) => {
    const item = inventory.find(i => i.id === itemId);
    const sourceWh = warehouses.find(w => w.id === sourceWhId);
    const targetWh = warehouses.find(w => w.id === targetWhId);
    const unitCost = item ? item.costPrice : 0;
    const totalCost = unitCost * qty;
    const itemName = item ? item.name : 'صنف مخزني';

    addStockEntry({
      type: 'transfer',
      date: new Date().toISOString().split('T')[0],
      sourceWarehouseId: sourceWhId,
      targetWarehouseId: targetWhId,
      itemId,
      itemName,
      quantity: qty,
      unitCost,
      totalCost,
      items: [
        {
          id: 'stl-' + Date.now().toString().slice(-6),
          itemId,
          itemName,
          sku: item?.sku,
          unit: item?.unit,
          quantity: qty,
          unitCost,
          totalCost
        }
      ],
      notes: `نقل من ${sourceWh?.name || 'مستودع'} إلى ${targetWh?.name || 'مستودع'}`
    });
  };

  const addWarehouse = (data: Omit<Warehouse, 'id'>): Warehouse => {
    const newWh: Warehouse = {
      ...data,
      companyId: activeCompany.id,
      id: createUniqueId('wh')
    };
    setAllWarehouses(prev => [...prev, newWh]);
    addLog('إضافة مستودع جديد', newWh.name, 'stock');
    return newWh;
  };

  const updateWarehouse = (id: string, updated: Partial<Warehouse>) => {
    setAllWarehouses(prev => prev.map(w => (w.id === id ? { ...w, ...updated, code: w.code } : w)));
    addLog('تعديل بيانات مستودع', `مستودع #${id}`, 'stock');
  };

  const deleteWarehouse = (id: string): EntityDeleteResult => {
    const wh = allWarehouses.find(w => w.id === id);
    if (!wh) {
      return { ok: false, reason: 'not_found', messageAr: 'المستودع غير موجود.', messageEn: 'Warehouse not found.' };
    }
    const linkedCount =
      allStockEntries.filter(e => e.sourceWarehouseId === id || e.targetWarehouseId === id).length +
      allInvoices.filter(i => i.warehouseId === id).length +
      allPurchaseInvoices.filter(b => b.warehouseId === id).length +
      allPosInvoices.filter(p => p.warehouseId === id).length +
      allStockReconciliations.filter(r => r.warehouseId === id).length;
    if (linkedCount > 0) {
      return {
        ok: false,
        reason: 'has_transactions',
        linkedCount,
        messageAr: `لا يمكن حذف المستودع «${wh.name}» لوجود ${linkedCount} حركة/فاتورة مرتبطة به على النظام.`,
        messageEn: `Cannot delete warehouse "${wh.name}" with ${linkedCount} linked transaction(s).`
      };
    }
    setAllWarehouses(prev => prev.filter(w => w.id !== id));
    addLog('حذف مستودع', wh.name, 'stock');
    return { ok: true };
  };

  const deleteStockEntry = (id: string) => {
    const entry = allStockEntries.find(e => e.id === id);
    if (entry) {
      setAllInventory(prev => applyStockEntryToInventoryList(prev, entry, -1));
    }
    setAllStockEntries(prev => prev.filter(e => e.id !== id));
    addLog('حذف قيد مخزون', entry?.entryNumber || `سند #${id}`, 'stock');
  };

  const applyStockReconciliationToInventoryList = (
    itemsList: InventoryItem[],
    doc: StockReconciliation,
    direction: 1 | -1
  ): InventoryItem[] => {
    const coId = doc.companyId || activeCompany.id;
    const companyWhs = allWarehouses.filter(w => (w.companyId || 'comp-1') === coId);

    const linesByItem = new Map<string, StockReconciliation['items']>();
    doc.items.forEach(line => {
      if (!line.itemId || !line.warehouseId) return;
      const arr = linesByItem.get(line.itemId) || [];
      arr.push(line);
      linesByItem.set(line.itemId, arr);
    });

    return itemsList.map(item => {
      const itemLines = linesByItem.get(item.id);
      if (!itemLines || itemLines.length === 0) return item;

      const stocks = buildNormalizedWarehouseStocks(item, companyWhs);
      let nextCostPrice = item.costPrice;

      itemLines.forEach(line => {
        if (direction === 1) {
          stocks[line.warehouseId] = Math.max(0, Number(line.qty) || 0);
          if (Number(line.valuationRate) > 0 || doc.purpose === 'opening_stock') {
            nextCostPrice = Math.max(0, Number(line.valuationRate) || 0);
          }
        } else {
          const diff = Number(line.qtyDifference) || (Number(line.qty) - Number(line.currentQty));
          stocks[line.warehouseId] = Math.max(0, (stocks[line.warehouseId] || 0) - diff);
          if (Number(line.currentValuationRate) > 0) {
            nextCostPrice = Number(line.currentValuationRate);
          }
        }
      });

      const totalQty = Object.values(stocks).reduce((s, val) => s + (Number(val) || 0), 0);
      return {
        ...item,
        warehouseStocks: stocks,
        stockQuantity: totalQty,
        costPrice: nextCostPrice
      };
    });
  };

  const createReconciliationJournal = (doc: StockReconciliation): string | undefined => {
    const coId = doc.companyId || activeCompany.id;
    const netDiff = Number(doc.totalDifferenceAmount) || 0;
    if (!doc.expenseAccountId || Math.abs(netDiff) < 0.001) return undefined;

    const compAccounts = allChartOfAccounts.filter(a => (a.companyId || 'comp-1') === coId);
    const invAcc =
      compAccounts.find(a => a.id === settings.defaultInventoryAccountId) ||
      compAccounts.find(a => a.code === '1140') ||
      compAccounts.find(a => a.rootType === 'Asset' && !a.isGroup);
    const diffAcc = compAccounts.find(a => a.id === doc.expenseAccountId);
    if (!invAcc || !diffAcc || invAcc.id === diffAcc.id) return undefined;

    const absAmt = Math.round(Math.abs(netDiff) * 100) / 100;
    const isIncrease = netDiff > 0;
    const jv = addJournalEntry({
      companyId: coId,
      entryNumber: `JV-${doc.reconciliationNumber}`,
      date: doc.postingDate,
      postingDate: doc.postingDate,
      totalDebit: absAmt,
      totalCredit: absAmt,
      branchId: doc.branchId,
      branchName: doc.branchName,
      reference: doc.reconciliationNumber,
      remarks:
        doc.purpose === 'opening_stock'
          ? `قيد مخزون أول المدة (${doc.reconciliationNumber})`
          : `قيد تسوية جرد المخزون (${doc.reconciliationNumber})`,
      status: 'submitted',
      lines: [
        {
          id: `jvl-${Date.now()}-1`,
          accountId: invAcc.id,
          accountCode: invAcc.code,
          accountName: language === 'ar' ? invAcc.nameAr : invAcc.nameEn || invAcc.nameAr,
          debit: isIncrease ? absAmt : 0,
          credit: isIncrease ? 0 : absAmt,
          costCenterId: doc.costCenterId,
          costCenterName: doc.costCenterName
        },
        {
          id: `jvl-${Date.now()}-2`,
          accountId: diffAcc.id,
          accountCode: diffAcc.code,
          accountName: language === 'ar' ? diffAcc.nameAr : diffAcc.nameEn || diffAcc.nameAr,
          debit: isIncrease ? 0 : absAmt,
          credit: isIncrease ? absAmt : 0,
          costCenterId: doc.costCenterId,
          costCenterName: doc.costCenterName
        }
      ]
    });
    return jv.id;
  };

  const addStockReconciliation = (
    data: Omit<StockReconciliation, 'id' | 'reconciliationNumber' | 'createdAt' | 'companyId'> & {
      reconciliationNumber?: string;
      companyId?: string;
    }
  ): StockReconciliation => {
    const targetCompanyId = data.companyId || activeCompany.id;
    const year = (data.postingDate || new Date().toISOString().split('T')[0]).slice(0, 4);
    const count =
      allStockReconciliations.filter(r => (r.companyId || 'comp-1') === targetCompanyId).length + 1;
    const prefix = data.purpose === 'opening_stock' ? 'SR-OPEN' : 'SR';
    const docNo = data.reconciliationNumber || `${prefix}-${year}-${String(count).padStart(3, '0')}`;

    let newDoc: StockReconciliation = {
      ...data,
      companyId: targetCompanyId,
      id: 'sr-' + Date.now().toString().slice(-6),
      reconciliationNumber: docNo,
      createdAt: new Date().toISOString()
    };

    if (newDoc.status === 'submitted') {
      setAllInventory(prev => applyStockReconciliationToInventoryList(prev, newDoc, 1));
      const jvId = createReconciliationJournal(newDoc);
      if (jvId) {
        newDoc = { ...newDoc, journalEntryId: jvId };
      }
    }

    setAllStockReconciliations(prev => [newDoc, ...prev]);
    addLog(
      newDoc.purpose === 'opening_stock' ? 'تسجيل مخزون أول المدة' : 'جرد وتسوية المخزون',
      `${newDoc.reconciliationNumber} (${newDoc.items.length} أصناف)`,
      'stock',
      targetCompanyId
    );
    return newDoc;
  };

  const updateStockReconciliation = (id: string, updated: Partial<StockReconciliation>) => {
    const existing = allStockReconciliations.find(r => r.id === id);
    if (!existing) return;
    let nextDoc: StockReconciliation = {
      ...existing,
      ...updated,
      reconciliationNumber: existing.reconciliationNumber
    };

    if (existing.status === 'draft' && nextDoc.status === 'submitted') {
      setAllInventory(prev => applyStockReconciliationToInventoryList(prev, nextDoc, 1));
      const jvId = createReconciliationJournal(nextDoc);
      if (jvId) {
        nextDoc = { ...nextDoc, journalEntryId: jvId };
      }
    }

    setAllStockReconciliations(prev => prev.map(r => (r.id === id ? nextDoc : r)));
    addLog('تحديث مستند جرد المخزون', nextDoc.reconciliationNumber, 'stock', nextDoc.companyId);
  };

  const submitStockReconciliation = (id: string) => {
    if (!hasPermission('stock', 'post')) return;
    const existing = allStockReconciliations.find(r => r.id === id);
    if (!existing || existing.status !== 'draft') return;
    updateStockReconciliation(id, { status: 'submitted' });
  };

  const cancelStockReconciliation = (id: string) => {
    if (!hasPermission('stock', 'post')) return;
    const existing = allStockReconciliations.find(r => r.id === id);
    if (!existing || existing.status !== 'submitted') return;
    setAllInventory(prev => applyStockReconciliationToInventoryList(prev, existing, -1));
    if (existing.journalEntryId) {
      setAllJournalEntries(prev => prev.filter(j => j.id !== existing.journalEntryId));
    }
    setAllStockReconciliations(prev =>
      prev.map(r => (r.id === id ? { ...r, status: 'cancelled', journalEntryId: undefined } : r))
    );
    addLog('إلغاء وعكس مستند جرد المخزون', existing.reconciliationNumber, 'stock', existing.companyId);
  };

  const deleteStockReconciliation = (
    id: string
  ): { ok: boolean; reason?: 'must_cancel_first' | 'no_permission' } => {
    if (!hasPermission('stock', 'delete')) {
      return { ok: false, reason: 'no_permission' };
    }
    const existing = allStockReconciliations.find(r => r.id === id);
    if (!existing) return { ok: true };
    if (existing.status !== 'draft' && existing.status !== 'cancelled') {
      return { ok: false, reason: 'must_cancel_first' };
    }
    setAllStockReconciliations(prev => prev.filter(r => r.id !== id));
    addLog('حذف مستند جرد المخزون', existing.reconciliationNumber || id, 'stock', existing.companyId);
    return { ok: true };
  };

  // ----------------------------------------------------
  // ACCOUNTING ACTIONS
  // ----------------------------------------------------
  const applyJournalToChartOfAccounts = (lines: JournalEntry['lines'], targetCompanyId?: string) => {
    const coId = targetCompanyId || activeCompany.id;
    setAllChartOfAccounts(prev =>
      prev.map(acc => {
        if ((acc.companyId || 'comp-1') !== coId) return acc;
        const matchingLines = lines.filter(l => l.accountId === acc.id);
        if (matchingLines.length === 0) return acc;
        const netChange = matchingLines.reduce((sum, l) => sum + (l.debit - l.credit), 0);
        const isDebitNormal = acc.rootType === 'Asset' || acc.rootType === 'Expense';
        const newBal = isDebitNormal ? acc.balance + netChange : acc.balance - netChange;
        return { ...acc, balance: Math.max(0, newBal) };
      })
    );
  };

  const addJournalEntry = (data: Omit<JournalEntry, 'id' | 'createdAt'>): JournalEntry => {
    const newEntry: JournalEntry = {
      ...data,
      companyId: data.companyId || activeCompany.id,
      id: createUniqueId('jv'),
      createdAt: new Date().toISOString()
    };
    setAllJournalEntries(prev => [newEntry, ...prev]);

    if (newEntry.status !== 'draft') {
      applyJournalToChartOfAccounts(data.lines, newEntry.companyId);
    }

    addLog('تسجيل قيد يومية مزدوج', `${newEntry.entryNumber} - ${newEntry.remarks}`, 'journal', newEntry.companyId);
    return newEntry;
  };

  const updateJournalEntry = (id: string, updated: Partial<JournalEntry>) => {
    const existing = allJournalEntries.find(j => j.id === id);
    if (existing && existing.status !== 'draft') {
      if (updated.attachments !== undefined) {
        setAllJournalEntries(prev =>
          prev.map(j => (j.id === id ? { ...j, attachments: updated.attachments } : j))
        );
        addLog('تحديث مرفقات قيد يومية', existing.entryNumber, 'journal', existing.companyId);
      }
      return;
    }
    const merged: JournalEntry | undefined = existing
      ? { ...existing, ...updated, entryNumber: existing.entryNumber }
      : undefined;
    setAllJournalEntries(prev => prev.map(j => (j.id === id ? { ...j, ...updated, entryNumber: j.entryNumber } : j)));
    if (existing && updated.status === 'submitted' && merged) {
      applyJournalToChartOfAccounts(merged.lines, merged.companyId);
      addLog('تأكيد وترحيل قيد يومية', `${merged.entryNumber} - ${merged.remarks}`, 'journal', merged.companyId);
    } else {
      addLog('تعديل قيد يومية', existing?.entryNumber || `قيد #${id}`, 'journal', existing?.companyId);
    }
  };

  const confirmJournalEntry = (id: string) => {
    if (!hasPermission('accounting', 'post')) return;
    const jv = allJournalEntries.find(j => j.id === id);
    if (!jv || jv.status !== 'draft') return;
    setAllJournalEntries(prev => prev.map(j => (j.id === id ? { ...j, status: 'submitted' } : j)));
    applyJournalToChartOfAccounts(jv.lines, jv.companyId);
    addLog('تأكيد وترحيل قيد يومية', `${jv.entryNumber} - ${jv.remarks}`, 'journal', jv.companyId);
  };

  const cancelJournalEntry = (id: string) => {
    if (!hasPermission('accounting', 'post')) return;
    const jv = allJournalEntries.find(j => j.id === id);
    if (!jv || jv.status === 'cancelled') return;
    if (jv.status === 'submitted') {
      const reversedLines = jv.lines.map(l => ({
        ...l,
        debit: -Math.abs(l.debit || 0),
        credit: -Math.abs(l.credit || 0)
      }));
      applyJournalToChartOfAccounts(reversedLines, jv.companyId);
    }
    setAllJournalEntries(prev => prev.map(j => (j.id === id ? { ...j, status: 'cancelled' } : j)));
    addLog('إلغاء قيد يومية', `${jv.entryNumber} - ${jv.remarks}`, 'journal', jv.companyId);
  };

  const deleteJournalEntry = (
    id: string
  ): { ok: boolean; reason?: 'must_cancel_first' | 'no_permission' } => {
    if (!hasPermission('accounting', 'delete')) {
      return { ok: false, reason: 'no_permission' };
    }
    const jv = allJournalEntries.find(j => j.id === id);
    if (!jv) return { ok: true };
    if (jv.status !== 'draft' && jv.status !== 'cancelled') {
      return { ok: false, reason: 'must_cancel_first' };
    }
    setAllJournalEntries(prev => prev.filter(j => j.id !== id));
    addLog('حذف قيد يومية', jv.entryNumber || `قيد #${id}`, 'journal', jv.companyId);
    return { ok: true };
  };

  const applyConfirmedPaymentFinancialImpact = (pay: PaymentEntry): PaymentEntry => {
    const r2 = (n: number) => Math.round(n * 100) / 100;
    const absAmt = r2(Math.abs(Number(pay.amount) || 0));
    if (
      (pay.status || 'confirmed') !== 'confirmed' ||
      pay.partyBalanceApplied ||
      pay.type === 'transfer' ||
      absAmt <= 0 ||
      (pay.partyType !== 'supplier' && pay.partyType !== 'client')
    ) {
      return pay;
    }

    const compId = pay.companyId || activeCompany.id;
    const normParty = (s?: string) => (s || '').trim().toLowerCase();

    if (pay.partyType === 'supplier') {
      const targetSup =
        allSuppliers.find(s => (s.companyId || 'comp-1') === compId && s.id === pay.partyId) ||
        allSuppliers.find(
          s => (s.companyId || 'comp-1') === compId && normParty(s.name) === normParty(pay.partyName)
        );
      const supId = targetSup?.id || pay.partyId;
      const isReturnRefund = pay.type === 'receive';
      let remainingToAllocate = absAmt;
      const allocations: { docId: string; amount: number }[] = [];
      const allocMap = new Map<string, number>();

      const hasExplicitLink = Boolean(pay.linkedInvoiceId || pay.linkedInvoiceNumber);
      const candidateBills = allPurchaseInvoices
        .filter(
          b =>
            (b.companyId || 'comp-1') === compId &&
            (b.docType || 'purchase_invoice') === 'purchase_invoice' &&
            b.status !== 'draft' &&
            b.status !== 'cancelled'
        )
        .filter(b => {
          if (hasExplicitLink) return doesPaymentMatchPurchaseBill(pay, b);
          if (isReturnRefund) return false;
          if (!supId) return false;
          const isRet = Boolean(b.isReturn || b.grandTotal < 0);
          return !isRet && b.supplierId === supId;
        })
        .sort((a, b) => (a.billDate || a.createdAt || '').localeCompare(b.billDate || b.createdAt || ''));

      candidateBills.forEach(bill => {
        if (remainingToAllocate <= 0.005) return;
        const isRet = Boolean(bill.isReturn || bill.grandTotal < 0);
        if (isReturnRefund !== isRet) return;
        const totalAbs = Math.abs(Number(bill.grandTotal) || 0);
        const alreadyPaidAbs = Math.abs(Number(bill.amountPaid) || 0);
        const openAbs = Math.max(0, r2(totalAbs - alreadyPaidAbs));
        if (openAbs <= 0.005) return;
        const alloc = Math.min(openAbs, remainingToAllocate);
        allocations.push({ docId: bill.id, amount: r2(alloc) });
        allocMap.set(bill.id, r2(alloc));
        remainingToAllocate = r2(remainingToAllocate - alloc);
      });

      if (allocMap.size > 0) {
        setAllPurchaseInvoices(prev =>
          prev.map(b => {
            const alloc = allocMap.get(b.id);
            if (!alloc) return b;
            const isRet = Boolean(b.isReturn || b.grandTotal < 0);
            const totalAbs = Math.abs(Number(b.grandTotal) || 0);
            const newPaidAbs = Math.min(totalAbs, r2(Math.abs(Number(b.amountPaid) || 0) + alloc));
            const isFull = totalAbs > 0 && newPaidAbs >= totalAbs - 0.01;
            return {
              ...b,
              amountPaid: isRet ? -newPaidAbs : newPaidAbs,
              status: isFull ? 'paid' : 'partial'
            };
          })
        );
      }

      if (targetSup) {
        const signedPaidDelta = pay.type === 'pay' ? absAmt : -absAmt;
        setAllSuppliers(prev =>
          prev.map(s => {
            if (s.id !== targetSup.id) return s;
            const nextPaid = r2((Number(s.totalPaid) || 0) + signedPaidDelta);
            return {
              ...s,
              totalPaid: nextPaid,
              balanceDue: Math.max(0, r2((Number(s.totalPurchased) || 0) - nextPaid))
            };
          })
        );
      }

      return { ...pay, partyId: supId, allocations, partyBalanceApplied: true };
    }

    // Client payment ('receive' = collection from client, 'pay' = refund to client)
    const targetClient =
      allClients.find(c => (c.companyId || 'comp-1') === compId && c.id === pay.partyId) ||
      allClients.find(
        c => (c.companyId || 'comp-1') === compId && normParty(c.name) === normParty(pay.partyName)
      );
    const clientId = targetClient?.id || pay.partyId;
    const isReturnRefund = pay.type === 'pay';
    let remainingToAllocate = absAmt;
    const allocations: { docId: string; amount: number }[] = [];
    const allocMap = new Map<string, number>();

    const hasExplicitLink = Boolean(pay.linkedInvoiceId || pay.linkedInvoiceNumber);
    const candidateInvoices = allInvoices
      .filter(
        inv =>
          (inv.companyId || 'comp-1') === compId &&
          inv.type === 'invoice' &&
          inv.status !== 'draft' &&
          inv.status !== 'cancelled'
      )
      .filter(inv => {
        if (hasExplicitLink) return doesPaymentMatchSalesInvoice(pay, inv);
        if (isReturnRefund) return false;
        if (!clientId) return false;
        const isRet = Boolean(inv.isReturn || inv.grandTotal < 0);
        return !isRet && inv.clientId === clientId;
      })
      .sort((a, b) => (a.issueDate || a.createdAt || '').localeCompare(b.issueDate || b.createdAt || ''));

    candidateInvoices.forEach(inv => {
      if (remainingToAllocate <= 0.005) return;
      const isRet = Boolean(inv.isReturn || inv.grandTotal < 0);
      if (isReturnRefund !== isRet) return;
      const totalAbs = Math.abs(Number(inv.grandTotal) || 0);
      const alreadyPaidAbs = Math.abs(Number(inv.amountPaid) || 0);
      const openAbs = Math.max(0, r2(totalAbs - alreadyPaidAbs));
      if (openAbs <= 0.005) return;
      const alloc = Math.min(openAbs, remainingToAllocate);
      allocations.push({ docId: inv.id, amount: r2(alloc) });
      allocMap.set(inv.id, r2(alloc));
      remainingToAllocate = r2(remainingToAllocate - alloc);
    });

    if (allocMap.size > 0) {
      let updatedEditingInv: Invoice | null = null;
      setAllInvoices(prev =>
        prev.map(inv => {
          const alloc = allocMap.get(inv.id);
          if (!alloc) return inv;
          const isRet = Boolean(inv.isReturn || inv.grandTotal < 0);
          const totalAbs = Math.abs(Number(inv.grandTotal) || 0);
          const newPaidAbs = Math.min(totalAbs, r2(Math.abs(Number(inv.amountPaid) || 0) + alloc));
          const isFull = totalAbs > 0 && newPaidAbs >= totalAbs - 0.01;
          const signedPaid = isRet ? -newPaidAbs : newPaidAbs;
          const nextInv: Invoice = {
            ...inv,
            amountPaid: signedPaid,
            status: resolveEffectiveInvoiceStatus({
              ...inv,
              amountPaid: signedPaid,
              status: isFull ? 'paid' : 'partial'
            })
          };
          if (editingInvoice?.id === inv.id) updatedEditingInv = nextInv;
          return nextInv;
        })
      );
      if (updatedEditingInv) setEditingInvoice(updatedEditingInv);
    }

    if (targetClient) {
      const signedPaidDelta = pay.type === 'receive' ? absAmt : -absAmt;
      setAllClients(prev =>
        prev.map(c => {
          if (c.id !== targetClient.id) return c;
          const nextPaid = r2((Number(c.totalPaid) || 0) + signedPaidDelta);
          return {
            ...c,
            totalPaid: nextPaid,
            balanceDue: Math.max(0, r2((Number(c.totalBilled) || 0) - nextPaid))
          };
        })
      );
    }

    return { ...pay, partyId: clientId, allocations, partyBalanceApplied: true };
  };

  const reverseConfirmedPaymentFinancialImpact = (pay: PaymentEntry): PaymentEntry => {
    const r2 = (n: number) => Math.round(n * 100) / 100;
    const absAmt = r2(Math.abs(Number(pay.amount) || 0));
    if (pay.type === 'transfer' || absAmt <= 0 || (pay.partyType !== 'supplier' && pay.partyType !== 'client')) {
      return { ...pay, allocations: undefined, partyBalanceApplied: false };
    }

    const compId = pay.companyId || activeCompany.id;
    const normParty = (s?: string) => (s || '').trim().toLowerCase();

    if (pay.partyBalanceApplied) {
      const allocMap = new Map<string, number>();
      (pay.allocations || []).forEach(a => {
        if (a.amount > 0) allocMap.set(a.docId, r2((allocMap.get(a.docId) || 0) + a.amount));
      });

      if (pay.partyType === 'supplier') {
        if (allocMap.size > 0) {
          setAllPurchaseInvoices(prev =>
            prev.map(b => {
              const rev = allocMap.get(b.id);
              if (!rev) return b;
              const isRet = Boolean(b.isReturn || b.grandTotal < 0);
              const nextPaidAbs = Math.max(0, r2(Math.abs(Number(b.amountPaid) || 0) - rev));
              const totalAbs = Math.abs(Number(b.grandTotal) || 0);
              const isFull = totalAbs > 0 && nextPaidAbs >= totalAbs - 0.01;
              return {
                ...b,
                amountPaid: isRet ? -nextPaidAbs : nextPaidAbs,
                status: b.status === 'cancelled' || b.status === 'draft' ? b.status : isFull ? 'paid' : nextPaidAbs > 0.01 ? 'partial' : 'submitted'
              };
            })
          );
        }
        const targetSup =
          allSuppliers.find(s => (s.companyId || 'comp-1') === compId && s.id === pay.partyId) ||
          allSuppliers.find(
            s => (s.companyId || 'comp-1') === compId && normParty(s.name) === normParty(pay.partyName)
          );
        if (targetSup) {
          const signedPaidDelta = pay.type === 'pay' ? absAmt : -absAmt;
          setAllSuppliers(prev =>
            prev.map(s => {
              if (s.id !== targetSup.id) return s;
              const nextPaid = r2((Number(s.totalPaid) || 0) - signedPaidDelta);
              return {
                ...s,
                totalPaid: nextPaid,
                balanceDue: Math.max(0, r2((Number(s.totalPurchased) || 0) - nextPaid))
              };
            })
          );
        }
      } else {
        if (allocMap.size > 0) {
          let updatedEditingInv: Invoice | null = null;
          setAllInvoices(prev =>
            prev.map(inv => {
              const rev = allocMap.get(inv.id);
              if (!rev) return inv;
              const isRet = Boolean(inv.isReturn || inv.grandTotal < 0);
              const nextPaidAbs = Math.max(0, r2(Math.abs(Number(inv.amountPaid) || 0) - rev));
              const totalAbs = Math.abs(Number(inv.grandTotal) || 0);
              const isFull = totalAbs > 0 && nextPaidAbs >= totalAbs - 0.01;
              const signedPaid = isRet ? -nextPaidAbs : nextPaidAbs;
              const nextInv: Invoice = {
                ...inv,
                amountPaid: signedPaid,
                status:
                  inv.status === 'cancelled' || inv.status === 'draft'
                    ? inv.status
                    : resolveEffectiveInvoiceStatus({
                        ...inv,
                        amountPaid: signedPaid,
                        status: isFull ? 'paid' : nextPaidAbs > 0.01 ? 'partial' : 'sent'
                      })
              };
              if (editingInvoice?.id === inv.id) updatedEditingInv = nextInv;
              return nextInv;
            })
          );
          if (updatedEditingInv) setEditingInvoice(updatedEditingInv);
        }
        const targetClient =
          allClients.find(c => (c.companyId || 'comp-1') === compId && c.id === pay.partyId) ||
          allClients.find(
            c => (c.companyId || 'comp-1') === compId && normParty(c.name) === normParty(pay.partyName)
          );
        if (targetClient) {
          const signedPaidDelta = pay.type === 'receive' ? absAmt : -absAmt;
          setAllClients(prev =>
            prev.map(c => {
              if (c.id !== targetClient.id) return c;
              const nextPaid = r2((Number(c.totalPaid) || 0) - signedPaidDelta);
              return {
                ...c,
                totalPaid: nextPaid,
                balanceDue: Math.max(0, r2((Number(c.totalBilled) || 0) - nextPaid))
              };
            })
          );
        }
      }
      return { ...pay, allocations: undefined, partyBalanceApplied: false };
    }

    // Fallback for legacy/sample pre-populated linked payment vouchers without partyBalanceApplied flag
    if (pay.partyType === 'client') {
      const matched = allInvoices.filter(
        inv => inv.type === 'invoice' && inv.status !== 'cancelled' && doesPaymentMatchSalesInvoice(pay, inv)
      );
      if (matched.length > 0) {
        const nextInvoices = allInvoices.map(inv => {
          if (!doesPaymentMatchSalesInvoice(pay, inv)) return inv;
          const isRet = Boolean(inv.isReturn || inv.grandTotal < 0);
          const nextPaidAbs = Math.max(0, r2(Math.abs(inv.amountPaid || 0) - absAmt));
          const totalAbs = Math.abs(inv.grandTotal);
          const isFull = totalAbs > 0 && nextPaidAbs >= totalAbs - 0.01;
          return {
            ...inv,
            amountPaid: isRet ? -nextPaidAbs : nextPaidAbs,
            status: resolveEffectiveInvoiceStatus({
              ...inv,
              amountPaid: isRet ? -nextPaidAbs : nextPaidAbs,
              status: isFull ? 'paid' : nextPaidAbs > 0.01 ? 'partial' : 'sent'
            })
          };
        });
        setAllInvoices(nextInvoices);
        setAllClients(prev => refreshClientBalances(nextInvoices, prev, allInvoices));
      }
    } else if (pay.partyType === 'supplier') {
      const matched = allPurchaseInvoices.filter(
        b =>
          (b.docType || 'purchase_invoice') === 'purchase_invoice' &&
          b.status !== 'cancelled' &&
          doesPaymentMatchPurchaseBill(pay, b)
      );
      if (matched.length > 0) {
        const nextBills: PurchaseInvoice[] = allPurchaseInvoices.map((b): PurchaseInvoice => {
          if (!doesPaymentMatchPurchaseBill(pay, b)) return b;
          const isRet = Boolean(b.isReturn || b.grandTotal < 0);
          const nextPaidAbs = Math.max(0, r2(Math.abs(b.amountPaid || 0) - absAmt));
          const totalAbs = Math.abs(b.grandTotal);
          const isFull = totalAbs > 0 && nextPaidAbs >= totalAbs - 0.01;
          const nextStatus: PurchaseInvoice['status'] =
            b.status === 'draft' ? 'draft' : isFull ? 'paid' : nextPaidAbs > 0.01 ? 'partial' : 'submitted';
          return {
            ...b,
            amountPaid: isRet ? -nextPaidAbs : nextPaidAbs,
            status: nextStatus
          };
        });
        setAllPurchaseInvoices(nextBills);
        setAllSuppliers(prev => refreshSupplierBalances(nextBills, prev, allPurchaseInvoices));
      }
    }

    return { ...pay, allocations: undefined, partyBalanceApplied: false };
  };

  const addPaymentEntry = (
    data: Omit<PaymentEntry, 'id' | 'createdAt'>,
    options?: { skipPartySync?: boolean }
  ): PaymentEntry => {
    let newEntry: PaymentEntry = {
      ...data,
      companyId: data.companyId || activeCompany.id,
      status: data.status || 'confirmed',
      id: createUniqueId('pay'),
      createdAt: new Date().toISOString()
    };
    if (newEntry.status === 'draft') {
      newEntry = { ...newEntry, allocations: undefined, partyBalanceApplied: false };
    } else if (newEntry.status === 'confirmed' && !options?.skipPartySync) {
      newEntry = applyConfirmedPaymentFinancialImpact(newEntry);
    }

    setAllPaymentEntries(prev => [newEntry, ...prev]);
    addLog(
      newEntry.type === 'receive'
        ? 'إضافة سند قبض'
        : newEntry.type === 'transfer'
        ? 'تسجيل نقل داخلي بين الحسابات'
        : 'إضافة سند صرف',
      newEntry.paymentNumber,
      'payment',
      newEntry.companyId
    );
    triggerWaPilotRulesRef.current?.('payment_entry', 'After Insert', newEntry as unknown as Record<string, unknown>);
    if (newEntry.status === 'confirmed') {
      triggerWaPilotRulesRef.current?.('payment_entry', 'On Submit', newEntry as unknown as Record<string, unknown>);
    }
    return newEntry;
  };

  const updatePaymentEntry = (id: string, updated: Partial<PaymentEntry>) => {
    const existing = allPaymentEntries.find(p => p.id === id);
    if (!existing) return;

    const existingEffectiveStatus = existing.status || 'confirmed';
    if (existingEffectiveStatus !== 'draft') {
      const isCancelling = updated.status === 'cancelled' && existingEffectiveStatus !== 'cancelled';
      const hasAttachments = updated.attachments !== undefined;
      if (isCancelling || hasAttachments) {
        let finalEntry: PaymentEntry = {
          ...existing,
          ...(isCancelling ? { status: 'cancelled' as const } : {}),
          ...(hasAttachments ? { attachments: updated.attachments } : {})
        };
        if (isCancelling) {
          finalEntry = reverseConfirmedPaymentFinancialImpact(finalEntry);
          addLog('إلغاء سند قبض / صرف', existing.paymentNumber, 'payment', existing.companyId);
        }
        setAllPaymentEntries(prev => prev.map(p => (p.id === id ? finalEntry : p)));
      }
      return;
    }

    // Draft entry being edited and/or confirmed atomically
    let merged: PaymentEntry = {
      ...existing,
      ...updated,
      paymentNumber: existing.paymentNumber
    };
    const isConfirming = updated.status === 'confirmed';
    if (isConfirming) {
      merged = applyConfirmedPaymentFinancialImpact({ ...merged, status: 'confirmed' });
    }
    setAllPaymentEntries(prev => prev.map(p => (p.id === id ? merged : p)));

    if (isConfirming) {
      addLog(
        merged.type === 'receive' ? 'تأكيد سند قبض' : merged.type === 'transfer' ? 'تأكيد نقل داخلي' : 'تأكيد سند صرف',
        `${merged.paymentNumber} - ${formatCurrency(merged.amount)}`,
        'payment',
        merged.companyId
      );
      triggerWaPilotRulesRef.current?.('payment_entry', 'On Submit', merged as unknown as Record<string, unknown>);
    } else {
      addLog('تعديل سند قبض / صرف', existing.paymentNumber || `سند #${id}`, 'payment', existing.companyId);
    }
  };

  const confirmPaymentEntry = (id: string) => {
    if (!hasPermission('accounting', 'post')) return;
    const pay = allPaymentEntries.find(p => p.id === id);
    if (!pay || pay.status !== 'draft') return;
    const confirmedPay = applyConfirmedPaymentFinancialImpact({ ...pay, status: 'confirmed' });
    setAllPaymentEntries(prev => prev.map(p => (p.id === id ? confirmedPay : p)));
    addLog(
      confirmedPay.type === 'receive'
        ? 'تأكيد سند قبض'
        : confirmedPay.type === 'transfer'
        ? 'تأكيد نقل داخلي'
        : 'تأكيد سند صرف',
      `${confirmedPay.paymentNumber} - ${formatCurrency(confirmedPay.amount)}`,
      'payment',
      confirmedPay.companyId
    );
    triggerWaPilotRulesRef.current?.('payment_entry', 'On Submit', confirmedPay as unknown as Record<string, unknown>);
  };

  const deletePaymentEntry = (
    id: string
  ): { ok: boolean; reason?: 'must_cancel_first' | 'no_permission' } => {
    if (!hasPermission('accounting', 'delete')) {
      return { ok: false, reason: 'no_permission' };
    }
    const pay = allPaymentEntries.find(p => p.id === id);
    if (!pay) return { ok: true };
    const effectiveStatus = pay.status || 'confirmed';
    if (effectiveStatus !== 'draft' && effectiveStatus !== 'cancelled') {
      return { ok: false, reason: 'must_cancel_first' };
    }
    if (pay.partyBalanceApplied) {
      reverseConfirmedPaymentFinancialImpact(pay);
    }
    setAllPaymentEntries(prev => prev.filter(p => p.id !== id));
    addLog('حذف سند قبض / صرف', pay.paymentNumber || `سند #${id}`, 'payment');
    return { ok: true };
  };

  // ----------------------------------------------------
  // PAYMENT METHODS ACTIONS (طرق السداد)
  // ----------------------------------------------------
  const addPaymentMethod = (
    data: Omit<PaymentMethod, 'id' | 'createdAt' | 'companyId'>
  ): PaymentMethod => {
    const newMethod: PaymentMethod = {
      ...data,
      companyId: activeCompany.id,
      id: createUniqueId('pm'),
      createdAt: new Date().toISOString()
    };
    setAllPaymentMethods(prev => [...prev, newMethod]);
    addLog('إضافة طريقة سداد جديدة', `${newMethod.nameAr} (${newMethod.code})`, 'payment');
    return newMethod;
  };

  const updatePaymentMethod = (id: string, updated: Partial<PaymentMethod>) => {
    setAllPaymentMethods(prev => prev.map(pm => (pm.id === id ? { ...pm, ...updated, code: pm.code } : pm)));
    addLog('تحديث طريقة سداد', updated.nameAr || id, 'payment');
  };

  const deletePaymentMethod = (id: string): boolean => {
    const target = allPaymentMethods.find(pm => pm.id === id);
    setAllPaymentMethods(prev => prev.filter(pm => pm.id !== id));
    if (target) {
      addLog('حذف طريقة سداد', target.nameAr, 'payment');
    }
    return true;
  };

  const getPaymentMethodLabel = (value: string): string => {
    if (!value) return '';
    const matched =
      paymentMethods.find(pm => pm.id === value || pm.code === value) ||
      allPaymentMethods.find(pm => pm.id === value || pm.code === value);
    if (matched) {
      return language === 'ar' ? matched.nameAr : matched.nameEn || matched.nameAr;
    }
    switch (value) {
      case 'cash':
        return language === 'ar' ? 'نقداً (خزينة الكاش)' : 'Cash';
      case 'bank_transfer':
        return language === 'ar' ? 'تحويل بنكي' : 'Bank Transfer';
      case 'credit_card':
        return language === 'ar' ? 'بطاقة بنكية' : 'Credit Card';
      case 'check':
        return language === 'ar' ? 'شيك مصرفي' : 'Bank Check';
      default:
        return value;
    }
  };

  const getExpenseCategoryLabel = (value: string): string => {
    if (!value) return '';
    const matched =
      chartOfAccounts.find(a => a.id === value || a.code === value) ||
      allChartOfAccounts.find(a => a.id === value || a.code === value);
    if (matched) {
      return language === 'ar' ? matched.nameAr : matched.nameEn || matched.nameAr;
    }
    const legacyMap: Record<string, { ar: string; en: string }> = {
      salaries: { ar: 'رواتب وأجور', en: 'Salaries & Wages' },
      rent: { ar: 'إيجار مقرات', en: 'Rent' },
      utilities: { ar: 'فواتير ومرافق', en: 'Utilities' },
      marketing: { ar: 'تسويق وإعلانات', en: 'Marketing' },
      software: { ar: 'برمجيات وسيرفرات', en: 'Software & Cloud' },
      supplies: { ar: 'مستلزمات مكتبية وضيافة', en: 'Office Supplies' },
      maintenance: { ar: 'صيانة وتشغيل', en: 'Maintenance' },
      taxes: { ar: 'رسوم حكومية وضرائب', en: 'Government & Taxes' },
      logistics: { ar: 'نقل وشحن ولوجستيات', en: 'Logistics' },
      other: { ar: 'مصروفات أخرى', en: 'Other' }
    };
    if (legacyMap[value]) {
      return language === 'ar' ? legacyMap[value].ar : legacyMap[value].en;
    }
    return value;
  };

  const addAccountNode = (data: Omit<AccountNode, 'id' | 'balance'>): AccountNode => {
    const newNode: AccountNode = {
      ...data,
      companyId: activeCompany.id,
      id: createUniqueId('acc'),
      balance: 0
    };
    setAllChartOfAccounts(prev => [...prev, newNode]);
    addLog('إضافة حساب في الدليل المحاسبي', `${newNode.code} - ${newNode.nameAr}`, 'journal');
    return newNode;
  };

  const updateAccountNode = (id: string, updated: Partial<AccountNode>) => {
    setAllChartOfAccounts(prev => prev.map(acc => (acc.id === id ? { ...acc, ...updated, code: acc.code } : acc)));
    addLog('تعديل بيانات حساب محاسبي', `معرف الحساب: ${id}`, 'journal');
  };

  const deleteAccountNode = (id: string): boolean => {
    const hasChildren = allChartOfAccounts.some(acc => inActiveCompany(acc) && acc.parentId === id);
    if (hasChildren) {
      return false;
    }
    setAllChartOfAccounts(prev => prev.filter(acc => acc.id !== id));
    addLog('حذف حساب من الدليل المحاسبي', `معرف الحساب: ${id}`, 'journal');
    return true;
  };

  const addExpense = (data: Omit<Expense, 'id' | 'createdAt'>): Expense => {
    const targetCompanyId = data.companyId || activeCompany.id;
    const newExpense: Expense = {
      ...data,
      companyId: targetCompanyId,
      id: createUniqueId('exp'),
      createdAt: new Date().toISOString()
    };
    setAllExpenses(prev => [newExpense, ...prev]);
    addLog('تسجيل مصروف تشغيلي', `${newExpense.title} - ${formatCurrency(newExpense.amount)}`, 'journal', targetCompanyId);
    return newExpense;
  };

  const updateExpense = (id: string, updated: Partial<Expense>) => {
    setAllExpenses(prev => prev.map(e => (e.id === id ? { ...e, ...updated } : e)));
  };

  const deleteExpense = (id: string) => {
    setAllExpenses(prev => prev.filter(e => e.id !== id));
  };

  // ----------------------------------------------------
  // CUSTODY / PETTY CASH ACTIONS (العهدة)
  // ----------------------------------------------------
  const computeCustodyStatus = (transactions: CustodyTransaction[]): CustodyStatus => {
    const confirmed = transactions.filter(t => t.status === 'confirmed');
    const totalIn = confirmed
      .filter(t => t.type === 'issue' || t.type === 'topup')
      .reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const totalOut = confirmed
      .filter(t => t.type === 'settlement' || t.type === 'return')
      .reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const remaining = Math.round((totalIn - totalOut) * 100) / 100;
    if (totalIn > 0 && remaining <= 0.01) return 'closed';
    if (totalOut > 0.01) return 'partially_settled';
    return 'open';
  };

  const ensureCustodyAccount = (): AccountNode => {
    const existing =
      chartOfAccounts.find(a => !a.isGroup && a.code === '1160') ||
      chartOfAccounts.find(
        a =>
          !a.isGroup &&
          a.rootType === 'Asset' &&
          (a.nameAr.includes('العهد') || a.nameEn.toLowerCase().includes('custod') || a.nameEn.toLowerCase().includes('petty'))
      );
    if (existing) return existing;
    const parentCurrent =
      rawChartOfAccounts.find(a => a.code === '1100' && a.isGroup) ||
      rawChartOfAccounts.find(a => a.code === '1000' && a.isGroup) ||
      rawChartOfAccounts.find(a => a.rootType === 'Asset' && a.isGroup);
    return addAccountNode({
      companyId: activeCompany.id,
      code: '1160',
      nameAr: 'العهد النقدية وسلف الموظفين',
      nameEn: 'Petty Cash & Custodies',
      rootType: 'Asset',
      parentId: parentCurrent?.id,
      isGroup: false
    });
  };

  const addCustody = (
    data: Omit<CustodyRecord, 'id' | 'createdAt' | 'companyId' | 'transactions' | 'status'> & {
      initialAmount?: number;
      initialDescription?: string;
      initialRef?: string;
      autoConfirm?: boolean;
    }
  ): CustodyRecord => {
    const custodyId = createUniqueId('cust');
    const nowIso = new Date().toISOString();
    const targetCompanyId = activeCompany.id;
    const kind: 'cash' | 'asset' = data.custodyKind === 'asset' ? 'asset' : 'cash';
    const initAmt = kind === 'asset' ? 0 : Math.round((Number(data.initialAmount) || 0) * 100) / 100;
    const statusMode: 'draft' | 'confirmed' = data.autoConfirm !== false ? 'confirmed' : 'draft';
    const initialTransactions: CustodyTransaction[] =
      kind === 'cash' && initAmt > 0
        ? [
            {
              id: createUniqueId('ctx'),
              companyId: targetCompanyId,
              custodyId,
              date: data.openedDate || nowIso.split('T')[0],
              type: 'issue',
              amount: initAmt,
              status: statusMode,
              bankOrCashAccountId: data.sourceCashAccountId,
              costCenterId: data.costCenterId,
              costCenterName: data.costCenterName,
              branchId: data.branchId,
              branchName: data.branchName,
              referenceNumber: data.initialRef,
              description:
                data.initialDescription ||
                `صرف عهدة نقدية: ${data.title} (${data.custodianName})`,
              createdAt: nowIso
            }
          ]
        : [];

    const { initialAmount: _ia, initialDescription: _id, initialRef: _ir, autoConfirm: _ac, ...rest } = data;
    const newCustody: CustodyRecord = {
      ...rest,
      custodyKind: kind,
      id: custodyId,
      companyId: targetCompanyId,
      transactions: initialTransactions,
      status: kind === 'asset' ? 'open' : computeCustodyStatus(initialTransactions),
      createdAt: nowIso
    };
    setAllCustodies(prev => [newCustody, ...prev]);

    if (kind === 'asset' && data.assetId) {
      setAllFixedAssets(prev =>
        prev.map(a =>
          a.id === data.assetId
            ? { ...a, custodianName: data.custodianName }
            : a
        )
      );
    }

    addLog(
      kind === 'asset' ? 'تسليم عهدة أصل ثابت' : 'فتح وصرف عهدة جديدة',
      kind === 'asset'
        ? `${newCustody.custodyNumber} - ${data.assetName || data.title} (${newCustody.custodianName})`
        : `${newCustody.custodyNumber} - ${newCustody.custodianName} (${formatCurrency(initAmt)})`,
      kind === 'asset' ? 'asset' : 'payment',
      targetCompanyId
    );
    return newCustody;
  };

  const updateCustody = (id: string, updated: Partial<CustodyRecord>) => {
    const prevRecord = allCustodies.find(c => c.id === id);
    setAllCustodies(prev =>
      prev.map(c => {
        if (c.id !== id) return c;
        const nextTx = updated.transactions ?? c.transactions;
        const nextStatus =
          updated.status || ((c.custodyKind || 'cash') === 'asset' ? c.status : computeCustodyStatus(nextTx));
        return {
          ...c,
          ...updated,
          custodyNumber: c.custodyNumber,
          status: nextStatus
        };
      })
    );
    if (prevRecord && (prevRecord.custodyKind || 'cash') === 'asset' && prevRecord.status !== 'closed') {
      const nextAssetId = updated.assetId !== undefined ? updated.assetId : prevRecord.assetId;
      const nextCustodianName =
        updated.custodianName !== undefined ? updated.custodianName : prevRecord.custodianName;
      if (prevRecord.assetId && nextAssetId !== prevRecord.assetId) {
        setAllFixedAssets(prev =>
          prev.map(a =>
            a.id === prevRecord.assetId && a.custodianName === prevRecord.custodianName
              ? { ...a, custodianName: '' }
              : a
          )
        );
      }
      if (nextAssetId && (updated.custodianName !== undefined || updated.assetId !== undefined)) {
        setAllFixedAssets(prev =>
          prev.map(a => (a.id === nextAssetId ? { ...a, custodianName: nextCustodianName } : a))
        );
      }
    }
  };

  const returnAssetCustody = (custodyId: string, returnedDate?: string, returnedNotes?: string) => {
    const target = allCustodies.find(c => c.id === custodyId);
    if (!target || (target.custodyKind || 'cash') !== 'asset') return;
    const retDate = returnedDate || new Date().toISOString().split('T')[0];
    setAllCustodies(prev =>
      prev.map(c =>
        c.id === custodyId
          ? {
              ...c,
              status: 'closed' as const,
              returnedDate: retDate,
              closedDate: retDate,
              returnedNotes: returnedNotes?.trim() || c.returnedNotes
            }
          : c
      )
    );
    if (target.assetId) {
      setAllFixedAssets(prev =>
        prev.map(a =>
          a.id === target.assetId && a.custodianName === target.custodianName
            ? { ...a, custodianName: '' }
            : a
        )
      );
    }
    addLog(
      'استرداد عهدة أصل ثابت وإغلاقها',
      `${target.custodyNumber} - ${target.assetName || target.title} (${target.custodianName})`,
      'asset',
      target.companyId
    );
  };

  const deleteCustody = (id: string): { ok: boolean; reason?: 'has_confirmed_tx' | 'no_permission' } => {
    if (!hasPermission('accounting', 'delete')) {
      return { ok: false, reason: 'no_permission' };
    }
    const target = allCustodies.find(c => c.id === id);
    if (!target) return { ok: true };
    if (target.transactions.some(tx => tx.status === 'confirmed')) {
      return { ok: false, reason: 'has_confirmed_tx' };
    }
    if ((target.custodyKind || 'cash') === 'asset' && target.assetId && target.status !== 'closed') {
      setAllFixedAssets(prev =>
        prev.map(a =>
          a.id === target.assetId && a.custodianName === target.custodianName
            ? { ...a, custodianName: '' }
            : a
        )
      );
    }
    setAllCustodies(prev => prev.filter(c => c.id !== id));
    addLog('حذف سجل عهدة', target.custodyNumber, 'payment', target.companyId);
    return { ok: true };
  };

  const addCustodyTransaction = (
    custodyId: string,
    txData: Omit<CustodyTransaction, 'id' | 'custodyId' | 'createdAt' | 'companyId'>
  ): CustodyTransaction | null => {
    const target = allCustodies.find(c => c.id === custodyId);
    if (!target) return null;
    const newTx: CustodyTransaction = {
      ...txData,
      id: createUniqueId('ctx'),
      custodyId,
      companyId: target.companyId || activeCompany.id,
      createdAt: new Date().toISOString()
    };
    setAllCustodies(prev =>
      prev.map(c => {
        if (c.id !== custodyId) return c;
        const nextTransactions = [newTx, ...c.transactions];
        const nextStatus = computeCustodyStatus(nextTransactions);
        return {
          ...c,
          transactions: nextTransactions,
          status: nextStatus,
          closedDate: nextStatus === 'closed' ? txData.date : undefined
        };
      })
    );
    const typeLabel =
      newTx.type === 'issue'
        ? 'صرف عهدة'
        : newTx.type === 'topup'
        ? 'تعزيز عهدة'
        : newTx.type === 'settlement'
        ? 'تسوية مصروف من العهدة'
        : 'رد باقي العهدة للخزنة';
    addLog(typeLabel, `${target.custodyNumber} - ${formatCurrency(newTx.amount)}`, 'payment', target.companyId);
    return newTx;
  };

  const updateCustodyTransaction = (
    custodyId: string,
    txId: string,
    updated: Partial<CustodyTransaction>
  ) => {
    const target = allCustodies.find(c => c.id === custodyId);
    if (!target) return;
    setAllCustodies(prev =>
      prev.map(c => {
        if (c.id !== custodyId) return c;
        const nextTransactions = c.transactions.map(t =>
          t.id === txId
            ? {
                ...t,
                ...updated,
                id: t.id,
                custodyId: t.custodyId
              }
            : t
        );
        const nextStatus = computeCustodyStatus(nextTransactions);
        return {
          ...c,
          transactions: nextTransactions,
          status: nextStatus,
          closedDate: nextStatus === 'closed' ? updated.date || c.closedDate || new Date().toISOString().split('T')[0] : undefined
        };
      })
    );
    addLog('تعديل حركة عهدة', `${target.custodyNumber}`, 'payment', target.companyId);
  };

  const confirmCustodyTransaction = (custodyId: string, txId: string) => {
    if (!hasPermission('accounting', 'post')) return;
    setAllCustodies(prev =>
      prev.map(c => {
        if (c.id !== custodyId) return c;
        const nextTransactions = c.transactions.map(t =>
          t.id === txId && t.status === 'draft' ? { ...t, status: 'confirmed' as const } : t
        );
        const nextStatus = computeCustodyStatus(nextTransactions);
        return { ...c, transactions: nextTransactions, status: nextStatus };
      })
    );
  };

  const cancelCustodyTransaction = (custodyId: string, txId: string) => {
    if (!hasPermission('accounting', 'post')) return;
    setAllCustodies(prev =>
      prev.map(c => {
        if (c.id !== custodyId) return c;
        const nextTransactions = c.transactions.map(t =>
          t.id === txId ? { ...t, status: 'cancelled' as const } : t
        );
        const nextStatus = computeCustodyStatus(nextTransactions);
        return { ...c, transactions: nextTransactions, status: nextStatus, closedDate: nextStatus === 'closed' ? c.closedDate : undefined };
      })
    );
  };

  const deleteCustodyTransaction = (custodyId: string, txId: string) => {
    if (!hasPermission('accounting', 'delete')) return;
    setAllCustodies(prev =>
      prev.map(c => {
        if (c.id !== custodyId) return c;
        const nextTransactions = c.transactions.filter(t => t.id !== txId || t.status === 'confirmed');
        const nextStatus = computeCustodyStatus(nextTransactions);
        return { ...c, transactions: nextTransactions, status: nextStatus };
      })
    );
  };

  // ----------------------------------------------------
  // FIXED ASSETS ACTIONS (الأصول الثابتة)
  // ----------------------------------------------------
  const addFixedAsset = (
    data: Omit<FixedAsset, 'id' | 'createdAt' | 'companyId'>,
    options?: { syncAccountBalance?: boolean }
  ): FixedAsset => {
    const newAsset: FixedAsset = {
      ...data,
      companyId: activeCompany.id,
      id: 'ast-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString()
    };
    setAllFixedAssets(prev => [newAsset, ...prev]);

    if (options?.syncAccountBalance && newAsset.accountId && newAsset.purchaseCost > 0) {
      const assetAcc = rawChartOfAccounts.find(a => a.id === newAsset.accountId);
      const creditAcc =
        rawChartOfAccounts.find(a => !a.isGroup && a.code === '3100') ||
        rawChartOfAccounts.find(a => !a.isGroup && a.code === '1120') ||
        rawChartOfAccounts.find(a => !a.isGroup && a.rootType === 'Equity') ||
        rawChartOfAccounts.find(a => !a.isGroup && a.rootType === 'Asset' && a.id !== newAsset.accountId);
      if (assetAcc && creditAcc) {
        const assetJv: JournalEntry = {
          id: 'jv-ast-' + Date.now().toString().slice(-6),
          companyId: activeCompany.id,
          entryNumber: `JV-AST-${Date.now().toString().slice(-4)}`,
          date: newAsset.purchaseDate || new Date().toISOString().split('T')[0],
          postingDate: newAsset.purchaseDate || new Date().toISOString().split('T')[0],
          status: 'submitted',
          remarks: `قيد إثبات أصل ثابت: ${newAsset.assetCode} - ${newAsset.name}`,
          reference: newAsset.assetCode,
          totalDebit: newAsset.purchaseCost,
          totalCredit: newAsset.purchaseCost,
          lines: [
            {
              id: `jl-ast-1-${Date.now()}`,
              accountId: assetAcc.id,
              accountCode: assetAcc.code,
              accountName: assetAcc.nameAr,
              debit: newAsset.purchaseCost,
              credit: 0,
              costCenterId: newAsset.costCenterId,
              notes: `إثبات تكلفة الأصل (${newAsset.name})`
            },
            {
              id: `jl-ast-2-${Date.now()}`,
              accountId: creditAcc.id,
              accountCode: creditAcc.code,
              accountName: creditAcc.nameAr,
              debit: 0,
              credit: newAsset.purchaseCost,
              costCenterId: newAsset.costCenterId,
              notes: `مقابل إثبات الأصل (${newAsset.assetCode})`
            }
          ],
          createdAt: new Date().toISOString()
        };
        setAllJournalEntries(prev => [assetJv, ...prev]);
      }
    }

    addLog('تسجيل أصل ثابت جديد', `${newAsset.assetCode} - ${newAsset.name}`, 'asset');
    return newAsset;
  };

  const updateFixedAsset = (id: string, updated: Partial<FixedAsset>) => {
    setAllFixedAssets(prev => prev.map(a => (a.id === id ? { ...a, ...updated, assetCode: a.assetCode } : a)));
    addLog('تحديث بيانات أصل ثابت', updated.name || id, 'asset');
  };

  const deleteFixedAsset = (id: string): EntityDeleteResult => {
    const target = allFixedAssets.find(a => a.id === id);
    if (!target) {
      return { ok: false, reason: 'not_found', messageAr: 'الأصل غير موجود.', messageEn: 'Asset not found.' };
    }
    const custodyLinks = allCustodies.filter(c => c.assetId === id).length;
    const maintLinks =
      allMaintenanceSchedules.filter(s => s.assetId === id).length +
      allMaintenanceVisits.filter(v => v.assetId === id).length +
      allMaintenanceIssues.filter(i => i.assetId === id).length;
    const linkedCount = custodyLinks + maintLinks;
    if (linkedCount > 0) {
      return {
        ok: false,
        reason: 'has_transactions',
        linkedCount,
        messageAr: `لا يمكن حذف الأصل «${target.name}» لوجود ${linkedCount} عهدة أو سجل صيانة مرتبط به على النظام.`,
        messageEn: `Cannot delete fixed asset "${target.name}" with ${linkedCount} linked custody/maintenance record(s).`
      };
    }
    setAllFixedAssets(prev => prev.filter(a => a.id !== id));
    addLog('حذف أصل من السجل', `${target.assetCode} - ${target.name}`, 'asset');
    return { ok: true };
  };

  const addAssetCategory = (
    data: Omit<AssetCategoryMaster, 'id' | 'createdAt' | 'companyId'> & { companyId?: string }
  ): AssetCategoryMaster => {
    const created: AssetCategoryMaster = {
      ...data,
      companyId: data.companyId || activeCompany.id,
      id: createUniqueId('acat'),
      createdAt: new Date().toISOString()
    };
    setAllAssetCategories(prev => [...prev, created]);
    addLog('إضافة تصنيف أصل جديد', `${created.code} — ${created.nameAr}`, 'asset');
    return created;
  };

  const updateAssetCategory = (id: string, updated: Partial<AssetCategoryMaster>) => {
    setAllAssetCategories(prev =>
      prev.map(c => (c.id === id ? { ...c, ...updated, code: c.code } : c))
    );
    addLog('تحديث تصنيف أصل', updated.nameAr || id, 'asset');
  };

  const deleteAssetCategory = (id: string) => {
    const target = allAssetCategories.find(c => c.id === id);
    setAllAssetCategories(prev => prev.filter(c => c.id !== id));
    if (target) {
      addLog('حذف تصنيف أصل', `${target.code} — ${target.nameAr}`, 'asset');
    }
  };

  const getAssetCategoryLabel = (val?: string): string => {
    const fallbackMap: Record<string, { ar: string; en: string }> = {
      buildings: { ar: 'مباني وأراضي وعقارات', en: 'Buildings & Real Estate' },
      vehicles: { ar: 'سيارات ومركبات نقل', en: 'Vehicles & Fleet' },
      equipment: { ar: 'آلات ومعدات تشغيلية', en: 'Machinery & Equipment' },
      computers: { ar: 'أجهزة حاسب وخوادم وشبكات', en: 'Computers, IT & Servers' },
      furniture: { ar: 'أثاث وتجهيزات مكتبية', en: 'Furniture & Fixtures' },
      intangible: { ar: 'أصول غير ملموسة وتراخيص', en: 'Intangible Assets & Licenses' },
      other: { ar: 'أصول أخرى', en: 'Other Assets' }
    };
    if (!val) return language === 'ar' ? 'أصول أخرى' : 'Other Assets';
    const normalized = val.trim().toLowerCase();
    const matched = assetCategories.find(
      c =>
        c.id === val ||
        c.id.toLowerCase().endsWith(`-${normalized}`) ||
        c.code.toLowerCase() === normalized ||
        c.nameAr.toLowerCase() === normalized ||
        c.nameEn.toLowerCase() === normalized
    );
    if (matched) {
      return language === 'ar' ? matched.nameAr : matched.nameEn || matched.nameAr;
    }
    if (fallbackMap[normalized]) {
      return language === 'ar' ? fallbackMap[normalized].ar : fallbackMap[normalized].en;
    }
    return val;
  };

  // ----------------------------------------------------
  // HR & PAYROLL ACTIONS
  // ----------------------------------------------------
  const addEmployee = (data: Omit<Employee, 'id'>): Employee => {
    const resolvedBiometricPin =
      data.biometricUserId && data.biometricUserId.trim()
        ? data.biometricUserId.trim()
        : generateNextBiometricPin(allEmployees);
    const newEmp: Employee = {
      ...data,
      biometricUserId: resolvedBiometricPin,
      companyId: activeCompany.id,
      id: createUniqueId('emp')
    };
    setAllEmployees(prev => [newEmp, ...prev]);
    return newEmp;
  };

  const updateEmployee = (id: string, updated: Partial<Employee>) => {
    setAllEmployees(prev =>
      prev.map(e => (e.id === id ? { ...e, ...updated, employeeCode: e.employeeCode ?? updated.employeeCode } : e))
    );
  };

  const inspectEmployeeLinks = (id: string) => {
    const emp = allEmployees.find(e => e.id === id);
    const slipCount = allSalarySlips.filter(s => s.employeeId === id).length;
    const attCount = allAttendanceRecords.filter(a => a.employeeId === id).length;
    const penCount = allHrPenaltiesRewards.filter(r => r.employeeId === id).length;
    const claimCount = allEmployeeExpenseClaims.filter(c => c.employeeId === id).length;
    const leaveCount = allHrLeaveRequests.filter(l => l.employeeId === id).length;
    const payCount = allPaymentEntries.filter(p => p.partyType === 'employee' && p.partyId === id).length;
    const custodyCount = allCustodies.filter(c => c.custodianType === 'employee' && c.custodianId === id).length;
    const taskCount = allProjectTasks.filter(t => t.employeeId === id).length;
    const jobCardCount = allJobCards.filter(j => j.employeeId === id).length;
    const maintCount =
      allMaintenanceSchedules.filter(s => s.assignedToId === id).length +
      allMaintenanceVisits.filter(v => v.technicianId === id).length +
      allMaintenanceIssues.filter(i => i.assignedToId === id).length;
    const posCount =
      allPosSessions.filter(s => s.cashierId === id).length +
      allPosInvoices.filter(p => p.cashierId === id).length;
    const linkedCount =
      slipCount +
      attCount +
      penCount +
      claimCount +
      leaveCount +
      payCount +
      custodyCount +
      taskCount +
      jobCardCount +
      maintCount +
      posCount;

    const partsAr: string[] = [];
    const partsEn: string[] = [];
    if (slipCount > 0) {
      partsAr.push(`${slipCount} مسير/قسيمة راتب`);
      partsEn.push(`${slipCount} salary slip(s)`);
    }
    if (custodyCount > 0) {
      partsAr.push(`${custodyCount} عهدة`);
      partsEn.push(`${custodyCount} custody record(s)`);
    }
    if (payCount > 0) {
      partsAr.push(`${payCount} سند صرف / قبض`);
      partsEn.push(`${payCount} payment voucher(s)`);
    }
    if (claimCount > 0) {
      partsAr.push(`${claimCount} مطالبة مصروفات`);
      partsEn.push(`${claimCount} expense claim(s)`);
    }
    if (penCount > 0) {
      partsAr.push(`${penCount} جزاء / مكافأة`);
      partsEn.push(`${penCount} penalty/bonus record(s)`);
    }
    if (attCount > 0) {
      partsAr.push(`${attCount} سجل حضور`);
      partsEn.push(`${attCount} attendance record(s)`);
    }
    if (leaveCount > 0) {
      partsAr.push(`${leaveCount} طلب إجازة`);
      partsEn.push(`${leaveCount} leave request(s)`);
    }
    if (taskCount + jobCardCount + maintCount + posCount > 0) {
      const otherCnt = taskCount + jobCardCount + maintCount + posCount;
      partsAr.push(`${otherCnt} مهمة / عملية تشغيلية`);
      partsEn.push(`${otherCnt} operational task(s)`);
    }

    return {
      emp,
      hasLinks: linkedCount > 0,
      linkedCount,
      partsAr,
      partsEn
    };
  };

  const getEmployeeTransactionsCount = (id: string) => inspectEmployeeLinks(id).linkedCount;

  const deleteEmployee = (id: string): EntityDeleteResult => {
    const info = inspectEmployeeLinks(id);
    if (!info.emp) {
      return { ok: false, reason: 'not_found', messageAr: 'الموظف غير موجود.', messageEn: 'Employee not found.' };
    }
    if (info.hasLinks) {
      const label = info.emp.name;
      return {
        ok: false,
        reason: 'has_transactions',
        linkedCount: info.linkedCount,
        messageAr: `لا يمكن حذف الموظف «${label}» لوجود معاملات فعلية مرتبطة به على النظام (${info.partsAr.join('، ')}).`,
        messageEn: `Cannot delete employee "${label}" because they have linked transactions (${info.partsEn.join(', ')}).`
      };
    }
    setAllEmployees(prev => prev.filter(e => e.id !== id));
    addLog('حذف ملف موظف', info.emp.name, 'user');
    return { ok: true };
  };

  const setEmployeeAttendance = (empId: string, status: Employee['todayStatus']) => {
    setAllEmployees(prev => prev.map(e => (e.id === empId ? { ...e, todayStatus: status } : e)));
  };

  const addHrDepartment = (data: Omit<HrDepartment, 'id' | 'createdAt'>): HrDepartment => {
    const newDept: HrDepartment = {
      ...data,
      companyId: data.companyId || activeCompany.id,
      id: createUniqueId('dept'),
      createdAt: new Date().toISOString()
    };
    setAllHrDepartments(prev => [newDept, ...prev]);
    return newDept;
  };

  const updateHrDepartment = (id: string, updated: Partial<HrDepartment>) => {
    setAllHrDepartments(prev => prev.map(d => (d.id === id ? { ...d, ...updated, code: d.code } : d)));
  };

  const deleteHrDepartment = (id: string) => {
    setAllHrDepartments(prev => prev.filter(d => d.id !== id));
  };

  const addHrShift = (data: Omit<WorkShift, 'id' | 'createdAt'>): WorkShift => {
    const companyId = data.companyId || activeCompany.id;
    const newShift: WorkShift = {
      ...data,
      companyId,
      id: createUniqueId('shf'),
      createdAt: new Date().toISOString()
    };
    setAllHrShifts(prev => {
      const cleaned = newShift.isDefault
        ? prev.map(s => ((s.companyId || 'comp-1') === companyId ? { ...s, isDefault: false } : s))
        : prev;
      return [newShift, ...cleaned];
    });
    return newShift;
  };

  const updateHrShift = (id: string, updated: Partial<WorkShift>) => {
    const target = allHrShifts.find(s => s.id === id);
    const companyId = target?.companyId || activeCompany.id;
    setAllHrShifts(prev =>
      prev.map(s => {
        if (s.id === id) return { ...s, ...updated, code: s.code };
        if (updated.isDefault && (s.companyId || 'comp-1') === companyId) {
          return { ...s, isDefault: false };
        }
        return s;
      })
    );
    if (target && (updated.startTime || updated.endTime || updated.nameAr)) {
      const nextStart = updated.startTime || target.startTime;
      const nextEnd = updated.endTime || target.endTime;
      const nextName = updated.nameAr || target.nameAr;
      setAllEmployees(prev =>
        prev.map(emp =>
          emp.shiftId === id && !emp.customShift
            ? { ...emp, shiftStart: nextStart, shiftEnd: nextEnd, shiftName: nextName }
            : emp
        )
      );
    }
  };

  const deleteHrShift = (id: string) => {
    setAllHrShifts(prev => prev.filter(s => s.id !== id));
    setAllEmployees(prev =>
      prev.map(emp => (emp.shiftId === id ? { ...emp, shiftId: undefined, shiftName: undefined } : emp))
    );
  };

  const addHrCategory = (data: Omit<HrCategory, 'id' | 'createdAt'>): HrCategory => {
    const newCat: HrCategory = {
      ...data,
      companyId: data.companyId || activeCompany.id,
      id: 'hrcat-' + Date.now().toString().slice(-6) + '-' + Math.random().toString(36).slice(2, 5),
      createdAt: new Date().toISOString()
    };
    setAllHrCategories(prev => [newCat, ...prev]);
    return newCat;
  };

  const updateHrCategory = (id: string, updated: Partial<HrCategory>) => {
    setAllHrCategories(prev => prev.map(c => (c.id === id ? { ...c, ...updated, code: c.code } : c)));
  };

  const deleteHrCategory = (id: string) => {
    setAllHrCategories(prev => prev.filter(c => c.id !== id));
  };

  const getHrCategoryLabel = (idOrKey: string, isArParam?: boolean): string => {
    const ar = isArParam ?? language === 'ar';
    const found =
      hrCategories.find(c => c.id === idOrKey) ||
      allHrCategories.find(c => c.id === idOrKey) ||
      hrCategories.find(c => c.id.endsWith(`-${idOrKey}`));
    if (found) {
      return ar ? found.nameAr : found.nameEn || found.nameAr;
    }
    const fallbackMap: Record<string, { ar: string; en: string }> = {
      lateness: { ar: 'تأخير / انصراف مبكر', en: 'Lateness / Early Leave' },
      absence: { ar: 'غياب بدون إذن', en: 'Unexcused Absence' },
      misconduct: { ar: 'مخالفة إدارية / لائحة', en: 'Policy Violation' },
      advance: { ar: 'سلفة / خصم مباشر', en: 'Salary Advance / Deduction' },
      performance: { ar: 'مكافأة أداء وإنجاز', en: 'Performance Bonus' },
      overtime: { ar: 'بدل ساعات إضافية', en: 'Overtime Pay' },
      travel: { ar: 'انتقالات ومأموريات', en: 'Travel & Errands' },
      meals: { ar: 'ضيافة ووجبات عمل', en: 'Meals & Hospitality' },
      telecom: { ar: 'اتصالات وإنترنت', en: 'Telecom & Internet' },
      supplies: { ar: 'مشتريات ومستلزمات', en: 'Supplies & Purchases' },
      maintenance: { ar: 'صيانة وتشغيل', en: 'Maintenance' },
      other: { ar: 'أخرى', en: 'Other' }
    };
    if (fallbackMap[idOrKey]) {
      return ar ? fallbackMap[idOrKey].ar : fallbackMap[idOrKey].en;
    }
    return idOrKey || (ar ? 'غير مصنف' : 'Uncategorized');
  };

  const upsertAttendanceRecord = (
    data: Omit<AttendanceRecord, 'id' | 'createdAt'>
  ): AttendanceRecord => {
    const companyId = data.companyId || activeCompany.id;
    let savedRecord: AttendanceRecord | null = null;
    setAllAttendanceRecords(prev => {
      const existingIdx = prev.findIndex(
        r =>
          (r.companyId || 'comp-1') === companyId &&
          r.date === data.date &&
          r.employeeId === data.employeeId
      );
      if (existingIdx >= 0) {
        const updated: AttendanceRecord = {
          ...prev[existingIdx],
          ...data,
          companyId
        };
        savedRecord = updated;
        return prev.map((item, idx) => (idx === existingIdx ? updated : item));
      }
      const created: AttendanceRecord = {
        ...data,
        companyId,
        id: 'att-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        createdAt: new Date().toISOString()
      };
      savedRecord = created;
      return [created, ...prev];
    });
    const todayStr = new Date().toISOString().split('T')[0];
    if (data.date === todayStr) {
      const empStatus: Employee['todayStatus'] =
        data.status === 'half_day' ? 'present' : data.status;
      setEmployeeAttendance(data.employeeId, empStatus);
    }
    return (
      savedRecord || {
        ...data,
        companyId,
        id: 'att-' + Date.now(),
        createdAt: new Date().toISOString()
      }
    );
  };

  const bulkMarkAttendance = (
    date: string,
    records: Array<Omit<AttendanceRecord, 'id' | 'createdAt' | 'date'>>
  ) => {
    const companyId = activeCompany.id;
    setAllAttendanceRecords(prev => {
      const next = [...prev];
      records.forEach((rec, i) => {
        const existingIdx = next.findIndex(
          r =>
            (r.companyId || 'comp-1') === companyId &&
            r.date === date &&
            r.employeeId === rec.employeeId
        );
        if (existingIdx >= 0) {
          next[existingIdx] = { ...next[existingIdx], ...rec, date, companyId };
        } else {
          next.unshift({
            ...rec,
            date,
            companyId,
            id: `att-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
            createdAt: new Date().toISOString()
          });
        }
      });
      return next;
    });
    const todayStr = new Date().toISOString().split('T')[0];
    if (date === todayStr) {
      setAllEmployees(prev =>
        prev.map(emp => {
          const match = records.find(r => r.employeeId === emp.id);
          if (!match) return emp;
          const mapped: Employee['todayStatus'] =
            match.status === 'half_day' ? 'present' : match.status;
          return { ...emp, todayStatus: mapped };
        })
      );
    }
  };

  const deleteAttendanceRecord = (id: string) => {
    setAllAttendanceRecords(prev => prev.filter(r => r.id !== id));
  };

  // ----------------------------------------------------
  // BIOMETRIC ATTENDANCE ACTIONS (البصمة والحضور الآلي)
  // ----------------------------------------------------
  const registerBiometricDevicesOnServer = async (
    devicesPayload: Array<{
      id: string;
      name: string;
      serialNumber?: string;
      branchId?: string;
      authType?: string;
      authHeaderName?: string;
      username?: string;
      credential?: string;
    }>
  ) => {
    if (devicesPayload.length === 0) return;
    try {
      const resp = await fetch('/api/hr/biometric/register-devices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ devices: devicesPayload })
      });
      if (resp.ok) {
        const data = await resp.json();
        const savedSecrets = data?.savedSecrets as
          | Record<string, { hasCredential: boolean; maskedHint: string }>
          | undefined;
        if (savedSecrets) {
          setAllBiometricDevices(prev =>
            prev.map(d => {
              const info = savedSecrets[d.id];
              if (!info) return d;
              return {
                ...d,
                hasCredential: info.hasCredential,
                maskedCredentialHint: info.maskedHint || d.maskedCredentialHint
              };
            })
          );
        }
      }
    } catch {
      // ignore transient network errors when server is restarting
    }
  };

  useEffect(() => {
    if (!isAuthenticated || biometricDevices.length === 0) return;
    void registerBiometricDevicesOnServer(
      biometricDevices.map(d => ({
        id: d.id,
        name: d.name,
        serialNumber: d.serialNumber,
        branchId: d.branchId,
        authType: d.authType,
        authHeaderName: d.authHeaderName,
        username: d.username
      }))
    );
  }, [
    isAuthenticated,
    biometricDevices.map(d => `${d.id}:${d.serialNumber || ''}:${d.branchId || ''}`).join('|')
  ]);

  const addBiometricDevice: ErpContextType['addBiometricDevice'] = input => {
    const { credential, ...rest } = input;
    const cid = rest.companyId || activeCompany.id || 'comp-1';
    const hasCred = Boolean(credential && credential.trim()) || Boolean(rest.hasCredential);
    const id = 'bio-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
    const created: BiometricDeviceConfig = {
      ...rest,
      id,
      companyId: cid,
      hasCredential: hasCred,
      maskedCredentialHint:
        credential && credential.trim() ? maskBiometricHint(credential) : rest.maskedCredentialHint,
      createdAt: new Date().toISOString()
    };

    setAllBiometricDevices(prev => {
      const companyHasPrimary = prev.some(d => (d.companyId || 'comp-1') === cid && d.isPrimary);
      const shouldBePrimary = created.isPrimary || !companyHasPrimary;
      const nextCreated = { ...created, isPrimary: shouldBePrimary };
      const mapped = shouldBePrimary
        ? prev.map(d => ((d.companyId || 'comp-1') === cid ? { ...d, isPrimary: false } : d))
        : prev;
      return [nextCreated, ...mapped];
    });

    if (created.isPrimary) {
      setAllBiometricSettings(prev => ({
        ...prev,
        [cid]: {
          ...createDefaultBiometricSyncSettings(cid),
          ...(prev[cid] || {}),
          primaryDeviceId: id,
          companyId: cid
        }
      }));
    }

    void registerBiometricDevicesOnServer([
      {
        id,
        name: created.name,
        serialNumber: created.serialNumber,
        branchId: created.branchId,
        authType: created.authType,
        authHeaderName: created.authHeaderName,
        username: created.username,
        credential: credential?.trim() || undefined
      }
    ]);

    return created;
  };

  const updateBiometricDevice: ErpContextType['updateBiometricDevice'] = (id, updated) => {
    const { credential, ...rest } = updated;
    const cid = activeCompany.id || 'comp-1';
    let targetSnapshot: BiometricDeviceConfig | null = null;

    setAllBiometricDevices(prev =>
      prev.map(d => {
        if (d.id === id) {
          const next: BiometricDeviceConfig = {
            ...d,
            ...rest,
            hasCredential:
              credential && credential.trim() ? true : rest.hasCredential ?? d.hasCredential,
            maskedCredentialHint:
              credential && credential.trim()
                ? maskBiometricHint(credential)
                : rest.maskedCredentialHint ?? d.maskedCredentialHint
          };
          targetSnapshot = next;
          return next;
        }
        if (rest.isPrimary && (d.companyId || 'comp-1') === cid) {
          return { ...d, isPrimary: false };
        }
        return d;
      })
    );

    if (rest.isPrimary) {
      setAllBiometricSettings(prev => ({
        ...prev,
        [cid]: {
          ...createDefaultBiometricSyncSettings(cid),
          ...(prev[cid] || {}),
          primaryDeviceId: id,
          companyId: cid
        }
      }));
    }

    if (targetSnapshot || credential?.trim()) {
      const snap = targetSnapshot || biometricDevices.find(d => d.id === id);
      if (snap) {
        void registerBiometricDevicesOnServer([
          {
            id: snap.id,
            name: snap.name,
            serialNumber: snap.serialNumber,
            branchId: snap.branchId,
            authType: snap.authType,
            authHeaderName: snap.authHeaderName,
            username: snap.username,
            credential: credential?.trim() || undefined
          }
        ]);
      }
    }
  };

  const deleteBiometricDevice = (id: string) => {
    const cid = activeCompany.id || 'comp-1';
    setAllBiometricDevices(prev => {
      const remaining = prev.filter(d => d.id !== id);
      const compRemaining = remaining.filter(d => (d.companyId || 'comp-1') === cid);
      if (compRemaining.length > 0 && !compRemaining.some(d => d.isPrimary)) {
        const firstId = compRemaining[0].id;
        return remaining.map(d => (d.id === firstId ? { ...d, isPrimary: true } : d));
      }
      return remaining;
    });
    void fetch(`/api/hr/biometric/device-secret/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
  };

  const setPrimaryBiometricDevice = (id: string) => {
    const cid = activeCompany.id || 'comp-1';
    setAllBiometricDevices(prev =>
      prev.map(d =>
        (d.companyId || 'comp-1') === cid ? { ...d, isPrimary: d.id === id } : d
      )
    );
    setAllBiometricSettings(prev => ({
      ...prev,
      [cid]: {
        ...createDefaultBiometricSyncSettings(cid),
        ...(prev[cid] || {}),
        primaryDeviceId: id,
        companyId: cid
      }
    }));
  };

  const updateBiometricSettings = (updated: Partial<BiometricSyncSettings>) => {
    const cid = activeCompany.id || 'comp-1';
    setAllBiometricSettings(prev => ({
      ...prev,
      [cid]: {
        ...createDefaultBiometricSyncSettings(cid),
        ...(prev[cid] || {}),
        ...updated,
        companyId: cid
      }
    }));
  };

  const clearBiometricSyncLogs = () => {
    const cid = activeCompany.id || 'comp-1';
    setAllBiometricSyncLogs(prev => prev.filter(l => (l.companyId || 'comp-1') !== cid));
  };

  const appendBiometricSyncLog = (log: Omit<BiometricSyncLog, 'id' | 'companyId' | 'timestamp'>) => {
    const cid = activeCompany.id || 'comp-1';
    const entry: BiometricSyncLog = {
      ...log,
      id: 'blog-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
      companyId: cid,
      timestamp: new Date().toISOString()
    };
    setAllBiometricSyncLogs(prev => [entry, ...prev].slice(0, 120));
  };

  const applyAggregatedBiometricRecords = (
    records: Array<Omit<AttendanceRecord, 'id' | 'createdAt'>>
  ): number => {
    if (records.length === 0) return 0;
    const cid = activeCompany.id || 'comp-1';
    setAllAttendanceRecords(prev => {
      const next = [...prev];
      records.forEach((rec, i) => {
        const existingIdx = next.findIndex(
          r =>
            (r.companyId || 'comp-1') === cid &&
            r.date === rec.date &&
            r.employeeId === rec.employeeId
        );
        if (existingIdx >= 0) {
          next[existingIdx] = { ...next[existingIdx], ...rec, companyId: cid };
        } else {
          next.unshift({
            ...rec,
            companyId: cid,
            id: `att-bio-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
            createdAt: new Date().toISOString()
          });
        }
      });
      return next;
    });

    const todayStr = new Date().toISOString().split('T')[0];
    const todayRecs = records.filter(r => r.date === todayStr);
    if (todayRecs.length > 0) {
      setAllEmployees(prev =>
        prev.map(emp => {
          const match = todayRecs.find(r => r.employeeId === emp.id);
          if (!match) return emp;
          const mapped: Employee['todayStatus'] =
            match.status === 'half_day' ? 'present' : match.status;
          return { ...emp, todayStatus: mapped };
        })
      );
    }
    return records.length;
  };

  const importBiometricPunches: ErpContextType['importBiometricPunches'] = (punches, meta) => {
    const aggregated = aggregatePunchesToAttendance({
      punches,
      employees,
      hrDepartments,
      hrShifts,
      settings: biometricSettings,
      devices: biometricDevices,
      existingRecords: attendanceRecords
    });
    const updatedCount = applyAggregatedBiometricRecords(aggregated.records);
    const status: BiometricSyncLog['status'] =
      punches.length === 0
        ? 'error'
        : aggregated.unmatchedPins.length > 0 && updatedCount > 0
        ? 'partial'
        : aggregated.unmatchedPins.length > 0 && updatedCount === 0
        ? 'partial'
        : 'success';

    const message =
      language === 'ar'
        ? `تم تحليل ${punches.length} حركة بصمة وتحديث ${updatedCount} سجل حضور${
            aggregated.unmatchedPins.length > 0
              ? ` (${aggregated.unmatchedPins.length} أرقام غير مربوطة بموظف)`
              : ''
          }`
        : `Parsed ${punches.length} punches, updated ${updatedCount} attendance logs${
            aggregated.unmatchedPins.length > 0
              ? ` (${aggregated.unmatchedPins.length} unmapped PINs)`
              : ''
          }`;

    appendBiometricSyncLog({
      deviceName: meta.deviceName,
      branchName: meta.branchName,
      trigger: meta.trigger,
      punchesFetched: punches.length,
      recordsUpdated: updatedCount,
      unmatchedPins: aggregated.unmatchedPins,
      status,
      message
    });

    updateBiometricSettings({
      lastGlobalSyncAt: new Date().toISOString(),
      lastGlobalSyncSummary: message
    });

    return {
      punchesCount: punches.length,
      updatedCount,
      unmatchedPins: aggregated.unmatchedPins,
      message
    };
  };

  const syncBiometricDevicesNow: ErpContextType['syncBiometricDevicesNow'] = async options => {
    const trigger = options?.trigger || 'manual';
    const enabledDevices = biometricDevices.filter(d => d.isEnabled);

    let targetDevices: BiometricDeviceConfig[] = [];
    if (options?.deviceId) {
      const single = biometricDevices.find(d => d.id === options.deviceId);
      if (single) targetDevices = [single];
    } else {
      targetDevices = enabledDevices;
    }

    if (targetDevices.length === 0) {
      const msg =
        language === 'ar'
          ? 'لا توجد أجهزة بصمة مفعلة للسحب. أضف جهازاً أو فعّله أولاً.'
          : 'No enabled biometric devices configured for sync.';
      return { ok: false, punchesCount: 0, updatedCount: 0, unmatchedPins: [], message: msg };
    }

    setIsBiometricSyncing(true);
    try {
      const resp = await fetch('/api/hr/biometric/pull-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromDate: options?.fromDate || '',
          toDate: options?.toDate || '',
          devices: targetDevices.map(d => ({
            id: d.id,
            name: d.name,
            protocol: d.protocol,
            serialNumber: d.serialNumber,
            hostOrUrl: d.hostOrUrl,
            port: d.port || 4370,
            branchId: d.branchId || 'all',
            authType: d.authType,
            authHeaderName: d.authHeaderName,
            username: d.username
          }))
        })
      });

      const data = await resp.json().catch(() => null);
      if (!resp.ok || !data?.ok) {
        const errMsg = data?.error || `HTTP ${resp.status}`;
        appendBiometricSyncLog({
          deviceName: targetDevices.map(d => d.name).join('، '),
          trigger,
          punchesFetched: 0,
          recordsUpdated: 0,
          unmatchedPins: [],
          status: 'error',
          message: errMsg
        });
        return { ok: false, punchesCount: 0, updatedCount: 0, unmatchedPins: [], message: errMsg };
      }

      const punches = Array.isArray(data.punches) ? (data.punches as BiometricPunchEvent[]) : [];
      const deviceResults = Array.isArray(data.deviceResults)
        ? (data.deviceResults as Array<{
            deviceId: string;
            deviceName: string;
            ok: boolean;
            punchesCount: number;
            error?: string;
          }>)
        : [];

      const aggregated = aggregatePunchesToAttendance({
        punches,
        employees,
        hrDepartments,
        hrShifts,
        settings: biometricSettings,
        devices: targetDevices,
        existingRecords: attendanceRecords
      });

      const updatedCount = applyAggregatedBiometricRecords(aggregated.records);
      const nowIso = new Date().toISOString();

      setAllBiometricDevices(prev =>
        prev.map(d => {
          const resItem = deviceResults.find(r => r.deviceId === d.id);
          if (!resItem) return d;
          return {
            ...d,
            lastSyncAt: nowIso,
            lastSyncStatus: resItem.ok ? 'success' : 'error',
            lastSyncMessage: resItem.error || `${resItem.punchesCount} punches`,
            lastPulledCount: resItem.punchesCount
          };
        })
      );

      const failedDevices = deviceResults.filter(r => !r.ok);
      const summaryMsg =
        language === 'ar'
          ? `تم سحب ${punches.length} بصمة وتحديث ${updatedCount} سجل حضور${
              aggregated.unmatchedPins.length > 0
                ? ` · ${aggregated.unmatchedPins.length} أرقام بصمة غير مربوطة`
                : ''
            }${failedDevices.length > 0 ? ` · تنبيه: ${failedDevices[0].error || 'تعذر الاتصال بأحد الأجهزة'}` : ''}`
          : `Pulled ${punches.length} punches, updated ${updatedCount} attendance records${
              aggregated.unmatchedPins.length > 0
                ? ` · ${aggregated.unmatchedPins.length} unmapped PINs`
                : ''
            }`;

      const logStatus: BiometricSyncLog['status'] =
        failedDevices.length === targetDevices.length && punches.length === 0
          ? 'error'
          : failedDevices.length > 0 || aggregated.unmatchedPins.length > 0
          ? 'partial'
          : 'success';

      appendBiometricSyncLog({
        deviceId: targetDevices.length === 1 ? targetDevices[0].id : undefined,
        deviceName:
          targetDevices.length === 1
            ? targetDevices[0].name
            : `${targetDevices.length} ${language === 'ar' ? 'أجهزة' : 'devices'}`,
        branchName:
          targetDevices.map(d => d.branchName || '').filter(Boolean).join('، ') || undefined,
        trigger,
        punchesFetched: punches.length,
        recordsUpdated: updatedCount,
        unmatchedPins: aggregated.unmatchedPins,
        status: logStatus,
        message: summaryMsg
      });

      updateBiometricSettings({
        lastGlobalSyncAt: nowIso,
        lastGlobalSyncSummary: summaryMsg
      });

      notifyEvent({
        titleAr:
          logStatus === 'error'
            ? 'فشل مزامنة جهاز البصمة'
            : logStatus === 'partial'
            ? 'اكتملت مزامنة البصمة مع تنبيهات'
            : 'تم سحب سجلات الحضور من البصمة',
        titleEn:
          logStatus === 'error'
            ? 'Biometric Sync Failed'
            : logStatus === 'partial'
            ? 'Biometric Sync Completed with Warnings'
            : 'Biometric Attendance Synced',
        messageAr: summaryMsg,
        messageEn: summaryMsg,
        category: 'hr',
        severity: logStatus === 'error' ? 'urgent' : logStatus === 'partial' ? 'warning' : 'success',
        targetTab: 'hr',
        targetSubTab: 'attendance',
        moduleKey: 'hr'
      });

      return {
        ok: logStatus !== 'error',
        punchesCount: punches.length,
        updatedCount,
        unmatchedPins: aggregated.unmatchedPins,
        message: summaryMsg
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error syncing biometric devices';
      appendBiometricSyncLog({
        deviceName: targetDevices.map(d => d.name).join('، '),
        trigger,
        punchesFetched: 0,
        recordsUpdated: 0,
        unmatchedPins: [],
        status: 'error',
        message: msg
      });
      notifyEvent({
        titleAr: 'خطأ اتصال بأجهزة البصمة',
        titleEn: 'Biometric Device Connection Error',
        messageAr: msg,
        messageEn: msg,
        category: 'hr',
        severity: 'urgent',
        targetTab: 'hr',
        targetSubTab: 'attendance',
        moduleKey: 'hr'
      });
      return { ok: false, punchesCount: 0, updatedCount: 0, unmatchedPins: [], message: msg };
    } finally {
      setIsBiometricSyncing(false);
    }
  };

  const syncBiometricRef = React.useRef(syncBiometricDevicesNow);
  syncBiometricRef.current = syncBiometricDevicesNow;

  useEffect(() => {
    if (!isAuthenticated || !biometricSettings.autoSyncEnabled) return;
    const hasEnabled = biometricDevices.some(d => d.isEnabled);
    if (!hasEnabled) return;
    const intervalMs = Math.max(1, Number(biometricSettings.syncIntervalMinutes) || 15) * 60 * 1000;
    const timer = setInterval(() => {
      void syncBiometricRef.current({ trigger: 'auto' });
    }, intervalMs);
    return () => clearInterval(timer);
  }, [
    isAuthenticated,
    biometricSettings.autoSyncEnabled,
    biometricSettings.syncIntervalMinutes,
    biometricDevices.length
  ]);

  const addHrPenaltyReward = (
    data: Omit<HrPenaltyReward, 'id' | 'createdAt'>
  ): HrPenaltyReward => {
    const newItem: HrPenaltyReward = {
      ...data,
      companyId: data.companyId || activeCompany.id,
      id: `${data.recordType === 'bonus' ? 'bon' : 'pen'}-${Date.now().toString().slice(-6)}`,
      createdAt: new Date().toISOString()
    };
    setAllHrPenaltiesRewards(prev => [newItem, ...prev]);
    return newItem;
  };

  const updateHrPenaltyReward = (id: string, updated: Partial<HrPenaltyReward>) => {
    setAllHrPenaltiesRewards(prev =>
      prev.map(p => (p.id === id ? { ...p, ...updated, referenceNumber: p.referenceNumber } : p))
    );
  };

  const deleteHrPenaltyReward = (id: string) => {
    setAllHrPenaltiesRewards(prev => prev.filter(p => p.id !== id));
  };

  const addEmployeeExpenseClaim = (
    data: Omit<EmployeeExpenseClaim, 'id' | 'createdAt'>
  ): EmployeeExpenseClaim => {
    const newItem: EmployeeExpenseClaim = {
      ...data,
      companyId: data.companyId || activeCompany.id,
      id: 'eclm-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString()
    };
    setAllEmployeeExpenseClaims(prev => [newItem, ...prev]);
    return newItem;
  };

  const updateEmployeeExpenseClaim = (id: string, updated: Partial<EmployeeExpenseClaim>) => {
    setAllEmployeeExpenseClaims(prev =>
      prev.map(c => (c.id === id ? { ...c, ...updated, claimNumber: c.claimNumber } : c))
    );
  };

  const deleteEmployeeExpenseClaim = (id: string) => {
    setAllEmployeeExpenseClaims(prev => prev.filter(c => c.id !== id));
  };

  const addHrLeaveRequest = (
    data: Omit<HrLeaveRequest, 'id' | 'createdAt'>
  ): HrLeaveRequest => {
    const newItem: HrLeaveRequest = {
      ...data,
      companyId: data.companyId || activeCompany.id,
      id: 'lv-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString()
    };
    setAllHrLeaveRequests(prev => [newItem, ...prev]);
    notifyEvent({
      titleAr: `طلب إجازة جديد: ${newItem.employeeName}`,
      titleEn: `New Leave Request: ${newItem.employeeName}`,
      messageAr: `${newItem.days} أيام (${newItem.fromDate} إلى ${newItem.toDate})`,
      messageEn: `${newItem.days} days (${newItem.fromDate} to ${newItem.toDate})`,
      category: 'hr',
      severity: newItem.status === 'pending' ? 'warning' : 'success',
      targetTab: 'hr',
      targetSubTab: 'leaves',
      moduleKey: 'hr',
      companyId: newItem.companyId
    });
    return newItem;
  };

  const updateHrLeaveRequest = (id: string, updated: Partial<HrLeaveRequest>) => {
    const target = allHrLeaveRequests.find(l => l.id === id);
    setAllHrLeaveRequests(prev => prev.map(l => (l.id === id ? { ...l, ...updated } : l)));
    if (target && updated.status && updated.status !== target.status) {
      notifyEvent({
        titleAr:
          updated.status === 'approved'
            ? `تمت الموافقة على إجازة ${target.employeeName}`
            : updated.status === 'rejected'
            ? `تم رفض إجازة ${target.employeeName}`
            : `تحديث طلب إجازة ${target.employeeName}`,
        titleEn:
          updated.status === 'approved'
            ? `Leave Approved: ${target.employeeName}`
            : updated.status === 'rejected'
            ? `Leave Rejected: ${target.employeeName}`
            : `Leave Updated: ${target.employeeName}`,
        messageAr: `${target.fromDate} → ${target.toDate}`,
        messageEn: `${target.fromDate} → ${target.toDate}`,
        category: 'hr',
        severity: updated.status === 'approved' ? 'success' : 'warning',
        targetTab: 'hr',
        targetSubTab: 'leaves',
        moduleKey: 'hr',
        companyId: target.companyId
      });
    }
  };

  const deleteHrLeaveRequest = (id: string) => {
    setAllHrLeaveRequests(prev => prev.filter(l => l.id !== id));
  };

  const upsertSalarySlip = (slip: SalarySlipRecord): SalarySlipRecord => {
    const companyId = slip.companyId || activeCompany.id;
    const normalized: SalarySlipRecord = {
      ...slip,
      companyId,
      createdAt: slip.createdAt || new Date().toISOString()
    };
    setAllSalarySlips(prev => {
      const idx = prev.findIndex(
        s =>
          s.id === normalized.id ||
          ((s.companyId || 'comp-1') === companyId &&
            s.employeeId === normalized.employeeId &&
            s.monthKey === normalized.monthKey)
      );
      if (idx >= 0) {
        return prev.map((item, i) => (i === idx ? normalized : item));
      }
      return [normalized, ...prev];
    });
    return normalized;
  };

  const upsertManySalarySlips = (slips: SalarySlipRecord[]) => {
    const companyId = activeCompany.id;
    setAllSalarySlips(prev => {
      const next = [...prev];
      slips.forEach(slip => {
        const normalized: SalarySlipRecord = {
          ...slip,
          companyId: slip.companyId || companyId,
          createdAt: slip.createdAt || new Date().toISOString()
        };
        const idx = next.findIndex(
          s =>
            s.id === normalized.id ||
            ((s.companyId || 'comp-1') === (normalized.companyId || companyId) &&
              s.employeeId === normalized.employeeId &&
              s.monthKey === normalized.monthKey)
        );
        if (idx >= 0) {
          next[idx] = normalized;
        } else {
          next.unshift(normalized);
        }
      });
      return next;
    });
  };

  const deleteSalarySlip = (id: string) => {
    setAllSalarySlips(prev => prev.filter(s => s.id !== id));
  };

  const markSalarySlipsPosted = (slipIds: string[], journalEntryId: string) => {
    const idSet = new Set(slipIds);
    setAllSalarySlips(prev =>
      prev.map(s =>
        idSet.has(s.id)
          ? { ...s, postedToAccounting: true, journalEntryId, status: 'paid' }
          : s
      )
    );
  };

  // ----------------------------------------------------
  // PROJECTS ACTIONS
  // ----------------------------------------------------
  const addProject = (data: Omit<Project, 'id'>): Project => {
    const newProj: Project = {
      ...data,
      companyId: activeCompany.id,
      id: 'proj-' + Date.now().toString().slice(-5)
    };
    setAllProjects(prev => [newProj, ...prev]);
    addLog('بدء مشروع جديد', `${newProj.title}`, 'project');
    return newProj;
  };

  const updateProject = (id: string, updated: Partial<Project>) => {
    setAllProjects(prev => prev.map(p => (p.id === id ? { ...p, ...updated } : p)));
  };

  const deleteProject = (id: string) => {
    setAllProjects(prev => prev.filter(p => p.id !== id));
  };

  const toggleTask = (projectId: string, taskId: string) => {
    setAllProjects(prev =>
      prev.map(p => {
        if (p.id === projectId) {
          const nextTasks = p.tasks.map(t => (t.id === taskId ? { ...t, completed: !t.completed } : t));
          const completedCount = nextTasks.filter(t => t.completed).length;
          const progressPercent =
            nextTasks.length > 0 ? Math.round((completedCount / nextTasks.length) * 100) : p.progressPercent;
          return { ...p, tasks: nextTasks, progressPercent };
        }
        return p;
      })
    );
  };

  // ----------------------------------------------------
  // PROJECT & STANDALONE TASKS ACTIONS (المهام والمأموريات)
  // ----------------------------------------------------
  const addProjectTask = (data: Omit<ProjectTask, 'id' | 'createdAt'>): ProjectTask => {
    const newTask: ProjectTask = {
      ...data,
      companyId: data.companyId || activeCompany.id,
      id: 'ptask-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString()
    };
    setAllProjectTasks(prev => [newTask, ...prev]);
    addLog('إنشاء مهمة جديدة', `${newTask.taskNumber} — ${newTask.title} (${newTask.employeeName})`, 'task');
    return newTask;
  };

  const updateProjectTask = (id: string, updated: Partial<ProjectTask>) => {
    setAllProjectTasks(prev => prev.map(t => (t.id === id ? { ...t, ...updated, taskNumber: t.taskNumber } : t)));
    addLog('تحديث حالة أو بيانات مهمة', `مهمة: ${id}`, 'task');
  };

  const deleteProjectTask = (id: string) => {
    setAllProjectTasks(prev => prev.filter(t => t.id !== id));
    addLog('حذف مهمة من السجل', `معرف المهمة: ${id}`, 'task');
  };

  // ----------------------------------------------------
  // TASK TYPES MASTER DATA ACTIONS (بيانات رئيسية لأنواع المهام)
  // ----------------------------------------------------
  const addTaskType = (data: Omit<TaskTypeMaster, 'id' | 'createdAt'>): TaskTypeMaster => {
    const newItem: TaskTypeMaster = {
      ...data,
      companyId: data.companyId || activeCompany.id,
      id: 'tt-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString()
    };
    setAllTaskTypes(prev => [...prev, newItem]);
    addLog('إضافة نوع مهمة جديد', `${newItem.code} — ${newItem.nameAr}`, 'task');
    return newItem;
  };

  const updateTaskType = (id: string, updated: Partial<TaskTypeMaster>) => {
    setAllTaskTypes(prev => prev.map(tt => (tt.id === id ? { ...tt, ...updated, code: tt.code } : tt)));
  };

  const deleteTaskType = (id: string) => {
    setAllTaskTypes(prev => prev.filter(tt => tt.id !== id));
  };

  // ----------------------------------------------------
  // STOCK ITEM GROUPS & UNITS OF MEASURE ACTIONS
  // ----------------------------------------------------
  const addItemGroup = (data: Omit<ItemGroup, 'id' | 'createdAt'>): ItemGroup => {
    const newItem: ItemGroup = {
      ...data,
      companyId: data.companyId || activeCompany.id,
      id: 'ig-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString()
    };
    setAllItemGroups(prev => [...prev, newItem]);
    addLog('إضافة مجموعة أصناف جديدة', `${newItem.code} — ${newItem.nameAr}`, 'stock');
    return newItem;
  };

  const updateItemGroup = (id: string, updated: Partial<ItemGroup>) => {
    setAllItemGroups(prev => prev.map(g => (g.id === id ? { ...g, ...updated, code: g.code } : g)));
  };

  const deleteItemGroup = (id: string) => {
    setAllItemGroups(prev => prev.filter(g => g.id !== id));
  };

  const addItemUnit = (data: Omit<ItemUnit, 'id' | 'createdAt'>): ItemUnit => {
    const newItem: ItemUnit = {
      ...data,
      companyId: data.companyId || activeCompany.id,
      id: 'uom-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString()
    };
    setAllItemUnits(prev => [...prev, newItem]);
    addLog('إضافة وحدة قياس جديدة', `${newItem.code} — ${newItem.nameAr}`, 'stock');
    return newItem;
  };

  const updateItemUnit = (id: string, updated: Partial<ItemUnit>) => {
    setAllItemUnits(prev => prev.map(u => (u.id === id ? { ...u, ...updated, code: u.code } : u)));
  };

  const deleteItemUnit = (id: string) => {
    setAllItemUnits(prev => prev.filter(u => u.id !== id));
  };

  const resolveTaskType = (val?: string): TaskTypeMaster | undefined => {
    if (!val) return undefined;
    const normalized = val.trim().toLowerCase();
    return taskTypes.find(
      tt =>
        tt.id === val ||
        tt.id.endsWith(`-${normalized}`) ||
        tt.code.toLowerCase() === normalized ||
        tt.nameAr.toLowerCase() === normalized ||
        tt.nameEn.toLowerCase() === normalized
    );
  };

  const getTaskTypeLabel = (val?: string, fallback?: string): string => {
    const matched = resolveTaskType(val);
    if (matched) {
      return language === 'ar' ? matched.nameAr : matched.nameEn || matched.nameAr;
    }
    if (fallback) return fallback;
    const legacyMap: Record<string, { ar: string; en: string }> = {
      photography: { ar: 'تصوير ميداني', en: 'Photography' },
      field_errand: { ar: 'مأمورية خارجية', en: 'Field Errand' },
      site_visit: { ar: 'زيارة موقع', en: 'Site Visit' },
      delivery: { ar: 'تسليم / تحصيل', en: 'Delivery' },
      technical: { ar: 'مهمة فنية / برمجية', en: 'Technical' },
      office: { ar: 'عمل مكتبي', en: 'Office Work' },
      other: { ar: 'أخرى', en: 'Other' }
    };
    if (val && legacyMap[val]) {
      return language === 'ar' ? legacyMap[val].ar : legacyMap[val].en;
    }
    return val || (language === 'ar' ? 'أخرى' : 'Other');
  };

  // ----------------------------------------------------
  // CONTRACTS ACTIONS (العقود والاتفاقيات)
  // ----------------------------------------------------
  const addContract = (data: Omit<ProjectContract, 'id' | 'createdAt'>): ProjectContract => {
    const newContract: ProjectContract = {
      ...data,
      companyId: activeCompany.id,
      id: 'cont-' + Date.now().toString().slice(-5),
      createdAt: new Date().toISOString()
    };
    setAllContracts(prev => [newContract, ...prev]);
    addLog('إبرام وتوثيق عقد جديد', `${newContract.contractNumber} - ${newContract.title}`, 'contract');
    return newContract;
  };

  const updateContract = (id: string, updated: Partial<ProjectContract>) => {
    setAllContracts(prev =>
      prev.map(c => (c.id === id ? { ...c, ...updated, contractNumber: c.contractNumber } : c))
    );
    addLog('تحديث بيانات عقد', `عقد رقم: ${id}`, 'contract');
  };

  const deleteContract = (id: string) => {
    setAllContracts(prev => prev.filter(c => c.id !== id));
    addLog('حذف عقد من النظام', `معرف العقد: ${id}`, 'contract');
  };

  // ----------------------------------------------------
  // CONTRACTING CERTIFICATES ACTIONS (مستخلصات المقاولات)
  // ----------------------------------------------------
  const addCertificate = (data: Omit<ProjectCertificate, 'id' | 'createdAt'>): ProjectCertificate => {
    const newCert: ProjectCertificate = {
      ...data,
      companyId: activeCompany.id,
      id: 'cert-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString()
    };
    setAllCertificates(prev => [newCert, ...prev]);
    addLog(
      'إنشاء مستخلص مشروع جديد',
      `${newCert.certificateNumber} — ${newCert.projectName || ''}`,
      'certificate'
    );
    return newCert;
  };

  const updateCertificate = (id: string, updated: Partial<ProjectCertificate>) => {
    setAllCertificates(prev =>
      prev.map(c => (c.id === id ? { ...c, ...updated, certificateNumber: c.certificateNumber } : c))
    );
    addLog('تحديث مستخلص مشروع', `مستخلص: ${id}`, 'certificate');
  };

  const deleteCertificate = (id: string) => {
    setAllCertificates(prev => prev.filter(c => c.id !== id));
    addLog('حذف مستخلص مشروع', `معرف المستخلص: ${id}`, 'certificate');
  };

  const addCertificatePayment = (certificateId: string, payment: Omit<CertificatePayment, 'id'>) => {
    const newPay: CertificatePayment = {
      ...payment,
      id: 'cpay-' + Date.now().toString().slice(-6)
    };
    setAllCertificates(prev =>
      prev.map(cert => {
        if (cert.id !== certificateId) return cert;
        const nextPayments = [...cert.payments, newPay];
        const nextPaid = Math.round(nextPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0) * 100) / 100;
        const nextStatus: ProjectCertificate['status'] =
          nextPaid >= cert.netPayable && cert.netPayable > 0
            ? 'paid'
            : nextPaid > 0
            ? 'partial'
            : cert.status === 'draft'
            ? 'approved'
            : cert.status;
        return {
          ...cert,
          payments: nextPayments,
          amountPaid: nextPaid,
          status: nextStatus
        };
      })
    );
    addLog(
      'تسجيل دفعة مستخلص مقاولات',
      `مبلغ: ${formatCurrency(payment.amount)} (مستخلص: ${certificateId})`,
      'payment'
    );
  };

  // ----------------------------------------------------
  // MANUFACTURING ACTIONS (التصنيع - نمط ERPNext)
  // ----------------------------------------------------
  const addBom = (data: Omit<BillOfMaterials, 'id' | 'createdAt'>): BillOfMaterials => {
    const newBom: BillOfMaterials = {
      ...data,
      companyId: activeCompany.id,
      id: 'bom-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString()
    };
    setAllBoms(prev => {
      const cleaned =
        newBom.isDefault && newBom.itemId
          ? prev.map(b =>
              (b.companyId || 'comp-1') === activeCompany.id && b.itemId === newBom.itemId
                ? { ...b, isDefault: false }
                : b
            )
          : prev;
      return [newBom, ...cleaned];
    });
    addLog('إضافة قائمة مواد تصنيع', `${newBom.bomNo} — ${newBom.itemName}`, 'stock');
    return newBom;
  };

  const updateBom = (id: string, updated: Partial<BillOfMaterials>) => {
    setAllBoms(prev => prev.map(b => (b.id === id ? { ...b, ...updated, bomNo: b.bomNo } : b)));
  };

  const deleteBom = (id: string) => {
    setAllBoms(prev => prev.filter(b => b.id !== id));
  };

  const evaluateBomMaterialRequirements = (
    bomId: string | undefined,
    qty: number,
    sourceWarehouseId: string | undefined,
    targetCompanyId: string
  ) => {
    const bom = bomId ? allBoms.find(b => b.id === bomId) : undefined;
    const sourceWhId =
      sourceWarehouseId || bom?.warehouseId || resolveCompanyDefaultWhId(targetCompanyId);
    const companyWhs = allWarehouses.filter(w => (w.companyId || 'comp-1') === targetCompanyId);
    const sourceWhName = companyWhs.find(w => w.id === sourceWhId)?.name || sourceWhId;

    const shortages: {
      itemId?: string;
      itemName: string;
      requiredQty: number;
      availableQty: number;
      shortageQty: number;
      unit: string;
      missingFromInventory?: boolean;
    }[] = [];
    const consumedLines: StockEntryItemLine[] = [];

    if (!bom || !bom.items || bom.items.length === 0) {
      return { ok: true, bom, sourceWhId, sourceWhName, shortages, consumedLines };
    }

    const ratio = Math.max(0, Number(qty) || 0) / Math.max(1, Number(bom.quantity) || 1);
    const aggregatedRequiredByInvId = new Map<
      string,
      { inv: InventoryItem; totalReq: number; uom: string; rate: number }
    >();

    bom.items.forEach((bomLine, idx) => {
      const matchedInv =
        (bomLine.itemId && allInventory.find(i => i.id === bomLine.itemId)) ||
        allInventory.find(
          i =>
            (i.companyId || 'comp-1') === targetCompanyId &&
            ((bomLine.itemCode && i.sku.toLowerCase() === bomLine.itemCode.toLowerCase()) ||
              i.name.trim().toLowerCase() === bomLine.itemName.trim().toLowerCase())
        );

      const reqQty = Math.round((Number(bomLine.qty) || 0) * ratio * 1000) / 1000;
      if (reqQty <= 0) return;

      if (!matchedInv) {
        shortages.push({
          itemName: bomLine.itemName,
          requiredQty: reqQty,
          availableQty: 0,
          shortageQty: reqQty,
          unit: bomLine.uom || 'وحدة',
          missingFromInventory: true
        });
        return;
      }

      if (matchedInv.type === 'service') return;

      const unitCost = Number(bomLine.rate) || Number(matchedInv.costPrice) || 0;
      const existing = aggregatedRequiredByInvId.get(matchedInv.id);
      if (existing) {
        existing.totalReq = Math.round((existing.totalReq + reqQty) * 1000) / 1000;
      } else {
        aggregatedRequiredByInvId.set(matchedInv.id, {
          inv: matchedInv,
          totalReq: reqQty,
          uom: matchedInv.unit || bomLine.uom || 'وحدة',
          rate: unitCost
        });
      }

      consumedLines.push({
        id: `stli-rm-${Date.now()}-${idx}`,
        itemId: matchedInv.id,
        itemName: matchedInv.name,
        sku: matchedInv.sku,
        unit: matchedInv.unit || bomLine.uom || 'وحدة',
        quantity: reqQty,
        unitCost,
        totalCost: Math.round(reqQty * unitCost * 100) / 100
      });
    });

    aggregatedRequiredByInvId.forEach(({ inv, totalReq, uom }) => {
      const stocks = buildNormalizedWarehouseStocks(inv, companyWhs);
      const availableQty = Math.max(0, Math.round((Number(stocks[sourceWhId]) || 0) * 1000) / 1000);
      if (availableQty + 1e-9 < totalReq) {
        shortages.push({
          itemId: inv.id,
          itemName: inv.name,
          requiredQty: totalReq,
          availableQty,
          shortageQty: Math.round((totalReq - availableQty) * 1000) / 1000,
          unit: uom
        });
      }
    });

    if (shortages.length > 0) {
      const detailsAr = shortages
        .map(s =>
          s.missingFromInventory
            ? `${s.itemName} (غير مسجل بالمخزون — المطلوب ${s.requiredQty} ${s.unit})`
            : `${s.itemName} (المطلوب ${s.requiredQty}، المتاح ${s.availableQty} ${s.unit})`
        )
        .join(' | ');
      const detailsEn = shortages
        .map(s =>
          s.missingFromInventory
            ? `${s.itemName} (not in inventory — req ${s.requiredQty} ${s.unit})`
            : `${s.itemName} (req ${s.requiredQty}, avail ${s.availableQty} ${s.unit})`
        )
        .join(' | ');
      return {
        ok: false,
        bom,
        sourceWhId,
        sourceWhName,
        shortages,
        consumedLines: [],
        errorAr: `لا يمكن صرف الخامات من «${sourceWhName}» لعدم توفر الرصيد الكافي: ${detailsAr}`,
        errorEn: `Insufficient raw material stock in "${sourceWhName}": ${detailsEn}`
      };
    }

    return { ok: true, bom, sourceWhId, sourceWhName, shortages: [], consumedLines };
  };

  const checkWorkOrderMaterials = (params: {
    bomId?: string;
    qty: number;
    sourceWarehouseId?: string;
  }) => {
    const res = evaluateBomMaterialRequirements(
      params.bomId,
      params.qty,
      params.sourceWarehouseId,
      activeCompany.id
    );
    return {
      ok: res.ok,
      sourceWhId: res.sourceWhId,
      sourceWhName: res.sourceWhName,
      shortages: res.shortages,
      errorAr: res.errorAr,
      errorEn: res.errorEn
    };
  };

  const addWorkOrder = (data: Omit<WorkOrder, 'id' | 'createdAt'>): WorkOrder => {
    const newWo: WorkOrder = {
      ...data,
      companyId: activeCompany.id,
      id: 'wo-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString()
    };
    setAllWorkOrders(prev => [newWo, ...prev]);
    addLog('إنشاء أمر تصنيع جديد', `${newWo.workOrderNo} — ${newWo.productionItemName}`, 'stock');
    triggerWaPilotRulesRef.current?.('work_order', 'After Insert', newWo as unknown as Record<string, unknown>);
    return newWo;
  };

  const updateWorkOrder = (id: string, updated: Partial<WorkOrder>) => {
    setAllWorkOrders(prev => prev.map(w => (w.id === id ? { ...w, ...updated, workOrderNo: w.workOrderNo } : w)));
  };

  const revertWorkOrderStockEntries = (targetWo: WorkOrder) => {
    const targetCompanyId = targetWo.companyId || activeCompany.id;
    const linkedEntries = allStockEntries.filter(
      se => (se.companyId || 'comp-1') === targetCompanyId && se.referenceDoc === targetWo.workOrderNo
    );
    if (linkedEntries.length > 0) {
      const linkedIds = new Set(linkedEntries.map(e => e.id));
      setAllInventory(prev =>
        linkedEntries.reduce((acc, ent) => applyStockEntryToInventoryList(acc, ent, -1), prev)
      );
      setAllStockEntries(prev => prev.filter(se => !linkedIds.has(se.id)));
    }
    return linkedEntries.length;
  };

  const deleteWorkOrder = (id: string) => {
    const targetWo = allWorkOrders.find(w => w.id === id);
    if (targetWo) {
      revertWorkOrderStockEntries(targetWo);
    }
    setAllWorkOrders(prev => prev.filter(w => w.id !== id));
  };

  const cancelWorkOrder = (id: string) => {
    const targetWo = allWorkOrders.find(w => w.id === id);
    if (!targetWo || targetWo.status === 'cancelled') return;
    const revertedCount = revertWorkOrderStockEntries(targetWo);
    setAllWorkOrders(prev =>
      prev.map(w =>
        w.id === id
          ? {
              ...w,
              status: 'cancelled',
              producedQty: 0,
              materialTransferredQty: 0,
              actualEndDate: undefined,
              actualCost: 0
            }
          : w
      )
    );
    addLog(
      revertedCount > 0 ? 'إلغاء أمر تصنيع وإلغاء قيود الصرف المخزنية' : 'إلغاء أمر تصنيع',
      targetWo.workOrderNo,
      'stock',
      targetWo.companyId || activeCompany.id
    );
  };

  const transferWorkOrderMaterials = (id: string) => {
    const targetWo = allWorkOrders.find(w => w.id === id);
    if (!targetWo || targetWo.status === 'completed' || targetWo.status === 'cancelled') {
      return {
        ok: false,
        errorAr: 'لا يمكن إتمام المخزون لأمر تشغيل مكتمل أو ملغى.',
        errorEn: 'Cannot transfer materials for a completed or cancelled work order.'
      };
    }

    const targetCompanyId = targetWo.companyId || activeCompany.id;
    const alreadyIssued =
      targetWo.materialTransferredQty > 0 ||
      allStockEntries.some(
        se =>
          (se.companyId || 'comp-1') === targetCompanyId &&
          se.type === 'issue' &&
          se.referenceDoc === targetWo.workOrderNo
      );

    if (alreadyIssued) {
      return { ok: true };
    }

    const evalRes = evaluateBomMaterialRequirements(
      targetWo.bomId,
      targetWo.qtyToManufacture,
      targetWo.sourceWarehouseId,
      targetCompanyId
    );
    if (!evalRes.ok) {
      return {
        ok: false,
        errorAr: evalRes.errorAr,
        errorEn: evalRes.errorEn,
        shortages: evalRes.shortages
      };
    }

    if (evalRes.consumedLines.length > 0 && evalRes.sourceWhId) {
      const today = new Date().toISOString().split('T')[0];
      const totalConsumedQty = evalRes.consumedLines.reduce((s, l) => s + l.quantity, 0);
      const totalConsumedCost =
        Math.round(evalRes.consumedLines.reduce((s, l) => s + l.totalCost, 0) * 100) / 100;
      addStockEntry({
        companyId: targetCompanyId,
        entryNumber: `STE-RM-${Date.now().toString().slice(-5)}`,
        type: 'issue',
        date: today,
        sourceWarehouseId: evalRes.sourceWhId,
        itemId: evalRes.consumedLines[0].itemId,
        itemName:
          evalRes.consumedLines.length === 1
            ? evalRes.consumedLines[0].itemName
            : `${evalRes.consumedLines[0].itemName} (+${evalRes.consumedLines.length - 1})`,
        quantity: totalConsumedQty,
        unitCost: evalRes.consumedLines.length === 1 ? evalRes.consumedLines[0].unitCost : 0,
        totalCost: totalConsumedCost,
        referenceDoc: targetWo.workOrderNo,
        notes:
          language === 'ar'
            ? `إتمام المخزون (صرف خامات) لأمر التشغيل ${targetWo.workOrderNo}`
            : `Material transfer (raw issue) for ${targetWo.workOrderNo}`,
        items: evalRes.consumedLines
      });
    }

    setAllWorkOrders(prev =>
      prev.map(w =>
        w.id === id
          ? {
              ...w,
              materialTransferredQty: Math.max(w.materialTransferredQty, w.qtyToManufacture)
            }
          : w
      )
    );
    addLog('إتمام المخزون وصرف خامات أمر التشغيل', targetWo.workOrderNo, 'stock', targetCompanyId);
    return { ok: true };
  };

  const startWorkOrder = (id: string) => {
    const targetWo = allWorkOrders.find(w => w.id === id);
    if (!targetWo || targetWo.status === 'completed' || targetWo.status === 'cancelled') {
      return {
        ok: false,
        errorAr: 'لا يمكن بدء أمر تشغيل مكتمل أو ملغى.',
        errorEn: 'Cannot start a completed or cancelled work order.'
      };
    }

    const targetCompanyId = targetWo.companyId || activeCompany.id;
    const bom = targetWo.bomId ? allBoms.find(b => b.id === targetWo.bomId) : undefined;
    const hasBomMaterials = Boolean(bom && bom.items && bom.items.some(it => Number(it.qty) > 0));
    const alreadyIssued =
      targetWo.materialTransferredQty > 0 ||
      allStockEntries.some(
        se =>
          (se.companyId || 'comp-1') === targetCompanyId &&
          se.type === 'issue' &&
          se.referenceDoc === targetWo.workOrderNo
      );

    if (hasBomMaterials && !alreadyIssued) {
      return {
        ok: false,
        errorAr: 'يرجى الضغط على «إتمام المخزون» أولاً لصرف الخامات من المستودع قبل بدء أمر التشغيل.',
        errorEn: 'Please complete Stock Transfer (إتمام المخزون) first before starting the work order.'
      };
    }

    setAllWorkOrders(prev =>
      prev.map(w =>
        w.id === id
          ? {
              ...w,
              status: 'in_progress'
            }
          : w
      )
    );
    addLog('بدء تنفيذ أمر تصنيع', targetWo.workOrderNo, 'stock', targetCompanyId);
    return { ok: true };
  };

  const completeWorkOrder = (id: string, produceQty?: number) => {
    const targetWo = allWorkOrders.find(w => w.id === id);
    if (!targetWo || targetWo.status === 'completed' || targetWo.status === 'cancelled') {
      return {
        ok: false,
        errorAr: 'لا يمكن إنهاء أمر تشغيل مكتمل بالفعل أو ملغى.',
        errorEn: 'Cannot finish an already completed or cancelled work order.'
      };
    }

    if (targetWo.status !== 'in_progress') {
      return {
        ok: false,
        errorAr: 'يرجى إتمام المخزون ثم الضغط على «البدء» أولاً قبل إنهاء أمر التشغيل.',
        errorEn: 'Please transfer stock and start the work order before finishing.'
      };
    }

    const finalQty = produceQty && produceQty > 0 ? produceQty : targetWo.qtyToManufacture;
    const today = new Date().toISOString().split('T')[0];
    const targetCompanyId = targetWo.companyId || activeCompany.id;

    const alreadyIssued =
      targetWo.materialTransferredQty > 0 ||
      allStockEntries.some(
        se =>
          (se.companyId || 'comp-1') === targetCompanyId &&
          se.type === 'issue' &&
          se.referenceDoc === targetWo.workOrderNo
      );

    if (!alreadyIssued) {
      const evalRes = evaluateBomMaterialRequirements(
        targetWo.bomId,
        finalQty,
        targetWo.sourceWarehouseId,
        targetCompanyId
      );
      if (!evalRes.ok) {
        return {
          ok: false,
          errorAr: evalRes.errorAr,
          errorEn: evalRes.errorEn,
          shortages: evalRes.shortages
        };
      }

      if (evalRes.consumedLines.length > 0 && evalRes.sourceWhId) {
        const totalConsumedQty = evalRes.consumedLines.reduce((s, l) => s + l.quantity, 0);
        const totalConsumedCost =
          Math.round(evalRes.consumedLines.reduce((s, l) => s + l.totalCost, 0) * 100) / 100;
        addStockEntry({
          companyId: targetCompanyId,
          entryNumber: `STE-RM-${Date.now().toString().slice(-5)}`,
          type: 'issue',
          date: today,
          sourceWarehouseId: evalRes.sourceWhId,
          itemId: evalRes.consumedLines[0].itemId,
          itemName:
            evalRes.consumedLines.length === 1
              ? evalRes.consumedLines[0].itemName
              : `${evalRes.consumedLines[0].itemName} (+${evalRes.consumedLines.length - 1})`,
          quantity: totalConsumedQty,
          unitCost: evalRes.consumedLines.length === 1 ? evalRes.consumedLines[0].unitCost : 0,
          totalCost: totalConsumedCost,
          referenceDoc: targetWo.workOrderNo,
          notes:
            language === 'ar'
              ? `صرف خامات لأمر التشغيل ${targetWo.workOrderNo}`
              : `Raw material issue for ${targetWo.workOrderNo}`,
          items: evalRes.consumedLines
        });
      }
    }

    setAllWorkOrders(prev =>
      prev.map(w =>
        w.id === id
          ? {
              ...w,
              producedQty: finalQty,
              materialTransferredQty: Math.max(w.materialTransferredQty, finalQty),
              status: 'completed',
              actualEndDate: today,
              actualCost:
                w.actualCost > 0
                  ? Math.max(w.actualCost, Math.round(((w.estimatedCost || 0) + (w.scrapCost || 0)) * 100) / 100)
                  : Math.round(((w.estimatedCost || 0) + (w.scrapCost || 0)) * 100) / 100
            }
          : w
      )
    );

    const bom = targetWo.bomId ? allBoms.find(b => b.id === targetWo.bomId) : undefined;
    const resolvedTargetWhId =
      targetWo.targetWarehouseId || bom?.warehouseId || resolveCompanyDefaultWhId(targetCompanyId);
    const linkedItem =
      (targetWo.productionItemId && allInventory.find(i => i.id === targetWo.productionItemId)) ||
      allInventory.find(
        i =>
          (i.companyId || 'comp-1') === targetCompanyId &&
          i.name.trim().toLowerCase() === targetWo.productionItemName.trim().toLowerCase()
      );

    if (linkedItem && resolvedTargetWhId) {
      const unitCost = linkedItem.costPrice
        ? linkedItem.costPrice
        : targetWo.qtyToManufacture > 0
        ? targetWo.estimatedCost / targetWo.qtyToManufacture
        : 0;
      const totalCost = Math.round(unitCost * finalQty * 100) / 100;
      addStockEntry({
        companyId: targetCompanyId,
        entryNumber: `STE-MFG-${Date.now().toString().slice(-5)}`,
        type: 'receipt',
        date: today,
        targetWarehouseId: resolvedTargetWhId,
        itemId: linkedItem.id,
        itemName: targetWo.productionItemName,
        quantity: finalQty,
        unitCost,
        totalCost,
        referenceDoc: targetWo.workOrderNo,
        notes:
          language === 'ar'
            ? `إنتاج تام من أمر التصنيع ${targetWo.workOrderNo}`
            : `Manufactured via ${targetWo.workOrderNo}`,
        items: [
          {
            id: `stli-fg-${Date.now()}`,
            itemId: linkedItem.id,
            itemName: targetWo.productionItemName,
            sku: linkedItem.sku || '',
            unit: linkedItem.unit || 'وحدة',
            quantity: finalQty,
            unitCost,
            totalCost
          }
        ]
      });
    }
    addLog('إتمام أمر تصنيع وتوريد الإنتاج التام', `${targetWo.workOrderNo} (${finalQty})`, 'stock');
    return { ok: true };
  };

  const addWorkstation = (data: Omit<Workstation, 'id' | 'createdAt'>): Workstation => {
    const newWs: Workstation = {
      ...data,
      companyId: activeCompany.id,
      id: 'ws-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString()
    };
    setAllWorkstations(prev => [newWs, ...prev]);
    return newWs;
  };

  const updateWorkstation = (id: string, updated: Partial<Workstation>) => {
    setAllWorkstations(prev => prev.map(w => (w.id === id ? { ...w, ...updated, code: w.code } : w)));
  };

  const deleteWorkstation = (id: string) => {
    setAllWorkstations(prev => prev.filter(w => w.id !== id));
  };

  const addJobCard = (data: Omit<JobCard, 'id' | 'createdAt'>): JobCard => {
    const newJc: JobCard = {
      ...data,
      companyId: activeCompany.id,
      id: 'jc-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString()
    };
    setAllJobCards(prev => [newJc, ...prev]);
    return newJc;
  };

  const updateJobCard = (id: string, updated: Partial<JobCard>) => {
    setAllJobCards(prev => prev.map(j => (j.id === id ? { ...j, ...updated, jobCardNo: j.jobCardNo } : j)));
  };

  const deleteJobCard = (id: string) => {
    setAllJobCards(prev => prev.filter(j => j.id !== id));
  };

  // ----------------------------------------------------
  // CRM ACTIONS (إدارة علاقات العملاء - نمط ERPNext)
  // ----------------------------------------------------
  const addCrmLead = (data: Omit<CrmLead, 'id' | 'createdAt'>): CrmLead => {
    const newLead: CrmLead = {
      ...data,
      companyId: activeCompany.id,
      id: 'lead-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString()
    };
    setAllCrmLeads(prev => [newLead, ...prev]);
    addLog('إضافة عميل محتمل (Lead)', `${newLead.leadName} - ${newLead.companyName || ''}`, 'client');
    triggerWaPilotRulesRef.current?.('crm_lead', 'After Insert', newLead as unknown as Record<string, unknown>);
    return newLead;
  };

  const updateCrmLead = (id: string, updated: Partial<CrmLead>) => {
    setAllCrmLeads(prev => prev.map(l => (l.id === id ? { ...l, ...updated, leadNo: l.leadNo } : l)));
  };

  const deleteCrmLead = (id: string) => {
    setAllCrmLeads(prev => prev.filter(l => l.id !== id));
  };

  const convertLeadToClient = (leadId: string): Client | null => {
    const lead = allCrmLeads.find(l => l.id === leadId);
    if (!lead) return null;
    if (lead.convertedClientId) {
      const existing = allClients.find(c => c.id === lead.convertedClientId);
      if (existing) return existing;
    }
    const createdClient = addClient({
      name: lead.leadName,
      companyName: lead.companyName || lead.leadName,
      email: lead.email || '',
      phone: lead.phone || '',
      address: lead.territory || '',
      city: lead.territory || (language === 'ar' ? 'الرياض' : 'Riyadh'),
      taxNumber: '',
      creditLimit: 50000,
      paymentTerms: language === 'ar' ? '30 يوم' : '30 Days',
      notes: lead.notes
    });
    setAllCrmLeads(prev =>
      prev.map(l =>
        l.id === leadId ? { ...l, status: 'converted', convertedClientId: createdClient.id } : l
      )
    );
    addLog('تحويل عميل محتمل إلى عميل فعلي', `${lead.leadName} -> ${createdClient.companyName}`, 'client');
    return createdClient;
  };

  const addCrmOpportunity = (data: Omit<CrmOpportunity, 'id' | 'createdAt'>): CrmOpportunity => {
    const newOpp: CrmOpportunity = {
      ...data,
      companyId: activeCompany.id,
      id: 'opp-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString()
    };
    setAllCrmOpportunities(prev => [newOpp, ...prev]);
    addLog('تسجيل فرصة بيعية (Opportunity)', `${newOpp.opportunityNo} — ${newOpp.title}`, 'client');
    return newOpp;
  };

  const updateCrmOpportunity = (id: string, updated: Partial<CrmOpportunity>) => {
    setAllCrmOpportunities(prev =>
      prev.map(o => (o.id === id ? { ...o, ...updated, opportunityNo: o.opportunityNo } : o))
    );
  };

  const deleteCrmOpportunity = (id: string) => {
    setAllCrmOpportunities(prev => prev.filter(o => o.id !== id));
  };

  const addCrmActivity = (data: Omit<CrmActivity, 'id' | 'createdAt'>): CrmActivity => {
    const newAct: CrmActivity = {
      ...data,
      companyId: activeCompany.id,
      id: 'act-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString()
    };
    setAllCrmActivities(prev => [newAct, ...prev]);
    return newAct;
  };

  const updateCrmActivity = (id: string, updated: Partial<CrmActivity>) => {
    setAllCrmActivities(prev => prev.map(a => (a.id === id ? { ...a, ...updated } : a)));
  };

  const deleteCrmActivity = (id: string) => {
    setAllCrmActivities(prev => prev.filter(a => a.id !== id));
  };

  const addCrmCampaign = (data: Omit<CrmCampaign, 'id' | 'createdAt'>): CrmCampaign => {
    const newCamp: CrmCampaign = {
      ...data,
      companyId: activeCompany.id,
      id: 'camp-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString()
    };
    setAllCrmCampaigns(prev => [newCamp, ...prev]);
    return newCamp;
  };

  const updateCrmCampaign = (id: string, updated: Partial<CrmCampaign>) => {
    setAllCrmCampaigns(prev => prev.map(c => (c.id === id ? { ...c, ...updated, code: c.code } : c)));
  };

  const deleteCrmCampaign = (id: string) => {
    setAllCrmCampaigns(prev => prev.filter(c => c.id !== id));
  };

  // ----------------------------------------------------
  // MAINTENANCE ACTIONS (الصيانة - نمط ERPNext)
  // ----------------------------------------------------
  const addMaintenanceSchedule = (data: Omit<MaintenanceSchedule, 'id' | 'createdAt'>): MaintenanceSchedule => {
    const newSch: MaintenanceSchedule = {
      ...data,
      companyId: activeCompany.id,
      id: 'msch-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString()
    };
    setAllMaintenanceSchedules(prev => [newSch, ...prev]);
    addLog('إنشاء جدول صيانة وقائية', `${newSch.scheduleNo} — ${newSch.title}`, 'asset');
    return newSch;
  };

  const updateMaintenanceSchedule = (id: string, updated: Partial<MaintenanceSchedule>) => {
    setAllMaintenanceSchedules(prev =>
      prev.map(s => (s.id === id ? { ...s, ...updated, scheduleNo: s.scheduleNo } : s))
    );
  };

  const deleteMaintenanceSchedule = (id: string) => {
    setAllMaintenanceSchedules(prev => prev.filter(s => s.id !== id));
  };

  const addMaintenanceVisit = (data: Omit<MaintenanceVisit, 'id' | 'createdAt'>): MaintenanceVisit => {
    const newVisit: MaintenanceVisit = {
      ...data,
      companyId: activeCompany.id,
      id: 'mvst-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString()
    };
    setAllMaintenanceVisits(prev => [newVisit, ...prev]);
    addLog('تسجيل زيارة صيانة', `${newVisit.visitNo} — ${newVisit.assetName}`, 'asset');
    triggerWaPilotRulesRef.current?.('maintenance_visit', 'After Insert', newVisit as unknown as Record<string, unknown>);
    return newVisit;
  };

  const updateMaintenanceVisit = (id: string, updated: Partial<MaintenanceVisit>) => {
    setAllMaintenanceVisits(prev => prev.map(v => (v.id === id ? { ...v, ...updated, visitNo: v.visitNo } : v)));
  };

  const deleteMaintenanceVisit = (id: string) => {
    setAllMaintenanceVisits(prev => prev.filter(v => v.id !== id));
  };

  const addMaintenanceIssue = (data: Omit<MaintenanceIssue, 'id' | 'createdAt'>): MaintenanceIssue => {
    const newIssue: MaintenanceIssue = {
      ...data,
      companyId: activeCompany.id,
      id: 'miss-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString()
    };
    setAllMaintenanceIssues(prev => [newIssue, ...prev]);
    addLog('فتح بلاغ عطل / صيانة', `${newIssue.issueNo} — ${newIssue.subject}`, 'asset');
    triggerWaPilotRulesRef.current?.('maintenance_issue', 'After Insert', newIssue as unknown as Record<string, unknown>);
    return newIssue;
  };

  const updateMaintenanceIssue = (id: string, updated: Partial<MaintenanceIssue>) => {
    setAllMaintenanceIssues(prev => prev.map(i => (i.id === id ? { ...i, ...updated, issueNo: i.issueNo } : i)));
  };

  const deleteMaintenanceIssue = (id: string) => {
    setAllMaintenanceIssues(prev => prev.filter(i => i.id !== id));
  };

  // ----------------------------------------------------
  // POINT OF SALE / POS ACTIONS (نقاط البيع - نمط ERPNext)
  // ----------------------------------------------------
  const addPosProfile = (data: Omit<PosProfile, 'id' | 'createdAt'>): PosProfile => {
    const newProfile: PosProfile = {
      ...data,
      companyId: activeCompany.id,
      id: 'pos-prof-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString()
    };
    setAllPosProfiles(prev => [newProfile, ...prev]);
    if (currentUser && Array.isArray(currentUser.allowedPosProfileIds)) {
      const nextPosIds = [...currentUser.allowedPosProfileIds, newProfile.id];
      setCurrentUser(prev => ({ ...prev, allowedPosProfileIds: nextPosIds }));
      setUsers(prev =>
        prev.map(u => (u.id === currentUser.id ? { ...u, allowedPosProfileIds: nextPosIds } : u))
      );
    }
    addLog('إنشاء ملف نقطة بيع (POS Profile)', `${newProfile.code} — ${newProfile.nameAr}`, 'invoice');
    return newProfile;
  };

  const updatePosProfile = (id: string, updated: Partial<PosProfile>) => {
    setAllPosProfiles(prev => prev.map(p => (p.id === id ? { ...p, ...updated, code: p.code } : p)));
  };

  const deletePosProfile = (id: string) => {
    setAllPosProfiles(prev => prev.filter(p => p.id !== id));
  };

  const openPosSession = (data: {
    posProfileId: string;
    openingCash: number;
    notes?: string;
  }): PosSession => {
    const profile = allPosProfiles.find(p => p.id === data.posProfileId);
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().slice(0, 5);
    const count = allPosSessions.filter(s => (s.companyId || 'comp-1') === activeCompany.id).length + 1;
    const sessionNo = `POS-SHF-${dateStr.slice(0, 4)}-${String(count).padStart(3, '0')}`;

    const newSession: PosSession = {
      id: 'pos-ses-' + Date.now().toString().slice(-6),
      companyId: activeCompany.id,
      sessionNo,
      posProfileId: data.posProfileId,
      posProfileName: profile?.nameAr || 'POS',
      branchId: profile?.branchId,
      branchName: profile?.branchName,
      warehouseId: profile?.warehouseId,
      warehouseName: profile?.warehouseName,
      cashierId: currentUser?.id,
      cashierName: currentUser?.name || 'Cashier',
      openingDate: dateStr,
      openingTime: timeStr,
      status: 'open',
      openingCash: Math.max(0, Number(data.openingCash) || 0),
      totalSales: 0,
      totalReturns: 0,
      netSales: 0,
      invoicesCount: 0,
      expectedCash: Math.max(0, Number(data.openingCash) || 0),
      paymentBalances: [],
      notes: data.notes,
      createdAt: now.toISOString()
    };
    setAllPosSessions(prev => [newSession, ...prev]);
    addLog('فتح وردية نقطة بيع (POS Opening)', `${sessionNo} — ${newSession.posProfileName}`, 'payment');
    return newSession;
  };

  const closePosSession = (sessionId: string, countedCash: number, notes?: string) => {
    const target = allPosSessions.find(s => s.id === sessionId);
    if (!target || target.status === 'closed') return;
    const now = new Date();
    const counted = Number(countedCash) || 0;
    const diff = Math.round((counted - target.expectedCash) * 100) / 100;

    setAllPosSessions(prev =>
      prev.map(s =>
        s.id === sessionId
          ? {
              ...s,
              status: 'closed',
              closingDate: now.toISOString().split('T')[0],
              closingTime: now.toTimeString().slice(0, 5),
              countedCash: counted,
              cashDifference: diff,
              notes: notes || s.notes
            }
          : s
      )
    );
    addLog(
      'إغلاق وردية نقطة بيع (POS Closing)',
      `${target.sessionNo} — صافي المبيعات ${formatCurrency(target.netSales)}`,
      'payment'
    );
  };

  const submitPosSale = (
    data: Omit<PosInvoice, 'id' | 'posInvoiceNo' | 'createdAt'>,
    options?: { replaceHeldId?: string }
  ): PosInvoice => {
    const companyId = activeCompany.id;
    const now = new Date();
    const year = now.getFullYear();
    const isReturnDoc = data.status === 'return' || Boolean(data.isReturn);
    const existingCount =
      allPosInvoices.filter(i => (i.companyId || 'comp-1') === companyId && i.status !== 'held' && i.status !== 'return').length + 1;
    const existingRetCount =
      allPosInvoices.filter(i => (i.companyId || 'comp-1') === companyId && i.status === 'return').length + 1;
    const posInvoiceNo =
      data.status === 'held'
        ? `POS-HLD-${Date.now().toString().slice(-4)}`
        : isReturnDoc
        ? `POS-RET-${year}-${String(existingRetCount).padStart(3, '0')}`
        : `POS-${year}-${String(existingCount).padStart(4, '0')}`;
    const posId = (isReturnDoc ? 'pos-ret-' : 'pos-inv-') + Date.now().toString().slice(-6);

    let linkedInvoiceId: string | undefined;
    let linkedInvoiceNo: string | undefined;
    let finalData: Omit<PosInvoice, 'id' | 'posInvoiceNo' | 'createdAt'> = data;

    if (isReturnDoc) {
      const absGrand = Math.round(Math.abs(data.grandTotal) * 100) / 100;
      const absSubtotal = Math.round(Math.abs(data.subtotal) * 100) / 100;
      const absDiscount = Math.round(Math.abs(data.totalDiscount) * 100) / 100;
      const absTax = Math.round(Math.abs(data.totalTax) * 100) / 100;

      const effectiveRefunds: PosPaymentSplit[] = (data.payments.length > 0
        ? data.payments
        : [
            {
              paymentMethodId: allPaymentMethods.find(m => m.type === 'cash' && (m.companyId || 'comp-1') === companyId)?.id || 'pm-cash',
              paymentMethodName: 'نقداً',
              modeCode: 'cash',
              amount: absGrand
            }
          ]
      ).map(pm => ({
        ...pm,
        amount: -Math.round(Math.abs(pm.amount) * 100) / 100
      }));

      finalData = {
        ...data,
        isReturn: true,
        status: 'return',
        items: data.items.map(it => ({
          ...it,
          quantity: -Math.abs(it.quantity),
          discountAmount: -Math.abs(it.discountAmount),
          taxAmount: -Math.abs(it.taxAmount),
          lineTotal: -Math.abs(it.lineTotal)
        })),
        subtotal: -absSubtotal,
        totalDiscount: -absDiscount,
        totalTax: -absTax,
        grandTotal: -absGrand,
        payments: effectiveRefunds,
        paidAmount: -absGrand,
        changeDue: 0
      };

      // Restore warehouse stock for returned items
      const qtyByProductId: Record<string, number> = {};
      data.items.forEach(line => {
        if (line.productId) {
          qtyByProductId[line.productId] = (qtyByProductId[line.productId] || 0) + Math.abs(line.quantity);
        }
      });
      const targetWhId = data.warehouseId || resolveCompanyDefaultWhId(companyId);
      setAllInventory(prev => {
        const companyWhs = allWarehouses.filter(w => (w.companyId || 'comp-1') === companyId);
        return prev.map(item => {
          if (item.type === 'service') return item;
          const restoreQty = qtyByProductId[item.id] || 0;
          if (!restoreQty) return item;
          const stocks = buildNormalizedWarehouseStocks(item, companyWhs);
          stocks[targetWhId] = (stocks[targetWhId] || 0) + restoreQty;
          const nextTotal = Object.values(stocks).reduce((s, v) => s + (Number(v) || 0), 0);
          return { ...item, warehouseStocks: stocks, stockQuantity: nextTotal };
        });
      });

      // Record refund payment entries
      const refundPayments: PaymentEntry[] = effectiveRefunds
        .filter(pm => Math.abs(pm.amount) > 0)
        .map((pm, idx) => {
          const methodObj = allPaymentMethods.find(m => m.id === pm.paymentMethodId);
          return {
            id: `pay-pos-ret-${Date.now().toString().slice(-5)}-${idx}`,
            companyId,
            paymentNumber: `POS-REF-${Date.now().toString().slice(-4)}-${idx + 1}`,
            type: 'pay',
            partyType: 'client',
            partyId: data.clientId,
            partyName: data.clientName,
            amount: Math.abs(pm.amount),
            date: data.postingDate,
            modeOfPayment: pm.modeCode || 'cash',
            bankOrCashAccountId: methodObj?.defaultAccountId || getDefaultCompanyBankAccountId(),
            referenceNumber: pm.reference,
            remarks: `استرداد مرتجع نقطة بيع ${posInvoiceNo}${data.returnAgainstNo ? ` مقابل ${data.returnAgainstNo}` : ''}`,
            status: 'confirmed',
            createdAt: now.toISOString()
          };
        });

      if (refundPayments.length > 0) {
        setAllPaymentEntries(prev => [...refundPayments, ...prev]);
      }

      // Update active POS session totals
      const targetSessionId =
        data.sessionId ||
        allPosSessions.find(s => (s.companyId || 'comp-1') === companyId && s.status === 'open')?.id;
      if (targetSessionId) {
        const cashRefunded = effectiveRefunds
          .filter(pm => pm.modeCode === 'cash')
          .reduce((s, pm) => s + Math.abs(pm.amount), 0);

        setAllPosSessions(prev =>
          prev.map(ses => {
            if (ses.id !== targetSessionId) return ses;
            const mergedBalances: PosPaymentSplit[] = [...(ses.paymentBalances || [])];
            effectiveRefunds.forEach(ep => {
              const absAmt = Math.abs(ep.amount);
              if (absAmt <= 0) return;
              const existingIdx = mergedBalances.findIndex(b => b.paymentMethodId === ep.paymentMethodId);
              if (existingIdx >= 0) {
                mergedBalances[existingIdx] = {
                  ...mergedBalances[existingIdx],
                  amount: Math.round((mergedBalances[existingIdx].amount - absAmt) * 100) / 100
                };
              } else {
                mergedBalances.push({ ...ep, amount: -absAmt });
              }
            });
            return {
              ...ses,
              totalReturns: Math.round((ses.totalReturns + absGrand) * 100) / 100,
              netSales: Math.round((ses.netSales - absGrand) * 100) / 100,
              expectedCash: Math.max(0, Math.round((ses.expectedCash - cashRefunded) * 100) / 100),
              paymentBalances: mergedBalances
            };
          })
        );
      }

      addLog(
        'مرتجع نقطة بيع (POS Return)',
        `${posInvoiceNo} - ${data.clientName} (${formatCurrency(absGrand)})`,
        'invoice'
      );
    } else if (data.status === 'paid') {
      const sinvCount = allInvoices.filter(i => (i.companyId || 'comp-1') === companyId && i.type === 'invoice').length + 1;
      linkedInvoiceNo = `${settings.invoicePrefix}${String(sinvCount).padStart(3, '0')}`;
      linkedInvoiceId = 'sinv-' + Date.now().toString().slice(-5);

      const newErpInvoice: Invoice = {
        id: linkedInvoiceId,
        companyId,
        number: linkedInvoiceNo,
        type: 'invoice',
        clientId: data.clientId || 'walkin',
        clientName: data.clientName,
        clientPhone: data.clientPhone,
        issueDate: data.postingDate,
        dueDate: data.postingDate,
        items: data.items.map(line => ({
          id: line.id,
          productId: line.productId,
          description: line.name,
          quantity: line.quantity,
          unitPrice: line.unitPrice,
          discountPercent: line.discountPercent,
          taxPercent: line.taxPercent,
          total: line.lineTotal,
          warehouseId: data.warehouseId
        })),
        subtotal: data.subtotal,
        totalDiscount: data.totalDiscount,
        totalTax: data.totalTax,
        grandTotal: data.grandTotal,
        amountPaid: data.grandTotal,
        status: 'paid',
        warehouseId: data.warehouseId,
        branchId: data.branchId,
        branchName: data.branchName,
        paymentMethod: data.payments[0]?.modeCode || 'cash',
        notes: `${posInvoiceNo}${data.notes ? ` · ${data.notes}` : ''}`,
        createdAt: now.toISOString()
      };

      const nextAllInvoices = [newErpInvoice, ...allInvoices];
      setAllInvoices(nextAllInvoices);
      if (data.clientId) {
        setAllClients(prev => refreshClientBalances(nextAllInvoices, prev));
      }
      recordFirstPricesFromLines(companyId, 'selling', data.items);

      // Deduct product stock from profile warehouse functionally
      const qtyByProductId: Record<string, number> = {};
      data.items.forEach(line => {
        if (line.productId) {
          qtyByProductId[line.productId] = (qtyByProductId[line.productId] || 0) + line.quantity;
        }
      });
      const targetWhId = data.warehouseId || resolveCompanyDefaultWhId(companyId);
      setAllInventory(prev => {
        const companyWhs = allWarehouses.filter(w => (w.companyId || 'comp-1') === companyId);
        return prev.map(item => {
          if (item.type === 'service') return item;
          const deductQty = qtyByProductId[item.id] || 0;
          if (!deductQty) return item;
          const stocks = buildNormalizedWarehouseStocks(item, companyWhs);
          stocks[targetWhId] = Math.max(0, (stocks[targetWhId] || 0) - deductQty);
          const nextTotal = Object.values(stocks).reduce((s, v) => s + (Number(v) || 0), 0);
          return { ...item, warehouseStocks: stocks, stockQuantity: nextTotal };
        });
      });

      // Record net payment allocations (cash receives net minus changeDue)
      const effectivePayments: PosPaymentSplit[] = data.payments.map(pm => {
        const isCash = pm.modeCode === 'cash';
        const netAmt = isCash ? Math.max(0, pm.amount - (data.changeDue || 0)) : pm.amount;
        return { ...pm, amount: Math.round(netAmt * 100) / 100 };
      });

      const createdPayments: PaymentEntry[] = effectivePayments
        .filter(pm => pm.amount > 0)
        .map((pm, idx) => {
          const methodObj = allPaymentMethods.find(m => m.id === pm.paymentMethodId);
          return {
            id: `pay-pos-${Date.now().toString().slice(-5)}-${idx}`,
            companyId,
            paymentNumber: `POS-PAY-${Date.now().toString().slice(-4)}-${idx + 1}`,
            type: 'receive',
            partyType: 'client',
            partyId: data.clientId,
            partyName: data.clientName,
            amount: pm.amount,
            date: data.postingDate,
            modeOfPayment: pm.modeCode || 'cash',
            bankOrCashAccountId: methodObj?.defaultAccountId || getDefaultCompanyBankAccountId(),
            referenceNumber: pm.reference,
            remarks: `تحصيل نقطة بيع ${posInvoiceNo}`,
            status: 'confirmed',
            createdAt: now.toISOString()
          };
        });

      if (createdPayments.length > 0) {
        setAllPaymentEntries(prev => [...createdPayments, ...prev]);
      }

      // Update active POS session totals
      if (data.sessionId) {
        const cashReceived = effectivePayments
          .filter(pm => pm.modeCode === 'cash')
          .reduce((s, pm) => s + pm.amount, 0);

        setAllPosSessions(prev =>
          prev.map(ses => {
            if (ses.id !== data.sessionId) return ses;
            const mergedBalances: PosPaymentSplit[] = [...(ses.paymentBalances || [])];
            effectivePayments.forEach(ep => {
              if (ep.amount <= 0) return;
              const existingIdx = mergedBalances.findIndex(b => b.paymentMethodId === ep.paymentMethodId);
              if (existingIdx >= 0) {
                mergedBalances[existingIdx] = {
                  ...mergedBalances[existingIdx],
                  amount: Math.round((mergedBalances[existingIdx].amount + ep.amount) * 100) / 100
                };
              } else {
                mergedBalances.push({ ...ep });
              }
            });
            return {
              ...ses,
              totalSales: Math.round((ses.totalSales + data.grandTotal) * 100) / 100,
              netSales: Math.round((ses.netSales + data.grandTotal) * 100) / 100,
              invoicesCount: ses.invoicesCount + 1,
              expectedCash: Math.round((ses.expectedCash + cashReceived) * 100) / 100,
              paymentBalances: mergedBalances
            };
          })
        );
      }

      addLog('فاتورة نقطة بيع', `${posInvoiceNo} - ${data.clientName} (${formatCurrency(data.grandTotal)})`, 'invoice');
    }

    const createdPosInvoice: PosInvoice = {
      ...finalData,
      companyId,
      id: posId,
      posInvoiceNo,
      linkedInvoiceId,
      linkedInvoiceNo,
      createdAt: now.toISOString()
    };

    setAllPosInvoices(prev => {
      const cleaned = options?.replaceHeldId ? prev.filter(i => i.id !== options.replaceHeldId) : prev;
      return [createdPosInvoice, ...cleaned];
    });

    triggerWaPilotRulesRef.current?.('pos_invoice', 'After Insert', createdPosInvoice as unknown as Record<string, unknown>);
    if (createdPosInvoice.status !== 'held' && createdPosInvoice.status !== 'voided') {
      triggerWaPilotRulesRef.current?.('pos_invoice', 'On Submit', createdPosInvoice as unknown as Record<string, unknown>);
    }

    return createdPosInvoice;
  };

  const updatePosInvoice = (id: string, updated: Partial<PosInvoice>) => {
    setAllPosInvoices(prev =>
      prev.map(inv => (inv.id === id ? { ...inv, ...updated, posInvoiceNo: inv.posInvoiceNo } : inv))
    );
  };

  const createPosReturn = (
    originalPosInvoiceId: string,
    reasonOrOptions?:
      | string
      | {
          reason?: string;
          items?: { id?: string; productId: string; quantity: number }[];
          paymentMethodId?: string;
        }
  ): PosInvoice | null => {
    const orig = allPosInvoices.find(i => i.id === originalPosInvoiceId);
    if (!orig || orig.status !== 'paid' || orig.isReturn) return null;

    const opts = typeof reasonOrOptions === 'string' ? { reason: reasonOrOptions } : reasonOrOptions || {};
    const companyId = activeCompany.id;
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().slice(0, 5);
    const returnNo = `POS-RET-${now.getFullYear()}-${String(
      allPosInvoices.filter(i => (i.companyId || 'comp-1') === companyId && i.status === 'return').length + 1
    ).padStart(3, '0')}`;

    // Calculate already returned quantities per line/product
    const prevReturns = allPosInvoices.filter(i => i.returnAgainstId === orig.id && i.status === 'return');
    const returnedByProduct: Record<string, number> = {};
    prevReturns.forEach(ret => {
      ret.items.forEach(ri => {
        returnedByProduct[ri.productId] = (returnedByProduct[ri.productId] || 0) + Math.abs(ri.quantity);
      });
    });

    const requestedMap = new Map<string, number>();
    if (opts.items && opts.items.length > 0) {
      opts.items.forEach(it => {
        const key = it.id || it.productId;
        requestedMap.set(key, Math.max(0, Number(it.quantity) || 0));
      });
    }

    const usedReturned = { ...returnedByProduct };
    const returnItems: PosInvoiceItem[] = [];
    orig.items.forEach(origItem => {
      const prevUsed = usedReturned[origItem.productId] || 0;
      const origQty = Math.abs(origItem.quantity);
      const remainingQty = Math.max(0, origQty - prevUsed);
      usedReturned[origItem.productId] = Math.max(0, prevUsed - origQty);
      if (remainingQty <= 0) return;

      let retQty = remainingQty;
      if (opts.items && opts.items.length > 0) {
        const req = requestedMap.get(origItem.id) ?? requestedMap.get(origItem.productId) ?? 0;
        retQty = Math.min(remainingQty, Math.max(0, req));
      }
      if (retQty <= 0) return;

      const ratio = origQty > 0 ? retQty / origQty : 0;
      const unitDisc = Math.round(Math.abs(origItem.discountAmount) * ratio * 100) / 100;
      const unitTax = Math.round(Math.abs(origItem.taxAmount) * ratio * 100) / 100;
      const unitTotal = Math.round(Math.abs(origItem.lineTotal) * ratio * 100) / 100;

      returnItems.push({
        ...origItem,
        quantity: -retQty,
        discountAmount: -unitDisc,
        taxAmount: -unitTax,
        lineTotal: -unitTotal
      });
    });

    if (returnItems.length === 0) return null;

    const origGrossSum = orig.items.reduce((s, it) => s + Math.abs(it.lineTotal), 0);
    const retGrossSum = returnItems.reduce((s, it) => s + Math.abs(it.lineTotal), 0);
    const invRatio = origGrossSum > 0 ? retGrossSum / origGrossSum : 1;

    const absSubtotal = Math.round(Math.abs(orig.subtotal) * invRatio * 100) / 100;
    const absDiscount = Math.round(Math.abs(orig.totalDiscount) * invRatio * 100) / 100;
    const absTax = Math.round(Math.abs(orig.totalTax) * invRatio * 100) / 100;
    const absTotal = Math.round(Math.abs(orig.grandTotal) * invRatio * 100) / 100;

    const chosenMethod =
      (opts.paymentMethodId && allPaymentMethods.find(m => m.id === opts.paymentMethodId)) ||
      allPaymentMethods.find(m => m.type === 'cash' && (m.companyId || 'comp-1') === companyId) ||
      allPaymentMethods.find(m => (m.companyId || 'comp-1') === companyId);

    const modeCode = chosenMethod?.code || orig.payments[0]?.modeCode || 'cash';
    const isCashRefund = chosenMethod ? chosenMethod.type === 'cash' : modeCode === 'cash';

    const returnDoc: PosInvoice = {
      ...orig,
      id: 'pos-ret-' + Date.now().toString().slice(-6),
      posInvoiceNo: returnNo,
      linkedInvoiceId: undefined,
      linkedInvoiceNo: undefined,
      isReturn: true,
      returnAgainstId: orig.id,
      returnAgainstNo: orig.posInvoiceNo,
      postingDate: dateStr,
      postingTime: timeStr,
      cashierId: currentUser?.id,
      cashierName: currentUser?.name || orig.cashierName,
      items: returnItems,
      subtotal: -absSubtotal,
      totalDiscount: -absDiscount,
      totalTax: -absTax,
      grandTotal: -absTotal,
      paidAmount: -absTotal,
      changeDue: 0,
      payments: [
        {
          paymentMethodId: chosenMethod?.id || orig.payments[0]?.paymentMethodId || 'pm-cash',
          paymentMethodName: chosenMethod?.nameAr || orig.payments[0]?.paymentMethodName || 'نقداً',
          modeCode,
          amount: -absTotal
        }
      ],
      status: 'return',
      notes: opts.reason?.trim() || `مرتجع للفاتورة ${orig.posInvoiceNo}`,
      createdAt: now.toISOString()
    };

    // Restore stock for returned product items
    const qtyByProductId: Record<string, number> = {};
    returnItems.forEach(line => {
      if (line.productId) {
        qtyByProductId[line.productId] = (qtyByProductId[line.productId] || 0) + Math.abs(line.quantity);
      }
    });
    const targetWhId = orig.warehouseId || resolveCompanyDefaultWhId(companyId);
    setAllInventory(prev => {
      const companyWhs = allWarehouses.filter(w => (w.companyId || 'comp-1') === companyId);
      return prev.map(item => {
        if (item.type === 'service') return item;
        const restoreQty = qtyByProductId[item.id] || 0;
        if (!restoreQty) return item;
        const stocks = buildNormalizedWarehouseStocks(item, companyWhs);
        stocks[targetWhId] = (stocks[targetWhId] || 0) + restoreQty;
        const nextTotal = Object.values(stocks).reduce((s, v) => s + (Number(v) || 0), 0);
        return { ...item, warehouseStocks: stocks, stockQuantity: nextTotal };
      });
    });

    // Record refund payment entry
    addPaymentEntry(
      {
        companyId,
        paymentNumber: `POS-REF-${Date.now().toString().slice(-4)}`,
        type: 'pay',
        partyType: 'client',
        partyId: orig.clientId,
        partyName: orig.clientName,
        amount: absTotal,
        date: dateStr,
        modeOfPayment: modeCode,
        bankOrCashAccountId: chosenMethod?.defaultAccountId || getDefaultCompanyBankAccountId(),
        remarks: `استرداد مرتجع نقطة بيع ${returnNo} مقابل ${orig.posInvoiceNo}`,
        status: 'confirmed'
      },
      { skipPartySync: true }
    );

    // Update currently open session or original session
    const activeOpenSession =
      allPosSessions.find(s => (s.companyId || 'comp-1') === companyId && s.status === 'open') ||
      allPosSessions.find(s => s.id === orig.sessionId);
    if (activeOpenSession) {
      setAllPosSessions(prev =>
        prev.map(ses =>
          ses.id === activeOpenSession.id
            ? {
                ...ses,
                totalReturns: Math.round((ses.totalReturns + absTotal) * 100) / 100,
                netSales: Math.round((ses.netSales - absTotal) * 100) / 100,
                expectedCash: isCashRefund
                  ? Math.max(0, Math.round((ses.expectedCash - absTotal) * 100) / 100)
                  : ses.expectedCash
              }
            : ses
        )
      );
    }

    setAllPosInvoices(prev => [returnDoc, ...prev]);
    addLog('مرتجع نقطة بيع (POS Return)', `${returnNo} مقابل ${orig.posInvoiceNo}`, 'invoice');
    return returnDoc;
  };

  const deletePosInvoice = (id: string) => {
    setAllPosInvoices(prev => prev.filter(i => i.id !== id));
  };

  const deletePosSession = (id: string) => {
    setAllPosSessions(prev => prev.filter(s => s.id !== id));
  };

  // ----------------------------------------------------
  // HEALTHCARE ACTIONS (الرعاية الصحية والاستقبال - Maghfira Healthcare)
  // ----------------------------------------------------
  const addMedicalDepartment = (data: Omit<MedicalDepartment, 'id' | 'companyId'>): MedicalDepartment => {
    const created: MedicalDepartment = {
      ...data,
      companyId: activeCompany.id,
      id: 'mdept-' + Date.now().toString().slice(-6)
    };
    setAllMedicalDepartments(prev => [...prev, created]);
    addLog('إضافة قسم طبي', created.name, 'healthcare');
    return created;
  };

  const updateMedicalDepartment = (id: string, updated: Partial<MedicalDepartment>) => {
    setAllMedicalDepartments(prev => prev.map(d => (d.id === id ? { ...d, ...updated } : d)));
  };

  const deleteMedicalDepartment = (id: string) => {
    setAllMedicalDepartments(prev => prev.filter(d => d.id !== id));
  };

  const addHealthcareServiceUnit = (
    data: Omit<HealthcareServiceUnit, 'id' | 'companyId'>
  ): HealthcareServiceUnit => {
    const created: HealthcareServiceUnit = {
      ...data,
      companyId: activeCompany.id,
      staffDiscountPercent: Math.min(100, Math.max(0, Number(data.staffDiscountPercent) || 0)),
      staffChildrenDiscountPercent: Math.min(100, Math.max(0, Number(data.staffChildrenDiscountPercent) || 0)),
      serviceProviderDiscountPercent: Math.min(100, Math.max(0, Number(data.serviceProviderDiscountPercent) || 0)),
      id: 'hsu-' + Date.now().toString().slice(-6)
    };
    setAllHealthcareServiceUnits(prev => [...prev, created]);
    addLog('إضافة وحدة خدمات طبية', created.name, 'healthcare');
    return created;
  };

  const updateHealthcareServiceUnit = (id: string, updated: Partial<HealthcareServiceUnit>) => {
    setAllHealthcareServiceUnits(prev =>
      prev.map(u =>
        u.id === id
          ? {
              ...u,
              ...updated,
              staffDiscountPercent:
                updated.staffDiscountPercent !== undefined
                  ? Math.min(100, Math.max(0, Number(updated.staffDiscountPercent) || 0))
                  : u.staffDiscountPercent,
              staffChildrenDiscountPercent:
                updated.staffChildrenDiscountPercent !== undefined
                  ? Math.min(100, Math.max(0, Number(updated.staffChildrenDiscountPercent) || 0))
                  : u.staffChildrenDiscountPercent,
              serviceProviderDiscountPercent:
                updated.serviceProviderDiscountPercent !== undefined
                  ? Math.min(100, Math.max(0, Number(updated.serviceProviderDiscountPercent) || 0))
                  : u.serviceProviderDiscountPercent
            }
          : u
      )
    );
  };

  const deleteHealthcareServiceUnit = (id: string) => {
    setAllHealthcareServiceUnits(prev => prev.filter(u => u.id !== id));
  };

  const addHealthcarePractitioner = (
    data: Omit<HealthcarePractitioner, 'id' | 'companyId'>
  ): HealthcarePractitioner => {
    const created: HealthcarePractitioner = {
      ...data,
      companyId: activeCompany.id,
      id: 'hp-' + Date.now().toString().slice(-6)
    };
    setAllHealthcarePractitioners(prev => [...prev, created]);
    addLog('إضافة طبيب', created.practitionerName, 'healthcare');
    return created;
  };

  const updateHealthcarePractitioner = (id: string, updated: Partial<HealthcarePractitioner>) => {
    setAllHealthcarePractitioners(prev => prev.map(p => (p.id === id ? { ...p, ...updated } : p)));
  };

  const deleteHealthcarePractitioner = (id: string) => {
    setAllHealthcarePractitioners(prev => prev.filter(p => p.id !== id));
  };

  const addAppointmentType = (data: Omit<AppointmentType, 'id' | 'companyId'>): AppointmentType => {
    const created: AppointmentType = {
      ...data,
      companyId: activeCompany.id,
      id: 'apt-' + Date.now().toString().slice(-6)
    };
    setAllAppointmentTypes(prev => [...prev, created]);
    addLog('إضافة خدمة طبية / نوع موعد', created.name, 'healthcare');
    return created;
  };

  const updateAppointmentType = (id: string, updated: Partial<AppointmentType>) => {
    setAllAppointmentTypes(prev => prev.map(a => (a.id === id ? { ...a, ...updated } : a)));
  };

  const deleteAppointmentType = (id: string) => {
    setAllAppointmentTypes(prev => prev.filter(a => a.id !== id));
  };

  const addPatient = (
    data: Omit<Patient, 'id' | 'companyId' | 'patientCode' | 'customerId' | 'createdAt'>
  ): { ok: boolean; patient?: Patient; error?: string } => {
    const normMobile = normalizeEgyptianMobile(data.mobile);
    if (normMobile) {
      const duplicate = allPatients.find(
        p => (p.companyId || 'comp-1') === activeCompany.id && normalizeEgyptianMobile(p.mobile) === normMobile
      );
      if (duplicate) {
        return {
          ok: false,
          error: `رقم الموبايل مسجّل بالفعل للمريض "${duplicate.patientName}". استخدم ملف المريض الموجود أو أدخل رقماً مختلفاً.`
        };
      }
    }

    const companyId = activeCompany.id;
    const patCount = allPatients.filter(p => (p.companyId || 'comp-1') === companyId).length + 1;
    const patientCode = `PAT-${String(patCount).padStart(4, '0')}`;
    const linkedClient = addClient({
      name: data.patientName,
      companyName: `${data.patientName} (مريض)`,
      email: '',
      phone: data.mobile,
      address: data.fullAddress || '',
      city: data.locality || '',
      taxNumber: '',
      creditLimit: 20000,
      paymentTerms: 'سداد فوري عند الزيارة',
      notes: `ملف مريض ${patientCode} (${data.staffCategory})`
    });

    const newPatient: Patient = {
      ...data,
      companyId,
      id: 'pat-' + Date.now().toString().slice(-6),
      patientCode,
      customerId: linkedClient.id,
      createdAt: new Date().toISOString()
    };
    setAllPatients(prev => [newPatient, ...prev]);
    addLog('تسجيل ملف مريض جديد', `${newPatient.patientName} (${newPatient.patientCode})`, 'healthcare', companyId);
    return { ok: true, patient: newPatient };
  };

  const updatePatient = (id: string, updated: Partial<Patient>): { ok: boolean; error?: string } => {
    const existing = allPatients.find(p => p.id === id);
    if (!existing) return { ok: false, error: 'المريض غير موجود' };
    if (updated.mobile !== undefined) {
      const normMobile = normalizeEgyptianMobile(updated.mobile);
      if (normMobile) {
        const duplicate = allPatients.find(
          p =>
            p.id !== id &&
            (p.companyId || 'comp-1') === (existing.companyId || activeCompany.id) &&
            normalizeEgyptianMobile(p.mobile) === normMobile
        );
        if (duplicate) {
          return {
            ok: false,
            error: `رقم الموبايل مسجّل بالفعل للمريض "${duplicate.patientName}". استخدم ملف المريض الموجود أو أدخل رقماً مختلفاً.`
          };
        }
      }
    }
    setAllPatients(prev => prev.map(p => (p.id === id ? { ...p, ...updated, patientCode: p.patientCode } : p)));
    if (existing.customerId && (updated.patientName || updated.mobile || updated.locality || updated.fullAddress)) {
      updateClient(existing.customerId, {
        ...(updated.patientName ? { name: updated.patientName, companyName: `${updated.patientName} (مريض)` } : {}),
        ...(updated.mobile !== undefined ? { phone: updated.mobile } : {}),
        ...(updated.locality !== undefined ? { city: updated.locality } : {}),
        ...(updated.fullAddress !== undefined ? { address: updated.fullAddress } : {})
      });
    }
    return { ok: true };
  };

  const deletePatient = (id: string) => {
    setAllPatients(prev => prev.filter(p => p.id !== id));
  };

  const getReceivableAccountForCompany = (companyId: string) => {
    const companyAccounts = allChartOfAccounts.filter(a => (a.companyId || 'comp-1') === companyId && !a.isGroup);
    return (
      companyAccounts.find(a => a.id === activeCompany.settings.defaultReceivableAccountId) ||
      companyAccounts.find(a => a.code === '1130') ||
      companyAccounts.find(a => a.rootType === 'Asset')
    );
  };

  const createBookingSalesInvoiceAndLedger = (
    booking: ReceptionBooking,
    paidNowAmount: number,
    modeOfPayment?: string,
    cashAccountId?: string,
    cashAccountName?: string
  ): { invoiceId: string; invoiceNumber: string; paymentHistory: ReceptionBookingPaymentRecord[] } => {
    const companyId = booking.companyId || activeCompany.id;
    const invCount =
      allInvoices.filter(i => (i.companyId || 'comp-1') === companyId && i.type === 'invoice').length + 1;
    const invNumber = `SINV-HC-${String(invCount).padStart(4, '0')}`;
    const invId = 'sinv-hc-' + Date.now().toString().slice(-6);
    const today = new Date().toISOString().split('T')[0];

    const invoiceItems = booking.services.map(s => ({
      id: 'hcinv-' + s.id,
      description: s.description || s.appointmentTypeName,
      quantity: s.qty,
      unitPrice: s.rate,
      discountPercent: s.qty * s.rate > 0 ? Math.round((s.discountAmount / (s.qty * s.rate)) * 10000) / 100 : 0,
      taxPercent: 0,
      total: s.amount,
      productId: s.serviceItemId
    }));

    const grossSubtotal = booking.services.reduce((sum, s) => sum + s.qty * s.rate, 0);
    const totalDiscount = booking.services.reduce((sum, s) => sum + s.discountAmount, 0);
    const grandTotal = booking.total;
    const collected = Math.min(grandTotal, Math.max(0, paidNowAmount));
    const invStatus: Invoice['status'] =
      collected <= 0 ? 'submitted' : collected >= grandTotal ? 'paid' : 'partial';

    const newInvoice: Invoice = {
      id: invId,
      companyId,
      number: invNumber,
      type: 'invoice',
      clientId: booking.customerId,
      clientName: booking.patientName,
      clientPhone: booking.patientMobile,
      issueDate: booking.bookingDate || today,
      dueDate: booking.bookingDate || today,
      items: invoiceItems,
      subtotal: grossSubtotal,
      totalDiscount,
      totalTax: 0,
      grandTotal,
      discountLevel: 'item',
      taxLevel: 'none',
      amountPaid: collected,
      status: invStatus,
      paymentMethod: modeOfPayment,
      notes: `فاتورة حجز استقبال رقم ${booking.bookingNumber} - ${booking.serviceUnitName || booking.departmentName || booking.practitionerName}`,
      createdAt: new Date().toISOString()
    };

    const nextAllInvoices = [newInvoice, ...allInvoices];
    setAllInvoices(nextAllInvoices);
    setAllClients(prev => refreshClientBalances(nextAllInvoices, prev));

    // Create balanced Journal Entry recognizing income per service income account
    const arAcc = getReceivableAccountForCompany(companyId);
    const cashAcc = cashAccountId
      ? allChartOfAccounts.find(a => a.id === cashAccountId)
      : undefined;

    const jvLines: JournalEntry['lines'] = [];
    if (collected > 0 && cashAcc) {
      jvLines.push({
        id: `hc-jl-cash-${Date.now()}`,
        accountId: cashAcc.id,
        accountCode: cashAcc.code,
        accountName: cashAcc.nameAr,
        debit: collected,
        credit: 0,
        notes: `تحصيل فوري (${modeOfPayment || 'نقدي'}) - ${booking.bookingNumber}`
      });
    }
    const remaining = Math.max(0, grandTotal - collected);
    if (remaining > 0 && arAcc) {
      jvLines.push({
        id: `hc-jl-ar-${Date.now()}`,
        accountId: arAcc.id,
        accountCode: arAcc.code,
        accountName: arAcc.nameAr,
        debit: remaining,
        credit: 0,
        notes: `ذمة المريض ${booking.patientName} - ${booking.bookingNumber}`
      });
    } else if (remaining > 0 && !arAcc && cashAcc) {
      // fallback balanced debit if no AR found
      jvLines.push({
        id: `hc-jl-fb-${Date.now()}`,
        accountId: cashAcc.id,
        accountCode: cashAcc.code,
        accountName: cashAcc.nameAr,
        debit: remaining,
        credit: 0,
        notes: booking.bookingNumber
      });
    }

    // Group credits by incomeAccountId
    const incomeByAccount: Record<string, { id: string; name: string; amount: number }> = {};
    booking.services.forEach(s => {
      if (!incomeByAccount[s.incomeAccountId]) {
        incomeByAccount[s.incomeAccountId] = {
          id: s.incomeAccountId,
          name: s.incomeAccountName,
          amount: 0
        };
      }
      incomeByAccount[s.incomeAccountId].amount += s.amount;
    });

    Object.values(incomeByAccount).forEach((inc, idx) => {
      if (inc.amount <= 0) return;
      const acc = allChartOfAccounts.find(a => a.id === inc.id);
      jvLines.push({
        id: `hc-jl-inc-${idx}-${Date.now()}`,
        accountId: acc?.id || inc.id,
        accountCode: acc?.code || '4100',
        accountName: acc?.nameAr || inc.name,
        debit: 0,
        credit: inc.amount,
        notes: `إيراد خدمات طبية - ${booking.bookingNumber}`
      });
    });

    if (jvLines.length >= 2 && grandTotal > 0) {
      addJournalEntry({
        companyId,
        entryNumber: `JV-HC-${Date.now().toString().slice(-5)}`,
        date: booking.bookingDate || today,
        postingDate: booking.bookingDate || today,
        lines: jvLines,
        totalDebit: grandTotal,
        totalCredit: grandTotal,
        status: 'submitted',
        reference: invNumber,
        remarks: `قيد فاتورة حجز استقبال ${booking.bookingNumber} - المريض ${booking.patientName}`
      });
    }

    const paymentHistory: ReceptionBookingPaymentRecord[] = [];
    if (collected > 0 && cashAccountId) {
      const payNo = `REC-HC-${Date.now().toString().slice(-5)}`;
      const pe = addPaymentEntry(
        {
          companyId,
          paymentNumber: payNo,
          type: 'receive',
          partyType: 'client',
          partyId: booking.customerId,
          partyName: booking.patientName,
          amount: collected,
          date: today,
          modeOfPayment: modeOfPayment || 'نقداً (خزينة الكاش)',
          bankOrCashAccountId: cashAccountId,
          referenceNumber: invNumber,
          remarks: `تحصيل حجز استقبال ${booking.bookingNumber}`,
          status: 'confirmed'
        },
        { skipPartySync: true }
      );
      paymentHistory.push({
        id: `rbph-${Date.now()}`,
        postingDate: today,
        voucherType: 'Sales Invoice',
        voucherNo: invNumber,
        voucherId: pe.id,
        modeOfPayment: modeOfPayment || 'نقداً (خزينة الكاش)',
        cashAccountId,
        cashAccountName: cashAccountName || cashAcc?.nameAr || '',
        amount: collected,
        notes: 'تحصيل فوري عند إصدار الفاتورة',
        createdByUserId: booking.createdByUserId || currentUser?.id,
        createdByName: booking.createdByName || currentUser?.name || currentUser?.username || 'Administrator',
        createdAt: new Date().toISOString()
      });
    }

    return { invoiceId: invId, invoiceNumber: invNumber, paymentHistory };
  };

  const createReceptionBooking: ErpContextType['createReceptionBooking'] = data => {
    const companyId = activeCompany.id;
    if (!data.practitionerId) {
      return { ok: false, error: 'الطبيب مطلوب في كل حجز استقبال.' };
    }
    if (!data.services || data.services.length === 0) {
      return { ok: false, error: 'يجب إضافة خدمة واحدة على الأقل.' };
    }
    const invalidService = data.services.find(s => !s.incomeAccountId);
    if (invalidService) {
      return { ok: false, error: `الخدمة "${invalidService.appointmentTypeName}" لا تحتوي على حساب إيراد محدد.` };
    }

    const paidInit = Math.max(0, Number(data.initialPaymentAmount || 0));
    if (paidInit > data.total + 0.005) {
      return { ok: false, error: 'المبلغ المدفوع لا يمكن أن يتجاوز إجمالي الحجز.' };
    }
    if (paidInit > 0 && (!data.modeOfPayment || !data.cashAccountId)) {
      return {
        ok: false,
        error: 'يجب تحديد طريقة الدفع وحساب الخزنة / البنك الافتراضي في إعدادات المستخدم قبل تسجيل أي تحصيل.'
      };
    }

    // Daily queue number per (company, date, practitioner) among non-cancelled bookings
    const sameDayPractitionerBookings = allReceptionBookings.filter(
      b =>
        (b.companyId || 'comp-1') === companyId &&
        b.bookingDate === data.bookingDate &&
        b.practitionerId === data.practitionerId &&
        b.status !== 'Cancelled'
    );
    const maxQueue = sameDayPractitionerBookings.reduce((max, b) => Math.max(max, b.queueNumber || 0), 0);
    const queueNumber = maxQueue + 1;

    const year = (data.bookingDate || new Date().toISOString().split('T')[0]).slice(0, 4);
    const seq =
      allReceptionBookings.filter(b => (b.companyId || 'comp-1') === companyId).length + 1;
    const bookingNumber = `REC-APP-${year}-${String(seq).padStart(5, '0')}`;
    const bookingId = 'rb-' + Date.now().toString().slice(-6);

    const status: ReceptionBooking['status'] =
      paidInit <= 0 ? 'Unpaid' : paidInit >= data.total ? 'Paid' : 'Partly Paid';

    const draftBooking: ReceptionBooking = {
      ...data,
      createdByUserId: data.createdByUserId || currentUser?.id,
      createdByName: data.createdByName || currentUser?.name || currentUser?.username || 'Administrator',
      companyId,
      id: bookingId,
      bookingNumber,
      queueNumber,
      status,
      paidAmount: paidInit,
      outstandingAmount: Math.max(0, data.total - paidInit),
      invoiced: true,
      paymentHistory: [],
      createdAt: new Date().toISOString()
    };

    const { invoiceId, invoiceNumber, paymentHistory } = createBookingSalesInvoiceAndLedger(
      draftBooking,
      paidInit,
      data.modeOfPayment,
      data.cashAccountId,
      data.cashAccountName
    );

    const finalBooking: ReceptionBooking = {
      ...draftBooking,
      refSalesInvoiceId: invoiceId,
      refSalesInvoiceNumber: invoiceNumber,
      paymentHistory
    };

    setAllReceptionBookings(prev => [finalBooking, ...prev]);
    addLog(
      'حجز استقبال جديد',
      `${finalBooking.bookingNumber} - ${finalBooking.patientName} (دور #${queueNumber})`,
      'healthcare',
      companyId
    );
    return { ok: true, booking: finalBooking };
  };

  const collectReceptionPayment: ErpContextType['collectReceptionPayment'] = (bookingId, payment) => {
    const booking = allReceptionBookings.find(b => b.id === bookingId);
    if (!booking) return { ok: false, error: 'الحجز غير موجود.' };
    if (booking.status === 'Cancelled') return { ok: false, error: 'لا يمكن تسجيل دفعة على حجز ملغي.' };
    const amount = Number(payment.amount) || 0;
    if (amount <= 0) return { ok: false, error: 'يجب أن يكون مبلغ الدفعة أكبر من صفر.' };
    if (amount > booking.outstandingAmount + 0.005) {
      return { ok: false, error: 'المبلغ المدفوع لا يمكن أن يتجاوز المبلغ المتبقي.' };
    }
    if (!payment.modeOfPayment || !payment.cashAccountId) {
      return { ok: false, error: 'طريقة الدفع وحساب الخزنة / البنك مطلوبان.' };
    }

    const companyId = booking.companyId || activeCompany.id;
    const today = new Date().toISOString().split('T')[0];
    const cashAcc = allChartOfAccounts.find(a => a.id === payment.cashAccountId);
    const arAcc = getReceivableAccountForCompany(companyId);

    const peNo = `PE-HC-${Date.now().toString().slice(-5)}`;
    const pe = addPaymentEntry(
      {
        companyId,
        paymentNumber: peNo,
        type: 'receive',
        partyType: 'client',
        partyId: booking.customerId,
        partyName: booking.patientName,
        amount,
        date: today,
        modeOfPayment: payment.modeOfPayment,
        bankOrCashAccountId: payment.cashAccountId,
        referenceNumber: booking.refSalesInvoiceNumber,
        remarks: `سداد متبقي حجز ${booking.bookingNumber}`,
        status: 'confirmed'
      },
      { skipPartySync: true }
    );

    if (cashAcc && arAcc) {
      addJournalEntry({
        companyId,
        entryNumber: `JV-HC-PAY-${Date.now().toString().slice(-4)}`,
        date: today,
        postingDate: today,
        lines: [
          {
            id: `hc-pay-dr-${Date.now()}`,
            accountId: cashAcc.id,
            accountCode: cashAcc.code,
            accountName: cashAcc.nameAr,
            debit: amount,
            credit: 0,
            notes: `تحصيل حجز ${booking.bookingNumber}`
          },
          {
            id: `hc-pay-cr-${Date.now()}`,
            accountId: arAcc.id,
            accountCode: arAcc.code,
            accountName: arAcc.nameAr,
            debit: 0,
            credit: amount,
            notes: `سداد ذمة المريض ${booking.patientName}`
          }
        ],
        totalDebit: amount,
        totalCredit: amount,
        status: 'submitted',
        reference: peNo,
        remarks: `سند قبض حجز استقبال ${booking.bookingNumber}`
      });
    }

    const nextPaid = Math.round((booking.paidAmount + amount) * 100) / 100;
    const nextOutstanding = Math.max(0, Math.round((booking.total - nextPaid) * 100) / 100);
    const nextStatus: ReceptionBooking['status'] =
      nextOutstanding <= 0.005 ? 'Paid' : 'Partly Paid';

    if (booking.refSalesInvoiceId) {
      const nextInvoices = allInvoices.map(inv =>
        inv.id === booking.refSalesInvoiceId
          ? {
              ...inv,
              amountPaid: nextPaid,
              status: nextOutstanding <= 0.005 ? ('paid' as const) : ('partial' as const)
            }
          : inv
      );
      setAllInvoices(nextInvoices);
      setAllClients(prev => refreshClientBalances(nextInvoices, prev));
    }

    const newPaymentRecord: ReceptionBookingPaymentRecord = {
      id: `rbph-${Date.now()}`,
      postingDate: today,
      voucherType: 'Payment Entry',
      voucherNo: peNo,
      voucherId: pe.id,
      modeOfPayment: payment.modeOfPayment,
      cashAccountId: payment.cashAccountId,
      cashAccountName: cashAcc?.nameAr || '',
      amount,
      notes: 'تحصيل دفعة إضافية',
      createdByUserId: currentUser?.id,
      createdByName: currentUser?.name || currentUser?.username || 'Administrator',
      createdAt: new Date().toISOString()
    };

    setAllReceptionBookings(prev =>
      prev.map(b =>
        b.id === bookingId
          ? {
              ...b,
              paidAmount: nextPaid,
              outstandingAmount: nextOutstanding,
              status: nextStatus,
              modeOfPayment: payment.modeOfPayment,
              cashAccountId: payment.cashAccountId,
              cashAccountName: cashAcc?.nameAr || b.cashAccountName,
              paymentHistory: [...b.paymentHistory, newPaymentRecord]
            }
          : b
      )
    );

    addLog('تحصيل دفعة حجز طبي', `${booking.bookingNumber} - ${formatCurrency(amount)}`, 'healthcare', companyId);
    return { ok: true };
  };

  const reopenReceptionBookingForAmendment: ErpContextType['reopenReceptionBookingForAmendment'] = bookingId => {
    const booking = allReceptionBookings.find(b => b.id === bookingId);
    if (!booking) return { ok: false, error: 'الحجز غير موجود.' };
    if (booking.status === 'Cancelled') return { ok: false, error: 'لا يمكن تعديل حجز ملغي.' };

    // Cancel old Sales Invoice cleanly while preserving collected payments snapshot
    if (booking.refSalesInvoiceId) {
      const nextInvoices = allInvoices.map(inv =>
        inv.id === booking.refSalesInvoiceId ? { ...inv, status: 'cancelled' as const } : inv
      );
      setAllInvoices(nextInvoices);
      setAllClients(prev => refreshClientBalances(nextInvoices, prev));
    }

    const retainedPaid = booking.paidAmount;
    const nextStatus: ReceptionBooking['status'] =
      retainedPaid <= 0 ? 'Unpaid' : retainedPaid >= booking.total ? 'Paid' : 'Partly Paid';

    setAllReceptionBookings(prev =>
      prev.map(b =>
        b.id === bookingId
          ? {
              ...b,
              invoiced: false,
              status: nextStatus,
              amendmentOriginalPaidAmount: retainedPaid,
              amendmentRefundAmount: 0,
              refSalesInvoiceId: undefined,
              refSalesInvoiceNumber: undefined
            }
          : b
      )
    );
    addLog('فتح حجز استقبال للتعديل', `${booking.bookingNumber} (المدفوع المحتفظ به: ${retainedPaid})`, 'healthcare');
    return { ok: true };
  };

  const saveAmendedReceptionBooking: ErpContextType['saveAmendedReceptionBooking'] = (bookingId, updated) => {
    const existing = allReceptionBookings.find(b => b.id === bookingId);
    if (!existing) return { ok: false, error: 'الحجز غير موجود.' };
    if (existing.status === 'Cancelled') return { ok: false, error: 'لا يمكن تعديل حجز ملغي.' };

    const originalPaid = Number(existing.amendmentOriginalPaidAmount ?? existing.paidAmount) || 0;
    const retainedPaid = Math.min(originalPaid, updated.total);
    const refundDiff = Math.max(0, originalPaid - updated.total);
    const outstanding = Math.max(0, updated.total - retainedPaid);
    const status: ReceptionBooking['status'] =
      retainedPaid <= 0 ? 'Unpaid' : outstanding > 0.005 ? 'Partly Paid' : 'Paid';

    const mergedBooking: ReceptionBooking = {
      ...existing,
      ...updated,
      bookingNumber: existing.bookingNumber,
      paidAmount: retainedPaid,
      outstandingAmount: outstanding,
      amendmentOriginalPaidAmount: 0,
      amendmentRefundAmount: refundDiff,
      status,
      invoiced: true
    };

    const { invoiceId, invoiceNumber } = createBookingSalesInvoiceAndLedger(
      mergedBooking,
      retainedPaid,
      existing.modeOfPayment,
      existing.cashAccountId,
      existing.cashAccountName
    );

    const saved: ReceptionBooking = {
      ...mergedBooking,
      refSalesInvoiceId: invoiceId,
      refSalesInvoiceNumber: invoiceNumber
    };

    setAllReceptionBookings(prev => prev.map(b => (b.id === bookingId ? saved : b)));
    addLog('حفظ تعديل حجز استقبال', `${saved.bookingNumber} -> ${invoiceNumber}`, 'healthcare');
    return { ok: true, booking: saved };
  };

  const cancelReceptionBooking: ErpContextType['cancelReceptionBooking'] = (bookingId, reason) => {
    const booking = allReceptionBookings.find(b => b.id === bookingId);
    if (!booking) return { ok: false, error: 'الحجز غير موجود.' };
    if (booking.status === 'Cancelled') return { ok: true };
    const cleanReason = reason.trim();
    if (!cleanReason) return { ok: false, error: 'سبب الإلغاء مطلوب.' };

    const companyId = booking.companyId || activeCompany.id;
    const today = new Date().toISOString().split('T')[0];
    const paidBeforeCancel = booking.paidAmount;
    let returnInvNumber: string | undefined;

    if (booking.refSalesInvoiceId) {
      if (paidBeforeCancel > 0.005 && booking.bookingDate !== today) {
        // Later-day cancellation: post a return credit note / refund entry dated today
        const retCount =
          allInvoices.filter(i => (i.companyId || 'comp-1') === companyId && i.number.startsWith('RET-HC-'))
            .length + 1;
        returnInvNumber = `RET-HC-${String(retCount).padStart(4, '0')}`;
        const refundCashAccId =
          booking.cashAccountId ||
          getUserReceptionConfig(currentUser?.id)?.defaultCashAccountId ||
          getDefaultCompanyBankAccountId();
        const cashAcc = allChartOfAccounts.find(a => a.id === refundCashAccId);
        const arAcc = getReceivableAccountForCompany(companyId);

        addPaymentEntry(
          {
            companyId,
            paymentNumber: returnInvNumber,
            type: 'pay',
            partyType: 'client',
            partyId: booking.customerId,
            partyName: booking.patientName,
            amount: paidBeforeCancel,
            date: today,
            modeOfPayment: booking.modeOfPayment || 'نقداً (خزينة الكاش)',
            bankOrCashAccountId: refundCashAccId,
            referenceNumber: booking.refSalesInvoiceNumber,
            remarks: `مرتجع إلغاء حجز ${booking.bookingNumber}: ${cleanReason}`,
            status: 'confirmed'
          },
          { skipPartySync: true }
        );

        if (cashAcc && arAcc) {
          addJournalEntry({
            companyId,
            entryNumber: `JV-HC-RET-${Date.now().toString().slice(-4)}`,
            date: today,
            postingDate: today,
            lines: [
              {
                id: `hc-ret-dr-${Date.now()}`,
                accountId: arAcc.id,
                accountCode: arAcc.code,
                accountName: arAcc.nameAr,
                debit: paidBeforeCancel,
                credit: 0,
                notes: `مرتجع حجز ${booking.bookingNumber}`
              },
              {
                id: `hc-ret-cr-${Date.now()}`,
                accountId: cashAcc.id,
                accountCode: cashAcc.code,
                accountName: cashAcc.nameAr,
                debit: 0,
                credit: paidBeforeCancel,
                notes: `رد نقدية للمريض ${booking.patientName}`
              }
            ],
            totalDebit: paidBeforeCancel,
            totalCredit: paidBeforeCancel,
            status: 'submitted',
            reference: returnInvNumber,
            remarks: `قيد مرتجع حجز استقبال ${booking.bookingNumber}: ${cleanReason}`
          });
        }
      } else {
        // Same-day cancellation: reverse/cancel source invoice & payment entries
        const nextInvoices = allInvoices.map(inv =>
          inv.id === booking.refSalesInvoiceId ? { ...inv, status: 'cancelled' as const, amountPaid: 0 } : inv
        );
        setAllInvoices(nextInvoices);
        setAllClients(prev => refreshClientBalances(nextInvoices, prev));
        const voucherIds = new Set(booking.paymentHistory.map(p => p.voucherId).filter(Boolean));
        if (voucherIds.size > 0) {
          setAllPaymentEntries(prev =>
            prev.map(pe => (voucherIds.has(pe.id) ? { ...pe, status: 'cancelled' as const } : pe))
          );
        }
      }
    }

    setAllReceptionBookings(prev =>
      prev.map(b =>
        b.id === bookingId
          ? {
              ...b,
              status: 'Cancelled',
              invoiced: false,
              paidAmount: 0,
              outstandingAmount: 0,
              cancelledPaidAmount: paidBeforeCancel,
              cancelledAt: new Date().toISOString(),
              cancelledByName: currentUser?.name || 'Administrator',
              cancellationReason: cleanReason,
              returnSalesInvoiceNumber: returnInvNumber || b.refSalesInvoiceNumber
            }
          : b
      )
    );

    addLog('إلغاء حجز استقبال ومرتجع', `${booking.bookingNumber} - ${cleanReason}`, 'healthcare', companyId);
    return { ok: true };
  };

  const refundReceptionBookingPayment: ErpContextType['refundReceptionBookingPayment'] = (
    bookingId,
    amount,
    reason
  ) => {
    const booking = allReceptionBookings.find(b => b.id === bookingId);
    if (!booking) return { ok: false, error: 'الحجز غير موجود.' };
    if (booking.status === 'Cancelled') return { ok: false, error: 'الحجز ملغي بالفعل.' };
    const cleanReason = reason.trim();
    if (!cleanReason) return { ok: false, error: 'سبب المرتجع مطلوب.' };
    const refundAmt = Number(amount) || 0;
    if (refundAmt <= 0 || refundAmt > booking.paidAmount + 0.005) {
      return { ok: false, error: 'أدخل مبلغاً أكبر من صفر ولا يتجاوز المبلغ المدفوع.' };
    }

    const companyId = booking.companyId || activeCompany.id;
    const today = new Date().toISOString().split('T')[0];
    const refundCashAccId =
      booking.cashAccountId ||
      getUserReceptionConfig(currentUser?.id)?.defaultCashAccountId ||
      getDefaultCompanyBankAccountId();
    const cashAcc = allChartOfAccounts.find(a => a.id === refundCashAccId);
    const arAcc = getReceivableAccountForCompany(companyId);

    const refVoucherNo = `JV-REF-HC-${Date.now().toString().slice(-4)}`;
    if (cashAcc && arAcc) {
      addJournalEntry({
        companyId,
        entryNumber: refVoucherNo,
        date: today,
        postingDate: today,
        lines: [
          {
            id: `hc-pref-dr-${Date.now()}`,
            accountId: arAcc.id,
            accountCode: arAcc.code,
            accountName: arAcc.nameAr,
            debit: refundAmt,
            credit: 0,
            notes: `مرتجع دفعة مع بقاء الخدمة - ${booking.bookingNumber}`
          },
          {
            id: `hc-pref-cr-${Date.now()}`,
            accountId: cashAcc.id,
            accountCode: cashAcc.code,
            accountName: cashAcc.nameAr,
            debit: 0,
            credit: refundAmt,
            notes: `رد مبلغ للمريض ${booking.patientName}`
          }
        ],
        totalDebit: refundAmt,
        totalCredit: refundAmt,
        status: 'submitted',
        reference: booking.refSalesInvoiceNumber,
        remarks: `[Reception Booking Refund: ${booking.bookingNumber}] ${cleanReason}`
      });
    }

    const pe = addPaymentEntry(
      {
        companyId,
        paymentNumber: `REF-HC-${Date.now().toString().slice(-4)}`,
        type: 'pay',
        partyType: 'client',
        partyId: booking.customerId,
        partyName: booking.patientName,
        amount: refundAmt,
        date: today,
        modeOfPayment: booking.modeOfPayment || 'نقداً (خزينة الكاش)',
        bankOrCashAccountId: refundCashAccId,
        referenceNumber: booking.refSalesInvoiceNumber,
        remarks: `[مرتجع دفعة حجز ${booking.bookingNumber}] ${cleanReason}`,
        status: 'confirmed'
      },
      { skipPartySync: true }
    );

    const nextPaid = Math.max(0, Math.round((booking.paidAmount - refundAmt) * 100) / 100);
    const nextOutstanding = Math.max(0, Math.round((booking.total - nextPaid) * 100) / 100);
    const nextStatus: ReceptionBooking['status'] =
      nextPaid <= 0 ? 'Unpaid' : nextOutstanding > 0.005 ? 'Partly Paid' : 'Paid';

    if (booking.refSalesInvoiceId) {
      const nextInvoices = allInvoices.map(inv =>
        inv.id === booking.refSalesInvoiceId
          ? {
              ...inv,
              amountPaid: nextPaid,
              status: nextPaid <= 0 ? ('submitted' as const) : nextOutstanding > 0.005 ? ('partial' as const) : ('paid' as const)
            }
          : inv
      );
      setAllInvoices(nextInvoices);
      setAllClients(prev => refreshClientBalances(nextInvoices, prev));
    }

    const refundHistoryEntry: ReceptionBookingPaymentRecord = {
      id: `rbph-ref-${Date.now()}`,
      postingDate: today,
      voucherType: 'Journal Entry',
      voucherNo: refVoucherNo,
      voucherId: pe.id,
      modeOfPayment: 'مرتجع',
      cashAccountId: refundCashAccId,
      cashAccountName: cashAcc?.nameAr || '',
      amount: -refundAmt,
      notes: cleanReason,
      createdByUserId: currentUser?.id,
      createdByName: currentUser?.name || currentUser?.username || 'Administrator',
      createdAt: new Date().toISOString()
    };

    setAllReceptionBookings(prev =>
      prev.map(b =>
        b.id === bookingId
          ? {
              ...b,
              paidAmount: nextPaid,
              outstandingAmount: nextOutstanding,
              status: nextStatus,
              paymentHistory: [...b.paymentHistory, refundHistoryEntry]
            }
          : b
      )
    );

    addLog(
      'مرتجع دفعة مع بقاء الخدمة',
      `${booking.bookingNumber} - ${formatCurrency(refundAmt)} (${cleanReason})`,
      'healthcare',
      companyId
    );
    return { ok: true };
  };

  const deleteReceptionBooking = (bookingId: string) => {
    setAllReceptionBookings(prev => prev.filter(b => b.id !== bookingId));
  };

  const getUserReceptionConfig = (userId?: string): HealthcareUserReceptionConfig | undefined => {
    const uid = userId || currentUser?.id;
    if (!uid) return undefined;
    return allUserReceptionConfigs.find(
      c => c.userId === uid && (!c.companyId || c.companyId === activeCompany.id)
    );
  };

  const saveUserReceptionConfig = (config: Omit<HealthcareUserReceptionConfig, 'id'>) => {
    const compId = config.companyId || activeCompany.id;
    const id = `${config.userId}-${compId}`;
    setAllUserReceptionConfigs(prev => {
      const exists = prev.some(c => c.userId === config.userId && (c.companyId || 'comp-1') === compId);
      if (exists) {
        return prev.map(c =>
          c.userId === config.userId && (c.companyId || 'comp-1') === compId
            ? { ...c, ...config, companyId: compId }
            : c
        );
      }
      return [...prev, { ...config, id, companyId: compId }];
    });
    addLog('تحديث إعدادات الاستقبال للمستخدم', config.userId, 'healthcare', compId);
  };

  const seedHealthcareDemoData = () => {
    const companyId = activeCompany.id;
    const stamp = Date.now().toString().slice(-4);
    const invDef = allChartOfAccounts.find(
      a => (a.companyId || 'comp-1') === companyId && a.rootType === 'Income' && !a.isGroup
    );
    const cashDef = allChartOfAccounts.find(
      a => (a.companyId || 'comp-1') === companyId && !a.isGroup && (a.code === '1110' || a.rootType === 'Asset')
    );

    // Ensure billing items exist in inventory
    const existingItemIds = new Set(allInventory.map(i => i.id));
    const missingItems = sampleHealthcareBillingItems
      .filter(it => !existingItemIds.has(`${companyId}-${it.id}`) && !existingItemIds.has(it.id))
      .map(it => ({ ...it, id: companyId === 'comp-1' ? it.id : `${companyId}-${it.id}`, companyId }));
    if (missingItems.length > 0) {
      setAllInventory(prev => [...prev, ...missingItems]);
    }

    if (medicalDepartments.length === 0) {
      setAllMedicalDepartments(prev => [
        ...prev,
        ...sampleMedicalDepartments.map(d => ({ ...d, id: `${companyId}-${d.id}-${stamp}`, companyId }))
      ]);
    }
    if (healthcareServiceUnits.length === 0) {
      setAllHealthcareServiceUnits(prev => [
        ...prev,
        ...sampleHealthcareServiceUnits.map(u => ({ ...u, id: `${companyId}-${u.id}-${stamp}`, companyId }))
      ]);
    }
    if (appointmentTypes.length === 0) {
      setAllAppointmentTypes(prev => [
        ...prev,
        ...sampleAppointmentTypes.map(a => ({
          ...a,
          id: `${companyId}-${a.id}-${stamp}`,
          companyId,
          serviceItems: a.serviceItems.map(si => ({
            ...si,
            incomeAccountId: invDef?.id || si.incomeAccountId,
            incomeAccountName: invDef?.nameAr || si.incomeAccountName
          }))
        }))
      ]);
    }
    if (healthcarePractitioners.length === 0) {
      setAllHealthcarePractitioners(prev => [
        ...prev,
        ...sampleHealthcarePractitioners.map(p => ({ ...p, id: `${companyId}-${p.id}-${stamp}`, companyId }))
      ]);
    }
    if (patients.length === 0) {
      samplePatients.forEach(p => {
        const c = addClient({
          name: p.patientName,
          companyName: `${p.patientName} (مريض)`,
          email: '',
          phone: p.mobile,
          address: p.fullAddress,
          city: p.locality,
          taxNumber: '',
          creditLimit: 20000,
          paymentTerms: 'سداد فوري'
        });
        setAllPatients(prev => [
          ...prev,
          { ...p, id: `${companyId}-${p.id}-${stamp}`, companyId, customerId: c.id }
        ]);
      });
    }
    if (currentUser?.id && !getUserReceptionConfig(currentUser.id) && cashDef) {
      saveUserReceptionConfig({
        userId: currentUser.id,
        companyId,
        defaultModeOfPayment: 'نقداً (خزينة الكاش)',
        defaultCashAccountId: cashDef.id,
        laboratoryServiceUnitId: ''
      });
    }
  };

  // ----------------------------------------------------
  // USERS & ACCESS CONTROL (المستخدمون والصلاحيات)
  // ----------------------------------------------------
  const addUser = (data: Omit<ErpUser, 'id' | 'createdAt'>): ErpUser | null => {
    if (!isSystemAdministrator(currentUser) && data.username?.trim().toLowerCase() === 'administrator') {
      return null;
    }
    const newUser: ErpUser = {
      ...data,
      password: data.password ? hashPassword(data.password) : '',
      id: 'usr-' + Date.now().toString().slice(-5),
      createdAt: new Date().toISOString()
    };
    setUsers(prev => [newUser, ...prev]);
    addLog('إضافة مستخدم جديد للنظام', `${newUser.name} (${newUser.username})`, 'user');
    return newUser;
  };

  const updateUser = (id: string, updated: Partial<ErpUser>) => {
    const existingTarget = users.find(u => u.id === id);
    if (!existingTarget) return;
    if (
      !isSystemAdministrator(currentUser) &&
      (isSystemAdministrator(existingTarget) || updated.username?.trim().toLowerCase() === 'administrator')
    ) {
      return;
    }
    const safeUpdated = isSystemAdministrator(existingTarget)
      ? { ...updated, role: 'super_admin' as UserRole, username: existingTarget.username }
      : updated;
    const normalizedUpdate: Partial<ErpUser> = {
      ...safeUpdated,
      ...(safeUpdated.password !== undefined
        ? safeUpdated.password.trim()
          ? { password: hashPassword(safeUpdated.password.trim()) }
          : {}
        : {})
    };
    if (normalizedUpdate.password === '') {
      delete normalizedUpdate.password;
    }
    setUsers(prev => prev.map(u => (u.id === id ? { ...u, ...normalizedUpdate } : u)));
    const { password: _omitPass, ...safeForSession } = normalizedUpdate;
    setCurrentUser(prev => (prev.id === id ? sanitizeUserForSession({ ...prev, ...safeForSession }) : prev));
    if (!isSystemAdministrator(existingTarget)) {
      addLog('تحديث بيانات مستخدم', `مستخدم: ${existingTarget.name}`, 'user');
    }
  };

  const deleteUser = (id: string) => {
    const existingTarget = users.find(u => u.id === id);
    if (!existingTarget || isSystemAdministrator(existingTarget)) {
      return;
    }
    setUsers(prev => prev.filter(u => u.id !== id));
    addLog('حذف مستخدم من النظام', `المستخدم: ${existingTarget.name}`, 'user');
  };

  const addRole: ErpContextType['addRole'] = (data) => {
    const baseSlug = (data.role || data.nameEn || data.nameAr || 'custom_role')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || `role_${Date.now()}`;
    let uniqueRoleKey = baseSlug;
    let suffix = 2;
    while (roles.some(r => r.role === uniqueRoleKey)) {
      uniqueRoleKey = `${baseSlug}_${suffix++}`;
    }

    const clonedBase = data.baseRoleToClone
      ? roles.find(r => r.role === data.baseRoleToClone)?.permissions
      : undefined;
    const moduleKeys = Object.keys(sampleRoles[0]?.permissions || {});
    const basePermissions: Record<string, UserPermission> = {};
    moduleKeys.forEach(modKey => {
      const src = data.permissions?.[modKey] || clonedBase?.[modKey];
      basePermissions[modKey] = src
        ? {
            view: Boolean(src.view),
            create: Boolean(src.create),
            edit: Boolean(src.edit),
            delete: Boolean(src.delete),
            post: Boolean(src.post),
            reports: src.reports !== undefined ? Boolean(src.reports) : Boolean(src.view),
            settings: src.settings !== undefined ? Boolean(src.settings) : Boolean(src.edit)
          }
        : { view: false, create: false, edit: false, delete: false, post: false, reports: false, settings: false };
    });

    const newRole: UserRoleConfig = {
      role: uniqueRoleKey,
      nameAr: data.nameAr.trim(),
      nameEn: data.nameEn.trim() || data.nameAr.trim(),
      descriptionAr: data.descriptionAr.trim(),
      descriptionEn: data.descriptionEn.trim() || data.descriptionAr.trim(),
      badgeColor: data.badgeColor || 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800',
      isSystem: false,
      permissions: basePermissions
    };

    setRoles(prev => [...prev, newRole]);
    addLog('إضافة دور وظيفي جديد', `${newRole.nameAr} (${newRole.role})`, 'user');
    return newRole;
  };

  const updateRole: ErpContextType['updateRole'] = (roleKey, updated) => {
    setRoles(prev =>
      prev.map(r => (r.role === roleKey ? { ...r, ...updated, role: r.role } : r))
    );
    addLog('تحديث بيانات الدور الوظيفي', `الدور: ${roleKey}`, 'user');
  };

  const deleteRole: ErpContextType['deleteRole'] = (roleKey) => {
    const target = roles.find(r => r.role === roleKey);
    const isBuiltIn = sampleRoles.some(sr => sr.role === roleKey);
    if (!target || target.isSystem || isBuiltIn) {
      return false;
    }
    if (users.some(u => u.role === roleKey)) {
      return false;
    }
    setRoles(prev => prev.filter(r => r.role !== roleKey));
    addLog('حذف دور وظيفي مخصص', `${target.nameAr} (${roleKey})`, 'user');
    return true;
  };

  const updateRolePermissions = (role: UserRole, permissions: Record<string, UserPermission>) => {
    setRoles(prev => prev.map(r => (r.role === role ? { ...r, permissions } : r)));
    addLog('تحديث صلاحيات الدور الوظيفي', `الدور: ${role}`, 'user');
  };

  const resetRolePermissions = (role?: UserRole) => {
    if (!role) {
      setRoles(prev => {
        const customRoles = prev.filter(
          r => !sampleRoles.some(sr => sr.role === r.role) && !r.isSystem
        );
        return [...sampleRoles, ...customRoles];
      });
      addLog('استعادة الصلاحيات الافتراضية لجميع الأدوار', '', 'user');
      return;
    }
    const defaultRole = sampleRoles.find(r => r.role === role);
    if (!defaultRole) return;
    setRoles(prev => prev.map(r => (r.role === role ? defaultRole : r)));
    addLog('استعادة الصلاحيات الافتراضية للدور', `الدور: ${role}`, 'user');
  };

  const finalizeAuthenticatedLogin = (
    matched: ErpUser,
    targetCompanyId: string,
    rawPasswordForMigration?: string,
    otpChannelUsed?: MessagingChannel
  ): ErpUser => {
    const nowLabel = new Date().toLocaleTimeString(language === 'ar' ? 'ar-EG' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
    const loginTimestamp = language === 'ar' ? `اليوم، ${nowLabel}` : `Today, ${nowLabel}`;
    const storedPasswordHash =
      rawPasswordForMigration && !isHashedPassword(matched.password)
        ? hashPassword(rawPasswordForMigration)
        : matched.password;
    const updatedUser: ErpUser = { ...matched, password: storedPasswordHash, lastLogin: loginTimestamp };
    const safeSessionUser = sanitizeUserForSession(updatedUser);

    setUsers(prev => prev.map(u => (u.id === matched.id ? updatedUser : u)));
    setCurrentUser(safeSessionUser);
    setActiveCompanyId(targetCompanyId);
    setSelectedUserProfileId(null);
    setActiveTabState(layoutMode === 'icons' ? 'apps' : 'dashboard');
    setIsAuthenticated(true);
    if (targetCompanyId) {
      addLog(
        otpChannelUsed ? `تسجيل دخول للنظام (OTP عبر ${otpChannelUsed.toUpperCase()})` : 'تسجيل دخول للنظام',
        `${safeSessionUser.name} (@${safeSessionUser.username})`,
        'user',
        targetCompanyId
      );
    }
    return safeSessionUser;
  };

  const login: ErpContextType['login'] = (identifier, password, options) => {
    const mode = options?.mode || 'auto';
    const rawTrimmed = identifier.trim();
    const cleanId = rawTrimmed.toLowerCase();
    if (!cleanId || !password) {
      return {
        success: false,
        error:
          mode === 'phone'
            ? language === 'ar'
              ? 'يرجى إدخال رقم التليفون وكلمة المرور'
              : 'Please enter phone number and password'
            : language === 'ar'
            ? 'يرجى إدخال البريد الإلكتروني أو اسم المستخدم وكلمة المرور'
            : 'Please enter email/username and password'
      };
    }

    const allowPhone = waPilotSettings.otpConfig?.allowPhoneLogin !== false;
    const defaultCC = waPilotSettings.defaultCountryCode || '20';

    const matched = users.find(u => {
      if (mode === 'phone') {
        return allowPhone && Boolean(u.phone) && phoneNumbersMatch(u.phone, rawTrimmed, defaultCC);
      }
      if (u.username.toLowerCase() === cleanId || u.email.toLowerCase() === cleanId) {
        return true;
      }
      if (allowPhone && u.phone && phoneNumbersMatch(u.phone, rawTrimmed, defaultCC)) {
        return true;
      }
      return false;
    });

    if (!matched || !matched.password || !verifyPassword(password, matched.password)) {
      return {
        success: false,
        error:
          mode === 'phone'
            ? language === 'ar'
              ? 'بيانات الدخول غير صحيحة، يرجى التحقق من رقم التليفون وكلمة المرور'
              : 'Invalid phone number or password'
            : language === 'ar'
            ? 'بيانات الدخول غير صحيحة، يرجى التحقق من اسم المستخدم وكلمة المرور'
            : 'Invalid username/email or password'
      };
    }

    if (matched.status !== 'active') {
      return {
        success: false,
        error:
          language === 'ar'
            ? 'هذا الحساب معطل حالياً، يرجى التواصل مع مدير النظام'
            : 'This account is deactivated, please contact an administrator'
      };
    }

    const userCompanies =
      matched.allowedCompanyIds === undefined
        ? companies
        : companies.filter(c => matched.allowedCompanyIds!.includes(c.id));

    if (userCompanies.length === 0 && !(companies.length === 0 && matched.role === 'super_admin')) {
      return {
        success: false,
        error:
          language === 'ar'
            ? 'لم يتم تعيين أي شركة لهذا المستخدم، يرجى مراجعة مدير النظام'
            : 'No companies are assigned to this user account'
      };
    }

    const targetCompanyId =
      companies.length === 0
        ? ''
        : userCompanies.some(c => c.id === activeCompanyId)
        ? activeCompanyId
        : userCompanies[0].id;

    // Administrator ALWAYS logs in directly without OTP
    if (isSystemAdministrator(matched)) {
      const safeSessionUser = finalizeAuthenticatedLogin(matched, targetCompanyId, password);
      return { success: true, user: safeSessionUser };
    }

    // Resolve effective OTP settings (prefer active/target company where OTP is configured & enabled)
    const targetSettings = targetCompanyId
      ? normalizeWaPilotSettings(allWaPilotSettings[targetCompanyId], targetCompanyId)
      : waPilotSettings;
    const effectiveSettings =
      targetSettings.otpConfig?.enabled
        ? targetSettings
        : waPilotSettings.otpConfig?.enabled
        ? waPilotSettings
        : targetSettings;
    const otpCfg = effectiveSettings.otpConfig;

    if (!otpCfg?.enabled) {
      const safeSessionUser = finalizeAuthenticatedLogin(matched, targetCompanyId, password);
      return { success: true, user: safeSessionUser };
    }

    const activeChannel: MessagingChannel =
      otpCfg.channel === 'email' || otpCfg.channel === 'sms' ? otpCfg.channel : 'whatsapp';
    const targetValue =
      activeChannel === 'email' ? (matched.email || '').trim() : (matched.phone || '').trim();

    if (!targetValue) {
      const chLabelAr = activeChannel === 'email' ? 'البريد الإلكتروني' : activeChannel === 'sms' ? 'SMS' : 'واتساب';
      const chLabelEn = activeChannel === 'email' ? 'Email' : activeChannel === 'sms' ? 'SMS' : 'WhatsApp';
      return {
        success: false,
        error:
          language === 'ar'
            ? `تسجيل الدخول يتطلب رمز تحقق (OTP عبر ${chLabelAr})، ولكن لا يوجد ${
                activeChannel === 'email' ? 'بريد إلكتروني' : 'رقم هاتف'
              } مسجل لهذا الحساب. يرجى مراجعة مدير النظام.`
            : `Login requires OTP via ${chLabelEn}, but this account has no ${
                activeChannel === 'email' ? 'email address' : 'phone number'
              } registered.`
      };
    }

    if (!isOtpChannelConfigured(effectiveSettings, activeChannel)) {
      const chLabelAr = activeChannel === 'email' ? 'البريد الإلكتروني' : activeChannel === 'sms' ? 'SMS' : 'واتساب';
      const chLabelEn = activeChannel === 'email' ? 'Email' : activeChannel === 'sms' ? 'SMS' : 'WhatsApp';
      return {
        success: false,
        error:
          language === 'ar'
            ? `التحقق عبر OTP مفعّل بقناة (${chLabelAr}) لكن البوابة غير مهيأة في مركز الرسائل. يرجى مراجعة مدير النظام.`
            : `OTP via ${chLabelEn} is enabled, but the gateway is not configured in Messaging Center.`
      };
    }

    // Store hashed password migration silently if legacy plaintext matched so finalizeAuthenticatedLogin keeps it hashed
    if (!isHashedPassword(matched.password)) {
      const migrated = { ...matched, password: hashPassword(password) };
      setUsers(prev => prev.map(u => (u.id === matched.id ? migrated : u)));
    }

    const targetCompObj = companies.find(c => c.id === targetCompanyId) || activeCompany;
    const companyDisplayName =
      language === 'ar'
        ? targetCompObj.settings.name || targetCompObj.settings.nameEn || 'ERP Click'
        : targetCompObj.settings.nameEn || targetCompObj.settings.name || 'ERP Click';

    return {
      success: false,
      requiresOtp: true,
      pendingOtp: {
        userId: matched.id,
        userName: matched.name,
        targetCompanyId,
        channel: activeChannel,
        target: targetValue,
        maskedTarget: maskOtpTarget(targetValue, activeChannel),
        companyName: companyDisplayName,
        settings: effectiveSettings
      }
    };
  };

  const recordOtpLog: ErpContextType['recordOtpLog'] = params => {
    const cid = activeCompany.id || 'comp-1';
    const newLog: WaPilotMessageLog = {
      id: `otplog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      companyId: cid,
      channel: params.channel,
      provider: params.channel === 'whatsapp' ? getActiveWhatsAppProvider(waPilotSettings) : undefined,
      emailProvider: params.channel === 'email' ? waPilotSettings.emailConfig?.provider : undefined,
      smsProvider: params.channel === 'sms' ? waPilotSettings.smsConfig?.provider : undefined,
      direction: 'Outgoing',
      messageType: 'Text',
      status: params.ok ? 'Sent' : 'Failed',
      messageId: params.messageId,
      phoneNumber: params.channel === 'email' ? '' : params.target,
      recipientEmail: params.channel === 'email' ? params.target : undefined,
      recipientName: params.recipientName,
      text:
        params.purpose === 'test'
          ? 'اختبار إرسال رمز التحقق (OTP) — رمز محمي (****)'
          : 'إرسال رمز التحقق (OTP) لتسجيل الدخول — رمز محمي (****)',
      referenceDocType: 'otp',
      referenceName: params.purpose === 'test' ? 'OTP Test' : 'Login OTP',
      requestUrl: params.requestUrl,
      httpStatusCode: params.httpStatus,
      errorMessage: params.errorMessage,
      retryCount: 0,
      createdAt: new Date().toISOString()
    };
    setAllWaPilotLogs(prev => [newLog, ...prev]);
  };

  const sendLoginOtp: ErpContextType['sendLoginOtp'] = async pendingOtp => {
    const otpCfg = pendingOtp.settings.otpConfig;
    const res = await apiSendOtp(pendingOtp.settings, {
      channel: pendingOtp.channel,
      target: pendingOtp.target,
      recipientName: pendingOtp.userName,
      companyName: pendingOtp.companyName,
      codeLength: otpCfg?.codeLength || 6,
      expiryMinutes: otpCfg?.expiryMinutes || 5,
      maxAttempts: otpCfg?.maxAttempts || 5,
      resendCooldownSeconds: otpCfg?.resendCooldownSeconds || 30,
      emailSubject: otpCfg?.emailSubject,
      messageTemplate: otpCfg?.messageTemplate
    });

    recordOtpLog({
      channel: pendingOtp.channel,
      target: pendingOtp.target,
      recipientName: pendingOtp.userName,
      ok: Boolean(res?.ok),
      messageId: res?.messageId,
      httpStatus: res?.httpStatus,
      requestUrl: res?.requestUrl,
      errorMessage: res?.error,
      purpose: 'login'
    });

    if (!res?.ok) {
      return {
        ok: false,
        retryAfterSeconds: res?.retryAfterSeconds,
        error:
          res?.error ||
          (language === 'ar'
            ? 'تعذر إرسال رمز التحقق (OTP). يرجى التحقق من إعدادات بوابة الإرسال.'
            : 'Failed to send OTP code via configured gateway.')
      };
    }

    return {
      ok: true,
      challengeId: res.challengeId,
      maskedTarget: res.maskedTarget || pendingOtp.maskedTarget,
      expiresInSeconds: res.expiresInSeconds,
      resendCooldownSeconds: res.resendCooldownSeconds
    };
  };

  const verifyLoginOtp: ErpContextType['verifyLoginOtp'] = async (pendingOtp, challengeId, code) => {
    const res = await apiVerifyOtp(challengeId, code);
    if (!res?.ok || !res?.verified) {
      const errorAr = res?.expired
        ? 'انتهت صلاحية رمز التحقق، يرجى طلب رمز جديد.'
        : res?.exhausted
        ? 'تم استنفاد محاولات التحقق المسموحة، يرجى طلب رمز جديد.'
        : typeof res?.attemptsLeft === 'number'
        ? `رمز التحقق غير صحيح (المتبقي ${res.attemptsLeft} محاولات).`
        : 'رمز التحقق غير صحيح.';
      return {
        success: false,
        expired: Boolean(res?.expired),
        attemptsLeft: res?.attemptsLeft,
        exhausted: Boolean(res?.exhausted),
        error: language === 'ar' ? errorAr : res?.error || 'Invalid OTP code.'
      };
    }

    const matched = users.find(u => u.id === pendingOtp.userId);
    if (!matched || matched.status !== 'active') {
      return {
        success: false,
        error: language === 'ar' ? 'الحساب غير متاح أو معطل حالياً.' : 'Account is unavailable or deactivated.'
      };
    }

    const safeSessionUser = finalizeAuthenticatedLogin(
      matched,
      pendingOtp.targetCompanyId,
      undefined,
      pendingOtp.channel
    );
    return { success: true, user: safeSessionUser };
  };

  const logout = () => {
    if (activeCompany.id) {
      addLog('تسجيل خروج من النظام', `${currentUser.name} (@${currentUser.username})`, 'user');
    }
    setSelectedUserProfileId(null);
    setIsAuthenticated(false);
  };

  // ----------------------------------------------------
  // BUILD STUDIO & CUSTOMIZATION ACTIONS
  // ----------------------------------------------------
  const openPrintFormatEditor = (docType?: PrintFormatDocType, formatId?: string) => {
    if (!hasPermission('build', 'view')) return;
    setBuildSubTab('print_formats');
    setActiveTab('build');
    if (formatId) {
      setFocusedPrintFormatId(formatId);
    } else if (docType) {
      const def =
        printFormats.find(pf => pf.docType === docType && pf.isDefault) ||
        printFormats.find(pf => pf.docType === docType);
      setFocusedPrintFormatId(def?.id || null);
    }
  };

  const addPrintFormat: ErpContextType['addPrintFormat'] = pf => {
    const newFormat: PrintFormat = {
      ...pf,
      id: 'pf-' + Date.now() + '-' + Math.floor(Math.random() * 100),
      companyId: activeCompany.id,
      createdAt: new Date().toISOString()
    };
    setAllPrintFormats(prev => {
      const base = newFormat.isDefault
        ? prev.map(item =>
            (item.companyId || 'comp-1') === activeCompany.id && item.docType === newFormat.docType
              ? { ...item, isDefault: false }
              : item
          )
        : prev;
      return [newFormat, ...base];
    });
    addLog('إضافة نموذج طباعة مخصص', newFormat.nameAr || newFormat.nameEn, 'build');
    return newFormat;
  };

  const updatePrintFormat: ErpContextType['updatePrintFormat'] = (id, updated) => {
    setAllPrintFormats(prev => {
      const target = prev.find(p => p.id === id);
      if (!target) return prev;
      const targetComp = target.companyId || 'comp-1';
      return prev.map(p => {
        if (p.id === id) {
          return { ...p, ...updated, updatedAt: new Date().toISOString() };
        }
        if (updated.isDefault && (p.companyId || 'comp-1') === targetComp && p.docType === target.docType) {
          return { ...p, isDefault: false };
        }
        return p;
      });
    });
    addLog('تحديث نموذج طباعة', updated.nameAr || id, 'build');
  };

  const duplicatePrintFormat: ErpContextType['duplicatePrintFormat'] = (id, customNameAr, customNameEn) => {
    const source = allPrintFormats.find(p => p.id === id);
    if (!source) return undefined;
    const copy: PrintFormat = {
      ...source,
      id: 'pf-' + Date.now() + '-' + Math.floor(Math.random() * 100),
      companyId: activeCompany.id,
      isSystem: false,
      isDefault: false,
      nameAr: customNameAr || `${source.nameAr} (نسخة)`,
      nameEn: customNameEn || `${source.nameEn} (Copy)`,
      createdAt: new Date().toISOString(),
      updatedAt: undefined
    };
    setAllPrintFormats(prev => [copy, ...prev]);
    addLog('نسخ نموذج طباعة', copy.nameAr, 'build');
    return copy;
  };

  const deletePrintFormat: ErpContextType['deletePrintFormat'] = id => {
    const target = allPrintFormats.find(p => p.id === id);
    if (!target || target.isSystem) return false;
    setAllPrintFormats(prev => {
      const remaining = prev.filter(p => p.id !== id);
      if (target.isDefault) {
        const compId = target.companyId || 'comp-1';
        const fallback = remaining.find(
          p => (p.companyId || 'comp-1') === compId && p.docType === target.docType
        );
        if (fallback) {
          return remaining.map(p => (p.id === fallback.id ? { ...p, isDefault: true } : p));
        }
      }
      return remaining;
    });
    addLog('حذف نموذج طباعة مخصص', target.nameAr, 'build');
    return true;
  };

  const setDefaultPrintFormat: ErpContextType['setDefaultPrintFormat'] = id => {
    const target = allPrintFormats.find(p => p.id === id);
    if (!target) return;
    const targetComp = target.companyId || 'comp-1';
    setAllPrintFormats(prev =>
      prev.map(p =>
        (p.companyId || 'comp-1') === targetComp && p.docType === target.docType
          ? { ...p, isDefault: p.id === id }
          : p
      )
    );
    addLog('تعيين نموذج الطباعة الافتراضي', target.nameAr, 'build');
  };

  const getDefaultPrintFormat: ErpContextType['getDefaultPrintFormat'] = docType => {
    return (
      printFormats.find(pf => pf.docType === docType && pf.isDefault) ||
      printFormats.find(pf => pf.docType === docType)
    );
  };

  const resetSystemPrintFormat: ErpContextType['resetSystemPrintFormat'] = docType => {
    const fresh = createStarterPrintFormats(activeCompany.id, isModuleInstalled('zatca')).find(
      f => f.docType === docType
    );
    if (!fresh) return;
    setAllPrintFormats(prev => {
      const exists = prev.some(
        p => (p.companyId || 'comp-1') === activeCompany.id && p.id === fresh.id
      );
      if (exists) {
        return prev.map(p =>
          p.id === fresh.id ? { ...fresh, isDefault: p.isDefault } : p
        );
      }
      return [fresh, ...prev];
    });
    addLog('استعادة نموذج الطباعة القياسي للنظام', fresh.nameAr, 'build');
  };

  const getDocTypeConfig: ErpContextType['getDocTypeConfig'] = docType => {
    const found = doctypeCustomizations.find(d => d.docType === docType);
    if (found) return found;
    return {
      id: `dtc-${activeCompany.id}-${docType}`,
      companyId: activeCompany.id,
      docType,
      standardOverrides: {},
      customFields: [],
      updatedAt: ''
    };
  };

  const upsertDocTypeStandardOverride: ErpContextType['upsertDocTypeStandardOverride'] = (
    docType,
    fieldKey,
    override
  ) => {
    const compId = activeCompany.id;
    const nowIso = new Date().toISOString();
    setAllDocTypeCustomizations(prev => {
      const existing = prev.find(
        d => (d.companyId || 'comp-1') === compId && d.docType === docType
      );
      if (existing) {
        return prev.map(d =>
          d.id === existing.id
            ? {
                ...d,
                standardOverrides: {
                  ...d.standardOverrides,
                  [fieldKey]: { ...d.standardOverrides[fieldKey], ...override, fieldKey }
                },
                updatedAt: nowIso
              }
            : d
        );
      }
      return [
        ...prev,
        {
          id: `dtc-${compId}-${docType}`,
          companyId: compId,
          docType,
          standardOverrides: { [fieldKey]: { ...override, fieldKey } },
          customFields: [],
          updatedAt: nowIso
        }
      ];
    });
    addLog('تحديث خصائص حقل قياسي في Build', `${docType}.${fieldKey}`, 'build');
  };

  const addDocTypeCustomField: ErpContextType['addDocTypeCustomField'] = (docType, field) => {
    const compId = activeCompany.id;
    const nowIso = new Date().toISOString();
    const newField: DocTypeCustomField = {
      ...field,
      id: 'cf-' + Date.now() + '-' + Math.floor(Math.random() * 100)
    };
    setAllDocTypeCustomizations(prev => {
      const existing = prev.find(
        d => (d.companyId || 'comp-1') === compId && d.docType === docType
      );
      if (existing) {
        return prev.map(d =>
          d.id === existing.id
            ? { ...d, customFields: [...d.customFields, newField], updatedAt: nowIso }
            : d
        );
      }
      return [
        ...prev,
        {
          id: `dtc-${compId}-${docType}`,
          companyId: compId,
          docType,
          standardOverrides: {},
          customFields: [newField],
          updatedAt: nowIso
        }
      ];
    });
    addLog('إضافة حقل مخصص جديد', `${docType}: ${newField.labelAr}`, 'build');
    return newField;
  };

  const updateDocTypeCustomField: ErpContextType['updateDocTypeCustomField'] = (
    docType,
    fieldId,
    updated
  ) => {
    const compId = activeCompany.id;
    const nowIso = new Date().toISOString();
    setAllDocTypeCustomizations(prev =>
      prev.map(d =>
        (d.companyId || 'comp-1') === compId && d.docType === docType
          ? {
              ...d,
              customFields: d.customFields.map(f => (f.id === fieldId ? { ...f, ...updated } : f)),
              updatedAt: nowIso
            }
          : d
      )
    );
  };

  const deleteDocTypeCustomField: ErpContextType['deleteDocTypeCustomField'] = (docType, fieldId) => {
    const compId = activeCompany.id;
    const nowIso = new Date().toISOString();
    setAllDocTypeCustomizations(prev =>
      prev.map(d =>
        (d.companyId || 'comp-1') === compId && d.docType === docType
          ? {
              ...d,
              customFields: d.customFields.filter(f => f.id !== fieldId),
              updatedAt: nowIso
            }
          : d
      )
    );
    addLog('حذف حقل مخصص', `${docType} (${fieldId})`, 'build');
  };

  const updateDocTypeSectionTitle: ErpContextType['updateDocTypeSectionTitle'] = (
    docType,
    titleAr,
    titleEn
  ) => {
    const compId = activeCompany.id;
    const nowIso = new Date().toISOString();
    const cleanAr = titleAr.trim();
    const cleanEn = titleEn !== undefined ? titleEn.trim() : undefined;
    setAllDocTypeCustomizations(prev => {
      const existing = prev.find(
        d => (d.companyId || 'comp-1') === compId && d.docType === docType
      );
      if (existing) {
        return prev.map(d =>
          d.id === existing.id
            ? {
                ...d,
                customSectionTitleAr: cleanAr || undefined,
                customSectionTitleEn:
                  cleanEn !== undefined ? cleanEn || undefined : d.customSectionTitleEn,
                updatedAt: nowIso
              }
            : d
        );
      }
      return [
        ...prev,
        {
          id: `dtc-${compId}-${docType}`,
          companyId: compId,
          docType,
          customSectionTitleAr: cleanAr || undefined,
          customSectionTitleEn: cleanEn || undefined,
          standardOverrides: {},
          customFields: [],
          updatedAt: nowIso
        }
      ];
    });
  };

  const addCustomReport: ErpContextType['addCustomReport'] = rep => {
    const created: CustomReportDefinition = {
      ...rep,
      id: 'crep-' + Date.now() + '-' + Math.floor(Math.random() * 100),
      companyId: activeCompany.id,
      createdAt: new Date().toISOString()
    };
    setAllCustomReports(prev => [created, ...prev]);
    addLog('إنشاء تقرير مخصص جديد', created.nameAr || created.nameEn, 'build');
    return created;
  };

  const updateCustomReport: ErpContextType['updateCustomReport'] = (id, updated) => {
    setAllCustomReports(prev =>
      prev.map(r => (r.id === id ? { ...r, ...updated, updatedAt: new Date().toISOString() } : r))
    );
    addLog('تحديث تقرير مخصص', updated.nameAr || id, 'build');
  };

  const deleteCustomReport: ErpContextType['deleteCustomReport'] = id => {
    setAllCustomReports(prev => prev.filter(r => r.id !== id));
    addLog('حذف تقرير مخصص', id, 'build');
  };

  const addBuildScript: ErpContextType['addBuildScript'] = rule => {
    const created: BuildScriptRule = {
      ...rule,
      id: 'bscr-' + Date.now() + '-' + Math.floor(Math.random() * 100),
      companyId: activeCompany.id,
      createdAt: new Date().toISOString()
    };
    setAllBuildScripts(prev => [created, ...prev]);
    addLog('إضافة قاعدة برمجية / أتمتة في Build', created.nameAr || created.nameEn, 'build');
    return created;
  };

  const updateBuildScript: ErpContextType['updateBuildScript'] = (id, updated) => {
    setAllBuildScripts(prev => prev.map(r => (r.id === id ? { ...r, ...updated } : r)));
  };

  const deleteBuildScript: ErpContextType['deleteBuildScript'] = id => {
    setAllBuildScripts(prev => prev.filter(r => r.id !== id));
    addLog('حذف قاعدة أتمتة من Build', id, 'build');
  };

  const evaluateBuildRules: ErpContextType['evaluateBuildRules'] = (trigger, docType, docData) => {
    return evaluateBuildRulesUtil(buildScripts, trigger, docType, docData, language === 'ar');
  };

  const upsertCustomTranslation: ErpContextType['upsertCustomTranslation'] = entry => {
    const now = new Date().toISOString();
    setCustomTranslations(prev => {
      const idx = prev.findIndex(item => item.id === entry.id);
      const nextEntry: CustomTranslationEntry = {
        ...entry,
        updatedAt: now
      };
      if (idx >= 0) {
        const clone = [...prev];
        clone[idx] = nextEntry;
        return clone;
      }
      return [nextEntry, ...prev];
    });
  };

  const addManualTranslation: ErpContextType['addManualTranslation'] = entry => {
    const created: CustomTranslationEntry = {
      ...entry,
      id: 'tr-custom-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      isCustom: true,
      matchMode: entry.matchMode || 'exact',
      updatedAt: new Date().toISOString()
    };
    setCustomTranslations(prev => [created, ...prev]);
    addLog('إضافة ترجمة مخصصة', created.sourceAr || created.sourceEn, 'build');
    return created;
  };

  const deleteCustomTranslation: ErpContextType['deleteCustomTranslation'] = id => {
    setCustomTranslations(prev => prev.filter(t => t.id !== id));
  };

  const resetCustomTranslation: ErpContextType['resetCustomTranslation'] = id => {
    setCustomTranslations(prev => prev.filter(t => t.id !== id));
  };

  const resetAllCustomTranslations: ErpContextType['resetAllCustomTranslations'] = () => {
    setCustomTranslations([]);
    addLog('استعادة الترجمات الافتراضية للنظام', '', 'build');
  };

  const importCustomTranslations: ErpContextType['importCustomTranslations'] = entries => {
    if (!Array.isArray(entries)) return;
    setCustomTranslations(entries);
    addLog('استيراد قاموس الترجمات', `${entries.length}`, 'build');
  };

  const exportBuildBundleJSON = () => {
    const bundle = {
      type: 'erp_click_build_bundle_v1',
      companyId: activeCompany.id,
      companyName: activeCompany.settings.name,
      exportedAt: new Date().toISOString(),
      printFormats,
      doctypeCustomizations,
      customReports,
      buildScripts,
      customTranslations
    };
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(bundle, null, 2));
    const anchor = document.createElement('a');
    anchor.setAttribute('href', dataStr);
    anchor.setAttribute('download', `build_customizations_${activeCompany.abbr || 'erp'}_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  const importBuildBundleJSON = (jsonString: string): boolean => {
    try {
      const parsed = JSON.parse(jsonString);
      if (!parsed || typeof parsed !== 'object') return false;
      const compId = activeCompany.id;
      if (Array.isArray(parsed.printFormats)) {
        const imported = parsed.printFormats.map((p: PrintFormat) => ({ ...p, companyId: compId }));
        setAllPrintFormats(prev => [
          ...prev.filter(p => (p.companyId || 'comp-1') !== compId),
          ...imported
        ]);
      }
      if (Array.isArray(parsed.doctypeCustomizations)) {
        const imported = parsed.doctypeCustomizations.map((d: DocTypeCustomization) => ({ ...d, companyId: compId }));
        setAllDocTypeCustomizations(prev => [
          ...prev.filter(d => (d.companyId || 'comp-1') !== compId),
          ...imported
        ]);
      }
      if (Array.isArray(parsed.customReports)) {
        const imported = parsed.customReports.map((r: CustomReportDefinition) => ({ ...r, companyId: compId }));
        setAllCustomReports(prev => [
          ...prev.filter(r => (r.companyId || 'comp-1') !== compId),
          ...imported
        ]);
      }
      if (Array.isArray(parsed.buildScripts)) {
        const imported = parsed.buildScripts.map((s: BuildScriptRule) => ({ ...s, companyId: compId }));
        setAllBuildScripts(prev => [
          ...prev.filter(s => (s.companyId || 'comp-1') !== compId),
          ...imported
        ]);
      }
      if (Array.isArray(parsed.customTranslations)) {
        setCustomTranslations(parsed.customTranslations);
      }
      addLog('استيراد حزمة تخصيصات Build', activeCompany.settings.name, 'build');
      return true;
    } catch {
      return false;
    }
  };

  // ----------------------------------------------------
  // UTILITIES & BACKUP
  // ----------------------------------------------------
  const startFreshSystem = () => {
    wipeErpStorageForCleanSlate();
    setSystemSettings(defaultSystemSettings);
    setCompanies([]);
    setActiveCompanyId('');
    setAllBranches([]);
    setAllFiscalYears([]);
    setAllCostCenters([]);
    setAllClients([]);
    setAllClientGroups([]);
    setAllSuppliers([]);
    setAllSupplierGroups([]);
    setAllInvoices([]);
    setAllPurchaseInvoices([]);
    setAllInventory([]);
    setAllWarehouses([]);
    setAllItemGroups([]);
    setAllItemUnits([]);
    setAllPriceLists([]);
    setAllItemPrices([]);
    setAllStockEntries([]);
    setAllStockReconciliations([]);
    setAllChartOfAccounts([]);
    setAllJournalEntries([]);
    setAllPaymentMethods([]);
    setAllPaymentEntries([]);
    setAllExpenses([]);
    setAllFixedAssets([]);
    setAllAssetCategories([]);
    setAllProjects([]);
    setAllProjectTasks([]);
    setAllTaskTypes([]);
    setAllEmployees([]);
    setAllHrDepartments([]);
    setAllHrShifts([]);
    setAllHrCategories([]);
    setAllAttendanceRecords([]);
    setAllHrPenaltiesRewards([]);
    setAllEmployeeExpenseClaims([]);
    setAllHrLeaveRequests([]);
    setAllSalarySlips([]);
    setAllContracts([]);
    setAllCertificates([]);
    setAllBoms([]);
    setAllWorkOrders([]);
    setAllWorkstations([]);
    setAllJobCards([]);
    setAllCrmLeads([]);
    setAllCrmOpportunities([]);
    setAllCrmActivities([]);
    setAllCrmCampaigns([]);
    setAllMaintenanceSchedules([]);
    setAllMaintenanceVisits([]);
    setAllMaintenanceIssues([]);
    setAllPosProfiles([]);
    setAllPosSessions([]);
    setAllPosInvoices([]);
    setAllMedicalDepartments([]);
    setAllHealthcareServiceUnits([]);
    setAllHealthcarePractitioners([]);
    setAllAppointmentTypes([]);
    setAllPatients([]);
    setAllReceptionBookings([]);
    setAllUserReceptionConfigs([]);
    setAllPrintFormats([]);
    setAllDocTypeCustomizations([]);
    setAllCustomReports([]);
    setAllBuildScripts([]);
    setCustomTranslations([]);
    setAllWaPilotSettings({});
    setAllWaPilotRules([]);
    setAllWaPilotLogs([]);
    setAllBiometricDevices([]);
    setAllBiometricSettings({});
    setAllBiometricSyncLogs([]);
    setAllZatcaConfigs({});
    setAllZatcaInvoices([]);
    setAllZatcaLogs([]);
    setUsers([FRESH_ADMIN_USER, FRESH_OWNER_USER]);
    setRoles(sampleRoles);
    setCurrentUser(FRESH_ADMIN_USER);
    setAllActivityLogs([]);
    setAllEventNotifications([]);
    setNotificationReadMap({});
    setNotificationDismissedMap({});
    setActiveToasts([]);
    setFocusedCompanyId(null);
    setSelectedUserProfileId(null);
    setPreviewInvoice(null);
    setEditingInvoice(null);
    setInvoiceModalOpen(false);
    setIsAuthenticated(false);
  };

  const resetToSampleData = () => {
    localStorage.removeItem(STORAGE_KEYS.CLEAN_SLATE_MODE);
    localStorage.setItem(STORAGE_KEYS.FRESH_INIT_DONE, 'true');
    setCompanies(sampleCompanies);
    setActiveCompanyId(sampleCompanies[0].id);
    setAllBranches(sampleBranches);
    setAllFiscalYears(sampleFiscalYears);
    setAllCostCenters(sampleCostCenters);
    setAllClients([...sampleClients, ...sampleHealthcareClients]);
    setAllClientGroups(sampleClientGroups);
    setAllSuppliers(sampleSuppliers);
    setAllSupplierGroups(sampleSupplierGroups);
    setAllInvoices(sampleInvoices);
    setAllPurchaseInvoices(samplePurchaseInvoices);
    setAllInventory([...sampleInventory, ...sampleHealthcareBillingItems]);
    setAllWarehouses(sampleWarehouses);
    setAllItemGroups(sampleItemGroups);
    setAllItemUnits(sampleItemUnits);
    setAllPriceLists(samplePriceLists);
    setAllItemPrices(sampleItemPrices);
    setAllStockEntries([]);
    setAllStockReconciliations([]);
    setAllChartOfAccounts(sampleChartOfAccounts);
    setAllJournalEntries(sampleJournalEntries);
    setAllPaymentMethods(samplePaymentMethods);
    setAllPaymentEntries(samplePaymentEntries);
    setAllExpenses(sampleExpenses);
    setAllFixedAssets(sampleFixedAssets);
    setAllAssetCategories(sampleAssetCategories);
    setAllProjects(sampleProjects);
    setAllProjectTasks(sampleProjectTasks);
    setAllTaskTypes(sampleTaskTypes);
    setAllEmployees(sampleEmployees);
    setAllHrDepartments(sampleHrDepartments);
    setAllHrShifts(DEFAULT_WORK_SHIFTS);
    setAllHrCategories(sampleHrCategories);
    setAllAttendanceRecords(sampleAttendanceRecords);
    setAllHrPenaltiesRewards(sampleHrPenaltiesRewards);
    setAllEmployeeExpenseClaims(sampleEmployeeExpenseClaims);
    setAllHrLeaveRequests(sampleHrLeaveRequests);
    setAllSalarySlips([]);
    setAllBiometricDevices([]);
    setAllBiometricSettings({});
    setAllBiometricSyncLogs([]);
    setAllZatcaInvoices([]);
    setAllZatcaLogs([]);
    setAllContracts(sampleContracts);
    setAllCertificates(sampleProjectCertificates);
    setAllBoms(sampleBoms);
    setAllWorkOrders(sampleWorkOrders);
    setAllWorkstations(sampleWorkstations);
    setAllJobCards(sampleJobCards);
    setAllCrmLeads(sampleCrmLeads);
    setAllCrmOpportunities(sampleCrmOpportunities);
    setAllCrmActivities(sampleCrmActivities);
    setAllCrmCampaigns(sampleCrmCampaigns);
    setAllMaintenanceSchedules(sampleMaintenanceSchedules);
    setAllMaintenanceVisits(sampleMaintenanceVisits);
    setAllMaintenanceIssues(sampleMaintenanceIssues);
    setAllPosProfiles(samplePosProfiles);
    setAllPosSessions(samplePosSessions);
    setAllPosInvoices(samplePosInvoices);
    setAllMedicalDepartments(sampleMedicalDepartments);
    setAllHealthcareServiceUnits(sampleHealthcareServiceUnits);
    setAllHealthcarePractitioners(sampleHealthcarePractitioners);
    setAllAppointmentTypes(sampleAppointmentTypes);
    setAllPatients(samplePatients);
    setAllReceptionBookings(sampleReceptionBookings);
    setAllUserReceptionConfigs(sampleUserReceptionConfigs);
    setAllPrintFormats(samplePrintFormats);
    setAllDocTypeCustomizations(sampleDocTypeCustomizations);
    setAllCustomReports(sampleCustomReports);
    setAllBuildScripts(sampleBuildScripts);
    setSystemSettings(prev => ({
      ...prev,
      installedModules: [...DEFAULT_INSTALLED_MODULES]
    }));
    setUsers(sampleUsers);
    setRoles(sampleRoles);
    setCurrentUser(sampleUsers[0]);
    setAllActivityLogs(sampleActivityLogs);
    setAllEventNotifications([]);
    setNotificationReadMap({});
    setNotificationDismissedMap({});
    setActiveToasts([]);
  };

  const getBackupDataJSON = (): string => {
    const fullData = {
      companies,
      activeCompanyId: activeCompany.id,
      branches: allBranches,
      fiscalYears: allFiscalYears,
      costCenters: allCostCenters,
      settings,
      systemSettings,
      clients: allClients,
      clientGroups: allClientGroups,
      suppliers: allSuppliers,
      supplierGroups: allSupplierGroups,
      invoices: allInvoices,
      purchaseInvoices: allPurchaseInvoices,
      inventory: allInventory,
      warehouses: allWarehouses,
      itemGroups: allItemGroups,
      itemUnits: allItemUnits,
      priceLists: allPriceLists,
      itemPrices: allItemPrices,
      stockEntries: allStockEntries,
      stockReconciliations: allStockReconciliations,
      chartOfAccounts: allChartOfAccounts,
      journalEntries: allJournalEntries,
      paymentMethods: allPaymentMethods,
      paymentEntries: allPaymentEntries,
      expenses: allExpenses,
      custodies: allCustodies,
      fixedAssets: allFixedAssets,
      assetCategories: allAssetCategories,
      projects: allProjects,
      projectTasks: allProjectTasks,
      taskTypes: allTaskTypes,
      employees: allEmployees,
      hrDepartments: allHrDepartments,
      hrShifts: allHrShifts,
      hrCategories: allHrCategories,
      attendanceRecords: allAttendanceRecords,
      hrPenaltiesRewards: allHrPenaltiesRewards,
      employeeExpenseClaims: allEmployeeExpenseClaims,
      hrLeaveRequests: allHrLeaveRequests,
      salarySlips: allSalarySlips,
      contracts: allContracts,
      certificates: allCertificates,
      boms: allBoms,
      workOrders: allWorkOrders,
      workstations: allWorkstations,
      jobCards: allJobCards,
      crmLeads: allCrmLeads,
      crmOpportunities: allCrmOpportunities,
      crmActivities: allCrmActivities,
      crmCampaigns: allCrmCampaigns,
      maintenanceSchedules: allMaintenanceSchedules,
      maintenanceVisits: allMaintenanceVisits,
      maintenanceIssues: allMaintenanceIssues,
      posProfiles: allPosProfiles,
      posSessions: allPosSessions,
      posInvoices: allPosInvoices,
      medicalDepartments: allMedicalDepartments,
      healthcareServiceUnits: allHealthcareServiceUnits,
      healthcarePractitioners: allHealthcarePractitioners,
      appointmentTypes: allAppointmentTypes,
      patients: allPatients,
      receptionBookings: allReceptionBookings,
      userReceptionConfigs: allUserReceptionConfigs,
      printFormats: allPrintFormats,
      doctypeCustomizations: allDocTypeCustomizations,
      customReports: allCustomReports,
      buildScripts: allBuildScripts,
      waPilotSettings: allWaPilotSettings,
      waPilotRules: allWaPilotRules,
      waPilotLogs: allWaPilotLogs,
      biometricDevices: allBiometricDevices,
      biometricSettings: allBiometricSettings,
      biometricSyncLogs: allBiometricSyncLogs,
      zatcaConfigs: allZatcaConfigs,
      zatcaInvoices: allZatcaInvoices,
      zatcaLogs: allZatcaLogs,
      users: users.map(u => ({
        ...u,
        password: u.password ? hashPassword(u.password) : ''
      })),
      roles,
      activityLogs: allActivityLogs,
      exportedAt: new Date().toISOString()
    };
    return JSON.stringify(fullData, null, 2);
  };

  const exportDataJSON = () => {
    const jsonPayload = getBackupDataJSON();
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(jsonPayload);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `erp_click_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const importDataJSON = (jsonString: string): boolean => {
    try {
      const data = JSON.parse(jsonString);
      if (data.companies && Array.isArray(data.companies) && data.companies.length > 0) {
        localStorage.removeItem(STORAGE_KEYS.CLEAN_SLATE_MODE);
        setCompanies(data.companies);
        setActiveCompanyId(data.activeCompanyId || data.companies[0].id);
      } else if (data.settings) {
        updateSettings(data.settings);
      }
      if (data.systemSettings) setSystemSettings({ ...defaultSystemSettings, ...data.systemSettings });
      if (data.branches) setAllBranches(data.branches);
      if (data.fiscalYears) setAllFiscalYears(data.fiscalYears);
      if (data.costCenters) setAllCostCenters(data.costCenters);
      if (data.clients) setAllClients(deduplicateRecordsById(data.clients));
      if (data.clientGroups) setAllClientGroups(deduplicateRecordsById(data.clientGroups));
      if (data.suppliers) setAllSuppliers(deduplicateRecordsById(data.suppliers));
      if (data.supplierGroups) setAllSupplierGroups(deduplicateRecordsById(data.supplierGroups));
      if (data.invoices) setAllInvoices(deduplicateRecordsById(data.invoices));
      if (data.purchaseInvoices) setAllPurchaseInvoices(deduplicateRecordsById(data.purchaseInvoices));
      if (data.inventory) setAllInventory(deduplicateRecordsById(data.inventory));
      if (data.warehouses) setAllWarehouses(deduplicateRecordsById(data.warehouses));
      if (data.itemGroups) setAllItemGroups(deduplicateRecordsById(data.itemGroups));
      if (data.itemUnits) setAllItemUnits(deduplicateRecordsById(data.itemUnits));
      if (data.priceLists) setAllPriceLists(deduplicateRecordsById(data.priceLists));
      if (data.itemPrices) setAllItemPrices(deduplicateRecordsById(data.itemPrices));
      if (data.stockEntries) setAllStockEntries(deduplicateRecordsById(data.stockEntries));
      if (data.stockReconciliations) setAllStockReconciliations(deduplicateRecordsById(data.stockReconciliations));
      if (data.chartOfAccounts) setAllChartOfAccounts(deduplicateRecordsById(data.chartOfAccounts));
      if (data.journalEntries) setAllJournalEntries(deduplicateRecordsById(data.journalEntries));
      if (data.paymentMethods) setAllPaymentMethods(deduplicateRecordsById(data.paymentMethods));
      if (data.paymentEntries) setAllPaymentEntries(deduplicateRecordsById(data.paymentEntries));
      if (data.expenses) setAllExpenses(deduplicateRecordsById(data.expenses));
      if (data.custodies) setAllCustodies(deduplicateRecordsById(data.custodies));
      if (data.fixedAssets) setAllFixedAssets(deduplicateRecordsById(data.fixedAssets));
      if (data.assetCategories) setAllAssetCategories(deduplicateRecordsById(data.assetCategories));
      if (data.projects) setAllProjects(data.projects);
      if (data.projectTasks) setAllProjectTasks(data.projectTasks);
      if (data.taskTypes) setAllTaskTypes(data.taskTypes);
      if (data.employees) setAllEmployees(data.employees);
      if (data.hrDepartments) setAllHrDepartments(data.hrDepartments);
      if (data.hrShifts) setAllHrShifts(data.hrShifts);
      if (data.hrCategories) setAllHrCategories(data.hrCategories);
      if (data.attendanceRecords) setAllAttendanceRecords(data.attendanceRecords);
      if (data.hrPenaltiesRewards) setAllHrPenaltiesRewards(data.hrPenaltiesRewards);
      if (data.employeeExpenseClaims) setAllEmployeeExpenseClaims(data.employeeExpenseClaims);
      if (data.hrLeaveRequests) setAllHrLeaveRequests(data.hrLeaveRequests);
      if (data.salarySlips) setAllSalarySlips(data.salarySlips);
      if (data.contracts) setAllContracts(data.contracts);
      if (data.certificates) setAllCertificates(data.certificates);
      if (data.boms) setAllBoms(data.boms);
      if (data.workOrders) setAllWorkOrders(data.workOrders);
      if (data.workstations) setAllWorkstations(data.workstations);
      if (data.jobCards) setAllJobCards(data.jobCards);
      if (data.crmLeads) setAllCrmLeads(data.crmLeads);
      if (data.crmOpportunities) setAllCrmOpportunities(data.crmOpportunities);
      if (data.crmActivities) setAllCrmActivities(data.crmActivities);
      if (data.crmCampaigns) setAllCrmCampaigns(data.crmCampaigns);
      if (data.maintenanceSchedules) setAllMaintenanceSchedules(data.maintenanceSchedules);
      if (data.maintenanceVisits) setAllMaintenanceVisits(data.maintenanceVisits);
      if (data.maintenanceIssues) setAllMaintenanceIssues(data.maintenanceIssues);
      if (data.posProfiles) setAllPosProfiles(data.posProfiles);
      if (data.posSessions) setAllPosSessions(data.posSessions);
      if (data.posInvoices) setAllPosInvoices(data.posInvoices);
      if (data.medicalDepartments) setAllMedicalDepartments(data.medicalDepartments);
      if (data.healthcareServiceUnits) setAllHealthcareServiceUnits(data.healthcareServiceUnits);
      if (data.healthcarePractitioners) setAllHealthcarePractitioners(data.healthcarePractitioners);
      if (data.appointmentTypes) setAllAppointmentTypes(data.appointmentTypes);
      if (data.patients) setAllPatients(data.patients);
      if (data.receptionBookings) setAllReceptionBookings(data.receptionBookings);
      if (data.userReceptionConfigs) setAllUserReceptionConfigs(data.userReceptionConfigs);
      if (data.printFormats) setAllPrintFormats(data.printFormats);
      if (data.doctypeCustomizations) setAllDocTypeCustomizations(data.doctypeCustomizations);
      if (data.customReports) setAllCustomReports(data.customReports);
      if (data.buildScripts) setAllBuildScripts(data.buildScripts);
      if (data.waPilotSettings) setAllWaPilotSettings(data.waPilotSettings);
      if (data.waPilotRules) setAllWaPilotRules(data.waPilotRules);
      if (data.waPilotLogs) setAllWaPilotLogs(data.waPilotLogs);
      if (data.biometricDevices) setAllBiometricDevices(data.biometricDevices);
      if (data.biometricSettings) setAllBiometricSettings(data.biometricSettings);
      if (data.biometricSyncLogs) setAllBiometricSyncLogs(data.biometricSyncLogs);
      if (data.zatcaConfigs) setAllZatcaConfigs(data.zatcaConfigs);
      if (data.zatcaInvoices) setAllZatcaInvoices(data.zatcaInvoices);
      if (data.zatcaLogs) setAllZatcaLogs(data.zatcaLogs);
      if (data.users) setUsers(data.users);
      if (data.roles) setRoles(data.roles);
      if (data.activityLogs) setAllActivityLogs(data.activityLogs);
      return true;
    } catch {
      return false;
    }
  };

  // ----------------------------------------------------
  // WHATSAPP / WA PILOT ACTIONS (واتساب)
  // ----------------------------------------------------
  useEffect(() => {
    if (!activeCompany.id) return;
    setAllWaPilotRules(prev => {
      const hasForCompany = prev.some(r => (r.companyId || 'comp-1') === activeCompany.id);
      if (hasForCompany) return prev;
      return [...prev, ...createStarterWaPilotRules(activeCompany.id)];
    });
  }, [activeCompany.id]);

  useEffect(() => {
    registerWaPilotWebhookConfig(
      waPilotSettings.webhookKey,
      waPilotSettings.incomingMessagesEnabled,
      waPilotSettings.webhookAllowAnySource !== false,
      waPilotSettings.metaCloud?.verifyToken || ''
    );
  }, [
    waPilotSettings.webhookKey,
    waPilotSettings.incomingMessagesEnabled,
    waPilotSettings.webhookAllowAnySource,
    waPilotSettings.metaCloud?.verifyToken
  ]);

  const updateWaPilotSettings = (updated: Partial<WaPilotSettings>) => {
    const cid = activeCompany.id || 'comp-1';
    setAllWaPilotSettings(prev => {
      const current = normalizeWaPilotSettings(prev[cid], cid);
      return {
        ...prev,
        [cid]: {
          ...current,
          ...updated,
          ultraMsg: updated.ultraMsg ? { ...current.ultraMsg!, ...updated.ultraMsg } : current.ultraMsg,
          metaCloud: updated.metaCloud ? { ...current.metaCloud!, ...updated.metaCloud } : current.metaCloud,
          customApi: updated.customApi ? { ...current.customApi!, ...updated.customApi } : current.customApi,
          emailConfig: updated.emailConfig ? { ...current.emailConfig!, ...updated.emailConfig } : current.emailConfig,
          smsConfig: updated.smsConfig ? { ...current.smsConfig!, ...updated.smsConfig } : current.smsConfig,
          docTypeControls: updated.docTypeControls
            ? { ...current.docTypeControls, ...updated.docTypeControls }
            : current.docTypeControls,
          companyId: cid
        }
      };
    });
  };

  const updateDocTypeControl: ErpContextType['updateDocTypeControl'] = (docType, patch) => {
    const cid = activeCompany.id || 'comp-1';
    setAllWaPilotSettings(prev => {
      const current = normalizeWaPilotSettings(prev[cid], cid);
      const prevCtrl = current.docTypeControls?.[docType] || createDefaultDocTypeChannelControl();
      return {
        ...prev,
        [cid]: {
          ...current,
          docTypeControls: {
            ...current.docTypeControls,
            [docType]: {
              ...prevCtrl,
              ...patch
            }
          },
          companyId: cid
        }
      };
    });
  };

  const updateEmailConfig: ErpContextType['updateEmailConfig'] = updated => {
    const cid = activeCompany.id || 'comp-1';
    setAllWaPilotSettings(prev => {
      const current = normalizeWaPilotSettings(prev[cid], cid);
      return {
        ...prev,
        [cid]: {
          ...current,
          emailConfig: { ...current.emailConfig!, ...updated },
          companyId: cid
        }
      };
    });
  };

  const updateSmsConfig: ErpContextType['updateSmsConfig'] = updated => {
    const cid = activeCompany.id || 'comp-1';
    setAllWaPilotSettings(prev => {
      const current = normalizeWaPilotSettings(prev[cid], cid);
      return {
        ...prev,
        [cid]: {
          ...current,
          smsConfig: { ...current.smsConfig!, ...updated },
          companyId: cid
        }
      };
    });
  };

  const updateOtpConfig: ErpContextType['updateOtpConfig'] = updated => {
    const cid = activeCompany.id || 'comp-1';
    setAllWaPilotSettings(prev => {
      const current = normalizeWaPilotSettings(prev[cid], cid);
      return {
        ...prev,
        [cid]: {
          ...current,
          otpConfig: { ...current.otpConfig!, ...updated },
          companyId: cid
        }
      };
    });
  };

  const addWaPilotRule = (
    rule: Omit<WaPilotNotificationRule, 'id' | 'createdAt' | 'companyId'>
  ): WaPilotNotificationRule => {
    const cid = activeCompany.id || 'comp-1';
    const created: WaPilotNotificationRule = {
      ...rule,
      id: `warule-${Date.now().toString().slice(-6)}`,
      companyId: cid,
      createdAt: new Date().toISOString()
    };
    setAllWaPilotRules(prev => [created, ...prev]);
    return created;
  };

  const updateWaPilotRule = (id: string, updated: Partial<WaPilotNotificationRule>) => {
    setAllWaPilotRules(prev =>
      prev.map(r => (r.id === id ? { ...r, ...updated, updatedAt: new Date().toISOString() } : r))
    );
  };

  const deleteWaPilotRule = (id: string) => {
    setAllWaPilotRules(prev => prev.filter(r => r.id !== id));
  };

  const deleteWaPilotLog = (id: string) => {
    setAllWaPilotLogs(prev => prev.filter(l => l.id !== id));
  };

  const clearWaPilotLogs = () => {
    const cid = activeCompany.id || 'comp-1';
    setAllWaPilotLogs(prev => prev.filter(l => (l.companyId || 'comp-1') !== cid));
  };

  const openWaPilotSendModal: ErpContextType['openWaPilotSendModal'] = payload => {
    const docData = payload.docData || {};
    const autoPhone =
      payload.defaultPhone ||
      resolveAutoPhoneFromDoc(docData, {
        clients: allClients,
        suppliers: allSuppliers,
        crmLeads: allCrmLeads,
        patients: allPatients
      });
    const autoEmail =
      payload.defaultEmail ||
      resolveAutoEmailFromDoc(docData, {
        clients: allClients,
        suppliers: allSuppliers,
        crmLeads: allCrmLeads,
        patients: allPatients
      });
    const autoName =
      payload.defaultRecipientName ||
      String(
        docData.clientName ||
          docData.customerName ||
          docData.supplierName ||
          docData.patientName ||
          docData.leadName ||
          docData.partyName ||
          docData.name ||
          ''
      );
    const allowed = getDocTypeAllowedChannels(waPilotSettings, payload.docType).channels;
    const requestedCh = payload.defaultChannel || 'whatsapp';
    const resolvedChannel =
      allowed.length > 0 && !allowed.includes(requestedCh) ? allowed[0] : requestedCh;
    setWaPilotSendModal({
      open: true,
      defaultChannel: resolvedChannel,
      docType: payload.docType,
      docData: payload.docData,
      printableDoc: payload.printableDoc,
      printFormatId: payload.printFormatId,
      customFieldDefs: payload.customFieldDefs,
      referenceId: payload.referenceId,
      referenceName: payload.referenceName,
      defaultPhone: autoPhone,
      defaultEmail: autoEmail,
      defaultRecipientName: autoName,
      defaultMessage: payload.defaultMessage,
      printableElementId: payload.printableElementId
    });
  };

  const closeWaPilotSendModal = () => setWaPilotSendModal(null);

  const testWaPilotConnection: ErpContextType['testWaPilotConnection'] = async override => {
    const effective: WaPilotSettings = normalizeWaPilotSettings(
      { ...waPilotSettings, ...override },
      activeCompany.id || 'comp-1'
    );
    const result = await apiTestWaPilotConnection(effective);
    const now = new Date().toISOString();
    const activeProvider = getActiveWhatsAppProvider(effective);
    if (result?.success) {
      const patch: Partial<WaPilotSettings> = {
        ...override,
        lastConnectionCheckAt: now,
        lastConnectionStatus: 'connected'
      };
      if (result.instancePhone) {
        if (activeProvider === 'ultramsg' && effective.ultraMsg) {
          patch.ultraMsg = { ...effective.ultraMsg, instancePhone: result.instancePhone };
        } else if (activeProvider === 'meta_cloud' && effective.metaCloud) {
          patch.metaCloud = { ...effective.metaCloud, instancePhone: result.instancePhone };
        } else if (activeProvider === 'custom' && effective.customApi) {
          patch.customApi = { ...effective.customApi, instancePhone: result.instancePhone };
        } else {
          patch.instancePhone = result.instancePhone;
        }
      }
      updateWaPilotSettings(patch);
      return {
        success: true,
        instancePhone: result.instancePhone,
        instance: result.instance
      };
    }
    updateWaPilotSettings({
      lastConnectionCheckAt: now,
      lastConnectionStatus: `error: ${result?.error || 'failed'}`
    });
    return { success: false, error: result?.error || 'Connection failed' };
  };

  const getWaPilotInstanceStatus: ErpContextType['getWaPilotInstanceStatus'] = async () => {
    const result = await apiGetWaPilotInstanceStatus(waPilotSettings);
    if (result?.success) {
      return { success: true, statusPayload: result.statusPayload };
    }
    return { success: false, error: result?.error || 'Failed to fetch status' };
  };

  const sendWaPilotMessage: ErpContextType['sendWaPilotMessage'] = async params => {
    const cid = activeCompany.id || 'comp-1';
    const mediaType = params.mediaType || 'text';
    const msgType: WaPilotMessageLog['messageType'] =
      mediaType === 'image'
        ? 'Image'
        : mediaType === 'video'
        ? 'Video'
        : mediaType === 'file'
        ? 'File'
        : 'Text';

    const apiRes =
      mediaType === 'text' || !params.fileBase64
        ? await apiSendWaPilotText(waPilotSettings, {
            phone: params.phone,
            text: params.message
          })
        : await apiSendWaPilotMedia(waPilotSettings, {
            phone: params.phone,
            caption: params.message,
            mediaType,
            fileBase64: params.fileBase64,
            filename: params.fileName || 'document.pdf',
            mimeType: params.mimeType || 'application/pdf'
          });

    const newLog: WaPilotMessageLog = {
      id: `walog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      companyId: cid,
      direction: 'Outgoing',
      messageType: msgType,
      status: (apiRes?.status as WaPilotMessageLog['status']) || (apiRes?.ok ? 'Sent' : 'Failed'),
      messageId: apiRes?.messageId || undefined,
      idempotencyKey: apiRes?.idempotencyKey || undefined,
      chatId: apiRes?.chatId || params.phone,
      phoneNumber: apiRes?.phoneNumber || params.phone,
      recipientName: params.recipientName,
      text: params.message,
      referenceDocType: params.referenceDocType,
      referenceId: params.referenceId,
      referenceName: params.referenceName,
      fileName: params.fileName,
      requestUrl: apiRes?.requestUrl,
      httpStatusCode: apiRes?.httpStatus,
      requestJson: apiRes?.requestJson,
      responseJson: apiRes?.responseJson,
      errorMessage: apiRes?.errorMessage || apiRes?.error,
      notificationRuleId: params.notificationRuleId,
      notificationRuleName: params.notificationRuleName,
      notificationEvent: params.notificationEvent,
      provider: getActiveWhatsAppProvider(waPilotSettings),
      instanceId: getActiveInstanceId(waPilotSettings),
      lastStatusCheck: new Date().toISOString(),
      retryCount: 0,
      createdAt: new Date().toISOString()
    };

    setAllWaPilotLogs(prev => [newLog, ...prev]);
    return {
      ok: Boolean(apiRes?.ok),
      log: newLog,
      error: apiRes?.errorMessage || apiRes?.error
    };
  };

  const refreshWaPilotLogStatus: ErpContextType['refreshWaPilotLogStatus'] = async logId => {
    const log = allWaPilotLogs.find(l => l.id === logId);
    if (!log || !log.messageId) {
      return { ok: false, error: 'Missing WhatsApp message ID' };
    }
    const res = await apiGetWaPilotMessageStatus(waPilotSettings, log.messageId);
    const now = new Date().toISOString();
    setAllWaPilotLogs(prev =>
      prev.map(l =>
        l.id === logId
          ? {
              ...l,
              status: res?.ok && res?.status ? res.status : l.status,
              httpStatusCode: res?.httpStatus ?? l.httpStatusCode,
              responseJson: res?.responseJson || l.responseJson,
              errorMessage: res?.ok ? undefined : res?.errorMessage || res?.error || l.errorMessage,
              lastStatusCheck: now
            }
          : l
      )
    );
    return { ok: Boolean(res?.ok), status: res?.status, error: res?.errorMessage || res?.error };
  };

  const syncAllWaPilotPendingStatuses: ErpContextType['syncAllWaPilotPendingStatuses'] = async () => {
    if (!waPilotSettings.pollMessageStatus) return 0;
    const candidates = waPilotLogs
      .filter(
        l =>
          l.direction === 'Outgoing' &&
          Boolean(l.messageId) &&
          ['Queued', 'Pending', 'Sent', 'Delivered'].includes(l.status)
      )
      .slice(0, Math.max(1, waPilotSettings.statusPollLimit || 100));

    let updatedCount = 0;
    for (const log of candidates) {
      const r = await refreshWaPilotLogStatus(log.id);
      if (r.ok) updatedCount += 1;
    }
    return updatedCount;
  };

  const retryWaPilotMessage: ErpContextType['retryWaPilotMessage'] = async logId => {
    const log = allWaPilotLogs.find(l => l.id === logId);
    if (!log) return { ok: false, error: 'Log entry not found' };

    if (log.referenceDocType === 'otp') {
      return {
        ok: false,
        error:
          language === 'ar'
            ? 'لا يمكن إعادة إرسال رموز التحقق (OTP) من السجل لأسباب أمنية.'
            : 'OTP verification messages cannot be retried from logs for security reasons.'
      };
    }

    if (!log.messageId) {
      const resend = await sendWaPilotMessage({
        phone: log.phoneNumber,
        recipientName: log.recipientName,
        message: log.text,
        referenceDocType: log.referenceDocType,
        referenceId: log.referenceId,
        referenceName: log.referenceName,
        notificationRuleId: log.notificationRuleId,
        notificationRuleName: log.notificationRuleName,
        notificationEvent: log.notificationEvent
      });
      return { ok: resend.ok, error: resend.error };
    }

    const res = await apiRetryWaPilotMessage(waPilotSettings, log.messageId);
    const now = new Date().toISOString();
    setAllWaPilotLogs(prev =>
      prev.map(l =>
        l.id === logId
          ? {
              ...l,
              status: res?.ok && res?.status ? res.status : l.status,
              httpStatusCode: res?.httpStatus ?? l.httpStatusCode,
              responseJson: res?.responseJson || l.responseJson,
              errorMessage: res?.ok ? undefined : res?.errorMessage || res?.error,
              lastStatusCheck: now,
              retryCount: (l.retryCount || 0) + 1
            }
          : l
      )
    );
    return { ok: Boolean(res?.ok), error: res?.errorMessage || res?.error };
  };

  const syncWaPilotIncomingEvents: ErpContextType['syncWaPilotIncomingEvents'] = async () => {
    if (!waPilotSettings.incomingMessagesEnabled) return 0;
    const { events } = await apiFetchWaPilotWebhookEvents();
    if (!Array.isArray(events) || events.length === 0) return 0;
    const cid = activeCompany.id || 'comp-1';
    const existingMsgIds = new Set(
      allWaPilotLogs.filter(l => (l.companyId || 'comp-1') === cid && l.messageId).map(l => l.messageId)
    );
    const newLogs: WaPilotMessageLog[] = events
      .filter(evt => evt.messageId && !existingMsgIds.has(evt.messageId))
      .map(evt => {
        const matchedClient = allClients.find(
          c => c.phone && evt.phoneNumber && c.phone.replace(/\D/g, '').endsWith(evt.phoneNumber.slice(-8))
        );
        return {
          id: `walog-in-${evt.id}`,
          companyId: cid,
          direction: 'Incoming',
          messageType: evt.messageType || 'Text',
          status: 'Received',
          messageId: evt.messageId,
          chatId: evt.from,
          phoneNumber: evt.phoneNumber || evt.from,
          recipientName: matchedClient?.name,
          text: evt.text,
          fileUrl: evt.fileUrl,
          event: evt.event,
          responseJson: JSON.stringify(evt.rawPayload, null, 2),
          provider:
            evt.provider === 'wa_pilot' ||
            evt.provider === 'ultramsg' ||
            evt.provider === 'meta_cloud' ||
            evt.provider === 'custom'
              ? evt.provider
              : getActiveWhatsAppProvider(waPilotSettings),
          instanceId: getActiveInstanceId(waPilotSettings),
          retryCount: 0,
          createdAt: evt.receivedAt || new Date().toISOString()
        };
      });

    if (newLogs.length > 0) {
      setAllWaPilotLogs(prev => [...newLogs, ...prev]);
    }
    return newLogs.length;
  };

  const testEmailConnection: ErpContextType['testEmailConnection'] = async override => {
    const base = normalizeWaPilotSettings(waPilotSettings, activeCompany.id || 'comp-1');
    const effective = { ...base.emailConfig!, ...(override || {}) };
    const result = await apiTestEmailConnection(effective, base.requestTimeout || 30);
    const now = new Date().toISOString();
    updateEmailConfig({
      ...(override || {}),
      lastTestAt: now,
      lastTestStatus: result?.ok ? 'connected' : `error: ${result?.error || 'failed'}`
    });
    return {
      success: Boolean(result?.ok),
      error: result?.error,
      info: result?.data || result?.message
    };
  };

  const sendEmailMessage: ErpContextType['sendEmailMessage'] = async params => {
    const cid = activeCompany.id || 'comp-1';
    const base = normalizeWaPilotSettings(waPilotSettings, cid);
    const emailCfg = base.emailConfig!;
    const apiRes = await apiSendEmail(
      emailCfg,
      {
        to: params.to,
        recipientName: params.recipientName,
        subject: params.subject,
        text: params.text,
        fileBase64: params.fileBase64,
        filename: params.fileName,
        mimeType: params.mimeType
      },
      base.requestTimeout || 30
    );

    const newLog: WaPilotMessageLog = {
      id: `emlog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      companyId: cid,
      channel: 'email',
      emailProvider: emailCfg.provider,
      direction: 'Outgoing',
      messageType: params.fileBase64 ? 'File' : 'Text',
      status: apiRes?.ok ? 'Sent' : 'Failed',
      messageId: apiRes?.messageId || undefined,
      phoneNumber: '',
      recipientEmail: params.to,
      emailSubject: params.subject,
      recipientName: params.recipientName,
      text: params.text,
      referenceDocType: params.referenceDocType,
      referenceId: params.referenceId,
      referenceName: params.referenceName,
      fileName: params.fileName,
      requestUrl: apiRes?.requestUrl,
      httpStatusCode: apiRes?.httpStatus,
      requestJson: apiRes?.requestJson,
      responseJson: apiRes?.responseJson,
      errorMessage: apiRes?.errorMessage || apiRes?.error,
      notificationRuleId: params.notificationRuleId,
      notificationRuleName: params.notificationRuleName,
      notificationEvent: params.notificationEvent,
      lastStatusCheck: new Date().toISOString(),
      retryCount: 0,
      createdAt: new Date().toISOString()
    };

    setAllWaPilotLogs(prev => [newLog, ...prev]);
    return {
      ok: Boolean(apiRes?.ok),
      log: newLog,
      error: apiRes?.errorMessage || apiRes?.error
    };
  };

  const testSmsConnection: ErpContextType['testSmsConnection'] = async override => {
    const base = normalizeWaPilotSettings(waPilotSettings, activeCompany.id || 'comp-1');
    const effective = { ...base.smsConfig!, ...(override || {}) };
    const result = await apiTestSmsConnection(effective, base.requestTimeout || 30);
    const now = new Date().toISOString();
    updateSmsConfig({
      ...(override || {}),
      lastTestAt: now,
      lastTestStatus: result?.ok ? 'connected' : `error: ${result?.error || 'failed'}`
    });
    return {
      success: Boolean(result?.ok),
      error: result?.error,
      info: result?.data || result?.message
    };
  };

  const getSmsStatus: ErpContextType['getSmsStatus'] = async () => {
    const base = normalizeWaPilotSettings(waPilotSettings, activeCompany.id || 'comp-1');
    const result = await apiGetSmsStatus(base.smsConfig!, base.requestTimeout || 30);
    return {
      success: Boolean(result?.ok),
      error: result?.error,
      statusPayload: result?.data || result
    };
  };

  const sendSmsMessage: ErpContextType['sendSmsMessage'] = async params => {
    const cid = activeCompany.id || 'comp-1';
    const base = normalizeWaPilotSettings(waPilotSettings, cid);
    const smsCfg = base.smsConfig!;
    const apiRes = await apiSendSms(
      smsCfg,
      {
        phone: params.phone,
        text: params.message,
        defaultCountryCode: base.defaultCountryCode || '20'
      },
      base.requestTimeout || 30
    );

    const newLog: WaPilotMessageLog = {
      id: `smslog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      companyId: cid,
      channel: 'sms',
      smsProvider: smsCfg.provider,
      direction: 'Outgoing',
      messageType: 'Text',
      status: (apiRes?.status as WaPilotMessageLog['status']) || (apiRes?.ok ? 'Sent' : 'Failed'),
      messageId: apiRes?.messageId || undefined,
      phoneNumber: apiRes?.phoneNumber || params.phone,
      recipientName: params.recipientName,
      text: params.message,
      referenceDocType: params.referenceDocType,
      referenceId: params.referenceId,
      referenceName: params.referenceName,
      requestUrl: apiRes?.requestUrl,
      httpStatusCode: apiRes?.httpStatus,
      requestJson: apiRes?.requestJson,
      responseJson: apiRes?.responseJson,
      errorMessage: apiRes?.errorMessage || apiRes?.error,
      notificationRuleId: params.notificationRuleId,
      notificationRuleName: params.notificationRuleName,
      notificationEvent: params.notificationEvent,
      lastStatusCheck: new Date().toISOString(),
      retryCount: 0,
      createdAt: new Date().toISOString()
    };

    setAllWaPilotLogs(prev => [newLog, ...prev]);
    return {
      ok: Boolean(apiRes?.ok),
      log: newLog,
      error: apiRes?.errorMessage || apiRes?.error
    };
  };

  triggerWaPilotRulesRef.current = (docType, event, docData) => {
    const matchingRules = waPilotRules.filter(
      r => r.enabled && r.documentType === docType && r.event === event
    );
    if (matchingRules.length === 0) return;

    const docId = String(docData.id || '');
    const docRefName = String(
      docData.number ||
        docData.posInvoiceNo ||
        docData.billNumber ||
        docData.paymentNumber ||
        docData.workOrderNo ||
        docData.leadNo ||
        docData.issueNo ||
        docData.visitNo ||
        docData.bookingNumber ||
        docData.name ||
        docId
    );

    matchingRules.forEach(rule => {
      const ruleChannel: MessagingChannel = rule.channel || 'whatsapp';
      if (ruleChannel === 'whatsapp' && !waPilotSettings.enabled) return;
      if (ruleChannel === 'email' && !waPilotSettings.emailConfig?.enabled) return;
      if (ruleChannel === 'sms' && !waPilotSettings.smsConfig?.enabled) return;

      if (!evaluateWaPilotCondition(rule.condition, docData)) return;

      if (rule.preventDuplicate && docRefName) {
        const alreadySent = waPilotLogs.some(
          l =>
            l.notificationRuleId === rule.id &&
            (l.channel || 'whatsapp') === ruleChannel &&
            l.notificationEvent === event &&
            l.referenceDocType === docType &&
            (l.referenceId === docId || l.referenceName === docRefName) &&
            ['Draft', 'Queued', 'Pending', 'Sent', 'Delivered', 'Read', 'Success'].includes(l.status)
        );
        if (alreadySent) return;
      }

      const renderedMessage = renderWaPilotTemplate(
        rule.messageTemplate,
        docData,
        settings.name,
        settings.currencySymbol || settings.currency
      );
      if (!renderedMessage.trim()) return;

      const recipientName = String(
        docData.clientName || docData.supplierName || docData.customerName || docData.partyName || ''
      );

      if (ruleChannel === 'email') {
        const resolvedEmail = resolveAutoEmailFromDoc(docData, {
          clients: allClients,
          suppliers: allSuppliers,
          crmLeads: allCrmLeads,
          patients: allPatients
        });
        if (!resolvedEmail) return;

        const renderedSubject = rule.emailSubject?.trim()
          ? renderWaPilotTemplate(
              rule.emailSubject,
              docData,
              settings.name,
              settings.currencySymbol || settings.currency
            )
          : `${settings.name || settings.nameEn || 'Click ERP'} — ${docRefName}`;

        void (async () => {
          let fileBase64: string | undefined;
          let fileName: string | undefined;
          if (rule.attachPdf) {
            fileName = `${docRefName || docType}.pdf`;
            fileBase64 = await captureDocumentSummaryPdfBase64({
              companyName: settings.name || settings.nameEn,
              companyLogoUrl: settings.logoUrl || systemSettings.systemLogoUrl,
              receiptLogoUrl: settings.healthcareSettings?.receiptLogoUrl,
              receiptCenterName: settings.healthcareSettings?.receiptCenterName,
              receiptFooterAddress: settings.healthcareSettings?.receiptFooterAddress,
              docType,
              referenceName: docRefName,
              recipientName,
              currency: settings.currencySymbol || settings.currency,
              caption: renderedMessage,
              docData,
              isAr: language === 'ar'
            });
          }

          await sendEmailMessage({
            to: resolvedEmail,
            recipientName,
            subject: renderedSubject,
            text: renderedMessage,
            fileBase64,
            fileName,
            mimeType: fileBase64 ? 'application/pdf' : undefined,
            referenceDocType: docType,
            referenceId: docId,
            referenceName: docRefName,
            notificationRuleId: rule.id,
            notificationRuleName: rule.ruleName,
            notificationEvent: event
          });
        })();
        return;
      }

      let resolvedPhone = '';
      if (rule.phoneSource === 'Fixed Number') {
        resolvedPhone = (rule.fixedPhone || '').trim();
      } else if (rule.phoneSource === 'Document Field' && rule.phoneFieldname) {
        resolvedPhone = String(docData[rule.phoneFieldname] || '').trim();
      } else {
        resolvedPhone = resolveAutoPhoneFromDoc(docData, {
          clients: allClients,
          suppliers: allSuppliers,
          crmLeads: allCrmLeads,
          patients: allPatients
        });
      }

      if (!resolvedPhone) {
        if (!rule.skipIfNoPhone) {
          addLog(
            ruleChannel === 'sms' ? 'تنبيه SMS: رقم الهاتف غير متوفر' : 'تنبيه واتساب: رقم الهاتف غير متوفر',
            `${rule.ruleName} — ${docRefName}`,
            'client'
          );
        }
        return;
      }

      if (ruleChannel === 'sms') {
        void sendSmsMessage({
          phone: resolvedPhone,
          recipientName,
          message: renderedMessage,
          referenceDocType: docType,
          referenceId: docId,
          referenceName: docRefName,
          notificationRuleId: rule.id,
          notificationRuleName: rule.ruleName,
          notificationEvent: event
        });
        return;
      }

      void (async () => {
        let fileBase64: string | undefined;
        let fileName: string | undefined;
        if (rule.attachPdf) {
          fileName = `${docRefName || docType}.pdf`;
          fileBase64 = await captureDocumentSummaryPdfBase64({
            companyName: settings.name || settings.nameEn,
            companyLogoUrl: settings.logoUrl || systemSettings.systemLogoUrl,
            receiptLogoUrl: settings.healthcareSettings?.receiptLogoUrl,
            receiptCenterName: settings.healthcareSettings?.receiptCenterName,
            receiptFooterAddress: settings.healthcareSettings?.receiptFooterAddress,
            docType,
            referenceName: docRefName,
            recipientName,
            currency: settings.currencySymbol || settings.currency,
            caption: renderedMessage,
            docData,
            isAr: language === 'ar'
          });
        }

        await sendWaPilotMessage({
          phone: resolvedPhone,
          recipientName,
          message: renderedMessage,
          mediaType: fileBase64 ? 'file' : 'text',
          fileBase64,
          fileName,
          mimeType: fileBase64 ? 'application/pdf' : undefined,
          referenceDocType: docType,
          referenceId: docId,
          referenceName: docRefName,
          notificationRuleId: rule.id,
          notificationRuleName: rule.ruleName,
          notificationEvent: event
        });
      })();
    });
  };

  const publishExcelImport: ErpContextType['publishExcelImport'] = (
    entityKey,
    rows,
    options
  ) => {
    const policy: DuplicatePolicy = options?.duplicatePolicy || 'skip';
    const companyId = activeCompany.id;
    const nowIso = new Date().toISOString();
    const today = nowIso.split('T')[0];
    const ts = Date.now().toString().slice(-6);
    const result: ExcelPublishResult = { inserted: 0, updated: 0, skipped: 0, errors: [] };
    if (!companyId || rows.length === 0) return result;

    const norm = (v: unknown) =>
      String(v || '')
        .trim()
        .toLowerCase()
        .replace(/[\u064B-\u065F]/g, '')
        .replace(/[أإآ]/g, 'ا')
        .replace(/ة/g, 'ه')
        .replace(/ى/g, 'ي');

    switch (entityKey) {
      case 'clients': {
        const next = [...allClients];
        rows.forEach((r, idx) => {
          const name = String(r.name || '').trim();
          if (!name) return;
          const existingIdx = next.findIndex(
            c => (c.companyId || 'comp-1') === companyId && norm(c.name) === norm(name)
          );
          const grpMatch = r.groupName
            ? clientGroups.find(g => norm(g.nameAr) === norm(r.groupName) || norm(g.code) === norm(r.groupName))
            : undefined;
          if (existingIdx >= 0) {
            if (policy === 'skip') {
              result.skipped++;
              return;
            }
            if (policy === 'update') {
              const ex = next[existingIdx];
              next[existingIdx] = {
                ...ex,
                groupId: grpMatch?.id || ex.groupId,
                groupName: String(r.groupName || ex.groupName || ''),
                companyName: String(r.contactPerson || ex.companyName || name),
                phone: String(r.phone || ex.phone || ''),
                email: String(r.email || ex.email || ''),
                taxNumber: String(r.taxNumber || ex.taxNumber || ''),
                address: String(r.address || ex.address || '')
              };
              result.updated++;
              return;
            }
          }
          const totalBilled = Number(r.totalBilled) || 0;
          const balanceDue = Number(r.balanceDue) || 0;
          next.unshift({
            id: `cli-imp-${ts}-${idx}`,
            companyId,
            name,
            clientType: 'company',
            groupId: grpMatch?.id,
            groupName: String(r.groupName || grpMatch?.nameAr || ''),
            companyName: String(r.contactPerson || name),
            email: String(r.email || ''),
            phone: String(r.phone || ''),
            address: String(r.address || ''),
            city: '',
            taxNumber: String(r.taxNumber || ''),
            creditLimit: 0,
            paymentTerms: settings.defaultPaymentTerms || 'صافي 30 يوم',
            totalBilled,
            totalPaid: Math.max(0, totalBilled - balanceDue),
            balanceDue,
            createdAt: nowIso
          });
          result.inserted++;
        });
        setAllClients(next);
        break;
      }

      case 'suppliers': {
        const next = [...allSuppliers];
        rows.forEach((r, idx) => {
          const name = String(r.name || '').trim();
          if (!name) return;
          const existingIdx = next.findIndex(
            s => (s.companyId || 'comp-1') === companyId && norm(s.name) === norm(name)
          );
          const grpMatch = r.groupName
            ? supplierGroups.find(g => norm(g.nameAr) === norm(r.groupName) || norm(g.code) === norm(r.groupName))
            : undefined;
          if (existingIdx >= 0) {
            if (policy === 'skip') {
              result.skipped++;
              return;
            }
            if (policy === 'update') {
              const ex = next[existingIdx];
              next[existingIdx] = {
                ...ex,
                groupId: grpMatch?.id || ex.groupId,
                groupName: String(r.groupName || ex.groupName || ''),
                companyName: String(r.contactPerson || ex.companyName || name),
                phone: String(r.phone || ex.phone || ''),
                email: String(r.email || ex.email || ''),
                taxNumber: String(r.taxNumber || ex.taxNumber || ''),
                address: String(r.address || ex.address || ''),
                notes: r.paymentTerms ? String(r.paymentTerms) : ex.notes
              };
              result.updated++;
              return;
            }
          }
          next.unshift({
            id: `sup-imp-${ts}-${idx}`,
            companyId,
            name,
            supplierType: 'company',
            groupId: grpMatch?.id,
            groupName: String(r.groupName || grpMatch?.nameAr || ''),
            companyName: String(r.contactPerson || name),
            email: String(r.email || ''),
            phone: String(r.phone || ''),
            city: '',
            address: String(r.address || ''),
            taxNumber: String(r.taxNumber || ''),
            category: String(r.groupName || (language === 'ar' ? 'موردون' : 'Suppliers')),
            totalPurchased: 0,
            totalPaid: 0,
            balanceDue: 0,
            notes: r.paymentTerms ? String(r.paymentTerms) : '',
            createdAt: nowIso
          });
          result.inserted++;
        });
        setAllSuppliers(next);
        break;
      }

      case 'inventory': {
        const defaultWhId = resolveCompanyDefaultWhId(companyId);
        const next = [...allInventory];
        rows.forEach((r, idx) => {
          const sku = String(r.sku || '').trim();
          const name = String(r.name || '').trim();
          if (!sku || !name) return;
          const whMatch = r.warehouseCode
            ? warehouses.find(
                w => norm(w.code) === norm(r.warehouseCode) || norm(w.name) === norm(r.warehouseCode)
              )
            : undefined;
          const targetWhId = whMatch?.id || defaultWhId;
          const itemType = normalizeItemTypeValue(r.type);
          const qty = itemType === 'service' ? 0 : Math.max(0, Number(r.stockQuantity) || 0);
          const existingIdx = next.findIndex(
            it => (it.companyId || 'comp-1') === companyId && norm(it.sku) === norm(sku)
          );
          if (existingIdx >= 0) {
            if (policy === 'skip') {
              result.skipped++;
              return;
            }
            if (policy === 'update') {
              const ex = next[existingIdx];
              const nextStocks = { ...(ex.warehouseStocks || {}), [targetWhId]: qty };
              const totalQty =
                r.stockQuantity !== undefined && r.stockQuantity !== ''
                  ? Object.values(nextStocks).reduce((s, v) => s + (Number(v) || 0), 0)
                  : ex.stockQuantity;
              next[existingIdx] = {
                ...ex,
                name,
                barcode: String(r.barcode || ex.barcode || ''),
                type: r.type ? itemType : ex.type,
                category: String(r.category || ex.category || ''),
                unit: String(r.unit || ex.unit || 'قطعة'),
                salePrice: r.salePrice !== undefined ? Number(r.salePrice) || 0 : ex.salePrice,
                costPrice: r.costPrice !== undefined ? Number(r.costPrice) || 0 : ex.costPrice,
                minStockAlert: r.minStockAlert !== undefined ? Number(r.minStockAlert) || 0 : ex.minStockAlert,
                warehouseId: targetWhId,
                warehouseStocks: r.stockQuantity !== undefined ? nextStocks : ex.warehouseStocks,
                stockQuantity: totalQty
              };
              result.updated++;
              return;
            }
          }
          next.unshift({
            id: `itm-imp-${ts}-${idx}`,
            companyId,
            sku,
            barcode: String(r.barcode || ''),
            name,
            type: itemType,
            category: String(r.category || (itemType === 'raw_material' ? 'مواد خام' : 'منتجات وبضائع')),
            unit: String(r.unit || 'قطعة'),
            salePrice: Math.max(0, Number(r.salePrice) || 0),
            costPrice: Math.max(0, Number(r.costPrice) || 0),
            stockQuantity: qty,
            minStockAlert: Math.max(0, Number(r.minStockAlert) || 0),
            warehouseId: targetWhId,
            warehouseStocks: targetWhId ? { [targetWhId]: qty } : undefined,
            isActive: true
          });
          result.inserted++;
        });
        setAllInventory(next);
        break;
      }

      case 'chart_of_accounts': {
        const normalizeRootType = (v: unknown): AccountRootType => {
          const s = norm(v);
          if (s.includes('التزام') || s.includes('خصوم') || s.includes('liab')) return 'Liability';
          if (s.includes('ملكي') || s.includes('حقوق') || s.includes('equity')) return 'Equity';
          if (s.includes('ايراد') || s.includes('مبيع') || s.includes('income') || s.includes('rev')) return 'Income';
          if (s.includes('مصروف') || s.includes('تكلف') || s.includes('exp')) return 'Expense';
          return 'Asset';
        };
        const next = [...allChartOfAccounts];
        const codeToId = new Map<string, string>();
        next
          .filter(a => (a.companyId || 'comp-1') === companyId)
          .forEach(a => codeToId.set(norm(a.code), a.id));

        rows.forEach((r, idx) => {
          const code = String(r.code || '').trim();
          const nameAr = String(r.nameAr || '').trim();
          if (!code || !nameAr) return;
          const parentId = r.parentCode ? codeToId.get(norm(r.parentCode)) : undefined;
          const existingIdx = next.findIndex(
            a => (a.companyId || 'comp-1') === companyId && norm(a.code) === norm(code)
          );
          if (existingIdx >= 0) {
            if (policy === 'skip') {
              result.skipped++;
              return;
            }
            if (policy === 'update') {
              const ex = next[existingIdx];
              next[existingIdx] = {
                ...ex,
                nameAr,
                nameEn: String(r.nameEn || ex.nameEn || nameAr),
                rootType: r.rootType ? normalizeRootType(r.rootType) : ex.rootType,
                parentId: parentId || ex.parentId,
                isGroup: r.isGroup !== undefined ? normalizeBooleanValue(r.isGroup) : ex.isGroup,
                balance: r.balance !== undefined ? Number(r.balance) || 0 : ex.balance
              };
              result.updated++;
              return;
            }
          }
          const newId = `acc-imp-${ts}-${idx}`;
          codeToId.set(norm(code), newId);
          next.push({
            id: newId,
            companyId,
            code,
            nameAr,
            nameEn: String(r.nameEn || nameAr),
            rootType: normalizeRootType(r.rootType),
            parentId,
            isGroup: normalizeBooleanValue(r.isGroup),
            balance: Number(r.balance) || 0
          });
          result.inserted++;
        });
        setAllChartOfAccounts(next);
        break;
      }

      case 'warehouses': {
        const next = [...allWarehouses];
        rows.forEach((r, idx) => {
          const code = String(r.code || '').trim();
          const name = String(r.name || '').trim();
          if (!code || !name) return;
          const existingIdx = next.findIndex(
            w => (w.companyId || 'comp-1') === companyId && norm(w.code) === norm(code)
          );
          if (existingIdx >= 0) {
            if (policy === 'skip') {
              result.skipped++;
              return;
            }
            if (policy === 'update') {
              next[existingIdx] = {
                ...next[existingIdx],
                name,
                location: String(r.location || next[existingIdx].location || ''),
                managerName: String(r.managerName || next[existingIdx].managerName || ''),
                isDefault: r.isDefault !== undefined ? normalizeBooleanValue(r.isDefault) : next[existingIdx].isDefault
              };
              result.updated++;
              return;
            }
          }
          next.push({
            id: `wh-imp-${ts}-${idx}`,
            companyId,
            code,
            name,
            location: String(r.location || ''),
            managerName: String(r.managerName || ''),
            isDefault: normalizeBooleanValue(r.isDefault)
          });
          result.inserted++;
        });
        setAllWarehouses(next);
        break;
      }

      case 'cost_centers': {
        const next = [...allCostCenters];
        rows.forEach((r, idx) => {
          const code = String(r.code || '').trim();
          const nameAr = String(r.nameAr || '').trim();
          if (!code || !nameAr) return;
          const existingIdx = next.findIndex(
            cc => (cc.companyId || 'comp-1') === companyId && norm(cc.code) === norm(code)
          );
          if (existingIdx >= 0) {
            if (policy === 'skip') {
              result.skipped++;
              return;
            }
            if (policy === 'update') {
              next[existingIdx] = {
                ...next[existingIdx],
                nameAr,
                nameEn: String(r.nameEn || next[existingIdx].nameEn || nameAr),
                managerName: String(r.managerName || next[existingIdx].managerName || ''),
                budget: r.budget !== undefined ? Number(r.budget) || 0 : next[existingIdx].budget
              };
              result.updated++;
              return;
            }
          }
          next.push({
            id: `cc-imp-${ts}-${idx}`,
            companyId,
            code,
            nameAr,
            nameEn: String(r.nameEn || nameAr),
            isGroup: false,
            managerName: String(r.managerName || ''),
            budget: Number(r.budget) || 0,
            isActive: true,
            createdAt: nowIso
          });
          result.inserted++;
        });
        setAllCostCenters(next);
        break;
      }

      case 'item_prices': {
        const next = [...allItemPrices];
        rows.forEach((r, idx) => {
          const itemMatch =
            inventory.find(it => norm(it.sku) === norm(r.itemSku)) ||
            inventory.find(it => r.itemName && norm(it.name) === norm(r.itemName));
          if (!itemMatch) {
            result.errors.push(
              language === 'ar'
                ? `لم يتم العثور على الصنف (${r.itemSku || r.itemName})`
                : `Item not found (${r.itemSku || r.itemName})`
            );
            return;
          }
          const listTypeNorm = norm(r.listType);
          const listType: PriceListType =
            listTypeNorm.includes('شرا') || listTypeNorm.includes('buy') ? 'buying' : 'selling';
          const listName = String(r.listName || '').trim();
          const plMatch =
            priceLists.find(p => norm(p.name) === norm(listName) || norm(p.nameEn) === norm(listName)) ||
            priceLists.find(p => p.type === listType && p.isDefault) ||
            priceLists[0];
          if (!plMatch) {
            result.errors.push(language === 'ar' ? 'لا توجد قائمة أسعار مطابقة' : 'Price list not found');
            return;
          }
          const existingIdx = next.findIndex(
            ip => (ip.companyId || 'comp-1') === companyId && ip.priceListId === plMatch.id && ip.itemId === itemMatch.id
          );
          const rate = Math.max(0, Number(r.rate) || 0);
          if (existingIdx >= 0) {
            if (policy === 'skip') {
              result.skipped++;
              return;
            }
            next[existingIdx] = { ...next[existingIdx], rate, updatedAt: nowIso };
            result.updated++;
            return;
          }
          next.unshift({
            id: `ip-imp-${ts}-${idx}`,
            companyId,
            priceListId: plMatch.id,
            priceListName: plMatch.name,
            type: plMatch.type,
            itemId: itemMatch.id,
            itemName: itemMatch.name,
            itemSku: itemMatch.sku,
            unit: itemMatch.unit,
            rate,
            updatedAt: nowIso,
            createdAt: nowIso
          });
          result.inserted++;
        });
        setAllItemPrices(next);
        break;
      }

      case 'fixed_assets': {
        const defAccId =
          chartOfAccounts.find(a => !a.isGroup && a.rootType === 'Asset')?.id || '';
        const next = [...allFixedAssets];
        rows.forEach((r, idx) => {
          const assetCode = String(r.assetCode || '').trim();
          const name = String(r.name || '').trim();
          if (!assetCode || !name) return;
          const existingIdx = next.findIndex(
            fa => (fa.companyId || 'comp-1') === companyId && norm(fa.assetCode) === norm(assetCode)
          );
          const usefulMonths = Number(r.usefulLifeMonths) || 60;
          if (existingIdx >= 0) {
            if (policy === 'skip') {
              result.skipped++;
              return;
            }
            if (policy === 'update') {
              next[existingIdx] = {
                ...next[existingIdx],
                name,
                purchaseDate: normalizeDateValue(r.purchaseDate),
                purchaseCost: Number(r.grossValue) || next[existingIdx].purchaseCost,
                accumulatedDepreciation: Number(r.accumulatedDepreciation) || 0,
                usefulLifeYears: Math.max(1, Math.round(usefulMonths / 12))
              };
              result.updated++;
              return;
            }
          }
          const validCategories: string[] = [
            'buildings', 'vehicles', 'equipment', 'computers', 'furniture', 'intangible', 'other'
          ];
          const catNorm = norm(r.category);
          const customCatMatch = allAssetCategories.find(
            c =>
              (c.companyId || 'comp-1') === companyId &&
              (norm(c.id) === catNorm ||
                norm(c.code) === catNorm ||
                norm(c.nameAr) === catNorm ||
                norm(c.nameEn) === catNorm)
          );
          const matchedCat: AssetCategory = customCatMatch
            ? customCatMatch.id
            : validCategories.includes(catNorm)
            ? (catNorm as AssetCategory)
            : 'equipment';
          next.unshift({
            id: `fa-imp-${ts}-${idx}`,
            companyId,
            assetCode,
            name,
            category: matchedCat,
            accountId: defAccId,
            purchaseDate: normalizeDateValue(r.purchaseDate),
            purchaseCost: Math.max(0, Number(r.grossValue) || 0),
            accumulatedDepreciation: Math.max(0, Number(r.accumulatedDepreciation) || 0),
            usefulLifeYears: Math.max(1, Math.round(usefulMonths / 12)),
            status: 'active',
            createdAt: nowIso
          });
          result.inserted++;
        });
        setAllFixedAssets(next);
        break;
      }

      case 'projects': {
        const next = [...allProjects];
        rows.forEach((r, idx) => {
          const title = String(r.name || r.title || '').trim();
          if (!title) return;
          const clientMatch = r.clientName
            ? clients.find(c => norm(c.name) === norm(r.clientName))
            : undefined;
          const existingIdx = next.findIndex(
            p => (p.companyId || 'comp-1') === companyId && norm(p.title) === norm(title)
          );
          if (existingIdx >= 0) {
            if (policy === 'skip') {
              result.skipped++;
              return;
            }
            if (policy === 'update') {
              next[existingIdx] = {
                ...next[existingIdx],
                clientId: clientMatch?.id || next[existingIdx].clientId,
                clientName: String(r.clientName || next[existingIdx].clientName || ''),
                budget: Number(r.budget) || next[existingIdx].budget,
                startDate: normalizeDateValue(r.startDate),
                deadline: normalizeDateValue(r.deadline)
              };
              result.updated++;
              return;
            }
          }
          next.unshift({
            id: `prj-imp-${ts}-${idx}`,
            companyId,
            title,
            clientId: clientMatch?.id,
            clientName: String(r.clientName || ''),
            budget: Math.max(0, Number(r.budget) || 0),
            spent: 0,
            startDate: normalizeDateValue(r.startDate),
            deadline: normalizeDateValue(r.deadline),
            status:
              r.status === 'completed' || r.status === 'on_hold' || r.status === 'planning'
                ? r.status
                : 'in_progress',
            progressPercent: 0,
            tasks: []
          });
          result.inserted++;
        });
        setAllProjects(next);
        break;
      }

      case 'employees': {
        const next = [...allEmployees];
        rows.forEach((r, idx) => {
          const name = String(r.name || '').trim();
          if (!name) return;
          const existingIdx = next.findIndex(
            emp => (emp.companyId || 'comp-1') === companyId && norm(emp.name) === norm(name)
          );
          if (existingIdx >= 0) {
            if (policy === 'skip') {
              result.skipped++;
              return;
            }
            if (policy === 'update') {
              next[existingIdx] = {
                ...next[existingIdx],
                position: String(r.position || next[existingIdx].position),
                department: String(r.department || next[existingIdx].department),
                phone: String(r.phone || next[existingIdx].phone),
                email: String(r.email || next[existingIdx].email),
                basicSalary: r.salary !== undefined ? Number(r.salary) || 0 : next[existingIdx].basicSalary
              };
              result.updated++;
              return;
            }
          }
          next.unshift({
            id: `emp-imp-${ts}-${idx}`,
            companyId,
            employeeCode: `EMP-${ts.slice(-3)}-${idx + 1}`,
            name,
            position: String(r.position || (language === 'ar' ? 'موظف' : 'Staff')),
            department: String(r.department || (language === 'ar' ? 'الإدارة العامة' : 'General')),
            email: String(r.email || ''),
            phone: String(r.phone || ''),
            joinDate: normalizeDateValue(r.joinDate),
            basicSalary: Math.max(0, Number(r.salary) || 0),
            housingAllowance: 0,
            transportAllowance: 0,
            todayStatus: 'present',
            isActive: true
          });
          result.inserted++;
        });
        setAllEmployees(next);
        break;
      }

      case 'sales_invoices':
      case 'quotes':
      case 'sales_orders': {
        const docType: DocumentType =
          entityKey === 'quotes' ? 'quote' : entityKey === 'sales_orders' ? 'sales_order' : 'invoice';
        const groups = new Map<string, Record<string, any>[]>();
        rows.forEach(r => {
          const docNo = String(r.number || '').trim();
          if (!docNo) return;
          const list = groups.get(docNo) || [];
          list.push(r);
          groups.set(docNo, list);
        });

        const nextAllInvoices = [...allInvoices];
        let idxCounter = 0;
        groups.forEach((docRows, docNo) => {
          const first = docRows[0];
          const existingIdx = nextAllInvoices.findIndex(
            inv => (inv.companyId || 'comp-1') === companyId && norm(inv.number) === norm(docNo) && inv.type === docType
          );
          if (existingIdx >= 0 && policy === 'skip') {
            result.skipped++;
            return;
          }
          const clientMatch = clients.find(c => norm(c.name) === norm(first.clientName));
          const items: InvoiceItem[] = docRows.map((dr, lIdx) => {
            const invItem =
              (dr.itemSku && inventory.find(i => norm(i.sku) === norm(dr.itemSku))) ||
              inventory.find(i => norm(i.name) === norm(dr.description));
            const qty = Math.max(0.01, Number(dr.quantity) || 1);
            const price = Math.max(0, Number(dr.unitPrice) || 0);
            const discPct = Math.max(0, Number(dr.discountPercent) || 0);
            const taxPct = dr.taxPercent !== undefined ? Math.max(0, Number(dr.taxPercent) || 0) : settings.taxRate;
            const net = qty * price * (1 - discPct / 100);
            const total = Math.round(net * (1 + taxPct / 100) * 100) / 100;
            return {
              id: `it-imp-${ts}-${idxCounter}-${lIdx}`,
              productId: invItem?.id,
              description: String(dr.description || invItem?.name || ''),
              quantity: qty,
              unitPrice: price,
              discountPercent: discPct,
              taxPercent: taxPct,
              total
            };
          });
          const subtotal = Math.round(items.reduce((s, it) => s + it.quantity * it.unitPrice, 0) * 100) / 100;
          const totalDiscount =
            Math.round(
              items.reduce((s, it) => s + it.quantity * it.unitPrice * (it.discountPercent / 100), 0) * 100
            ) / 100;
          const grandTotal = Math.round(items.reduce((s, it) => s + it.total, 0) * 100) / 100;
          const totalTax = Math.max(0, Math.round((grandTotal - (subtotal - totalDiscount)) * 100) / 100);
          const amountPaid = docType === 'invoice' ? Math.min(grandTotal, Math.max(0, Number(first.amountPaid) || 0)) : 0;
          const status: InvoiceStatus =
            docType === 'quote' || docType === 'sales_order'
              ? 'submitted'
              : amountPaid >= grandTotal && grandTotal > 0
              ? 'paid'
              : amountPaid > 0
              ? 'partial'
              : 'submitted';

          const docObj: Invoice = {
            id: existingIdx >= 0 && policy === 'update' ? nextAllInvoices[existingIdx].id : `inv-imp-${ts}-${idxCounter}`,
            companyId,
            number: docNo,
            type: docType,
            clientId: clientMatch?.id || '',
            clientName: String(first.clientName || clientMatch?.name || ''),
            clientTaxNumber: clientMatch?.taxNumber,
            clientPhone: clientMatch?.phone,
            clientEmail: clientMatch?.email,
            issueDate: normalizeDateValue(first.issueDate),
            dueDate: normalizeDateValue(first.dueDate || first.issueDate),
            items,
            subtotal,
            totalDiscount,
            totalTax,
            grandTotal,
            amountPaid,
            status,
            warehouseId: resolveCompanyDefaultWhId(companyId),
            notes: String(first.notes || ''),
            createdAt: nowIso
          };

          if (existingIdx >= 0 && policy === 'update') {
            nextAllInvoices[existingIdx] = docObj;
            result.updated++;
          } else {
            nextAllInvoices.unshift(docObj);
            result.inserted++;
          }
          idxCounter++;
        });

        setAllInvoices(nextAllInvoices);
        setAllClients(prev => refreshClientBalances(nextAllInvoices, prev));
        break;
      }

      case 'purchase_invoices':
      case 'purchase_orders': {
        const docType = entityKey === 'purchase_orders' ? 'purchase_order' : 'purchase_invoice';
        const groups = new Map<string, Record<string, any>[]>();
        rows.forEach(r => {
          const docNo = String(r.number || '').trim();
          if (!docNo) return;
          const list = groups.get(docNo) || [];
          list.push(r);
          groups.set(docNo, list);
        });

        const nextAllBills = [...allPurchaseInvoices];
        let idxCounter = 0;
        groups.forEach((docRows, docNo) => {
          const first = docRows[0];
          const existingIdx = nextAllBills.findIndex(
            b =>
              (b.companyId || 'comp-1') === companyId &&
              norm(b.billNumber) === norm(docNo) &&
              (b.docType || 'purchase_invoice') === docType
          );
          if (existingIdx >= 0 && policy === 'skip') {
            result.skipped++;
            return;
          }
          const supMatch = suppliers.find(s => norm(s.name) === norm(first.supplierName));
          const items: InvoiceItem[] = docRows.map((dr, lIdx) => {
            const invItem =
              (dr.itemSku && inventory.find(i => norm(i.sku) === norm(dr.itemSku))) ||
              inventory.find(i => norm(i.name) === norm(dr.description));
            const qty = Math.max(0.01, Number(dr.quantity) || 1);
            const price = Math.max(0, Number(dr.unitPrice) || 0);
            const taxPct = dr.taxPercent !== undefined ? Math.max(0, Number(dr.taxPercent) || 0) : settings.taxRate;
            const total = Math.round(qty * price * (1 + taxPct / 100) * 100) / 100;
            return {
              id: `pit-imp-${ts}-${idxCounter}-${lIdx}`,
              productId: invItem?.id,
              description: String(dr.description || invItem?.name || ''),
              quantity: qty,
              unitPrice: price,
              discountPercent: 0,
              taxPercent: taxPct,
              total
            };
          });
          const subtotal = Math.round(items.reduce((s, it) => s + it.quantity * it.unitPrice, 0) * 100) / 100;
          const grandTotal = Math.round(items.reduce((s, it) => s + it.total, 0) * 100) / 100;
          const totalTax = Math.max(0, Math.round((grandTotal - subtotal) * 100) / 100);
          const amountPaid = docType === 'purchase_invoice' ? Math.min(grandTotal, Math.max(0, Number(first.amountPaid) || 0)) : 0;
          const status: PurchaseInvoice['status'] =
            docType === 'purchase_order'
              ? 'submitted'
              : amountPaid >= grandTotal && grandTotal > 0
              ? 'paid'
              : amountPaid > 0
              ? 'partial'
              : 'submitted';

          const billObj: PurchaseInvoice = {
            id: existingIdx >= 0 && policy === 'update' ? nextAllBills[existingIdx].id : `pinv-imp-${ts}-${idxCounter}`,
            companyId,
            docType,
            billNumber: docNo,
            supplierId: supMatch?.id || '',
            supplierName: String(first.supplierName || supMatch?.name || ''),
            billDate: normalizeDateValue(first.issueDate),
            dueDate: normalizeDateValue(first.dueDate || first.issueDate),
            items,
            subtotal,
            totalTax,
            grandTotal,
            amountPaid,
            status,
            warehouseId: resolveCompanyDefaultWhId(companyId),
            createdAt: nowIso
          };

          if (existingIdx >= 0 && policy === 'update') {
            nextAllBills[existingIdx] = billObj;
            result.updated++;
          } else {
            nextAllBills.unshift(billObj);
            result.inserted++;
          }
          idxCounter++;
        });

        setAllPurchaseInvoices(nextAllBills);
        setAllSuppliers(prev => refreshSupplierBalances(nextAllBills, prev));
        break;
      }

      case 'journal_entries': {
        const groups = new Map<string, Record<string, any>[]>();
        rows.forEach(r => {
          const jvNo = String(r.entryNumber || '').trim();
          if (!jvNo) return;
          const list = groups.get(jvNo) || [];
          list.push(r);
          groups.set(jvNo, list);
        });

        const next = [...allJournalEntries];
        let idxCounter = 0;
        groups.forEach((jvRows, jvNo) => {
          const first = jvRows[0];
          const existingIdx = next.findIndex(
            j => (j.companyId || 'comp-1') === companyId && norm(j.entryNumber) === norm(jvNo)
          );
          if (existingIdx >= 0 && policy === 'skip') {
            result.skipped++;
            return;
          }
          const lines: JournalEntryLine[] = jvRows.map((jr, lIdx) => {
            const acc = chartOfAccounts.find(a => norm(a.code) === norm(jr.accountCode));
            return {
              id: `jvl-imp-${ts}-${idxCounter}-${lIdx}`,
              accountId: acc?.id || '',
              accountCode: String(jr.accountCode || acc?.code || ''),
              accountName: String(jr.accountName || acc?.nameAr || jr.accountCode || ''),
              debit: Math.max(0, Number(jr.debit) || 0),
              credit: Math.max(0, Number(jr.credit) || 0)
            };
          });
          const totalDebit = Math.round(lines.reduce((s, l) => s + l.debit, 0) * 100) / 100;
          const totalCredit = Math.round(lines.reduce((s, l) => s + l.credit, 0) * 100) / 100;
          const dateStr = normalizeDateValue(first.date);
          const jvObj: JournalEntry = {
            id: existingIdx >= 0 && policy === 'update' ? next[existingIdx].id : `jv-imp-${ts}-${idxCounter}`,
            companyId,
            entryNumber: jvNo,
            date: dateStr,
            postingDate: dateStr,
            lines,
            totalDebit,
            totalCredit,
            status: Math.abs(totalDebit - totalCredit) < 0.01 ? 'submitted' : 'draft',
            remarks: String(first.remarks || ''),
            createdAt: nowIso
          };
          if (existingIdx >= 0 && policy === 'update') {
            next[existingIdx] = jvObj;
            result.updated++;
          } else {
            next.unshift(jvObj);
            result.inserted++;
          }
          idxCounter++;
        });
        setAllJournalEntries(next);
        break;
      }

      case 'payment_entries': {
        const defBankAccId = getDefaultCompanyBankAccountId();
        const next = [...allPaymentEntries];
        rows.forEach((r, idx) => {
          const pNo = String(r.paymentNumber || '').trim();
          if (!pNo) return;
          const existingIdx = next.findIndex(
            p => (p.companyId || 'comp-1') === companyId && norm(p.paymentNumber) === norm(pNo)
          );
          if (existingIdx >= 0 && policy === 'skip') {
            result.skipped++;
            return;
          }
          const tNorm = norm(r.type);
          const type: 'receive' | 'pay' =
            tNorm.includes('صرف') || tNorm === 'pay' ? 'pay' : 'receive';
          const ptNorm = norm(r.partyType);
          const partyType: PaymentEntry['partyType'] =
            ptNorm.includes('مورد') || ptNorm === 'supplier'
              ? 'supplier'
              : ptNorm.includes('موظف') || ptNorm === 'employee'
              ? 'employee'
              : ptNorm.includes('مصروف') || ptNorm === 'other' || ptNorm === 'expense'
              ? 'other'
              : 'client';
          const partyName = String(r.partyName || '').trim();
          const partyId =
            partyType === 'client'
              ? clients.find(c => norm(c.name) === norm(partyName))?.id
              : partyType === 'supplier'
              ? suppliers.find(s => norm(s.name) === norm(partyName))?.id
              : partyType === 'employee'
              ? employees.find(e => norm(e.name) === norm(partyName))?.id
              : undefined;
          const pObj: PaymentEntry = {
            id: existingIdx >= 0 && policy === 'update' ? next[existingIdx].id : `pay-imp-${ts}-${idx}`,
            companyId,
            paymentNumber: pNo,
            type,
            partyType,
            partyId,
            partyName,
            amount: Math.max(0, Number(r.amount) || 0),
            date: normalizeDateValue(r.date),
            modeOfPayment: String(r.modeOfPayment || 'cash'),
            bankOrCashAccountId: defBankAccId,
            remarks: String(r.remarks || ''),
            status: 'confirmed',
            createdAt: nowIso
          };
          if (existingIdx >= 0 && policy === 'update') {
            next[existingIdx] = pObj;
            result.updated++;
          } else {
            next.unshift(pObj);
            result.inserted++;
          }
        });
        setAllPaymentEntries(next);
        break;
      }

      case 'pos_profiles': {
        const next = [...allPosProfiles];
        const defaultWhId = resolveCompanyDefaultWhId(companyId);
        const defaultWhName = warehouses.find(w => w.id === defaultWhId)?.name || 'المستودع الرئيسي';
        const defaultPmIds = paymentMethods.filter(pm => pm.isActive).map(pm => pm.id);
        rows.forEach((r, idx) => {
          const code = String(r.code || '').trim();
          const nameAr = String(r.nameAr || '').trim();
          if (!code || !nameAr) return;
          const existingIdx = next.findIndex(
            p => (p.companyId || 'comp-1') === companyId && norm(p.code) === norm(code)
          );
          const whMatch = warehouses.find(
            w => norm(w.name) === norm(r.warehouseName) || norm(w.code) === norm(r.warehouseName)
          );
          const cliMatch = r.defaultClientName
            ? clients.find(c => norm(c.name) === norm(r.defaultClientName))
            : undefined;
          if (existingIdx >= 0) {
            if (policy === 'skip') {
              result.skipped++;
              return;
            }
            if (policy === 'update') {
              const ex = next[existingIdx];
              next[existingIdx] = {
                ...ex,
                nameAr,
                nameEn: String(r.nameEn || ex.nameEn || ''),
                warehouseId: whMatch?.id || ex.warehouseId,
                warehouseName: String(r.warehouseName || whMatch?.name || ex.warehouseName),
                defaultClientId: cliMatch?.id || ex.defaultClientId,
                defaultClientName: String(r.defaultClientName || cliMatch?.name || ex.defaultClientName || ''),
                applyTax: r.applyTax !== undefined ? normalizeBooleanValue(r.applyTax) : ex.applyTax,
                allowDiscount: r.allowDiscount !== undefined ? normalizeBooleanValue(r.allowDiscount) : ex.allowDiscount,
                maxDiscountPercent:
                  r.maxDiscountPercent !== undefined ? Math.max(0, Number(r.maxDiscountPercent) || 0) : ex.maxDiscountPercent,
                defaultOpeningFloat:
                  r.defaultOpeningFloat !== undefined ? Math.max(0, Number(r.defaultOpeningFloat) || 0) : ex.defaultOpeningFloat,
                isActive: r.isActive !== undefined ? normalizeBooleanValue(r.isActive) : ex.isActive
              };
              result.updated++;
              return;
            }
          }
          next.unshift({
            id: `posp-imp-${ts}-${idx}`,
            companyId,
            code,
            nameAr,
            nameEn: String(r.nameEn || ''),
            warehouseId: whMatch?.id || defaultWhId,
            warehouseName: whMatch?.name || String(r.warehouseName || defaultWhName),
            defaultClientId: cliMatch?.id,
            defaultClientName: String(r.defaultClientName || cliMatch?.name || 'عميل نقدي'),
            allowedPaymentMethodIds: defaultPmIds,
            applyTax: r.applyTax !== undefined ? normalizeBooleanValue(r.applyTax) : true,
            allowDiscount: r.allowDiscount !== undefined ? normalizeBooleanValue(r.allowDiscount) : true,
            maxDiscountPercent: Math.max(0, Number(r.maxDiscountPercent) || 0),
            allowNegativeStock: false,
            autoPrintReceipt: true,
            defaultOpeningFloat: Math.max(0, Number(r.defaultOpeningFloat) || 0),
            isActive: r.isActive !== undefined ? normalizeBooleanValue(r.isActive) : true,
            createdAt: nowIso
          });
          result.inserted++;
        });
        setAllPosProfiles(next);
        break;
      }

      case 'pos_invoices': {
        const groups = new Map<string, Record<string, any>[]>();
        rows.forEach(r => {
          const no = String(r.posInvoiceNo || '').trim();
          if (!no) return;
          const list = groups.get(no) || [];
          list.push(r);
          groups.set(no, list);
        });
        const next = [...allPosInvoices];
        const fallbackProfile = posProfiles[0];
        const fallbackPm = paymentMethods.find(pm => pm.isActive) || paymentMethods[0];
        let idxCounter = 0;
        groups.forEach((docRows, docNo) => {
          const first = docRows[0];
          const existingIdx = next.findIndex(
            pi => (pi.companyId || 'comp-1') === companyId && norm(pi.posInvoiceNo) === norm(docNo)
          );
          if (existingIdx >= 0 && policy === 'skip') {
            result.skipped++;
            return;
          }
          const profMatch =
            posProfiles.find(
              p => norm(p.nameAr) === norm(first.posProfileName) || norm(p.code) === norm(first.posProfileName)
            ) || fallbackProfile;
          const cliMatch = first.clientName
            ? clients.find(c => norm(c.name) === norm(first.clientName))
            : undefined;
          const items: PosInvoiceItem[] = docRows.map((dr, lIdx) => {
            const invItem =
              (dr.itemSku && inventory.find(i => norm(i.sku) === norm(dr.itemSku))) ||
              inventory.find(i => norm(i.name) === norm(dr.itemName));
            const qty = Math.max(0.01, Number(dr.quantity) || 1);
            const price = Math.max(0, Number(dr.unitPrice) || invItem?.salePrice || 0);
            const taxPct = dr.taxPercent !== undefined ? Math.max(0, Number(dr.taxPercent) || 0) : 0;
            const net = qty * price;
            const taxAmount = Math.round(net * (taxPct / 100) * 100) / 100;
            return {
              id: `pitm-imp-${ts}-${idxCounter}-${lIdx}`,
              productId: invItem?.id || '',
              sku: String(dr.itemSku || invItem?.sku || ''),
              name: String(dr.itemName || invItem?.name || ''),
              unit: invItem?.unit || 'قطعة',
              quantity: qty,
              unitPrice: price,
              discountPercent: 0,
              discountAmount: 0,
              taxPercent: taxPct,
              taxAmount,
              lineTotal: Math.round((net + taxAmount) * 100) / 100
            };
          });
          const subtotal = Math.round(items.reduce((s, it) => s + it.quantity * it.unitPrice, 0) * 100) / 100;
          const totalTax = Math.round(items.reduce((s, it) => s + it.taxAmount, 0) * 100) / 100;
          const grandTotal = Math.round(items.reduce((s, it) => s + it.lineTotal, 0) * 100) / 100;
          const paidAmount =
            first.paidAmount !== undefined && Number(first.paidAmount) > 0
              ? Math.max(0, Number(first.paidAmount) || 0)
              : grandTotal;
          const docObj: PosInvoice = {
            id: existingIdx >= 0 && policy === 'update' ? next[existingIdx].id : `posinv-imp-${ts}-${idxCounter}`,
            companyId,
            posInvoiceNo: docNo,
            posProfileId: profMatch?.id || '',
            posProfileName: profMatch?.nameAr || String(first.posProfileName || 'POS'),
            warehouseId: profMatch?.warehouseId || resolveCompanyDefaultWhId(companyId),
            warehouseName: profMatch?.warehouseName,
            cashierName: String(first.cashierName || currentUser?.name || ''),
            clientId: cliMatch?.id,
            clientName: String(first.clientName || cliMatch?.name || 'عميل نقدي'),
            postingDate: normalizeDateValue(first.postingDate),
            postingTime: '12:00',
            items,
            subtotal,
            discountType: 'percent',
            discountValue: 0,
            totalDiscount: 0,
            taxPercent: items[0]?.taxPercent || 0,
            totalTax,
            grandTotal,
            payments:
              paidAmount > 0 && fallbackPm
                ? [
                    {
                      paymentMethodId: fallbackPm.id,
                      paymentMethodName: fallbackPm.nameAr,
                      modeCode: fallbackPm.type,
                      amount: paidAmount
                    }
                  ]
                : [],
            paidAmount,
            changeDue: Math.max(0, Math.round((paidAmount - grandTotal) * 100) / 100),
            status: 'paid',
            createdAt: nowIso
          };
          if (existingIdx >= 0 && policy === 'update') {
            next[existingIdx] = docObj;
            result.updated++;
          } else {
            next.unshift(docObj);
            result.inserted++;
          }
          idxCounter++;
        });
        setAllPosInvoices(next);
        break;
      }

      case 'stock_entries': {
        const next = [...allStockEntries];
        rows.forEach((r, idx) => {
          const entryNo = String(r.entryNumber || '').trim();
          if (!entryNo) return;
          const existingIdx = next.findIndex(
            s => (s.companyId || 'comp-1') === companyId && norm(s.entryNumber) === norm(entryNo)
          );
          if (existingIdx >= 0 && policy === 'skip') {
            result.skipped++;
            return;
          }
          const tNorm = norm(r.type);
          const type: StockEntry['type'] =
            tNorm.includes('صرف') || tNorm === 'issue'
              ? 'issue'
              : tNorm.includes('تحويل') || tNorm === 'transfer'
              ? 'transfer'
              : 'receipt';
          const invItem =
            (Boolean(r.itemSku) && inventory.find(i => norm(i.sku) === norm(r.itemSku))) ||
            inventory.find(i => norm(i.name) === norm(r.itemName));
          const srcWh = r.sourceWarehouseCode
            ? warehouses.find(w => norm(w.code) === norm(r.sourceWarehouseCode) || norm(w.name) === norm(r.sourceWarehouseCode))
            : undefined;
          const dstWh = r.targetWarehouseCode
            ? warehouses.find(w => norm(w.code) === norm(r.targetWarehouseCode) || norm(w.name) === norm(r.targetWarehouseCode))
            : undefined;
          const qty = Math.max(0.01, Number(r.quantity) || 1);
          const unitCost = Math.max(0, Number(r.unitCost) || invItem?.costPrice || 0);
          const totalCost = Math.round(qty * unitCost * 100) / 100;
          const obj: StockEntry = {
            id: existingIdx >= 0 && policy === 'update' ? next[existingIdx].id : `se-imp-${ts}-${idx}`,
            companyId,
            entryNumber: entryNo,
            type,
            date: normalizeDateValue(r.date),
            sourceWarehouseId: srcWh?.id,
            targetWarehouseId: dstWh?.id || (type === 'receipt' ? resolveCompanyDefaultWhId(companyId) : undefined),
            itemId: invItem?.id || '',
            itemName: String(r.itemName || invItem?.name || ''),
            quantity: qty,
            unitCost,
            totalCost,
            items: [
              {
                id: `sel-imp-${ts}-${idx}`,
                itemId: invItem?.id || '',
                itemName: String(r.itemName || invItem?.name || ''),
                sku: String(r.itemSku || invItem?.sku || ''),
                unit: invItem?.unit || 'قطعة',
                quantity: qty,
                unitCost,
                totalCost
              }
            ],
            referenceDoc: String(r.referenceDoc || ''),
            notes: String(r.notes || ''),
            createdAt: nowIso
          };
          if (existingIdx >= 0 && policy === 'update') {
            next[existingIdx] = obj;
            result.updated++;
          } else {
            next.unshift(obj);
            result.inserted++;
          }
        });
        setAllStockEntries(next);
        break;
      }

      case 'workstations': {
        const next = [...allWorkstations];
        rows.forEach((r, idx) => {
          const code = String(r.code || '').trim();
          const nameAr = String(r.nameAr || '').trim();
          if (!code || !nameAr) return;
          const existingIdx = next.findIndex(
            w => (w.companyId || 'comp-1') === companyId && norm(w.code) === norm(code)
          );
          const labor = Math.max(0, Number(r.hourRateLabor) || 0);
          const elec = Math.max(0, Number(r.hourRateElectricity) || 0);
          const rent = Math.max(0, Number(r.hourRateRent) || 0);
          if (existingIdx >= 0) {
            if (policy === 'skip') {
              result.skipped++;
              return;
            }
            if (policy === 'update') {
              const ex = next[existingIdx];
              const newLabor = r.hourRateLabor !== undefined ? labor : ex.hourRateLabor;
              const newElec = r.hourRateElectricity !== undefined ? elec : ex.hourRateElectricity;
              const newRent = r.hourRateRent !== undefined ? rent : ex.hourRateRent;
              next[existingIdx] = {
                ...ex,
                nameAr,
                workstationType: String(r.workstationType || ex.workstationType),
                hourRateLabor: newLabor,
                hourRateElectricity: newElec,
                hourRateRent: newRent,
                totalHourRate: newLabor + newElec + newRent,
                workingHoursPerDay: Math.max(1, Number(r.workingHoursPerDay) || ex.workingHoursPerDay),
                productionCapacity: Math.max(0, Number(r.productionCapacity) || ex.productionCapacity)
              };
              result.updated++;
              return;
            }
          }
          next.unshift({
            id: `ws-imp-${ts}-${idx}`,
            companyId,
            code,
            nameAr,
            workstationType: String(r.workstationType || 'تجميع'),
            hourRateLabor: labor,
            hourRateElectricity: elec,
            hourRateRent: rent,
            totalHourRate: labor + elec + rent,
            workingHoursPerDay: Math.max(1, Number(r.workingHoursPerDay) || 8),
            productionCapacity: Math.max(0, Number(r.productionCapacity) || 0),
            status: 'active',
            createdAt: nowIso
          });
          result.inserted++;
        });
        setAllWorkstations(next);
        break;
      }

      case 'boms': {
        const groups = new Map<string, Record<string, any>[]>();
        rows.forEach(r => {
          const bomNo = String(r.bomNo || '').trim();
          if (!bomNo) return;
          const list = groups.get(bomNo) || [];
          list.push(r);
          groups.set(bomNo, list);
        });
        const next = [...allBoms];
        let idxCounter = 0;
        groups.forEach((bomRows, bomNo) => {
          const first = bomRows[0];
          const existingIdx = next.findIndex(
            b => (b.companyId || 'comp-1') === companyId && norm(b.bomNo) === norm(bomNo)
          );
          if (existingIdx >= 0 && policy === 'skip') {
            result.skipped++;
            return;
          }
          const finishedItem = inventory.find(i => norm(i.name) === norm(first.itemName));
          const items: BomItemLine[] = bomRows.map((br, lIdx) => {
            const rawMat =
              (br.rawMaterialSku && inventory.find(i => norm(i.sku) === norm(br.rawMaterialSku))) ||
              inventory.find(i => norm(i.name) === norm(br.rawMaterialName));
            const qty = Math.max(0.0001, Number(br.rawQty) || 1);
            const rate = Math.max(0, Number(br.rawRate) || rawMat?.costPrice || 0);
            return {
              id: `boml-imp-${ts}-${idxCounter}-${lIdx}`,
              itemId: rawMat?.id,
              itemCode: String(br.rawMaterialSku || rawMat?.sku || ''),
              itemName: String(br.rawMaterialName || rawMat?.name || ''),
              qty,
              uom: String(br.rawUom || rawMat?.unit || 'قطعة'),
              rate,
              amount: Math.round(qty * rate * 100) / 100
            };
          });
          const quantity = Math.max(1, Number(first.quantity) || 1);
          const rawMaterialCost = Math.round(items.reduce((s, it) => s + it.amount, 0) * 100) / 100;
          const operatingCost = Math.max(0, Number(first.operatingCost) || 0);
          const totalCost = Math.round((rawMaterialCost + operatingCost) * 100) / 100;
          const bomObj: BillOfMaterials = {
            id: existingIdx >= 0 && policy === 'update' ? next[existingIdx].id : `bom-imp-${ts}-${idxCounter}`,
            companyId,
            bomNo,
            itemId: finishedItem?.id,
            itemName: String(first.itemName || finishedItem?.name || ''),
            quantity,
            uom: String(first.uom || finishedItem?.unit || 'قطعة'),
            warehouseId: resolveCompanyDefaultWhId(companyId),
            items,
            rawMaterialCost,
            operatingCost,
            totalCost,
            unitCost: Math.round((totalCost / quantity) * 100) / 100,
            isActive: true,
            isDefault: true,
            createdAt: nowIso
          };
          if (existingIdx >= 0 && policy === 'update') {
            next[existingIdx] = bomObj;
            result.updated++;
          } else {
            next.unshift(bomObj);
            result.inserted++;
          }
          idxCounter++;
        });
        setAllBoms(next);
        break;
      }

      case 'work_orders': {
        const next = [...allWorkOrders];
        rows.forEach((r, idx) => {
          const woNo = String(r.workOrderNo || '').trim();
          const prodName = String(r.productionItemName || '').trim();
          if (!woNo || !prodName) return;
          const existingIdx = next.findIndex(
            w => (w.companyId || 'comp-1') === companyId && norm(w.workOrderNo) === norm(woNo)
          );
          if (existingIdx >= 0 && policy === 'skip') {
            result.skipped++;
            return;
          }
          const prodItem = inventory.find(i => norm(i.name) === norm(prodName));
          const bomMatch = r.bomNo ? boms.find(b => norm(b.bomNo) === norm(r.bomNo)) : undefined;
          const qtyToMfg = Math.max(1, Number(r.qtyToManufacture) || 1);
          const producedQty = Math.max(0, Number(r.producedQty) || 0);
          const estCost = Math.max(0, Number(r.estimatedCost) || (bomMatch ? bomMatch.unitCost * qtyToMfg : 0));
          const statusVal: WorkOrder['status'] =
            r.status === 'draft' ||
            r.status === 'not_started' ||
            r.status === 'in_progress' ||
            r.status === 'completed' ||
            r.status === 'stopped' ||
            r.status === 'cancelled'
              ? r.status
              : 'not_started';
          const obj: WorkOrder = {
            id: existingIdx >= 0 && policy === 'update' ? next[existingIdx].id : `wo-imp-${ts}-${idx}`,
            companyId,
            workOrderNo: woNo,
            productionItemId: prodItem?.id,
            productionItemName: prodName,
            bomId: bomMatch?.id,
            bomNo: String(r.bomNo || bomMatch?.bomNo || ''),
            qtyToManufacture: qtyToMfg,
            producedQty,
            materialTransferredQty: producedQty,
            plannedStartDate: normalizeDateValue(r.plannedStartDate),
            expectedDeliveryDate: normalizeDateValue(r.expectedDeliveryDate || r.plannedStartDate),
            estimatedCost: estCost,
            actualCost: estCost,
            status: statusVal,
            createdAt: nowIso
          };
          if (existingIdx >= 0 && policy === 'update') {
            next[existingIdx] = obj;
            result.updated++;
          } else {
            next.unshift(obj);
            result.inserted++;
          }
        });
        setAllWorkOrders(next);
        break;
      }

      case 'job_cards': {
        const next = [...allJobCards];
        rows.forEach((r, idx) => {
          const jcNo = String(r.jobCardNo || '').trim();
          const opName = String(r.operationName || '').trim();
          if (!jcNo || !opName) return;
          const existingIdx = next.findIndex(
            j => (j.companyId || 'comp-1') === companyId && norm(j.jobCardNo) === norm(jcNo)
          );
          if (existingIdx >= 0 && policy === 'skip') {
            result.skipped++;
            return;
          }
          const woMatch = r.workOrderNo ? workOrders.find(w => norm(w.workOrderNo) === norm(r.workOrderNo)) : undefined;
          const wsMatch = r.workstationName
            ? workstations.find(w => norm(w.nameAr) === norm(r.workstationName) || norm(w.code) === norm(r.workstationName))
            : undefined;
          const empMatch = r.employeeName ? employees.find(e => norm(e.name) === norm(r.employeeName)) : undefined;
          const statusVal: JobCard['status'] =
            r.status === 'open' || r.status === 'in_progress' || r.status === 'completed' || r.status === 'on_hold'
              ? r.status
              : 'open';
          const obj: JobCard = {
            id: existingIdx >= 0 && policy === 'update' ? next[existingIdx].id : `jc-imp-${ts}-${idx}`,
            companyId,
            jobCardNo: jcNo,
            workOrderId: woMatch?.id,
            workOrderNo: String(r.workOrderNo || woMatch?.workOrderNo || ''),
            operationName: opName,
            workstationId: wsMatch?.id,
            workstationName: String(r.workstationName || wsMatch?.nameAr || ''),
            employeeId: empMatch?.id,
            employeeName: String(r.employeeName || empMatch?.name || ''),
            forQuantity: Math.max(0, Number(r.forQuantity) || 0),
            completedQuantity: Math.max(0, Number(r.completedQuantity) || 0),
            timeSpentMinutes: Math.max(0, Number(r.timeSpentMinutes) || 0),
            postingDate: normalizeDateValue(r.postingDate),
            status: statusVal,
            createdAt: nowIso
          };
          if (existingIdx >= 0 && policy === 'update') {
            next[existingIdx] = obj;
            result.updated++;
          } else {
            next.unshift(obj);
            result.inserted++;
          }
        });
        setAllJobCards(next);
        break;
      }

      case 'crm_leads': {
        const next = [...allCrmLeads];
        rows.forEach((r, idx) => {
          const leadNo = String(r.leadNo || '').trim();
          const leadName = String(r.leadName || '').trim();
          if (!leadNo || !leadName) return;
          const existingIdx = next.findIndex(
            l => (l.companyId || 'comp-1') === companyId && norm(l.leadNo) === norm(leadNo)
          );
          if (existingIdx >= 0 && policy === 'skip') {
            result.skipped++;
            return;
          }
          const src: CrmLead['source'] =
            r.source === 'website' ||
            r.source === 'referral' ||
            r.source === 'social' ||
            r.source === 'cold_call' ||
            r.source === 'exhibition' ||
            r.source === 'campaign'
              ? r.source
              : 'other';
          const statusVal: CrmLead['status'] =
            r.status === 'lead' ||
            r.status === 'open' ||
            r.status === 'replied' ||
            r.status === 'interested' ||
            r.status === 'converted' ||
            r.status === 'do_not_contact'
              ? r.status
              : 'open';
          const obj: CrmLead = {
            id: existingIdx >= 0 && policy === 'update' ? next[existingIdx].id : `lead-imp-${ts}-${idx}`,
            companyId,
            leadNo,
            leadName,
            companyName: String(r.companyName || ''),
            phone: String(r.phone || ''),
            email: String(r.email || ''),
            source: src,
            estimatedValue: Math.max(0, Number(r.estimatedValue) || 0),
            status: statusVal,
            createdAt: nowIso
          };
          if (existingIdx >= 0 && policy === 'update') {
            next[existingIdx] = obj;
            result.updated++;
          } else {
            next.unshift(obj);
            result.inserted++;
          }
        });
        setAllCrmLeads(next);
        break;
      }

      case 'crm_opportunities': {
        const next = [...allCrmOpportunities];
        rows.forEach((r, idx) => {
          const oppNo = String(r.opportunityNo || '').trim();
          const title = String(r.title || '').trim();
          if (!oppNo || !title) return;
          const existingIdx = next.findIndex(
            o => (o.companyId || 'comp-1') === companyId && norm(o.opportunityNo) === norm(oppNo)
          );
          if (existingIdx >= 0 && policy === 'skip') {
            result.skipped++;
            return;
          }
          const cliMatch = clients.find(c => norm(c.name) === norm(r.partyName));
          const leadMatch = !cliMatch ? crmLeads.find(l => norm(l.leadName) === norm(r.partyName)) : undefined;
          const stageVal: CrmOpportunity['stage'] =
            r.stage === 'qualification' ||
            r.stage === 'proposal' ||
            r.stage === 'negotiation' ||
            r.stage === 'closed_won' ||
            r.stage === 'closed_lost'
              ? r.stage
              : 'qualification';
          const obj: CrmOpportunity = {
            id: existingIdx >= 0 && policy === 'update' ? next[existingIdx].id : `opp-imp-${ts}-${idx}`,
            companyId,
            opportunityNo: oppNo,
            title,
            opportunityFrom: cliMatch ? 'client' : 'lead',
            partyId: cliMatch?.id || leadMatch?.id,
            partyName: String(r.partyName || ''),
            stage: stageVal,
            probability: Math.min(100, Math.max(0, Number(r.probability) || 50)),
            opportunityAmount: Math.max(0, Number(r.opportunityAmount) || 0),
            expectedClosingDate: normalizeDateValue(r.expectedClosingDate),
            createdAt: nowIso
          };
          if (existingIdx >= 0 && policy === 'update') {
            next[existingIdx] = obj;
            result.updated++;
          } else {
            next.unshift(obj);
            result.inserted++;
          }
        });
        setAllCrmOpportunities(next);
        break;
      }

      case 'crm_campaigns': {
        const next = [...allCrmCampaigns];
        rows.forEach((r, idx) => {
          const code = String(r.code || '').trim();
          const name = String(r.name || '').trim();
          if (!code || !name) return;
          const existingIdx = next.findIndex(
            c => (c.companyId || 'comp-1') === companyId && norm(c.code) === norm(code)
          );
          if (existingIdx >= 0 && policy === 'skip') {
            result.skipped++;
            return;
          }
          const statusVal: CrmCampaign['status'] =
            r.status === 'planned' || r.status === 'active' || r.status === 'completed' || r.status === 'cancelled'
              ? r.status
              : 'active';
          const obj: CrmCampaign = {
            id: existingIdx >= 0 && policy === 'update' ? next[existingIdx].id : `cmp-imp-${ts}-${idx}`,
            companyId,
            code,
            name,
            channel: String(r.channel || ''),
            startDate: normalizeDateValue(r.startDate),
            budget: Math.max(0, Number(r.budget) || 0),
            actualCost: existingIdx >= 0 ? next[existingIdx].actualCost : 0,
            expectedRevenue: Math.max(0, Number(r.expectedRevenue) || 0),
            status: statusVal,
            createdAt: nowIso
          };
          if (existingIdx >= 0 && policy === 'update') {
            next[existingIdx] = obj;
            result.updated++;
          } else {
            next.unshift(obj);
            result.inserted++;
          }
        });
        setAllCrmCampaigns(next);
        break;
      }

      case 'contracts': {
        const next = [...allContracts];
        rows.forEach((r, idx) => {
          const cNo = String(r.contractNumber || '').trim();
          const title = String(r.title || '').trim();
          if (!cNo || !title) return;
          const existingIdx = next.findIndex(
            c => (c.companyId || 'comp-1') === companyId && norm(c.contractNumber) === norm(cNo)
          );
          if (existingIdx >= 0 && policy === 'skip') {
            result.skipped++;
            return;
          }
          const prjMatch = r.projectName ? projects.find(p => norm(p.title) === norm(r.projectName)) : undefined;
          const cliMatch = r.clientName ? clients.find(c => norm(c.name) === norm(r.clientName)) : undefined;
          const statusVal: ProjectContract['status'] =
            r.status === 'active' || r.status === 'completed' || r.status === 'on_hold' || r.status === 'terminated'
              ? r.status
              : 'active';
          const obj: ProjectContract = {
            id: existingIdx >= 0 && policy === 'update' ? next[existingIdx].id : `cnt-imp-${ts}-${idx}`,
            companyId,
            contractNumber: cNo,
            title,
            projectId: prjMatch?.id || '',
            projectName: String(r.projectName || prjMatch?.title || ''),
            clientId: cliMatch?.id || '',
            clientName: String(r.clientName || cliMatch?.name || ''),
            totalAmount: Math.max(0, Number(r.totalAmount) || 0),
            startDate: normalizeDateValue(r.startDate),
            endDate: normalizeDateValue(r.endDate || r.startDate),
            paymentTerms: String(r.paymentTerms || ''),
            status: statusVal,
            createdAt: nowIso
          };
          if (existingIdx >= 0 && policy === 'update') {
            next[existingIdx] = obj;
            result.updated++;
          } else {
            next.unshift(obj);
            result.inserted++;
          }
        });
        setAllContracts(next);
        break;
      }

      case 'project_tasks': {
        const next = [...allProjectTasks];
        rows.forEach((r, idx) => {
          const tNo = String(r.taskNumber || '').trim();
          const title = String(r.title || '').trim();
          if (!tNo || !title) return;
          const existingIdx = next.findIndex(
            t => (t.companyId || 'comp-1') === companyId && norm(t.taskNumber) === norm(tNo)
          );
          if (existingIdx >= 0 && policy === 'skip') {
            result.skipped++;
            return;
          }
          const prjMatch = r.projectName ? projects.find(p => norm(p.title) === norm(r.projectName)) : undefined;
          const empMatch = r.employeeName ? employees.find(e => norm(e.name) === norm(r.employeeName)) : undefined;
          const prioVal: ProjectTask['priority'] =
            r.priority === 'low' || r.priority === 'high' ? r.priority : 'medium';
          const statusVal: ProjectTask['status'] =
            r.status === 'pending' || r.status === 'in_progress' || r.status === 'completed' || r.status === 'cancelled'
              ? r.status
              : 'pending';
          const obj: ProjectTask = {
            id: existingIdx >= 0 && policy === 'update' ? next[existingIdx].id : `tsk-imp-${ts}-${idx}`,
            companyId,
            taskNumber: tNo,
            title,
            projectId: prjMatch?.id,
            projectName: String(r.projectName || prjMatch?.title || ''),
            employeeId: empMatch?.id || '',
            employeeName: String(r.employeeName || empMatch?.name || ''),
            taskType: String(r.taskType || 'other'),
            priority: prioVal,
            dueDate: normalizeDateValue(r.dueDate),
            status: statusVal,
            createdAt: nowIso
          };
          if (existingIdx >= 0 && policy === 'update') {
            next[existingIdx] = obj;
            result.updated++;
          } else {
            next.unshift(obj);
            result.inserted++;
          }
        });
        setAllProjectTasks(next);
        break;
      }

      case 'hr_attendance': {
        const next = [...allAttendanceRecords];
        rows.forEach((r, idx) => {
          const empName = String(r.employeeName || '').trim();
          if (!empName) return;
          const dateStr = normalizeDateValue(r.date);
          const empMatch = employees.find(e => norm(e.name) === norm(empName));
          const existingIdx = next.findIndex(
            a =>
              (a.companyId || 'comp-1') === companyId &&
              a.date === dateStr &&
              norm(a.employeeName) === norm(empName)
          );
          if (existingIdx >= 0 && policy === 'skip') {
            result.skipped++;
            return;
          }
          const st: AttendanceRecord['status'] =
            r.status === 'present' ||
            r.status === 'absent' ||
            r.status === 'half_day' ||
            r.status === 'leave' ||
            r.status === 'remote'
              ? r.status
              : 'present';
          const obj: AttendanceRecord = {
            id: existingIdx >= 0 && policy === 'update' ? next[existingIdx].id : `att-imp-${ts}-${idx}`,
            companyId,
            date: dateStr,
            employeeId: empMatch?.id || '',
            employeeName: empMatch?.name || empName,
            department: String(r.department || empMatch?.department || ''),
            status: st,
            checkIn: String(r.checkIn || ''),
            checkOut: String(r.checkOut || ''),
            workingHours: Math.max(0, Number(r.workingHours) || 0),
            createdAt: nowIso
          };
          if (existingIdx >= 0 && policy === 'update') {
            next[existingIdx] = obj;
            result.updated++;
          } else {
            next.unshift(obj);
            result.inserted++;
          }
        });
        setAllAttendanceRecords(next);
        break;
      }

      case 'salary_slips': {
        const next = [...allSalarySlips];
        rows.forEach((r, idx) => {
          const slipNo = String(r.slipNumber || '').trim();
          const empName = String(r.employeeName || '').trim();
          if (!slipNo || !empName) return;
          const existingIdx = next.findIndex(
            s => (s.companyId || 'comp-1') === companyId && norm(s.slipNumber) === norm(slipNo)
          );
          if (existingIdx >= 0 && policy === 'skip') {
            result.skipped++;
            return;
          }
          const empMatch = employees.find(e => norm(e.name) === norm(empName));
          const monthKey = String(r.monthKey || today.slice(0, 7)).trim();
          const yearNum = Number(monthKey.slice(0, 4)) || new Date().getFullYear();
          const basic = Math.max(0, Number(r.basicSalary) || empMatch?.basicSalary || 0);
          const housing = Math.max(0, Number(r.housingAllowance) || 0);
          const transport = Math.max(0, Number(r.transportAllowance) || 0);
          const bonuses = Math.max(0, Number(r.bonusesAmount) || 0);
          const totalDeductions = Math.max(0, Number(r.totalDeductions) || 0);
          const grossSalary = basic + housing + transport + bonuses;
          const netSalary =
            r.netSalary !== undefined && Number(r.netSalary) > 0
              ? Math.max(0, Number(r.netSalary) || 0)
              : Math.max(0, grossSalary - totalDeductions);
          const st: SalarySlipRecord['status'] =
            r.status === 'draft' || r.status === 'approved' || r.status === 'paid' || r.status === 'submitted'
              ? r.status
              : 'approved';
          const obj: SalarySlipRecord = {
            id: existingIdx >= 0 && policy === 'update' ? next[existingIdx].id : `sal-imp-${ts}-${idx}`,
            companyId,
            slipNumber: slipNo,
            employeeId: empMatch?.id || '',
            employeeName: empMatch?.name || empName,
            employeeCode: empMatch?.employeeCode,
            position: empMatch?.position || '',
            department: empMatch?.department || '',
            monthKey,
            month: monthKey,
            year: yearNum,
            workingDaysInMonth: 30,
            presentDays: 30,
            absentDays: 0,
            leaveDays: 0,
            lateMinutes: 0,
            overtimeHours: 0,
            basicSalary: basic,
            housingAllowance: housing,
            transportAllowance: transport,
            otherAllowances: 0,
            overtimeAmount: 0,
            bonusesAmount: bonuses,
            expenseReimbursement: 0,
            grossSalary,
            absenceDeduction: 0,
            lateDeduction: 0,
            penaltiesDeduction: 0,
            gosiDeduction: 0,
            taxDeduction: 0,
            otherDeductions: totalDeductions,
            totalDeductions,
            netSalary,
            status: st,
            createdAt: nowIso
          };
          if (existingIdx >= 0 && policy === 'update') {
            next[existingIdx] = obj;
            result.updated++;
          } else {
            next.unshift(obj);
            result.inserted++;
          }
        });
        setAllSalarySlips(next);
        break;
      }

      case 'maintenance_schedules': {
        const next = [...allMaintenanceSchedules];
        rows.forEach((r, idx) => {
          const schNo = String(r.scheduleNo || '').trim();
          const title = String(r.title || '').trim();
          if (!schNo || !title) return;
          const existingIdx = next.findIndex(
            s => (s.companyId || 'comp-1') === companyId && norm(s.scheduleNo) === norm(schNo)
          );
          if (existingIdx >= 0 && policy === 'skip') {
            result.skipped++;
            return;
          }
          const assetMatch = fixedAssets.find(a => norm(a.name) === norm(r.assetName) || norm(a.assetCode) === norm(r.assetName));
          const mType: MaintenanceSchedule['maintenanceType'] =
            r.maintenanceType === 'corrective' || r.maintenanceType === 'calibration' || r.maintenanceType === 'inspection'
              ? r.maintenanceType
              : 'preventive';
          const period: MaintenanceSchedule['periodicity'] =
            r.periodicity === 'weekly' ||
            r.periodicity === 'quarterly' ||
            r.periodicity === 'semi_annual' ||
            r.periodicity === 'annual'
              ? r.periodicity
              : 'monthly';
          const st: MaintenanceSchedule['status'] =
            r.status === 'paused' || r.status === 'completed' ? r.status : 'active';
          const obj: MaintenanceSchedule = {
            id: existingIdx >= 0 && policy === 'update' ? next[existingIdx].id : `msch-imp-${ts}-${idx}`,
            companyId,
            scheduleNo: schNo,
            title,
            assetId: assetMatch?.id,
            assetName: String(r.assetName || assetMatch?.name || ''),
            maintenanceType: mType,
            periodicity: period,
            startDate: normalizeDateValue(r.startDate),
            nextDueDate: normalizeDateValue(r.nextDueDate || r.startDate),
            status: st,
            createdAt: nowIso
          };
          if (existingIdx >= 0 && policy === 'update') {
            next[existingIdx] = obj;
            result.updated++;
          } else {
            next.unshift(obj);
            result.inserted++;
          }
        });
        setAllMaintenanceSchedules(next);
        break;
      }

      case 'maintenance_visits': {
        const next = [...allMaintenanceVisits];
        rows.forEach((r, idx) => {
          const visitNo = String(r.visitNo || '').trim();
          const assetName = String(r.assetName || '').trim();
          if (!visitNo || !assetName) return;
          const existingIdx = next.findIndex(
            v => (v.companyId || 'comp-1') === companyId && norm(v.visitNo) === norm(visitNo)
          );
          if (existingIdx >= 0 && policy === 'skip') {
            result.skipped++;
            return;
          }
          const assetMatch = fixedAssets.find(a => norm(a.name) === norm(assetName) || norm(a.assetCode) === norm(assetName));
          const parts = Math.max(0, Number(r.sparePartsCost) || 0);
          const labor = Math.max(0, Number(r.laborCost) || 0);
          const st: MaintenanceVisit['status'] =
            r.status === 'scheduled' || r.status === 'in_progress' || r.status === 'cancelled'
              ? r.status
              : 'completed';
          const obj: MaintenanceVisit = {
            id: existingIdx >= 0 && policy === 'update' ? next[existingIdx].id : `mvst-imp-${ts}-${idx}`,
            companyId,
            visitNo,
            assetId: assetMatch?.id,
            assetName,
            visitDate: normalizeDateValue(r.visitDate),
            technicianName: String(r.technicianName || ''),
            maintenanceType: 'corrective',
            priority: 'medium',
            workPerformed: String(r.workPerformed || ''),
            sparePartsCost: parts,
            laborCost: labor,
            totalCost: Math.round((parts + labor) * 100) / 100,
            status: st,
            createdAt: nowIso
          };
          if (existingIdx >= 0 && policy === 'update') {
            next[existingIdx] = obj;
            result.updated++;
          } else {
            next.unshift(obj);
            result.inserted++;
          }
        });
        setAllMaintenanceVisits(next);
        break;
      }

      case 'maintenance_issues': {
        const next = [...allMaintenanceIssues];
        rows.forEach((r, idx) => {
          const issueNo = String(r.issueNo || '').trim();
          const subject = String(r.subject || '').trim();
          if (!issueNo || !subject) return;
          const existingIdx = next.findIndex(
            i => (i.companyId || 'comp-1') === companyId && norm(i.issueNo) === norm(issueNo)
          );
          if (existingIdx >= 0 && policy === 'skip') {
            result.skipped++;
            return;
          }
          const assetMatch = fixedAssets.find(a => norm(a.name) === norm(r.assetName) || norm(a.assetCode) === norm(r.assetName));
          const prio: MaintenanceIssue['priority'] =
            r.priority === 'low' || r.priority === 'high' || r.priority === 'critical' ? r.priority : 'medium';
          const warranty: MaintenanceIssue['warrantyStatus'] =
            r.warrantyStatus === 'out_of_warranty' ? 'out_of_warranty' : 'under_warranty';
          const st: MaintenanceIssue['status'] =
            r.status === 'in_progress' || r.status === 'resolved' || r.status === 'closed' ? r.status : 'open';
          const obj: MaintenanceIssue = {
            id: existingIdx >= 0 && policy === 'update' ? next[existingIdx].id : `iss-imp-${ts}-${idx}`,
            companyId,
            issueNo,
            subject,
            assetId: assetMatch?.id,
            assetName: String(r.assetName || assetMatch?.name || ''),
            reportedBy: String(r.reportedBy || currentUser?.name || ''),
            reportedDate: normalizeDateValue(r.reportedDate),
            priority: prio,
            warrantyStatus: warranty,
            status: st,
            createdAt: nowIso
          };
          if (existingIdx >= 0 && policy === 'update') {
            next[existingIdx] = obj;
            result.updated++;
          } else {
            next.unshift(obj);
            result.inserted++;
          }
        });
        setAllMaintenanceIssues(next);
        break;
      }

      case 'medical_departments': {
        const next = [...allMedicalDepartments];
        rows.forEach((r, idx) => {
          const name = String(r.name || '').trim();
          if (!name) return;
          const existingIdx = next.findIndex(
            d => (d.companyId || 'comp-1') === companyId && norm(d.name) === norm(name)
          );
          if (existingIdx >= 0) {
            if (policy === 'skip') {
              result.skipped++;
              return;
            }
            if (policy === 'update') {
              const ex = next[existingIdx];
              next[existingIdx] = {
                ...ex,
                nameEn: String(r.nameEn || ex.nameEn || ''),
                description: String(r.description || ex.description || ''),
                isActive: r.isActive !== undefined ? normalizeBooleanValue(r.isActive) : ex.isActive
              };
              result.updated++;
              return;
            }
          }
          next.unshift({
            id: `mdept-imp-${ts}-${idx}`,
            companyId,
            name,
            nameEn: String(r.nameEn || ''),
            description: String(r.description || ''),
            isActive: r.isActive !== undefined ? normalizeBooleanValue(r.isActive) : true
          });
          result.inserted++;
        });
        setAllMedicalDepartments(next);
        break;
      }

      case 'healthcare_service_units': {
        const next = [...allHealthcareServiceUnits];
        rows.forEach((r, idx) => {
          const name = String(r.name || '').trim();
          if (!name) return;
          const existingIdx = next.findIndex(
            u => (u.companyId || 'comp-1') === companyId && norm(u.name) === norm(name)
          );
          const deptMatch = r.departmentName
            ? medicalDepartments.find(d => norm(d.name) === norm(r.departmentName))
            : undefined;
          if (existingIdx >= 0) {
            if (policy === 'skip') {
              result.skipped++;
              return;
            }
            if (policy === 'update') {
              const ex = next[existingIdx];
              next[existingIdx] = {
                ...ex,
                departmentId: deptMatch?.id || ex.departmentId,
                departmentName: String(r.departmentName || deptMatch?.name || ex.departmentName || ''),
                allowAppointments:
                  r.allowAppointments !== undefined ? normalizeBooleanValue(r.allowAppointments) : ex.allowAppointments,
                staffDiscountPercent:
                  r.staffDiscountPercent !== undefined ? Math.max(0, Number(r.staffDiscountPercent) || 0) : ex.staffDiscountPercent,
                staffChildrenDiscountPercent:
                  r.staffChildrenDiscountPercent !== undefined
                    ? Math.max(0, Number(r.staffChildrenDiscountPercent) || 0)
                    : ex.staffChildrenDiscountPercent,
                isActive: r.isActive !== undefined ? normalizeBooleanValue(r.isActive) : ex.isActive
              };
              result.updated++;
              return;
            }
          }
          next.unshift({
            id: `hsu-imp-${ts}-${idx}`,
            companyId,
            name,
            departmentId: deptMatch?.id,
            departmentName: String(r.departmentName || deptMatch?.name || ''),
            allowAppointments: r.allowAppointments !== undefined ? normalizeBooleanValue(r.allowAppointments) : true,
            staffDiscountPercent: Math.max(0, Number(r.staffDiscountPercent) || 0),
            staffChildrenDiscountPercent: Math.max(0, Number(r.staffChildrenDiscountPercent) || 0),
            isActive: r.isActive !== undefined ? normalizeBooleanValue(r.isActive) : true
          });
          result.inserted++;
        });
        setAllHealthcareServiceUnits(next);
        break;
      }

      case 'appointment_types': {
        const next = [...allAppointmentTypes];
        const incAcc =
          chartOfAccounts.find(a => !a.isGroup && a.rootType === 'Income') ||
          chartOfAccounts.find(a => a.rootType === 'Income');
        rows.forEach((r, idx) => {
          const name = String(r.name || '').trim();
          if (!name) return;
          const existingIdx = next.findIndex(
            a => (a.companyId || 'comp-1') === companyId && norm(a.name) === norm(name)
          );
          const rate = Math.max(0, Number(r.rate) || 0);
          const bookFor: AppointmentType['allowBookingFor'] =
            r.allowBookingFor === 'Service Unit' || r.allowBookingFor === 'Department'
              ? r.allowBookingFor
              : 'Practitioner';
          if (existingIdx >= 0) {
            if (policy === 'skip') {
              result.skipped++;
              return;
            }
            if (policy === 'update') {
              const ex = next[existingIdx];
              const updatedItems =
                ex.serviceItems.length > 0
                  ? ex.serviceItems.map((si, sIdx) => (sIdx === 0 ? { ...si, rate } : si))
                  : [
                      {
                        id: `ats-imp-${ts}-${idx}`,
                        dt: '' as const,
                        dn: '',
                        billingItemId: '',
                        billingItemName: name,
                        rate,
                        incomeAccountId: incAcc?.id || '',
                        incomeAccountName: incAcc?.nameAr || ''
                      }
                    ];
              next[existingIdx] = {
                ...ex,
                allowBookingFor: bookFor,
                defaultDuration: Math.max(5, Number(r.defaultDuration) || ex.defaultDuration || 15),
                serviceItems: updatedItems,
                isActive: r.isActive !== undefined ? normalizeBooleanValue(r.isActive) : ex.isActive
              };
              result.updated++;
              return;
            }
          }
          next.unshift({
            id: `appt-imp-${ts}-${idx}`,
            companyId,
            name,
            allowBookingFor: bookFor,
            defaultDuration: Math.max(5, Number(r.defaultDuration) || 20),
            serviceItems: [
              {
                id: `ats-imp-${ts}-${idx}`,
                dt: '',
                dn: '',
                billingItemId: '',
                billingItemName: name,
                rate,
                incomeAccountId: incAcc?.id || '',
                incomeAccountName: incAcc?.nameAr || ''
              }
            ],
            isActive: r.isActive !== undefined ? normalizeBooleanValue(r.isActive) : true
          });
          result.inserted++;
        });
        setAllAppointmentTypes(next);
        break;
      }

      case 'healthcare_practitioners': {
        const next = [...allHealthcarePractitioners];
        rows.forEach((r, idx) => {
          const name = String(r.practitionerName || '').trim();
          if (!name) return;
          const existingIdx = next.findIndex(
            p => (p.companyId || 'comp-1') === companyId && norm(p.practitionerName) === norm(name)
          );
          const deptMatch = r.departmentName
            ? medicalDepartments.find(d => norm(d.name) === norm(r.departmentName))
            : undefined;
          const st: HealthcarePractitioner['status'] =
            norm(r.status) === 'inactive' || norm(r.status) === 'غير نشط' ? 'Inactive' : 'Active';
          if (existingIdx >= 0) {
            if (policy === 'skip') {
              result.skipped++;
              return;
            }
            if (policy === 'update') {
              const ex = next[existingIdx];
              next[existingIdx] = {
                ...ex,
                departmentId: deptMatch?.id || ex.departmentId,
                departmentName: String(r.departmentName || deptMatch?.name || ex.departmentName || ''),
                mobile: String(r.mobile || ex.mobile || ''),
                opConsultingCharge:
                  r.opConsultingCharge !== undefined
                    ? Math.max(0, Number(r.opConsultingCharge) || 0)
                    : ex.opConsultingCharge,
                status: st
              };
              result.updated++;
              return;
            }
          }
          next.unshift({
            id: `hp-imp-${ts}-${idx}`,
            companyId,
            practitionerName: name,
            departmentId: deptMatch?.id,
            departmentName: String(r.departmentName || deptMatch?.name || ''),
            serviceUnitIds: [],
            status: st,
            opConsultingCharge: Math.max(0, Number(r.opConsultingCharge) || 0),
            serviceRevenueShares: [],
            mobile: String(r.mobile || '')
          });
          result.inserted++;
        });
        setAllHealthcarePractitioners(next);
        break;
      }

      case 'patients': {
        const next = [...allPatients];
        const nextClients = [...allClients];
        let patSeq = next.filter(p => (p.companyId || 'comp-1') === companyId).length + 1;
        rows.forEach((r, idx) => {
          const patientName = String(r.patientName || '').trim();
          const rawMobile = String(r.mobile || '').trim();
          if (!patientName || !rawMobile) return;
          const normMob = normalizeEgyptianMobile(rawMobile);
          const existingIdx = next.findIndex(
            p =>
              (p.companyId || 'comp-1') === companyId &&
              ((normMob && normalizeEgyptianMobile(p.mobile) === normMob) || norm(p.patientName) === norm(patientName))
          );
          const sexVal: Patient['sex'] =
            norm(r.sex).includes('انث') || norm(r.sex) === 'female' ? 'أنثى' : 'ذكر';
          const catVal: Patient['staffCategory'] =
            r.staffCategory === 'من العاملين' ||
            r.staffCategory === 'من أقارب العاملين' ||
            r.staffCategory === 'مؤدي الخدمات'
              ? r.staffCategory
              : 'عادي';
          if (existingIdx >= 0) {
            if (policy === 'skip') {
              result.skipped++;
              return;
            }
            if (policy === 'update') {
              const ex = next[existingIdx];
              next[existingIdx] = {
                ...ex,
                patientName,
                mobile: rawMobile,
                sex: sexVal,
                staffCategory: catVal,
                locality: String(r.locality || ex.locality || ''),
                fullAddress: String(r.fullAddress || ex.fullAddress || ''),
                dateOfBirth: r.dateOfBirth ? normalizeDateValue(r.dateOfBirth) : ex.dateOfBirth
              };
              result.updated++;
              return;
            }
          }
          const patientCode = `PAT-${String(patSeq++).padStart(4, '0')}`;
          const clientId = `cli-pat-imp-${ts}-${idx}`;
          nextClients.unshift({
            id: clientId,
            companyId,
            name: patientName,
            clientType: 'individual',
            companyName: `${patientName} (مريض)`,
            email: '',
            phone: rawMobile,
            address: String(r.fullAddress || ''),
            city: String(r.locality || ''),
            taxNumber: '',
            creditLimit: 20000,
            paymentTerms: 'سداد فوري عند الزيارة',
            notes: `ملف مريض ${patientCode} (${catVal})`,
            totalBilled: 0,
            totalPaid: 0,
            balanceDue: 0,
            createdAt: nowIso
          });
          next.unshift({
            id: `pat-imp-${ts}-${idx}`,
            companyId,
            patientCode,
            patientName,
            sex: sexVal,
            mobile: rawMobile,
            locality: String(r.locality || ''),
            fullAddress: String(r.fullAddress || ''),
            staffCategory: catVal,
            customerId: clientId,
            dateOfBirth: r.dateOfBirth ? normalizeDateValue(r.dateOfBirth) : undefined,
            createdAt: nowIso
          });
          result.inserted++;
        });
        setAllClients(nextClients);
        setAllPatients(next);
        break;
      }

      case 'reception_bookings': {
        const next = [...allReceptionBookings];
        const incAcc =
          chartOfAccounts.find(a => !a.isGroup && a.rootType === 'Income') ||
          chartOfAccounts.find(a => a.rootType === 'Income');
        rows.forEach((r, idx) => {
          const bNo = String(r.bookingNumber || '').trim();
          const patName = String(r.patientName || '').trim();
          if (!bNo || !patName) return;
          const existingIdx = next.findIndex(
            b => (b.companyId || 'comp-1') === companyId && norm(b.bookingNumber) === norm(bNo)
          );
          if (existingIdx >= 0 && policy === 'skip') {
            result.skipped++;
            return;
          }
          const patMob = String(r.patientMobile || '').trim();
          const patMatch = patients.find(
            p =>
              (patMob && normalizeEgyptianMobile(p.mobile) === normalizeEgyptianMobile(patMob)) ||
              norm(p.patientName) === norm(patName)
          );
          const docMatch = healthcarePractitioners.find(d => norm(d.practitionerName) === norm(r.practitionerName));
          const apptMatch = r.serviceName
            ? appointmentTypes.find(a => norm(a.name) === norm(r.serviceName))
            : undefined;
          const total = Math.max(0, Number(r.total) || 0);
          const paidAmount = Math.max(0, Number(r.paidAmount) || 0);
          const st: ReceptionBooking['status'] =
            r.status === 'Paid' || r.status === 'Partly Paid' || r.status === 'Unpaid' || r.status === 'Cancelled'
              ? r.status
              : paidAmount >= total && total > 0
              ? 'Paid'
              : paidAmount > 0
              ? 'Partly Paid'
              : 'Unpaid';
          const obj: ReceptionBooking = {
            id: existingIdx >= 0 && policy === 'update' ? next[existingIdx].id : `rbk-imp-${ts}-${idx}`,
            companyId,
            bookingNumber: bNo,
            status: st,
            createdByUserId: currentUser?.id,
            createdByName: currentUser?.name || 'System',
            appointmentFor: 'Practitioner',
            departmentId: docMatch?.departmentId,
            departmentName: docMatch?.departmentName,
            practitionerId: docMatch?.id || '',
            practitionerName: String(r.practitionerName || docMatch?.practitionerName || ''),
            bookingDate: normalizeDateValue(r.bookingDate),
            bookingTime: String(r.bookingTime || '10:00'),
            queueNumber: idx + 1,
            patientId: patMatch?.id || '',
            patientName: patMatch?.patientName || patName,
            patientSex: patMatch?.sex || 'ذكر',
            patientMobile: patMob || patMatch?.mobile || '',
            patientLocality: patMatch?.locality || '',
            staffCategory: patMatch?.staffCategory || 'عادي',
            staffDiscountPercent: 0,
            customerId: patMatch?.customerId || '',
            services: [
              {
                id: `rbs-imp-${ts}-${idx}`,
                appointmentTypeId: apptMatch?.id || '',
                appointmentTypeName: String(r.serviceName || apptMatch?.name || 'كشف'),
                description: String(r.serviceName || apptMatch?.name || 'كشف'),
                serviceItemId: '',
                serviceItemName: String(r.serviceName || apptMatch?.name || 'كشف'),
                qty: 1,
                rate: total,
                discountAmount: 0,
                amount: total,
                incomeAccountId: incAcc?.id || '',
                incomeAccountName: incAcc?.nameAr || '',
                duration: apptMatch?.defaultDuration || 20
              }
            ],
            totalDuration: apptMatch?.defaultDuration || 20,
            total,
            paidAmount,
            outstandingAmount: Math.max(0, Math.round((total - paidAmount) * 100) / 100),
            invoiced: paidAmount > 0,
            paymentHistory: [],
            createdAt: nowIso
          };
          if (existingIdx >= 0 && policy === 'update') {
            next[existingIdx] = obj;
            result.updated++;
          } else {
            next.unshift(obj);
            result.inserted++;
          }
        });
        setAllReceptionBookings(next);
        break;
      }
    }

    addLog(
      language === 'ar' ? 'استيراد ونشر بيانات إكسيل' : 'Excel Data Import Published',
      `${entityKey}: +${result.inserted} / ~${result.updated}`,
      'company',
      companyId
    );
    return result;
  };

  // ----------------------------------------------------
  // ZATCA E-INVOICING ACTIONS (الفوترة الإلكترونية ZATCA - متعدد الشركات)
  // ----------------------------------------------------
  const updateZatcaConfig = (patch: Partial<ZatcaCompanyConfig>, companyId?: string) => {
    const cid = companyId || activeCompany.id || 'comp-1';
    const compSettings = companies.find(c => c.id === cid)?.settings || settings;
    setAllZatcaConfigs(prev => {
      const base = createDefaultZatcaConfig(cid, compSettings);
      const current = prev[cid] ? { ...base, ...prev[cid] } : base;
      return {
        ...prev,
        [cid]: {
          ...current,
          ...patch,
          companyId: cid,
          updatedAt: new Date().toISOString()
        }
      };
    });
  };

  const appendZatcaLog = (
    entry: Omit<ZatcaLogEntry, 'id' | 'companyId' | 'createdAt'>,
    companyId?: string
  ) => {
    const cid = companyId || activeCompany.id || 'comp-1';
    const full: ZatcaLogEntry = {
      ...entry,
      id: createUniqueId('zlog'),
      companyId: cid,
      createdAt: new Date().toISOString()
    };
    setAllZatcaLogs(prev => [full, ...prev].slice(0, 500));
  };

  const refreshZatcaServerStatus = async (companyId?: string) => {
    const cid = companyId || activeCompany.id;
    if (!cid) return;
    const cfg = getZatcaConfigForCompany(cid);
    try {
      const res = await apiGetZatcaStatus(cid);
      if (res?.ok) {
        updateZatcaConfig(
          {
            hasServerPrivateKey: Boolean(res.hasServerPrivateKey),
            hasComplianceCsid: Boolean(res.hasComplianceCsid),
            hasProductionCsid: Boolean(res.hasProductionCsid),
            complianceRequestId: res.complianceRequestId || cfg.complianceRequestId,
            productionRequestId: res.productionRequestId || cfg.productionRequestId,
            maskedTokenHint: res.maskedTokenHint || cfg.maskedTokenHint
          },
          cid
        );
      }
    } catch {
      // ignore when offline
    }
  };

  useEffect(() => {
    if (activeCompany.id && activeTab === 'zatca') {
      void refreshZatcaServerStatus(activeCompany.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCompany.id, activeTab]);

  const saveZatcaCredentials: ErpContextType['saveZatcaCredentials'] = async (creds, companyId) => {
    const cid = companyId || activeCompany.id || 'comp-1';
    const cfg = getZatcaConfigForCompany(cid);
    setIsZatcaBusy(true);
    try {
      const res = await apiSaveZatcaCredentials({
        companyId: cid,
        environment: cfg.environment,
        ...creds
      });
      if (!res.ok) {
        return { ok: false, error: res.error || 'Failed to save credentials' };
      }
      if (res.secretStatus) {
        const nextStage = res.secretStatus.hasProductionCsid
          ? 'production_csid'
          : res.secretStatus.hasComplianceCsid
          ? 'compliance_csid'
          : cfg.onboardingStage;
        updateZatcaConfig(
          {
            hasServerPrivateKey: res.secretStatus.hasServerPrivateKey,
            hasComplianceCsid: res.secretStatus.hasComplianceCsid,
            hasProductionCsid: res.secretStatus.hasProductionCsid,
            complianceRequestId: res.secretStatus.complianceRequestId || cfg.complianceRequestId,
            productionRequestId: res.secretStatus.productionRequestId || cfg.productionRequestId,
            maskedTokenHint: res.secretStatus.maskedTokenHint || '',
            onboardingStage: nextStage
          },
          cid
        );
      }
      appendZatcaLog(
        {
          action: 'save_credentials',
          environment: cfg.environment,
          status: 'success',
          responseSummary: 'Server vault updated'
        },
        cid
      );
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
    } finally {
      setIsZatcaBusy(false);
    }
  };

  const generateZatcaCsr: ErpContextType['generateZatcaCsr'] = async companyId => {
    const cid = companyId || activeCompany.id || 'comp-1';
    const cfg = getZatcaConfigForCompany(cid);
    setIsZatcaBusy(true);
    try {
      const regAddress = [cfg.streetName, cfg.district, cfg.city, cfg.countryCode]
        .filter(Boolean)
        .join(', ');
      const res = await apiGenerateZatcaCsr({
        companyId: cid,
        environment: cfg.environment,
        commonName: cfg.commonName,
        organizationName: cfg.sellerNameEn || cfg.sellerNameAr,
        organizationUnit: cfg.organizationUnit,
        countryCode: cfg.countryCode || 'SA',
        egsSerialNumber: cfg.egsSerialNumber,
        vatNumber: cfg.vatNumber,
        invoiceTypeCapability: cfg.invoiceTypeCapability,
        registeredAddress: regAddress || 'Riyadh, Saudi Arabia',
        businessCategory: cfg.businessCategory || 'Trading'
      });
      if (!res.ok || !res.csrPem) {
        appendZatcaLog(
          {
            action: 'generate_csr',
            environment: cfg.environment,
            status: 'error',
            errorMessage: res.error || 'CSR generation failed'
          },
          cid
        );
        return { ok: false, error: res.error || 'CSR generation failed' };
      }
      updateZatcaConfig(
        {
          lastGeneratedCsrPem: res.csrPem,
          lastGeneratedCsrBase64: res.csrBase64,
          hasServerPrivateKey: true,
          onboardingStage: cfg.onboardingStage === 'not_started' ? 'csr_generated' : cfg.onboardingStage
        },
        cid
      );
      appendZatcaLog(
        {
          action: 'generate_csr',
          environment: cfg.environment,
          status: 'success',
          responseSummary: 'Generated secp256k1 private key + ZATCA CSR'
        },
        cid
      );
      addLog('توليد شهادة CSR لهيئة الزكاة', cfg.commonName, 'zatca', cid);
      return { ok: true, csrPem: res.csrPem };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'CSR error' };
    } finally {
      setIsZatcaBusy(false);
    }
  };

  const requestZatcaComplianceCsid: ErpContextType['requestZatcaComplianceCsid'] = async (
    otp,
    simulateOffline,
    companyId
  ) => {
    const cid = companyId || activeCompany.id || 'comp-1';
    const cfg = getZatcaConfigForCompany(cid);
    if (!cfg.lastGeneratedCsrBase64) {
      return {
        ok: false,
        error: language === 'ar' ? 'يرجى توليد CSR أولاً' : 'Please generate CSR first'
      };
    }
    setIsZatcaBusy(true);
    try {
      const res = await apiRequestComplianceCsid({
        companyId: cid,
        environment: cfg.environment,
        csrBase64: cfg.lastGeneratedCsrBase64,
        otp: otp.trim(),
        simulateOffline
      });
      if (!res.ok) {
        appendZatcaLog(
          {
            action: 'compliance_csid',
            environment: cfg.environment,
            httpStatus: res.httpStatus,
            status: 'error',
            endpoint: res.endpoint,
            errorMessage: res.error,
            rawResponse: res.rawResponse ? JSON.stringify(res.rawResponse, null, 2) : undefined
          },
          cid
        );
        return { ok: false, error: res.error || 'Compliance CSID failed' };
      }
      updateZatcaConfig(
        {
          hasComplianceCsid: true,
          complianceRequestId: res.requestID || cfg.complianceRequestId,
          maskedTokenHint: res.secretStatus?.maskedTokenHint || cfg.maskedTokenHint,
          onboardingStage: 'compliance_csid'
        },
        cid
      );
      appendZatcaLog(
        {
          action: 'compliance_csid',
          environment: cfg.environment,
          httpStatus: res.httpStatus || 200,
          status: res.simulated ? 'simulated' : 'success',
          endpoint: res.endpoint,
          responseSummary: res.dispositionMessage || 'Compliance CSID Issued',
          rawResponse: res.rawResponse ? JSON.stringify(res.rawResponse, null, 2) : undefined
        },
        cid
      );
      addLog('إصدار شهادة الامتثال ZATCA CSID', `ReqID: ${res.requestID || '—'}`, 'zatca', cid);
      return { ok: true, simulated: res.simulated, requestID: res.requestID };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
    } finally {
      setIsZatcaBusy(false);
    }
  };

  const runZatcaComplianceCheck: ErpContextType['runZatcaComplianceCheck'] = async (
    checkKind,
    simulateOffline,
    companyId
  ) => {
    const cid = companyId || activeCompany.id || 'comp-1';
    const cfg = getZatcaConfigForCompany(cid);
    setIsZatcaBusy(true);
    try {
      const nextIcv = (cfg.lastIcv || 0) + 1;
      const pih = cfg.lastPih || ZATCA_GENESIS_PIH;
      const res = await apiRunComplianceCheck({
        companyId: cid,
        environment: cfg.environment,
        checkKind,
        icv: nextIcv,
        pih,
        seller: buildZatcaSellerPayload(cfg),
        simulateOffline
      });
      if (!res.ok) {
        appendZatcaLog(
          {
            action: 'compliance_check',
            invoiceNumber: checkKind,
            environment: cfg.environment,
            httpStatus: res.httpStatus,
            status: 'error',
            endpoint: res.endpoint,
            errorMessage: res.error,
            validationMessages: res.validationMessages,
            rawResponse: res.rawResponse ? JSON.stringify(res.rawResponse, null, 2) : undefined
          },
          cid
        );
        return { ok: false, error: res.error || 'Compliance check failed' };
      }
      const nextPassed = {
        ...cfg.complianceChecksPassed,
        [checkKind]: true
      };
      const allSixPassed =
        Boolean(nextPassed.standard_388) &&
        Boolean(nextPassed.simplified_388) &&
        Boolean(nextPassed.standard_381) &&
        Boolean(nextPassed.simplified_381) &&
        Boolean(nextPassed.standard_383) &&
        Boolean(nextPassed.simplified_383);
      updateZatcaConfig(
        {
          lastIcv: nextIcv,
          lastPih: res.invoiceHash || pih,
          complianceChecksPassed: nextPassed,
          onboardingStage:
            cfg.onboardingStage === 'production_csid'
              ? 'production_csid'
              : allSixPassed || (nextPassed.standard_388 && nextPassed.simplified_388)
              ? 'compliance_checked'
              : cfg.onboardingStage
        },
        cid
      );
      appendZatcaLog(
        {
          action: 'compliance_check',
          invoiceNumber: checkKind,
          uuid: res.uuid,
          environment: cfg.environment,
          httpStatus: res.httpStatus || 200,
          status: res.simulated ? 'simulated' : 'success',
          endpoint: res.endpoint,
          responseSummary: res.clearanceStatus || res.reportingStatus || 'PASSED',
          validationMessages: res.validationMessages,
          rawResponse: res.rawResponse ? JSON.stringify(res.rawResponse, null, 2) : undefined
        },
        cid
      );
      return { ok: true, status: res.clearanceStatus || res.reportingStatus || 'PASSED' };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
    } finally {
      setIsZatcaBusy(false);
    }
  };

  const requestZatcaProductionCsid: ErpContextType['requestZatcaProductionCsid'] = async (
    simulateOffline,
    companyId
  ) => {
    const cid = companyId || activeCompany.id || 'comp-1';
    const cfg = getZatcaConfigForCompany(cid);
    setIsZatcaBusy(true);
    try {
      const res = await apiRequestProductionCsid({
        companyId: cid,
        environment: cfg.environment,
        complianceRequestId: cfg.complianceRequestId,
        simulateOffline
      });
      if (!res.ok) {
        appendZatcaLog(
          {
            action: 'production_csid',
            environment: cfg.environment,
            httpStatus: res.httpStatus,
            status: 'error',
            endpoint: res.endpoint,
            errorMessage: res.error,
            rawResponse: res.rawResponse ? JSON.stringify(res.rawResponse, null, 2) : undefined
          },
          cid
        );
        return { ok: false, error: res.error || 'Production CSID failed' };
      }
      updateZatcaConfig(
        {
          hasProductionCsid: true,
          productionRequestId: res.requestID || cfg.productionRequestId,
          maskedTokenHint: res.secretStatus?.maskedTokenHint || cfg.maskedTokenHint,
          onboardingStage: 'production_csid'
        },
        cid
      );
      appendZatcaLog(
        {
          action: 'production_csid',
          environment: cfg.environment,
          httpStatus: res.httpStatus || 200,
          status: res.simulated ? 'simulated' : 'success',
          endpoint: res.endpoint,
          responseSummary: res.dispositionMessage || 'Production CSID Issued',
          rawResponse: res.rawResponse ? JSON.stringify(res.rawResponse, null, 2) : undefined
        },
        cid
      );
      addLog('إصدار شهادة الإنتاج ZATCA Production CSID', `ReqID: ${res.requestID || '—'}`, 'zatca', cid);
      return { ok: true, simulated: res.simulated, requestID: res.requestID };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
    } finally {
      setIsZatcaBusy(false);
    }
  };

  const upsertZatcaRecordAndSyncInvoice = (record: ZatcaInvoiceRecord) => {
    setAllZatcaInvoices(prev => {
      const idx = prev.findIndex(
        r => r.sourceType === record.sourceType && r.sourceId === record.sourceId && (r.companyId || 'comp-1') === record.companyId
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = record;
        return next;
      }
      return [record, ...prev];
    });

    if (record.sourceType === 'sales_invoice') {
      setAllInvoices(prev =>
        prev.map(inv =>
          inv.id === record.sourceId
            ? {
                ...inv,
                zatcaUuid: record.uuid,
                zatcaStatus: record.status,
                zatcaQrBase64: record.qrBase64 || inv.zatcaQrBase64,
                zatcaIcv: record.icv,
                zatcaHash: record.invoiceHash,
                zatcaEnvironment: record.environment,
                zatcaLastSubmittedAt: record.submittedAt || inv.zatcaLastSubmittedAt
              }
            : inv
        )
      );
    } else {
      setAllPosInvoices(prev =>
        prev.map(p =>
          p.id === record.sourceId
            ? {
                ...p,
                zatcaUuid: record.uuid,
                zatcaStatus: record.status,
                zatcaQrBase64: record.qrBase64 || p.zatcaQrBase64,
                zatcaIcv: record.icv,
                zatcaHash: record.invoiceHash,
                zatcaEnvironment: record.environment,
                zatcaLastSubmittedAt: record.submittedAt || p.zatcaLastSubmittedAt
              }
            : p
        )
      );
    }
  };

  const resolveSourceCompanyId = (
    sourceType: 'sales_invoice' | 'pos_invoice',
    sourceId: string
  ): string => {
    if (sourceType === 'sales_invoice') {
      const inv = allInvoices.find(i => i.id === sourceId);
      return inv?.companyId || activeCompany.id || 'comp-1';
    }
    const pos = allPosInvoices.find(p => p.id === sourceId);
    return pos?.companyId || activeCompany.id || 'comp-1';
  };

  const buildPayloadForSource = (
    sourceType: 'sales_invoice' | 'pos_invoice',
    sourceId: string,
    icv: number,
    pih: string,
    uuid: string,
    submissionTypeOverride?: ZatcaSubmissionType
  ) => {
    if (sourceType === 'sales_invoice') {
      const inv = allInvoices.find(i => i.id === sourceId);
      if (!inv) return null;
      const cid = inv.companyId || activeCompany.id || 'comp-1';
      const compSettings = companies.find(c => c.id === cid)?.settings || settings;
      const compConfig = getZatcaConfigForCompany(cid, compSettings);
      const client = allClients.find(c => c.id === inv.clientId);
      return {
        companyId: cid,
        compConfig,
        currency: compSettings.currency || 'SAR',
        invoiceNumber: inv.number,
        issueDate: inv.issueDate,
        partyName: inv.clientName,
        partyTaxNumber: inv.clientTaxNumber || client?.taxNumber,
        payload: buildZatcaPayloadFromSalesInvoice({
          companyId: cid,
          config: compConfig,
          invoice: inv,
          client,
          icv,
          pih,
          uuid,
          currency: compSettings.currency || 'SAR',
          submissionTypeOverride
        })
      };
    }
    const pos = allPosInvoices.find(i => i.id === sourceId);
    if (!pos) return null;
    const cid = pos.companyId || activeCompany.id || 'comp-1';
    const compSettings = companies.find(c => c.id === cid)?.settings || settings;
    const compConfig = getZatcaConfigForCompany(cid, compSettings);
    const client = allClients.find(c => c.id === pos.clientId);
    return {
      companyId: cid,
      compConfig,
      currency: compSettings.currency || 'SAR',
      invoiceNumber: pos.posInvoiceNo,
      issueDate: pos.postingDate,
      partyName: pos.clientName,
      partyTaxNumber: client?.taxNumber,
      payload: buildZatcaPayloadFromPosInvoice({
        companyId: cid,
        config: compConfig,
        posInvoice: pos,
        client,
        icv,
        pih,
        uuid,
        currency: compSettings.currency || 'SAR'
      })
    };
  };

  const generateZatcaInvoiceXml: ErpContextType['generateZatcaInvoiceXml'] = async (
    sourceType,
    sourceId,
    submissionTypeOverride
  ) => {
    if (!isModuleEnabledForCompany('zatca')) {
      return { ok: false, error: 'ZATCA module is not installed' };
    }
    const cid = resolveSourceCompanyId(sourceType, sourceId);
    const compConfig = getZatcaConfigForCompany(cid);
    const existing = allZatcaInvoices.find(
      r => r.sourceType === sourceType && r.sourceId === sourceId && (r.companyId || 'comp-1') === cid
    );
    const icv = existing?.icv || (compConfig.lastIcv || 0) + 1;
    const pih = existing?.pih || compConfig.lastPih || ZATCA_GENESIS_PIH;
    const uuid =
      existing?.uuid ||
      (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `z-${Date.now()}`);
    const built = buildPayloadForSource(sourceType, sourceId, icv, pih, uuid, submissionTypeOverride);
    if (!built) {
      return { ok: false, error: 'Source invoice not found' };
    }
    setIsZatcaBusy(true);
    try {
      const res = await apiGenerateZatcaXml(built.payload);
      if (!res.ok || !res.xmlContent) {
        appendZatcaLog(
          {
            action: 'generate_xml',
            invoiceNumber: built.invoiceNumber,
            uuid,
            environment: compConfig.environment,
            status: 'error',
            errorMessage: res.error || 'XML generation failed'
          },
          cid
        );
        return { ok: false, error: res.error || 'XML generation failed' };
      }
      const nextStatus: ZatcaSubmissionStatus =
        existing && (existing.status === 'CLEARED' || existing.status === 'REPORTED' || existing.status === 'SIMULATED')
          ? existing.status
          : 'GENERATED';
      const rec: ZatcaInvoiceRecord = {
        id: existing?.id || createUniqueId('zinv'),
        companyId: cid,
        sourceType,
        sourceId,
        invoiceNumber: built.invoiceNumber,
        issueDate: built.issueDate,
        partyName: built.partyName,
        partyTaxNumber: built.partyTaxNumber,
        uuid: res.uuid || uuid,
        icv,
        pih,
        invoiceHash: res.invoiceHash || '',
        invoiceTypeCode: built.payload.invoiceTypeCode,
        submissionType: built.payload.submissionType,
        environment: compConfig.environment,
        subtotal: res.subtotal ?? 0,
        vatAmount: res.vatAmount ?? 0,
        grandTotal: res.grandTotal ?? 0,
        currency: built.currency,
        status: nextStatus,
        qrBase64: res.qrBase64 || '',
        xmlContent: res.xmlContent,
        clearedXmlContent: existing?.clearedXmlContent,
        validationMessages: existing?.validationMessages,
        submittedAt: existing?.submittedAt,
        createdAt: existing?.createdAt || new Date().toISOString()
      };
      upsertZatcaRecordAndSyncInvoice(rec);
      appendZatcaLog(
        {
          action: 'generate_xml',
          invoiceNumber: built.invoiceNumber,
          uuid: rec.uuid,
          environment: compConfig.environment,
          status: 'success',
          responseSummary: `UBL 2.1 XML signed (ICV #${icv})`
        },
        cid
      );
      return { ok: true, record: rec };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
    } finally {
      setIsZatcaBusy(false);
    }
  };

  const submitSingleZatcaWithChain = async (
    sourceType: 'sales_invoice' | 'pos_invoice',
    sourceId: string,
    icv: number,
    pih: string,
    options?: { simulateOffline?: boolean; submissionTypeOverride?: ZatcaSubmissionType }
  ): Promise<{ ok: boolean; companyId: string; record?: ZatcaInvoiceRecord; nextPih: string; error?: string }> => {
    const cid = resolveSourceCompanyId(sourceType, sourceId);
    const existing = allZatcaInvoices.find(
      r => r.sourceType === sourceType && r.sourceId === sourceId && (r.companyId || 'comp-1') === cid
    );
    const uuid =
      existing?.uuid ||
      (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `z-${Date.now()}`);
    const built = buildPayloadForSource(
      sourceType,
      sourceId,
      icv,
      pih,
      uuid,
      options?.submissionTypeOverride
    );
    if (!built) {
      return { ok: false, companyId: cid, nextPih: pih, error: 'Invoice not found' };
    }
    const res = await apiSubmitZatcaInvoice({
      ...built.payload,
      simulateOffline: options?.simulateOffline
    });
    const isStandard = built.payload.submissionType === 'standard';
    const nextStatus: ZatcaSubmissionStatus = res.ok
      ? res.simulated
        ? 'SIMULATED'
        : isStandard
        ? 'CLEARED'
        : 'REPORTED'
      : 'FAILED';
    const nowIso = new Date().toISOString();
    const rec: ZatcaInvoiceRecord = {
      id: existing?.id || createUniqueId('zinv'),
      companyId: cid,
      sourceType,
      sourceId,
      invoiceNumber: built.invoiceNumber,
      issueDate: built.issueDate,
      partyName: built.partyName,
      partyTaxNumber: built.partyTaxNumber,
      uuid: res.uuid || uuid,
      icv,
      pih,
      invoiceHash: res.invoiceHash || existing?.invoiceHash || '',
      invoiceTypeCode: built.payload.invoiceTypeCode,
      submissionType: built.payload.submissionType,
      environment: built.compConfig.environment,
      subtotal: res.subtotal ?? existing?.subtotal ?? 0,
      vatAmount: res.vatAmount ?? existing?.vatAmount ?? 0,
      grandTotal: res.grandTotal ?? existing?.grandTotal ?? 0,
      currency: built.currency,
      status: nextStatus,
      qrBase64: res.qrBase64 || existing?.qrBase64 || '',
      xmlContent: res.xmlContent || existing?.xmlContent,
      clearedXmlContent: res.clearedXmlContent || existing?.clearedXmlContent,
      validationMessages: res.validationMessages,
      errorMessage: res.error,
      submittedAt: nowIso,
      createdAt: existing?.createdAt || nowIso
    };
    upsertZatcaRecordAndSyncInvoice(rec);
    appendZatcaLog(
      {
        action: isStandard ? 'clear_invoice' : 'report_invoice',
        invoiceNumber: built.invoiceNumber,
        uuid: rec.uuid,
        environment: built.compConfig.environment,
        httpStatus: res.httpStatus,
        status: !res.ok ? 'error' : res.simulated ? 'simulated' : 'success',
        endpoint: res.endpoint,
        responseSummary: res.clearanceStatus || res.reportingStatus || nextStatus,
        validationMessages: res.validationMessages,
        errorMessage: res.error,
        rawResponse: res.rawResponse ? JSON.stringify(res.rawResponse, null, 2) : undefined
      },
      cid
    );
    if (!res.ok) {
      return { ok: false, companyId: cid, record: rec, nextPih: pih, error: res.error || 'Fatoora submission failed' };
    }
    return { ok: true, companyId: cid, record: rec, nextPih: res.invoiceHash || pih };
  };

  const submitInvoiceToZatca: ErpContextType['submitInvoiceToZatca'] = async (
    sourceType,
    sourceId,
    options
  ) => {
    if (!isModuleEnabledForCompany('zatca')) {
      return { ok: false, error: 'ZATCA module is not installed' };
    }
    const cid = resolveSourceCompanyId(sourceType, sourceId);
    const compConfig = getZatcaConfigForCompany(cid);
    setIsZatcaBusy(true);
    try {
      const nextIcv = (compConfig.lastIcv || 0) + 1;
      const currentPih = compConfig.lastPih || ZATCA_GENESIS_PIH;
      const result = await submitSingleZatcaWithChain(sourceType, sourceId, nextIcv, currentPih, options);
      if (result.ok) {
        updateZatcaConfig(
          {
            lastIcv: nextIcv,
            lastPih: result.nextPih
          },
          cid
        );
        addLog(
          result.record?.submissionType === 'standard'
            ? 'اعتماد فاتورة في ZATCA'
            : 'إبلاغ فاتورة إلى ZATCA',
          `${result.record?.invoiceNumber || sourceId} (${result.record?.status})`,
          'zatca',
          cid
        );
      }
      return { ok: result.ok, record: result.record, error: result.error };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
    } finally {
      setIsZatcaBusy(false);
    }
  };

  const batchSubmitToZatca: ErpContextType['batchSubmitToZatca'] = async (items, simulateOffline) => {
    if (!isModuleEnabledForCompany('zatca')) {
      return { total: items.length, submitted: 0, failed: items.length };
    }
    setIsZatcaBusy(true);
    const chainByCompany = new Map<string, { icv: number; pih: string; count: number }>();
    let submitted = 0;
    let failed = 0;
    try {
      for (const item of items) {
        const cid = resolveSourceCompanyId(item.sourceType, item.sourceId);
        let cursor = chainByCompany.get(cid);
        if (!cursor) {
          const cfg = getZatcaConfigForCompany(cid);
          cursor = { icv: cfg.lastIcv || 0, pih: cfg.lastPih || ZATCA_GENESIS_PIH, count: 0 };
          chainByCompany.set(cid, cursor);
        }
        const nextIcv = cursor.icv + 1;
        const r = await submitSingleZatcaWithChain(item.sourceType, item.sourceId, nextIcv, cursor.pih, {
          simulateOffline
        });
        if (r.ok) {
          submitted++;
          cursor.icv = nextIcv;
          cursor.pih = r.nextPih;
          cursor.count++;
        } else {
          failed++;
        }
      }
      for (const [cid, cursor] of chainByCompany.entries()) {
        if (cursor.count > 0) {
          updateZatcaConfig(
            {
              lastIcv: cursor.icv,
              lastPih: cursor.pih
            },
            cid
          );
          addLog('إرسال دفعة فواتير ZATCA', `نجح: ${cursor.count}`, 'zatca', cid);
        }
      }
      return { submitted, failed };
    } finally {
      setIsZatcaBusy(false);
    }
  };

  const clearZatcaLogs = (companyId?: string) => {
    if (companyId === 'all') {
      const allowedSet = new Set(allowedCompanies.map(c => c.id));
      setAllZatcaLogs(prev => prev.filter(l => !allowedSet.has(l.companyId || 'comp-1')));
      return;
    }
    const cid = companyId || activeCompany.id || 'comp-1';
    setAllZatcaLogs(prev => prev.filter(l => (l.companyId || 'comp-1') !== cid));
  };

  const loadPreset = (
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
  ) => {
    const presetDomainMap: Record<string, string> = {
      integrated: 'All Modules',
      financial: 'Core Only',
      healthcare: 'Healthcare & Clinics',
      clinic: 'Healthcare & Clinics',
      contracting: 'Real Estate & Contracting',
      trading: 'Trading & Distribution',
      manufacturing: 'Manufacturing',
      services: 'Professional Services',
      tech: 'Information Technology'
    };
    const domain = presetDomainMap[type] || 'All Modules';
    updateSettings({
      domain,
      enabledModules: getDefaultModulesForDomain(domain)
    });
  };

  // ----------------------------------------------------
  // COMPUTED BUSINESS STATISTICS (Active Company Scoped)
  // ----------------------------------------------------
  const validInvoices = invoices.filter(i => i.type === 'invoice');
  const totalRevenue = validInvoices.reduce((sum, i) => sum + i.grandTotal, 0);
  const totalCollected = validInvoices.reduce((sum, i) => sum + i.amountPaid, 0);
  const outstandingReceivables = Math.max(0, totalRevenue - totalCollected);

  const validPurchaseBills = purchaseInvoices.filter(
    b => (b.docType || 'purchase_invoice') === 'purchase_invoice'
  );
  const totalPurchases = validPurchaseBills.reduce((sum, b) => sum + b.grandTotal, 0);
  const totalPurchasesPaid = validPurchaseBills.reduce((sum, b) => sum + b.amountPaid, 0);
  const outstandingPayables = Math.max(0, totalPurchases - totalPurchasesPaid);

  const custodySettledExpenses = custodies
    .filter(c => (c.custodyKind || 'cash') !== 'asset')
    .flatMap(c => c.transactions || [])
    .filter(tx => tx.status === 'confirmed' && tx.type === 'settlement')
    .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);

  const totalExpenses =
    paymentEntries
      .filter(p => p.type === 'pay' && p.status !== 'draft' && p.status !== 'cancelled' && p.partyType !== 'supplier')
      .reduce((sum, p) => sum + p.amount, 0) + custodySettledExpenses;
  const netProfit = totalCollected - (totalPurchasesPaid + totalExpenses);

  const stockValuation = inventory
    .filter(i => i.type !== 'service')
    .reduce((sum, i) => sum + i.stockQuantity * i.costPrice, 0);

  const lowStockCount = inventory.filter(p => p.type !== 'service' && p.stockQuantity <= p.minStockAlert).length;
  const activeProjectsCount = projects.filter(p => p.status === 'in_progress').length;

  return (
    <ErpContext.Provider
      value={{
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
        buildSubTab,
        setBuildSubTab,
        waPilotSubTab,
        setWaPilotSubTab,
        aiSubTab,
        setAiSubTab,
        focusedPrintFormatId,
        setFocusedPrintFormatId,
        openPrintFormatEditor,
        focusedCompanyId,
        setFocusedCompanyId,
        companiesSection,
        setCompaniesSection,
        openCompaniesDirectory,
        layoutMode,
        setLayoutMode,
        language,
        setLanguage,
        darkMode,
        setDarkMode,
        docTypeFullPage,
        setDocTypeFullPage,
        formatCurrency,

        systemSettings,
        updateSystemSettings,
        resetSystemSettings,
        installedModules,
        isModuleInstalled,
        installAppModule,
        uninstallAppModule,
        resetInstalledAppModules,

        companies,
        allowedCompanies,
        activeCompany,
        activeCompanyId: activeCompany.id,
        switchCompany,
        addCompany,
        updateCompany,
        deleteCompany,
        getCompanyTransactionSummary,
        clearCompanyTransactions,
        getCompanyAccounts,
        getCompanyCostCenters,
        getCompanyWarehouses,
        getCompanyBranches,
        getCompanyConnections,

        allBranches,
        branches,
        addBranch,
        updateBranch,
        deleteBranch,

        fiscalYears,
        allFiscalYears,
        addFiscalYear,
        updateFiscalYear,
        deleteFiscalYear,
        setDefaultFiscalYear,

        settings,
        updateSettings,

        costCenters,
        addCostCenter,
        updateCostCenter,
        deleteCostCenter,

        clients,
        clientGroups,
        invoices,
        addClient,
        updateClient,
        deleteClient,
        getClientTransactionsCount,
        addClientGroup,
        updateClientGroup,
        deleteClientGroup,
        addInvoice,
        updateInvoice,
        deleteInvoice,
        cancelInvoice,
        markInvoicePaid,
        convertQuoteToInvoice,
        convertQuoteToSalesOrder,
        convertSalesOrderToInvoice,
        previewInvoice,
        setPreviewInvoice,
        invoiceModalOpen,
        setInvoiceModalOpen,
        invoiceModalDocType,
        setInvoiceModalDocType,
        openInvoiceModal,
        openInvoiceReturn,
        invoiceReturnTarget,
        setInvoiceReturnTarget,
        editingInvoice,
        setEditingInvoice,

        suppliers,
        supplierGroups,
        purchaseInvoices,
        addSupplier,
        updateSupplier,
        deleteSupplier,
        getSupplierTransactionsCount,
        addSupplierGroup,
        updateSupplierGroup,
        deleteSupplierGroup,
        addPurchaseInvoice,
        updatePurchaseInvoice,
        deletePurchaseInvoice,
        cancelPurchaseInvoice,
        markPurchaseInvoicePaid,
        convertPurchaseOrderToInvoice,
        purchaseInvoiceModalOpen,
        purchaseInvoiceModalDocType,
        purchaseInvoicePreselectedSupplierId,
        purchaseInvoiceStartAsReturn,
        purchaseInvoiceReturnTarget,
        editingPurchaseInvoice,
        openPurchaseInvoiceModal,
        closePurchaseInvoiceModal,
        focusedBuyingBillId,
        setFocusedBuyingBillId,

        inventory,
        warehouses,
        stockEntries,
        addInventoryItem,
        updateInventoryItem,
        deleteInventoryItem,
        adjustStock,
        addStockEntry,
        updateStockEntry,
        transferStock,
        deleteStockEntry,
        stockReconciliations,
        addStockReconciliation,
        updateStockReconciliation,
        submitStockReconciliation,
        cancelStockReconciliation,
        deleteStockReconciliation,
        addWarehouse,
        updateWarehouse,
        deleteWarehouse,
        itemGroups,
        addItemGroup,
        updateItemGroup,
        deleteItemGroup,
        itemUnits,
        addItemUnit,
        updateItemUnit,
        deleteItemUnit,
        getDefaultItemAccounts,
        priceLists,
        sellingPriceLists,
        buyingPriceLists,
        itemPrices,
        addPriceList,
        updatePriceList,
        deletePriceList,
        upsertItemPrice,
        deleteItemPrice,
        getItemPriceForList,

        chartOfAccounts,
        journalEntries,
        paymentMethods,
        paymentEntries,
        expenses,
        addPaymentMethod,
        updatePaymentMethod,
        deletePaymentMethod,
        getPaymentMethodLabel,
        expenseCategoryAccounts,
        getExpenseCategoryLabel,
        addJournalEntry,
        updateJournalEntry,
        confirmJournalEntry,
        cancelJournalEntry,
        deleteJournalEntry,
        addPaymentEntry,
        updatePaymentEntry,
        confirmPaymentEntry,
        deletePaymentEntry,
        focusedPaymentId,
        setFocusedPaymentId,
        openPaymentVoucher,
        addAccountNode,
        updateAccountNode,
        deleteAccountNode,
        addExpense,
        updateExpense,
        deleteExpense,

        custodies,
        addCustody,
        updateCustody,
        returnAssetCustody,
        deleteCustody,
        addCustodyTransaction,
        updateCustodyTransaction,
        confirmCustodyTransaction,
        cancelCustodyTransaction,
        deleteCustodyTransaction,
        ensureCustodyAccount,

        fixedAssets,
        addFixedAsset,
        updateFixedAsset,
        deleteFixedAsset,
        assetCategories,
        addAssetCategory,
        updateAssetCategory,
        deleteAssetCategory,
        getAssetCategoryLabel,

        employees,
        addEmployee,
        updateEmployee,
        deleteEmployee,
        getEmployeeTransactionsCount,
        setEmployeeAttendance,
        hrDepartments,
        addHrDepartment,
        updateHrDepartment,
        deleteHrDepartment,
        hrShifts,
        addHrShift,
        updateHrShift,
        deleteHrShift,
        hrCategories,
        addHrCategory,
        updateHrCategory,
        deleteHrCategory,
        getHrCategoryLabel,
        attendanceRecords,
        upsertAttendanceRecord,
        bulkMarkAttendance,
        deleteAttendanceRecord,
        biometricDevices,
        addBiometricDevice,
        updateBiometricDevice,
        deleteBiometricDevice,
        setPrimaryBiometricDevice,
        biometricSettings,
        updateBiometricSettings,
        biometricSyncLogs,
        clearBiometricSyncLogs,
        isBiometricSyncing,
        syncBiometricDevicesNow,
        importBiometricPunches,
        hrPenaltiesRewards,
        addHrPenaltyReward,
        updateHrPenaltyReward,
        deleteHrPenaltyReward,
        employeeExpenseClaims,
        addEmployeeExpenseClaim,
        updateEmployeeExpenseClaim,
        deleteEmployeeExpenseClaim,
        hrLeaveRequests,
        addHrLeaveRequest,
        updateHrLeaveRequest,
        deleteHrLeaveRequest,
        salarySlips,
        upsertSalarySlip,
        upsertManySalarySlips,
        deleteSalarySlip,
        markSalarySlipsPosted,

        projects,
        addProject,
        updateProject,
        deleteProject,
        toggleTask,
        projectTasks,
        addProjectTask,
        updateProjectTask,
        deleteProjectTask,
        taskTypes,
        addTaskType,
        updateTaskType,
        deleteTaskType,
        resolveTaskType,
        getTaskTypeLabel,
        contracts,
        addContract,
        updateContract,
        deleteContract,
        certificates,
        addCertificate,
        updateCertificate,
        deleteCertificate,
        addCertificatePayment,

        boms,
        addBom,
        updateBom,
        deleteBom,
        workOrders,
        addWorkOrder,
        updateWorkOrder,
        deleteWorkOrder,
        checkWorkOrderMaterials,
        transferWorkOrderMaterials,
        startWorkOrder,
        completeWorkOrder,
        cancelWorkOrder,
        workstations,
        addWorkstation,
        updateWorkstation,
        deleteWorkstation,
        jobCards,
        addJobCard,
        updateJobCard,
        deleteJobCard,

        crmLeads,
        addCrmLead,
        updateCrmLead,
        deleteCrmLead,
        convertLeadToClient,
        crmOpportunities,
        addCrmOpportunity,
        updateCrmOpportunity,
        deleteCrmOpportunity,
        crmActivities,
        addCrmActivity,
        updateCrmActivity,
        deleteCrmActivity,
        crmCampaigns,
        addCrmCampaign,
        updateCrmCampaign,
        deleteCrmCampaign,

        maintenanceSchedules,
        addMaintenanceSchedule,
        updateMaintenanceSchedule,
        deleteMaintenanceSchedule,
        maintenanceVisits,
        addMaintenanceVisit,
        updateMaintenanceVisit,
        deleteMaintenanceVisit,
        maintenanceIssues,
        addMaintenanceIssue,
        updateMaintenanceIssue,
        deleteMaintenanceIssue,

        allPosProfiles,
        posProfiles,
        addPosProfile,
        updatePosProfile,
        deletePosProfile,
        posSessions,
        openPosSession,
        closePosSession,
        deletePosSession,
        posInvoices,
        submitPosSale,
        updatePosInvoice,
        createPosReturn,
        deletePosInvoice,

        medicalDepartments,
        addMedicalDepartment,
        updateMedicalDepartment,
        deleteMedicalDepartment,
        healthcareServiceUnits,
        addHealthcareServiceUnit,
        updateHealthcareServiceUnit,
        deleteHealthcareServiceUnit,
        healthcarePractitioners,
        addHealthcarePractitioner,
        updateHealthcarePractitioner,
        deleteHealthcarePractitioner,
        appointmentTypes,
        addAppointmentType,
        updateAppointmentType,
        deleteAppointmentType,
        patients,
        addPatient,
        updatePatient,
        deletePatient,
        receptionBookings,
        createReceptionBooking,
        collectReceptionPayment,
        reopenReceptionBookingForAmendment,
        saveAmendedReceptionBooking,
        cancelReceptionBooking,
        refundReceptionBookingPayment,
        deleteReceptionBooking,
        userReceptionConfigs,
        getUserReceptionConfig,
        saveUserReceptionConfig,
        seedHealthcareDemoData,

        users: visibleUsers,
        roles,
        addUser,
        updateUser,
        deleteUser,
        addRole,
        updateRole,
        deleteRole,
        updateRolePermissions,
        resetRolePermissions,
        currentUser,
        setCurrentUser,
        currentUserPermissions,
        hasPermission,
        isModuleEnabledForCompany,
        isAuthenticated,
        login,
        sendLoginOtp,
        verifyLoginOtp,
        logout,
        selectedUserProfileId,
        setSelectedUserProfileId,
        userProfileTab,
        setUserProfileTab,
        openUserProfile,

        printFormats,
        addPrintFormat,
        updatePrintFormat,
        duplicatePrintFormat,
        deletePrintFormat,
        setDefaultPrintFormat,
        getDefaultPrintFormat,
        resetSystemPrintFormat,
        doctypeCustomizations,
        getDocTypeConfig,
        upsertDocTypeStandardOverride,
        addDocTypeCustomField,
        updateDocTypeCustomField,
        deleteDocTypeCustomField,
        updateDocTypeSectionTitle,
        customReports,
        addCustomReport,
        updateCustomReport,
        deleteCustomReport,
        buildScripts,
        addBuildScript,
        updateBuildScript,
        deleteBuildScript,
        evaluateBuildRules,
        customTranslations,
        upsertCustomTranslation,
        addManualTranslation,
        deleteCustomTranslation,
        resetCustomTranslation,
        resetAllCustomTranslations,
        importCustomTranslations,
        exportBuildBundleJSON,
        importBuildBundleJSON,

        waPilotSettings,
        updateWaPilotSettings,
        waPilotRules,
        addWaPilotRule,
        updateWaPilotRule,
        deleteWaPilotRule,
        waPilotLogs,
        deleteWaPilotLog,
        clearWaPilotLogs,
        waPilotSendModal,
        openWaPilotSendModal,
        closeWaPilotSendModal,
        testWaPilotConnection,
        getWaPilotInstanceStatus,
        sendWaPilotMessage,
        refreshWaPilotLogStatus,
        syncAllWaPilotPendingStatuses,
        retryWaPilotMessage,
        syncWaPilotIncomingEvents,
        updateEmailConfig,
        updateSmsConfig,
        updateOtpConfig,
        updateDocTypeControl,
        recordOtpLog,
        testEmailConnection,
        sendEmailMessage,
        testSmsConnection,
        getSmsStatus,
        sendSmsMessage,

        allZatcaConfigs,
        allZatcaInvoices,
        allZatcaLogs,
        allInvoices,
        allPosInvoices,
        allClients,
        zatcaConfig,
        zatcaInvoices,
        zatcaLogs,
        isZatcaBusy,
        zatcaSubTab,
        setZatcaSubTab,
        getZatcaConfigForCompany,
        updateZatcaConfig,
        refreshZatcaServerStatus,
        saveZatcaCredentials,
        generateZatcaCsr,
        requestZatcaComplianceCsid,
        runZatcaComplianceCheck,
        requestZatcaProductionCsid,
        generateZatcaInvoiceXml,
        submitInvoiceToZatca,
        batchSubmitToZatca,
        clearZatcaLogs,

        notifications,
        unreadNotificationsCount,
        activeToasts,
        notificationPrefs,
        notifyEvent,
        markNotificationRead,
        markAllNotificationsRead,
        dismissNotification,
        clearReadNotifications,
        dismissToast,
        updateNotificationPrefs,
        navigateFromNotification,

        activityLogs,
        loadPreset,
        resetToSampleData,
        startFreshSystem,
        exportDataJSON,
        getBackupDataJSON,
        importDataJSON,
        publishExcelImport,

        stats: {
          totalRevenue,
          totalCollected,
          outstandingReceivables,
          totalPurchases,
          totalPurchasesPaid,
          outstandingPayables,
          totalExpenses,
          netProfit,
          stockValuation,
          lowStockCount,
          activeProjectsCount
        }
      }}
    >
      {children}
    </ErpContext.Provider>
  );
};

export const useErp = () => {
  const context = useContext(ErpContext);
  if (!context) {
    throw new Error('useErp must be used within an ErpProvider');
  }
  return context;
};
