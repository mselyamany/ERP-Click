import React, { useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import {
  ZatcaInvoiceRecord,
  ZatcaSubmissionStatus,
  ZatcaSubmissionType
} from '../../types/erp';
import {
  buildZatcaPhase1QrBase64,
  decodeZatcaQrBase64,
  ZatcaQrImage
} from '../../utils/zatcaQr';
import { inferSubmissionTypeForInvoice } from '../../utils/zatcaClient';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  FileCode2,
  QrCode,
  Search,
  Send,
  Sparkles,
  AlertTriangle,
  XCircle
} from 'lucide-react';

interface UnifiedQueueRow {
  key: string;
  companyId: string;
  companyName: string;
  sourceType: 'sales_invoice' | 'pos_invoice';
  sourceId: string;
  invoiceNumber: string;
  issueDate: string;
  partyName: string;
  partyTaxNumber: string;
  isReturn: boolean;
  subtotal: number;
  vatAmount: number;
  grandTotal: number;
  defaultSubmissionType: ZatcaSubmissionType;
  status: ZatcaSubmissionStatus | 'NOT_SENT';
  record?: ZatcaInvoiceRecord;
}

interface ZatcaInvoicesTabProps {
  companyFilterId?: string;
  selectedKey: string | null;
  setSelectedKey: (key: string | null) => void;
}

export const ZatcaInvoicesTab: React.FC<ZatcaInvoicesTabProps> = ({
  companyFilterId = 'all',
  selectedKey,
  setSelectedKey
}) => {
  const {
    language,
    activeCompany,
    allowedCompanies,
    allInvoices,
    allPosInvoices,
    allClients,
    settings,
    formatCurrency,
    getZatcaConfigForCompany,
    allZatcaInvoices,
    isZatcaBusy,
    generateZatcaInvoiceXml,
    submitInvoiceToZatca,
    batchSubmitToZatca,
    hasPermission
  } = useErp();

  const isAr = language === 'ar';
  const canSubmit = hasPermission('zatca', 'post') || hasPermission('zatca', 'edit');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'sales_invoice' | 'pos_invoice'>('all');
  const [checkedKeys, setCheckedKeys] = useState<Set<string>>(new Set());
  const [subTypeOverride, setSubTypeOverride] = useState<ZatcaSubmissionType | 'auto'>('auto');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 5000);
  };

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

  const rows: UnifiedQueueRow[] = useMemo(() => {
    const matchesScope = (cid?: string) => {
      const id = cid || 'comp-1';
      if (companyFilterId === 'all') return allowedCompanyIds.has(id);
      return id === companyFilterId;
    };

    const recMap = new Map<string, ZatcaInvoiceRecord>();
    allZatcaInvoices
      .filter(r => matchesScope(r.companyId))
      .forEach(r => recMap.set(`${r.sourceType}:${r.sourceId}`, r));

    const salesRows: UnifiedQueueRow[] = allInvoices
      .filter(
        inv =>
          matchesScope(inv.companyId) &&
          inv.type === 'invoice' &&
          inv.status !== 'draft' &&
          inv.status !== 'cancelled'
      )
      .map(inv => {
        const cid = inv.companyId || activeCompany.id || 'comp-1';
        const key = `sales_invoice:${inv.id}`;
        const rec = recMap.get(key);
        const client = allClients.find(c => c.id === inv.clientId);
        return {
          key,
          companyId: cid,
          companyName: companyNameMap.get(cid) || cid,
          sourceType: 'sales_invoice',
          sourceId: inv.id,
          invoiceNumber: inv.number,
          issueDate: inv.issueDate,
          partyName: inv.clientName,
          partyTaxNumber: inv.clientTaxNumber || client?.taxNumber || '',
          isReturn: Boolean(inv.isReturn || inv.grandTotal < 0),
          subtotal: Math.abs(inv.subtotal),
          vatAmount: Math.abs(inv.totalTax),
          grandTotal: Math.abs(inv.grandTotal),
          defaultSubmissionType: rec?.submissionType || inferSubmissionTypeForInvoice(inv, client),
          status: rec?.status || inv.zatcaStatus || 'NOT_SENT',
          record: rec
        };
      });

    const posRows: UnifiedQueueRow[] = allPosInvoices
      .filter(p => matchesScope(p.companyId) && p.status !== 'held' && p.status !== 'voided')
      .map(pos => {
        const cid = pos.companyId || activeCompany.id || 'comp-1';
        const key = `pos_invoice:${pos.id}`;
        const rec = recMap.get(key);
        const client = allClients.find(c => c.id === pos.clientId);
        return {
          key,
          companyId: cid,
          companyName: companyNameMap.get(cid) || cid,
          sourceType: 'pos_invoice',
          sourceId: pos.id,
          invoiceNumber: pos.posInvoiceNo,
          issueDate: pos.postingDate,
          partyName: pos.clientName,
          partyTaxNumber: client?.taxNumber || '',
          isReturn: Boolean(pos.isReturn || pos.status === 'return' || pos.grandTotal < 0),
          subtotal: Math.abs(pos.subtotal),
          vatAmount: Math.abs(pos.totalTax),
          grandTotal: Math.abs(pos.grandTotal),
          defaultSubmissionType: rec?.submissionType || 'simplified',
          status: rec?.status || pos.zatcaStatus || 'NOT_SENT',
          record: rec
        };
      });

    return [...salesRows, ...posRows].sort((a, b) =>
      String(b.issueDate).localeCompare(String(a.issueDate))
    );
  }, [
    allInvoices,
    allPosInvoices,
    allClients,
    allZatcaInvoices,
    companyFilterId,
    allowedCompanyIds,
    companyNameMap,
    activeCompany.id
  ]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter(r => {
      if (sourceFilter !== 'all' && r.sourceType !== sourceFilter) return false;
      if (statusFilter === 'not_sent' && r.status !== 'NOT_SENT') return false;
      if (statusFilter === 'approved' && r.status !== 'CLEARED' && r.status !== 'REPORTED') return false;
      if (statusFilter === 'simulated' && r.status !== 'SIMULATED') return false;
      if (statusFilter === 'failed' && r.status !== 'FAILED') return false;
      if (statusFilter === 'generated' && r.status !== 'GENERATED') return false;
      if (!q) return true;
      return (
        r.invoiceNumber.toLowerCase().includes(q) ||
        r.partyName.toLowerCase().includes(q) ||
        (r.record?.uuid || '').toLowerCase().includes(q)
      );
    });
  }, [rows, search, statusFilter, sourceFilter]);

  const selectedRow = useMemo(
    () => (selectedKey ? rows.find(r => r.key === selectedKey) || null : null),
    [rows, selectedKey]
  );

  const renderStatusBadge = (status: UnifiedQueueRow['status']) => {
    switch (status) {
      case 'CLEARED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold">
            <CheckCircle2 className="w-3 h-3" />
            {isAr ? 'معتمدة (Cleared)' : 'Cleared'}
          </span>
        );
      case 'REPORTED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold">
            <CheckCircle2 className="w-3 h-3" />
            {isAr ? 'مُبلغ عنها (Reported)' : 'Reported'}
          </span>
        );
      case 'SIMULATED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[11px] font-semibold">
            <Sparkles className="w-3 h-3" />
            {isAr ? 'محاكاة ناجحة' : 'Simulated'}
          </span>
        );
      case 'GENERATED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-[11px] font-semibold">
            <FileCode2 className="w-3 h-3" />
            {isAr ? 'XML جاهز' : 'XML Signed'}
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-[11px] font-semibold">
            <XCircle className="w-3 h-3" />
            {isAr ? 'مرفوضة / فشل' : 'Failed'}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold">
            {isAr ? 'لم تُرسل بعد' : 'Not Sent'}
          </span>
        );
    }
  };

  const toggleCheck = (key: string) => {
    setCheckedKeys(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (checkedKeys.size === filteredRows.length) {
      setCheckedKeys(new Set());
    } else {
      setCheckedKeys(new Set(filteredRows.map(r => r.key)));
    }
  };

  const handleBatchSubmit = async (simulateOffline: boolean) => {
    if (!canSubmit || checkedKeys.size === 0) return;
    const targets = filteredRows
      .filter(r => checkedKeys.has(r.key))
      .map(r => ({ sourceType: r.sourceType, sourceId: r.sourceId }));
    const res = await batchSubmitToZatca(targets, simulateOffline);
    setCheckedKeys(new Set());
    showNotice(
      res.failed === 0 ? 'ok' : 'err',
      isAr
        ? `اكتملت الدفعة: نجح ${res.submitted} · فشل ${res.failed}`
        : `Batch completed: ${res.submitted} succeeded, ${res.failed} failed`
    );
  };

  // Inline ERPNext-style Document View when a row is clicked
  if (selectedRow) {
    const rec = selectedRow.record;
    const rowCompany = allowedCompanies.find(c => c.id === selectedRow.companyId);
    const rowZatcaConfig = getZatcaConfigForCompany(selectedRow.companyId, rowCompany?.settings);
    const effectiveSubType =
      subTypeOverride === 'auto' ? selectedRow.defaultSubmissionType : subTypeOverride;
    const fallbackQr = buildZatcaPhase1QrBase64({
      sellerName: rowZatcaConfig.sellerNameAr || rowCompany?.settings.name || settings.name,
      vatNumber: rowZatcaConfig.vatNumber || rowCompany?.settings.taxNumber || '300000000000003',
      timestampIso: `${selectedRow.issueDate}T12:00:00Z`,
      totalWithVat: selectedRow.grandTotal,
      vatTotal: selectedRow.vatAmount
    });
    const activeQrBase64 = rec?.qrBase64 || fallbackQr;
    const decodedTags = decodeZatcaQrBase64(activeQrBase64);
    const activeXml = rec?.clearedXmlContent || rec?.xmlContent || '';

    const handleDownloadXml = () => {
      if (!activeXml) return;
      const blob = new Blob([activeXml], { type: 'application/xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${selectedRow.invoiceNumber}-zatca-ubl21.xml`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    };

    const handleCopyXml = () => {
      if (!activeXml || !navigator.clipboard) return;
      void navigator.clipboard.writeText(activeXml);
      showNotice('ok', isAr ? 'تم نسخ كود UBL 2.1 XML' : 'UBL 2.1 XML copied');
    };

    const missingB2bBuyerInfo =
      effectiveSubType === 'standard' && !/^3\d{13}3$/.test(selectedRow.partyTaxNumber.replace(/\s+/g, ''));

    return (
      <div className="space-y-4">
        {notice && (
          <div
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold ${
              notice.type === 'ok'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
            }`}
          >
            {notice.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
            <span>{notice.text}</span>
          </div>
        )}

        {/* Document Header & Action Toolbar */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedKey(null);
                setSubTypeOverride('auto');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {isAr ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
              <span>{isAr ? 'العودة للقائمة' : 'Back to List'}</span>
            </button>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-bold font-mono text-slate-900 dark:text-white">
                  {selectedRow.invoiceNumber}
                </h2>
                {renderStatusBadge(selectedRow.status)}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {selectedRow.companyName} · {selectedRow.partyName} · {selectedRow.issueDate} ·{' '}
                {selectedRow.isReturn ? '381 Credit Note' : '388 Tax Invoice'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={subTypeOverride}
              onChange={e => setSubTypeOverride(e.target.value as ZatcaSubmissionType | 'auto')}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
            >
              <option value="auto">
                {isAr
                  ? `تلقائي (${selectedRow.defaultSubmissionType === 'standard' ? 'B2B قياسية' : 'B2C مبسطة'})`
                  : `Auto (${selectedRow.defaultSubmissionType})`}
              </option>
              <option value="standard">{isAr ? 'ضريبية قياسية (0100000 B2B)' : 'Standard B2B (0100000)'}</option>
              <option value="simplified">{isAr ? 'ضريبية مبسطة (0200000 B2C)' : 'Simplified B2C (0200000)'}</option>
            </select>

            <button
              type="button"
              disabled={!canSubmit || isZatcaBusy}
              onClick={async () => {
                const res = await generateZatcaInvoiceXml(
                  selectedRow.sourceType,
                  selectedRow.sourceId,
                  effectiveSubType
                );
                if (res.ok) {
                  showNotice('ok', isAr ? 'تم توليد وتوقيع UBL 2.1 XML وتحديث QR' : 'UBL 2.1 XML signed & QR updated');
                } else {
                  showNotice('err', res.error || 'XML generation failed');
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-50"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>{isAr ? 'توليد XML وتوقيع' : 'Sign UBL XML'}</span>
            </button>

            <button
              type="button"
              disabled={!canSubmit || isZatcaBusy}
              onClick={async () => {
                const res = await submitInvoiceToZatca(selectedRow.sourceType, selectedRow.sourceId, {
                  simulateOffline: false,
                  submissionTypeOverride: effectiveSubType
                });
                if (res.ok) {
                  showNotice('ok', isAr ? `تم الإرسال بنجاح: ${res.record?.status}` : `Submitted: ${res.record?.status}`);
                } else {
                  showNotice('err', res.error || 'Submission failed');
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {effectiveSubType === 'standard'
                  ? isAr
                    ? 'اعتماد Fatoora (Clearance)'
                    : 'Clear on Fatoora'
                  : isAr
                  ? 'إبلاغ Fatoora (Reporting)'
                  : 'Report to Fatoora'}
              </span>
            </button>

            <button
              type="button"
              disabled={!canSubmit || isZatcaBusy}
              onClick={async () => {
                const res = await submitInvoiceToZatca(selectedRow.sourceType, selectedRow.sourceId, {
                  simulateOffline: true,
                  submissionTypeOverride: effectiveSubType
                });
                if (res.ok) {
                  showNotice('ok', isAr ? 'تمت محاكاة الاعتماد وتحديث رمز QR' : 'Sandbox clearance simulated');
                } else {
                  showNotice('err', res.error || 'Simulation failed');
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 text-xs font-semibold disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAr ? 'محاكاة الاعتماد' : 'Simulate'}</span>
            </button>
          </div>
        </div>

        {missingB2bBuyerInfo && (
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {isAr
                ? 'تنبيه: الفاتورة مصنفة كفاتورة ضريبية (B2B) لكن الرقم الضريبي للعميل غير مكتمل (15 رقم يبدأ وينتهي بـ 3). يمكنك استكماله من ملف العميل أو تحويل التصنيف إلى مبسطة (B2C).'
                : 'Warning: Standard B2B invoice requires a valid 15-digit buyer VAT number (3...3). Update client profile or switch to Simplified B2C.'}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left 2 cols: Chain Metadata, Validation & XML */}
          <div className="lg:col-span-2 space-y-5">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <span className="text-[11px] text-slate-500 block">{isAr ? 'المبلغ قبل الضريبة' : 'Subtotal'}</span>
                <span className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatCurrency(selectedRow.subtotal)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">{isAr ? 'ضريبة القيمة المضافة' : 'VAT Amount'}</span>
                <span className="text-sm font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                  {formatCurrency(selectedRow.vatAmount)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">{isAr ? 'الإجمالي النهائي' : 'Grand Total'}</span>
                <span className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatCurrency(selectedRow.grandTotal)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">{isAr ? 'البيئة' : 'Environment'}</span>
                <span className="text-xs font-mono font-bold uppercase text-slate-800 dark:text-slate-200">
                  {rec?.environment || rowZatcaConfig.environment}
                </span>
              </div>
            </div>

            {/* Cryptographic Chain Details */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {isAr ? 'سلسلة التوقيع والتتبع (PIH / ICV / Hash)' : 'Cryptographic Chain Metadata'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-[10px] text-slate-500 block">UUID</span>
                  <span className="font-mono text-[11px] break-all text-slate-800 dark:text-slate-200">
                    {rec?.uuid || (isAr ? 'يُولّد عند التوقيع' : 'Generated on signing')}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-[10px] text-slate-500 block">ICV (Invoice Counter)</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                    {rec ? `#${rec.icv}` : `#${(rowZatcaConfig.lastIcv || 0) + 1} (${isAr ? 'التالي' : 'Next'})`}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 sm:col-span-2">
                  <span className="text-[10px] text-slate-500 block">Invoice SHA-256 Hash</span>
                  <span className="font-mono text-[11px] break-all text-slate-800 dark:text-slate-200">
                    {rec?.invoiceHash || '—'}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 sm:col-span-2">
                  <span className="text-[10px] text-slate-500 block">Previous Invoice Hash (PIH)</span>
                  <span className="font-mono text-[11px] break-all text-slate-800 dark:text-slate-200">
                    {rec?.pih || rowZatcaConfig.lastPih}
                  </span>
                </div>
              </div>
            </div>

            {/* Validation Messages */}
            {((rec?.validationMessages && rec.validationMessages.length > 0) || rec?.errorMessage) && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  {isAr ? 'رسائل التحقق من هيئة الزكاة (ZATCA Validation)' : 'Fatoora Validation Messages'}
                </h3>
                {rec?.errorMessage && (
                  <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                    {rec.errorMessage}
                  </div>
                )}
                {(rec?.validationMessages || []).map((vm, i) => (
                  <div
                    key={i}
                    className={`p-3 rounded-lg border text-xs ${
                      vm.type === 'ERROR'
                        ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                        : vm.type === 'WARNING'
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                        : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    <div className="font-mono font-bold text-[11px]">
                      [{vm.type}] {vm.code} · {vm.category}
                    </div>
                    <div className="mt-0.5">{vm.message}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Signed UBL 2.1 XML Viewer */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  {isAr ? 'ملف UBL 2.1 XML الموقع رقمياً' : 'Signed UBL 2.1 XML Payload'}
                </h3>
                {activeXml && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyXml}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{isAr ? 'نسخ' : 'Copy'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadXml}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Download className="w-3 h-3" />
                      <span>{isAr ? 'تحميل XML' : 'Download XML'}</span>
                    </button>
                  </div>
                )}
              </div>

              {activeXml ? (
                <pre className="p-3 rounded-lg bg-slate-950 text-emerald-300 text-[11px] font-mono overflow-x-auto max-h-80 leading-relaxed">
                  {activeXml}
                </pre>
              ) : (
                <div className="p-6 text-center rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500">
                  {isAr
                    ? 'اضغط "توليد XML وتوقيع" أو "إرسال / محاكاة" لإنشاء ملف UBL 2.1 XML الكامل لهذه الفاتورة.'
                    : 'Click "Sign UBL XML" or Submit/Simulate to generate the complete UBL 2.1 XML.'}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Live Scannable QR & Decoded TLV Tags 1-9 */}
          <div className="space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col items-center text-center space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                <QrCode className="w-4 h-4 text-emerald-600" />
                <span>
                  {rec?.qrBase64
                    ? isAr
                      ? 'رمز QR المرحلة الثانية (Tags 1–9)'
                      : 'Phase 2 QR Code (Tags 1–9)'
                    : isAr
                    ? 'معاينة QR المرحلة الأولى (Tags 1–5)'
                    : 'Phase 1 TLV Preview (Tags 1–5)'}
                </span>
              </div>
              <div className="p-3 bg-white border border-slate-200 rounded-xl">
                <ZatcaQrImage value={activeQrBase64} size={176} />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'قابل للمسح المباشر عبر تطبيق Fatoora QR أو قارئات TLV المعتمدة.'
                  : 'Directly scannable with ZATCA Fatoora QR reader.'}
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                {isAr ? 'محتوى حقول TLV المشفرة' : 'Decoded TLV Payload Tags'}
              </h4>
              <div className="space-y-2">
                {decodedTags.map(t => (
                  <div
                    key={t.tag}
                    className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between text-[10px] font-semibold text-slate-500">
                      <span>{isAr ? t.labelAr : t.labelEn}</span>
                      <span className="font-mono">Tag {t.tag}</span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-800 dark:text-slate-200 break-all mt-0.5 line-clamp-2">
                      {t.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {notice && (
        <div
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold ${
            notice.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
          }`}
        >
          {notice.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Filters & Batch Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={isAr ? 'بحث برقم الفاتورة أو العميل أو UUID...' : 'Search invoice #, client, UUID...'}
              className="w-full ps-9 pe-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </div>

          <select
            value={sourceFilter}
            onChange={e => setSourceFilter(e.target.value as 'all' | 'sales_invoice' | 'pos_invoice')}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
          >
            <option value="all">{isAr ? 'كل المصادر (مبيعات + POS)' : 'All Sources'}</option>
            <option value="sales_invoice">{isAr ? 'فواتير المبيعات' : 'Sales Invoices'}</option>
            <option value="pos_invoice">{isAr ? 'فواتير نقاط البيع' : 'POS Receipts'}</option>
          </select>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
          >
            <option value="all">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
            <option value="not_sent">{isAr ? 'لم تُرسل بعد' : 'Not Sent'}</option>
            <option value="generated">{isAr ? 'XML جاهز' : 'XML Signed'}</option>
            <option value="approved">{isAr ? 'معتمدة / مُبلغ عنها' : 'Cleared / Reported'}</option>
            <option value="simulated">{isAr ? 'محاكاة ناجحة' : 'Simulated'}</option>
            <option value="failed">{isAr ? 'فاشلة' : 'Failed'}</option>
          </select>
        </div>

        {checkedKeys.size > 0 && canSubmit && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {isAr ? `المحدد: ${checkedKeys.size}` : `Selected: ${checkedKeys.size}`}
            </span>
            <button
              type="button"
              disabled={isZatcaBusy}
              onClick={() => void handleBatchSubmit(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isAr ? 'إرسال الدفعة لـ Fatoora' : 'Submit Batch Live'}</span>
            </button>
            <button
              type="button"
              disabled={isZatcaBusy}
              onClick={() => void handleBatchSubmit(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-semibold disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAr ? 'محاكاة الدفعة' : 'Simulate Batch'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Clean ERPNext-style Clickable DocType Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 text-[11px] font-bold text-slate-500 uppercase">
                <th className="py-3 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={filteredRows.length > 0 && checkedKeys.size === filteredRows.length}
                    onChange={toggleSelectAll}
                    className="rounded border-slate-300 text-emerald-600"
                  />
                </th>
                <th className="py-3 px-3 text-start">{isAr ? 'رقم الفاتورة' : 'Invoice #'}</th>
                {companyFilterId === 'all' && (
                  <th className="py-3 px-3 text-start">{isAr ? 'الشركة' : 'Company'}</th>
                )}
                <th className="py-3 px-3 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                <th className="py-3 px-3 text-start">{isAr ? 'العميل' : 'Customer'}</th>
                <th className="py-3 px-3 text-start">{isAr ? 'التصنيف' : 'Type'}</th>
                <th className="py-3 px-3 text-end">{isAr ? 'الضريبة' : 'VAT'}</th>
                <th className="py-3 px-3 text-end">{isAr ? 'الإجمالي' : 'Grand Total'}</th>
                <th className="py-3 px-3 text-start">{isAr ? 'حالة ZATCA' : 'ZATCA Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={companyFilterId === 'all' ? 9 : 8} className="py-12 text-center text-slate-500">
                    {isAr
                      ? 'لا توجد فواتير مطابقة للبحث. تُعرض هنا الفواتير المعتمدة وغير الملغاة من المبيعات ونقاط البيع.'
                      : 'No matching invoices found. Submitted Sales & POS invoices appear here.'}
                  </td>
                </tr>
              ) : (
                filteredRows.map(row => (
                  <tr
                    key={row.key}
                    onClick={() => setSelectedKey(row.key)}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                  >
                    <td
                      className="py-3 px-3 text-center"
                      onClick={e => {
                        e.stopPropagation();
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checkedKeys.has(row.key)}
                        onChange={() => toggleCheck(row.key)}
                        className="rounded border-slate-300 text-emerald-600"
                      />
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {row.invoiceNumber}
                      {row.isReturn && (
                        <span className="ms-1.5 text-[10px] font-sans text-rose-600">
                          ({isAr ? 'دائن 381' : '381'})
                        </span>
                      )}
                    </td>
                    {companyFilterId === 'all' && (
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                        {row.companyName}
                      </td>
                    )}
                    <td className="py-3 px-3 font-mono text-slate-600 dark:text-slate-300">
                      {row.issueDate}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900 dark:text-white">{row.partyName}</div>
                      {row.partyTaxNumber && (
                        <div className="text-[10px] font-mono text-slate-400">{row.partyTaxNumber}</div>
                      )}
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                      {row.defaultSubmissionType === 'standard' ? 'B2B Standard' : 'B2C Simplified'}
                    </td>
                    <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {formatCurrency(row.vatAmount)}
                    </td>
                    <td className="py-3 px-3 text-end font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                      {formatCurrency(row.grandTotal)}
                    </td>
                    <td className="py-3 px-3">{renderStatusBadge(row.status)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
