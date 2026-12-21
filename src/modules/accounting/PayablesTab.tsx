import React, { useMemo, useState, useEffect } from 'react';
import { useErp } from '../../context/ErpContext';
import { Supplier } from '../../types/erp';
import { PaymentEntry } from './types';
import { VoucherPreset } from './ReceivablesTab';
import { GeneralLedgerTab } from './GeneralLedgerTab';
import { SupplierRecordModal } from '../../components/Purchases/SupplierRecordModal';
import { PartyStatementModal } from '../../components/Common/PartyStatementModal';
import {
  Truck,
  Receipt,
  FileText,
  Search,
  Plus,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Ban,
  ArrowUpRight,
  ShoppingBag,
  ExternalLink
} from 'lucide-react';

interface PayablesTabProps {
  initialSection?: 'balances' | 'bills' | 'vouchers' | 'statement';
  onOpenPaymentModal: (preset: VoucherPreset) => void;
  onEditPayment: (payment: PaymentEntry) => void;
}

export const PayablesTab: React.FC<PayablesTabProps> = ({
  initialSection = 'balances',
  onOpenPaymentModal,
  onEditPayment
}) => {
  const {
    suppliers,
    purchaseInvoices,
    paymentEntries,
    getPaymentMethodLabel,
    openPurchaseInvoiceModal,
    setActiveTab,
    setBuyingSubTab,
    formatCurrency,
    language
  } = useErp();

  const isAr = language === 'ar';

  const [section, setSection] = useState<'balances' | 'bills' | 'vouchers' | 'statement'>(initialSection);
  const [search, setSearch] = useState('');
  const [balanceFilter, setBalanceFilter] = useState<'all' | 'due' | 'overdue'>('all');
  const [billStatusFilter, setBillStatusFilter] = useState<'all' | 'open' | 'overdue' | 'paid' | 'draft'>('all');
  const [statementSupplierId, setStatementSupplierId] = useState<string>('');
  const [popupStatementSupplier, setPopupStatementSupplier] = useState<Supplier | null>(null);
  const [modalSupplier, setModalSupplier] = useState<Supplier | null>(null);
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);

  useEffect(() => {
    setSection(initialSection);
    setIsSupplierModalOpen(false);
    setPopupStatementSupplier(null);
  }, [initialSection]);

  const todayIso = new Date().toISOString().split('T')[0];

  const openSupplierWindow = (supplierId?: string, supplierName?: string) => {
    const needle = (supplierName || '').trim().toLowerCase();
    const found =
      (supplierId ? suppliers.find(s => s.id === supplierId) : undefined) ||
      (needle
        ? suppliers.find(
            s =>
              s.name.trim().toLowerCase() === needle ||
              (s.companyName || '').trim().toLowerCase() === needle
          )
        : undefined);
    if (!found) return;
    setModalSupplier(found);
    setIsSupplierModalOpen(true);
  };

  const supplierMetrics = useMemo(() => {
    const bills = purchaseInvoices.filter(
      b => (b.docType || 'purchase_invoice') === 'purchase_invoice'
    );
    const openBills = bills.filter(
      b => b.status !== 'draft' && b.status !== 'cancelled' && b.grandTotal - b.amountPaid > 0.01
    );
    const overdueBills = openBills.filter(b => b.dueDate && b.dueDate < todayIso);
    const openCountBySup: Record<string, number> = {};
    const overdueCountBySup: Record<string, number> = {};
    openBills.forEach(b => {
      if (b.supplierId) {
        openCountBySup[b.supplierId] = (openCountBySup[b.supplierId] || 0) + 1;
        if (b.dueDate && b.dueDate < todayIso) {
          overdueCountBySup[b.supplierId] = (overdueCountBySup[b.supplierId] || 0) + 1;
        }
      }
    });

    const totalPayables = suppliers.reduce((s, sup) => s + Math.max(0, sup.balanceDue || 0), 0);
    const overduePayables = overdueBills.reduce(
      (s, b) => s + Math.max(0, b.grandTotal - b.amountPaid),
      0
    );
    const supplierVouchers = paymentEntries.filter(p => p.partyType === 'supplier');
    const totalPaidToSuppliers = supplierVouchers
      .filter(p => p.type === 'pay' && p.status !== 'draft' && p.status !== 'cancelled')
      .reduce((s, p) => s + (p.amount || 0), 0);
    const dueSuppliersCount = suppliers.filter(sup => (sup.balanceDue || 0) > 0.01).length;

    return {
      bills,
      openBills,
      overdueBills,
      openCountBySup,
      overdueCountBySup,
      totalPayables,
      overduePayables,
      supplierVouchers,
      totalPaidToSuppliers,
      dueSuppliersCount
    };
  }, [suppliers, purchaseInvoices, paymentEntries, todayIso]);


  const filteredSuppliers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return suppliers
      .filter(s => {
        if (balanceFilter === 'due' && (s.balanceDue || 0) <= 0.01) return false;
        if (balanceFilter === 'overdue' && !(supplierMetrics.overdueCountBySup[s.id] > 0)) return false;
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          (s.companyName || '').toLowerCase().includes(q) ||
          (s.phone || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.balanceDue || 0) - (a.balanceDue || 0));
  }, [suppliers, search, balanceFilter, supplierMetrics.overdueCountBySup]);

  const filteredBills = useMemo(() => {
    const q = search.trim().toLowerCase();
    return supplierMetrics.bills.filter(b => {
      const rem = b.grandTotal - b.amountPaid;
      const isOverdue =
        b.status !== 'draft' &&
        b.status !== 'cancelled' &&
        rem > 0.01 &&
        Boolean(b.dueDate && b.dueDate < todayIso);
      if (billStatusFilter === 'open') {
        if (b.status === 'draft' || b.status === 'cancelled' || rem <= 0.01) return false;
      } else if (billStatusFilter === 'overdue') {
        if (!isOverdue) return false;
      } else if (billStatusFilter === 'paid') {
        if (b.status === 'draft' || b.status === 'cancelled' || rem > 0.01) return false;
      } else if (billStatusFilter === 'draft') {
        if (b.status !== 'draft') return false;
      }
      if (!q) return true;
      return (
        b.billNumber.toLowerCase().includes(q) ||
        b.supplierName.toLowerCase().includes(q)
      );
    });
  }, [supplierMetrics.bills, billStatusFilter, search, todayIso]);

  const filteredSupplierVouchers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return supplierMetrics.supplierVouchers.filter(p => {
      if (!q) return true;
      return (
        p.paymentNumber.toLowerCase().includes(q) ||
        p.partyName.toLowerCase().includes(q) ||
        (p.remarks || '').toLowerCase().includes(q)
      );
    });
  }, [supplierMetrics.supplierVouchers, search]);

  return (
    <div className="space-y-4">
      {/* Header & Section Tabs */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'balances' as const, label: isAr ? 'الموردين وأرصدة الدائنة' : 'Suppliers & Balances', icon: Truck, count: suppliers.length },
            { id: 'bills' as const, label: isAr ? 'فواتير المشتريات' : 'Purchase Bills', icon: ShoppingBag, count: supplierMetrics.bills.length },
            { id: 'vouchers' as const, label: isAr ? 'سندات الصرف' : 'Supplier Payments', icon: Receipt, count: supplierMetrics.supplierVouchers.length },
            { id: 'statement' as const, label: isAr ? 'كشف حساب مورد' : 'Supplier Statement', icon: FileText }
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

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {section === 'bills' && (
            <button
              type="button"
              onClick={() => {
                setBuyingSubTab('invoices');
                setActiveTab('buying');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{isAr ? 'شاشة المشتريات' : 'Open Buying Module'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenPaymentModal({ type: 'pay', partyType: 'supplier' })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? 'تسليم مورد (سند صرف)' : 'Pay Supplier'}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
          {section !== 'statement' && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                <div className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'إجمالي الذمم الدائنة' : 'Total Payables'}</div>
                <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatCurrency(supplierMetrics.totalPayables)}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {supplierMetrics.dueSuppliersCount} {isAr ? 'مورد له رصيد مستحق' : 'suppliers with balance'}
                </div>
              </div>

              <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                <div className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'فواتير شراء متأخرة' : 'Overdue Bills'}</div>
                <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400">
                  {formatCurrency(supplierMetrics.overduePayables)}
                </div>
                <div className="text-[11px] text-rose-500 dark:text-rose-400 mt-1">
                  {supplierMetrics.overdueBills.length} {isAr ? 'فاتورة مستحقة السداد' : 'overdue purchase bills'}
                </div>
              </div>

              <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                <div className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'إجمالي المسدد للموردين' : 'Paid to Suppliers'}</div>
                <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(supplierMetrics.totalPaidToSuppliers)}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {supplierMetrics.supplierVouchers.length} {isAr ? 'سند صرف مسجل' : 'payment vouchers'}
                </div>
              </div>

              <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                <div className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'فواتير شراء مفتوحة' : 'Open Bills'}</div>
                <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                  {supplierMetrics.openBills.length}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {isAr ? 'بانتظار السداد للموردين' : 'awaiting settlement'}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 1: SUPPLIER BALANCES & OPEN BILLS */}
          {section === 'balances' && (
            <div className="space-y-4">
              <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                    <input
                      type="text"
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      placeholder={isAr ? 'ابحث باسم المورد أو الشركة أو الهاتف...' : 'Search supplier name, company, or phone...'}
                      className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg text-xs">
                    {[
                      { id: 'all' as const, label: isAr ? 'الكل' : 'All' },
                      { id: 'due' as const, label: isAr ? 'له رصيد مستحق' : 'With Balance' },
                      { id: 'overdue' as const, label: isAr ? 'مستحق متأخر' : 'Overdue' }
                    ].map(f => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setBalanceFilter(f.id)}
                        className={`px-3 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
                          balanceFilter === f.id
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-start">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                        <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'المورد (اضغط لفتح نافذة المورد)' : 'Supplier (Click to open)'}</th>
                        <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'إجمالي المشتريات' : 'Total Purchased'}</th>
                        <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المسدد' : 'Paid'}</th>
                        <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المستحق للمورد (له)' : 'Balance Due'}</th>
                        <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'فواتير مفتوحة' : 'Open Bills'}</th>
                        <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'إجراءات' : 'Actions'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                      {filteredSuppliers.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-slate-400">
                            {isAr ? 'لا توجد حسابات موردين مطابقة للبحث.' : 'No matching supplier accounts.'}
                          </td>
                        </tr>
                      ) : (
                        filteredSuppliers.map(sup => {
                          const openCount = supplierMetrics.openCountBySup[sup.id] || 0;
                          const overdueCount = supplierMetrics.overdueCountBySup[sup.id] || 0;
                          const due = sup.balanceDue || 0;
                          return (
                            <tr
                              key={sup.id}
                              onClick={() => openSupplierWindow(sup.id, sup.name)}
                              className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                            >
                              <td className="py-3 px-3">
                                <div className="font-semibold text-indigo-700 dark:text-indigo-300 hover:underline">
                                  {sup.name}
                                </div>
                                {(sup.companyName || sup.phone) && (
                                  <div className="text-[11px] text-slate-400">
                                    {[sup.companyName, sup.phone].filter(Boolean).join(' · ')}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-700 dark:text-slate-300">
                                {formatCurrency(sup.totalPurchased || 0)}
                              </td>
                              <td className="py-3 px-3 text-end font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                                {formatCurrency(sup.totalPaid || 0)}
                              </td>
                              <td className={`py-3 px-3 text-end font-mono font-bold tabular-nums ${due > 0.01 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`}>
                                {formatCurrency(due)}
                              </td>
                              <td className="py-3 px-3 text-center">
                                {openCount > 0 ? (
                                  <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded ${
                                    overdueCount > 0
                                      ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400'
                                      : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400'
                                  }`}>
                                    {overdueCount > 0 && <AlertTriangle className="w-3 h-3" />}
                                    <span>
                                      {openCount} {overdueCount > 0 ? `(${overdueCount} ${isAr ? 'متأخر' : 'overdue'})` : ''}
                                    </span>
                                  </span>
                                ) : (
                                  <span className="text-slate-400">—</span>
                                )}
                              </td>
                              <td className="py-3 px-3 text-end" onClick={e => e.stopPropagation()}>
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onOpenPaymentModal({
                                        type: 'pay',
                                        partyType: 'supplier',
                                        partyId: sup.id,
                                        partyName: sup.name,
                                        amount: due > 0.01 ? due : undefined
                                      })
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors whitespace-nowrap"
                                  >
                                    <ArrowUpRight className="w-3 h-3" />
                                    <span>{isAr ? 'تسليم دفعة' : 'Pay'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPopupStatementSupplier(sup)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                                  >
                                    <FileText className="w-3 h-3" />
                                    <span>{isAr ? 'كشف حساب' : 'Statement'}</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Open Purchase Bills Quick Pay */}
              {supplierMetrics.openBills.length > 0 && (
                <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                      {isAr ? 'فواتير الشراء المفتوحة للسداد السريع' : 'Open Purchase Bills'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSection('bills')}
                      className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      {isAr ? 'عرض جميع فواتير المشتريات' : 'View all purchase bills'}
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-start">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                          <th className="py-2 px-3 text-start font-semibold">{isAr ? 'رقم الفاتورة' : 'Bill #'}</th>
                          <th className="py-2 px-3 text-start font-semibold">{isAr ? 'المورد' : 'Supplier'}</th>
                          <th className="py-2 px-3 text-start font-semibold">{isAr ? 'تاريخ الاستحقاق' : 'Due Date'}</th>
                          <th className="py-2 px-3 text-end font-semibold">{isAr ? 'الإجمالي' : 'Total'}</th>
                          <th className="py-2 px-3 text-end font-semibold">{isAr ? 'المتبقي' : 'Remaining'}</th>
                          <th className="py-2 px-3 text-end font-semibold">{isAr ? 'سداد' : 'Pay'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                        {supplierMetrics.openBills.slice(0, 15).map(bill => {
                          const rem = Math.max(0, Math.round((bill.grandTotal - bill.amountPaid) * 100) / 100);
                          const isOverdue = Boolean(bill.dueDate && bill.dueDate < todayIso);
                          return (
                            <tr
                              key={bill.id}
                              onClick={() => openPurchaseInvoiceModal(bill)}
                              className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
                            >
                              <td className="py-2.5 px-3 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                                <span className="inline-flex items-center gap-1 underline decoration-indigo-300 dark:decoration-indigo-700 underline-offset-2">
                                  <FileText className="w-3 h-3 shrink-0" />
                                  <span>{bill.billNumber}</span>
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-slate-700 dark:text-slate-200" onClick={e => e.stopPropagation()}>
                                <button
                                  type="button"
                                  onClick={() => openSupplierWindow(bill.supplierId, bill.supplierName)}
                                  className="hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline text-start"
                                >
                                  {bill.supplierName}
                                </button>
                              </td>
                              <td className={`py-2.5 px-3 tabular-nums ${isOverdue ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-slate-500'}`}>
                                {bill.dueDate || bill.billDate}
                              </td>
                              <td className="py-2.5 px-3 text-end font-mono tabular-nums text-slate-700 dark:text-slate-300">{formatCurrency(bill.grandTotal)}</td>
                              <td className="py-2.5 px-3 text-end font-mono font-bold tabular-nums text-amber-600 dark:text-amber-400">{formatCurrency(rem)}</td>
                              <td className="py-2.5 px-3 text-end" onClick={e => e.stopPropagation()}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenPaymentModal({
                                      type: 'pay',
                                      partyType: 'supplier',
                                      partyId: bill.supplierId,
                                      partyName: bill.supplierName,
                                      amount: rem,
                                      linkedInvoiceId: bill.id,
                                      linkedInvoiceNumber: bill.billNumber,
                                      linkedDocType: 'purchase_invoice'
                                    })
                                  }
                                  className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-rose-600 hover:bg-rose-700 text-white whitespace-nowrap"
                                >
                                  {isAr ? 'سداد الآن' : 'Pay Now'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SECTION 2: ALL PURCHASE INVOICES */}
          {section === 'bills' && (
            <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    type="text"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder={isAr ? 'ابحث برقم فاتورة الشراء أو اسم المورد...' : 'Search bill # or supplier...'}
                    className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg text-xs">
                  {[
                    { id: 'all' as const, label: isAr ? 'الكل' : 'All' },
                    { id: 'open' as const, label: isAr ? 'مفتوحة' : 'Open' },
                    { id: 'overdue' as const, label: isAr ? 'متأخرة' : 'Overdue' },
                    { id: 'paid' as const, label: isAr ? 'مسددة' : 'Paid' },
                    { id: 'draft' as const, label: isAr ? 'مسودة' : 'Draft' }
                  ].map(f => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setBillStatusFilter(f.id)}
                      className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
                        billStatusFilter === f.id
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'رقم الفاتورة' : 'Bill #'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'المورد' : 'Supplier'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'التاريخ / الاستحقاق' : 'Bill / Due Date'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الإجمالي' : 'Total'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المسدد' : 'Paid'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المتبقي' : 'Remaining'}</th>
                      <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {filteredBills.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400">
                          {isAr ? 'لا توجد فواتير مشتريات مطابقة.' : 'No matching purchase bills found.'}
                        </td>
                      </tr>
                    ) : (
                      filteredBills.map(bill => {
                        const rem = Math.max(0, Math.round((bill.grandTotal - bill.amountPaid) * 100) / 100);
                        const isOverdue =
                          bill.status !== 'draft' &&
                          bill.status !== 'cancelled' &&
                          rem > 0.01 &&
                          Boolean(bill.dueDate && bill.dueDate < todayIso);
                        return (
                          <tr
                            key={bill.id}
                            onClick={() => openPurchaseInvoiceModal(bill)}
                            className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            <td className="py-3 px-3 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                              <span className="inline-flex items-center gap-1 underline decoration-indigo-300 dark:decoration-indigo-700 underline-offset-2">
                                <FileText className="w-3 h-3 shrink-0" />
                                <span>{bill.billNumber}</span>
                              </span>
                            </td>
                            <td className="py-3 px-3 font-medium text-slate-900 dark:text-white" onClick={e => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => openSupplierWindow(bill.supplierId, bill.supplierName)}
                                className="hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline text-start"
                              >
                                {bill.supplierName}
                              </button>
                            </td>
                            <td className="py-3 px-3 tabular-nums text-slate-600 dark:text-slate-300">
                              <div>{bill.billDate}</div>
                              {bill.dueDate && (
                                <div className={`text-[10px] ${isOverdue ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-slate-400'}`}>
                                  {isAr ? 'استحقاق:' : 'Due:'} {bill.dueDate}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-800 dark:text-slate-200">
                              {formatCurrency(bill.grandTotal)}
                            </td>
                            <td className="py-3 px-3 text-end font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                              {formatCurrency(bill.amountPaid)}
                            </td>
                            <td className={`py-3 px-3 text-end font-mono font-bold tabular-nums ${rem > 0.01 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'}`}>
                              {formatCurrency(rem)}
                            </td>
                            <td className="py-3 px-3 text-center">
                              {bill.status === 'cancelled' ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded">
                                  <Ban className="w-3 h-3" />
                                  <span>{isAr ? 'ملغاة' : 'Cancelled'}</span>
                                </span>
                              ) : bill.status === 'draft' ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded">
                                  <Clock className="w-3 h-3" />
                                  <span>{isAr ? 'مسودة' : 'Draft'}</span>
                                </span>
                              ) : rem <= 0.01 ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>{isAr ? 'مسددة' : 'Paid'}</span>
                                </span>
                              ) : isOverdue ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded">
                                  <AlertTriangle className="w-3 h-3" />
                                  <span>{isAr ? 'متأخرة' : 'Overdue'}</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded">
                                  <span>{bill.status === 'partial' ? (isAr ? 'جزئية' : 'Partial') : isAr ? 'مستحقة' : 'Unpaid'}</span>
                                </span>
                              )}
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

          {/* SECTION 3: SUPPLIER PAYMENT VOUCHERS */}
          {section === 'vouchers' && (
            <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder={isAr ? 'بحث برقم السند أو اسم المورد...' : 'Search voucher # or supplier...'}
                  className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'رقم السند' : 'Voucher #'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'التاريخ' : 'Date'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'المورد' : 'Supplier'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'طريقة السداد' : 'Method'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المبلغ' : 'Amount'}</th>
                      <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'البيان' : 'Remarks'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {filteredSupplierVouchers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400">
                          {isAr ? 'لا توجد سندات موردين مسجلة.' : 'No supplier payment vouchers found.'}
                        </td>
                      </tr>
                    ) : (
                      filteredSupplierVouchers.map(p => (
                        <tr
                          key={p.id}
                          onClick={() => onEditPayment(p)}
                          className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-3 px-3 font-mono font-semibold text-slate-900 dark:text-white">
                            <div>{p.paymentNumber}</div>
                            {p.linkedInvoiceNumber && (
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  const matched = purchaseInvoices.find(
                                    b => b.id === p.linkedInvoiceId || b.billNumber === p.linkedInvoiceNumber
                                  );
                                  if (matched) openPurchaseInvoiceModal(matched);
                                }}
                                className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400 hover:underline mt-0.5 inline-flex items-center gap-1"
                              >
                                <FileText className="w-2.5 h-2.5" />
                                <span>{p.linkedInvoiceNumber}</span>
                              </button>
                            )}
                          </td>
                          <td className="py-3 px-3 tabular-nums text-slate-600 dark:text-slate-300">{p.date}</td>
                          <td className="py-3 px-3 font-medium text-slate-900 dark:text-white" onClick={e => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => openSupplierWindow(p.partyId, p.partyName)}
                              className="hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline text-start"
                            >
                              {p.partyName}
                            </button>
                          </td>
                          <td className="py-3 px-3 text-slate-600 dark:text-slate-300">{getPaymentMethodLabel(p.modeOfPayment)}</td>
                          <td className="py-3 px-3 text-end font-mono font-bold tabular-nums text-rose-600 dark:text-rose-400">
                            {formatCurrency(p.amount)}
                          </td>
                          <td className="py-3 px-3 text-center">
                            {p.status === 'cancelled' ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded">
                                <Ban className="w-3 h-3" />
                                <span>{isAr ? 'ملغي' : 'Cancelled'}</span>
                              </span>
                            ) : p.status === 'draft' ? (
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
                          <td className="py-3 px-3 text-slate-500 dark:text-slate-400 max-w-[200px] truncate">{p.remarks || '—'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 4: SUPPLIER STATEMENT */}
          {section === 'statement' && (
            <GeneralLedgerTab initialViewMode="supplier" initialPartyId={statementSupplierId} />
          )}

      {/* Supplier Window Modal (same window as Buying module, opened in place) */}
      <SupplierRecordModal
        isOpen={isSupplierModalOpen}
        supplier={modalSupplier}
        onClose={() => setIsSupplierModalOpen(false)}
        onSaved={saved => setModalSupplier(saved)}
        onDeleted={() => setModalSupplier(null)}
        onOpenStatement={s => setPopupStatementSupplier(s)}
      />

      <PartyStatementModal
        isOpen={Boolean(popupStatementSupplier)}
        partyType="supplier"
        partyId={popupStatementSupplier?.id || ''}
        partyName={popupStatementSupplier?.name}
        onClose={() => setPopupStatementSupplier(null)}
      />
    </div>
  );
};
