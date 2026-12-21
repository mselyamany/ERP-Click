import React, { useMemo, useState, useEffect } from 'react';
import { useErp } from '../../context/ErpContext';
import { PaymentEntry } from './types';
import { VoucherPreset } from './ReceivablesTab';
import { TreasuryStatementView } from './TreasuryStatementView';
import { PaymentMethodsManager } from '../../components/Common/PaymentMethodsManager';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';
import {
  Vault,
  ArrowLeftRight,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Search,
  CheckCircle2,
  Clock,
  Ban,
  Landmark,
  AlertCircle,
  FileText
} from 'lucide-react';

interface TreasuryTabProps {
  initialSection?: 'movements' | 'statement' | 'payment_methods';
  onOpenPaymentModal: (preset: VoucherPreset) => void;
  onEditPayment: (payment: PaymentEntry) => void;
}

export const TreasuryTab: React.FC<TreasuryTabProps> = ({
  initialSection = 'movements',
  onOpenPaymentModal,
  onEditPayment
}) => {
  const {
    chartOfAccounts,
    paymentEntries,
    paymentMethods,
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

  const [section, setSection] = useState<'movements' | 'statement' | 'payment_methods'>(initialSection);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'receive' | 'pay' | 'transfer'>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleteWarning, setDeleteWarning] = useState('');

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  // Only Cash & Bank accounts belong in Treasury (Custody 1160 has its own separate module)
  const treasuryAccounts = useMemo(
    () =>
      chartOfAccounts.filter(
        a =>
          !a.isGroup &&
          a.rootType === 'Asset' &&
          a.code !== '1130' &&
          a.code !== '1140' &&
          a.code !== '1150' &&
          a.code !== '1160' &&
          !a.code.startsWith('12')
      ),
    [chartOfAccounts]
  );

  const selectedTreasuryAccount = useMemo(
    () => treasuryAccounts.find(a => a.id === selectedAccountId) || null,
    [treasuryAccounts, selectedAccountId]
  );

  const totalCashAndBanks = useMemo(
    () => treasuryAccounts.reduce((s, a) => s + (a.balance || 0), 0),
    [treasuryAccounts]
  );

  const filteredMovements = useMemo(() => {
    const q = search.trim().toLowerCase();
    return paymentEntries.filter(p => {
      if (
        selectedAccountId !== 'all' &&
        p.bankOrCashAccountId !== selectedAccountId &&
        p.targetBankOrCashAccountId !== selectedAccountId
      ) {
        return false;
      }
      if (typeFilter !== 'all' && p.type !== typeFilter) return false;
      if (!q) return true;
      return (
        p.paymentNumber.toLowerCase().includes(q) ||
        p.partyName.toLowerCase().includes(q) ||
        (p.remarks && p.remarks.toLowerCase().includes(q))
      );
    });
  }, [paymentEntries, selectedAccountId, typeFilter, search]);

  const resolveAccountLabel = (id?: string) => {
    if (!id) return '—';
    const acc = chartOfAccounts.find(a => a.id === id || a.code === id);
    if (!acc) return id;
    return `${acc.code} - ${isAr ? acc.nameAr : acc.nameEn || acc.nameAr}`;
  };

  const handleDeleteSelected = () => {
    const idsToDelete = filteredMovements.filter(p => selectedIds.has(p.id)).map(p => p.id);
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

  const handleExportMovements = (format: 'excel' | 'pdf') => {
    const target = getExportRecords(filteredMovements, selectedIds);
    const columns = [
      { header: isAr ? 'رقم الحركة' : 'Voucher #', key: 'paymentNumber' },
      { header: isAr ? 'النوع' : 'Type', key: 'type' },
      { header: isAr ? 'التاريخ' : 'Date', key: 'date' },
      { header: isAr ? 'الطرف / الوصف' : 'Party / Description', key: 'partyName' },
      { header: isAr ? 'الحساب' : 'Account', key: 'account' },
      { header: isAr ? 'طريقة السداد' : 'Method', key: 'mode' },
      { header: isAr ? 'المبلغ' : 'Amount', key: 'amount' },
      { header: isAr ? 'الحالة' : 'Status', key: 'status' }
    ];
    const rows = target.map(p => ({
      paymentNumber: p.paymentNumber,
      type:
        p.type === 'receive'
          ? isAr ? 'قبض' : 'Receipt'
          : p.type === 'transfer'
          ? isAr ? 'تحويل داخلي' : 'Transfer'
          : isAr ? 'صرف' : 'Payment',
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
        fileName: isAr ? 'حركات_الخزنة' : 'treasury_movements',
        sheetName: isAr ? 'الخزنة' : 'Treasury',
        columns,
        rows,
        isAr
      });
    } else {
      triggerPdfExport({
        title: isAr ? 'تقرير حركات الخزنة والبنوك' : 'Treasury Movements Report',
        companyName: isAr ? settings.name : settings.nameEn || settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber,
        isAr,
        columns,
        rows
      });
    }
  };

  const presetCashAccountId = selectedAccountId !== 'all' ? selectedAccountId : undefined;

  return (
    <div className="space-y-4">
      {/* Selectable Cashboxes & Banks Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setSelectedAccountId('all')}
          className={`text-start p-4 rounded-xl border flex flex-col justify-between transition-all ${
            selectedAccountId === 'all'
              ? 'bg-indigo-50/90 dark:bg-indigo-950/40 border-indigo-500 ring-2 ring-indigo-500/20'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
          }`}
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              {isAr ? 'كل الخزائن والبنوك' : 'All Cash & Banks'}
            </span>
            <Wallet className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatCurrency(totalCashAndBanks)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {treasuryAccounts.length} {isAr ? 'حساب نشط — اضغط للتصفية' : 'active accounts — click to filter'}
          </div>
        </button>

        {treasuryAccounts.map(acc => {
          const isSelected = selectedAccountId === acc.id;
          return (
            <button
              key={acc.id}
              type="button"
              onClick={() => setSelectedAccountId(isSelected ? 'all' : acc.id)}
              className={`text-start p-4 rounded-xl border flex flex-col justify-between transition-all ${
                isSelected
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500 ring-2 ring-emerald-500/20'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {acc.code}
                </span>
                <div className="flex items-center gap-1.5">
                  {isSelected && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                      {isAr ? 'محدد' : 'Selected'}
                    </span>
                  )}
                  {acc.code === '1120' ? (
                    <Landmark className="w-4 h-4 text-indigo-500" />
                  ) : (
                    <Vault className="w-4 h-4 text-emerald-500" />
                  )}
                </div>
              </div>
              <div className="mt-2 w-full">
                <div className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
                  {isAr ? acc.nameAr : acc.nameEn || acc.nameAr}
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatCurrency(acc.balance)}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Treasury Navigation & Quick Actions */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'movements' as const, label: isAr ? 'حركات الخزنة' : 'Treasury Movements', icon: Vault, count: filteredMovements.length },
            { id: 'statement' as const, label: isAr ? 'كشف حساب الخزنة' : 'Treasury Statement', icon: FileText },
            { id: 'payment_methods' as const, label: isAr ? 'طرق السداد والحسابات' : 'Payment Methods', icon: Wallet, count: paymentMethods.length }
          ].map(tab => {
            const Icon = tab.icon;
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedTreasuryAccount && (
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              {isAr ? 'الخزنة النشطة:' : 'Active:'} {isAr ? selectedTreasuryAccount.nameAr : selectedTreasuryAccount.nameEn || selectedTreasuryAccount.nameAr}
            </span>
          )}
          <button
            type="button"
            onClick={() =>
              onOpenPaymentModal({
                type: 'receive',
                partyType: 'client',
                bankOrCashAccountId: presetCashAccountId
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <ArrowDownLeft className="w-3.5 h-3.5" />
            <span>{isAr ? 'سند قبض' : 'Receipt Voucher'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onOpenPaymentModal({
                type: 'pay',
                partyType: 'supplier',
                bankOrCashAccountId: presetCashAccountId
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>{isAr ? 'سند صرف' : 'Payment Voucher'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onOpenPaymentModal({
                type: 'transfer',
                partyType: 'other',
                bankOrCashAccountId: presetCashAccountId
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>{isAr ? 'نقل داخلي' : 'Internal Transfer'}</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: TREASURY MOVEMENTS */}
      {section === 'movements' && (
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
              <div className="relative flex-1 max-w-sm">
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
                  { id: 'pay' as const, label: isAr ? 'صرف ومصروفات' : 'Payments' },
                  { id: 'transfer' as const, label: isAr ? 'نقل داخلي' : 'Transfers' }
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
            </div>

            <SelectionExportBar
              selectedCount={selectedIds.size}
              totalCount={filteredMovements.length}
              onToggleSelectAll={() => {
                const allSelected =
                  filteredMovements.length > 0 && filteredMovements.every(p => selectedIds.has(p.id));
                if (allSelected) setSelectedIds(new Set());
                else setSelectedIds(new Set(filteredMovements.map(p => p.id)));
              }}
              onExportExcel={() => handleExportMovements('excel')}
              onExportPdf={() => handleExportMovements('pdf')}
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
                      checked={filteredMovements.length > 0 && filteredMovements.every(p => selectedIds.has(p.id))}
                      onChange={() => {
                        const allSelected =
                          filteredMovements.length > 0 && filteredMovements.every(p => selectedIds.has(p.id));
                        setSelectedIds(allSelected ? new Set() : new Set(filteredMovements.map(p => p.id)));
                      }}
                      className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'رقم السند' : 'Voucher #'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'العملية' : 'Operation'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'التاريخ' : 'Date'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الطرف / الحسابات' : 'Party / Accounts'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'طريقة السداد' : 'Method'}</th>
                  <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المبلغ' : 'Amount'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'البيان' : 'Remarks'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredMovements.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-400">
                      {isAr ? 'لا توجد حركات خزنة مطابقة.' : 'No matching treasury movements.'}
                    </td>
                  </tr>
                ) : (
                  filteredMovements.map(payment => {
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
      )}

      {/* SECTION 2: SIMPLIFIED TREASURY STATEMENT (كشف حساب الخزنة المبسط) */}
      {section === 'statement' && (
        <TreasuryStatementView
          treasuryAccounts={treasuryAccounts}
          selectedAccountId={selectedAccountId}
          onSelectAccountId={setSelectedAccountId}
          onEditPayment={onEditPayment}
        />
      )}

      {/* SECTION 3: PAYMENT METHODS */}
      {section === 'payment_methods' && <PaymentMethodsManager />}
    </div>
  );
};
