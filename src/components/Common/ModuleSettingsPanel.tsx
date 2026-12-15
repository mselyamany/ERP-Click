import React, { useEffect, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { CheckCircle2, Save, Settings } from 'lucide-react';
import { NumericInput } from './NumericInput';

export type SettingsModuleKey =
  | 'accounting'
  | 'selling'
  | 'buying'
  | 'hr'
  | 'payroll'
  | 'projects'
  | 'manufacturing'
  | 'crm'
  | 'maintenance';

interface ModuleSettingsPanelProps {
  moduleKey: SettingsModuleKey;
}

const MODULE_META: Record<
  SettingsModuleKey,
  { titleAr: string; titleEn: string; descAr: string; descEn: string }
> = {
  accounting: {
    titleAr: 'إعدادات المحاسبة والمالية',
    titleEn: 'Accounting & Finance Settings',
    descAr: 'تكوين بادئات القيود والسندات والأصول، نسبة الضريبة، والحسابات الافتراضية للترحيل.',
    descEn: 'Configure journal/voucher/asset prefixes, default tax rate, and default ledger accounts.'
  },
  selling: {
    titleAr: 'إعدادات المبيعات والفوترة',
    titleEn: 'Selling & Invoicing Settings',
    descAr: 'تحديد بادئات فواتير وعروض الأسعار، قائمة الأسعار الافتراضية، وسياسات البيع والتحصيل.',
    descEn: 'Configure invoice/quote prefixes, default selling price list, and sales policies.'
  },
  buying: {
    titleAr: 'إعدادات المشتريات والموردين',
    titleEn: 'Buying & Procurement Settings',
    descAr: 'ضبط بادئة فواتير الشراء، قائمة الأسعار، مستودع الاستلام، وسياسات فواتير الموردين.',
    descEn: 'Configure purchase prefixes, default buying price list, receiving warehouse, and rules.'
  },
  hr: {
    titleAr: 'إعدادات الموارد البشرية',
    titleEn: 'Human Resources Settings',
    descAr: 'تحديد بادئة كود الموظف، ساعات الوردية، أيام العمل، رصيد الإجازات، ونسب التأمينات.',
    descEn: 'Configure employee code prefix, default shifts, working days, leave quota, and GOSI.'
  },
  payroll: {
    titleAr: 'إعدادات الرواتب والأجور',
    titleEn: 'Payroll Settings',
    descAr: 'تحديد حساب مصروف الرواتب الافتراضي، معامل الإضافي، أساس الخصم، والترحيل المحاسبي.',
    descEn: 'Configure default payroll expense account, overtime rate, deduction basis, and posting.'
  },
  projects: {
    titleAr: 'إعدادات المشاريع والعقود',
    titleEn: 'Projects & Contracts Settings',
    descAr: 'بادئات ترقيم العقود والمستخلصات، نسب حجز الضمان واسترداد الدفعة المقدمة.',
    descEn: 'Configure contract/certificate prefixes, retention %, and advance recovery defaults.'
  },
  manufacturing: {
    titleAr: 'إعدادات التصنيع والإنتاج',
    titleEn: 'Manufacturing Settings',
    descAr: 'بادئات أوامر التصنيع وقوائم المواد ومستودعات التشغيل والإنتاج التام.',
    descEn: 'Configure work order/BOM prefixes, WIP & finished goods warehouses, and material issue.'
  },
  crm: {
    titleAr: 'إعدادات إدارة علاقات العملاء',
    titleEn: 'CRM Settings',
    descAr: 'بادئات العملاء المحتملين والفرص البيعية، المصدر الافتراضي، ومهلة المتابعة.',
    descEn: 'Configure lead/opportunity prefixes, default lead source, and follow-up cadence.'
  },
  maintenance: {
    titleAr: 'إعدادات الصيانة والدعم الفني',
    titleEn: 'Maintenance Settings',
    descAr: 'بادئات البلاغات والزيارات، مدة الضمان الافتراضية، وتنبيهات الصيانة الوقائية.',
    descEn: 'Configure ticket/visit prefixes, default warranty duration, and preventive alert lead days.'
  }
};

export const ModuleSettingsPanel: React.FC<ModuleSettingsPanelProps> = ({ moduleKey }) => {
  const {
    settings,
    updateSettings,
    chartOfAccounts,
    costCenters,
    warehouses,
    sellingPriceLists,
    buyingPriceLists,
    fiscalYears,
    paymentMethods,
    language
  } = useErp();

  const isAr = language === 'ar';
  const meta = MODULE_META[moduleKey];
  const leafAccounts = chartOfAccounts.filter(a => !a.isGroup);

  const [savedToast, setSavedToast] = useState(false);

  // Accounting
  const [journalPrefix, setJournalPrefix] = useState(settings.journalPrefix || 'JV-');
  const [paymentPrefix, setPaymentPrefix] = useState(settings.paymentPrefix || 'PAY-');
  const [assetPrefix, setAssetPrefix] = useState(settings.assetPrefix || 'AST-');
  const [taxRate, setTaxRate] = useState<number>(settings.taxRate ?? 15);
  const [fiscalYear, setFiscalYear] = useState(settings.fiscalYear || '');
  const [defaultBankAccountId, setDefaultBankAccountId] = useState(settings.defaultBankAccountId || '');
  const [defaultCashAccountId, setDefaultCashAccountId] = useState(settings.defaultCashAccountId || '');
  const [defaultReceivableAccountId, setDefaultReceivableAccountId] = useState(settings.defaultReceivableAccountId || '');
  const [defaultPayableAccountId, setDefaultPayableAccountId] = useState(settings.defaultPayableAccountId || '');
  const [defaultIncomeAccountId, setDefaultIncomeAccountId] = useState(settings.defaultIncomeAccountId || '');
  const [defaultExpenseAccountId, setDefaultExpenseAccountId] = useState(settings.defaultExpenseAccountId || '');
  const [defaultTaxAccountId, setDefaultTaxAccountId] = useState(settings.defaultTaxAccountId || '');
  const [defaultCostCenterId, setDefaultCostCenterId] = useState(settings.defaultCostCenterId || '');

  // Selling
  const [invoicePrefix, setInvoicePrefix] = useState(settings.invoicePrefix || 'INV-');
  const [quotePrefix, setQuotePrefix] = useState(settings.quotePrefix || 'QT-');
  const [defaultPaymentTerms, setDefaultPaymentTerms] = useState(settings.defaultPaymentTerms || '');
  const [sellDueDays, setSellDueDays] = useState<number>(settings.sellingSettings?.defaultDueDays ?? 30);
  const [sellPriceListId, setSellPriceListId] = useState(settings.sellingSettings?.defaultPriceListId || '');
  const [allowBelowCostSale, setAllowBelowCostSale] = useState(settings.sellingSettings?.allowBelowCostSale ?? true);
  const [requireCustomerTaxId, setRequireCustomerTaxId] = useState(settings.sellingSettings?.requireCustomerTaxId ?? false);
  const [autoSellJournal, setAutoSellJournal] = useState(settings.sellingSettings?.autoCreateJournalOnSubmit ?? true);

  // Buying
  const [purchasePrefix, setPurchasePrefix] = useState(settings.purchasePrefix || 'PINV-');
  const [defaultWarehouseId, setDefaultWarehouseId] = useState(settings.defaultWarehouseId || '');
  const [buyDueDays, setBuyDueDays] = useState<number>(settings.buyingSettings?.defaultDueDays ?? 30);
  const [buyPriceListId, setBuyPriceListId] = useState(settings.buyingSettings?.defaultPriceListId || '');
  const [requireSupplierInvoiceNo, setRequireSupplierInvoiceNo] = useState(
    settings.buyingSettings?.requireSupplierInvoiceNo ?? false
  );
  const [autoReceiveStockOnSubmit, setAutoReceiveStockOnSubmit] = useState(
    settings.buyingSettings?.autoReceiveStockOnSubmit ?? true
  );

  // HR
  const [employeePrefix, setEmployeePrefix] = useState(settings.hrSettings?.employeePrefix || 'EMP-');
  const [defaultShiftStart, setDefaultShiftStart] = useState(settings.hrSettings?.defaultShiftStart || '09:00');
  const [defaultShiftEnd, setDefaultShiftEnd] = useState(settings.hrSettings?.defaultShiftEnd || '17:00');
  const [workingDaysPerMonth, setWorkingDaysPerMonth] = useState<number>(settings.hrSettings?.workingDaysPerMonth ?? 30);
  const [annualLeaveDays, setAnnualLeaveDays] = useState<number>(settings.hrSettings?.annualLeaveDays ?? 21);
  const [defaultHolidayList, setDefaultHolidayList] = useState(settings.defaultHolidayList || '');
  const [gosiEnabled, setGosiEnabled] = useState(settings.hrSettings?.gosiEnabled ?? true);
  const [gosiEmployeeRate, setGosiEmployeeRate] = useState<number>(settings.hrSettings?.gosiEmployeeRate ?? 9.75);
  const [gosiEmployerRate, setGosiEmployerRate] = useState<number>(settings.hrSettings?.gosiEmployerRate ?? 11.75);

  // Payroll
  const [defaultPayrollAccountId, setDefaultPayrollAccountId] = useState(settings.defaultPayrollAccountId || '');
  const [overtimeMultiplier, setOvertimeMultiplier] = useState<number>(settings.payrollSettings?.overtimeMultiplier ?? 1.5);
  const [absenceBasis, setAbsenceBasis] = useState<'calendar_days' | 'working_days'>(
    settings.payrollSettings?.absenceDeductionBasis || 'working_days'
  );
  const [payrollPaymentMethod, setPayrollPaymentMethod] = useState(settings.payrollSettings?.defaultPaymentMethod || '');
  const [autoPostPayrollJournal, setAutoPostPayrollJournal] = useState(
    settings.payrollSettings?.autoPostJournalOnApprove ?? true
  );

  // Projects
  const [contractPrefix, setContractPrefix] = useState(settings.projectsSettings?.contractPrefix || 'CNT-');
  const [certificatePrefix, setCertificatePrefix] = useState(settings.projectsSettings?.certificatePrefix || 'CERT-');
  const [defaultRetentionPercent, setDefaultRetentionPercent] = useState<number>(
    settings.projectsSettings?.defaultRetentionPercent ?? 10
  );
  const [defaultAdvanceRecoveryPercent, setDefaultAdvanceRecoveryPercent] = useState<number>(
    settings.projectsSettings?.defaultAdvanceRecoveryPercent ?? 0
  );

  // Manufacturing
  const [workOrderPrefix, setWorkOrderPrefix] = useState(settings.manufacturingSettings?.workOrderPrefix || 'WO-');
  const [bomPrefix, setBomPrefix] = useState(settings.manufacturingSettings?.bomPrefix || 'BOM-');
  const [defaultWipWarehouseId, setDefaultWipWarehouseId] = useState(
    settings.manufacturingSettings?.defaultWipWarehouseId || settings.defaultWarehouseId || ''
  );
  const [defaultFgWarehouseId, setDefaultFgWarehouseId] = useState(
    settings.manufacturingSettings?.defaultFinishedGoodsWarehouseId || settings.defaultWarehouseId || ''
  );
  const [autoConsumeMaterials, setAutoConsumeMaterials] = useState(
    settings.manufacturingSettings?.autoConsumeMaterials ?? true
  );

  // CRM
  const [leadPrefix, setLeadPrefix] = useState(settings.crmSettings?.leadPrefix || 'LEAD-');
  const [opportunityPrefix, setOpportunityPrefix] = useState(settings.crmSettings?.opportunityPrefix || 'OPP-');
  const [defaultLeadSource, setDefaultLeadSource] = useState(settings.crmSettings?.defaultLeadSource || 'website');
  const [defaultFollowUpDays, setDefaultFollowUpDays] = useState<number>(settings.crmSettings?.defaultFollowUpDays ?? 3);

  // Maintenance
  const [ticketPrefix, setTicketPrefix] = useState(settings.maintenanceSettings?.ticketPrefix || 'TKT-');
  const [visitPrefix, setVisitPrefix] = useState(settings.maintenanceSettings?.visitPrefix || 'MNT-');
  const [defaultWarrantyMonths, setDefaultWarrantyMonths] = useState<number>(
    settings.maintenanceSettings?.defaultWarrantyMonths ?? 12
  );
  const [preventiveAlertDays, setPreventiveAlertDays] = useState<number>(
    settings.maintenanceSettings?.preventiveAlertDays ?? 7
  );

  useEffect(() => {
    setJournalPrefix(settings.journalPrefix || 'JV-');
    setPaymentPrefix(settings.paymentPrefix || 'PAY-');
    setAssetPrefix(settings.assetPrefix || 'AST-');
    setTaxRate(settings.taxRate ?? 15);
    setFiscalYear(settings.fiscalYear || '');
    setDefaultBankAccountId(settings.defaultBankAccountId || '');
    setDefaultCashAccountId(settings.defaultCashAccountId || '');
    setDefaultReceivableAccountId(settings.defaultReceivableAccountId || '');
    setDefaultPayableAccountId(settings.defaultPayableAccountId || '');
    setDefaultIncomeAccountId(settings.defaultIncomeAccountId || '');
    setDefaultExpenseAccountId(settings.defaultExpenseAccountId || '');
    setDefaultTaxAccountId(settings.defaultTaxAccountId || '');
    setDefaultCostCenterId(settings.defaultCostCenterId || '');
    setInvoicePrefix(settings.invoicePrefix || 'INV-');
    setQuotePrefix(settings.quotePrefix || 'QT-');
    setDefaultPaymentTerms(settings.defaultPaymentTerms || '');
    setSellDueDays(settings.sellingSettings?.defaultDueDays ?? 30);
    setSellPriceListId(settings.sellingSettings?.defaultPriceListId || '');
    setAllowBelowCostSale(settings.sellingSettings?.allowBelowCostSale ?? true);
    setRequireCustomerTaxId(settings.sellingSettings?.requireCustomerTaxId ?? false);
    setAutoSellJournal(settings.sellingSettings?.autoCreateJournalOnSubmit ?? true);
    setPurchasePrefix(settings.purchasePrefix || 'PINV-');
    setDefaultWarehouseId(settings.defaultWarehouseId || '');
    setBuyDueDays(settings.buyingSettings?.defaultDueDays ?? 30);
    setBuyPriceListId(settings.buyingSettings?.defaultPriceListId || '');
    setRequireSupplierInvoiceNo(settings.buyingSettings?.requireSupplierInvoiceNo ?? false);
    setAutoReceiveStockOnSubmit(settings.buyingSettings?.autoReceiveStockOnSubmit ?? true);
    setEmployeePrefix(settings.hrSettings?.employeePrefix || 'EMP-');
    setDefaultShiftStart(settings.hrSettings?.defaultShiftStart || '09:00');
    setDefaultShiftEnd(settings.hrSettings?.defaultShiftEnd || '17:00');
    setWorkingDaysPerMonth(settings.hrSettings?.workingDaysPerMonth ?? 30);
    setAnnualLeaveDays(settings.hrSettings?.annualLeaveDays ?? 21);
    setDefaultHolidayList(settings.defaultHolidayList || '');
    setGosiEnabled(settings.hrSettings?.gosiEnabled ?? true);
    setGosiEmployeeRate(settings.hrSettings?.gosiEmployeeRate ?? 9.75);
    setGosiEmployerRate(settings.hrSettings?.gosiEmployerRate ?? 11.75);
    setDefaultPayrollAccountId(settings.defaultPayrollAccountId || '');
    setOvertimeMultiplier(settings.payrollSettings?.overtimeMultiplier ?? 1.5);
    setAbsenceBasis(settings.payrollSettings?.absenceDeductionBasis || 'working_days');
    setPayrollPaymentMethod(settings.payrollSettings?.defaultPaymentMethod || '');
    setAutoPostPayrollJournal(settings.payrollSettings?.autoPostJournalOnApprove ?? true);
    setContractPrefix(settings.projectsSettings?.contractPrefix || 'CNT-');
    setCertificatePrefix(settings.projectsSettings?.certificatePrefix || 'CERT-');
    setDefaultRetentionPercent(settings.projectsSettings?.defaultRetentionPercent ?? 10);
    setDefaultAdvanceRecoveryPercent(settings.projectsSettings?.defaultAdvanceRecoveryPercent ?? 0);
    setWorkOrderPrefix(settings.manufacturingSettings?.workOrderPrefix || 'WO-');
    setBomPrefix(settings.manufacturingSettings?.bomPrefix || 'BOM-');
    setDefaultWipWarehouseId(settings.manufacturingSettings?.defaultWipWarehouseId || settings.defaultWarehouseId || '');
    setDefaultFgWarehouseId(
      settings.manufacturingSettings?.defaultFinishedGoodsWarehouseId || settings.defaultWarehouseId || ''
    );
    setAutoConsumeMaterials(settings.manufacturingSettings?.autoConsumeMaterials ?? true);
    setLeadPrefix(settings.crmSettings?.leadPrefix || 'LEAD-');
    setOpportunityPrefix(settings.crmSettings?.opportunityPrefix || 'OPP-');
    setDefaultLeadSource(settings.crmSettings?.defaultLeadSource || 'website');
    setDefaultFollowUpDays(settings.crmSettings?.defaultFollowUpDays ?? 3);
    setTicketPrefix(settings.maintenanceSettings?.ticketPrefix || 'TKT-');
    setVisitPrefix(settings.maintenanceSettings?.visitPrefix || 'MNT-');
    setDefaultWarrantyMonths(settings.maintenanceSettings?.defaultWarrantyMonths ?? 12);
    setPreventiveAlertDays(settings.maintenanceSettings?.preventiveAlertDays ?? 7);
  }, [settings]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    switch (moduleKey) {
      case 'accounting':
        updateSettings({
          journalPrefix: journalPrefix.trim() || 'JV-',
          paymentPrefix: paymentPrefix.trim() || 'PAY-',
          assetPrefix: assetPrefix.trim() || 'AST-',
          taxRate: Math.max(0, Math.min(100, Number(taxRate) || 0)),
          fiscalYear,
          defaultBankAccountId,
          defaultCashAccountId,
          defaultReceivableAccountId,
          defaultPayableAccountId,
          defaultIncomeAccountId,
          defaultExpenseAccountId,
          defaultTaxAccountId,
          defaultCostCenterId
        });
        break;
      case 'selling':
        updateSettings({
          invoicePrefix: invoicePrefix.trim() || 'INV-',
          quotePrefix: quotePrefix.trim() || 'QT-',
          defaultPaymentTerms,
          sellingSettings: {
            defaultDueDays: Math.max(0, Number(sellDueDays) || 0),
            defaultPriceListId: sellPriceListId || undefined,
            allowBelowCostSale,
            requireCustomerTaxId,
            autoCreateJournalOnSubmit: autoSellJournal
          }
        });
        break;
      case 'buying':
        updateSettings({
          purchasePrefix: purchasePrefix.trim() || 'PINV-',
          defaultWarehouseId,
          buyingSettings: {
            defaultDueDays: Math.max(0, Number(buyDueDays) || 0),
            defaultPriceListId: buyPriceListId || undefined,
            requireSupplierInvoiceNo,
            autoReceiveStockOnSubmit
          }
        });
        break;
      case 'hr':
        updateSettings({
          defaultHolidayList,
          hrSettings: {
            employeePrefix: employeePrefix.trim() || 'EMP-',
            defaultShiftStart,
            defaultShiftEnd,
            workingDaysPerMonth: Math.max(1, Math.min(31, Number(workingDaysPerMonth) || 30)),
            annualLeaveDays: Math.max(0, Number(annualLeaveDays) || 21),
            gosiEnabled,
            gosiEmployeeRate: Math.max(0, Number(gosiEmployeeRate) || 0),
            gosiEmployerRate: Math.max(0, Number(gosiEmployerRate) || 0)
          }
        });
        break;
      case 'payroll':
        updateSettings({
          defaultPayrollAccountId,
          payrollSettings: {
            overtimeMultiplier: Math.max(1, Number(overtimeMultiplier) || 1.5),
            absenceDeductionBasis: absenceBasis,
            defaultPaymentMethod: payrollPaymentMethod || undefined,
            autoPostJournalOnApprove: autoPostPayrollJournal
          }
        });
        break;
      case 'projects':
        updateSettings({
          defaultCostCenterId,
          projectsSettings: {
            contractPrefix: contractPrefix.trim() || 'CNT-',
            certificatePrefix: certificatePrefix.trim() || 'CERT-',
            defaultRetentionPercent: Math.max(0, Math.min(50, Number(defaultRetentionPercent) || 0)),
            defaultAdvanceRecoveryPercent: Math.max(0, Math.min(100, Number(defaultAdvanceRecoveryPercent) || 0))
          }
        });
        break;
      case 'manufacturing':
        updateSettings({
          manufacturingSettings: {
            workOrderPrefix: workOrderPrefix.trim() || 'WO-',
            bomPrefix: bomPrefix.trim() || 'BOM-',
            defaultWipWarehouseId: defaultWipWarehouseId || undefined,
            defaultFinishedGoodsWarehouseId: defaultFgWarehouseId || undefined,
            autoConsumeMaterials
          }
        });
        break;
      case 'crm':
        updateSettings({
          crmSettings: {
            leadPrefix: leadPrefix.trim() || 'LEAD-',
            opportunityPrefix: opportunityPrefix.trim() || 'OPP-',
            defaultLeadSource,
            defaultFollowUpDays: Math.max(1, Number(defaultFollowUpDays) || 3)
          }
        });
        break;
      case 'maintenance':
        updateSettings({
          maintenanceSettings: {
            ticketPrefix: ticketPrefix.trim() || 'TKT-',
            visitPrefix: visitPrefix.trim() || 'MNT-',
            defaultWarrantyMonths: Math.max(0, Number(defaultWarrantyMonths) || 0),
            preventiveAlertDays: Math.max(1, Number(preventiveAlertDays) || 7)
          }
        });
        break;
    }

    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2600);
  };

  const renderAccountSelect = (
    labelAr: string,
    labelEn: string,
    val: string,
    onChange: (v: string) => void
  ) => (
    <div>
      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
        {isAr ? labelAr : labelEn}
      </label>
      <select
        value={val}
        onChange={e => onChange(e.target.value)}
        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
      >
        <option value="">{isAr ? '— اختر الحساب —' : '— Select Account —'}</option>
        {leafAccounts.map(acc => (
          <option key={acc.id} value={acc.id}>
            {acc.code} — {isAr ? acc.nameAr : acc.nameEn || acc.nameAr}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <form
      onSubmit={handleSave}
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
            <Settings className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {isAr ? meta.titleAr : meta.titleEn}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isAr ? meta.descAr : meta.descEn}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {savedToast && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              <span>{isAr ? 'تم الحفظ بنجاح' : 'Settings saved'}</span>
            </span>
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white whitespace-nowrap shadow-xs"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isAr ? 'حفظ الإعدادات' : 'Save Settings'}</span>
          </button>
        </div>
      </div>

      {/* ACCOUNTING SETTINGS */}
      {moduleKey === 'accounting' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'بادئة قيود اليومية' : 'Journal Entry Prefix'}
              </label>
              <input
                type="text"
                dir="ltr"
                value={journalPrefix}
                onChange={e => setJournalPrefix(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'بادئة سندات القبض والصرف' : 'Payment Voucher Prefix'}
              </label>
              <input
                type="text"
                dir="ltr"
                value={paymentPrefix}
                onChange={e => setPaymentPrefix(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'بادئة الأصول الثابتة' : 'Fixed Asset Prefix'}
              </label>
              <input
                type="text"
                dir="ltr"
                value={assetPrefix}
                onChange={e => setAssetPrefix(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'نسبة الضريبة الافتراضية %' : 'Default VAT Rate %'}
              </label>
              <NumericInput
                min={0}
                max={100}
                value={taxRate}
                onChange={v => setTaxRate(v)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'السنة المالية النشطة' : 'Active Fiscal Year'}
              </label>
              {fiscalYears.length > 0 ? (
                <select
                  value={fiscalYear}
                  onChange={e => setFiscalYear(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  {fiscalYears.map(fy => (
                    <option key={fy.id} value={fy.name}>
                      {fy.name} ({fy.yearStartDate} → {fy.yearEndDate})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={fiscalYear}
                  onChange={e => setFiscalYear(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {renderAccountSelect('حساب البنك الافتراضي', 'Default Bank Account', defaultBankAccountId, setDefaultBankAccountId)}
            {renderAccountSelect('حساب الخزينة / الصندوق', 'Default Cash Account', defaultCashAccountId, setDefaultCashAccountId)}
            {renderAccountSelect('حساب الذمم المدينة (العملاء)', 'Default Receivable Account', defaultReceivableAccountId, setDefaultReceivableAccountId)}
            {renderAccountSelect('حساب الذمم الدائنة (الموردين)', 'Default Payable Account', defaultPayableAccountId, setDefaultPayableAccountId)}
            {renderAccountSelect('حساب الإيرادات / المبيعات الافتراضي', 'Default Income Account', defaultIncomeAccountId, setDefaultIncomeAccountId)}
            {renderAccountSelect('حساب التكاليف / المصروفات الافتراضي', 'Default Expense / COGS Account', defaultExpenseAccountId, setDefaultExpenseAccountId)}
            {renderAccountSelect('حساب ضريبة القيمة المضافة', 'Default VAT Account', defaultTaxAccountId, setDefaultTaxAccountId)}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'مركز التكلفة الافتراضي' : 'Default Cost Center'}
              </label>
              <select
                value={defaultCostCenterId}
                onChange={e => setDefaultCostCenterId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="">{isAr ? '— بدون تحديد —' : '— None —'}</option>
                {costCenters.filter(cc => !cc.isGroup).map(cc => (
                  <option key={cc.id} value={cc.id}>
                    {cc.code} — {isAr ? cc.nameAr : cc.nameEn || cc.nameAr}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* SELLING SETTINGS */}
      {moduleKey === 'selling' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'بادئة فواتير المبيعات' : 'Sales Invoice Prefix'}
              </label>
              <input
                type="text"
                dir="ltr"
                value={invoicePrefix}
                onChange={e => setInvoicePrefix(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'بادئة عروض الأسعار' : 'Quotation Prefix'}
              </label>
              <input
                type="text"
                dir="ltr"
                value={quotePrefix}
                onChange={e => setQuotePrefix(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'قائمة أسعار البيع الافتراضية' : 'Default Selling Price List'}
              </label>
              <select
                value={sellPriceListId}
                onChange={e => setSellPriceListId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="">{isAr ? '— التلقائية —' : '— Default —'}</option>
                {sellingPriceLists.map(pl => (
                  <option key={pl.id} value={pl.id}>
                    {isAr ? pl.name : pl.nameEn || pl.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'أيام الاستحقاق الافتراضية' : 'Default Due Days'}
              </label>
              <NumericInput
                min={0}
                integerOnly
                value={sellDueDays}
                onChange={v => setSellDueDays(v)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'شروط الدفع الافتراضية' : 'Default Payment Terms'}
              </label>
              <input
                type="text"
                value={defaultPaymentTerms}
                onChange={e => setDefaultPaymentTerms(e.target.value)}
                placeholder={isAr ? 'نقدي أو آجل 30 يوم' : 'Net 30 Days'}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={allowBelowCostSale}
                onChange={e => setAllowBelowCostSale(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600"
              />
              <span>{isAr ? 'السماح بالبيع بسعر أقل من التكلفة' : 'Allow Selling Below Cost'}</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={requireCustomerTaxId}
                onChange={e => setRequireCustomerTaxId(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600"
              />
              <span>{isAr ? 'إلزام الرقم الضريبي للعميل عند الاعتماد' : 'Require Customer Tax ID'}</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={autoSellJournal}
                onChange={e => setAutoSellJournal(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600"
              />
              <span>{isAr ? 'ترحيل قيد المبيعات تلقائياً عند الاعتماد' : 'Auto-Post Journal on Submit'}</span>
            </label>
          </div>
        </div>
      )}

      {/* BUYING SETTINGS */}
      {moduleKey === 'buying' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'بادئة فواتير المشتريات' : 'Purchase Invoice Prefix'}
              </label>
              <input
                type="text"
                dir="ltr"
                value={purchasePrefix}
                onChange={e => setPurchasePrefix(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'قائمة أسعار الشراء الافتراضية' : 'Default Buying Price List'}
              </label>
              <select
                value={buyPriceListId}
                onChange={e => setBuyPriceListId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="">{isAr ? '— التلقائية —' : '— Default —'}</option>
                {buyingPriceLists.map(pl => (
                  <option key={pl.id} value={pl.id}>
                    {isAr ? pl.name : pl.nameEn || pl.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'مستودع الاستلام الافتراضي' : 'Default Receiving Warehouse'}
              </label>
              <select
                value={defaultWarehouseId}
                onChange={e => setDefaultWarehouseId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="">{isAr ? '— اختر المستودع —' : '— Select Warehouse —'}</option>
                {warehouses.map(wh => (
                  <option key={wh.id} value={wh.id}>
                    {wh.name} ({wh.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'أيام استحقاق الموردين' : 'Default Supplier Due Days'}
              </label>
              <NumericInput
                min={0}
                integerOnly
                value={buyDueDays}
                onChange={v => setBuyDueDays(v)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={requireSupplierInvoiceNo}
                onChange={e => setRequireSupplierInvoiceNo(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600"
              />
              <span>{isAr ? 'إلزام إدخال رقم فاتورة المورد المرجعي' : 'Require Supplier Reference Invoice No.'}</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={autoReceiveStockOnSubmit}
                onChange={e => setAutoReceiveStockOnSubmit(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600"
              />
              <span>{isAr ? 'استلام وإضافة الكميات للمخزون تلقائياً عند الاعتماد' : 'Auto-Receive Stock on Submit'}</span>
            </label>
          </div>
        </div>
      )}

      {/* HR SETTINGS */}
      {moduleKey === 'hr' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'بادئة كود الموظف' : 'Employee Code Prefix'}
              </label>
              <input
                type="text"
                dir="ltr"
                value={employeePrefix}
                onChange={e => setEmployeePrefix(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'بداية الدوام الافتراضية' : 'Default Shift Start'}
              </label>
              <input
                type="time"
                value={defaultShiftStart}
                onChange={e => setDefaultShiftStart(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'نهاية الدوام الافتراضية' : 'Default Shift End'}
              </label>
              <input
                type="time"
                value={defaultShiftEnd}
                onChange={e => setDefaultShiftEnd(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'أيام العمل / الشهر' : 'Working Days / Month'}
              </label>
              <NumericInput
                min={1}
                max={31}
                integerOnly
                value={workingDaysPerMonth}
                onChange={v => setWorkingDaysPerMonth(v)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'رصيد الإجازة السنوية' : 'Annual Leave Quota'}
              </label>
              <NumericInput
                min={0}
                integerOnly
                value={annualLeaveDays}
                onChange={v => setAnnualLeaveDays(v)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'قائمة العطلات الرسمية' : 'Default Holiday List'}
              </label>
              <input
                type="text"
                value={defaultHolidayList}
                onChange={e => setDefaultHolidayList(e.target.value)}
                placeholder={isAr ? 'العطلات الرسمية المعتمدة' : 'Official Holidays'}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer pb-2">
              <input
                type="checkbox"
                checked={gosiEnabled}
                onChange={e => setGosiEnabled(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600"
              />
              <span>{isAr ? 'تفعيل استقطاع التأمينات الاجتماعية للموظفين الجدد' : 'Enable Social Insurance (GOSI) by Default'}</span>
            </label>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'نسبة استقطاع الموظف %' : 'Employee Share %'}
              </label>
              <NumericInput
                min={0}
                max={50}
                value={gosiEmployeeRate}
                onChange={v => setGosiEmployeeRate(v)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'نسبة مساهمة المنشأة %' : 'Employer Share %'}
              </label>
              <NumericInput
                min={0}
                max={50}
                value={gosiEmployerRate}
                onChange={v => setGosiEmployerRate(v)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
          </div>
        </div>
      )}

      {/* PAYROLL SETTINGS */}
      {moduleKey === 'payroll' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {renderAccountSelect('حساب مصروف الرواتب والأجور', 'Default Payroll Expense Account', defaultPayrollAccountId, setDefaultPayrollAccountId)}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'معامل احتساب العمل الإضافي' : 'Overtime Multiplier'}
              </label>
              <NumericInput
                min={1}
                max={5}
                value={overtimeMultiplier}
                onChange={v => setOvertimeMultiplier(v)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'أساس خصم الغياب' : 'Absence Deduction Basis'}
              </label>
              <select
                value={absenceBasis}
                onChange={e => setAbsenceBasis(e.target.value as 'calendar_days' | 'working_days')}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="working_days">{isAr ? 'أيام العمل الفعلية' : 'Working Days'}</option>
                <option value="calendar_days">{isAr ? 'أيام الشهر الميلادي' : 'Calendar Days'}</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'طريقة صرف الرواتب الافتراضية' : 'Default Disbursement Method'}
              </label>
              <select
                value={payrollPaymentMethod}
                onChange={e => setPayrollPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="">{isAr ? '— التلقائي —' : '— Default —'}</option>
                {paymentMethods.map(pm => (
                  <option key={pm.id} value={pm.id}>
                    {isAr ? pm.nameAr : pm.nameEn || pm.nameAr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer pt-2 border-t border-slate-100 dark:border-slate-800">
            <input
              type="checkbox"
              checked={autoPostPayrollJournal}
              onChange={e => setAutoPostPayrollJournal(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600"
            />
            <span>{isAr ? 'ترحيل قيد استحقاق الرواتب تلقائياً عند اعتماد المسير' : 'Auto-Post Payroll Journal Entry on Approval'}</span>
          </label>
        </div>
      )}

      {/* PROJECTS SETTINGS */}
      {moduleKey === 'projects' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {isAr ? 'بادئة ترقيم العقود' : 'Contract Number Prefix'}
            </label>
            <input
              type="text"
              dir="ltr"
              value={contractPrefix}
              onChange={e => setContractPrefix(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {isAr ? 'بادئة ترقيم المستخلصات' : 'Certificate Number Prefix'}
            </label>
            <input
              type="text"
              dir="ltr"
              value={certificatePrefix}
              onChange={e => setCertificatePrefix(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {isAr ? 'نسبة ضمان الأعمال الافتراضية %' : 'Default Retention %'}
            </label>
            <NumericInput
              min={0}
              max={50}
              value={defaultRetentionPercent}
              onChange={v => setDefaultRetentionPercent(v)}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {isAr ? 'نسبة استرداد الدفعة المقدمة %' : 'Advance Recovery %'}
            </label>
            <NumericInput
              min={0}
              max={100}
              value={defaultAdvanceRecoveryPercent}
              onChange={v => setDefaultAdvanceRecoveryPercent(v)}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {isAr ? 'مركز التكلفة الافتراضي' : 'Default Cost Center'}
            </label>
            <select
              value={defaultCostCenterId}
              onChange={e => setDefaultCostCenterId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            >
              <option value="">{isAr ? '— بدون تحديد —' : '— None —'}</option>
              {costCenters.filter(cc => !cc.isGroup).map(cc => (
                <option key={cc.id} value={cc.id}>
                  {cc.code} — {isAr ? cc.nameAr : cc.nameEn || cc.nameAr}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* MANUFACTURING SETTINGS */}
      {moduleKey === 'manufacturing' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'بادئة أوامر التصنيع' : 'Work Order Prefix'}
              </label>
              <input
                type="text"
                dir="ltr"
                value={workOrderPrefix}
                onChange={e => setWorkOrderPrefix(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'بادئة قوائم المواد' : 'BOM Prefix'}
              </label>
              <input
                type="text"
                dir="ltr"
                value={bomPrefix}
                onChange={e => setBomPrefix(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'مستودع التشغيل (WIP)' : 'Default WIP Warehouse'}
              </label>
              <select
                value={defaultWipWarehouseId}
                onChange={e => setDefaultWipWarehouseId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="">{isAr ? '— اختر المستودع —' : '— Select —'}</option>
                {warehouses.map(wh => (
                  <option key={wh.id} value={wh.id}>
                    {wh.name} ({wh.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'مستودع الإنتاج التام' : 'Finished Goods Warehouse'}
              </label>
              <select
                value={defaultFgWarehouseId}
                onChange={e => setDefaultFgWarehouseId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="">{isAr ? '— اختر المستودع —' : '— Select —'}</option>
                {warehouses.map(wh => (
                  <option key={wh.id} value={wh.id}>
                    {wh.name} ({wh.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer pt-2 border-t border-slate-100 dark:border-slate-800">
            <input
              type="checkbox"
              checked={autoConsumeMaterials}
              onChange={e => setAutoConsumeMaterials(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600"
            />
            <span>{isAr ? 'صرف المواد الخام وتحديث الإنتاج التام تلقائياً عند إتمام أمر التصنيع' : 'Auto-Consume Materials on Completion'}</span>
          </label>
        </div>
      )}

      {/* CRM SETTINGS */}
      {moduleKey === 'crm' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {isAr ? 'بادئة العملاء المحتملين' : 'Lead Prefix'}
            </label>
            <input
              type="text"
              dir="ltr"
              value={leadPrefix}
              onChange={e => setLeadPrefix(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {isAr ? 'بادئة الفرص البيعية' : 'Opportunity Prefix'}
            </label>
            <input
              type="text"
              dir="ltr"
              value={opportunityPrefix}
              onChange={e => setOpportunityPrefix(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {isAr ? 'مصدر العميل الافتراضي' : 'Default Lead Source'}
            </label>
            <select
              value={defaultLeadSource}
              onChange={e => setDefaultLeadSource(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            >
              <option value="website">{isAr ? 'الموقع الإلكتروني' : 'Website'}</option>
              <option value="referral">{isAr ? 'ترشيح وتوصية' : 'Referral'}</option>
              <option value="social">{isAr ? 'منصات التواصل' : 'Social Media'}</option>
              <option value="campaign">{isAr ? 'حملة تسويقية' : 'Campaign'}</option>
              <option value="walk_in">{isAr ? 'زيارة مباشرة' : 'Walk-in'}</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {isAr ? 'مهلة المتابعة الدورية (بالأيام)' : 'Follow-up Interval (Days)'}
            </label>
            <NumericInput
              min={1}
              integerOnly
              value={defaultFollowUpDays}
              onChange={v => setDefaultFollowUpDays(v)}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
        </div>
      )}

      {/* MAINTENANCE SETTINGS */}
      {moduleKey === 'maintenance' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {isAr ? 'بادئة بلاغات الأعطال' : 'Issue Ticket Prefix'}
            </label>
            <input
              type="text"
              dir="ltr"
              value={ticketPrefix}
              onChange={e => setTicketPrefix(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {isAr ? 'بادئة زيارات الصيانة' : 'Maintenance Visit Prefix'}
            </label>
            <input
              type="text"
              dir="ltr"
              value={visitPrefix}
              onChange={e => setVisitPrefix(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {isAr ? 'مدة الضمان الافتراضية (أشهر)' : 'Default Warranty (Months)'}
            </label>
            <NumericInput
              min={0}
              integerOnly
              value={defaultWarrantyMonths}
              onChange={v => setDefaultWarrantyMonths(v)}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {isAr ? 'التنبيه قبل الصيانة الوقائية (أيام)' : 'Preventive Alert Lead (Days)'}
            </label>
            <NumericInput
              min={1}
              integerOnly
              value={preventiveAlertDays}
              onChange={v => setPreventiveAlertDays(v)}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
        </div>
      )}
    </form>
  );
};
