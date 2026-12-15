import React, { useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { ZatcaLogEntry } from '../../types/erp';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ScrollText,
  Sparkles,
  Trash2,
  XCircle
} from 'lucide-react';

interface ZatcaLogsTabProps {
  companyFilterId?: string;
}

export const ZatcaLogsTab: React.FC<ZatcaLogsTabProps> = ({ companyFilterId = 'all' }) => {
  const { language, allowedCompanies, allZatcaLogs, clearZatcaLogs, hasPermission } = useErp();
  const isAr = language === 'ar';
  const canDelete = hasPermission('zatca', 'delete') || hasPermission('zatca', 'settings');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'success' | 'simulated' | 'error'>('all');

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

  const scopedLogs = useMemo(() => {
    return allZatcaLogs.filter(l => {
      const cid = l.companyId || 'comp-1';
      return companyFilterId === 'all' ? allowedCompanyIds.has(cid) : cid === companyFilterId;
    });
  }, [allZatcaLogs, companyFilterId, allowedCompanyIds]);

  const filtered = useMemo(() => {
    return scopedLogs.filter(l => statusFilter === 'all' || l.status === statusFilter);
  }, [scopedLogs, statusFilter]);

  const selectedLog: ZatcaLogEntry | null = useMemo(
    () => (selectedId ? scopedLogs.find(l => l.id === selectedId) || null : null),
    [scopedLogs, selectedId]
  );

  const actionLabel = (action: ZatcaLogEntry['action']) => {
    const map: Record<ZatcaLogEntry['action'], { ar: string; en: string }> = {
      generate_csr: { ar: 'توليد شهادة CSR', en: 'Generate CSR' },
      compliance_csid: { ar: 'شهادة الامتثال (CCSID)', en: 'Compliance CSID' },
      compliance_check: { ar: 'فحص التوافق', en: 'Compliance Check' },
      production_csid: { ar: 'شهادة الإنتاج (PCSID)', en: 'Production CSID' },
      generate_xml: { ar: 'توليد وتوقيع XML', en: 'Sign UBL XML' },
      clear_invoice: { ar: 'اعتماد فاتورة (B2B Clearance)', en: 'Clearance (B2B)' },
      report_invoice: { ar: 'إبلاغ فاتورة (B2C Reporting)', en: 'Reporting (B2C)' },
      clearance: { ar: 'اعتماد فاتورة (B2B Clearance)', en: 'Clearance (B2B)' },
      reporting: { ar: 'إبلاغ فاتورة (B2C Reporting)', en: 'Reporting (B2C)' },
      save_credentials: { ar: 'حفظ مفاتيح الخزنة', en: 'Save Vault Secrets' }
    };
    const item = map[action];
    return item ? (isAr ? item.ar : item.en) : action;
  };

  if (selectedLog) {
    return (
      <div className="space-y-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {isAr ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
              <span>{isAr ? 'العودة للسجل' : 'Back to Logs'}</span>
            </button>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {actionLabel(selectedLog.action)}
                {selectedLog.invoiceNumber ? ` · ${selectedLog.invoiceNumber}` : ''}
              </h2>
              <p className="text-[11px] font-mono text-slate-500">
                {new Date(selectedLog.createdAt).toLocaleString()} · {selectedLog.environment.toUpperCase()}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
              <span className="text-[10px] text-slate-500 block">Status</span>
              <span className="font-mono font-bold uppercase text-slate-900 dark:text-white">
                {selectedLog.status} {selectedLog.httpStatus ? `(HTTP ${selectedLog.httpStatus})` : ''}
              </span>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 sm:col-span-2">
              <span className="text-[10px] text-slate-500 block">Endpoint</span>
              <span className="font-mono text-[11px] break-all text-slate-800 dark:text-slate-200">
                {selectedLog.endpoint || '—'}
              </span>
            </div>
          </div>

          {selectedLog.responseSummary && (
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
              <span className="text-[10px] text-slate-500 block mb-1">Summary</span>
              <p className="font-semibold text-slate-900 dark:text-white">{selectedLog.responseSummary}</p>
            </div>
          )}

          {selectedLog.errorMessage && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300">
              {selectedLog.errorMessage}
            </div>
          )}

          {selectedLog.validationMessages && selectedLog.validationMessages.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-bold text-slate-800 dark:text-slate-200">Validation Messages</h3>
              {selectedLog.validationMessages.map((vm, idx) => (
                <div key={idx} className="p-2.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40">
                  <span className="font-mono font-bold">[{vm.type}] {vm.code}:</span> {vm.message}
                </div>
              ))}
            </div>
          )}

          {selectedLog.rawResponse && (
            <div>
              <h3 className="font-bold text-slate-800 dark:text-slate-200 mb-1.5">Fatoora Raw Payload</h3>
              <pre className="p-3 rounded-lg bg-slate-950 text-slate-200 font-mono text-[11px] overflow-x-auto max-h-80">
                {selectedLog.rawResponse}
              </pre>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ScrollText className="w-4 h-4 text-slate-500" />
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as 'all' | 'success' | 'simulated' | 'error')}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
          >
            <option value="all">{isAr ? 'كل العمليات' : 'All Logs'}</option>
            <option value="success">{isAr ? 'ناجحة' : 'Success'}</option>
            <option value="simulated">{isAr ? 'محاكاة' : 'Simulated'}</option>
            <option value="error">{isAr ? 'أخطاء' : 'Errors'}</option>
          </select>
        </div>

        {canDelete && scopedLogs.length > 0 && (
          <button
            type="button"
            onClick={() => clearZatcaLogs(companyFilterId)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{isAr ? 'مسح السجل' : 'Clear Logs'}</span>
          </button>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 text-[11px] font-bold text-slate-500 uppercase">
                <th className="py-3 px-4 text-start">{isAr ? 'العملية' : 'Action'}</th>
                {companyFilterId === 'all' && (
                  <th className="py-3 px-4 text-start">{isAr ? 'الشركة' : 'Company'}</th>
                )}
                <th className="py-3 px-4 text-start">{isAr ? 'المرجع / الفاتورة' : 'Reference'}</th>
                <th className="py-3 px-4 text-start">{isAr ? 'البيئة' : 'Env'}</th>
                <th className="py-3 px-4 text-start">HTTP</th>
                <th className="py-3 px-4 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                <th className="py-3 px-4 text-start">{isAr ? 'الملخص' : 'Summary'}</th>
                <th className="py-3 px-4 text-end">{isAr ? 'الوقت' : 'Timestamp'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={companyFilterId === 'all' ? 8 : 7} className="py-12 text-center text-slate-500">
                    {isAr ? 'لا توجد سجلات عمليات ZATCA حتى الآن.' : 'No ZATCA Fatoora logs recorded yet.'}
                  </td>
                </tr>
              ) : (
                filtered.map(log => (
                  <tr
                    key={log.id}
                    onClick={() => setSelectedId(log.id)}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                      {actionLabel(log.action)}
                    </td>
                    {companyFilterId === 'all' && (
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {companyNameMap.get(log.companyId || 'comp-1') || log.companyId}
                      </td>
                    )}
                    <td className="py-3 px-4 font-mono text-indigo-600 dark:text-indigo-400">
                      {log.invoiceNumber || '—'}
                    </td>
                    <td className="py-3 px-4 font-mono uppercase text-[11px] text-slate-600 dark:text-slate-300">
                      {log.environment}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300">
                      {log.httpStatus || '—'}
                    </td>
                    <td className="py-3 px-4">
                      {log.status === 'success' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {isAr ? 'نجاح' : 'Success'}
                        </span>
                      ) : log.status === 'simulated' ? (
                        <span className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-400 font-semibold">
                          <Sparkles className="w-3.5 h-3.5" />
                          {isAr ? 'محاكاة' : 'Simulated'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-400 font-semibold">
                          <XCircle className="w-3.5 h-3.5" />
                          {isAr ? 'خطأ' : 'Error'}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 max-w-xs truncate">
                      {log.errorMessage || log.responseSummary || '—'}
                    </td>
                    <td className="py-3 px-4 text-end font-mono text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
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
