import React, { useEffect, useMemo, useState } from 'react';
import { useErp, NavTab, AccountingSubTab } from '../../context/ErpContext';
import { Company, CompanySettings, CurrencyCode, FiscalYear, AttachmentItem } from '../../types/erp';
import { defaultCompanySettings } from '../../data/mockData';
import { AttachmentsField } from '../Common/AttachmentsField';
import { NumericInput } from '../Common/NumericInput';
import { processCompanyLogoFile } from '../../utils/fileUtils';
import {
  Building2,
  ArrowRight,
  ArrowLeft,
  Save,
  Check,
  CheckCircle2,
  Trash2,
  Landmark,
  Boxes,
  CalendarRange,
  Link2,
  FileText,
  Sparkles,
  Plus,
  Lock,
  Unlock,
  AlertCircle,
  GitFork,
  ArrowUpRight,
  Upload,
  Image as ImageIcon,
  X,
  QrCode
} from 'lucide-react';
import { ZatcaSetupTab } from '../../modules/zatca/ZatcaSetupTab';

import {
  ALL_DOMAIN_MODULE_KEYS,
  CompanyDomainModuleKey,
  DOMAIN_CATALOG,
  SELECTABLE_MODULES,
  getDefaultModulesForDomain,
  getDomainDefinition,
  normalizeDomainValue
} from '../../utils/companyDomains';

type CompanyDocTab = 'details' | 'accounts' | 'stock' | 'fiscal' | 'zatca' | 'connections';

interface CompanyFormViewProps {
  company: Company | null;
  initialParentCompanyId?: string;
  onBack?: () => void;
  onSaved?: (saved: Company) => void;
  onDeleted?: (deletedId: string) => void;
}

const CURRENCY_MAP: Record<CurrencyCode, { symbol: string; defaultTax: number; countryAr: string; countryEn: string }> = {
  EGP: { symbol: 'ج.م', defaultTax: 14, countryAr: 'مصر', countryEn: 'Egypt' },
  SAR: { symbol: 'ر.س', defaultTax: 15, countryAr: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia' },
  AED: { symbol: 'د.إ', defaultTax: 5, countryAr: 'الإمارات العربية المتحدة', countryEn: 'United Arab Emirates' },
  KWD: { symbol: 'د.ك', defaultTax: 0, countryAr: 'الكويت', countryEn: 'Kuwait' },
  QAR: { symbol: 'ر.ق', defaultTax: 0, countryAr: 'قطر', countryEn: 'Qatar' },
  USD: { symbol: '$', defaultTax: 0, countryAr: 'الولايات المتحدة', countryEn: 'United States' },
  EUR: { symbol: '€', defaultTax: 20, countryAr: 'الاتحاد الأوروبي', countryEn: 'European Union' }
};

export const CompanyFormView: React.FC<CompanyFormViewProps> = ({
  company,
  initialParentCompanyId,
  onBack,
  onSaved,
  onDeleted
}) => {
  const {
    companies,
    allowedCompanies,
    activeCompany,
    switchCompany,
    addCompany,
    updateCompany,
    deleteCompany,
    getCompanyTransactionSummary,
    clearCompanyTransactions,
    allFiscalYears,
    addFiscalYear,
    updateFiscalYear,
    deleteFiscalYear,
    setDefaultFiscalYear,
    getCompanyAccounts,
    getCompanyCostCenters,
    getCompanyWarehouses,
    getCompanyConnections,
    updateSettings,
    hasPermission,
    isModuleInstalled,
    setActiveTab,
    setBuildSubTab,
    setAccountingSubTab,
    setCompaniesSection,
    language
  } = useErp();

  const isAr = language === 'ar';
  const isNew = !company;
  const isActiveCompany = company?.id === activeCompany.id;
  const isZatcaInstalled = isModuleInstalled('zatca');

  const [docTab, setDocTab] = useState<CompanyDocTab>('details');

  useEffect(() => {
    if (docTab === 'zatca' && !isZatcaInstalled) {
      setDocTab('details');
    }
  }, [docTab, isZatcaInstalled]);
  const [code, setCode] = useState('');
  const [abbr, setAbbr] = useState('');
  const [isGroup, setIsGroup] = useState(false);
  const [parentCompanyId, setParentCompanyId] = useState('');
  const [form, setForm] = useState<CompanySettings>(defaultCompanySettings);
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [logoError, setLogoError] = useState<string | null>(null);

  // Create mode flags
  const [createStarterSetup, setCreateStarterSetup] = useState(true);
  const [switchAfterCreate, setSwitchAfterCreate] = useState(true);

  // Inline feedback & 2-step delete state
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [confirmDeleteCompany, setConfirmDeleteCompany] = useState(false);
  const [clearTxModalOpen, setClearTxModalOpen] = useState(false);
  const [clearTxAcknowledged, setClearTxAcknowledged] = useState(false);

  // Fiscal Year inline add state
  const [showAddFy, setShowAddFy] = useState(false);
  const [newFyName, setNewFyName] = useState('2027');
  const [newFyStart, setNewFyStart] = useState('2027-01-01');
  const [newFyEnd, setNewFyEnd] = useState('2027-12-31');
  const [newFyDefault, setNewFyDefault] = useState(false);
  const [confirmDeleteFyId, setConfirmDeleteFyId] = useState<string | null>(null);

  useEffect(() => {
    setErrorNotice(null);
    setConfirmDeleteCompany(false);
    setClearTxModalOpen(false);
    setClearTxAcknowledged(false);
    setConfirmDeleteFyId(null);

    if (company) {
      setCode(company.code);
      setAbbr(company.abbr || company.settings.abbr || '');
      setIsGroup(Boolean(company.isGroup));
      setParentCompanyId(company.parentCompanyId || '');
      setForm({
        ...defaultCompanySettings,
        ...company.settings,
        domain: normalizeDomainValue(company.settings.domain) || 'All Modules',
        abbr: company.abbr || company.settings.abbr || ''
      });
      setAttachments(company.attachments || []);
      setLogoError(null);
    } else {
      const nextNum = companies.length + 1;
      const suggestedAbbr = `C${nextNum}`;
      setCode(`COMP-0${nextNum}`);
      setAbbr(suggestedAbbr);
      setIsGroup(false);
      setParentCompanyId(initialParentCompanyId || '');
      setForm({
        ...defaultCompanySettings,
        name: '',
        nameEn: '',
        abbr: suggestedAbbr,
        domain: 'All Modules',
        enabledModules: [...ALL_DOMAIN_MODULE_KEYS],
        slogan: '',
        taxNumber: '',
        commercialRecord: '',
        phone: '',
        email: '',
        website: '',
        address: '',
        bankName: '',
        bankIban: '',
        bankAccount: '',
        invoicePrefix: `${suggestedAbbr}-INV-`,
        quotePrefix: `${suggestedAbbr}-QUO-`,
        purchasePrefix: `${suggestedAbbr}-PINV-`,
        journalPrefix: `${suggestedAbbr}-JV-`,
        paymentPrefix: `${suggestedAbbr}-PAY-`,
        stockEntryPrefix: `${suggestedAbbr}-STE-`,
        assetPrefix: `${suggestedAbbr}-AST-`,
        fiscalYear: '2026',
        defaultBankAccountId: '',
        defaultCashAccountId: '',
        defaultReceivableAccountId: '',
        defaultPayableAccountId: '',
        defaultIncomeAccountId: '',
        defaultExpenseAccountId: '',
        defaultInventoryAccountId: '',
        defaultPayrollAccountId: '',
        defaultTaxAccountId: '',
        defaultCostCenterId: '',
        defaultWarehouseId: '',
        defaultLetterhead: '',
        defaultHolidayList: '',
        reportingCurrency: defaultCompanySettings.currency
      });
      setAttachments([]);
      setLogoError(null);
      setDocTab('details');
    }
  }, [company?.id, initialParentCompanyId]);

  const companyAccounts = useMemo(
    () => (company ? getCompanyAccounts(company.id).filter(a => !a.isGroup) : []),
    [company, getCompanyAccounts]
  );
  const companyCostCenters = useMemo(
    () => (company ? getCompanyCostCenters(company.id).filter(cc => !cc.isGroup) : []),
    [company, getCompanyCostCenters]
  );
  const companyWarehouses = useMemo(
    () => (company ? getCompanyWarehouses(company.id) : []),
    [company, getCompanyWarehouses]
  );
  const companyFiscalYears = useMemo(
    () =>
      company
        ? allFiscalYears
            .filter(fy => (fy.companyId || 'comp-1') === company.id)
            .sort((a, b) => b.name.localeCompare(a.name))
        : [],
    [company, allFiscalYears]
  );
  const connections = useMemo(
    () => (company ? getCompanyConnections(company.id) : null),
    [company, getCompanyConnections]
  );

  const parentGroupOptions = useMemo(
    () => companies.filter(c => c.id !== company?.id && c.isGroup),
    [companies, company?.id]
  );

  const childCompanies = useMemo(
    () => (company ? companies.filter(c => c.parentCompanyId === company.id) : []),
    [companies, company]
  );

  const txSummary = useMemo(
    () => (company ? getCompanyTransactionSummary(company.id) : null),
    [company, getCompanyTransactionSummary]
  );
  const hasCompanyTransactions = Boolean(txSummary && txSummary.total > 0);

  const updateField = <K extends keyof CompanySettings>(key: K, val: CompanySettings[K]) => {
    setForm(prev => ({ ...prev, [key]: val }));
  };

  const activeDomainModules: string[] = Array.isArray(form.enabledModules)
    ? form.enabledModules
    : [...ALL_DOMAIN_MODULE_KEYS];

  const handleDomainChange = (newDomain: string) => {
    const presetModules = getDefaultModulesForDomain(newDomain);
    setForm(prev => ({
      ...prev,
      domain: newDomain,
      enabledModules: presetModules
    }));
  };

  const handleToggleModule = (modKey: CompanyDomainModuleKey) => {
    setForm(prev => {
      const base = Array.isArray(prev.enabledModules)
        ? prev.enabledModules
        : [...ALL_DOMAIN_MODULE_KEYS];
      const next = base.includes(modKey) ? base.filter(k => k !== modKey) : [...base, modKey];
      return { ...prev, enabledModules: next };
    });
  };

  const handleResetDomainModules = () => {
    const presetModules = getDefaultModulesForDomain(form.domain);
    setForm(prev => ({
      ...prev,
      enabledModules: presetModules
    }));
  };

  const handleAbbrChange = (raw: string) => {
    const cleaned = raw.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 6);
    setAbbr(cleaned);
    setForm(prev => {
      if (!isNew) return { ...prev, abbr: cleaned };
      const prefix = cleaned || 'C';
      return {
        ...prev,
        abbr: cleaned,
        invoicePrefix: `${prefix}-INV-`,
        quotePrefix: `${prefix}-QUO-`,
        purchasePrefix: `${prefix}-PINV-`,
        journalPrefix: `${prefix}-JV-`,
        paymentPrefix: `${prefix}-PAY-`,
        stockEntryPrefix: `${prefix}-STE-`,
        assetPrefix: `${prefix}-AST-`
      };
    });
  };

  const handleCurrencyChange = (curr: CurrencyCode) => {
    const info = CURRENCY_MAP[curr] || { symbol: 'ر.س', defaultTax: 15, countryAr: '', countryEn: '' };
    const nextCountry = isAr ? info.countryAr : info.countryEn;
    setForm(prev => ({
      ...prev,
      currency: curr,
      currencySymbol: info.symbol,
      taxRate: info.defaultTax,
      country: nextCountry
    }));
    if (isActiveCompany && !isNew) {
      updateSettings({
        currency: curr,
        currencySymbol: info.symbol,
        taxRate: info.defaultTax,
        country: nextCountry
      });
    }
  };

  const handleZeroTaxSelect = () => {
    setForm(prev => ({ ...prev, taxRate: 0 }));
    if (isActiveCompany && !isNew) {
      updateSettings({ taxRate: 0 });
    }
  };

  const handleAutoMapAccounts = () => {
    if (!company) return;
    const byCode = (c: string) => companyAccounts.find(a => a.code === c)?.id || '';
    const firstLeafType = (type: string) => companyAccounts.find(a => a.rootType === type)?.id || '';

    setForm(prev => ({
      ...prev,
      defaultCashAccountId: prev.defaultCashAccountId || byCode('1110') || firstLeafType('Asset'),
      defaultBankAccountId: prev.defaultBankAccountId || byCode('1120') || firstLeafType('Asset'),
      defaultReceivableAccountId: prev.defaultReceivableAccountId || byCode('1130') || firstLeafType('Asset'),
      defaultInventoryAccountId: prev.defaultInventoryAccountId || byCode('1140') || firstLeafType('Asset'),
      defaultPayableAccountId: prev.defaultPayableAccountId || byCode('2110') || firstLeafType('Liability'),
      defaultTaxAccountId: prev.defaultTaxAccountId || byCode('2120') || firstLeafType('Liability'),
      defaultIncomeAccountId: prev.defaultIncomeAccountId || byCode('4100') || firstLeafType('Income'),
      defaultExpenseAccountId: prev.defaultExpenseAccountId || byCode('5100') || firstLeafType('Expense'),
      defaultPayrollAccountId: prev.defaultPayrollAccountId || byCode('5210') || firstLeafType('Expense'),
      defaultCostCenterId: prev.defaultCostCenterId || companyCostCenters[0]?.id || '',
      defaultWarehouseId: prev.defaultWarehouseId || companyWarehouses[0]?.id || ''
    }));
    setSavedNotice(
      isAr
        ? 'تم ربط الحسابات ومراكز التكلفة والمستودع الافتراضي تلقائياً — اضغط حفظ لتأكيد التغييرات.'
        : 'Default accounts, cost center & warehouse auto-mapped — save to apply.'
    );
    setTimeout(() => setSavedNotice(null), 3500);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorNotice(null);

    if (!form.name.trim()) {
      setErrorNotice(isAr ? 'يرجى إدخال اسم الشركة.' : 'Company name is required.');
      setDocTab('details');
      return;
    }

    const cleanAbbr = (abbr.trim() || form.abbr || code || 'COMP').toUpperCase().slice(0, 6);
    const payloadSettings: CompanySettings = {
      ...form,
      abbr: cleanAbbr
    };

    if (company) {
      updateCompany(company.id, {
        code: code.trim() || company.code,
        abbr: cleanAbbr,
        isGroup,
        parentCompanyId: parentCompanyId || undefined,
        settings: payloadSettings,
        attachments
      });
      setSavedNotice(isAr ? 'تم حفظ بيانات وإعدادات الشركة بنجاح.' : 'Company document saved.');
      setTimeout(() => setSavedNotice(null), 3000);
      onSaved?.({
        ...company,
        code: code.trim() || company.code,
        abbr: cleanAbbr,
        isGroup,
        parentCompanyId: parentCompanyId || undefined,
        settings: payloadSettings,
        attachments
      });
    } else {
      const created = addCompany({
        code: code.trim() || `COMP-0${companies.length + 1}`,
        abbr: cleanAbbr,
        isGroup,
        parentCompanyId: parentCompanyId || undefined,
        settings: payloadSettings,
        createStarterSetup,
        attachments
      });
      if (switchAfterCreate) {
        switchCompany(created.id);
      }
      setSavedNotice(isAr ? 'تم إنشاء الشركة وتهيئة دفاترها بنجاح.' : 'Company created successfully.');
      onSaved?.(created);
    }
  };

  const handleConfirmClearTransactions = () => {
    if (!company || !clearTxAcknowledged) return;
    clearCompanyTransactions(company.id);
    setClearTxModalOpen(false);
    setClearTxAcknowledged(false);
    setConfirmDeleteCompany(false);
    setErrorNotice(null);
    setSavedNotice(
      isAr
        ? 'تم حذف كافة المعاملات والإجراءات المالية وتصفير الأرصدة بنجاح — يمكنك الآن حذف الشركة.'
        : 'All company transactions were deleted and balances zeroed out — you can now delete the company.'
    );
    setTimeout(() => setSavedNotice(null), 5000);
  };

  const handleDeleteCompanyConfirm = () => {
    if (!company) return;
    if (hasCompanyTransactions) {
      setErrorNotice(
        isAr
          ? 'لا يمكن حذف شركة تحتوي على معاملات وإجراءات مالية. يرجى حذف المعاملات وتصفيرها أولاً.'
          : 'Cannot delete a company with financial transactions. Delete and zero its transactions first.'
      );
      setConfirmDeleteCompany(false);
      return;
    }
    if (companies.length <= 1) {
      setErrorNotice(isAr ? 'لا يمكن حذف الشركة الوحيدة المسجلة في النظام.' : 'Cannot delete the only remaining company.');
      setConfirmDeleteCompany(false);
      return;
    }
    if (childCompanies.length > 0) {
      setErrorNotice(
        isAr
          ? `لا يمكن حذف شركة مجموعة تضم ${childCompanies.length} شركة تابعة. قم بفصل أو حذف الشركات التابعة أولاً.`
          : `Cannot delete a Group Company with ${childCompanies.length} subsidiary companies.`
      );
      setConfirmDeleteCompany(false);
      return;
    }
    const ok = deleteCompany(company.id);
    if (ok) {
      onDeleted?.(company.id);
    }
  };

  const handleAddFiscalYear = () => {
    if (!company || !newFyName.trim() || !newFyStart || !newFyEnd) return;
    addFiscalYear({
      companyId: company.id,
      name: newFyName.trim(),
      yearStartDate: newFyStart,
      yearEndDate: newFyEnd,
      isClosed: false,
      isDefault: newFyDefault
    });
    if (newFyDefault) {
      updateField('fiscalYear', newFyName.trim());
    }
    setShowAddFy(false);
    const nextYr = String(Number(newFyName) ? Number(newFyName) + 1 : 2028);
    setNewFyName(nextYr);
    setNewFyStart(`${nextYr}-01-01`);
    setNewFyEnd(`${nextYr}-12-31`);
    setNewFyDefault(false);
  };

  const handleJumpConnection = (tab: NavTab, subTab?: AccountingSubTab) => {
    if (!company) return;
    const isAllowed = allowedCompanies.some(c => c.id === company.id);
    if (!isAllowed) {
      setErrorNotice(isAr ? 'ليست لديك صلاحية الوصول لهذه الشركة.' : 'No access permission for this company.');
      return;
    }
    if (company.id !== activeCompany.id) {
      switchCompany(company.id);
    }
    if (tab === 'accounting') {
      setAccountingSubTab(subTab || 'coa');
    }
    setActiveTab(tab);
  };

  const parentName = useMemo(() => {
    if (!parentCompanyId) return null;
    const p = companies.find(c => c.id === parentCompanyId);
    return p ? (isAr ? p.settings.name : p.settings.nameEn || p.settings.name) : null;
  }, [parentCompanyId, companies, isAr]);

  const inputClass =
    'w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500 transition-colors';
  const labelClass = 'block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1';

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* ERPNext Document Form Header Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0"
                title={isAr ? 'العودة إلى قائمة الشركات' : 'Back to Companies'}
              >
                {isAr ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
              </button>
            )}
            <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700 overflow-hidden">
              {form.logoUrl ? (
                <img src={form.logoUrl} alt={form.name || code} className="w-full h-full object-contain p-1" />
              ) : (
                <Building2 className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                  {isNew
                    ? isAr
                      ? 'شركة جديدة (ملف شركة)'
                      : 'New Company'
                    : isAr
                    ? form.name || company.settings.name
                    : form.nameEn || form.name}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                <span className="font-mono">{code}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {isGroup
                    ? isAr
                      ? 'شركة مجموعة (أم)'
                      : 'Group Company'
                    : isAr
                    ? 'شركة تشغيلية'
                    : 'Operating Company'}
                </span>
                {parentName && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {isAr ? 'تابعة لـ:' : 'Parent:'} {parentName}
                    </span>
                  </>
                )}
                {!isNew && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className={isActiveCompany ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}>
                      {isActiveCompany
                        ? isAr
                          ? 'نشطة في مساحة العمل'
                          : 'Active Workspace'
                        : isAr
                        ? 'غير نشطة حالياً'
                        : 'Inactive'}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Document Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!isNew && !isActiveCompany && allowedCompanies.some(c => c.id === company.id) && (
              <button
                type="button"
                onClick={() => switchCompany(company.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
              >
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{isAr ? 'تعيين كشركة نشطة' : 'Set as Active'}</span>
              </button>
            )}

            {!isNew && hasPermission('accounting', 'delete') && hasCompanyTransactions && (
              <button
                type="button"
                onClick={() => {
                  setClearTxAcknowledged(false);
                  setClearTxModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/50 text-xs font-semibold transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'حذف المعاملات المالية' : 'Delete Transactions'}</span>
              </button>
            )}

            {!isNew && hasPermission('accounting', 'delete') && !hasCompanyTransactions && (
              confirmDeleteCompany ? (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800">
                  <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                    {isAr ? 'تأكيد حذف الشركة؟' : 'Confirm delete?'}
                  </span>
                  <button
                    type="button"
                    onClick={handleDeleteCompanyConfirm}
                    className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold"
                  >
                    {isAr ? 'نعم، حذف' : 'Delete'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteCompany(false)}
                    className="px-2 py-0.5 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 text-[11px]"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteCompany(true)}
                  disabled={companies.length <= 1 || childCompanies.length > 0}
                  title={
                    companies.length <= 1
                      ? isAr
                        ? 'لا يمكن حذف الشركة الوحيدة'
                        : 'Cannot delete sole company'
                      : childCompanies.length > 0
                      ? isAr
                        ? 'لا يمكن حذف شركة مجموعة تضم شركات تابعة'
                        : 'Cannot delete parent company with subsidiaries'
                      : isAr
                      ? 'حذف الشركة'
                      : 'Delete Company'
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isAr ? 'حذف الشركة' : 'Delete Company'}</span>
                </button>
              )
            )}

            {(isNew ? hasPermission('accounting', 'create') : hasPermission('accounting', 'edit')) && (
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isNew ? (isAr ? 'حفظ وإنشاء' : 'Create') : isAr ? 'حفظ التغييرات' : 'Save'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Transaction Guard Banner when company still has financial operations */}
        {!isNew && hasPermission('accounting', 'delete') && hasCompanyTransactions && txSummary && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-3 rounded-lg bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-200 text-xs">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <div>
                <p className="font-bold">
                  {isAr
                    ? `هذه الشركة تحتوي على معاملات وإجراءات مالية (${txSummary.total} سجل/رصيد)، ولا يمكن حذفها مباشرة.`
                    : `This company has active financial transactions (${txSummary.total} records/balances) and cannot be deleted directly.`}
                </p>
                <p className="text-[11px] text-amber-700 dark:text-amber-300/90 mt-0.5">
                  {isAr
                    ? 'لإظهار زر حذف الشركة، يجب أولاً حذف المعاملات وتأكيد تصفير كافة الأرصدة والحركات المالية للشركة.'
                    : 'To unlock company deletion, you must first delete its transactions and confirm that all financial balances will be zeroed out.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setClearTxAcknowledged(false);
                setClearTxModalOpen(true);
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              {isAr ? 'حذف المعاملات وتصفيرها' : 'Delete & Zero Transactions'}
            </button>
          </div>
        )}

        {/* Inline Feedback Notices */}
        {savedNotice && (
          <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{savedNotice}</span>
          </div>
        )}
        {errorNotice && (
          <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorNotice}</span>
          </div>
        )}

        {/* ERPNext DocType Section Tabs */}
        <div className="flex flex-wrap items-center gap-1 pt-2 border-t border-slate-100 dark:border-slate-800">
          {[
            { id: 'details' as CompanyDocTab, ar: 'التفاصيل والهوية', en: 'Details', icon: FileText },
            { id: 'accounts' as CompanyDocTab, ar: 'الحسابات الافتراضية', en: 'Accounts & Defaults', icon: Landmark },
            { id: 'stock' as CompanyDocTab, ar: 'المخزون والتقييم', en: 'Stock & Valuation', icon: Boxes },
            { id: 'fiscal' as CompanyDocTab, ar: 'السنوات المالية والترقيم', en: 'Fiscal Years & Prefixes', icon: CalendarRange },
            ...(isZatcaInstalled
              ? [{ id: 'zatca' as CompanyDocTab, ar: 'إعدادات ZATCA', en: 'ZATCA Settings', icon: QrCode }]
              : []),
            ...(!isNew
              ? [{ id: 'connections' as CompanyDocTab, ar: 'الروابط والمؤشرات', en: 'Connections', icon: Link2 }]
              : [])
          ].map(tab => {
            const Icon = tab.icon;
            const active = docTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDocTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{isAr ? tab.ar : tab.en}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: DETAILS & HIERARCHY */}
      {docTab === 'details' && (
        <div className="space-y-5">
          {/* تهيئة الضرائب (Tax Configuration Only) */}
          {(isActiveCompany || isNew) && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                    {isAr ? 'تهيئة الضرائب' : 'Tax Configuration'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isAr
                      ? 'اضبط ضريبة الدولة والعملة (أو ضريبة صفر) بنقرة واحدة'
                      : 'Configure country tax rate (or zero tax) and currency in one click'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { curr: 'EGP' as CurrencyCode, ar: 'مصر (14%)', en: 'Egypt (14%)' },
                      { curr: 'SAR' as CurrencyCode, ar: 'السعودية (15%)', en: 'KSA (15%)' },
                      { curr: 'AED' as CurrencyCode, ar: 'الإمارات (5%)', en: 'UAE (5%)' },
                      { curr: 'KWD' as CurrencyCode, ar: 'الكويت (0%)', en: 'Kuwait (0%)' },
                      { curr: 'QAR' as CurrencyCode, ar: 'قطر (0%)', en: 'Qatar (0%)' }
                    ]
                  ).map(item => {
                    const expectedTax = CURRENCY_MAP[item.curr].defaultTax;
                    const isSelected = form.currency === item.curr && form.taxRate === expectedTax;
                    return (
                      <button
                        key={item.curr}
                        type="button"
                        onClick={() => handleCurrencyChange(item.curr)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                          isSelected
                            ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-400 text-indigo-700 dark:text-indigo-300'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                        }`}
                      >
                        {isAr ? item.ar : item.en}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={handleZeroTaxSelect}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                      form.taxRate === 0
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    {isAr ? 'ضريبة صفر (0%)' : 'Zero Tax (0%)'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Core Identity & Hierarchy */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white pb-2.5 border-b border-slate-100 dark:border-slate-800">
              {isAr ? 'الهوية الأساسية والهيكل المؤسسي (Company Identity & Hierarchy)' : 'Company Identity & Hierarchy'}
            </h3>

            <div className={`grid grid-cols-1 ${isNew ? 'sm:grid-cols-3' : ''} gap-4`}>
              <div className={isNew ? 'sm:col-span-2' : ''}>
                <label className={labelClass}>{isAr ? 'اسم الشركة (بالعربية) *' : 'Company Name (AR) *'}</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={e => updateField('name', e.target.value)}
                  placeholder={isAr ? 'شركة ...' : 'Company Name'}
                  className={inputClass}
                />
              </div>

              <div className={!isNew ? 'hidden' : ''}>
                <label className={labelClass}>{isAr ? 'الاختصار (Abbr) *' : 'Abbr *'}</label>
                <input
                  type="text"
                  required
                  readOnly={!isNew}
                  disabled={!isNew}
                  value={abbr}
                  onChange={e => handleAbbrChange(e.target.value)}
                  title={!isNew ? (isAr ? 'اختصار الشركة ثابت ولا يمكن تعديله بعد الإنشاء' : 'Company abbreviation is fixed after creation') : undefined}
                  placeholder="COMP"
                  className={`${inputClass} font-mono uppercase ${!isNew ? '!bg-slate-100 dark:!bg-slate-800/70 !text-slate-600 dark:!text-slate-300 cursor-not-allowed select-all' : ''}`}
                />
              </div>

              <div className="hidden">
                <label className={labelClass}>{isAr ? 'كود الشركة' : 'Company Code'}</label>
                <input
                  type="text"
                  readOnly
                  disabled
                  value={code}
                  title={isAr ? 'كود الشركة ثابت ولا يمكن تعديله' : 'Company code is fixed and cannot be modified'}
                  placeholder="COMP-01"
                  className={`${inputClass} font-mono !bg-slate-100 dark:!bg-slate-800/70 !text-slate-600 dark:!text-slate-300 cursor-not-allowed select-all`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="lg:col-span-2">
                <label className={labelClass}>{isAr ? 'اسم الشركة (بالإنجليزية)' : 'Company Name (EN)'}</label>
                <input
                  type="text"
                  value={form.nameEn}
                  onChange={e => updateField('nameEn', e.target.value)}
                  placeholder="Company Co. Ltd."
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'الدولة' : 'Country'}</label>
                <input
                  type="text"
                  value={form.country || ''}
                  onChange={e => updateField('country', e.target.value)}
                  placeholder={isAr ? 'مصر / السعودية' : 'Country'}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'تاريخ التأسيس' : 'Date of Establishment'}</label>
                <input
                  type="date"
                  value={form.dateOfEstablishment || ''}
                  onChange={e => updateField('dateOfEstablishment', e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className={labelClass}>{isAr ? 'الشركة الأم (Parent Company)' : 'Parent Company'}</label>
                <select
                  value={parentCompanyId}
                  onChange={e => setParentCompanyId(e.target.value)}
                  className={inputClass}
                >
                  <option value="">{isAr ? '-- شركة مستقلة / رئيسية --' : '-- Root / Independent --'}</option>
                  {parentGroupOptions.map(p => (
                    <option key={p.id} value={p.id}>
                      {isAr ? p.settings.name : p.settings.nameEn || p.settings.name} ({p.abbr || p.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <label className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isGroup}
                    onChange={e => setIsGroup(e.target.checked)}
                    disabled={childCompanies.length > 0}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                      <GitFork className="w-3.5 h-3.5 text-indigo-500" />
                      <span>{isAr ? 'هل مجموعة (Is Group)' : 'Is Group'}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">
                      {isAr ? 'تسمح بإضافة شركات تابعة تحتها' : 'Can have subsidiary companies'}
                    </div>
                  </div>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className={labelClass}>{isAr ? 'العملة الافتراضية *' : 'Default Currency *'}</label>
                <select
                  value={form.currency}
                  onChange={e => handleCurrencyChange(e.target.value as CurrencyCode)}
                  className={inputClass}
                >
                  <option value="EGP">EGP - جنيه مصري (ج.م)</option>
                  <option value="SAR">SAR - ريال سعودي (ر.س)</option>
                  <option value="AED">AED - درهم إماراتي (د.إ)</option>
                  <option value="KWD">KWD - دينار كويتي (د.ك)</option>
                  <option value="QAR">QAR - ريال قطري (ر.ق)</option>
                  <option value="USD">USD - دولار أمريكي ($)</option>
                  <option value="EUR">EUR - يورو (€)</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'عملة الإبلاغ (Reporting Currency)' : 'Reporting Currency'}</label>
                <select
                  value={form.reportingCurrency || form.currency}
                  onChange={e => updateField('reportingCurrency', e.target.value as CurrencyCode)}
                  className={inputClass}
                >
                  <option value="EGP">EGP</option>
                  <option value="SAR">SAR</option>
                  <option value="AED">AED</option>
                  <option value="KWD">KWD</option>
                  <option value="QAR">QAR</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'ضريبة القيمة المضافة الافتراضية (%)' : 'Default VAT (%)'}</label>
                <NumericInput
                  min={0}
                  max={100}
                  value={form.taxRate}
                  onChange={val => updateField('taxRate', val)}
                  className={`${inputClass} tabular-nums font-mono`}
                />
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'رأس الرسالة الافتراضي (Letterhead)' : 'Default Letterhead'}</label>
                <input
                  type="text"
                  value={form.defaultLetterhead || ''}
                  onChange={e => updateField('defaultLetterhead', e.target.value)}
                  placeholder={isAr ? 'الترويسة الرسمية...' : 'Official Letterhead'}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>{isAr ? 'قائمة العطل الافتراضية (Holiday List)' : 'Default Holiday List'}</label>
                <input
                  type="text"
                  value={form.defaultHolidayList || ''}
                  onChange={e => updateField('defaultHolidayList', e.target.value)}
                  placeholder={isAr ? 'العطلات الرسمية...' : 'Official Holidays'}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'الشعار اللفظي (Slogan)' : 'Company Slogan'}</label>
                <input
                  type="text"
                  value={form.slogan}
                  onChange={e => updateField('slogan', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Domain & Enabled Modules Configuration */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  {isAr
                    ? 'تخصص الشركة (Domain) والموديولات المفعّلة'
                    : 'Company Domain & Active Modules'}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {isAr
                    ? 'اختيار التخصص يحدد تلقائياً الموديولات التي تظهر في النظام لهذه الشركة مع بقاء الموديولات الأساسية مفعّلة دائماً.'
                    : 'Selecting a domain automatically configures which operational modules appear for this company alongside always-on core modules.'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetDomainModules}
                className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                {isAr ? 'تطبيق افتراضي التخصص' : 'Apply Domain Defaults'}
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-5 space-y-2">
                <label className={labelClass}>
                  {isAr ? 'الدومين / التخصص (Domain) *' : 'Domain / Industry *'}
                </label>
                <select
                  value={normalizeDomainValue(form.domain) || 'All Modules'}
                  onChange={e => handleDomainChange(e.target.value)}
                  className={inputClass}
                >
                  {DOMAIN_CATALOG.map(opt => (
                    <option key={opt.value} value={opt.value}>
                      {isAr ? opt.ar : opt.en}
                    </option>
                  ))}
                </select>
                {(() => {
                  const def = getDomainDefinition(form.domain);
                  if (!def) return null;
                  return (
                    <p className="text-[11px] text-indigo-700 dark:text-indigo-300 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-900 rounded-lg px-3 py-2">
                      {isAr ? def.descAr : def.descEn}
                    </p>
                  );
                })()}
              </div>

              <div className="lg:col-span-7 space-y-2">
                <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  {isAr
                    ? 'الموديولات الأساسية المثبتة بالنظام:'
                    : 'Installed Core System Modules:'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    { key: 'accounting', ar: 'المحاسبة والمالية', en: 'Accounting' },
                    { key: 'hr', ar: 'الموارد البشرية', en: 'Human Resources' },
                    { key: 'payroll', ar: 'الرواتب والأجور', en: 'Payroll' },
                    { key: 'users', ar: 'المستخدمين والصلاحيات', en: 'Users & Permissions' },
                    { key: 'settings', ar: 'إعدادات النظام', en: 'System Settings' }
                  ]
                    .filter(core => isModuleInstalled(core.key))
                    .map(core => (
                      <span
                        key={core.key}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        {isAr ? core.ar : core.en}
                      </span>
                    ))}
                </div>
              </div>
            </div>

            {(() => {
              const installedSelectable = SELECTABLE_MODULES.filter(mod => isModuleInstalled(mod.id));
              const activeInstalledCount = installedSelectable.filter(m =>
                activeDomainModules.includes(m.id)
              ).length;
              return (
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      {isAr
                        ? `موديولات التخصص المفعّلة (${activeInstalledCount} / ${installedSelectable.length})`
                        : `Enabled Domain Modules (${activeInstalledCount} / ${installedSelectable.length})`}
                    </span>
                    {hasPermission('build', 'view') && (
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400">
                          {isAr ? 'يمكنك تثبيت تطبيقات إضافية من البناء والتخصيص' : 'Install more apps from Build Studio'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setBuildSubTab('installed_apps');
                            setActiveTab('build');
                          }}
                          className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
                        >
                          {isAr ? 'التطبيقات المثبتة' : 'Installed Apps'}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {installedSelectable.map(mod => {
                      const isChecked = activeDomainModules.includes(mod.id);
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() => handleToggleModule(mod.id)}
                          className={`flex items-start justify-between gap-2.5 p-3 rounded-xl border text-start transition-colors ${
                            isChecked
                              ? 'bg-indigo-50/70 dark:bg-indigo-950/35 border-indigo-400 dark:border-indigo-700 text-slate-900 dark:text-white'
                              : 'bg-slate-50/60 dark:bg-slate-800/30 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">
                              {isAr ? mod.labelAr : mod.labelEn}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                              {isAr ? mod.descAr : mod.descEn}
                            </div>
                          </div>
                          <span
                            className={`w-4 h-4 mt-0.5 rounded flex items-center justify-center border shrink-0 ${
                              isChecked
                                ? 'bg-indigo-600 border-indigo-600 text-white'
                                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {isChecked && <Check className="w-2.5 h-2.5" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Legal, Registration & Contact */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white pb-2.5 border-b border-slate-100 dark:border-slate-800">
              {isAr ? 'البيانات الضريبية والتسجيل والاتصال' : 'Tax, Registration & Contact'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className={labelClass}>{isAr ? 'الرقم الضريبي (Tax ID)' : 'Tax / VAT ID'}</label>
                <input
                  type="text"
                  value={form.taxNumber}
                  onChange={e => updateField('taxNumber', e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className={labelClass}>{isAr ? 'السجل التجاري' : 'Commercial Register'}</label>
                <input
                  type="text"
                  value={form.commercialRecord}
                  onChange={e => updateField('commercialRecord', e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className={labelClass}>{isAr ? 'رقم الهاتف' : 'Phone'}</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={e => updateField('phone', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>{isAr ? 'البريد الإلكتروني' : 'Email'}</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={e => updateField('email', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className={labelClass}>{isAr ? 'الموقع الإلكتروني' : 'Website'}</label>
                <input
                  type="text"
                  value={form.website}
                  onChange={e => updateField('website', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>{isAr ? 'العنوان المسجل' : 'Registered Address'}</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={e => updateField('address', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className={labelClass}>{isAr ? 'اسم البنك الرئيسي' : 'Bank Name'}</label>
                <input
                  type="text"
                  value={form.bankName}
                  onChange={e => updateField('bankName', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>{isAr ? 'رقم الآيبان (IBAN)' : 'IBAN'}</label>
                <input
                  type="text"
                  value={form.bankIban}
                  onChange={e => updateField('bankIban', e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className={labelClass}>{isAr ? 'رقم الحساب البنكي' : 'Bank Account #'}</label>
                <input
                  type="text"
                  value={form.bankAccount}
                  onChange={e => updateField('bankAccount', e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>
          </div>

          {/* Company Logo & Official Documents / Attachments */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            {/* Company Logo Card */}
            <div className="lg:col-span-5 border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-slate-50/40 dark:bg-slate-800/20 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {isAr ? 'شعار الشركة (Company Logo)' : 'Company Logo'}
                  </h4>
                </div>
                {form.logoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      updateField('logoUrl', '');
                      setLogoError(null);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{isAr ? 'إزالة' : 'Remove'}</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3.5">
                <div className="w-20 h-20 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden shrink-0">
                  {form.logoUrl ? (
                    <img
                      src={form.logoUrl}
                      alt={form.name || 'Company Logo'}
                      className="w-full h-full object-contain p-1.5"
                    />
                  ) : (
                    <Building2 className="w-7 h-7 text-slate-300 dark:text-slate-600" />
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isAr ? 'رفع صورة الشعار' : 'Upload Logo'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      className="hidden"
                      onChange={async e => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        setLogoError(null);
                        const res = await processCompanyLogoFile(file, isAr);
                        if (res.error) {
                          setLogoError(res.error);
                        } else if (res.dataUrl) {
                          updateField('logoUrl', res.dataUrl);
                        }
                      }}
                    />
                  </label>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {isAr
                      ? 'يظهر الشعار في الفواتير والسندات المطبوعة والقائمة الجانبية. يُفضّل PNG شفاف.'
                      : 'Appears on printed invoices, vouchers & sidebar. Transparent PNG recommended.'}
                  </p>
                </div>
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'أو رابط شعار مباشر (URL)' : 'Or Logo URL'}</label>
                <input
                  type="text"
                  value={form.logoUrl?.startsWith('data:') ? '' : form.logoUrl || ''}
                  onChange={e => updateField('logoUrl', e.target.value)}
                  placeholder={isAr ? 'https://example.com/logo.png' : 'https://example.com/logo.png'}
                  className={`${inputClass} font-mono`}
                />
              </div>

              {logoError && (
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-[11px] text-rose-700 dark:text-rose-300">
                  <span>{logoError}</span>
                  <button type="button" onClick={() => setLogoError(null)}>
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Company Registration Attachments */}
            <div className="lg:col-span-7">
              <AttachmentsField
                attachments={attachments}
                onChange={setAttachments}
                title={isAr ? 'مرفقات ووثائق الشركة (السجل التجاري، البطاقة الضريبية...)' : 'Company Documents & Attachments'}
                compact
              />
            </div>
          </div>

          {/* Starter Setup Options on Create */}
          {isNew && (
            <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5">
              <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-slate-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={createStarterSetup}
                  onChange={e => setCreateStarterSetup(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>
                  {isAr
                    ? 'إنشاء دليل حسابات قياسي ومستودع ومراكز تكلفة وطرق سداد وسنة مالية تلقائياً'
                    : 'Auto-create Chart of Accounts, Default Warehouse, Cost Centers, Payment Methods & Fiscal Year'}
                </span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-slate-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={switchAfterCreate}
                  onChange={e => setSwitchAfterCreate(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>
                  {isAr ? 'التبديل إلى هذه الشركة في مساحة العمل فور الإنشاء' : 'Switch workspace to this company immediately'}
                </span>
              </label>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ACCOUNTS & DEFAULTS */}
      {docTab === 'accounts' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'الحسابات المحاسبية الافتراضية للشركة (Default Accounts)' : 'Default Company Accounts'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr
                  ? 'ربط حسابات دفتر الأستاذ تلقائياً بالفواتير والمدفوعات والمخزون والرواتب على مستوى هذه الشركة.'
                  : 'Map default General Ledger accounts for invoices, payments, inventory, and payroll.'}
              </p>
            </div>
            {!isNew && (
              <button
                type="button"
                onClick={handleAutoMapAccounts}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                <span>{isAr ? 'ربط الحسابات الافتراضية تلقائياً' : 'Auto-Map Accounts'}</span>
              </button>
            )}
          </div>

          {isNew ? (
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
              {isAr
                ? 'سيتم إنشاء دليل الحسابات وتعيين الحسابات الافتراضية تلقائياً فور حفظ الشركة، ويمكنك بعدها تعديل أي حساب من هنا.'
                : 'Chart of Accounts and default accounts will be generated automatically once the company is created.'}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Group 1: Cash, Bank & Tax */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>{isAr ? 'حساب الصندوق / الخزينة الافتراضي' : 'Default Cash Account'}</label>
                  <select
                    value={form.defaultCashAccountId || ''}
                    onChange={e => updateField('defaultCashAccountId', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">{isAr ? '-- غير محدد --' : '-- Not Set --'}</option>
                    {companyAccounts.map(acc => (
                      <option key={acc.id} value={acc.id}>
                        {acc.code} - {isAr ? acc.nameAr : acc.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>{isAr ? 'حساب البنك الافتراضي' : 'Default Bank Account'}</label>
                  <select
                    value={form.defaultBankAccountId || ''}
                    onChange={e => updateField('defaultBankAccountId', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">{isAr ? '-- غير محدد --' : '-- Not Set --'}</option>
                    {companyAccounts.map(acc => (
                      <option key={acc.id} value={acc.id}>
                        {acc.code} - {isAr ? acc.nameAr : acc.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>{isAr ? 'حساب ضريبة القيمة المضافة الافتراضي' : 'Default Tax Account'}</label>
                  <select
                    value={form.defaultTaxAccountId || ''}
                    onChange={e => updateField('defaultTaxAccountId', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">{isAr ? '-- غير محدد --' : '-- Not Set --'}</option>
                    {companyAccounts.map(acc => (
                      <option key={acc.id} value={acc.id}>
                        {acc.code} - {isAr ? acc.nameAr : acc.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Group 2: Receivables, Payables, Payment Terms */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label className={labelClass}>{isAr ? 'حساب العملاء / الذمم المدينة' : 'Default Receivable Account'}</label>
                  <select
                    value={form.defaultReceivableAccountId || ''}
                    onChange={e => updateField('defaultReceivableAccountId', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">{isAr ? '-- غير محدد --' : '-- Not Set --'}</option>
                    {companyAccounts.map(acc => (
                      <option key={acc.id} value={acc.id}>
                        {acc.code} - {isAr ? acc.nameAr : acc.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>{isAr ? 'حساب الموردين / الذمم الدائنة' : 'Default Payable Account'}</label>
                  <select
                    value={form.defaultPayableAccountId || ''}
                    onChange={e => updateField('defaultPayableAccountId', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">{isAr ? '-- غير محدد --' : '-- Not Set --'}</option>
                    {companyAccounts.map(acc => (
                      <option key={acc.id} value={acc.id}>
                        {acc.code} - {isAr ? acc.nameAr : acc.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>{isAr ? 'شروط الدفع الافتراضية' : 'Default Payment Terms'}</label>
                  <input
                    type="text"
                    value={form.defaultPaymentTerms || ''}
                    onChange={e => updateField('defaultPaymentTerms', e.target.value)}
                    placeholder={isAr ? 'مستحق خلال 30 يوم' : 'Net 30 Days'}
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Group 3: Income, Expense, Inventory, Payroll, Cost Center */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label className={labelClass}>{isAr ? 'حساب الإيرادات الافتراضي' : 'Default Income Account'}</label>
                  <select
                    value={form.defaultIncomeAccountId || ''}
                    onChange={e => updateField('defaultIncomeAccountId', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">{isAr ? '-- غير محدد --' : '-- Not Set --'}</option>
                    {companyAccounts.map(acc => (
                      <option key={acc.id} value={acc.id}>
                        {acc.code} - {isAr ? acc.nameAr : acc.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>{isAr ? 'حساب المصروفات / التكلفة الافتراضي' : 'Default Expense Account'}</label>
                  <select
                    value={form.defaultExpenseAccountId || ''}
                    onChange={e => updateField('defaultExpenseAccountId', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">{isAr ? '-- غير محدد --' : '-- Not Set --'}</option>
                    {companyAccounts.map(acc => (
                      <option key={acc.id} value={acc.id}>
                        {acc.code} - {isAr ? acc.nameAr : acc.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>{isAr ? 'حساب الرواتب والأجور الافتراضي' : 'Default Payroll Account'}</label>
                  <select
                    value={form.defaultPayrollAccountId || ''}
                    onChange={e => updateField('defaultPayrollAccountId', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">{isAr ? '-- غير محدد --' : '-- Not Set --'}</option>
                    {companyAccounts.map(acc => (
                      <option key={acc.id} value={acc.id}>
                        {acc.code} - {isAr ? acc.nameAr : acc.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>{isAr ? 'حساب المخزون الافتراضي' : 'Default Inventory Account'}</label>
                  <select
                    value={form.defaultInventoryAccountId || ''}
                    onChange={e => updateField('defaultInventoryAccountId', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">{isAr ? '-- غير محدد --' : '-- Not Set --'}</option>
                    {companyAccounts.map(acc => (
                      <option key={acc.id} value={acc.id}>
                        {acc.code} - {isAr ? acc.nameAr : acc.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>{isAr ? 'مركز التكلفة الافتراضي (Cost Center)' : 'Default Cost Center'}</label>
                  <select
                    value={form.defaultCostCenterId || ''}
                    onChange={e => updateField('defaultCostCenterId', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">{isAr ? '-- غير محدد --' : '-- Not Set --'}</option>
                    {companyCostCenters.map(cc => (
                      <option key={cc.id} value={cc.id}>
                        {cc.code} - {isAr ? cc.nameAr : cc.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>{isAr ? 'قالب شجرة الحسابات' : 'Chart of Accounts Template'}</label>
                  <select
                    value={form.chartOfAccountsTemplate || 'standard_arabic'}
                    onChange={e => updateField('chartOfAccountsTemplate', e.target.value)}
                    className={inputClass}
                  >
                    <option value="standard_arabic">
                      {isAr ? 'الدليل المحاسبي العربي الموحد' : 'Standard Unified COA'}
                    </option>
                    <option value="ifrs_sme">{isAr ? 'معايير IFRS للمنشآت' : 'IFRS for SMEs'}</option>
                    <option value="socpa_ksa">{isAr ? 'معايير الهيئة السعودية (SOCPA)' : 'SOCPA Standards'}</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: STOCK & VALUATION */}
      {docTab === 'stock' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {isAr ? 'سياسة المخزون والتقييم (Stock & Perpetual Inventory)' : 'Stock & Valuation Settings'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isAr
                ? 'تحديد المستودع الافتراضي وطريقة تقييم تكلفة الأصناف والربط الآلي مع المحاسبة.'
                : 'Configure default warehouse, valuation method, and perpetual inventory rules.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>{isAr ? 'المستودع الافتراضي (Default Warehouse)' : 'Default Warehouse'}</label>
              <select
                value={form.defaultWarehouseId || ''}
                onChange={e => updateField('defaultWarehouseId', e.target.value)}
                disabled={isNew}
                className={inputClass}
              >
                <option value="">
                  {isNew
                    ? isAr
                      ? 'يُنشأ تلقائياً بعد حفظ الشركة'
                      : 'Created automatically on save'
                    : isAr
                    ? '-- اختر المستودع الافتراضي --'
                    : '-- Select Warehouse --'}
                </option>
                {companyWarehouses.map(wh => (
                  <option key={wh.id} value={wh.id}>
                    {wh.code} - {wh.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>{isAr ? 'طريقة تقييم المخزون (Valuation Method)' : 'Valuation Method'}</label>
              <select
                value={form.stockValuationMethod || 'Moving Average'}
                onChange={e => updateField('stockValuationMethod', e.target.value as 'FIFO' | 'Moving Average')}
                className={inputClass}
              >
                <option value="Moving Average">
                  {isAr ? 'المتوسط المرجح المتحرك (Moving Average)' : 'Moving Average'}
                </option>
                <option value="FIFO">{isAr ? 'الوارد أولاً يصرف أولاً (FIFO)' : 'FIFO (First In First Out)'}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <label className="flex items-start gap-3 p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.enablePerpetualInventory ?? true}
                onChange={e => updateField('enablePerpetualInventory', e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  {isAr ? 'تفعيل الجرد المستمر (Perpetual Inventory)' : 'Enable Perpetual Inventory'}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {isAr
                    ? 'ترحيل حركات الاستلام والصرف المخزنية مباشرة إلى حساب المخزون في شجرة الحسابات.'
                    : 'Automatically reflect stock movements in General Ledger inventory accounts.'}
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.allowNegativeStock ?? false}
                onChange={e => updateField('allowNegativeStock', e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  {isAr ? 'السماح بالرصيد السالب (Allow Negative Stock)' : 'Allow Negative Stock'}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {isAr
                    ? 'السماح بصرف الأصناف أو فوترتها حتى لو كان الرصيد الفعلي في المستودع صفراً.'
                    : 'Allow issuing or invoicing items when warehouse stock balance is zero.'}
                </p>
              </div>
            </label>
          </div>
        </div>
      )}

      {/* TAB 4: FISCAL YEARS & DOCUMENT NAMING SERIES */}
      {docTab === 'fiscal' && (
        <div className="space-y-5">
          {/* Fiscal Years Manager */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr ? 'السنوات المالية للشركة (Fiscal Years)' : 'Company Fiscal Years'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {isAr
                    ? 'إدارة الفترات المالية، تحديد السنة الافتراضية، وإغلاق أو فتح السنوات المنتهية.'
                    : 'Manage accounting periods, set default fiscal year, and close/reopen periods.'}
                </p>
              </div>
              {!isNew && (
                <button
                  type="button"
                  onClick={() => setShowAddFy(prev => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'سنة مالية جديدة' : 'New Fiscal Year'}</span>
                </button>
              )}
            </div>

            {isNew ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>{isAr ? 'السنة المالية الافتتاحية' : 'Initial Fiscal Year'}</label>
                  <input
                    type="text"
                    value={form.fiscalYear}
                    onChange={e => updateField('fiscalYear', e.target.value)}
                    placeholder="2026"
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>
            ) : (
              <>
                {showAddFy && (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className={labelClass}>{isAr ? 'اسم السنة *' : 'Year Name *'}</label>
                        <input
                          type="text"
                          value={newFyName}
                          onChange={e => setNewFyName(e.target.value)}
                          placeholder="2027"
                          className={`${inputClass} font-mono`}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>{isAr ? 'تاريخ البداية *' : 'Start Date *'}</label>
                        <input
                          type="date"
                          value={newFyStart}
                          onChange={e => setNewFyStart(e.target.value)}
                          className={`${inputClass} font-mono`}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>{isAr ? 'تاريخ النهاية *' : 'End Date *'}</label>
                        <input
                          type="date"
                          value={newFyEnd}
                          onChange={e => setNewFyEnd(e.target.value)}
                          className={`${inputClass} font-mono`}
                        />
                      </div>
                      <div className="flex items-end gap-2">
                        <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer pb-2">
                          <input
                            type="checkbox"
                            checked={newFyDefault}
                            onChange={e => setNewFyDefault(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                          />
                          <span>{isAr ? 'افتراضية' : 'Default'}</span>
                        </label>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAddFy(false)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                      <button
                        type="button"
                        onClick={handleAddFiscalYear}
                        className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                      >
                        {isAr ? 'إضافة السنة المالية' : 'Add Fiscal Year'}
                      </button>
                    </div>
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-start">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                        <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'السنة المالية' : 'Fiscal Year'}</th>
                        <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'بداية الفترة' : 'Start Date'}</th>
                        <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'نهاية الفترة' : 'End Date'}</th>
                        <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                        <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'التحكم' : 'Manage'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                      {companyFiscalYears.map((fy: FiscalYear) => {
                        const isDef = fy.isDefault || fy.name === form.fiscalYear;
                        return (
                          <tr key={fy.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-2.5 px-3 font-mono font-bold text-slate-900 dark:text-white">
                              {fy.name}
                              {isDef && (
                                <span className="ms-2 text-[11px] font-sans font-semibold text-indigo-600 dark:text-indigo-400">
                                  · {isAr ? 'الافتراضية' : 'Default'}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                              {fy.yearStartDate}
                            </td>
                            <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                              {fy.yearEndDate}
                            </td>
                            <td className="py-2.5 px-3">
                              <span
                                className={`text-xs font-semibold ${
                                  fy.isClosed
                                    ? 'text-slate-500 dark:text-slate-400'
                                    : 'text-emerald-600 dark:text-emerald-400'
                                }`}
                              >
                                {fy.isClosed ? (isAr ? 'مغلقة' : 'Closed') : isAr ? 'مفتوحة' : 'Open'}
                              </span>
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="flex items-center justify-end gap-1.5">
                                {!isDef && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDefaultFiscalYear(fy.id, company.id);
                                      updateField('fiscalYear', fy.name);
                                    }}
                                    className="px-2 py-1 rounded text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-slate-700 dark:text-slate-200 hover:text-indigo-600 transition-colors"
                                  >
                                    {isAr ? 'تعيين افتراضية' : 'Set Default'}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => updateFiscalYear(fy.id, { isClosed: !fy.isClosed })}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
                                >
                                  {fy.isClosed ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                                  <span>{fy.isClosed ? (isAr ? 'إعادة فتح' : 'Reopen') : isAr ? 'إغلاق' : 'Close'}</span>
                                </button>
                                {companyFiscalYears.length > 1 &&
                                  (confirmDeleteFyId === fy.id ? (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          deleteFiscalYear(fy.id);
                                          setConfirmDeleteFyId(null);
                                        }}
                                        className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 px-1"
                                      >
                                        {isAr ? 'حذف' : 'Yes'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteFyId(null)}
                                        className="text-[11px] text-slate-500 px-1"
                                      >
                                        {isAr ? 'لا' : 'No'}
                                      </button>
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteFyId(fy.id)}
                                      className="p-1 rounded text-slate-400 hover:text-rose-600 transition-colors"
                                      title={isAr ? 'حذف السنة' : 'Delete Year'}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  ))}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          {/* Document Naming Prefixes */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'سلاسل ترقيم المستندات (Naming Series)' : 'Document Naming Series Prefixes'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr
                  ? 'بادئات الترقيم الخاصة بمستندات هذه الشركة لضمان عدم تداخل الأرقام بين الشركات.'
                  : 'Company-scoped document prefixes across selling, buying, stock, and accounting.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className={labelClass}>{isAr ? 'فواتير المبيعات' : 'Sales Invoice'}</label>
                <input
                  type="text"
                  value={form.invoicePrefix}
                  onChange={e => updateField('invoicePrefix', e.target.value)}
                  className={`${inputClass} font-mono`}
                />
                <span className="text-[10px] font-mono text-slate-400 mt-1 block">{form.invoicePrefix}0001</span>
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'عروض الأسعار' : 'Quotation'}</label>
                <input
                  type="text"
                  value={form.quotePrefix}
                  onChange={e => updateField('quotePrefix', e.target.value)}
                  className={`${inputClass} font-mono`}
                />
                <span className="text-[10px] font-mono text-slate-400 mt-1 block">{form.quotePrefix}0001</span>
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'فواتير المشتريات' : 'Purchase Invoice'}</label>
                <input
                  type="text"
                  value={form.purchasePrefix}
                  onChange={e => updateField('purchasePrefix', e.target.value)}
                  className={`${inputClass} font-mono`}
                />
                <span className="text-[10px] font-mono text-slate-400 mt-1 block">{form.purchasePrefix}0001</span>
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'قيود اليومية' : 'Journal Entry'}</label>
                <input
                  type="text"
                  value={form.journalPrefix}
                  onChange={e => updateField('journalPrefix', e.target.value)}
                  className={`${inputClass} font-mono`}
                />
                <span className="text-[10px] font-mono text-slate-400 mt-1 block">{form.journalPrefix}0001</span>
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'سندات القبض والصرف' : 'Payment Entry'}</label>
                <input
                  type="text"
                  value={form.paymentPrefix || ''}
                  onChange={e => updateField('paymentPrefix', e.target.value)}
                  placeholder="PAY-"
                  className={`${inputClass} font-mono`}
                />
                <span className="text-[10px] font-mono text-slate-400 mt-1 block">{form.paymentPrefix || 'PAY-'}0001</span>
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'قيود المخزون' : 'Stock Entry'}</label>
                <input
                  type="text"
                  value={form.stockEntryPrefix || ''}
                  onChange={e => updateField('stockEntryPrefix', e.target.value)}
                  placeholder="STE-"
                  className={`${inputClass} font-mono`}
                />
                <span className="text-[10px] font-mono text-slate-400 mt-1 block">{form.stockEntryPrefix || 'STE-'}0001</span>
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'سجلات الأصول الثابتة' : 'Fixed Assets'}</label>
                <input
                  type="text"
                  value={form.assetPrefix || ''}
                  onChange={e => updateField('assetPrefix', e.target.value)}
                  placeholder="AST-"
                  className={`${inputClass} font-mono`}
                />
                <span className="text-[10px] font-mono text-slate-400 mt-1 block">{form.assetPrefix || 'AST-'}0001</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4.5: PER-COMPANY ZATCA CONFIGURATION & ONBOARDING */}
      {docTab === 'zatca' && isZatcaInstalled && (
        company ? (
          <ZatcaSetupTab companyId={company.id} companySettingsOverride={form} />
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-700 text-white flex items-center justify-center mx-auto shadow-xs">
              <QrCode className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {isAr ? 'تهيئة الفوترة الإلكترونية ZATCA للشركة' : 'ZATCA E-Invoicing Setup'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {isAr
                ? 'اضغط «حفظ وإنشاء» لحفظ ملف الشركة أولاً، ثم ستتمكن فوراً من توليد مفاتيح CSR وشهادات CSID الخاصة بهذه الشركة من هنا.'
                : 'Save & create the company first to generate its own ZATCA CSR, Compliance CSID, and Production CSID keys.'}
            </p>
          </div>
        )
      )}

      {/* TAB 5: ERPNEXT DOCTYPE CONNECTIONS */}
      {docTab === 'connections' && company && connections && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'الروابط والمستندات المرتبطة بالشركة (Connections)' : 'Company Connections Dashboard'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr
                  ? 'اضغط على أي مستند للانتقال مباشرة إلى شاشته ضمن سياق هذه الشركة.'
                  : 'Click any DocType to jump straight into its module under this company.'}
              </p>
            </div>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {company.code}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                groupAr: 'المحاسبة والمالية',
                groupEn: 'Accounting',
                items: [
                  { labelAr: 'شجرة الحسابات', labelEn: 'Chart of Accounts', count: connections.accounts, tab: 'accounting' as NavTab, subTab: 'coa' as AccountingSubTab },
                  { labelAr: 'مراكز التكلفة', labelEn: 'Cost Centers', count: connections.costCenters, tab: 'accounting' as NavTab, subTab: 'cost_centers' as AccountingSubTab },
                  { labelAr: 'قيود اليومية', labelEn: 'Journal Entries', count: connections.journalEntries, tab: 'accounting' as NavTab, subTab: 'journals' as AccountingSubTab },
                  { labelAr: 'سندات القبض والصرف', labelEn: 'Payment Entries', count: connections.paymentEntries, tab: 'accounting' as NavTab, subTab: 'payments' as AccountingSubTab },
                  { labelAr: 'الأصول الثابتة', labelEn: 'Fixed Assets', count: connections.fixedAssets, tab: 'accounting' as NavTab, subTab: 'assets' as AccountingSubTab }
                ]
              },
              {
                groupAr: 'المبيعات والمشتريات',
                groupEn: 'Selling & Buying',
                items: [
                  { labelAr: 'العملاء', labelEn: 'Customers', count: connections.clients, tab: 'selling' as NavTab },
                  { labelAr: 'فواتير وعروض المبيعات', labelEn: 'Sales Invoices & Quotes', count: connections.invoices, tab: 'selling' as NavTab },
                  { labelAr: 'الموردون', labelEn: 'Suppliers', count: connections.suppliers, tab: 'buying' as NavTab },
                  { labelAr: 'فواتير وطلبات الشراء', labelEn: 'Purchase Bills', count: connections.purchaseInvoices, tab: 'buying' as NavTab }
                ]
              },
              {
                groupAr: 'المخزون والفروع والمشاريع',
                groupEn: 'Branches, Stock, HR & Projects',
                items: [
                  { labelAr: 'الفروع التشغيلية (Branches)', labelEn: 'Operating Branches', count: connections.branches, tab: 'accounting' as NavTab, subTab: 'companies' as AccountingSubTab, section: 'branches' as const },
                  { labelAr: 'المستودعات', labelEn: 'Warehouses', count: connections.warehouses, tab: 'stock' as NavTab },
                  { labelAr: 'قيود وحركات المخزون', labelEn: 'Stock Entries', count: connections.stockEntries, tab: 'stock' as NavTab },
                  { labelAr: 'الموظفون', labelEn: 'Employees', count: connections.employees, tab: 'hr' as NavTab },
                  { labelAr: 'المشاريع', labelEn: 'Projects', count: connections.projects, tab: 'projects' as NavTab },
                  ...(isZatcaInstalled
                    ? [{ labelAr: 'فواتير ZATCA', labelEn: 'ZATCA Invoices', count: connections.zatcaInvoices, tab: 'zatca' as NavTab }]
                    : [])
                ]
              }
            ].map(section => (
              <div
                key={section.groupEn}
                className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5 bg-slate-50/40 dark:bg-slate-800/20"
              >
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 pb-2 border-b border-slate-200/70 dark:border-slate-800">
                  {isAr ? section.groupAr : section.groupEn}
                </h4>
                <div className="space-y-1">
                  {section.items.map(link => (
                    <button
                      key={link.labelEn}
                      type="button"
                      onClick={() => {
                        if ('section' in link && link.section === 'branches' && company) {
                          if (company.id !== activeCompany.id) switchCompany(company.id);
                          setCompaniesSection('branches');
                          onBack?.();
                          return;
                        }
                        handleJumpConnection(link.tab, 'subTab' in link ? link.subTab : undefined);
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors group"
                    >
                      <span className="font-medium group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                        {isAr ? link.labelAr : link.labelEn}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        <span className="font-bold text-slate-900 dark:text-white">{link.count}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:text-indigo-500" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Confirm Delete Company Transactions & Zero Balances Modal */}
      {clearTxModalOpen && company && txSummary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-900/60 shadow-2xl overflow-hidden text-xs">
            <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-rose-50/70 dark:bg-rose-950/30">
              <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <h3 className="text-sm font-bold">
                  {isAr ? 'حذف المعاملات المالية وتصفير الشركة' : 'Delete Company Transactions & Zero Balances'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setClearTxModalOpen(false);
                  setClearTxAcknowledged(false);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                {isAr ? (
                  <>
                    أنت على وشك حذف جميع المعاملات والإجراءات المالية المسجلة على شركة{' '}
                    <span className="font-bold text-slate-900 dark:text-white">
                      "{company.settings.name}"
                    </span>
                    . سيتم مسح السجلات التالية وتصفير جميع الأرصدة المالية نهائياً:
                  </>
                ) : (
                  <>
                    You are about to permanently delete all financial transactions recorded under{' '}
                    <span className="font-bold text-slate-900 dark:text-white">
                      "{company.settings.nameEn || company.settings.name}"
                    </span>{' '}
                    and reset all financial balances to zero:
                  </>
                )}
              </p>

              <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-[11px]">
                {[
                  { labelAr: 'فواتير وعروض المبيعات', labelEn: 'Sales Invoices & Quotes', count: txSummary.invoices },
                  { labelAr: 'فواتير وطلبات الشراء', labelEn: 'Purchase Bills & Orders', count: txSummary.purchaseInvoices },
                  { labelAr: 'قيود اليومية', labelEn: 'Journal Entries', count: txSummary.journalEntries },
                  { labelAr: 'سندات القبض والصرف', labelEn: 'Payment Entries', count: txSummary.paymentEntries },
                  { labelAr: 'المصروفات', labelEn: 'Expenses', count: txSummary.expenses },
                  { labelAr: 'فواتير وجلسات نقاط البيع', labelEn: 'POS Invoices & Sessions', count: txSummary.posInvoices + txSummary.posSessions },
                  { labelAr: 'حركات وتسويات المخزون', labelEn: 'Stock Entries & Reconciliations', count: txSummary.stockEntries + txSummary.stockReconciliations },
                  { labelAr: 'الأصول الثابتة', labelEn: 'Fixed Assets', count: txSummary.fixedAssets },
                  { labelAr: 'الرواتب والاستقطاعات والعهد', labelEn: 'Payroll, Claims & Penalties', count: txSummary.salarySlips + txSummary.employeeExpenseClaims + txSummary.hrPenaltiesRewards },
                  { labelAr: 'حجوزات / مستخلصات / تصنيع', labelEn: 'Bookings / Certs / Mfg', count: txSummary.receptionBookings + txSummary.certificates + txSummary.workOrders + txSummary.jobCards },
                  { labelAr: 'حسابات وأرصدة ستُصفَّر', labelEn: 'Balances to Zero Out', count: txSummary.nonZeroBalances }
                ]
                  .filter(row => row.count > 0)
                  .map(row => (
                    <div key={row.labelEn} className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/70">
                      <span className="text-slate-600 dark:text-slate-300 truncate">{isAr ? row.labelAr : row.labelEn}</span>
                      <span className="font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">{row.count}</span>
                    </div>
                  ))}
              </div>

              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-200 font-semibold leading-relaxed">
                {isAr
                  ? 'تنبيه هام: بتأكيدك لهذا الإجراء ستُحذف كافة المعاملات المالية وتُصفَّر جميع أرصدة شجرة الحسابات والعملاء والموردين والمخزون لهذه الشركة ولا يمكن التراجع عنه، وعندها فقط سيظهر زر حذف الشركة.'
                  : 'Warning: Confirming will permanently delete all transactions and zero out Chart of Accounts, customer, supplier, and stock balances for this company. Only then will the Delete Company button appear.'}
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={clearTxAcknowledged}
                  onChange={e => setClearTxAcknowledged(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                />
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {isAr
                    ? 'أؤكد حذف جميع معاملات هذه الشركة وتصفير أرصدتها المالية نهائياً'
                    : 'I confirm deleting all company transactions and zeroing all financial balances'}
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setClearTxModalOpen(false);
                    setClearTxAcknowledged(false);
                  }}
                  className="px-3.5 py-2 rounded-lg font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={!clearTxAcknowledged}
                  onClick={handleConfirmClearTransactions}
                  className="px-4 py-2 rounded-lg font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  {isAr ? 'تأكيد حذف المعاملات وتصفيرها' : 'Confirm Delete & Zero Transactions'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </form>
  );
};
