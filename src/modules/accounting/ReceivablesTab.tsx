import React, { useMemo, useState, useEffect } from 'react';
import { useErp } from '../../context/ErpContext';
import { Client } from '../../types/erp';
import { PaymentEntry } from './types';
import { GeneralLedgerTab } from './GeneralLedgerTab';
import { ClientRecordModal } from '../../components/Clients/ClientRecordModal';
import { PartyStatementModal } from '../../components/Common/PartyStatementModal';
import {
  Users,
  Receipt,
  FileText,
  Search,
  Plus,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Ban,
  ArrowDownLeft,
  FileCheck2
} from 'lucide-react';

export interface VoucherPreset {
  type: 'receive' | 'pay' | 'transfer';
  partyType?: 'client' | 'supplier' | 'employee' | 'other';
  partyId?: string;
  partyName?: string;
  amount?: number;
  bankOrCashAccountId?: string;
  linkedInvoiceId?: string;
  linkedInvoiceNumber?: string;
  linkedDocType?: 'sales_invoice' | 'purchase_invoice';
}

interface ReceivablesTabProps {
  initialSection?: 'balances' | 'invoices' | 'vouchers' | 'statement';
  onOpenPaymentModal: (preset: VoucherPreset) => void;
  onEditPayment: (payment: PaymentEntry) => void;
}

export const ReceivablesTab: React.FC<ReceivablesTabProps> = ({
  initialSection = 'balances',
  onOpenPaymentModal,
  onEditPayment
}) => {
  const {
    clients,
    invoices,
    paymentEntries,
    getPaymentMethodLabel,
    openInvoiceModal,
    formatCurrency,
    language
  } = useErp();

  const isAr = language === 'ar';

  const [section, setSection] = useState<'balances' | 'invoices' | 'vouchers' | 'statement'>(initialSection);
  const [search, setSearch] = useState('');
  const [balanceFilter, setBalanceFilter] = useState<'all' | 'due' | 'overdue'>('all');
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState<'all' | 'open' | 'overdue' | 'paid' | 'draft'>('all');
  const [statementClientId, setStatementClientId] = useState<string>('');
  const [popupStatementClient, setPopupStatementClient] = useState<Client | null>(null);
  const [modalClient, setModalClient] = useState<Client | null>(null);
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);

  useEffect(() => {
    setSection(initialSection);
    setIsClientModalOpen(false);
    setPopupStatementClient(null);
  }, [initialSection]);

  const todayIso = new Date().toISOString().split('T')[0];

  const openClientWindow = (clientId?: string, clientName?: string) => {
    const needle = (clientName || '').trim().toLowerCase();
    const found =
      (clientId ? clients.find(c => c.id === clientId) : undefined) ||
      (needle
        ? clients.find(
            c =>
              c.name.trim().toLowerCase() === needle ||
              (c.companyName || '').trim().toLowerCase() === needle
          )
        : undefined);
    if (!found) return;
    setModalClient(found);
    setIsClientModalOpen(true);
  };

  const clientMetrics = useMemo(() => {
    const salesInvoices = invoices.filter(inv => inv.type === 'invoice');
    const openSalesInvoices = salesInvoices.filter(
      inv =>
        inv.status !== 'draft' &&
        inv.status !== 'cancelled' &&
        inv.grandTotal - inv.amountPaid > 0.01
    );
    const overdueSalesInvoices = openSalesInvoices.filter(
      inv => inv.status === 'overdue' || (inv.dueDate && inv.dueDate < todayIso)
    );
    const openCountByClient: Record<string, number> = {};
    const overdueCountByClient: Record<string, number> = {};
    openSalesInvoices.forEach(inv => {
      if (inv.clientId) {
        openCountByClient[inv.clientId] = (openCountByClient[inv.clientId] || 0) + 1;
        if (inv.status === 'overdue' || (inv.dueDate && inv.dueDate < todayIso)) {
          overdueCountByClient[inv.clientId] = (overdueCountByClient[inv.clientId] || 0) + 1;
        }
      }
    });

    const totalReceivables = clients.reduce((s, c) => s + Math.max(0, c.balanceDue || 0), 0);
    const overdueReceivables = overdueSalesInvoices.reduce(
      (s, inv) => s + Math.max(0, inv.grandTotal - inv.amountPaid),
      0
    );
    const clientVouchers = paymentEntries.filter(p => p.partyType === 'client');
    const totalCollected = clientVouchers
      .filter(p => p.type === 'receive' && p.status !== 'draft' && p.status !== 'cancelled')
      .reduce((s, p) => s + (p.amount || 0), 0);
    const dueClientsCount = clients.filter(c => (c.balanceDue || 0) > 0.01).length;

    return {
      salesInvoices,
      openSalesInvoices,
      overdueSalesInvoices,
      openCountByClient,
      overdueCountByClient,
      totalReceivables,
      overdueReceivables,
      clientVouchers,
      totalCollected,
      dueClientsCount
    };
  }, [clients, invoices, paymentEntries, todayIso]);


  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients
      .filter(c => {
        if (balanceFilter === 'due' && (c.balanceDue || 0) <= 0.01) return false;
        if (balanceFilter === 'overdue' && !(clientMetrics.overdueCountByClient[c.id] > 0)) return false;
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          (c.companyName || '').toLowerCase().includes(q) ||
          (c.phone || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.balanceDue || 0) - (a.balanceDue || 0));
  }, [clients, search, balanceFilter, clientMetrics.overdueCountByClient]);

  const filteredSalesInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clientMetrics.salesInvoices.filter(inv => {
      const rem = inv.grandTotal - inv.amountPaid;
      const isOverdue =
        inv.status !== 'draft' &&
        inv.status !== 'cancelled' &&
        rem > 0.01 &&
        (inv.status === 'overdue' || Boolean(inv.dueDate && inv.dueDate < todayIso));
      if (invoiceStatusFilter === 'open') {
        if (inv.status === 'draft' || inv.status === 'cancelled' || rem <= 0.01) return false;
      } else if (invoiceStatusFilter === 'overdue') {
        if (!isOverdue) return false;
      } else if (invoiceStatusFilter === 'paid') {
        if (inv.status === 'draft' || inv.status === 'cancelled' || rem > 0.01) return false;
      } else if (invoiceStatusFilter === 'draft') {
        if (inv.status !== 'draft') return false;
      }
      if (!q) return true;
      return (
        inv.number.toLowerCase().includes(q) ||
        inv.clientName.toLowerCase().includes(q) ||
        (inv.notes || '').toLowerCase().includes(q)
      );
    });
  }, [clientMetrics.salesInvoices, invoiceStatusFilter, search, todayIso]);

  const filteredClientVouchers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clientMetrics.clientVouchers.filter(p => {
      if (!q) return true;
      return (
        p.paymentNumber.toLowerCase().includes(q) ||
        p.partyName.toLowerCase().includes(q) ||
        (p.remarks || '').toLowerCase().includes(q)
      );
    });
  }, [clientMetrics.clientVouchers, search]);

  return (
    <div className="space-y-4">
      {/* Header & Section Tabs */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'balances' as const, label: isAr ? 'العملاء وأرصدة الذمم' : 'Clients & Balances', icon: Users, count: clients.length },
            { id: 'invoices' as const, label: isAr ? 'فواتير المبيعات' : 'Sales Invoices', icon: FileCheck2, count: clientMetrics.salesInvoices.length },
            { id: 'vouchers' as const, label: isAr ? 'سندات القبض' : 'Customer Receipts', icon: Receipt, count: clientMetrics.clientVouchers.length },
            { id: 'statement' as const, label: isAr ? 'كشف حساب عميل' : 'Customer Statement', icon: FileText }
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
          {section === 'invoices' && (
            <button
              type="button"
              onClick={() => openInvoiceModal('invoice')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? 'فاتورة مبيعات جديدة' : 'New Sales Invoice'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenPaymentModal({ type: 'receive', partyType: 'client' })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? 'استلام من عميل (سند قبض)' : 'Receive from Customer'}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
          {section !== 'statement' && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                <div className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'إجمالي الذمم المدينة' : 'Total Receivables'}</div>
                <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatCurrency(clientMetrics.totalReceivables)}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {clientMetrics.dueClientsCount} {isAr ? 'عميل لديه رصيد مستحق' : 'clients with open balance'}
                </div>
              </div>

              <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                <div className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'متأخرات التحصيل' : 'Overdue Receivables'}</div>
                <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400">
                  {formatCurrency(clientMetrics.overdueReceivables)}
                </div>
                <div className="text-[11px] text-rose-500 dark:text-rose-400 mt-1">
                  {clientMetrics.overdueSalesInvoices.length} {isAr ? 'فاتورة متأخرة السداد' : 'overdue invoices'}
                </div>
              </div>

              <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                <div className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'إجمالي المحصل من العملاء' : 'Collected from Clients'}</div>
                <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(clientMetrics.totalCollected)}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {clientMetrics.clientVouchers.length} {isAr ? 'سند قبض مسجل' : 'receipt vouchers'}
                </div>
              </div>

              <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                <div className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'فواتير مفتوحة للتحصيل' : 'Open Invoices'}</div>
                <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                  {clientMetrics.openSalesInvoices.length}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {isAr ? 'بانتظار السداد الجزئي أو الكلي' : 'awaiting full payment'}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 1: CUSTOMER BALANCES */}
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
                      placeholder={isAr ? 'ابحث باسم العميل أو الشركة أو الهاتف...' : 'Search client name, company, or phone...'}
                      className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg text-xs">
                    {[
                      { id: 'all' as const, label: isAr ? 'الكل' : 'All' },
                      { id: 'due' as const, label: isAr ? 'رصيد مستحق' : 'With Balance' },
                      { id: 'overdue' as const, label: isAr ? 'متأخر السداد' : 'Overdue' }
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
                        <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'العميل (اضغط لفتح نافذة العميل)' : 'Client (Click to open)'}</th>
                        <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'إجمالي الفواتير' : 'Total Billed'}</th>
                        <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المحصل' : 'Paid'}</th>
                        <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الرصيد المتبقي (عليه)' : 'Balance Due'}</th>
                        <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'فواتير مفتوحة' : 'Open Bills'}</th>
                        <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'إجراءات' : 'Actions'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                      {filteredClients.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-slate-400">
                            {isAr ? 'لا توجد حسابات عملاء مطابقة للبحث.' : 'No matching client accounts.'}
                          </td>
                        </tr>
                      ) : (
                        filteredClients.map(client => {
                          const openCount = clientMetrics.openCountByClient[client.id] || 0;
                          const overdueCount = clientMetrics.overdueCountByClient[client.id] || 0;
                          const due = client.balanceDue || 0;
                          return (
                            <tr
                              key={client.id}
                              onClick={() => openClientWindow(client.id, client.name)}
                              className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                            >
                              <td className="py-3 px-3">
                                <div className="font-semibold text-indigo-700 dark:text-indigo-300 hover:underline">
                                  {client.name}
                                </div>
                                {(client.companyName || client.phone) && (
                                  <div className="text-[11px] text-slate-400">
                                    {[client.companyName, client.phone].filter(Boolean).join(' · ')}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-700 dark:text-slate-300">
                                {formatCurrency(client.totalBilled || 0)}
                              </td>
                              <td className="py-3 px-3 text-end font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                                {formatCurrency(client.totalPaid || 0)}
                              </td>
                              <td className={`py-3 px-3 text-end font-mono font-bold tabular-nums ${due > 0.01 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}`}>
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
                                        type: 'receive',
                                        partyType: 'client',
                                        partyId: client.id,
                                        partyName: client.name,
                                        amount: due > 0.01 ? due : undefined
                                      })
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors whitespace-nowrap"
                                  >
                                    <ArrowDownLeft className="w-3 h-3" />
                                    <span>{isAr ? 'استلام دفعة' : 'Collect'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPopupStatementClient(client)}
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

              {/* Open & Overdue Sales Invoices Quick Collect */}
              {clientMetrics.openSalesInvoices.length > 0 && (
                <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                      {isAr ? 'الفواتير المفتوحة والمتأخرة للتحصيل السريع' : 'Open & Overdue Customer Invoices'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSection('invoices')}
                      className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      {isAr ? 'عرض جميع فواتير المبيعات' : 'View all sales invoices'}
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-start">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                          <th className="py-2 px-3 text-start font-semibold">{isAr ? 'رقم الفاتورة' : 'Invoice #'}</th>
                          <th className="py-2 px-3 text-start font-semibold">{isAr ? 'العميل' : 'Client'}</th>
                          <th className="py-2 px-3 text-start font-semibold">{isAr ? 'تاريخ الاستحقاق' : 'Due Date'}</th>
                          <th className="py-2 px-3 text-end font-semibold">{isAr ? 'الإجمالي' : 'Total'}</th>
                          <th className="py-2 px-3 text-end font-semibold">{isAr ? 'المتبقي' : 'Remaining'}</th>
                          <th className="py-2 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                          <th className="py-2 px-3 text-end font-semibold">{isAr ? 'تحصيل' : 'Collect'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                        {clientMetrics.openSalesInvoices.slice(0, 15).map(inv => {
                          const rem = Math.max(0, Math.round((inv.grandTotal - inv.amountPaid) * 100) / 100);
                          const isOverdue = inv.status === 'overdue' || (inv.dueDate && inv.dueDate < todayIso);
                          return (
                            <tr
                              key={inv.id}
                              onClick={() => openInvoiceModal('invoice', inv)}
                              className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
                            >
                              <td className="py-2.5 px-3 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                                <span className="inline-flex items-center gap-1 underline decoration-indigo-300 dark:decoration-indigo-700 underline-offset-2">
                                  <FileText className="w-3 h-3 shrink-0" />
                                  <span>{inv.number}</span>
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-slate-700 dark:text-slate-200" onClick={e => e.stopPropagation()}>
                                <button
                                  type="button"
                                  onClick={() => openClientWindow(inv.clientId, inv.clientName)}
                                  className="hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline text-start"
                                >
                                  {inv.clientName}
                                </button>
                              </td>
                              <td className={`py-2.5 px-3 tabular-nums ${isOverdue ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-slate-500'}`}>
                                {inv.dueDate || inv.issueDate}
                              </td>
                              <td className="py-2.5 px-3 text-end font-mono tabular-nums text-slate-700 dark:text-slate-300">{formatCurrency(inv.grandTotal)}</td>
                              <td className="py-2.5 px-3 text-end font-mono font-bold tabular-nums text-rose-600 dark:text-rose-400">{formatCurrency(rem)}</td>
                              <td className="py-2.5 px-3 text-center">
                                {isOverdue ? (
                                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400">
                                    {isAr ? 'متأخرة' : 'Overdue'}
                                  </span>
                                ) : (
                                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400">
                                    {inv.status === 'partial' ? (isAr ? 'مدفوعة جزئياً' : 'Partial') : isAr ? 'غير مدفوعة' : 'Unpaid'}
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-end" onClick={e => e.stopPropagation()}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenPaymentModal({
                                      type: 'receive',
                                      partyType: 'client',
                                      partyId: inv.clientId,
                                      partyName: inv.clientName,
                                      amount: rem,
                                      linkedInvoiceId: inv.id,
                                      linkedInvoiceNumber: inv.number,
                                      linkedDocType: 'sales_invoice'
                                    })
                                  }
                                  className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap"
                                >
                                  {isAr ? 'تحصيل الآن' : 'Collect'}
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

          {/* SECTION 2: ALL SALES INVOICES */}
          {section === 'invoices' && (
            <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    type="text"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder={isAr ? 'ابحث برقم الفاتورة أو اسم العميل...' : 'Search invoice # or client...'}
                    className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg text-xs">
                  {[
                    { id: 'all' as const, label: isAr ? 'الكل' : 'All' },
                    { id: 'open' as const, label: isAr ? 'مفتوحة' : 'Open' },
                    { id: 'overdue' as const, label: isAr ? 'متأخرة' : 'Overdue' },
                    { id: 'paid' as const, label: isAr ? 'مدفوعة' : 'Paid' },
                    { id: 'draft' as const, label: isAr ? 'مسودة' : 'Draft' }
                  ].map(f => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setInvoiceStatusFilter(f.id)}
                      className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
                        invoiceStatusFilter === f.id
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
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'رقم الفاتورة' : 'Invoice #'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'العميل' : 'Client'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الإصدار / الاستحقاق' : 'Issue / Due'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الإجمالي' : 'Total'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المحصل' : 'Paid'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المتبقي' : 'Remaining'}</th>
                      <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {filteredSalesInvoices.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400">
                          {isAr ? 'لا توجد فواتير مبيعات مطابقة.' : 'No matching sales invoices found.'}
                        </td>
                      </tr>
                    ) : (
                      filteredSalesInvoices.map(inv => {
                        const rem = Math.max(0, Math.round((inv.grandTotal - inv.amountPaid) * 100) / 100);
                        const isOverdue =
                          inv.status !== 'draft' &&
                          inv.status !== 'cancelled' &&
                          rem > 0.01 &&
                          (inv.status === 'overdue' || Boolean(inv.dueDate && inv.dueDate < todayIso));
                        return (
                          <tr
                            key={inv.id}
                            onClick={() => openInvoiceModal('invoice', inv)}
                            className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            <td className="py-3 px-3 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                              <span className="inline-flex items-center gap-1 underline decoration-indigo-300 dark:decoration-indigo-700 underline-offset-2">
                                <FileText className="w-3 h-3 shrink-0" />
                                <span>{inv.number}</span>
                              </span>
                            </td>
                            <td className="py-3 px-3 font-medium text-slate-900 dark:text-white" onClick={e => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => openClientWindow(inv.clientId, inv.clientName)}
                                className="hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline text-start"
                              >
                                {inv.clientName}
                              </button>
                            </td>
                            <td className="py-3 px-3 tabular-nums text-slate-600 dark:text-slate-300">
                              <div>{inv.issueDate}</div>
                              {inv.dueDate && (
                                <div className={`text-[10px] ${isOverdue ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-slate-400'}`}>
                                  {isAr ? 'استحقاق:' : 'Due:'} {inv.dueDate}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-800 dark:text-slate-200">
                              {formatCurrency(inv.grandTotal)}
                            </td>
                            <td className="py-3 px-3 text-end font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                              {formatCurrency(inv.amountPaid)}
                            </td>
                            <td className={`py-3 px-3 text-end font-mono font-bold tabular-nums ${rem > 0.01 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'}`}>
                              {formatCurrency(rem)}
                            </td>
                            <td className="py-3 px-3 text-center">
                              {inv.status === 'cancelled' ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded">
                                  <Ban className="w-3 h-3" />
                                  <span>{isAr ? 'ملغاة' : 'Cancelled'}</span>
                                </span>
                              ) : inv.status === 'draft' ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded">
                                  <Clock className="w-3 h-3" />
                                  <span>{isAr ? 'مسودة' : 'Draft'}</span>
                                </span>
                              ) : rem <= 0.01 ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>{isAr ? 'مدفوعة' : 'Paid'}</span>
                                </span>
                              ) : isOverdue ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded">
                                  <AlertTriangle className="w-3 h-3" />
                                  <span>{isAr ? 'متأخرة' : 'Overdue'}</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded">
                                  <span>{inv.status === 'partial' ? (isAr ? 'جزئية' : 'Partial') : isAr ? 'غير مدفوعة' : 'Unpaid'}</span>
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

          {/* SECTION 3: CUSTOMER RECEIPT VOUCHERS */}
          {section === 'vouchers' && (
            <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    type="text"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder={isAr ? 'بحث برقم السند أو اسم العميل...' : 'Search voucher # or client...'}
                    className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'رقم السند' : 'Voucher #'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'التاريخ' : 'Date'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'العميل' : 'Client'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'طريقة التحصيل' : 'Method'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المبلغ' : 'Amount'}</th>
                      <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'البيان' : 'Remarks'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {filteredClientVouchers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400">
                          {isAr ? 'لا توجد سندات عملاء مسجلة.' : 'No client payment vouchers found.'}
                        </td>
                      </tr>
                    ) : (
                      filteredClientVouchers.map(p => (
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
                                  const matched = invoices.find(
                                    inv => inv.id === p.linkedInvoiceId || inv.number === p.linkedInvoiceNumber
                                  );
                                  if (matched) openInvoiceModal(matched.type, matched);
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
                              onClick={() => openClientWindow(p.partyId, p.partyName)}
                              className="hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline text-start"
                            >
                              {p.partyName}
                            </button>
                          </td>
                          <td className="py-3 px-3 text-slate-600 dark:text-slate-300">{getPaymentMethodLabel(p.modeOfPayment)}</td>
                          <td className="py-3 px-3 text-end font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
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

          {/* SECTION 4: CUSTOMER STATEMENT */}
          {section === 'statement' && (
            <GeneralLedgerTab initialViewMode="client" initialPartyId={statementClientId} />
          )}

      {/* Client Window Modal (same window as Clients module, opened in place) */}
      <ClientRecordModal
        isOpen={isClientModalOpen}
        client={modalClient}
        onClose={() => setIsClientModalOpen(false)}
        onSaved={saved => setModalClient(saved)}
        onDeleted={() => setModalClient(null)}
        onOpenStatement={c => setPopupStatementClient(c)}
      />

      <PartyStatementModal
        isOpen={Boolean(popupStatementClient)}
        partyType="client"
        partyId={popupStatementClient?.id || ''}
        partyName={popupStatementClient?.name}
        onClose={() => setPopupStatementClient(null)}
      />
    </div>
  );
};
