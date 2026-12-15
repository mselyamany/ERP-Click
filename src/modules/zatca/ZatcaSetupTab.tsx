import React, { useEffect, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { CompanySettings, ZatcaEnvironment, ZatcaTaxCategoryCode } from '../../types/erp';
import {
  CheckCircle2,
  ShieldCheck,
  KeyRound,
  Download,
  RefreshCw,
  AlertTriangle,
  Building2,
  Lock,
  ChevronDown,
  ChevronUp,
  Play,
  Sparkles,
  FileCheck2
} from 'lucide-react';

const COMPLIANCE_CHECK_ITEMS: {
  key: string;
  labelAr: string;
  labelEn: string;
  code: string;
}[] = [
  { key: 'standard_388', labelAr: 'فاتورة ضريبية (B2B)', labelEn: 'Standard Tax Invoice', code: '388 · B2B' },
  { key: 'simplified_388', labelAr: 'فاتورة مبسطة (B2C)', labelEn: 'Simplified Tax Invoice', code: '388 · B2C' },
  { key: 'standard_381', labelAr: 'إشعار دائن قياسي', labelEn: 'Standard Credit Note', code: '381 · B2B' },
  { key: 'simplified_381', labelAr: 'إشعار دائن مبسط', labelEn: 'Simplified Credit Note', code: '381 · B2C' },
  { key: 'standard_383', labelAr: 'إشعار مدين قياسي', labelEn: 'Standard Debit Note', code: '383 · B2B' },
  { key: 'simplified_383', labelAr: 'إشعار مدين مبسط', labelEn: 'Simplified Debit Note', code: '383 · B2C' }
];

interface ZatcaSetupTabProps {
  companyId?: string;
  companySettingsOverride?: CompanySettings;
}

export const ZatcaSetupTab: React.FC<ZatcaSetupTabProps> = ({
  companyId,
  companySettingsOverride
}) => {
  const {
    language,
    activeCompany,
    companies,
    settings,
    getZatcaConfigForCompany,
    isZatcaBusy,
    updateZatcaConfig,
    saveZatcaCredentials,
    generateZatcaCsr,
    requestZatcaComplianceCsid,
    runZatcaComplianceCheck,
    requestZatcaProductionCsid,
    refreshZatcaServerStatus,
    hasPermission
  } = useErp();

  const targetCompanyId = companyId || activeCompany.id || 'comp-1';
  const targetCompany = companies.find(c => c.id === targetCompanyId);
  const targetSettings = companySettingsOverride || targetCompany?.settings || settings;
  const zatcaConfig = getZatcaConfigForCompany(targetCompanyId, targetSettings);

  const isAr = language === 'ar';
  const canEdit =
    hasPermission('zatca', 'settings') ||
    hasPermission('zatca', 'edit') ||
    hasPermission('accounting', 'edit');

  useEffect(() => {
    if (targetCompanyId) {
      void refreshZatcaServerStatus(targetCompanyId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetCompanyId]);

  const [otp, setOtp] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [showManualVault, setShowManualVault] = useState(false);

  const [manualKeyPem, setManualKeyPem] = useState('');
  const [manualCompToken, setManualCompToken] = useState('');
  const [manualCompSecret, setManualCompSecret] = useState('');
  const [manualCompReqId, setManualCompReqId] = useState('');
  const [manualProdToken, setManualProdToken] = useState('');
  const [manualProdSecret, setManualProdSecret] = useState('');
  const [manualProdReqId, setManualProdReqId] = useState('');

  const flash = (type: 'ok' | 'err', text: string) => {
    setStatusMsg({ type, text });
    window.setTimeout(() => setStatusMsg(null), 6000);
  };

  const handleSyncFromCompany = () => {
    if (!canEdit) return;
    const cleanVat = String(targetSettings.taxNumber || '').replace(/\D/g, '');
    const cleanCrn = String(targetSettings.commercialRecord || '').replace(/\D/g, '');
    updateZatcaConfig(
      {
        sellerNameAr: targetSettings.name || zatcaConfig.sellerNameAr,
        sellerNameEn: targetSettings.nameEn || zatcaConfig.sellerNameEn,
        vatNumber: cleanVat || zatcaConfig.vatNumber,
        crn: cleanCrn || zatcaConfig.crn,
        streetName: targetSettings.address || zatcaConfig.streetName,
        commonName: cleanVat ? `${cleanVat}-EGS1` : zatcaConfig.commonName
      },
      targetCompanyId
    );
    flash('ok', isAr ? 'تمت مزامنة بيانات المنشأة من إعدادات الشركة.' : 'Synced company legal details.');
  };

  const handleGenerateCsr = async () => {
    if (!canEdit) return;
    const res = await generateZatcaCsr(targetCompanyId);
    if (res.ok) {
      flash(
        'ok',
        isAr
          ? 'تم توليد المفتاح الخاص secp256k1 وحفظه بأمان على السيرفر وإنشاء طلب CSR بنجاح.'
          : 'secp256k1 keypair stored on server vault and ZATCA CSR generated.'
      );
    } else {
      flash('err', res.error || (isAr ? 'فشل توليد CSR' : 'CSR generation failed'));
    }
  };

  const handleDownloadCsr = () => {
    if (!zatcaConfig.lastGeneratedCsrPem) return;
    const blob = new Blob([zatcaConfig.lastGeneratedCsrPem], { type: 'application/pkcs10' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${zatcaConfig.commonName || 'zatca'}.csr`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleRequestCompliance = async (simulateOffline: boolean) => {
    if (!canEdit) return;
    const res = await requestZatcaComplianceCsid(otp, simulateOffline, targetCompanyId);
    if (res.ok) {
      flash(
        'ok',
        res.simulated
          ? isAr
            ? `تم إصدار شهادة الامتثال (محاكاة محلية) بنجاح · RequestID: ${res.requestID || '—'}`
            : `Compliance CSID simulated locally · RequestID: ${res.requestID || '—'}`
          : isAr
          ? `تم إصدار شهادة الامتثال من Fatoora بنجاح · RequestID: ${res.requestID || '—'}`
          : `Compliance CSID issued by Fatoora · RequestID: ${res.requestID || '—'}`
      );
    } else {
      flash('err', res.error || (isAr ? 'تعذر إصدار شهادة الامتثال' : 'Compliance CSID failed'));
    }
  };

  const handleRunCheck = async (checkKind: string, simulateOffline: boolean) => {
    if (!canEdit) return;
    const res = await runZatcaComplianceCheck(checkKind, simulateOffline, targetCompanyId);
    if (res.ok) {
      flash(
        'ok',
        isAr
          ? `اجتاز الفحص (${checkKind}) بنجاح: ${res.status}`
          : `Check ${checkKind} passed: ${res.status}`
      );
    } else {
      flash('err', res.error || (isAr ? 'فشل فحص التوافق' : 'Compliance check failed'));
    }
  };

  const handleRunAllChecks = async (simulateOffline: boolean) => {
    if (!canEdit) return;
    let passed = 0;
    for (const item of COMPLIANCE_CHECK_ITEMS) {
      const res = await runZatcaComplianceCheck(item.key, simulateOffline, targetCompanyId);
      if (res.ok) passed++;
    }
    flash(
      passed === COMPLIANCE_CHECK_ITEMS.length ? 'ok' : 'err',
      isAr
        ? `اكتمل فحص ${passed} من أصل ${COMPLIANCE_CHECK_ITEMS.length} مستندات امتثال.`
        : `Completed ${passed}/${COMPLIANCE_CHECK_ITEMS.length} compliance checks.`
    );
  };

  const handleRequestProduction = async (simulateOffline: boolean) => {
    if (!canEdit) return;
    const res = await requestZatcaProductionCsid(simulateOffline, targetCompanyId);
    if (res.ok) {
      flash(
        'ok',
        res.simulated
          ? isAr
            ? 'تمت ترقية الشهادة إلى مرحلة الإنتاج (محاكاة محلية).'
            : 'Promoted to Production CSID (Local Simulator).'
          : isAr
          ? 'تم إصدار شهادة الإنتاج Production CSID من بوابة فاتورة بنجاح.'
          : 'Production CSID issued by Fatoora.'
      );
    } else {
      flash('err', res.error || (isAr ? 'تعذر إصدار شهادة الإنتاج' : 'Production CSID failed'));
    }
  };

  const handleSaveManualVault = async () => {
    if (!canEdit) return;
    const res = await saveZatcaCredentials(
      {
        privateKeyPem: manualKeyPem.trim() || undefined,
        complianceToken: manualCompToken.trim() || undefined,
        complianceSecret: manualCompSecret.trim() || undefined,
        complianceRequestId: manualCompReqId.trim() || undefined,
        productionToken: manualProdToken.trim() || undefined,
        productionSecret: manualProdSecret.trim() || undefined,
        productionRequestId: manualProdReqId.trim() || undefined
      },
      targetCompanyId
    );
    if (res.ok) {
      setManualKeyPem('');
      setManualCompToken('');
      setManualCompSecret('');
      setManualProdToken('');
      setManualProdSecret('');
      flash(
        'ok',
        isAr
          ? 'تم حفظ مفاتيح وشهادات CSID في خزنة السيرفر المشفرة بنجاح.'
          : 'Credentials saved securely in server vault.'
      );
    } else {
      flash('err', res.error || 'Failed to save credentials');
    }
  };

  const vatValid = /^3\d{13}3$/.test((zatcaConfig.vatNumber || '').replace(/\s+/g, ''));

  return (
    <div className="space-y-5">
      {statusMsg && (
        <div
          className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-xs font-semibold ${
            statusMsg.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
          }`}
        >
          {statusMsg.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Environment & Integration Policy */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'بيئة الاتصال وسياسة الربط مع بوابة فاتورة (ZATCA)' : 'Fatoora Environment & Integration Policy'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'اختر بيئة الاتصال المعتمدة (تجريبي / محاكاة / إنتاج فعلي) وإعدادات الإرسال التلقائي.'
                  : 'Select target Fatoora gateway environment and submission behavior.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void refreshZatcaServerStatus(targetCompanyId)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isAr ? 'تحديث حالة الخزنة' : 'Refresh Vault Status'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(
            [
              {
                id: 'sandbox',
                titleAr: 'Developer Sandbox',
                titleEn: 'Developer Sandbox',
                descAr: 'بيئة المطورين للاختبار الأولي (developer-portal)',
                descEn: 'ZATCA developer-portal endpoint for initial tests'
              },
              {
                id: 'simulation',
                titleAr: 'Simulation (Fatoora)',
                titleEn: 'Fatoora Simulation',
                descAr: 'بيئة المحاكاة الرسمية مع OTP من بوابة فاتورة',
                descEn: 'Official Fatoora simulation portal with real OTP'
              },
              {
                id: 'production',
                titleAr: 'Production (Live)',
                titleEn: 'Production (Live)',
                descAr: 'البيئة الإنتاجية الفعلية للاعتماد الضريبي المباشر',
                descEn: 'Live ZATCA core endpoint for tax clearance'
              }
            ] as { id: ZatcaEnvironment; titleAr: string; titleEn: string; descAr: string; descEn: string }[]
          ).map(env => {
            const active = zatcaConfig.environment === env.id;
            return (
              <button
                key={env.id}
                type="button"
                disabled={!canEdit}
                onClick={() => updateZatcaConfig({ environment: env.id }, targetCompanyId)}
                className={`text-start p-3.5 rounded-xl border transition-colors ${
                  active
                    ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {isAr ? env.titleAr : env.titleEn}
                  </span>
                  {active && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {isAr ? env.descAr : env.descEn}
                </p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? 'نوع الفواتير المدعومة (CSR Title)' : 'Invoice Type Capability'}
            </label>
            <select
              disabled={!canEdit}
              value={zatcaConfig.invoiceTypeCapability}
              onChange={e =>
                updateZatcaConfig({ invoiceTypeCapability: e.target.value as '1100' | '1000' | '0100' }, targetCompanyId)
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
            >
              <option value="1100">1100 — {isAr ? 'الضريبية B2B + المبسطة B2C' : 'Standard + Simplified'}</option>
              <option value="1000">1000 — {isAr ? 'الضريبية فقط (B2B)' : 'Standard Only (B2B)'}</option>
              <option value="0100">0100 — {isAr ? 'المبسطة فقط (B2C / POS)' : 'Simplified Only (B2C)'}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? 'فئة الضريبة الافتراضية' : 'Default Tax Category'}
            </label>
            <select
              disabled={!canEdit}
              value={zatcaConfig.defaultTaxCategory}
              onChange={e =>
                updateZatcaConfig({ defaultTaxCategory: e.target.value as ZatcaTaxCategoryCode }, targetCompanyId)
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
            >
              <option value="S">S — {isAr ? 'خاضع للنسبة الأساسية (15%)' : 'Standard Rate (15%)'}</option>
              <option value="Z">Z — {isAr ? 'خاضع لنسبة الصفر (0%)' : 'Zero Rated (0%)'}</option>
              <option value="E">E — {isAr ? 'معفى من الضريبة' : 'Exempt'}</option>
              <option value="O">O — {isAr ? 'خارج نطاق الضريبة' : 'Out of Scope'}</option>
            </select>
          </div>

          <div className="flex items-end">
            <label className="flex items-center gap-2.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 w-full cursor-pointer">
              <input
                type="checkbox"
                disabled={!canEdit}
                checked={zatcaConfig.autoSubmitOnInvoicePost}
                onChange={e => updateZatcaConfig({ autoSubmitOnInvoicePost: e.target.checked }, targetCompanyId)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {isAr ? 'اعتماد فوري تلقائي عند الترحيل' : 'Auto-submit on invoice post'}
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* Seller Legal & Saudi National Address (ZATCA UBL 2.1 Profile) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'بيانات البائع والعنوان الوطني السعودي (ZATCA Profile)' : 'Seller Legal Profile & National Address'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'الحقول الإلزامية لتوليد شهادة CSR وفواتير UBL 2.1 المعتمدة.'
                  : 'Required legal fields for ZATCA CSR and UBL 2.1 AccountingSupplierParty.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={!canEdit}
            onClick={handleSyncFromCompany}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isAr ? 'جلب من إعدادات الشركة' : 'Sync from Company'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? 'اسم المنشأة (عربي)' : 'Seller Name (Arabic)'}
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={zatcaConfig.sellerNameAr}
              onChange={e => updateZatcaConfig({ sellerNameAr: e.target.value }, targetCompanyId)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? 'اسم المنشأة (إنجليزي لـ CSR O)' : 'Organization Name (EN / CSR O)'}
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={zatcaConfig.sellerNameEn}
              onChange={e => updateZatcaConfig({ sellerNameEn: e.target.value }, targetCompanyId)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            />
          </div>

          <div>
            <label className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              <span>{isAr ? 'الرقم الضريبي (15 رقم يبدأ وينتهي بـ 3)' : 'VAT Number (15 digits)'}</span>
              <span className={`font-mono text-[10px] ${vatValid ? 'text-emerald-600' : 'text-amber-600'}`}>
                {vatValid ? 'VALID' : '3...3'}
              </span>
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={zatcaConfig.vatNumber}
              onChange={e => updateZatcaConfig({ vatNumber: e.target.value }, targetCompanyId)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? 'السجل التجاري (CRN)' : 'Commercial Registration (CRN)'}
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={zatcaConfig.crn}
              onChange={e => updateZatcaConfig({ crn: e.target.value }, targetCompanyId)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? 'وحدة التنظيم / الفرع (CSR OU)' : 'Organization Unit (CSR OU)'}
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={zatcaConfig.organizationUnit}
              onChange={e => updateZatcaConfig({ organizationUnit: e.target.value }, targetCompanyId)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? 'الاسم الشائع (CSR CN)' : 'Common Name (CSR CN)'}
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={zatcaConfig.commonName}
              onChange={e => updateZatcaConfig({ commonName: e.target.value }, targetCompanyId)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? 'الرقم التسلسلي لجهاز الفوترة (EGS Serial Number)' : 'EGS Serial Number (1-...|2-...|3-...)'}
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={zatcaConfig.egsSerialNumber}
              onChange={e => updateZatcaConfig({ egsSerialNumber: e.target.value }, targetCompanyId)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? 'تصنيف النشاط التجاري' : 'Business Category'}
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={zatcaConfig.businessCategory}
              onChange={e => updateZatcaConfig({ businessCategory: e.target.value }, targetCompanyId)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? 'رقم المبنى (4 أرقام)' : 'Building No (4 digits)'}
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={zatcaConfig.buildingNo}
              onChange={e => updateZatcaConfig({ buildingNo: e.target.value }, targetCompanyId)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? 'اسم الشارع' : 'Street Name'}
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={zatcaConfig.streetName}
              onChange={e => updateZatcaConfig({ streetName: e.target.value }, targetCompanyId)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? 'الحي' : 'District'}
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={zatcaConfig.district}
              onChange={e => updateZatcaConfig({ district: e.target.value }, targetCompanyId)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? 'المدينة' : 'City'}
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={zatcaConfig.city}
              onChange={e => updateZatcaConfig({ city: e.target.value }, targetCompanyId)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? 'الرمز البريدي (5 أرقام)' : 'Postal Code (5 digits)'}
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={zatcaConfig.postalCode}
              onChange={e => updateZatcaConfig({ postalCode: e.target.value }, targetCompanyId)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? 'الرقم الفرعي / الإضافي' : 'Additional No (4 digits)'}
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={zatcaConfig.additionalNo || ''}
              onChange={e => updateZatcaConfig({ additionalNo: e.target.value }, targetCompanyId)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
            />
          </div>
        </div>
      </div>

      {/* 4-Step Fatoora Onboarding Wizard */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'معالج التهيئة وشهادات التوقيع الرقمي (CSR → CSID → Production)' : 'Fatoora CSID Onboarding Wizard'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'تسلسل الربط القياسي حسب معمارية ZATCA المرحلة الثانية (يُحفظ المفتاح الخاص داخل السيرفر فقط).'
                  : 'Standard ZATCA Phase 2 onboarding flow (ECDSA private keys stay strictly inside server vault).'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
            <span
              className={`px-2 py-0.5 rounded border ${
                zatcaConfig.hasServerPrivateKey
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
              }`}
            >
              {zatcaConfig.hasServerPrivateKey ? 'KEY: VAULT OK' : 'KEY: NONE'}
            </span>
            <span
              className={`px-2 py-0.5 rounded border ${
                zatcaConfig.hasComplianceCsid
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
              }`}
            >
              {zatcaConfig.hasComplianceCsid ? 'CCSID: READY' : 'CCSID: NONE'}
            </span>
            <span
              className={`px-2 py-0.5 rounded border ${
                zatcaConfig.hasProductionCsid
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
              }`}
            >
              {zatcaConfig.hasProductionCsid ? 'PCSID: LIVE' : 'PCSID: NONE'}
            </span>
          </div>
        </div>

        {/* Step 1: CSR */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                {isAr ? 'الخطوة 1: توليد زوج مفاتيح secp256k1 وطلب CSR' : 'Step 1: Generate secp256k1 Keys & ZATCA CSR'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'يُولّد السيرفر مفتاح ECDSA الخاص ويُنتج ملف PKCS#10 CSR متوافق مع قالب ZATCA.'
                  : 'Server generates ECDSA secp256k1 keypair and encodes ZATCA-compliant PKCS#10 CSR.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {zatcaConfig.lastGeneratedCsrPem && (
                <button
                  type="button"
                  onClick={handleDownloadCsr}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تحميل .csr' : 'Download .csr'}</span>
                </button>
              )}
              <button
                type="button"
                disabled={!canEdit || isZatcaBusy}
                onClick={() => void handleGenerateCsr()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{isAr ? 'توليد CSR والمفتاح الخاص' : 'Generate CSR & Private Key'}</span>
              </button>
            </div>
          </div>

          {zatcaConfig.lastGeneratedCsrPem && (
            <pre className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[10px] font-mono text-slate-600 dark:text-slate-300 overflow-x-auto max-h-28">
              {zatcaConfig.lastGeneratedCsrPem}
            </pre>
          )}
        </div>

        {/* Step 2: Compliance CSID */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                {isAr ? 'الخطوة 2: طلب شهادة الامتثال (Compliance CSID)' : 'Step 2: Request Compliance CSID'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'أدخل رمز OTP المكون من 6 أرقام من بوابة فاتورة، أو استخدم المحاكي المحلي للتجربة.'
                  : 'Enter 6-digit Fatoora portal OTP, or use Local Simulator for offline verification.'}
              </p>
            </div>
            {zatcaConfig.complianceRequestId && (
              <span className="text-[11px] font-mono text-slate-500">
                ReqID: {zatcaConfig.complianceRequestId}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              maxLength={8}
              disabled={!canEdit}
              value={otp}
              onChange={e => setOtp(e.target.value)}
              placeholder={isAr ? 'رمز OTP (مثال: 123345)' : 'Fatoora 6-digit OTP'}
              className="w-48 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
            />
            <button
              type="button"
              disabled={!canEdit || isZatcaBusy || !zatcaConfig.lastGeneratedCsrBase64}
              onClick={() => void handleRequestCompliance(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{isAr ? 'إصدار من Fatoora API' : 'Request Live CSID'}</span>
            </button>
            <button
              type="button"
              disabled={!canEdit || isZatcaBusy || !zatcaConfig.lastGeneratedCsrBase64}
              onClick={() => void handleRequestCompliance(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 disabled:opacity-50 text-indigo-700 dark:text-indigo-300 text-xs font-semibold"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAr ? 'محاكاة محلية (Sandbox Simulator)' : 'Simulate Locally'}</span>
            </button>
          </div>
        </div>

        {/* Step 3: 6 Compliance Invoice Checks */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                {isAr
                  ? 'الخطوة 3: اجتياز فحوصات الامتثال الستة (Compliance Checks)'
                  : 'Step 3: Pass 6 Fatoora Compliance Invoice Checks'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'تشترط الهيئة إرسال عينة فاتورة ضريبية ومبسطة وإشعارات دائنة ومدينة قبل الترقية للإنتاج.'
                  : 'ZATCA requires checking Standard/Simplified 388, 381, and 383 samples before Production CSID.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!canEdit || isZatcaBusy || !zatcaConfig.hasComplianceCsid}
                onClick={() => void handleRunAllChecks(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{isAr ? 'تشغيل الكل (Live)' : 'Run All Live'}</span>
              </button>
              <button
                type="button"
                disabled={!canEdit || isZatcaBusy || !zatcaConfig.hasComplianceCsid}
                onClick={() => void handleRunAllChecks(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 disabled:opacity-50 text-indigo-700 dark:text-indigo-300 text-xs font-semibold"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isAr ? 'محاكاة الفحوصات الستة' : 'Simulate All 6'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {COMPLIANCE_CHECK_ITEMS.map(item => {
              const passed = Boolean(zatcaConfig.complianceChecksPassed?.[item.key]);
              return (
                <div
                  key={item.key}
                  className={`p-3 rounded-lg border flex items-center justify-between gap-2 ${
                    passed
                      ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {isAr ? item.labelAr : item.labelEn}
                    </p>
                    <p className="text-[10px] font-mono text-slate-500">{item.code}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {passed && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                    <button
                      type="button"
                      disabled={!canEdit || isZatcaBusy || !zatcaConfig.hasComplianceCsid}
                      onClick={() => void handleRunCheck(item.key, true)}
                      className="px-2 py-1 rounded text-[11px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 disabled:opacity-50"
                      title={isAr ? 'فحص عبر المحاكي' : 'Run Check (Simulator)'}
                    >
                      {passed ? (isAr ? 'مُجتاز' : 'Passed') : isAr ? 'فحص' : 'Check'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Step 4: Production CSID */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              {isAr ? 'الخطوة 4: ترقية وطلب شهادة الإنتاج (Production CSID)' : 'Step 4: Upgrade to Production CSID'}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isAr
                ? 'بعد اجتياز فحوصات الامتثال، اطلب شهادة الإنتاج المعتمدة لتوقيع الفواتير الفعلية.'
                : 'Request final Production CSID token & secret after passing compliance checks.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!canEdit || isZatcaBusy || !zatcaConfig.hasComplianceCsid}
              onClick={() => void handleRequestProduction(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold"
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>{isAr ? 'ترقية للإنتاج (Live)' : 'Get Production CSID'}</span>
            </button>
            <button
              type="button"
              disabled={!canEdit || isZatcaBusy || !zatcaConfig.hasComplianceCsid}
              onClick={() => void handleRequestProduction(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 disabled:opacity-50 text-indigo-700 dark:text-indigo-300 text-xs font-semibold"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAr ? 'محاكاة الإنتاج' : 'Simulate Prod'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Manual Server Vault Import */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowManualVault(v => !v)}
          className="w-full px-5 py-3.5 flex items-center justify-between text-start hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-slate-500" />
            <div>
              <span className="text-xs font-bold text-slate-900 dark:text-white block">
                {isAr ? 'استيراد يدوي للمفاتيح والشهادات (خزنة السيرفر الآمنة)' : 'Manual Server Vault Import (Keys & CSID Tokens)'}
              </span>
              <span className="text-[11px] text-slate-500">
                {zatcaConfig.maskedTokenHint
                  ? `${isAr ? 'التوكن المحفوظ:' : 'Stored Token:'} ${zatcaConfig.maskedTokenHint}`
                  : isAr
                  ? 'تُحفظ الأسرار في السيرفر فقط ولا تُخزن أبداً في المتصفح.'
                  : 'Private keys & secrets remain strictly on server memory.'}
              </span>
            </div>
          </div>
          {showManualVault ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>

        {showManualVault && (
          <div className="p-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                ECDSA Private Key (PKCS#8 PEM)
              </label>
              <textarea
                rows={3}
                disabled={!canEdit}
                value={manualKeyPem}
                onChange={e => setManualKeyPem(e.target.value)}
                placeholder="-----BEGIN PRIVATE KEY----- ..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-mono"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Compliance BinarySecurityToken
                </label>
                <input
                  type="password"
                  disabled={!canEdit}
                  value={manualCompToken}
                  onChange={e => setManualCompToken(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Compliance Secret
                </label>
                <input
                  type="password"
                  disabled={!canEdit}
                  value={manualCompSecret}
                  onChange={e => setManualCompSecret(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Compliance Request ID
                </label>
                <input
                  type="text"
                  disabled={!canEdit}
                  value={manualCompReqId}
                  onChange={e => setManualCompReqId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Production BinarySecurityToken
                </label>
                <input
                  type="password"
                  disabled={!canEdit}
                  value={manualProdToken}
                  onChange={e => setManualProdToken(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Production Secret
                </label>
                <input
                  type="password"
                  disabled={!canEdit}
                  value={manualProdSecret}
                  onChange={e => setManualProdSecret(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Production Request ID
                </label>
                <input
                  type="text"
                  disabled={!canEdit}
                  value={manualProdReqId}
                  onChange={e => setManualProdReqId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={!canEdit || isZatcaBusy}
                onClick={() => void handleSaveManualVault()}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50"
              >
                {isAr ? 'حفظ في خزنة السيرفر' : 'Save to Server Vault'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
