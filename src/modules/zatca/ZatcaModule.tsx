import React, { useMemo, useState } from 'react';
import { useErp, ZatcaSubTab } from '../../context/ErpContext';
import { ZatcaInvoicesTab } from './ZatcaInvoicesTab';
import { ZatcaSetupTab } from './ZatcaSetupTab';
import { ZatcaLogsTab } from './ZatcaLogsTab';
import { ZatcaReportsTab } from './ZatcaReportsTab';
import {
  BarChart3,
  Building2,
  CheckCircle2,
  Cog,
  FileCheck2,
  LayoutDashboard,
  ScrollText,
  ShieldCheck,
  AlertTriangle,
  QrCode
} from 'lucide-react';
import { ZatcaOnboardingStage } from '../../types/erp';

export const ZatcaModule: React.FC = () => {
  const {
    language,
    activeCompany,
    allowedCompanies,
    zatcaSubTab,
    setZatcaSubTab,
    getZatcaConfigForCompany,
    allZatcaInvoices,
    allInvoices,
    allPosInvoices,
    formatCurrency,
    hasPermission
  } = useErp();

  const isAr = language === 'ar';
  const [selectedInvoiceKey, setSelectedInvoiceKey] = useState<string | null>(null);
  const [companyFilterId, setCompanyFilterId] = useState<string>(() =>
    allowedCompanies.length > 1 ? 'all' : activeCompany.id || 'comp-1'
  );
  const [setupCompanyId, setSetupCompanyId] = useState<string>(() => activeCompany.id || 'comp-1');

  const resolvedSetupCompanyId = useMemo(() => {
    if (companyFilterId !== 'all' && allowedCompanies.some(c => c.id === companyFilterId)) {
      return companyFilterId;
    }
    if (allowedCompanies.some(c => c.id === setupCompanyId)) {
      return setupCompanyId;
    }
    return activeCompany.id || allowedCompanies[0]?.id || 'comp-1';
  }, [companyFilterId, setupCompanyId, allowedCompanies, activeCompany.id]);

  const allowedCompanyIds = useMemo(
    () => new Set(allowedCompanies.map(c => c.id)),
    [allowedCompanies]
  );

  const companyNameMap = useMemo(() => {
    const map = new Map<string, string>();
    allowedCompanies.forEach(c => {
      map.set(c.id, isAr ? c.settings.name : c.settings.nameEn || c.settings.name);
    });
    return map;
  }, [allowedCompanies, isAr]);

  const matchesScope = (companyId?: string) => {
    const cid = companyId || 'comp-1';
    if (companyFilterId === 'all') return allowedCompanyIds.has(cid);
    return cid === companyFilterId;
  };

  const scopedZatcaInvoices = useMemo(
    () => allZatcaInvoices.filter(r => matchesScope(r.companyId)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allZatcaInvoices, companyFilterId, allowedCompanyIds]
  );

  const focusedZatcaConfig = useMemo(
    () => getZatcaConfigForCompany(resolvedSetupCompanyId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [resolvedSetupCompanyId, getZatcaConfigForCompany]
  );

  const metrics = useMemo(() => {
    const eligibleSales = allInvoices.filter(
      i =>
        matchesScope(i.companyId) &&
        i.type === 'invoice' &&
        i.status !== 'draft' &&
        i.status !== 'cancelled'
    );
    const eligiblePos = allPosInvoices.filter(
      p => matchesScope(p.companyId) && p.status !== 'held' && p.status !== 'voided'
    );
    const totalEligible = eligibleSales.length + eligiblePos.length;

    const approvedRecords = scopedZatcaInvoices.filter(
      r => r.status === 'CLEARED' || r.status === 'REPORTED' || r.status === 'SIMULATED'
    );
    const failedCount = scopedZatcaInvoices.filter(r => r.status === 'FAILED').length;
    const totalVatReported = approvedRecords.reduce((s, r) => s + Math.abs(r.vatAmount || 0), 0);
    const pendingCount = Math.max(0, totalEligible - approvedRecords.length);

    return {
      totalEligible,
      approvedCount: approvedRecords.length,
      pendingCount,
      failedCount,
      totalVatReported
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allInvoices, allPosInvoices, scopedZatcaInvoices, companyFilterId, allowedCompanyIds]);

  const companySummaries = useMemo(() => {
    return allowedCompanies.map(comp => {
      const cfg = getZatcaConfigForCompany(comp.id, comp.settings);
      const compSales = allInvoices.filter(
        i =>
          (i.companyId || 'comp-1') === comp.id &&
          i.type === 'invoice' &&
          i.status !== 'draft' &&
          i.status !== 'cancelled'
      ).length;
      const compPos = allPosInvoices.filter(
        p => (p.companyId || 'comp-1') === comp.id && p.status !== 'held' && p.status !== 'voided'
      ).length;
      const compApproved = allZatcaInvoices.filter(
        r =>
          (r.companyId || 'comp-1') === comp.id &&
          (r.status === 'CLEARED' || r.status === 'REPORTED' || r.status === 'SIMULATED')
      ).length;
      return {
        company: comp,
        cfg,
        eligibleCount: compSales + compPos,
        approvedCount: compApproved
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowedCompanies, allInvoices, allPosInvoices, allZatcaInvoices, getZatcaConfigForCompany]);

  const tabs: { id: ZatcaSubTab; labelAr: string; labelEn: string; icon: React.ElementType; visible: boolean }[] = [
    { id: 'dashboard', labelAr: 'نظرة عامة', labelEn: 'Overview', icon: LayoutDashboard, visible: true },
    { id: 'invoices', labelAr: 'الفواتير والاعتماد', labelEn: 'Invoices & Queue', icon: FileCheck2, visible: true },
    {
      id: 'setup',
      labelAr: 'الإعداد وشهادات CSID',
      labelEn: 'Onboarding & Setup',
      icon: Cog,
      visible: hasPermission('zatca', 'settings')
    },
    { id: 'logs', labelAr: 'سجل Fatoora', labelEn: 'Fatoora Logs', icon: ScrollText, visible: true },
    {
      id: 'reports',
      labelAr: 'مطابقة ZATCA و ERP',
      labelEn: 'ZATCA vs ERP',
      icon: BarChart3,
      visible: hasPermission('zatca', 'reports')
    }
  ];

  const openInvoiceInQueue = (key: string) => {
    setSelectedInvoiceKey(key);
    setZatcaSubTab('invoices');
  };

  const stageLabel = (stage: ZatcaOnboardingStage) => {
    const map: Record<ZatcaOnboardingStage, { ar: string; en: string }> = {
      not_started: { ar: 'لم يبدأ الربط بعد', en: 'Not Started' },
      csr_generated: { ar: 'تم توليد CSR', en: 'CSR Generated' },
      compliance_csid: { ar: 'شهادة الامتثال جاهزة', en: 'Compliance CSID Ready' },
      compliance_checked: { ar: 'اجتاز فحص الامتثال', en: 'Compliance Checked' },
      production_csid: { ar: 'جاهز للإنتاج (PCSID)', en: 'Production CSID Live' },
      production_ready: { ar: 'جاهز للإنتاج (PCSID)', en: 'Production CSID Live' }
    };
    const m = map[stage] || map.not_started;
    return isAr ? m.ar : m.en;
  };

  const handleCompanySelectChange = (val: string) => {
    setCompanyFilterId(val);
    if (val !== 'all') {
      setSetupCompanyId(val);
    }
  };

  return (
    <div className="space-y-5">
      {/* Module Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-xs">
            <QrCode className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              ZATCA
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isAr
                ? 'إدارة شهادات CSID، توليد وتوقيع UBL 2.1 XML، والتحقق والربط المباشر لجميع الشركات مع بوابة فاتورة.'
                : 'Multi-company CSID onboarding, UBL 2.1 XML signing, TLV QR generation, and Fatoora Clearance/Reporting.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Company Scope Selector */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <Building2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <select
              value={zatcaSubTab === 'setup' ? resolvedSetupCompanyId : companyFilterId}
              onChange={e => handleCompanySelectChange(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-hidden"
            >
              {zatcaSubTab !== 'setup' && (
                <option value="all">
                  {isAr ? `جميع الشركات (${allowedCompanies.length})` : `All Companies (${allowedCompanies.length})`}
                </option>
              )}
              {allowedCompanies.map(comp => (
                <option key={comp.id} value={comp.id}>
                  {isAr ? comp.settings.name : comp.settings.nameEn || comp.settings.name}
                </option>
              ))}
            </select>
          </div>

          {(zatcaSubTab === 'setup' || companyFilterId !== 'all') && (
            <>
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono font-bold uppercase text-slate-700 dark:text-slate-200">
                {focusedZatcaConfig.environment}
              </span>
              <span
                className={`px-2.5 py-1 rounded-lg border font-semibold ${
                  focusedZatcaConfig.hasProductionCsid
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                }`}
              >
                {stageLabel(focusedZatcaConfig.onboardingStage)}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2">
        {tabs
          .filter(t => t.visible)
          .map(t => {
            const Icon = t.icon;
            const active = zatcaSubTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setZatcaSubTab(t.id);
                  if (t.id !== 'invoices') setSelectedInvoiceKey(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-emerald-700 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{isAr ? t.labelAr : t.labelEn}</span>
              </button>
            );
          })}
      </div>

      {/* Overview Dashboard */}
      {zatcaSubTab === 'dashboard' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <span className="text-xs text-slate-500 block">
                {isAr ? 'الفواتير المعتمدة / المُبلغ عنها' : 'Cleared / Reported Invoices'}
              </span>
              <span className="text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1 block">
                {metrics.approvedCount}
              </span>
              <span className="text-[11px] text-slate-500">
                {isAr ? `من أصل ${metrics.totalEligible} فاتورة مرحلة` : `of ${metrics.totalEligible} posted`}
              </span>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <span className="text-xs text-slate-500 block">
                {isAr ? 'بانتظار الإرسال لـ ZATCA' : 'Pending Submission'}
              </span>
              <span className="text-2xl font-bold font-mono tabular-nums text-amber-600 mt-1 block">
                {metrics.pendingCount}
              </span>
              <span className="text-[11px] text-rose-600">
                {metrics.failedCount > 0
                  ? isAr
                    ? `${metrics.failedCount} فواتير بحاجة لمراجعة`
                    : `${metrics.failedCount} failed`
                  : isAr
                  ? 'لا توجد فواتير مرفوضة'
                  : '0 failed'}
              </span>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <span className="text-xs text-slate-500 block">
                {isAr ? 'إجمالي الضريبة المُبلغ عنها' : 'Total VAT Reported'}
              </span>
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1 block">
                {formatCurrency(metrics.totalVatReported)}
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                {companyFilterId === 'all'
                  ? isAr
                    ? `${allowedCompanies.length} شركات مربوطة`
                    : `${allowedCompanies.length} companies`
                  : `VAT: ${focusedZatcaConfig.vatNumber}`}
              </span>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <span className="text-xs text-slate-500 block">
                {isAr ? 'عداد الفواتير وسلسلة PIH' : 'Current ICV & Chain'}
              </span>
              <span className="text-2xl font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400 mt-1 block">
                #{focusedZatcaConfig.lastIcv || 0}
              </span>
              <span className="text-[10px] font-mono text-slate-400 truncate block">
                PIH: {focusedZatcaConfig.lastPih.slice(0, 18)}...
              </span>
            </div>
          </div>

          {/* Multi-Company ZATCA Status Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-600" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr ? 'حالة إعداد ZATCA عبر الشركات' : 'Companies ZATCA Configuration & Readiness'}
                </h2>
              </div>
              <span className="text-[11px] text-slate-500">
                {isAr ? 'اضغط على أي شركة لفتح وتعديل إعداداتها' : 'Click any company to configure its ZATCA keys'}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 text-[11px] font-bold text-slate-500 uppercase">
                    <th className="py-2.5 px-4 text-start">{isAr ? 'الشركة' : 'Company'}</th>
                    <th className="py-2.5 px-4 text-start">{isAr ? 'الرقم الضريبي' : 'VAT Number'}</th>
                    <th className="py-2.5 px-4 text-start">{isAr ? 'البيئة' : 'Environment'}</th>
                    <th className="py-2.5 px-4 text-start">{isAr ? 'مرحلة الشهادة' : 'Stage'}</th>
                    <th className="py-2.5 px-4 text-center">ICV</th>
                    <th className="py-2.5 px-4 text-end">{isAr ? 'الفواتير المعتمدة' : 'Approved / Posted'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                  {companySummaries.map(({ company, cfg, eligibleCount, approvedCount }) => {
                    const isSelected = companyFilterId === company.id;
                    return (
                      <tr
                        key={company.id}
                        onClick={() => {
                          setCompanyFilterId(company.id);
                          setSetupCompanyId(company.id);
                          if (hasPermission('zatca', 'settings')) {
                            setZatcaSubTab('setup');
                          }
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-emerald-50/60 dark:bg-emerald-950/30'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <td className="py-2.5 px-4 font-bold text-slate-900 dark:text-white">
                          {isAr ? company.settings.name : company.settings.nameEn || company.settings.name}
                          <span className="ms-2 font-mono text-[10px] font-normal text-slate-400">
                            {company.abbr || company.code}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-300">
                          {cfg.vatNumber || '—'}
                        </td>
                        <td className="py-2.5 px-4 font-mono uppercase text-[11px] font-bold text-slate-700 dark:text-slate-200">
                          {cfg.environment}
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-semibold ${
                              cfg.hasProductionCsid
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                            }`}
                          >
                            {stageLabel(cfg.onboardingStage)}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-center font-mono text-slate-600 dark:text-slate-300">
                          #{cfg.lastIcv || 0}
                        </td>
                        <td className="py-2.5 px-4 text-end font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                          {approvedCount} / {eligibleCount}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Onboarding Quick Checklist for Focused Company */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr
                    ? `جاهزية الربط (${companyNameMap.get(resolvedSetupCompanyId) || ''})`
                    : `Fatoora Readiness (${companyNameMap.get(resolvedSetupCompanyId) || ''})`}
                </h2>
              </div>
              {hasPermission('zatca', 'settings') && (
                <button
                  type="button"
                  onClick={() => setZatcaSubTab('setup')}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  {isAr ? 'فتح معالج الإعداد والشهادات →' : 'Open Onboarding Wizard →'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {[
                {
                  ok: focusedZatcaConfig.hasServerPrivateKey && Boolean(focusedZatcaConfig.lastGeneratedCsrPem),
                  ar: '1. توليد مفتاح secp256k1 و CSR',
                  en: '1. Generate secp256k1 & CSR'
                },
                {
                  ok: focusedZatcaConfig.hasComplianceCsid,
                  ar: '2. شهادة الامتثال (CCSID)',
                  en: '2. Compliance CSID Issued'
                },
                {
                  ok:
                    Boolean(focusedZatcaConfig.complianceChecksPassed?.standard_388) ||
                    Boolean(focusedZatcaConfig.complianceChecksPassed?.simplified_388),
                  ar: '3. اجتياز فحوصات التوافق',
                  en: '3. Compliance Checks Passed'
                },
                {
                  ok: focusedZatcaConfig.hasProductionCsid,
                  ar: '4. شهادة الإنتاج (PCSID)',
                  en: '4. Production CSID Active'
                }
              ].map((step, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-lg border flex items-center gap-2 ${
                    step.ok
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                      : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {step.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                  )}
                  <span className="font-semibold">{isAr ? step.ar : step.en}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Submissions Table (Clickable Rows) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'أحدث الفواتير المرسلة لهيئة الزكاة' : 'Recent ZATCA Invoice Activity'}
              </h2>
              <button
                type="button"
                onClick={() => setZatcaSubTab('invoices')}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                {isAr ? 'عرض جميع الفواتير →' : 'View All Invoices →'}
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 text-[11px] font-bold text-slate-500 uppercase">
                    <th className="py-2.5 px-4 text-start">{isAr ? 'الفاتورة' : 'Invoice #'}</th>
                    {companyFilterId === 'all' && (
                      <th className="py-2.5 px-4 text-start">{isAr ? 'الشركة' : 'Company'}</th>
                    )}
                    <th className="py-2.5 px-4 text-start">ICV</th>
                    <th className="py-2.5 px-4 text-start">{isAr ? 'العميل' : 'Customer'}</th>
                    <th className="py-2.5 px-4 text-start">{isAr ? 'النوع' : 'Type'}</th>
                    <th className="py-2.5 px-4 text-end">{isAr ? 'الإجمالي' : 'Total'}</th>
                    <th className="py-2.5 px-4 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                  {scopedZatcaInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={companyFilterId === 'all' ? 7 : 6} className="py-10 text-center text-slate-500">
                        {isAr
                          ? 'لم يتم إرسال فواتير بعد. افتح تبويب "الفواتير والاعتماد" لإصدار XML أو الإرسال.'
                          : 'No ZATCA submissions yet. Open Invoices & Queue to sign or submit.'}
                      </td>
                    </tr>
                  ) : (
                    scopedZatcaInvoices.slice(0, 8).map(rec => (
                      <tr
                        key={rec.id}
                        onClick={() => openInvoiceInQueue(`${rec.sourceType}:${rec.sourceId}`)}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {rec.invoiceNumber}
                        </td>
                        {companyFilterId === 'all' && (
                          <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                            {companyNameMap.get(rec.companyId || 'comp-1') || rec.companyId}
                          </td>
                        )}
                        <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-300">
                          #{rec.icv}
                        </td>
                        <td className="py-2.5 px-4 text-slate-800 dark:text-slate-200">{rec.partyName}</td>
                        <td className="py-2.5 px-4 font-mono text-[11px]">
                          {rec.submissionType === 'standard' ? 'B2B Standard' : 'B2C Simplified'}
                        </td>
                        <td className="py-2.5 px-4 text-end font-mono tabular-nums font-bold">
                          {formatCurrency(rec.grandTotal)}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px] font-bold">
                          {rec.status}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {zatcaSubTab === 'invoices' && (
        <ZatcaInvoicesTab
          companyFilterId={companyFilterId}
          selectedKey={selectedInvoiceKey}
          setSelectedKey={setSelectedInvoiceKey}
        />
      )}
      {zatcaSubTab === 'setup' && <ZatcaSetupTab companyId={resolvedSetupCompanyId} />}
      {zatcaSubTab === 'logs' && <ZatcaLogsTab companyFilterId={companyFilterId} />}
      {zatcaSubTab === 'reports' && (
        <ZatcaReportsTab
          companyFilterId={companyFilterId}
          onOpenInvoiceKey={openInvoiceInQueue}
        />
      )}
    </div>
  );
};
