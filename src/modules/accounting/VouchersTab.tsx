import React, { useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { PaymentEntry } from './types';
import { VoucherPreset } from './ReceivablesTab';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';
import {
  Receipt,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Search,
  CheckCircle2,
  Clock,
  Ban,
  AlertCircle
} from 'lucide-react';

interface VouchersTabProps {
  onOpenPaymentModal: (preset: VoucherPreset) => void;
  onEditPayment: (payment: PaymentEntry) => void;
}

export const VouchersTab: React.FC<VouchersTabProps> = ({
  onOpenPaymentModal,
  onEditPayment
}) => {
  const {
    chartOfAccounts,
    paymentEntries,
    getPaymentMethodLabel,
    getExpenseCategoryLabel,
    deletePaymentEntry,
    settings,
    formatCurrency,
    hasPermission,
    language
  } = useErp();

  const isAr = language === 'ar';
  const canDeleteAccounting = hasPermission('accounting', 'delete');

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'receive' | 'pay' | 'transfer'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'confirmed' | 'draft' | 'cancelled'>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleteWarning, setDeleteWarning] = useState('');

  const voucherMetrics = useMemo(() => {
    const active = paymentEntries.filter(p => p.status !== 'draft' && p.status !== 'cancelled');
    const receipts = active.filter(p => p.type === 'receive');
    const payments = active.filter(p => p.type === 'pay');
    const transfers = active.filter(p => p.type === 'transfer');
    const drafts = paymentEntries.filter(p => p.status === 'draft');

    return {
      totalReceipts: receipts.reduce((s, p) => s + (p.amount || 0), 0),
      receiptsCount: receipts.length,
      totalPayments: payments.reduce((s, p) => s + (p.amount || 0), 0),
      paymentsCount: payments.length,
      totalTransfers: transfers.reduce((s, p) => s + (p.amount || 0), 0),
      transfersCount: transfers.length,
      draftsCount: drafts.length
    };
  }, [paymentEntries]);

  const filteredVouchers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return paymentEntries.filter(p => {
      if (typeFilter !== 'all' && p.type !== typeFilter) return false;
      const effStatus = p.status || 'confirmed';
      if (statusFilter !== 'all' && effStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        p.paymentNumber.toLowerCase().includes(q) ||
        p.partyName.toLowerCase().includes(q) ||
        (p.remarks || '').toLowerCase().includes(q) ||
        (p.referenceNumber || '').toLowerCase().includes(q)
      );
    });
  }, [paymentEntries, typeFilter, statusFilter, search]);

  const resolveAccountLabel = (id?: string) => {
    if (!id) return '—';
    const acc = chartOfAccounts.find(a => a.id === id || a.code === id);
    if (!acc) return id;
    return `${acc.code} - ${isAr ? acc.nameAr : acc.nameEn || acc.nameAr}`;
  };

  const handleDeleteSelected = () => {
    const idsToDelete = filteredVouchers.filter(p => selectedIds.has(p.id)).map(p => p.id);
    if (idsToDelete.length === 0) return;
    setDeleteWarning('');
    const deletedIds: string[] = [];
    let mustCancelCount = 0;
    let noPermCount = 0;
    idsToDelete.forEach(id => {
      const res = deletePaymentEntry(id);
      if (res.ok) deletedIds.push(id);
      else if (res.reason === 'must_cancel_first') mustCancelCount += 1;
      else if (res.reason === 'no_permission') noPermCount += 1;
    });
    const warnings: string[] = [];
    if (noPermCount > 0) {
      warnings.push(
        isAr ? 'ليست لديك صلاحية حذف السندات المالية.' : 'You do not have permission to delete vouchers.'
      );
    }
    if (mustCancelCount > 0) {
      warnings.push(
        isAr
          ? `تم تخطي حذف ${mustCancelCount} سند مؤكد — يجب إلغاء السند أولاً قبل حذفه.`
          : `Skipped ${mustCancelCount} confirmed voucher(s) — cancel vouchers before deleting.`
      );
    }
    if (warnings.length > 0) setDeleteWarning(warnings.join(' '));
    setSelectedIds(prev => {
      const next = new Set(prev);
      deletedIds.forEach(id => next.delete(id));
      return next;
    });
  };

  const handleExportVouchers = (format: 'excel' | 'pdf') => {
    const target = getExportRecords(filteredVouchers, selectedIds);
    const columns = [
      { header: isAr ? 'رقم السند' : 'Voucher #', key: 'paymentNumber' },
      { header: isAr ? 'النوع' : 'Type', key: 'type' },
      { header: isAr ? 'التاريخ' : 'Date', key: 'date' },
      { header: isAr ? 'الطرف / البيان' : 'Party', key: 'partyName' },
      { header: isAr ? 'الحساب' : 'Account', key: 'account' },
      { header: isAr ? 'طريقة السداد' : 'Method', key: 'mode' },
      { header: isAr ? 'المبلغ' : 'Amount', key: 'amount' },
      { header: isAr ? 'الحالة' : 'Status', key: 'status' }
    ];
    const rows = target.map(p => ({
      paymentNumber: p.paymentNumber,
      type:
        p.type === 'receive'
          ? isAr ? 'سند قبض' : 'Receipt'
          : p.type === 'transfer'
          ? isAr ? 'تحويل داخلي' : 'Transfer'
          : isAr ? 'سند صرف' : 'Payment',
      date: p.date,
      partyName: p.partyName,
      account:
        p.type === 'transfer'
          ? `${resolveAccountLabel(p.bankOrCashAccountId)} → ${resolveAccountLabel(p.targetBankOrCashAccountId)}`
          : resolveAccountLabel(p.bankOrCashAccountId),
      mode: getPaymentMethodLabel(p.modeOfPayment),
      amount: format === 'pdf' ? formatCurrency(p.amount) : p.amount,
      status:
        p.status === 'cancelled'
          ? isAr ? 'ملغي' : 'Cancelled'
          : p.status === 'draft'
          ? isAr ? 'مسودة' : 'Draft'
          : isAr ? 'مؤكد' : 'Confirmed'
    }));
    if (format === 'excel') {
      exportToExcel({
        fileName: isAr ? 'سجل_السندات' : 'vouchers_register',
        sheetName: isAr ? 'السندات' : 'Vouchers',
        columns,
        rows,
        isAr
      });
    } else {
      triggerPdfExport({
        title: isAr ? 'سجل سندات القبض والصرف والتحويلات' : 'Vouchers Register',
        companyName: isAr ? settings.name : settings.nameEn || settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber,
        isAr,
        columns,
        rows
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Vouchers KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'سندات القبض المؤكدة' : 'Confirmed Receipts'}</div>
          <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatCurrency(voucherMetrics.totalReceipts)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {voucherMetrics.receiptsCount} {isAr ? 'سند قبض' : 'receipt vouchers'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'سندات الصرف المؤكدة' : 'Confirmed Payments'}</div>
          <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400">
            {formatCurrency(voucherMetrics.totalPayments)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {voucherMetrics.paymentsCount} {isAr ? 'سند صرف' : 'payment vouchers'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'تحويلات داخلية' : 'Internal Transfers'}</div>
          <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
            {formatCurrency(voucherMetrics.totalTransfers)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {voucherMetrics.transfersCount} {isAr ? 'سند تحويل' : 'transfer vouchers'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'مسودات قيد الاعتماد' : 'Draft Vouchers'}</div>
          <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
            {voucherMetrics.draftsCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {isAr ? 'بانتظار الاعتماد' : 'awaiting confirmation'}
          </div>
        </div>
      </div>

      {/* Action Header */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Receipt className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {isAr ? 'سجل السندات المالية' : 'Vouchers Register'}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isAr
                ? 'إدارة سندات القبض وسندات الصرف وسندات النقل الداخلي بشكل مستقل'
                : 'Manage receipt, payment, and internal transfer vouchers'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenPaymentModal({ type: 'receive', partyType: 'client' })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <ArrowDownLeft className="w-3.5 h-3.5" />
            <span>{isAr ? '+ سند قبض' : '+ Receipt Voucher'}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenPaymentModal({ type: 'pay', partyType: 'supplier' })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>{isAr ? '+ سند صرف' : '+ Payment Voucher'}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenPaymentModal({ type: 'transfer', partyType: 'other' })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>{isAr ? '+ نقل داخلي' : '+ Internal Transfer'}</span>
          </button>
        </div>
      </div>

      {/* Filters & Table */}
      <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={isAr ? 'بحث برقم السند أو الطرف أو البيان...' : 'Search voucher #, party, remarks...'}
                className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg text-xs">
              {[
                { id: 'all' as const, label: isAr ? 'الكل' : 'All' },
                { id: 'receive' as const, label: isAr ? 'قبض' : 'Receipts' },
                { id: 'pay' as const, label: isAr ? 'صرف' : 'Payments' },
                { id: 'transfer' as const, label: isAr ? 'تحويل' : 'Transfers' }
              ].map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTypeFilter(f.id)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
                    typeFilter === f.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as 'all' | 'confirmed' | 'draft' | 'cancelled')}
              className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
            >
              <option value="all">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
              <option value="confirmed">{isAr ? 'مؤكد' : 'Confirmed'}</option>
              <option value="draft">{isAr ? 'مسودة' : 'Draft'}</option>
              <option value="cancelled">{isAr ? 'ملغي' : 'Cancelled'}</option>
            </select>
          </div>

          <SelectionExportBar
            selectedCount={selectedIds.size}
            totalCount={filteredVouchers.length}
            onToggleSelectAll={() => {
              const allSelected =
                filteredVouchers.length > 0 && filteredVouchers.every(p => selectedIds.has(p.id));
              setSelectedIds(allSelected ? new Set() : new Set(filteredVouchers.map(p => p.id)));
            }}
            onExportExcel={() => handleExportVouchers('excel')}
            onExportPdf={() => handleExportVouchers('pdf')}
            onDeleteSelected={canDeleteAccounting && selectedIds.size > 0 ? handleDeleteSelected : undefined}
            onClearSelection={() => setSelectedIds(new Set())}
            isAr={isAr}
          />
        </div>

        {deleteWarning && (
          <div className="flex items-center gap-2 px-3 py-2 text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-lg">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{deleteWarning}</span>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={filteredVouchers.length > 0 && filteredVouchers.every(p => selectedIds.has(p.id))}
                    onChange={() => {
                      const allSelected =
                        filteredVouchers.length > 0 && filteredVouchers.every(p => selectedIds.has(p.id));
                      setSelectedIds(allSelected ? new Set() : new Set(filteredVouchers.map(p => p.id)));
                    }}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                </th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'رقم السند' : 'Voucher #'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'النوع' : 'Type'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'التاريخ' : 'Date'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الطرف / الحساب' : 'Party / Account'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'طريقة السداد' : 'Method'}</th>
                <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المبلغ' : 'Amount'}</th>
                <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'البيان' : 'Remarks'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filteredVouchers.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400">
                    {isAr ? 'لا توجد سندات مطابقة.' : 'No matching vouchers found.'}
                  </td>
                </tr>
              ) : (
                filteredVouchers.map(payment => {
                  const isDraft = payment.status === 'draft';
                  const isSelected = selectedIds.has(payment.id);
                  return (
                    <tr
                      key={payment.id}
                      onClick={() => onEditPayment(payment)}
                      className={`cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${
                        isSelected ? 'bg-indigo-50/40 dark:bg-indigo-950/25' : ''
                      }`}
                    >
                      <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() =>
                            setSelectedIds(prev => {
                              const next = new Set(prev);
                              if (next.has(payment.id)) next.delete(payment.id);
                              else next.add(payment.id);
                              return next;
                            })
                          }
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-3 font-mono font-semibold text-slate-900 dark:text-white">
                        {payment.paymentNumber}
                      </td>
                      <td className="py-3 px-3">
                        {payment.type === 'receive' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
                            <ArrowDownLeft className="w-3 h-3" />
                            <span>{isAr ? 'سند قبض' : 'Receipt'}</span>
                          </span>
                        ) : payment.type === 'transfer' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded">
                            <ArrowLeftRight className="w-3 h-3" />
                            <span>{isAr ? 'نقل داخلي' : 'Transfer'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded">
                            <ArrowUpRight className="w-3 h-3" />
                            <span>{isAr ? 'سند صرف' : 'Payment'}</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-300 tabular-nums">{payment.date}</td>
                      <td className="py-3 px-3 font-medium text-slate-900 dark:text-white">
                        <div>{payment.partyName}</div>
                        {payment.type === 'transfer' ? (
                          <div className="text-[10px] text-indigo-600 dark:text-indigo-400 mt-0.5">
                            {resolveAccountLabel(payment.bankOrCashAccountId)} → {resolveAccountLabel(payment.targetBankOrCashAccountId)}
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5">
                            <span>{resolveAccountLabel(payment.bankOrCashAccountId)}</span>
                            {payment.category && (
                              <span className="px-1.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                {getExpenseCategoryLabel(payment.category)}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                        {getPaymentMethodLabel(payment.modeOfPayment)}
                      </td>
                      <td className="py-3 px-3 text-end font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                        {formatCurrency(payment.amount)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        {payment.status === 'cancelled' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded">
                            <Ban className="w-3 h-3" />
                            <span>{isAr ? 'ملغي' : 'Cancelled'}</span>
                          </span>
                        ) : isDraft ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded">
                            <Clock className="w-3 h-3" />
                            <span>{isAr ? 'مسودة' : 'Draft'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{isAr ? 'مؤكد' : 'Confirmed'}</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-500 dark:text-slate-400 text-[11px] max-w-[180px] truncate">
                        {payment.remarks || '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
