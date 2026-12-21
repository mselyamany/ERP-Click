import React, { useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { AccountNode, PaymentEntry } from './types';
import { exportToExcel, triggerPdfExport } from '../../utils/exportUtils';
import {
  Vault,
  Landmark,
  Wallet,
  Search,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Briefcase,
  Store,
  FileSpreadsheet,
  Printer,
  RotateCcw,
  Calendar,
  Filter,
  FileText,
  X
} from 'lucide-react';

interface TreasuryStatementViewProps {
  treasuryAccounts: AccountNode[];
  selectedAccountId: string;
  onSelectAccountId: (accountId: string) => void;
  onEditPayment: (payment: PaymentEntry) => void;
}

type DirectionFilter = 'all' | 'in' | 'out' | 'transfer';
type CategoryFilter =
  | 'all'
  | 'client'
  | 'supplier'
  | 'expense'
  | 'custody'
  | 'transfer'
  | 'pos'
  | 'journal';
type PeriodPreset = 'all' | 'today' | 'week' | 'month' | 'last_month';

interface TreasuryMovementItem {
  id: string;
  sortOrder: number;
  date: string;
  voucherNo: string;
  sourceKind: 'payment' | 'custody' | 'pos' | 'journal';
  directionType: 'in' | 'out' | 'transfer';
  category: Exclude<CategoryFilter, 'all'>;
  typeLabelAr: string;
  typeLabelEn: string;
  accountId: string;
  accountLabel: string;
  targetAccountLabel?: string;
  partyName: string;
  description: string;
  methodId?: string;
  methodLabel: string;
  branchId?: string;
  branchName?: string;
  costCenterId?: string;
  costCenterName?: string;
  inAmount: number;
  outAmount: number;
  transferDisplayAmount?: number;
  runningBalance: number;
  paymentObj?: PaymentEntry;
  custodyId?: string;
  linkedInvoiceId?: string;
  linkedInvoiceNumber?: string;
}

const round2 = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;

const formatLocalDate = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const TreasuryStatementView: React.FC<TreasuryStatementViewProps> = ({
  treasuryAccounts,
  selectedAccountId,
  onSelectAccountId,
  onEditPayment
}) => {
  const {
    chartOfAccounts,
    paymentEntries,
    journalEntries,
    custodies,
    invoices,
    posInvoices,
    paymentMethods,
    branches,
    costCenters,
    getPaymentMethodLabel,
    getExpenseCategoryLabel,
    setAccountingSubTab,
    openInvoiceModal,
    settings,
    formatCurrency,
    language
  } = useErp();

  const isAr = language === 'ar';

  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [directionFilter, setDirectionFilter] = useState<DirectionFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [costCenterFilter, setCostCenterFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [inspectedRow, setInspectedRow] = useState<TreasuryMovementItem | null>(null);

  const treasuryAccountIds = useMemo(
    () => new Set(treasuryAccounts.map(a => a.id)),
    [treasuryAccounts]
  );

  const selectedAccount = useMemo(
    () => treasuryAccounts.find(a => a.id === selectedAccountId) || null,
    [treasuryAccounts, selectedAccountId]
  );

  const currentLiveBalance = useMemo(() => {
    if (selectedAccount) return round2(selectedAccount.balance || 0);
    return round2(treasuryAccounts.reduce((s, a) => s + (a.balance || 0), 0));
  }, [selectedAccount, treasuryAccounts]);

  const applyPeriodPreset = (preset: PeriodPreset) => {
    setPeriodPreset(preset);
    const now = new Date();
    const todayStr = formatLocalDate(now);
    if (preset === 'all') {
      setDateFrom('');
      setDateTo('');
    } else if (preset === 'today') {
      setDateFrom(todayStr);
      setDateTo(todayStr);
    } else if (preset === 'week') {
      const start = new Date(now);
      start.setDate(start.getDate() - 6);
      setDateFrom(formatLocalDate(start));
      setDateTo(todayStr);
    } else if (preset === 'month') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      setDateFrom(formatLocalDate(start));
      setDateTo(todayStr);
    } else if (preset === 'last_month') {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0);
      setDateFrom(formatLocalDate(start));
      setDateTo(formatLocalDate(end));
    }
  };

  const resetAllFilters = () => {
    setPeriodPreset('all');
    setDateFrom('');
    setDateTo('');
    setDirectionFilter('all');
    setCategoryFilter('all');
    setMethodFilter('all');
    setBranchFilter('all');
    setCostCenterFilter('all');
    setSearch('');
  };

  const resolveTreasuryLeaf = useMemo(() => {
    return (idOrCode?: string, fallbackCode?: string): AccountNode | undefined => {
      if (idOrCode) {
        const direct = treasuryAccounts.find(a => a.id === idOrCode || a.code === idOrCode);
        if (direct) return direct;
      }
      if (fallbackCode) {
        const fb = treasuryAccounts.find(a => a.code === fallbackCode);
        if (fb) return fb;
      }
      return treasuryAccounts[0];
    };
  }, [treasuryAccounts]);

  const formatAccountShort = (acc?: AccountNode) => {
    if (!acc) return '—';
    return `${acc.code} - ${isAr ? acc.nameAr : acc.nameEn || acc.nameAr}`;
  };

  // Build exact chronological ledger for the selected treasury account (or all treasury accounts combined)
  const chronologicalMovements = useMemo(() => {
    const raw: Omit<TreasuryMovementItem, 'runningBalance'>[] = [];
    let seq = 0;

    const journalRefs = new Set<string>();
    const activeInvoiceIds = new Set(
      invoices
        .filter(inv => inv.type === 'invoice' && inv.status !== 'draft' && inv.status !== 'cancelled')
        .map(inv => inv.id)
    );

    const resolveLeafByCoa = (idOrCode?: string) =>
      idOrCode ? chartOfAccounts.find(a => !a.isGroup && (a.id === idOrCode || a.code === idOrCode)) : undefined;

    // 1. Submitted Journal Entries affecting Treasury Accounts
    journalEntries
      .filter(j => j.status === 'submitted')
      .forEach(je => {
        if (je.reference) journalRefs.add(je.reference);
        je.lines.forEach(line => {
          const acc = resolveLeafByCoa(line.accountId || line.accountCode);
          if (!acc || !treasuryAccountIds.has(acc.id)) return;
          if (selectedAccountId !== 'all' && acc.id !== selectedAccountId) return;

          const d = round2(Number(line.debit) || 0);
          const c = round2(Number(line.credit) || 0);
          if (d === 0 && c === 0) return;

          const isIn = d > c;
          const netAmt = round2(Math.abs(d - c));
          raw.push({
            id: `ts-je-${je.id}-${line.id}`,
            sortOrder: seq++,
            date: je.date,
            voucherNo: je.entryNumber,
            sourceKind: 'journal',
            directionType: isIn ? 'in' : 'out',
            category: 'journal',
            typeLabelAr: isIn ? 'إيداع (قيد يومية)' : 'سحب (قيد يومية)',
            typeLabelEn: isIn ? 'Deposit (JE)' : 'Withdrawal (JE)',
            accountId: acc.id,
            accountLabel: formatAccountShort(acc),
            partyName: je.reference || (isAr ? 'قيد محاسبي' : 'Journal Entry'),
            description: line.notes || je.remarks || je.entryNumber,
            methodLabel: isAr ? 'قيد محاسبي' : 'Journal',
            branchId: je.branchId,
            branchName: je.branchName,
            costCenterId: line.costCenterId,
            costCenterName: line.costCenterName,
            inAmount: isIn ? netAmt : 0,
            outAmount: isIn ? 0 : netAmt
          });
        });
      });

    // 2. Confirmed Payment Entries (excluding duplicates already posted via Journal Entries)
    paymentEntries
      .filter(
        p =>
          p.status !== 'draft' &&
          p.status !== 'cancelled' &&
          !journalRefs.has(p.paymentNumber) &&
          !(p.paymentNumber.startsWith('REC-HC-') && p.referenceNumber && journalRefs.has(p.referenceNumber))
      )
      .forEach(pay => {
        const amt = round2(Number(pay.amount) || 0);
        if (amt <= 0) return;

        const srcAcc = resolveTreasuryLeaf(
          pay.bankOrCashAccountId,
          pay.modeOfPayment === 'cash' ? '1110' : '1120'
        );
        if (!srcAcc) return;

        if (pay.type === 'transfer') {
          const dstAcc = resolveTreasuryLeaf(
            pay.targetBankOrCashAccountId,
            srcAcc.code === '1110' ? '1120' : '1110'
          );
          if (!dstAcc) return;

          if (selectedAccountId === 'all') {
            // Both accounts belong to Treasury pool -> net pool impact is 0, show transfer record clearly
            raw.push({
              id: `ts-pay-${pay.id}`,
              sortOrder: seq++,
              date: pay.date,
              voucherNo: pay.paymentNumber,
              sourceKind: 'payment',
              directionType: 'transfer',
              category: 'transfer',
              typeLabelAr: 'نقل داخلي',
              typeLabelEn: 'Internal Transfer',
              accountId: srcAcc.id,
              accountLabel: formatAccountShort(srcAcc),
              targetAccountLabel: formatAccountShort(dstAcc),
              partyName: `${isAr ? 'من' : 'From'}: ${srcAcc.nameAr} ← ${isAr ? 'إلى' : 'To'}: ${dstAcc.nameAr}`,
              description: pay.remarks || (isAr ? 'تحويل داخلي بين الحسابات' : 'Internal treasury transfer'),
              methodId: pay.modeOfPayment,
              methodLabel: getPaymentMethodLabel(pay.modeOfPayment),
              branchId: pay.branchId,
              branchName: pay.branchName,
              costCenterId: pay.costCenterId,
              costCenterName: pay.costCenterName,
              inAmount: 0,
              outAmount: 0,
              transferDisplayAmount: amt,
              paymentObj: pay
            });
          } else if (srcAcc.id === selectedAccountId || dstAcc.id === selectedAccountId) {
            // Show respective leg(s) touching this selected account
            if (srcAcc.id === selectedAccountId && dstAcc.id !== selectedAccountId) {
              raw.push({
                id: `ts-pay-${pay.id}-out`,
                sortOrder: seq++,
                date: pay.date,
                voucherNo: pay.paymentNumber,
                sourceKind: 'payment',
                directionType: 'transfer',
                category: 'transfer',
                typeLabelAr: 'تحويل صادر',
                typeLabelEn: 'Transfer Out',
                accountId: srcAcc.id,
                accountLabel: formatAccountShort(srcAcc),
                targetAccountLabel: formatAccountShort(dstAcc),
                partyName: `${isAr ? 'تحويل إلى:' : 'Transfer to:'} ${isAr ? dstAcc.nameAr : dstAcc.nameEn || dstAcc.nameAr}`,
                description: pay.remarks || (isAr ? 'نقل داخلي بين الخزائن/البنوك' : 'Internal transfer'),
                methodId: pay.modeOfPayment,
                methodLabel: getPaymentMethodLabel(pay.modeOfPayment),
                branchId: pay.branchId,
                branchName: pay.branchName,
                costCenterId: pay.costCenterId,
                costCenterName: pay.costCenterName,
                inAmount: 0,
                outAmount: amt,
                transferDisplayAmount: amt,
                paymentObj: pay
              });
            } else if (dstAcc.id === selectedAccountId && srcAcc.id !== selectedAccountId) {
              raw.push({
                id: `ts-pay-${pay.id}-in`,
                sortOrder: seq++,
                date: pay.date,
                voucherNo: pay.paymentNumber,
                sourceKind: 'payment',
                directionType: 'transfer',
                category: 'transfer',
                typeLabelAr: 'تحويل وارد',
                typeLabelEn: 'Transfer In',
                accountId: dstAcc.id,
                accountLabel: formatAccountShort(dstAcc),
                targetAccountLabel: formatAccountShort(srcAcc),
                partyName: `${isAr ? 'تحويل من:' : 'Transfer from:'} ${isAr ? srcAcc.nameAr : srcAcc.nameEn || srcAcc.nameAr}`,
                description: pay.remarks || (isAr ? 'نقل داخلي بين الخزائن/البنوك' : 'Internal transfer'),
                methodId: pay.modeOfPayment,
                methodLabel: getPaymentMethodLabel(pay.modeOfPayment),
                branchId: pay.branchId,
                branchName: pay.branchName,
                costCenterId: pay.costCenterId,
                costCenterName: pay.costCenterName,
                inAmount: amt,
                outAmount: 0,
                transferDisplayAmount: amt,
                paymentObj: pay
              });
            }
          }
          return;
        }

        if (selectedAccountId !== 'all' && srcAcc.id !== selectedAccountId) return;

        const isReceive = pay.type === 'receive';
        const cat: Exclude<CategoryFilter, 'all'> =
          pay.partyType === 'client'
            ? 'client'
            : pay.partyType === 'supplier'
            ? 'supplier'
            : 'expense';

        const descParts: string[] = [];
        if (pay.category) descParts.push(getExpenseCategoryLabel(pay.category));
        if (pay.linkedInvoiceNumber) {
          descParts.push(`${isAr ? 'فاتورة' : 'Inv'} ${pay.linkedInvoiceNumber}`);
        }
        if (pay.remarks) descParts.push(pay.remarks);
        if (pay.referenceNumber && !pay.remarks?.includes(pay.referenceNumber)) {
          descParts.push(`${isAr ? 'مرجع:' : 'Ref:'} ${pay.referenceNumber}`);
        }

        raw.push({
          id: `ts-pay-${pay.id}`,
          sortOrder: seq++,
          date: pay.date,
          voucherNo: pay.paymentNumber,
          sourceKind: 'payment',
          directionType: isReceive ? 'in' : 'out',
          category: cat,
          typeLabelAr: isReceive ? 'سند قبض' : pay.partyType === 'other' ? 'مصروف' : 'سند صرف',
          typeLabelEn: isReceive ? 'Receipt' : pay.partyType === 'other' ? 'Expense' : 'Payment',
          accountId: srcAcc.id,
          accountLabel: formatAccountShort(srcAcc),
          partyName: pay.partyName,
          description: descParts.join(' • ') || (isReceive ? (isAr ? 'تحصيل مالي' : 'Cash receipt') : (isAr ? 'صرف مالي' : 'Cash payment')),
          methodId: pay.modeOfPayment,
          methodLabel: getPaymentMethodLabel(pay.modeOfPayment),
          branchId: pay.branchId,
          branchName: pay.branchName,
          costCenterId: pay.costCenterId,
          costCenterName: pay.costCenterName,
          inAmount: isReceive ? amt : 0,
          outAmount: isReceive ? 0 : amt,
          paymentObj: pay,
          linkedInvoiceId: pay.linkedInvoiceId,
          linkedInvoiceNumber: pay.linkedInvoiceNumber
        });
      });

    // 3. Confirmed Cash Custody Transactions (issue / topup / return)
    custodies
      .filter(c => (c.custodyKind || 'cash') !== 'asset')
      .forEach(custody => {
        (custody.transactions || [])
          .filter(tx => tx.status === 'confirmed')
          .forEach(tx => {
            if (tx.type !== 'issue' && tx.type !== 'topup' && tx.type !== 'return') return;
            const amt = round2(Number(tx.amount) || 0);
            if (amt <= 0) return;
            const cashAcc = resolveTreasuryLeaf(tx.bankOrCashAccountId || custody.sourceCashAccountId, '1110');
            if (!cashAcc) return;
            if (selectedAccountId !== 'all' && cashAcc.id !== selectedAccountId) return;

            const isReturn = tx.type === 'return';
            raw.push({
              id: `ts-cus-${custody.id}-${tx.id}`,
              sortOrder: seq++,
              date: tx.date,
              voucherNo: tx.referenceNumber || custody.custodyNumber,
              sourceKind: 'custody',
              directionType: isReturn ? 'in' : 'out',
              category: 'custody',
              typeLabelAr: isReturn ? 'رد عهدة' : tx.type === 'topup' ? 'تغذية عهدة' : 'صرف عهدة',
              typeLabelEn: isReturn ? 'Custody Return' : tx.type === 'topup' ? 'Custody Top-up' : 'Custody Issue',
              accountId: cashAcc.id,
              accountLabel: formatAccountShort(cashAcc),
              partyName: `${custody.custodianName} (${custody.custodyNumber})`,
              description: `${custody.title}${tx.description ? ` — ${tx.description}` : ''}`,
              methodLabel: isAr ? 'عهدة نقدية' : 'Petty Cash',
              branchId: custody.branchId,
              branchName: custody.branchName,
              costCenterId: tx.costCenterId || custody.costCenterId,
              costCenterName: tx.costCenterName || custody.costCenterName,
              inAmount: isReturn ? amt : 0,
              outAmount: isReturn ? 0 : amt,
              custodyId: custody.id
            });
          });
      });

    // 4. Unlinked POS Invoices & Returns touching Cash / Bank
    posInvoices
      .filter(
        p =>
          (p.status === 'paid' || p.status === 'return') &&
          (!p.linkedInvoiceId || !activeInvoiceIds.has(p.linkedInvoiceId)) &&
          !journalRefs.has(p.posInvoiceNo)
      )
      .forEach(pos => {
        const isReturn = pos.status === 'return' || pos.isReturn;
        const absG = round2(Math.abs(Number(pos.grandTotal) || 0));
        if (absG <= 0) return;

        const firstPayment = pos.payments[0];
        const pm = firstPayment
          ? paymentMethods.find(m => m.id === firstPayment.paymentMethodId || m.code === firstPayment.paymentMethodId)
          : undefined;
        const cashAcc = resolveTreasuryLeaf(
          pm?.defaultAccountId,
          pm?.type === 'bank' || pm?.type === 'card' ? '1120' : '1110'
        );
        if (!cashAcc) return;
        if (selectedAccountId !== 'all' && cashAcc.id !== selectedAccountId) return;

        raw.push({
          id: `ts-pos-${pos.id}`,
          sortOrder: seq++,
          date: pos.postingDate,
          voucherNo: pos.posInvoiceNo,
          sourceKind: 'pos',
          directionType: isReturn ? 'out' : 'in',
          category: 'pos',
          typeLabelAr: isReturn ? 'مرتجع كاشير' : 'مبيعات كاشير',
          typeLabelEn: isReturn ? 'POS Return' : 'POS Sale',
          accountId: cashAcc.id,
          accountLabel: formatAccountShort(cashAcc),
          partyName: pos.clientName || (isAr ? 'عميل نقدي' : 'Walk-in Client'),
          description: isReturn
            ? `${isAr ? 'مرتجع نقطة بيع' : 'POS Return'} • ${pos.posInvoiceNo}`
            : `${isAr ? 'مبيعات نقطة بيع' : 'POS Sale'} • ${pos.posInvoiceNo}`,
          methodId: pm?.id || pm?.code,
          methodLabel: pm ? (isAr ? pm.nameAr : pm.nameEn || pm.nameAr) : getPaymentMethodLabel('cash'),
          branchId: pos.branchId,
          branchName: pos.branchName,
          inAmount: isReturn ? 0 : absG,
          outAmount: isReturn ? absG : 0,
          linkedInvoiceId: pos.linkedInvoiceId
        });
      });

    raw.sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.sortOrder - b.sortOrder;
    });

    let running = 0;
    return raw.map(item => {
      running = round2(running + item.inAmount - item.outAmount);
      return {
        ...item,
        runningBalance: running
      };
    });
  }, [
    journalEntries,
    paymentEntries,
    custodies,
    posInvoices,
    invoices,
    paymentMethods,
    chartOfAccounts,
    treasuryAccountIds,
    selectedAccountId,
    resolveTreasuryLeaf,
    getPaymentMethodLabel,
    getExpenseCategoryLabel,
    isAr
  ]);

  const hasDetailFilters =
    directionFilter !== 'all' ||
    categoryFilter !== 'all' ||
    methodFilter !== 'all' ||
    branchFilter !== 'all' ||
    costCenterFilter !== 'all' ||
    search.trim().length > 0;

  // Opening balance strictly reflects movements BEFORE dateFrom (when no extra sub-filters are confusing it, or always true chronological opening)
  const periodCalculations = useMemo(() => {
    const beforePeriod = dateFrom
      ? chronologicalMovements.filter(m => m.date < dateFrom)
      : [];
    const openingBalance = beforePeriod.length
      ? beforePeriod[beforePeriod.length - 1].runningBalance
      : 0;

    const inDateWindow = chronologicalMovements.filter(m => {
      if (dateFrom && m.date < dateFrom) return false;
      if (dateTo && m.date > dateTo) return false;
      return true;
    });

    const periodEndBalance =
      inDateWindow.length > 0
        ? inDateWindow[inDateWindow.length - 1].runningBalance
        : openingBalance;

    const q = search.trim().toLowerCase();
    const visibleRows = inDateWindow.filter(m => {
      if (directionFilter !== 'all') {
        if (directionFilter === 'transfer' && m.directionType !== 'transfer') return false;
        if (directionFilter === 'in' && !(m.inAmount > 0)) return false;
        if (directionFilter === 'out' && !(m.outAmount > 0)) return false;
      }
      if (categoryFilter !== 'all' && m.category !== categoryFilter) return false;
      if (methodFilter !== 'all' && m.methodId !== methodFilter) return false;
      if (branchFilter !== 'all' && m.branchId !== branchFilter) return false;
      if (costCenterFilter !== 'all' && m.costCenterId !== costCenterFilter) return false;
      if (q) {
        const hay = `${m.voucherNo} ${m.partyName} ${m.description} ${m.accountLabel} ${m.targetAccountLabel || ''} ${m.methodLabel} ${m.linkedInvoiceNumber || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const totalIn = round2(visibleRows.reduce((s, r) => s + r.inAmount, 0));
    const totalOut = round2(visibleRows.reduce((s, r) => s + r.outAmount, 0));
    const netVisible = round2(totalIn - totalOut);

    return {
      openingBalance,
      periodEndBalance,
      visibleRows,
      totalIn,
      totalOut,
      netVisible
    };
  }, [
    chronologicalMovements,
    dateFrom,
    dateTo,
    directionFilter,
    categoryFilter,
    methodFilter,
    branchFilter,
    costCenterFilter,
    search
  ]);

  const handleVoucherClick = (row: TreasuryMovementItem) => {
    if (row.sourceKind === 'payment' && row.paymentObj) {
      onEditPayment(row.paymentObj);
      return;
    }
    if (row.sourceKind === 'custody') {
      setAccountingSubTab('custody');
      return;
    }
    setInspectedRow(row);
  };

  const handleExport = (format: 'excel' | 'pdf') => {
    const accountTitle = selectedAccount
      ? formatAccountShort(selectedAccount)
      : isAr
      ? 'كل الخزائن والبنوك'
      : 'All Cashboxes & Banks';
    const columns = [
      { header: isAr ? 'التاريخ' : 'Date', key: 'date' },
      { header: isAr ? 'رقم السند' : 'Voucher #', key: 'voucherNo' },
      { header: isAr ? 'النوع' : 'Type', key: 'typeLabel' },
      { header: isAr ? 'الخزنة / البنك' : 'Account', key: 'accountLabel' },
      { header: isAr ? 'الجهة / البيان' : 'Party / Description', key: 'details' },
      { header: isAr ? 'طريقة السداد' : 'Method', key: 'methodLabel' },
      { header: isAr ? 'وارد (+)' : 'In (+)', key: 'inAmount' },
      { header: isAr ? 'صادر (-)' : 'Out (-)', key: 'outAmount' },
      { header: isAr ? 'الرصيد بعد الحركة' : 'Running Balance', key: 'runningBalance' }
    ];

    const rows = periodCalculations.visibleRows.map(r => ({
      date: r.date,
      voucherNo: r.voucherNo,
      typeLabel: isAr ? r.typeLabelAr : r.typeLabelEn,
      accountLabel: r.accountLabel,
      details: `${r.partyName} — ${r.description}`,
      methodLabel: r.methodLabel,
      inAmount:
        r.inAmount > 0
          ? format === 'pdf'
            ? formatCurrency(r.inAmount)
            : r.inAmount
          : r.transferDisplayAmount && r.inAmount === 0 && r.outAmount === 0
          ? format === 'pdf'
            ? `${isAr ? 'نقل' : 'Trf'} ${formatCurrency(r.transferDisplayAmount)}`
            : r.transferDisplayAmount
          : '—',
      outAmount:
        r.outAmount > 0 ? (format === 'pdf' ? formatCurrency(r.outAmount) : r.outAmount) : '—',
      runningBalance: format === 'pdf' ? formatCurrency(r.runningBalance) : r.runningBalance
    }));

    if (format === 'excel') {
      exportToExcel({
        fileName: isAr ? 'كشف_حساب_الخزنة' : 'treasury_statement',
        sheetName: isAr ? 'كشف الخزنة' : 'Treasury Statement',
        columns,
        rows,
        isAr
      });
    } else {
      const summaryText = `${isAr ? 'افتتاحي:' : 'Open:'} ${formatCurrency(periodCalculations.openingBalance)} | ${isAr ? 'وارد (+):' : 'In:'} ${formatCurrency(periodCalculations.totalIn)} | ${isAr ? 'صادر (-):' : 'Out:'} ${formatCurrency(periodCalculations.totalOut)} | ${isAr ? 'ختامي:' : 'Closing:'} ${formatCurrency(periodCalculations.periodEndBalance)}`;
      const periodLabel = dateFrom || dateTo ? `${dateFrom || '...'} → ${dateTo || '...'} | ` : '';
      triggerPdfExport({
        title: `${isAr ? 'كشف حساب الخزنة' : 'Treasury Statement'} — ${accountTitle}`,
        subtitle: `${periodLabel}${summaryText}`,
        companyName: isAr ? settings.name : settings.nameEn || settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber,
        isAr,
        columns,
        rows
      });
    }
  };

  const activeBranches = useMemo(() => branches.filter(b => b.isActive), [branches]);
  const activeCostCenters = useMemo(
    () => costCenters.filter(cc => !cc.isGroup && cc.isActive),
    [costCenters]
  );

  return (
    <div className="space-y-4">
      {/* Top Bar: Select Specific Treasury/Bank + Live Balance Readout */}
      <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                {selectedAccount?.code === '1120' ? (
                  <Landmark className="w-5 h-5" />
                ) : selectedAccount ? (
                  <Vault className="w-5 h-5" />
                ) : (
                  <Wallet className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr ? 'كشف حساب الخزنة والبنوك المبسط' : 'Simplified Treasury Account Statement'}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isAr
                    ? 'اختر خزنة أو حساب بنكي محدد لمراجعة حركاته بالتفصيل ومعرفة الرصيد الفعلي لحظة بلحظة.'
                    : 'Select any cashbox or bank account to review inflows, outflows, and live balance.'}
                </p>
              </div>
            </div>

            <div className="sm:ms-auto min-w-[230px]">
              <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                {isAr ? 'الخزنة / الحساب البنكي المحدد' : 'Selected Cashbox / Bank'}
              </label>
              <select
                value={selectedAccountId}
                onChange={e => onSelectAccountId(e.target.value)}
                className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="all">
                  {isAr
                    ? `كل الخزائن والبنوك (${treasuryAccounts.length})`
                    : `All Cashboxes & Banks (${treasuryAccounts.length})`}
                </option>
                {treasuryAccounts.map(acc => (
                  <option key={acc.id} value={acc.id}>
                    {acc.code} - {isAr ? acc.nameAr : acc.nameEn || acc.nameAr} (
                    {formatCurrency(acc.balance)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Live Current Balance Box */}
          <div className="px-4 py-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-4 min-w-[250px]">
            <div>
              <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                {selectedAccount
                  ? isAr
                    ? 'الرصيد الموجود بالحساب الآن'
                    : 'Current Account Balance'
                  : isAr
                  ? 'إجمالي الموجود بكل الخزائن الآن'
                  : 'Total Available Cash & Banks'}
              </div>
              <div className="text-xl font-extrabold font-mono tabular-nums text-emerald-900 dark:text-emerald-100 mt-0.5">
                {formatCurrency(currentLiveBalance)}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleExport('excel')}
                title={isAr ? 'تصدير إكسل' : 'Export Excel'}
                className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors"
              >
                <FileSpreadsheet className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleExport('pdf')}
                title={isAr ? 'طباعة كشف الحساب PDF' : 'Print Statement PDF'}
                className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/40 transition-colors"
              >
                <Printer className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 4 Clear Period KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {isAr ? 'الرصيد الافتتاحي للفترة' : 'Opening Balance'}
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {formatCurrency(periodCalculations.openingBalance)}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              {dateFrom
                ? isAr
                  ? `الرصيد قبل تاريخ ${dateFrom}`
                  : `Balance before ${dateFrom}`
                : isAr
                ? 'منذ بداية التشغيل'
                : 'From start of records'}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/50">
            <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
              <span>{isAr ? 'إجمالي الوارد (قبض +)' : 'Total Inflow (+)'}</span>
              <ArrowDownLeft className="w-3.5 h-3.5" />
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
              +{formatCurrency(periodCalculations.totalIn)}
            </div>
            <div className="text-[10px] text-emerald-600/80 dark:text-emerald-400/80 mt-0.5">
              {periodCalculations.visibleRows.filter(r => r.inAmount > 0).length}{' '}
              {isAr ? 'حركة إيداع / تحصيل' : 'inflow movements'}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/50">
            <div className="flex items-center justify-between text-[11px] font-semibold text-rose-700 dark:text-rose-400">
              <span>{isAr ? 'إجمالي الصادر (صرف -)' : 'Total Outflow (-)'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums text-rose-700 dark:text-rose-300">
              -{formatCurrency(periodCalculations.totalOut)}
            </div>
            <div className="text-[10px] text-rose-600/80 dark:text-rose-400/80 mt-0.5">
              {periodCalculations.visibleRows.filter(r => r.outAmount > 0).length}{' '}
              {isAr ? 'حركة صرف / مصروف' : 'outflow movements'}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/60">
            <div className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
              {hasDetailFilters
                ? isAr
                  ? 'صافي الحركات المصفاة'
                  : 'Filtered Net Movement'
                : isAr
                ? 'الرصيد الختامي بنهاية الفترة'
                : 'Period Closing Balance'}
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums text-indigo-900 dark:text-white">
              {hasDetailFilters
                ? `${periodCalculations.netVisible >= 0 ? '+' : ''}${formatCurrency(periodCalculations.netVisible)}`
                : formatCurrency(periodCalculations.periodEndBalance)}
            </div>
            <div className="text-[10px] text-indigo-600/80 dark:text-indigo-300/80 mt-0.5">
              {dateTo
                ? `${isAr ? 'حتى تاريخ' : 'As of'} ${dateTo}`
                : `${isAr ? 'الرصيد الفعلي الآن:' : 'Live now:'} ${formatCurrency(currentLiveBalance)}`}
            </div>
          </div>
        </div>

        {/* Rich Yet Simple Filters Strip */}
        <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Quick Period Presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 me-1">
                <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                {isAr ? 'الفترة:' : 'Period:'}
              </span>
              {[
                { id: 'all' as const, label: isAr ? 'الكل' : 'All Time' },
                { id: 'today' as const, label: isAr ? 'اليوم' : 'Today' },
                { id: 'week' as const, label: isAr ? 'آخر 7 أيام' : 'Last 7 Days' },
                { id: 'month' as const, label: isAr ? 'هذا الشهر' : 'This Month' },
                { id: 'last_month' as const, label: isAr ? 'الشهر الماضي' : 'Last Month' }
              ].map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPeriodPreset(p.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                    periodPreset === p.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {(hasDetailFilters || dateFrom || dateTo) && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{isAr ? 'إعادة ضبط الفلاتر' : 'Reset Filters'}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            {/* Search */}
            <div className="relative lg:col-span-2">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={
                  isAr
                    ? 'ابحث برقم السند، العميل، المورد، البيان، أو المرجع...'
                    : 'Search voucher #, party, remarks, ref...'
                }
                className="w-full ps-8 pe-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            {/* Custom Date From */}
            <div>
              <input
                type="date"
                value={dateFrom}
                onChange={e => {
                  setDateFrom(e.target.value);
                  setPeriodPreset('all');
                }}
                aria-label={isAr ? 'من تاريخ' : 'Date from'}
                title={isAr ? 'من تاريخ' : 'Date from'}
                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            {/* Custom Date To */}
            <div>
              <input
                type="date"
                value={dateTo}
                onChange={e => {
                  setDateTo(e.target.value);
                  setPeriodPreset('all');
                }}
                aria-label={isAr ? 'إلى تاريخ' : 'Date to'}
                title={isAr ? 'إلى تاريخ' : 'Date to'}
                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            {/* Direction Filter */}
            <div>
              <select
                value={directionFilter}
                onChange={e => setDirectionFilter(e.target.value as DirectionFilter)}
                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="all">{isAr ? 'كل الحركات (وارد وصادر)' : 'All Directions'}</option>
                <option value="in">{isAr ? 'الوارد فقط (قبض +)' : 'Inflows Only (+)'}</option>
                <option value="out">{isAr ? 'الصادر فقط (صرف -)' : 'Outflows Only (-)'}</option>
                <option value="transfer">{isAr ? 'التحويلات الداخلية فقط' : 'Transfers Only'}</option>
              </select>
            </div>

            {/* Category Filter */}
            <div>
              <select
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value as CategoryFilter)}
                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="all">{isAr ? 'كل التصنيفات / الجهات' : 'All Categories'}</option>
                <option value="client">{isAr ? 'تحصيلات العملاء' : 'Clients'}</option>
                <option value="supplier">{isAr ? 'مدفوعات الموردين' : 'Suppliers'}</option>
                <option value="expense">{isAr ? 'مصروفات ونفقات' : 'Expenses'}</option>
                <option value="custody">{isAr ? 'العهد النقدية' : 'Petty Cash / Custody'}</option>
                <option value="transfer">{isAr ? 'نقل داخلي بين الحسابات' : 'Internal Transfers'}</option>
                <option value="pos">{isAr ? 'مبيعات الكاشير (POS)' : 'POS Sales'}</option>
                <option value="journal">{isAr ? 'قيود يومية مباشرة' : 'Direct Journals'}</option>
              </select>
            </div>
          </div>

          {/* Extra Optional Row: Payment Method, Branch, Cost Center */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <Filter className="w-3 h-3" />
              {isAr ? 'تصفية إضافية:' : 'More:'}
            </span>
            <select
              value={methodFilter}
              onChange={e => setMethodFilter(e.target.value)}
              className="px-2.5 py-1 text-[11px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            >
              <option value="all">{isAr ? 'كل طرق الدفع' : 'All Methods'}</option>
              {paymentMethods.map(pm => (
                <option key={pm.id} value={pm.code}>
                  {isAr ? pm.nameAr : pm.nameEn || pm.nameAr}
                </option>
              ))}
            </select>

            {activeBranches.length > 1 && (
              <select
                value={branchFilter}
                onChange={e => setBranchFilter(e.target.value)}
                className="px-2.5 py-1 text-[11px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="all">{isAr ? 'كل الفروع' : 'All Branches'}</option>
                {activeBranches.map(b => (
                  <option key={b.id} value={b.id}>
                    {isAr ? b.nameAr : b.nameEn || b.nameAr}
                  </option>
                ))}
              </select>
            )}

            {activeCostCenters.length > 0 && (
              <select
                value={costCenterFilter}
                onChange={e => setCostCenterFilter(e.target.value)}
                className="px-2.5 py-1 text-[11px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="all">{isAr ? 'كل مراكز التكلفة' : 'All Cost Centers'}</option>
                {activeCostCenters.map(cc => (
                  <option key={cc.id} value={cc.id}>
                    {cc.code} - {isAr ? cc.nameAr : cc.nameEn || cc.nameAr}
                  </option>
                ))}
              </select>
            )}

            <span className="ms-auto text-[11px] text-slate-500 dark:text-slate-400">
              {isAr ? 'عدد الحركات المعروضة:' : 'Rows:'}{' '}
              <strong className="font-mono text-slate-900 dark:text-white">
                {periodCalculations.visibleRows.length}
              </strong>
            </span>
          </div>
        </div>

        {/* Simplified Chronological Statement Table */}
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-xs text-start">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'التاريخ' : 'Date'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'رقم السند' : 'Voucher #'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'النوع' : 'Type'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الحساب' : 'Account'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الجهة / البيان والتفاصيل' : 'Party & Description'}</th>
                <th className="py-2.5 px-3 text-end font-semibold text-emerald-700 dark:text-emerald-400">
                  {isAr ? 'وارد (+)' : 'In (+)'}
                </th>
                <th className="py-2.5 px-3 text-end font-semibold text-rose-700 dark:text-rose-400">
                  {isAr ? 'صادر (-)' : 'Out (-)'}
                </th>
                <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الرصيد' : 'Balance'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {dateFrom && (
                <tr className="bg-slate-50/80 dark:bg-slate-800/30 font-semibold text-slate-600 dark:text-slate-300">
                  <td className="py-2.5 px-3 tabular-nums">{dateFrom}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-400">—</td>
                  <td className="py-2.5 px-3" colSpan={3}>
                    {isAr ? 'الرصيد الافتتاحي المرحل قبل بداية الفترة' : 'Opening Balance Brought Forward'}
                  </td>
                  <td className="py-2.5 px-3 text-end font-mono">—</td>
                  <td className="py-2.5 px-3 text-end font-mono">—</td>
                  <td className="py-2.5 px-3 text-end font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(periodCalculations.openingBalance)}
                  </td>
                </tr>
              )}

              {periodCalculations.visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    {isAr
                      ? 'لا توجد حركات مالية مطابقة للفترة أو الفلاتر المحددة.'
                      : 'No treasury movements match the selected filters.'}
                  </td>
                </tr>
              ) : (
                periodCalculations.visibleRows.map(row => {
                  const isIn = row.inAmount > 0;
                  const isOut = row.outAmount > 0;
                  return (
                    <tr
                      key={row.id}
                      onClick={() => handleVoucherClick(row)}
                      className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {row.date}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            handleVoucherClick(row);
                          }}
                          className="inline-flex items-center gap-1 font-mono font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          <FileText className="w-3 h-3 shrink-0" />
                          <span>{row.voucherNo}</span>
                        </button>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {row.directionType === 'transfer' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded">
                            <ArrowLeftRight className="w-3 h-3" />
                            <span>{isAr ? row.typeLabelAr : row.typeLabelEn}</span>
                          </span>
                        ) : row.category === 'custody' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded">
                            <Briefcase className="w-3 h-3" />
                            <span>{isAr ? row.typeLabelAr : row.typeLabelEn}</span>
                          </span>
                        ) : row.category === 'pos' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-700 dark:text-cyan-300 bg-cyan-50 dark:bg-cyan-950/40 px-2 py-0.5 rounded">
                            <Store className="w-3 h-3" />
                            <span>{isAr ? row.typeLabelAr : row.typeLabelEn}</span>
                          </span>
                        ) : isIn ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
                            <ArrowDownLeft className="w-3 h-3" />
                            <span>{isAr ? row.typeLabelAr : row.typeLabelEn}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded">
                            <ArrowUpRight className="w-3 h-3" />
                            <span>{isAr ? row.typeLabelAr : row.typeLabelEn}</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {row.accountLabel}
                      </td>
                      <td className="py-3 px-3 max-w-[300px]">
                        <div className="font-semibold text-slate-900 dark:text-white truncate">
                          {row.partyName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {row.description} • <span className="text-slate-400">{row.methodLabel}</span>
                          {row.costCenterName ? ` • ${row.costCenterName}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-end font-mono font-bold tabular-nums whitespace-nowrap">
                        {isIn ? (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            +{formatCurrency(row.inAmount)}
                          </span>
                        ) : row.transferDisplayAmount && !isIn && !isOut ? (
                          <span className="text-[11px] text-indigo-500 dark:text-indigo-400">
                            ({formatCurrency(row.transferDisplayAmount)})
                          </span>
                        ) : (
                          <span className="text-slate-300 dark:text-slate-700">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-end font-mono font-bold tabular-nums whitespace-nowrap">
                        {isOut ? (
                          <span className="text-rose-600 dark:text-rose-400">
                            -{formatCurrency(row.outAmount)}
                          </span>
                        ) : (
                          <span className="text-slate-300 dark:text-slate-700">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-end font-mono font-bold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                        {formatCurrency(row.runningBalance)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-t-2 border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white">
                <td colSpan={5} className="py-3 px-3 text-xs">
                  {hasDetailFilters
                    ? isAr
                      ? 'إجمالي الحركات المطابقة للبحث والفلتر'
                      : 'Filtered Period Totals'
                    : isAr
                    ? 'الإجمالي والرصيد الختامي'
                    : 'Totals & Closing Balance'}
                </td>
                <td className="py-3 px-3 text-end font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                  +{formatCurrency(periodCalculations.totalIn)}
                </td>
                <td className="py-3 px-3 text-end font-mono tabular-nums text-rose-700 dark:text-rose-400">
                  -{formatCurrency(periodCalculations.totalOut)}
                </td>
                <td className="py-3 px-3 text-end font-mono tabular-nums text-indigo-700 dark:text-indigo-300">
                  {hasDetailFilters
                    ? `${periodCalculations.netVisible >= 0 ? '+' : ''}${formatCurrency(periodCalculations.netVisible)}`
                    : formatCurrency(periodCalculations.periodEndBalance)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Lightweight Detail Modal for Non-Voucher Rows (POS / Journal) */}
      {inspectedRow && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setInspectedRow(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <div className="text-xs font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                  {inspectedRow.voucherNo}
                </div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                  {isAr ? inspectedRow.typeLabelAr : inspectedRow.typeLabelEn}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setInspectedRow(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">{isAr ? 'التاريخ:' : 'Date:'}</span>
                <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                  {inspectedRow.date}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">{isAr ? 'الحساب:' : 'Account:'}</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {inspectedRow.accountLabel}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">{isAr ? 'الطرف:' : 'Party:'}</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {inspectedRow.partyName}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">{isAr ? 'القيمة:' : 'Amount:'}</span>
                <span
                  className={`font-mono font-bold ${
                    inspectedRow.inAmount > 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {inspectedRow.inAmount > 0
                    ? `+${formatCurrency(inspectedRow.inAmount)}`
                    : `-${formatCurrency(inspectedRow.outAmount)}`}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300">
                {inspectedRow.description}
              </div>
              {inspectedRow.linkedInvoiceId && (
                <button
                  type="button"
                  onClick={() => {
                    const inv = invoices.find(i => i.id === inspectedRow.linkedInvoiceId);
                    setInspectedRow(null);
                    if (inv) openInvoiceModal('invoice', inv);
                  }}
                  className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition-colors"
                >
                  {isAr ? 'فتح الفاتورة المرتبطة' : 'Open Linked Invoice'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
