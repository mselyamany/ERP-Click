import React, { useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { PartySearchSelect } from '../../components/Common/PartySearchSelect';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { ReportDateRangeFilter, formatReportPeriodLabel } from '../../components/Common/ReportDateRangeFilter';
import { SendActionMenu } from '../../components/Common/SendActionMenu';
import { exportToExcel, getExportRecords, triggerPdfExport } from '../../utils/exportUtils';
import {
  BookText,
  Search,
  RotateCcw,
  FileSpreadsheet,
  FileDown,
  TrendingUp,
  TrendingDown,
  Scale,
  Layers,
  X,
  Building2,
  GitBranch,
  Target,
  ExternalLink,
  Calendar,
  Hash,
  Users,
  Truck,
  UserCheck,
  Printer,
  FileText,
  Phone,
  Mail
} from 'lucide-react';

type VoucherCategory = 'journal' | 'payment' | 'sales_invoice' | 'purchase_invoice' | 'pos_invoice';
type GroupByMode = 'chronological' | 'account' | 'voucher';
type LedgerViewMode = 'gl' | 'client' | 'supplier' | 'employee';
type StatementDisplayMode = 'summary' | 'details';

interface StatementDetailLine {
  label: string;
  qty?: number | string;
  unitPrice?: number;
  tax?: number;
  total?: number;
  note?: string;
}

interface PartyStatementRow {
  id: string;
  date: string;
  docTypeKey: 'invoice' | 'return' | 'pos' | 'pos_return' | 'payment' | 'bill' | 'bill_return' | 'payroll' | 'expense_claim' | 'hr_adjustment' | 'journal';
  docTypeLabelAr: string;
  docTypeLabelEn: string;
  referenceNo: string;
  description: string;
  debit: number;
  credit: number;
  runningBalance: number;
  statusLabel?: string;
  paymentMethodLabel?: string;
  againstAccount?: string;
  costCenterName?: string;
  branchName?: string;
  notes?: string;
  detailLines?: StatementDetailLine[];
  informationalOnly?: boolean;
}

export interface GeneralLedgerRow {
  id: string;
  postingDate: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  accountRootType: 'Asset' | 'Liability' | 'Equity' | 'Income' | 'Expense';
  debit: number;
  credit: number;
  balanceDelta: number;
  voucherType: VoucherCategory;
  voucherTypeLabelAr: string;
  voucherTypeLabelEn: string;
  voucherNo: string;
  sourceId: string;
  againstAccount: string;
  partyType?: string;
  partyId?: string;
  partyName?: string;
  costCenterId?: string;
  costCenterName?: string;
  branchId?: string;
  branchName?: string;
  remarks: string;
  runningBalance: number;
}

interface GeneralLedgerTabProps {
  initialViewMode?: LedgerViewMode;
  initialPartyId?: string;
  initialAccountId?: string;
  modalMode?: boolean;
}

export const GeneralLedgerTab: React.FC<GeneralLedgerTabProps> = ({
  initialViewMode,
  initialPartyId,
  initialAccountId,
  modalMode = false
}) => {
  const {
    chartOfAccounts,
    journalEntries,
    paymentEntries,
    custodies,
    invoices,
    purchaseInvoices,
    posInvoices,
    paymentMethods,
    costCenters,
    branches,
    clients,
    suppliers,
    employees,
    salarySlips,
    employeeExpenseClaims,
    hrPenaltiesRewards,
    settings,
    activeCompany,
    formatCurrency,
    getExpenseCategoryLabel,
    setAccountingSubTab,
    openInvoiceModal,
    openPurchaseInvoiceModal,
    openPaymentVoucher,
    language
  } = useErp();

  const handleOpenReferencedDocument = (docType: string | undefined, refNo: string, sourceId?: string) => {
    if (!refNo) return false;
    if (docType === 'sales_invoice' || docType === 'invoice' || docType === 'return') {
      const matched = invoices.find(inv => (sourceId && inv.id === sourceId) || inv.number === refNo);
      if (matched) {
        openInvoiceModal(matched.type, matched);
        return true;
      }
    }
    if (docType === 'purchase_invoice' || docType === 'bill' || docType === 'bill_return') {
      const matched = purchaseInvoices.find(b => (sourceId && b.id === sourceId) || b.billNumber === refNo);
      if (matched) {
        openPurchaseInvoiceModal(matched);
        return true;
      }
    }
    if (docType === 'payment') {
      const matched = paymentEntries.find(p => (sourceId && p.id === sourceId) || p.paymentNumber === refNo);
      if (matched) {
        openPaymentVoucher(matched);
        return true;
      }
    }
    return false;
  };

  const isAr = language === 'ar';

  // Top Ledger / Party Statement Mode
  const [ledgerViewMode, setLedgerViewMode] = useState<LedgerViewMode>(initialViewMode || 'gl');
  const [selectedClientId, setSelectedClientId] = useState<string>(
    initialViewMode === 'client' && initialPartyId ? initialPartyId : ''
  );
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(
    initialViewMode === 'supplier' && initialPartyId ? initialPartyId : ''
  );
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>(
    initialViewMode === 'employee' && initialPartyId ? initialPartyId : ''
  );

  React.useEffect(() => {
    if (initialViewMode) setLedgerViewMode(initialViewMode);
    if (initialPartyId) {
      if (initialViewMode === 'client') setSelectedClientId(initialPartyId);
      else if (initialViewMode === 'supplier') setSelectedSupplierId(initialPartyId);
      else if (initialViewMode === 'employee') setSelectedEmployeeId(initialPartyId);
    }
    if (initialAccountId) {
      setAccountFilter(initialAccountId);
    }
  }, [initialViewMode, initialPartyId, initialAccountId]);
  const [statementDisplayMode, setStatementDisplayMode] = useState<StatementDisplayMode>('summary');
  const [statementSearch, setStatementSearch] = useState('');
  const [inspectedStatementRow, setInspectedStatementRow] = useState<PartyStatementRow | null>(null);
  const [isPrintStatementOpen, setIsPrintStatementOpen] = useState(false);

  // Filters (ERPNext General Ledger style)
  const [accountFilter, setAccountFilter] = useState<string>(initialAccountId || 'all');
  const [costCenterFilter, setCostCenterFilter] = useState<string>('all');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [voucherTypeFilter, setVoucherTypeFilter] = useState<'all' | VoucherCategory>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [groupBy, setGroupBy] = useState<GroupByMode>('chronological');

  // Row selection & drill-down modal
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [inspectedVoucherKey, setInspectedVoucherKey] = useState<string | null>(null);

  // Account lookup helpers
  const sortedAccounts = useMemo(
    () => [...chartOfAccounts].sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true })),
    [chartOfAccounts]
  );

  const findAccountByIdOrCode = useMemo(() => {
    return (idOrCode?: string, fallbackCode?: string) => {
      if (idOrCode) {
        const direct = chartOfAccounts.find(a => a.id === idOrCode || a.code === idOrCode);
        if (direct) return direct;
      }
      if (fallbackCode) {
        const byCode = chartOfAccounts.find(a => a.code === fallbackCode && !a.isGroup);
        if (byCode) return byCode;
      }
      return undefined;
    };
  }, [chartOfAccounts]);

  const resolveAccountInfo = (
    idOrCode: string | undefined,
    fallbackCode: string,
    fallbackNameAr: string,
    fallbackNameEn: string,
    fallbackRootType: 'Asset' | 'Liability' | 'Equity' | 'Income' | 'Expense'
  ) => {
    const acc = findAccountByIdOrCode(idOrCode, fallbackCode);
    if (acc) {
      return {
        id: acc.id,
        code: acc.code,
        name: isAr ? acc.nameAr : acc.nameEn || acc.nameAr,
        rootType: acc.rootType
      };
    }
    return {
      id: idOrCode || `virtual-${fallbackCode}`,
      code: fallbackCode,
      name: isAr ? fallbackNameAr : fallbackNameEn,
      rootType: fallbackRootType
    };
  };

  // Descendant resolver when a Group Account is selected
  const matchingAccountIds = useMemo<Set<string> | null>(() => {
    if (accountFilter === 'all') return null;
    const selectedAcc = chartOfAccounts.find(a => a.id === accountFilter);
    if (!selectedAcc) return new Set([accountFilter]);
    if (!selectedAcc.isGroup) return new Set([selectedAcc.id]);

    const ids = new Set<string>([selectedAcc.id]);
    let added = true;
    while (added) {
      added = false;
      chartOfAccounts.forEach(a => {
        if (a.parentId && ids.has(a.parentId) && !ids.has(a.id)) {
          ids.add(a.id);
          added = true;
        }
      });
    }
    return ids;
  }, [accountFilter, chartOfAccounts]);

  // Build unified Double-Entry GL records across all Accounting, Sales, Purchasing & POS sources
  const rawGlEntries = useMemo<Omit<GeneralLedgerRow, 'runningBalance'>[]>(() => {
    const entries: Omit<GeneralLedgerRow, 'runningBalance'>[] = [];
    const journalRefs = new Set<string>();

    // 1. Submitted Journal Entries (manual, stock reconciliation, HR expenses, payroll)
    journalEntries
      .filter(j => j.status === 'submitted')
      .forEach(je => {
        if (je.reference) journalRefs.add(je.reference);
        const postingDate = je.postingDate || je.date;

        je.lines.forEach((line, idx) => {
          const debit = Math.round((Number(line.debit) || 0) * 100) / 100;
          const credit = Math.round((Number(line.credit) || 0) * 100) / 100;
          if (debit === 0 && credit === 0) return;

          const acc = findAccountByIdOrCode(line.accountId, line.accountCode);
          const accName = acc
            ? isAr
              ? acc.nameAr
              : acc.nameEn || acc.nameAr
            : line.accountName || line.accountCode;
          const againstAccounts = je.lines
            .filter((_, otherIdx) => otherIdx !== idx)
            .map(l => {
              const otherAcc = findAccountByIdOrCode(l.accountId, l.accountCode);
              return otherAcc ? `${otherAcc.code} ${isAr ? otherAcc.nameAr : otherAcc.nameEn || otherAcc.nameAr}` : l.accountName;
            })
            .filter(Boolean);

          entries.push({
            id: `gl-je-${je.id}-${line.id || idx}`,
            postingDate,
            accountId: acc?.id || line.accountId,
            accountCode: acc?.code || line.accountCode || '—',
            accountName: accName,
            accountRootType: acc?.rootType || 'Asset',
            debit,
            credit,
            balanceDelta: debit - credit,
            voucherType: 'journal',
            voucherTypeLabelAr: 'قيد يومية',
            voucherTypeLabelEn: 'Journal Entry',
            voucherNo: je.entryNumber,
            sourceId: je.id,
            againstAccount: Array.from(new Set(againstAccounts)).slice(0, 2).join(' ، ') || '—',
            costCenterId: line.costCenterId,
            costCenterName: line.costCenterName,
            branchId: je.branchId,
            branchName: je.branchName,
            remarks: line.notes || je.remarks || je.reference || '—'
          });
        });
      });

    // 2. Confirmed Payment Entries (not already posted as a Journal Entry)
    paymentEntries
      .filter(p => p.status !== 'draft' && p.status !== 'cancelled' && !journalRefs.has(p.paymentNumber))
      .forEach(pay => {
        const amt = Math.round((Number(pay.amount) || 0) * 100) / 100;
        if (amt <= 0) return;

        const cashOrBank = resolveAccountInfo(
          pay.bankOrCashAccountId,
          pay.modeOfPayment === 'cash' ? '1110' : '1120',
          pay.modeOfPayment === 'cash' ? 'النقدية والصندوق' : 'الحساب البنكي',
          pay.modeOfPayment === 'cash' ? 'Cash on Hand' : 'Bank Account',
          'Asset'
        );

        if (pay.type === 'transfer') {
          const targetCashOrBank = resolveAccountInfo(
            pay.targetBankOrCashAccountId,
            cashOrBank.code === '1110' ? '1120' : '1110',
            'الحساب البنكي',
            'Bank Account',
            'Asset'
          );
          const transferRemarks =
            pay.remarks ||
            `${isAr ? 'نقل داخلي من' : 'Internal transfer from'} ${cashOrBank.name} ${isAr ? 'إلى' : 'to'} ${targetCashOrBank.name}`;

          // Leg 1: Debit target account
          entries.push({
            id: `gl-pay-${pay.id}-1`,
            postingDate: pay.date,
            accountId: targetCashOrBank.id,
            accountCode: targetCashOrBank.code,
            accountName: targetCashOrBank.name,
            accountRootType: targetCashOrBank.rootType,
            debit: amt,
            credit: 0,
            balanceDelta: amt,
            voucherType: 'payment',
            voucherTypeLabelAr: 'نقل داخلي',
            voucherTypeLabelEn: 'Internal Transfer',
            voucherNo: pay.paymentNumber,
            sourceId: pay.id,
            againstAccount: `${cashOrBank.code} ${cashOrBank.name}`,
            partyType: isAr ? 'تحويل داخلي' : 'Transfer',
            partyName: pay.partyName,
            costCenterId: pay.costCenterId,
            costCenterName: pay.costCenterName,
            branchId: pay.branchId,
            branchName: pay.branchName,
            remarks: transferRemarks
          });

          // Leg 2: Credit source account
          entries.push({
            id: `gl-pay-${pay.id}-2`,
            postingDate: pay.date,
            accountId: cashOrBank.id,
            accountCode: cashOrBank.code,
            accountName: cashOrBank.name,
            accountRootType: cashOrBank.rootType,
            debit: 0,
            credit: amt,
            balanceDelta: -amt,
            voucherType: 'payment',
            voucherTypeLabelAr: 'نقل داخلي',
            voucherTypeLabelEn: 'Internal Transfer',
            voucherNo: pay.paymentNumber,
            sourceId: pay.id,
            againstAccount: `${targetCashOrBank.code} ${targetCashOrBank.name}`,
            partyType: isAr ? 'تحويل داخلي' : 'Transfer',
            partyName: pay.partyName,
            costCenterId: pay.costCenterId,
            costCenterName: pay.costCenterName,
            branchId: pay.branchId,
            branchName: pay.branchName,
            remarks: transferRemarks
          });
          return;
        }

        const counterAcc =
          pay.partyType === 'client'
            ? resolveAccountInfo(undefined, '1130', 'ذمم العملاء', 'Accounts Receivable', 'Asset')
            : pay.partyType === 'supplier'
            ? resolveAccountInfo(undefined, '2110', 'ذمم الموردين', 'Accounts Payable', 'Liability')
            : resolveAccountInfo(
                pay.category,
                '5200',
                pay.category ? getExpenseCategoryLabel(pay.category) : 'مصروفات التشغيل',
                pay.category ? getExpenseCategoryLabel(pay.category) : 'Operating Expenses',
                'Expense'
              );

        const isReceive = pay.type === 'receive';
        const partyRole =
          pay.partyType === 'client'
            ? isAr ? 'عميل' : 'Client'
            : pay.partyType === 'supplier'
            ? isAr ? 'مورد' : 'Supplier'
            : pay.partyType === 'employee'
            ? isAr ? 'موظف' : 'Employee'
            : isAr ? 'طرف آخر' : 'Other';

        const remarks =
          pay.remarks ||
          `${isReceive ? (isAr ? 'سند قبض من' : 'Receipt from') : isAr ? 'سند صرف إلى' : 'Payment to'} ${pay.partyName}`;

        // Leg 1: Cash / Bank
        entries.push({
          id: `gl-pay-${pay.id}-1`,
          postingDate: pay.date,
          accountId: cashOrBank.id,
          accountCode: cashOrBank.code,
          accountName: cashOrBank.name,
          accountRootType: cashOrBank.rootType,
          debit: isReceive ? amt : 0,
          credit: isReceive ? 0 : amt,
          balanceDelta: isReceive ? amt : -amt,
          voucherType: 'payment',
          voucherTypeLabelAr: isReceive ? 'سند قبض' : 'سند صرف',
          voucherTypeLabelEn: isReceive ? 'Payment Receipt' : 'Payment Entry',
          voucherNo: pay.paymentNumber,
          sourceId: pay.id,
          againstAccount: `${counterAcc.code} ${counterAcc.name}`,
          partyType: partyRole,
          partyName: pay.partyName,
          costCenterId: pay.costCenterId,
          costCenterName: pay.costCenterName,
          branchId: pay.branchId,
          branchName: pay.branchName,
          remarks
        });

        // Leg 2: Counterparty / Expense Account
        entries.push({
          id: `gl-pay-${pay.id}-2`,
          postingDate: pay.date,
          accountId: counterAcc.id,
          accountCode: counterAcc.code,
          accountName: counterAcc.name,
          accountRootType: counterAcc.rootType,
          debit: isReceive ? 0 : amt,
          credit: isReceive ? amt : 0,
          balanceDelta: isReceive ? -amt : amt,
          voucherType: 'payment',
          voucherTypeLabelAr: isReceive ? 'سند قبض' : 'سند صرف',
          voucherTypeLabelEn: isReceive ? 'Payment Receipt' : 'Payment Entry',
          voucherNo: pay.paymentNumber,
          sourceId: pay.id,
          againstAccount: `${cashOrBank.code} ${cashOrBank.name}`,
          partyType: partyRole,
          partyName: pay.partyName,
          costCenterId: pay.costCenterId,
          costCenterName: pay.costCenterName,
          branchId: pay.branchId,
          branchName: pay.branchName,
          remarks
        });
      });

    // 2B. Confirmed Petty Cash / Custody Transactions (العهد النقدية فقط)
    custodies
      .filter(c => (c.custodyKind || 'cash') !== 'asset')
      .forEach(custody => {
      const custodyAcc = resolveAccountInfo(
        custody.custodyAccountId,
        '1160',
        'العهد النقدية وسلف الموظفين',
        'Petty Cash & Custodies',
        'Asset'
      );
      (custody.transactions || [])
        .filter(tx => tx.status === 'confirmed')
        .forEach(tx => {
          const amt = Math.round((Number(tx.amount) || 0) * 100) / 100;
          if (amt <= 0) return;

          const vLabelAr =
            tx.type === 'issue'
              ? 'صرف عهدة'
              : tx.type === 'topup'
              ? 'تعزيز عهدة'
              : tx.type === 'settlement'
              ? 'تسوية عهدة'
              : 'رد عهدة';
          const vLabelEn =
            tx.type === 'issue'
              ? 'Custody Issue'
              : tx.type === 'topup'
              ? 'Custody Top-up'
              : tx.type === 'settlement'
              ? 'Custody Settlement'
              : 'Custody Return';

          if (tx.type === 'issue' || tx.type === 'topup') {
            const srcCash = resolveAccountInfo(
              tx.bankOrCashAccountId || custody.sourceCashAccountId,
              '1110',
              'النقدية والصندوق',
              'Cash on Hand',
              'Asset'
            );
            entries.push({
              id: `gl-cust-${tx.id}-1`,
              postingDate: tx.date,
              accountId: custodyAcc.id,
              accountCode: custodyAcc.code,
              accountName: custodyAcc.name,
              accountRootType: custodyAcc.rootType,
              debit: amt,
              credit: 0,
              balanceDelta: amt,
              voucherType: 'payment',
              voucherTypeLabelAr: vLabelAr,
              voucherTypeLabelEn: vLabelEn,
              voucherNo: custody.custodyNumber,
              sourceId: custody.id,
              againstAccount: `${srcCash.code} ${srcCash.name}`,
              partyType: isAr ? 'مسؤول العهدة' : 'Custodian',
              partyName: custody.custodianName,
              costCenterId: tx.costCenterId || custody.costCenterId,
              costCenterName: tx.costCenterName || custody.costCenterName,
              branchId: tx.branchId || custody.branchId,
              branchName: tx.branchName || custody.branchName,
              remarks: tx.description
            });
            entries.push({
              id: `gl-cust-${tx.id}-2`,
              postingDate: tx.date,
              accountId: srcCash.id,
              accountCode: srcCash.code,
              accountName: srcCash.name,
              accountRootType: srcCash.rootType,
              debit: 0,
              credit: amt,
              balanceDelta: -amt,
              voucherType: 'payment',
              voucherTypeLabelAr: vLabelAr,
              voucherTypeLabelEn: vLabelEn,
              voucherNo: custody.custodyNumber,
              sourceId: custody.id,
              againstAccount: `${custodyAcc.code} ${custodyAcc.name}`,
              partyType: isAr ? 'مسؤول العهدة' : 'Custodian',
              partyName: custody.custodianName,
              costCenterId: tx.costCenterId || custody.costCenterId,
              costCenterName: tx.costCenterName || custody.costCenterName,
              branchId: tx.branchId || custody.branchId,
              branchName: tx.branchName || custody.branchName,
              remarks: tx.description
            });
          } else if (tx.type === 'settlement') {
            const expAcc = resolveAccountInfo(
              tx.expenseAccountId || tx.expenseCategory,
              '5300',
              tx.expenseCategory ? getExpenseCategoryLabel(tx.expenseCategory) : 'مصروفات التشغيل',
              tx.expenseCategory ? getExpenseCategoryLabel(tx.expenseCategory) : 'Operating Expenses',
              'Expense'
            );
            entries.push({
              id: `gl-cust-${tx.id}-1`,
              postingDate: tx.date,
              accountId: expAcc.id,
              accountCode: expAcc.code,
              accountName: expAcc.name,
              accountRootType: expAcc.rootType,
              debit: amt,
              credit: 0,
              balanceDelta: amt,
              voucherType: 'payment',
              voucherTypeLabelAr: vLabelAr,
              voucherTypeLabelEn: vLabelEn,
              voucherNo: custody.custodyNumber,
              sourceId: custody.id,
              againstAccount: `${custodyAcc.code} ${custodyAcc.name}`,
              partyType: isAr ? 'مسؤول العهدة' : 'Custodian',
              partyName: custody.custodianName,
              costCenterId: tx.costCenterId || custody.costCenterId,
              costCenterName: tx.costCenterName || custody.costCenterName,
              branchId: tx.branchId || custody.branchId,
              branchName: tx.branchName || custody.branchName,
              remarks: tx.description
            });
            entries.push({
              id: `gl-cust-${tx.id}-2`,
              postingDate: tx.date,
              accountId: custodyAcc.id,
              accountCode: custodyAcc.code,
              accountName: custodyAcc.name,
              accountRootType: custodyAcc.rootType,
              debit: 0,
              credit: amt,
              balanceDelta: -amt,
              voucherType: 'payment',
              voucherTypeLabelAr: vLabelAr,
              voucherTypeLabelEn: vLabelEn,
              voucherNo: custody.custodyNumber,
              sourceId: custody.id,
              againstAccount: `${expAcc.code} ${expAcc.name}`,
              partyType: isAr ? 'مسؤول العهدة' : 'Custodian',
              partyName: custody.custodianName,
              costCenterId: tx.costCenterId || custody.costCenterId,
              costCenterName: tx.costCenterName || custody.costCenterName,
              branchId: tx.branchId || custody.branchId,
              branchName: tx.branchName || custody.branchName,
              remarks: tx.description
            });
          } else if (tx.type === 'return') {
            const retCash = resolveAccountInfo(
              tx.bankOrCashAccountId || custody.sourceCashAccountId,
              '1110',
              'النقدية والصندوق',
              'Cash on Hand',
              'Asset'
            );
            entries.push({
              id: `gl-cust-${tx.id}-1`,
              postingDate: tx.date,
              accountId: retCash.id,
              accountCode: retCash.code,
              accountName: retCash.name,
              accountRootType: retCash.rootType,
              debit: amt,
              credit: 0,
              balanceDelta: amt,
              voucherType: 'payment',
              voucherTypeLabelAr: vLabelAr,
              voucherTypeLabelEn: vLabelEn,
              voucherNo: custody.custodyNumber,
              sourceId: custody.id,
              againstAccount: `${custodyAcc.code} ${custodyAcc.name}`,
              partyType: isAr ? 'مسؤول العهدة' : 'Custodian',
              partyName: custody.custodianName,
              costCenterId: tx.costCenterId || custody.costCenterId,
              costCenterName: tx.costCenterName || custody.costCenterName,
              branchId: tx.branchId || custody.branchId,
              branchName: tx.branchName || custody.branchName,
              remarks: tx.description
            });
            entries.push({
              id: `gl-cust-${tx.id}-2`,
              postingDate: tx.date,
              accountId: custodyAcc.id,
              accountCode: custodyAcc.code,
              accountName: custodyAcc.name,
              accountRootType: custodyAcc.rootType,
              debit: 0,
              credit: amt,
              balanceDelta: -amt,
              voucherType: 'payment',
              voucherTypeLabelAr: vLabelAr,
              voucherTypeLabelEn: vLabelEn,
              voucherNo: custody.custodyNumber,
              sourceId: custody.id,
              againstAccount: `${retCash.code} ${retCash.name}`,
              partyType: isAr ? 'مسؤول العهدة' : 'Custodian',
              partyName: custody.custodianName,
              costCenterId: tx.costCenterId || custody.costCenterId,
              costCenterName: tx.costCenterName || custody.costCenterName,
              branchId: tx.branchId || custody.branchId,
              branchName: tx.branchName || custody.branchName,
              remarks: tx.description
            });
          }
        });
    });

    // 3. Sales Invoices (issued / non-draft / non-cancelled)
    const activeInvoiceIds = new Set<string>();
    invoices
      .filter(inv => inv.type === 'invoice' && inv.status !== 'draft' && inv.status !== 'cancelled')
      .forEach(inv => {
        activeInvoiceIds.add(inv.id);
        if (journalRefs.has(inv.number)) return;

        const grandTotal = Math.round((Number(inv.grandTotal) || 0) * 100) / 100;
        const taxAmt = Math.round((Number(inv.totalTax) || 0) * 100) / 100;
        const netSales = Math.max(0, Math.round((grandTotal - taxAmt) * 100) / 100);
        if (grandTotal <= 0) return;

        const arAcc = resolveAccountInfo(undefined, '1130', 'ذمم العملاء', 'Accounts Receivable', 'Asset');
        const salesAcc = resolveAccountInfo(undefined, '4100', 'إيرادات المبيعات', 'Sales Revenue', 'Income');
        const vatAcc = resolveAccountInfo(undefined, '2120', 'ضريبة القيمة المضافة', 'VAT Payable', 'Liability');

        const remarks = `${isAr ? 'فاتورة مبيعات' : 'Sales Invoice'} - ${inv.clientName}`;

        // Debit AR
        entries.push({
          id: `gl-inv-${inv.id}-ar`,
          postingDate: inv.issueDate,
          accountId: arAcc.id,
          accountCode: arAcc.code,
          accountName: arAcc.name,
          accountRootType: arAcc.rootType,
          debit: grandTotal,
          credit: 0,
          balanceDelta: grandTotal,
          voucherType: 'sales_invoice',
          voucherTypeLabelAr: 'فاتورة مبيعات',
          voucherTypeLabelEn: 'Sales Invoice',
          voucherNo: inv.number,
          sourceId: inv.id,
          againstAccount: taxAmt > 0 ? `${salesAcc.code} ${salesAcc.name} ، ${vatAcc.code} ${vatAcc.name}` : `${salesAcc.code} ${salesAcc.name}`,
          partyType: isAr ? 'عميل' : 'Client',
          partyName: inv.clientName,
          costCenterId: inv.costCenterId,
          costCenterName: inv.costCenterName,
          branchId: inv.branchId,
          branchName: inv.branchName,
          remarks
        });

        // Credit Sales Revenue
        if (netSales > 0) {
          entries.push({
            id: `gl-inv-${inv.id}-rev`,
            postingDate: inv.issueDate,
            accountId: salesAcc.id,
            accountCode: salesAcc.code,
            accountName: salesAcc.name,
            accountRootType: salesAcc.rootType,
            debit: 0,
            credit: netSales,
            balanceDelta: -netSales,
            voucherType: 'sales_invoice',
            voucherTypeLabelAr: 'فاتورة مبيعات',
            voucherTypeLabelEn: 'Sales Invoice',
            voucherNo: inv.number,
            sourceId: inv.id,
            againstAccount: `${arAcc.code} ${arAcc.name}`,
            partyType: isAr ? 'عميل' : 'Client',
            partyName: inv.clientName,
            costCenterId: inv.costCenterId,
            costCenterName: inv.costCenterName,
            branchId: inv.branchId,
            branchName: inv.branchName,
            remarks
          });
        }

        // Credit VAT Output
        if (taxAmt > 0) {
          entries.push({
            id: `gl-inv-${inv.id}-vat`,
            postingDate: inv.issueDate,
            accountId: vatAcc.id,
            accountCode: vatAcc.code,
            accountName: vatAcc.name,
            accountRootType: vatAcc.rootType,
            debit: 0,
            credit: taxAmt,
            balanceDelta: -taxAmt,
            voucherType: 'sales_invoice',
            voucherTypeLabelAr: 'فاتورة مبيعات',
            voucherTypeLabelEn: 'Sales Invoice',
            voucherNo: inv.number,
            sourceId: inv.id,
            againstAccount: `${arAcc.code} ${arAcc.name}`,
            partyType: isAr ? 'عميل' : 'Client',
            partyName: inv.clientName,
            costCenterId: inv.costCenterId,
            costCenterName: inv.costCenterName,
            branchId: inv.branchId,
            branchName: inv.branchName,
            remarks: `${isAr ? 'ضريبة مخرجات' : 'Output VAT'} (${inv.number})`
          });
        }
      });

    // 4. Purchase Invoices (non-draft / non-cancelled)
    purchaseInvoices
      .filter(
        bill =>
          (bill.docType || 'purchase_invoice') === 'purchase_invoice' &&
          bill.status !== 'draft' &&
          bill.status !== 'cancelled' &&
          !journalRefs.has(bill.billNumber)
      )
      .forEach(bill => {
        const grandTotal = Math.round((Number(bill.grandTotal) || 0) * 100) / 100;
        const taxAmt = Math.round((Number(bill.totalTax) || 0) * 100) / 100;
        const netPurchase = Math.max(0, Math.round((grandTotal - taxAmt) * 100) / 100);
        if (grandTotal <= 0) return;

        const invAcc = resolveAccountInfo(
          settings.defaultInventoryAccountId,
          '1140',
          'المخزون والمشتريات',
          'Inventory / Purchases',
          'Asset'
        );
        const vatAcc = resolveAccountInfo(undefined, '2120', 'ضريبة القيمة المضافة', 'VAT Account', 'Liability');
        const apAcc = resolveAccountInfo(undefined, '2110', 'ذمم الموردين', 'Accounts Payable', 'Liability');
        const remarks = `${isAr ? 'فاتورة مشتريات' : 'Purchase Invoice'} - ${bill.supplierName}`;

        if (netPurchase > 0) {
          entries.push({
            id: `gl-pinv-${bill.id}-inv`,
            postingDate: bill.billDate,
            accountId: invAcc.id,
            accountCode: invAcc.code,
            accountName: invAcc.name,
            accountRootType: invAcc.rootType,
            debit: netPurchase,
            credit: 0,
            balanceDelta: netPurchase,
            voucherType: 'purchase_invoice',
            voucherTypeLabelAr: 'فاتورة مشتريات',
            voucherTypeLabelEn: 'Purchase Invoice',
            voucherNo: bill.billNumber,
            sourceId: bill.id,
            againstAccount: `${apAcc.code} ${apAcc.name}`,
            partyType: isAr ? 'مورد' : 'Supplier',
            partyName: bill.supplierName,
            costCenterId: bill.costCenterId,
            costCenterName: bill.costCenterName,
            branchId: bill.branchId,
            branchName: bill.branchName,
            remarks
          });
        }

        if (taxAmt > 0) {
          entries.push({
            id: `gl-pinv-${bill.id}-vat`,
            postingDate: bill.billDate,
            accountId: vatAcc.id,
            accountCode: vatAcc.code,
            accountName: vatAcc.name,
            accountRootType: vatAcc.rootType,
            debit: taxAmt,
            credit: 0,
            balanceDelta: taxAmt,
            voucherType: 'purchase_invoice',
            voucherTypeLabelAr: 'فاتورة مشتريات',
            voucherTypeLabelEn: 'Purchase Invoice',
            voucherNo: bill.billNumber,
            sourceId: bill.id,
            againstAccount: `${apAcc.code} ${apAcc.name}`,
            partyType: isAr ? 'مورد' : 'Supplier',
            partyName: bill.supplierName,
            costCenterId: bill.costCenterId,
            costCenterName: bill.costCenterName,
            branchId: bill.branchId,
            branchName: bill.branchName,
            remarks: `${isAr ? 'ضريبة مدخلات' : 'Input VAT'} (${bill.billNumber})`
          });
        }

        entries.push({
          id: `gl-pinv-${bill.id}-ap`,
          postingDate: bill.billDate,
          accountId: apAcc.id,
          accountCode: apAcc.code,
          accountName: apAcc.name,
          accountRootType: apAcc.rootType,
          debit: 0,
          credit: grandTotal,
          balanceDelta: -grandTotal,
          voucherType: 'purchase_invoice',
          voucherTypeLabelAr: 'فاتورة مشتريات',
          voucherTypeLabelEn: 'Purchase Invoice',
          voucherNo: bill.billNumber,
          sourceId: bill.id,
          againstAccount: taxAmt > 0 ? `${invAcc.code} ${invAcc.name} ، ${vatAcc.code} ${vatAcc.name}` : `${invAcc.code} ${invAcc.name}`,
          partyType: isAr ? 'مورد' : 'Supplier',
          partyName: bill.supplierName,
          costCenterId: bill.costCenterId,
          costCenterName: bill.costCenterName,
          branchId: bill.branchId,
          branchName: bill.branchName,
          remarks
        });
      });

    // 5. POS Invoices (paid/return not already posted as linked Sales Invoice)
    posInvoices
      .filter(
        p =>
          (p.status === 'paid' || p.status === 'return') &&
          (!p.linkedInvoiceId || !activeInvoiceIds.has(p.linkedInvoiceId)) &&
          !journalRefs.has(p.posInvoiceNo)
      )
      .forEach(pos => {
        const isReturn = pos.status === 'return' || pos.isReturn;
        const absGrand = Math.round(Math.abs(Number(pos.grandTotal) || 0) * 100) / 100;
        const absTax = Math.round(Math.abs(Number(pos.totalTax) || 0) * 100) / 100;
        const absNetSales = Math.max(0, Math.round((absGrand - absTax) * 100) / 100);
        if (absGrand <= 0) return;

        const firstPayment = pos.payments[0];
        const pm = firstPayment
          ? paymentMethods.find(m => m.id === firstPayment.paymentMethodId || m.code === firstPayment.paymentMethodId)
          : undefined;
        const cashAcc = resolveAccountInfo(
          pm?.defaultAccountId,
          pm?.type === 'bank' || pm?.type === 'card' ? '1120' : '1110',
          'صندوق نقاط البيع',
          'POS Cash / Bank',
          'Asset'
        );
        const salesAcc = resolveAccountInfo(undefined, '4100', 'إيرادات المبيعات', 'Sales Revenue', 'Income');
        const vatAcc = resolveAccountInfo(undefined, '2120', 'ضريبة القيمة المضافة', 'VAT Payable', 'Liability');
        const remarks = `${isReturn ? (isAr ? 'مرتجع نقطة بيع' : 'POS Return') : isAr ? 'فاتورة نقطة بيع' : 'POS Invoice'} - ${pos.clientName}`;

        entries.push({
          id: `gl-pos-${pos.id}-cash`,
          postingDate: pos.postingDate,
          accountId: cashAcc.id,
          accountCode: cashAcc.code,
          accountName: cashAcc.name,
          accountRootType: cashAcc.rootType,
          debit: isReturn ? 0 : absGrand,
          credit: isReturn ? absGrand : 0,
          balanceDelta: isReturn ? -absGrand : absGrand,
          voucherType: 'pos_invoice',
          voucherTypeLabelAr: isReturn ? 'مرتجع POS' : 'نقطة بيع POS',
          voucherTypeLabelEn: isReturn ? 'POS Return' : 'POS Invoice',
          voucherNo: pos.posInvoiceNo,
          sourceId: pos.id,
          againstAccount: `${salesAcc.code} ${salesAcc.name}`,
          partyType: isAr ? 'عميل' : 'Client',
          partyName: pos.clientName,
          branchId: pos.branchId,
          branchName: pos.branchName,
          remarks
        });

        if (absNetSales > 0) {
          entries.push({
            id: `gl-pos-${pos.id}-rev`,
            postingDate: pos.postingDate,
            accountId: salesAcc.id,
            accountCode: salesAcc.code,
            accountName: salesAcc.name,
            accountRootType: salesAcc.rootType,
            debit: isReturn ? absNetSales : 0,
            credit: isReturn ? 0 : absNetSales,
            balanceDelta: isReturn ? absNetSales : -absNetSales,
            voucherType: 'pos_invoice',
            voucherTypeLabelAr: isReturn ? 'مرتجع POS' : 'نقطة بيع POS',
            voucherTypeLabelEn: isReturn ? 'POS Return' : 'POS Invoice',
            voucherNo: pos.posInvoiceNo,
            sourceId: pos.id,
            againstAccount: `${cashAcc.code} ${cashAcc.name}`,
            partyType: isAr ? 'عميل' : 'Client',
            partyName: pos.clientName,
            branchId: pos.branchId,
            branchName: pos.branchName,
            remarks
          });
        }

        if (absTax > 0) {
          entries.push({
            id: `gl-pos-${pos.id}-vat`,
            postingDate: pos.postingDate,
            accountId: vatAcc.id,
            accountCode: vatAcc.code,
            accountName: vatAcc.name,
            accountRootType: vatAcc.rootType,
            debit: isReturn ? absTax : 0,
            credit: isReturn ? 0 : absTax,
            balanceDelta: isReturn ? absTax : -absTax,
            voucherType: 'pos_invoice',
            voucherTypeLabelAr: isReturn ? 'مرتجع POS' : 'نقطة بيع POS',
            voucherTypeLabelEn: isReturn ? 'POS Return' : 'POS Invoice',
            voucherNo: pos.posInvoiceNo,
            sourceId: pos.id,
            againstAccount: `${cashAcc.code} ${cashAcc.name}`,
            partyType: isAr ? 'عميل' : 'Client',
            partyName: pos.clientName,
            branchId: pos.branchId,
            branchName: pos.branchName,
            remarks: `${isAr ? 'ضريبة POS' : 'POS VAT'} (${pos.posInvoiceNo})`
          });
        }
      });

    return entries.sort((a, b) => {
      const dateCmp = (a.postingDate || '').localeCompare(b.postingDate || '');
      if (dateCmp !== 0) return dateCmp;
      return a.voucherNo.localeCompare(b.voucherNo);
    });
  }, [
    journalEntries,
    paymentEntries,
    custodies,
    invoices,
    purchaseInvoices,
    posInvoices,
    paymentMethods,
    chartOfAccounts,
    settings.defaultInventoryAccountId,
    getExpenseCategoryLabel,
    isAr
  ]);

  // Apply non-date filters first so we can compute Opening Balance before dateFrom cleanly
  const scopeFilteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rawGlEntries.filter(entry => {
      if (matchingAccountIds && !matchingAccountIds.has(entry.accountId)) return false;
      if (costCenterFilter !== 'all' && entry.costCenterId !== costCenterFilter) return false;
      if (branchFilter !== 'all' && entry.branchId !== branchFilter) return false;
      if (voucherTypeFilter !== 'all' && entry.voucherType !== voucherTypeFilter) return false;
      if (!q) return true;
      return (
        entry.voucherNo.toLowerCase().includes(q) ||
        entry.accountCode.toLowerCase().includes(q) ||
        entry.accountName.toLowerCase().includes(q) ||
        entry.againstAccount.toLowerCase().includes(q) ||
        (entry.partyName || '').toLowerCase().includes(q) ||
        entry.remarks.toLowerCase().includes(q) ||
        (entry.costCenterName || '').toLowerCase().includes(q)
      );
    });
  }, [rawGlEntries, matchingAccountIds, costCenterFilter, branchFilter, voucherTypeFilter, searchQuery]);

  // Opening balance prior to dateFrom
  const openingMetrics = useMemo(() => {
    if (!dateFrom) {
      return { debit: 0, credit: 0, net: 0 };
    }
    const prior = scopeFilteredEntries.filter(e => (e.postingDate || '') < dateFrom);
    const debit = prior.reduce((s, e) => s + e.debit, 0);
    const credit = prior.reduce((s, e) => s + e.credit, 0);
    return { debit, credit, net: debit - credit };
  }, [scopeFilteredEntries, dateFrom]);

  // Period entries with chronological running balance
  const ledgerRows = useMemo<GeneralLedgerRow[]>(() => {
    const inPeriod = scopeFilteredEntries.filter(e => {
      if (dateFrom && (e.postingDate || '') < dateFrom) return false;
      if (dateTo && (e.postingDate || '') > dateTo) return false;
      return true;
    });

    let running = openingMetrics.net;
    return inPeriod.map(e => {
      running = Math.round((running + e.balanceDelta) * 100) / 100;
      return {
        ...e,
        runningBalance: running
      };
    });
  }, [scopeFilteredEntries, dateFrom, dateTo, openingMetrics.net]);

  // Group by Account (with per-account Opening & Closing)
  const groupedByAccount = useMemo(() => {
    const map = new Map<
      string,
      {
        accountId: string;
        accountCode: string;
        accountName: string;
        opening: number;
        totalDebit: number;
        totalCredit: number;
        closing: number;
        rows: GeneralLedgerRow[];
      }
    >();

    if (dateFrom) {
      scopeFilteredEntries
        .filter(e => (e.postingDate || '') < dateFrom)
        .forEach(e => {
          const cur = map.get(e.accountId) || {
            accountId: e.accountId,
            accountCode: e.accountCode,
            accountName: e.accountName,
            opening: 0,
            totalDebit: 0,
            totalCredit: 0,
            closing: 0,
            rows: []
          };
          cur.opening += e.balanceDelta;
          cur.closing = cur.opening;
          map.set(e.accountId, cur);
        });
    }

    ledgerRows.forEach(row => {
      const cur = map.get(row.accountId) || {
        accountId: row.accountId,
        accountCode: row.accountCode,
        accountName: row.accountName,
        opening: 0,
        totalDebit: 0,
        totalCredit: 0,
        closing: 0,
        rows: []
      };
      cur.totalDebit += row.debit;
      cur.totalCredit += row.credit;
      const prevBal = cur.rows.length > 0 ? cur.rows[cur.rows.length - 1].runningBalance : cur.opening;
      const nextBal = Math.round((prevBal + row.balanceDelta) * 100) / 100;
      cur.closing = nextBal;
      cur.rows.push({ ...row, runningBalance: nextBal });
      map.set(row.accountId, cur);
    });

    return Array.from(map.values()).sort((a, b) =>
      a.accountCode.localeCompare(b.accountCode, undefined, { numeric: true })
    );
  }, [ledgerRows, scopeFilteredEntries, dateFrom]);

  // Group by Voucher
  const groupedByVoucher = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        voucherNo: string;
        voucherType: VoucherCategory;
        voucherTypeLabel: string;
        postingDate: string;
        remarks: string;
        totalDebit: number;
        totalCredit: number;
        rows: GeneralLedgerRow[];
      }
    >();

    ledgerRows.forEach(row => {
      const key = `${row.voucherType}:${row.voucherNo}`;
      const cur = map.get(key) || {
        key,
        voucherNo: row.voucherNo,
        voucherType: row.voucherType,
        voucherTypeLabel: isAr ? row.voucherTypeLabelAr : row.voucherTypeLabelEn,
        postingDate: row.postingDate,
        remarks: row.remarks,
        totalDebit: 0,
        totalCredit: 0,
        rows: []
      };
      cur.totalDebit += row.debit;
      cur.totalCredit += row.credit;
      cur.rows.push(row);
      map.set(key, cur);
    });

    return Array.from(map.values());
  }, [ledgerRows, isAr]);

  // Voucher drill-down modal lines (always show full unbalanced/balanced voucher from rawGlEntries)
  const inspectedVoucherLines = useMemo(() => {
    if (!inspectedVoucherKey) return [];
    const [vType, vNo] = inspectedVoucherKey.split('::');
    return rawGlEntries.filter(r => r.voucherType === vType && r.voucherNo === vNo);
  }, [inspectedVoucherKey, rawGlEntries]);

  // Summary metrics
  const periodTotalDebit = ledgerRows.reduce((s, r) => s + r.debit, 0);
  const periodTotalCredit = ledgerRows.reduce((s, r) => s + r.credit, 0);
  const closingNetBalance = Math.round((openingMetrics.net + periodTotalDebit - periodTotalCredit) * 100) / 100;
  const distinctAccountsCount = new Set(ledgerRows.map(r => r.accountId)).size;
  const distinctVouchersCount = new Set(ledgerRows.map(r => `${r.voucherType}:${r.voucherNo}`)).size;

  // Selection helpers
  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const visibleSelectedCount = ledgerRows.filter(r => selectedIds.has(r.id)).length;
  const allVisibleSelected = ledgerRows.length > 0 && visibleSelectedCount === ledgerRows.length;
  const handleToggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        ledgerRows.forEach(r => next.delete(r.id));
        return next;
      });
    } else {
      setSelectedIds(prev => {
        const next = new Set(prev);
        ledgerRows.forEach(r => next.add(r.id));
        return next;
      });
    }
  };

  // Export builder
  const buildExportPayload = () => {
    const records = getExportRecords(ledgerRows, selectedIds);
    const selectedAcc = chartOfAccounts.find(a => a.id === accountFilter);
    const title = selectedAcc
      ? isAr
        ? `دفتر الأستاذ العام — ${selectedAcc.code} ${selectedAcc.nameAr}`
        : `General Ledger — ${selectedAcc.code} ${selectedAcc.nameEn || selectedAcc.nameAr}`
      : isAr
      ? 'تقرير دفتر الأستاذ العام (General Ledger)'
      : 'General Ledger Report';

    const columns = [
      { header: isAr ? 'التاريخ' : 'Posting Date', key: 'postingDate' },
      { header: isAr ? 'رقم الحساب' : 'Acct Code', key: 'accountCode' },
      { header: isAr ? 'الحساب' : 'Account', key: 'accountName' },
      { header: isAr ? 'مدين' : 'Debit', key: 'debit' },
      { header: isAr ? 'دائن' : 'Credit', key: 'credit' },
      { header: isAr ? 'الرصيد' : 'Balance', key: 'runningBalance' },
      { header: isAr ? 'نوع السند' : 'Voucher Type', key: 'voucherType' },
      { header: isAr ? 'رقم السند' : 'Voucher #', key: 'voucherNo' },
      { header: isAr ? 'الحساب المقابل' : 'Against Account', key: 'againstAccount' },
      { header: isAr ? 'الطرف' : 'Party', key: 'partyName' },
      { header: isAr ? 'البيان' : 'Remarks', key: 'remarks' }
    ];

    const rows = records.map(r => ({
      postingDate: r.postingDate,
      accountCode: r.accountCode,
      accountName: r.accountName,
      debit: r.debit,
      credit: r.credit,
      runningBalance: r.runningBalance,
      voucherType: isAr ? r.voucherTypeLabelAr : r.voucherTypeLabelEn,
      voucherNo: r.voucherNo,
      againstAccount: r.againstAccount,
      partyName: r.partyName || '—',
      remarks: r.remarks
    }));

    return { title, columns, rows };
  };

  const handleExportExcel = () => {
    const { title, columns, rows } = buildExportPayload();
    exportToExcel({
      fileName: `general-ledger-${new Date().toISOString().split('T')[0]}`,
      sheetName: isAr ? 'دفتر الأستاذ العام' : 'General Ledger',
      columns,
      rows,
      isAr
    });
  };

  const handleExportPdf = () => {
    const { title, columns, rows } = buildExportPayload();
    triggerPdfExport({
      title,
      subtitle: formatReportPeriodLabel(dateFrom, dateTo, isAr),
      companyName: isAr ? settings.name : settings.nameEn || settings.name,
      companyNameEn: settings.nameEn,
      taxNumber: settings.taxNumber,
      isAr,
      columns,
      rows
    });
  };

  const accountOptions = sortedAccounts.map(a => ({
    value: a.id,
    label: `${a.code} - ${isAr ? a.nameAr : a.nameEn || a.nameAr}${a.isGroup ? (isAr ? ' (مجموعة)' : ' (Group)') : ''}`
  }));

  const costCenterOptions = costCenters
    .filter(cc => !cc.isGroup)
    .map(cc => ({
      value: cc.id,
      label: `${cc.code} - ${isAr ? cc.nameAr : cc.nameEn || cc.nameAr}`
    }));

  const branchOptions = branches.map(b => ({
    value: b.id,
    label: `${b.code} - ${isAr ? b.nameAr : b.nameEn || b.nameAr}`
  }));

  const formatSignedBalance = (val: number) => {
    const absText = formatCurrency(Math.abs(val));
    if (Math.abs(val) < 0.005) return absText;
    return val > 0
      ? `${absText} ${isAr ? 'مدين' : 'Dr'}`
      : `${absText} ${isAr ? 'دائن' : 'Cr'}`;
  };

  const resetFilters = () => {
    setAccountFilter('all');
    setCostCenterFilter('all');
    setBranchFilter('all');
    setVoucherTypeFilter('all');
    setDateFrom('');
    setDateTo('');
    setSearchQuery('');
  };

  const hasActiveFilters =
    accountFilter !== 'all' ||
    costCenterFilter !== 'all' ||
    branchFilter !== 'all' ||
    voucherTypeFilter !== 'all' ||
    Boolean(dateFrom) ||
    Boolean(dateTo) ||
    Boolean(searchQuery.trim());

  // ====================================================
  // PARTY ACCOUNT STATEMENTS (Client / Supplier / Employee)
  // ====================================================
  const selectedClient = useMemo(
    () => clients.find(c => c.id === selectedClientId) || null,
    [clients, selectedClientId]
  );
  const selectedSupplier = useMemo(
    () => suppliers.find(s => s.id === selectedSupplierId) || null,
    [suppliers, selectedSupplierId]
  );
  const selectedEmployee = useMemo(
    () => employees.find(e => e.id === selectedEmployeeId) || null,
    [employees, selectedEmployeeId]
  );

  const paymentModeLabel = (mode?: string) => {
    if (!mode) return '';
    const map: Record<string, { ar: string; en: string }> = {
      cash: { ar: 'نقدي', en: 'Cash' },
      bank: { ar: 'تحويل بنكي', en: 'Bank Transfer' },
      card: { ar: 'شبكة / بطاقة', en: 'Card' },
      check: { ar: 'شيك', en: 'Check' }
    };
    const matched = map[mode];
    if (matched) return isAr ? matched.ar : matched.en;
    const pm = paymentMethods.find(m => m.code === mode || m.id === mode);
    return pm ? (isAr ? pm.nameAr : pm.nameEn || pm.nameAr) : mode;
  };

  const partyStatementData = useMemo(() => {
    const rawRows: Omit<PartyStatementRow, 'runningBalance'>[] = [];

    if (ledgerViewMode === 'client' && selectedClient) {
      const clientMatches = (id?: string, name?: string) =>
        id === selectedClient.id ||
        (!id && Boolean(name) && (name === selectedClient.name || name === selectedClient.companyName));

      const clientInvoiceIds = new Set<string>();
      const clientDocRefs = new Set<string>();

      invoices
        .filter(
          inv =>
            inv.type === 'invoice' &&
            inv.status !== 'draft' &&
            inv.status !== 'cancelled' &&
            clientMatches(inv.clientId, inv.clientName)
        )
        .forEach(inv => {
          clientInvoiceIds.add(inv.id);
          clientDocRefs.add(inv.number);
          const grand = Math.round((Number(inv.grandTotal) || 0) * 100) / 100;
          if (grand === 0) return;
          const isRet = Boolean(inv.isReturn) || grand < 0;
          const absGrand = Math.abs(grand);
          rawRows.push({
            id: `stmt-inv-${inv.id}`,
            date: inv.issueDate,
            docTypeKey: isRet ? 'return' : 'invoice',
            docTypeLabelAr: isRet ? 'مرتجع مبيعات (إشعار دائن)' : 'فاتورة مبيعات',
            docTypeLabelEn: isRet ? 'Sales Return (Credit Note)' : 'Sales Invoice',
            referenceNo: inv.number,
            description: isRet
              ? `${isAr ? 'مرتجع مبيعات' : 'Sales Return'}${inv.returnAgainstNo ? ` (${isAr ? 'عن فاتورة' : 'against'} ${inv.returnAgainstNo})` : ''}`
              : `${isAr ? 'فاتورة مبيعات ضريبية' : 'Tax Sales Invoice'} (${inv.items.length} ${isAr ? 'بنود' : 'items'})`,
            debit: isRet ? 0 : absGrand,
            credit: isRet ? absGrand : 0,
            statusLabel: inv.status,
            branchName: inv.branchName,
            costCenterName: inv.costCenterName,
            notes: inv.notes,
            detailLines: inv.items.map(it => ({
              label: it.description,
              qty: Math.abs(it.quantity),
              unitPrice: it.unitPrice,
              tax: it.taxPercent,
              total: Math.abs(it.total)
            }))
          });
        });

      // Unlinked POS Invoices & POS Returns for this client
      posInvoices
        .filter(
          p =>
            (p.status === 'paid' || p.status === 'return') &&
            (!p.linkedInvoiceId || !clientInvoiceIds.has(p.linkedInvoiceId)) &&
            clientMatches(p.clientId, p.clientName)
        )
        .forEach(pos => {
          clientDocRefs.add(pos.posInvoiceNo);
          const isRet = pos.status === 'return' || pos.isReturn;
          const absGrand = Math.round(Math.abs(Number(pos.grandTotal) || 0) * 100) / 100;
          if (absGrand === 0) return;
          rawRows.push({
            id: `stmt-pos-${pos.id}`,
            date: pos.postingDate,
            docTypeKey: isRet ? 'pos_return' : 'pos',
            docTypeLabelAr: isRet ? 'مرتجع نقطة بيع' : 'فاتورة نقطة بيع',
            docTypeLabelEn: isRet ? 'POS Return' : 'POS Invoice',
            referenceNo: pos.posInvoiceNo,
            description: isRet
              ? `${isAr ? 'مرتجع كاشير' : 'POS Return'}${pos.returnAgainstNo ? ` (${pos.returnAgainstNo})` : ''}`
              : `${isAr ? 'مبيعات نقطة بيع' : 'POS Sale'} (${pos.items.length} ${isAr ? 'أصناف' : 'items'})`,
            debit: isRet ? 0 : absGrand,
            credit: isRet ? absGrand : 0,
            statusLabel: pos.status,
            branchName: pos.branchName,
            notes: pos.notes,
            detailLines: pos.items.map(it => ({
              label: it.name,
              qty: Math.abs(it.quantity),
              unitPrice: it.unitPrice,
              tax: it.taxPercent,
              total: Math.abs(it.lineTotal)
            }))
          });
        });

      // Client Payments (Receipt / Refund)
      paymentEntries
        .filter(
          p =>
            p.status !== 'draft' &&
            p.status !== 'cancelled' &&
            p.partyType === 'client' &&
            clientMatches(p.partyId, p.partyName)
        )
        .forEach(pay => {
          clientDocRefs.add(pay.paymentNumber);
          const amt = Math.round((Number(pay.amount) || 0) * 100) / 100;
          if (amt <= 0) return;
          const isReceive = pay.type === 'receive';
          const cashAcc = findAccountByIdOrCode(pay.bankOrCashAccountId, pay.modeOfPayment === 'cash' ? '1110' : '1120');
          rawRows.push({
            id: `stmt-pay-${pay.id}`,
            date: pay.date,
            docTypeKey: 'payment',
            docTypeLabelAr: isReceive ? 'سند قبض (تحصيل)' : 'سند صرف (رد للعميل)',
            docTypeLabelEn: isReceive ? 'Receipt from Client' : 'Refund to Client',
            referenceNo: pay.paymentNumber,
            description:
              pay.remarks ||
              (isReceive ? (isAr ? 'دفعة محصلة من العميل' : 'Payment received from client') : isAr ? 'صرف مبلغ مسترد للعميل' : 'Refund paid to client'),
            debit: isReceive ? 0 : amt,
            credit: isReceive ? amt : 0,
            statusLabel: pay.status,
            paymentMethodLabel: paymentModeLabel(pay.modeOfPayment),
            againstAccount: cashAcc ? `${cashAcc.code} - ${isAr ? cashAcc.nameAr : cashAcc.nameEn || cashAcc.nameAr}` : undefined,
            costCenterName: pay.costCenterName,
            branchName: pay.branchName,
            notes: pay.referenceNumber ? `${isAr ? 'مرجع:' : 'Ref:'} ${pay.referenceNumber}` : undefined,
            detailLines: [
              {
                label: isReceive ? (isAr ? 'تحصيل نقدي / بنكي' : 'Cash / Bank Receipt') : isAr ? 'صرف استرداد للعميل' : 'Client Refund',
                note: paymentModeLabel(pay.modeOfPayment),
                total: amt
              }
            ]
          });
        });

      // Manual Journal Entries referencing this client (without duplicating existing docs)
      journalEntries
        .filter(j => j.status === 'submitted' && (!j.reference || !clientDocRefs.has(j.reference)))
        .forEach(je => {
          const arAcc = findAccountByIdOrCode(settings.defaultReceivableAccountId, '1130');
          const needleName = selectedClient.name.toLowerCase();
          const jeText = `${je.remarks || ''} ${je.reference || ''}`.toLowerCase();
          const matchesClientText = Boolean(needleName && jeText.includes(needleName));
          je.lines.forEach((line, idx) => {
            const matchesLineText = Boolean(needleName && (line.notes || '').toLowerCase().includes(needleName));
            const isArLine = arAcc ? line.accountId === arAcc.id || line.accountCode === arAcc.code : line.accountCode === '1130';
            if (!isArLine || (!matchesClientText && !matchesLineText)) return;
            const dr = Math.round((Number(line.debit) || 0) * 100) / 100;
            const cr = Math.round((Number(line.credit) || 0) * 100) / 100;
            if (dr === 0 && cr === 0) return;
            rawRows.push({
              id: `stmt-je-cli-${je.id}-${idx}`,
              date: je.postingDate || je.date,
              docTypeKey: 'journal',
              docTypeLabelAr: 'قيد تسوية محاسبي',
              docTypeLabelEn: 'Journal Adjustment',
              referenceNo: je.entryNumber,
              description: line.notes || je.remarks || (isAr ? 'قيد يومية على حساب العميل' : 'Journal entry on client'),
              debit: dr,
              credit: cr,
              costCenterName: line.costCenterName,
              branchName: je.branchName,
              notes: je.reference
            });
          });
        });
    } else if (ledgerViewMode === 'supplier' && selectedSupplier) {
      const supplierMatches = (id?: string, name?: string) =>
        id === selectedSupplier.id ||
        (!id && Boolean(name) && (name === selectedSupplier.name || name === selectedSupplier.companyName));

      const supplierDocRefs = new Set<string>();

      purchaseInvoices
        .filter(
          b =>
            (b.docType || 'purchase_invoice') === 'purchase_invoice' &&
            b.status !== 'draft' &&
            b.status !== 'cancelled' &&
            supplierMatches(b.supplierId, b.supplierName)
        )
        .forEach(bill => {
          supplierDocRefs.add(bill.billNumber);
          const grand = Math.round((Number(bill.grandTotal) || 0) * 100) / 100;
          if (grand === 0) return;
          const isRet = Boolean(bill.isReturn) || grand < 0;
          const absGrand = Math.abs(grand);
          // For Supplier Account (Liability normal = Credit):
          // Purchase Bill = Credit (مستحق للمورد / له)
          // Purchase Return = Debit (خصم من حساب المورد / عليه)
          rawRows.push({
            id: `stmt-bill-${bill.id}`,
            date: bill.billDate,
            docTypeKey: isRet ? 'bill_return' : 'bill',
            docTypeLabelAr: isRet ? 'مرتجع مشتريات (إشعار مدين)' : 'فاتورة مشتريات',
            docTypeLabelEn: isRet ? 'Purchase Return (Debit Note)' : 'Purchase Bill',
            referenceNo: bill.billNumber,
            description: isRet
              ? `${isAr ? 'مرتجع مشتريات' : 'Purchase Return'}${bill.returnAgainstNo ? ` (${isAr ? 'عن فاتورة' : 'against'} ${bill.returnAgainstNo})` : ''}`
              : `${isAr ? 'فاتورة مشتريات وتوريد' : 'Supplier Purchase Bill'} (${bill.items.length} ${isAr ? 'بنود' : 'items'})`,
            debit: isRet ? absGrand : 0,
            credit: isRet ? 0 : absGrand,
            statusLabel: bill.status,
            branchName: bill.branchName,
            costCenterName: bill.costCenterName,
            notes: bill.notes,
            detailLines: bill.items.map(it => ({
              label: it.description,
              qty: Math.abs(it.quantity),
              unitPrice: it.unitPrice,
              tax: it.taxPercent,
              total: Math.abs(it.total)
            }))
          });
        });

      paymentEntries
        .filter(
          p =>
            p.status !== 'draft' &&
            p.status !== 'cancelled' &&
            p.partyType === 'supplier' &&
            supplierMatches(p.partyId, p.partyName)
        )
        .forEach(pay => {
          supplierDocRefs.add(pay.paymentNumber);
          const amt = Math.round((Number(pay.amount) || 0) * 100) / 100;
          if (amt <= 0) return;
          const isPay = pay.type === 'pay';
          const cashAcc = findAccountByIdOrCode(pay.bankOrCashAccountId, pay.modeOfPayment === 'cash' ? '1110' : '1120');
          // Pay to Supplier = Debit (سداد مستحقات المورد / عليه)
          // Receive Refund from Supplier = Credit (استرداد من المورد)
          rawRows.push({
            id: `stmt-spay-${pay.id}`,
            date: pay.date,
            docTypeKey: 'payment',
            docTypeLabelAr: isPay ? 'سند صرف للمورد (سداد)' : 'سند قبض (استرداد من مورد)',
            docTypeLabelEn: isPay ? 'Payment to Supplier' : 'Refund from Supplier',
            referenceNo: pay.paymentNumber,
            description:
              pay.remarks ||
              (isPay ? (isAr ? 'دفعة مسددة للمورد' : 'Payment to supplier') : isAr ? 'مبلغ مسترد من المورد' : 'Refund received from supplier'),
            debit: isPay ? amt : 0,
            credit: isPay ? 0 : amt,
            statusLabel: pay.status,
            paymentMethodLabel: paymentModeLabel(pay.modeOfPayment),
            againstAccount: cashAcc ? `${cashAcc.code} - ${isAr ? cashAcc.nameAr : cashAcc.nameEn || cashAcc.nameAr}` : undefined,
            costCenterName: pay.costCenterName,
            branchName: pay.branchName,
            notes: pay.referenceNumber ? `${isAr ? 'مرجع:' : 'Ref:'} ${pay.referenceNumber}` : undefined,
            detailLines: [
              {
                label: isPay ? (isAr ? 'سداد نقدي / بنكي للمورد' : 'Supplier Payment') : isAr ? 'تحصيل مسترد من المورد' : 'Supplier Refund',
                note: paymentModeLabel(pay.modeOfPayment),
                total: amt
              }
            ]
          });
        });

      journalEntries
        .filter(j => j.status === 'submitted' && (!j.reference || !supplierDocRefs.has(j.reference)))
        .forEach(je => {
          const apAcc = findAccountByIdOrCode(settings.defaultPayableAccountId, '2110');
          const needleName = selectedSupplier.name.toLowerCase();
          const jeText = `${je.remarks || ''} ${je.reference || ''}`.toLowerCase();
          const matchesSupplierText = Boolean(needleName && jeText.includes(needleName));
          je.lines.forEach((line, idx) => {
            const matchesLineText = Boolean(needleName && (line.notes || '').toLowerCase().includes(needleName));
            const isApLine = apAcc ? line.accountId === apAcc.id || line.accountCode === apAcc.code : line.accountCode === '2110';
            if (!isApLine || (!matchesSupplierText && !matchesLineText)) return;
            const dr = Math.round((Number(line.debit) || 0) * 100) / 100;
            const cr = Math.round((Number(line.credit) || 0) * 100) / 100;
            if (dr === 0 && cr === 0) return;
            rawRows.push({
              id: `stmt-je-sup-${je.id}-${idx}`,
              date: je.postingDate || je.date,
              docTypeKey: 'journal',
              docTypeLabelAr: 'قيد تسوية محاسبي',
              docTypeLabelEn: 'Journal Adjustment',
              referenceNo: je.entryNumber,
              description: line.notes || je.remarks || (isAr ? 'قيد يومية على حساب المورد' : 'Journal entry on supplier'),
              debit: dr,
              credit: cr,
              costCenterName: line.costCenterName,
              branchName: je.branchName,
              notes: je.reference
            });
          });
        });
    } else if (ledgerViewMode === 'employee' && selectedEmployee) {
      const empMatches = (id?: string, name?: string) =>
        id === selectedEmployee.id || (!id && Boolean(name) && name === selectedEmployee.name);

      const empSlips = salarySlips.filter(s => s.status !== 'draft' && empMatches(s.employeeId, s.employeeName));
      const slippedMonthKeys = new Set(empSlips.map(s => s.monthKey));
      const linkedJeIds = new Set<string>();
      const empDocRefs = new Set<string>();

      // Employee Statement Convention (Liability/Payroll payable perspective):
      // Credit (دائن / له) = Accrued Salaries, Approved Bonuses, Expense Reimbursements
      // Debit (مدين / عليه) = Salary Payouts, Expense Payouts, Advances & Penalties
      empSlips.forEach(slip => {
        empDocRefs.add(slip.slipNumber);
        if (slip.journalEntryId) linkedJeIds.add(slip.journalEntryId);
        const slipDate = slip.paymentDate || slip.createdAt?.split('T')[0] || `${slip.monthKey}-28`;
        const detailLines: StatementDetailLine[] = [
          { label: isAr ? 'الراتب الأساسي' : 'Basic Salary', total: slip.basicSalary },
          ...(slip.housingAllowance > 0 ? [{ label: isAr ? 'بدل سكن' : 'Housing Allowance', total: slip.housingAllowance }] : []),
          ...(slip.transportAllowance > 0 ? [{ label: isAr ? 'بدل نقل' : 'Transport Allowance', total: slip.transportAllowance }] : []),
          ...(slip.otherAllowances > 0 ? [{ label: isAr ? 'بدلات أخرى' : 'Other Allowances', total: slip.otherAllowances }] : []),
          ...(slip.overtimeAmount > 0 ? [{ label: isAr ? 'ساعات إضافية' : 'Overtime', total: slip.overtimeAmount }] : []),
          ...(slip.bonusesAmount > 0 ? [{ label: isAr ? 'مكافآت وحوافز' : 'Bonuses', total: slip.bonusesAmount }] : []),
          ...(slip.expenseReimbursement > 0 ? [{ label: isAr ? 'استرداد مصروفات' : 'Expense Reimbursement', total: slip.expenseReimbursement }] : []),
          ...(slip.absenceDeduction > 0 ? [{ label: isAr ? 'خصم غياب' : 'Absence Deduction', total: -slip.absenceDeduction }] : []),
          ...(slip.lateDeduction > 0 ? [{ label: isAr ? 'خصم تأخير' : 'Late Deduction', total: -slip.lateDeduction }] : []),
          ...(slip.penaltiesDeduction > 0 ? [{ label: isAr ? 'جزاءات وسلف' : 'Penalties / Advances', total: -slip.penaltiesDeduction }] : []),
          ...(slip.gosiDeduction > 0 ? [{ label: isAr ? 'تأمينات اجتماعية' : 'GOSI', total: -slip.gosiDeduction }] : []),
          ...(slip.taxDeduction > 0 ? [{ label: isAr ? 'ضرائب مستقطعة' : 'Tax Deduction', total: -slip.taxDeduction }] : []),
          ...(slip.otherDeductions > 0 ? [{ label: isAr ? 'استقطاعات أخرى' : 'Other Deductions', total: -slip.otherDeductions }] : [])
        ];

        // 1) Salary accrual (Credit to Employee)
        if (slip.netSalary > 0) {
          rawRows.push({
            id: `stmt-slip-${slip.id}`,
            date: slipDate,
            docTypeKey: 'payroll',
            docTypeLabelAr: 'استحقاق مسير راتب',
            docTypeLabelEn: 'Salary Accrual',
            referenceNo: slip.slipNumber,
            description: `${isAr ? 'استحقاق راتب شهر' : 'Salary Slip'} ${slip.month} ${slip.year}`,
            debit: 0,
            credit: slip.netSalary,
            statusLabel: slip.status,
            branchName: slip.branchName,
            notes: slip.notes,
            detailLines
          });
        }

        // 2) If posted/paid via Payroll JV (no separate PaymentEntry referencing slip), record payout Debit
        const hasExplicitPaymentEntry = paymentEntries.some(
          p =>
            p.status !== 'draft' &&
            p.status !== 'cancelled' &&
            p.partyType === 'employee' &&
            empMatches(p.partyId, p.partyName) &&
            (p.referenceNumber === slip.slipNumber || (p.remarks || '').includes(slip.slipNumber))
        );

        if ((slip.status === 'paid' || slip.postedToAccounting) && !hasExplicitPaymentEntry && slip.netSalary > 0) {
          const postedJe = slip.journalEntryId ? journalEntries.find(j => j.id === slip.journalEntryId) : undefined;
          rawRows.push({
            id: `stmt-slip-pay-${slip.id}`,
            date: slip.paymentDate || postedJe?.postingDate || postedJe?.date || slipDate,
            docTypeKey: 'payment',
            docTypeLabelAr: 'صرف راتب (ترحيل مسير)',
            docTypeLabelEn: 'Salary Disbursement',
            referenceNo: postedJe?.entryNumber || slip.slipNumber,
            description: `${isAr ? 'صرف صافي راتب شهر' : 'Disbursement of net salary'} ${slip.month} ${slip.year}`,
            debit: slip.netSalary,
            credit: 0,
            statusLabel: 'paid',
            notes: postedJe ? `${isAr ? 'مقيد بالقيد:' : 'Posted JV:'} ${postedJe.entryNumber}` : undefined,
            detailLines
          });
        }
      });

      // HR Penalties & Rewards (advances, bonuses, deductions)
      hrPenaltiesRewards
        .filter(pr => pr.status === 'approved' && empMatches(pr.employeeId, pr.employeeName))
        .forEach(pr => {
          empDocRefs.add(pr.referenceNumber);
          const alreadyInSlip = slippedMonthKeys.has(pr.month);
          const isReward = pr.recordType === 'bonus';
          const amt = Math.round((Number(pr.amount) || 0) * 100) / 100;
          if (amt <= 0) return;

          rawRows.push({
            id: `stmt-hrpr-${pr.id}`,
            date: pr.date,
            docTypeKey: 'hr_adjustment',
            docTypeLabelAr: isReward
              ? isAr ? 'مكافأة / حافز موظف' : 'Bonus / Reward'
              : pr.category === 'advance'
              ? isAr ? 'سلفة موظف' : 'Employee Advance'
              : isAr ? 'خصم / جزاء إداري' : 'Penalty / Deduction',
            docTypeLabelEn: isReward ? 'Bonus / Reward' : pr.category === 'advance' ? 'Employee Advance' : 'Penalty',
            referenceNo: pr.referenceNumber,
            description: `${pr.reason}${alreadyInSlip ? (isAr ? ' (مشمول ضمن مسير الراتب)' : ' (Included in Salary Slip)') : ''}`,
            debit: alreadyInSlip ? 0 : isReward ? 0 : amt,
            credit: alreadyInSlip ? 0 : isReward ? amt : 0,
            informationalOnly: alreadyInSlip,
            notes: pr.notes,
            detailLines: [
              {
                label: pr.reason,
                note: alreadyInSlip ? (isAr ? 'تم احتسابه تلقائياً في مسير الراتب' : 'Absorbed in monthly payroll') : pr.category,
                total: isReward ? amt : -amt
              }
            ]
          });
        });

      // Employee Expense Claims
      employeeExpenseClaims
        .filter(c => (c.status === 'approved' || c.status === 'paid') && empMatches(c.employeeId, c.employeeName))
        .forEach(claim => {
          empDocRefs.add(claim.claimNumber);
          if (claim.journalEntryId) linkedJeIds.add(claim.journalEntryId);
          const amt = Math.round((Number(claim.amount) || 0) * 100) / 100;
          if (amt <= 0) return;
          const alreadyInSlip = Boolean(claim.reimburseViaPayroll && slippedMonthKeys.has(claim.month));
          const postedJe = claim.journalEntryId ? journalEntries.find(j => j.id === claim.journalEntryId) : undefined;

          rawRows.push({
            id: `stmt-exp-${claim.id}`,
            date: claim.date,
            docTypeKey: 'expense_claim',
            docTypeLabelAr: 'مطالبة مصروفات موظف',
            docTypeLabelEn: 'Employee Expense Claim',
            referenceNo: claim.claimNumber,
            description: `${claim.description}${alreadyInSlip ? (isAr ? ' (مشمول بمسير الراتب)' : ' (Via Payroll)') : ''}`,
            debit: 0,
            credit: alreadyInSlip ? 0 : amt,
            informationalOnly: alreadyInSlip,
            statusLabel: claim.status,
            notes: claim.notes,
            detailLines: [{ label: claim.description, note: claim.category, total: amt }]
          });

          if (claim.status === 'paid' && !alreadyInSlip) {
            const hasExplicitPay = paymentEntries.some(
              p =>
                p.status !== 'draft' &&
                p.status !== 'cancelled' &&
                p.partyType === 'employee' &&
                empMatches(p.partyId, p.partyName) &&
                (p.referenceNumber === claim.claimNumber || (p.remarks || '').includes(claim.claimNumber))
            );
            if (!hasExplicitPay) {
              rawRows.push({
                id: `stmt-exp-pay-${claim.id}`,
                date: postedJe?.postingDate || postedJe?.date || claim.date,
                docTypeKey: 'payment',
                docTypeLabelAr: 'صرف مطالبة مصروفات',
                docTypeLabelEn: 'Expense Claim Reimbursement',
                referenceNo: postedJe?.entryNumber || claim.claimNumber,
                description: `${isAr ? 'تعويض وصرف مطالبة' : 'Paid expense claim'} ${claim.claimNumber}`,
                debit: amt,
                credit: 0,
                statusLabel: 'paid',
                notes: postedJe ? `${isAr ? 'قيد:' : 'JV:'} ${postedJe.entryNumber}` : undefined
              });
            }
          }
        });

      // Payment Entries for this Employee
      paymentEntries
        .filter(
          p =>
            p.status !== 'draft' &&
            p.status !== 'cancelled' &&
            p.partyType === 'employee' &&
            empMatches(p.partyId, p.partyName)
        )
        .forEach(pay => {
          empDocRefs.add(pay.paymentNumber);
          const amt = Math.round((Number(pay.amount) || 0) * 100) / 100;
          if (amt <= 0) return;
          const isPay = pay.type === 'pay';
          const cashAcc = findAccountByIdOrCode(pay.bankOrCashAccountId, pay.modeOfPayment === 'cash' ? '1110' : '1120');
          rawRows.push({
            id: `stmt-epay-${pay.id}`,
            date: pay.date,
            docTypeKey: 'payment',
            docTypeLabelAr: isPay ? 'سند صرف للموظف' : 'سند قبض من الموظف',
            docTypeLabelEn: isPay ? 'Payment to Employee' : 'Receipt from Employee',
            referenceNo: pay.paymentNumber,
            description:
              pay.remarks ||
              (isPay ? (isAr ? 'دفعة / سلفة / صرف نقدي للموظف' : 'Cash disbursement to employee') : isAr ? 'تحصيل / سداد سلفة من الموظف' : 'Repayment from employee'),
            debit: isPay ? amt : 0,
            credit: isPay ? 0 : amt,
            statusLabel: pay.status,
            paymentMethodLabel: paymentModeLabel(pay.modeOfPayment),
            againstAccount: cashAcc ? `${cashAcc.code} - ${isAr ? cashAcc.nameAr : cashAcc.nameEn || cashAcc.nameAr}` : undefined,
            costCenterName: pay.costCenterName,
            branchName: pay.branchName,
            notes: pay.referenceNumber ? `${isAr ? 'مرجع:' : 'Ref:'} ${pay.referenceNumber}` : undefined
          });
        });

      // Unlinked Journal Entries mentioning this Employee
      journalEntries
        .filter(j => j.status === 'submitted' && !linkedJeIds.has(j.id) && (!j.reference || !empDocRefs.has(j.reference)))
        .forEach(je => {
          const needle = selectedEmployee.name.toLowerCase();
          const jeText = `${je.remarks || ''} ${je.reference || ''}`.toLowerCase();
          je.lines.forEach((line, idx) => {
            const lineMatch = Boolean(needle && ((line.notes || '').toLowerCase().includes(needle) || jeText.includes(needle)));
            const isPayrollOrAdvanceAcc = line.accountCode?.startsWith('213') || line.accountCode?.startsWith('115') || line.accountCode?.startsWith('51');
            if (!lineMatch || !isPayrollOrAdvanceAcc) return;
            const dr = Math.round((Number(line.debit) || 0) * 100) / 100;
            const cr = Math.round((Number(line.credit) || 0) * 100) / 100;
            if (dr === 0 && cr === 0) return;
            rawRows.push({
              id: `stmt-je-emp-${je.id}-${idx}`,
              date: je.postingDate || je.date,
              docTypeKey: 'journal',
              docTypeLabelAr: 'قيد تسوية موظف',
              docTypeLabelEn: 'Employee Journal Entry',
              referenceNo: je.entryNumber,
              description: line.notes || je.remarks || (isAr ? 'قيد يومية مرتبط بالموظف' : 'Employee journal entry'),
              debit: dr,
              credit: cr,
              costCenterName: line.costCenterName,
              branchName: je.branchName,
              notes: je.reference
            });
          });
        });

      // Cash Custodies assigned to this Employee (العهد النقدية فقط)
      custodies
        .filter(c => (c.custodyKind || 'cash') !== 'asset' && c.custodianType === 'employee' && empMatches(c.custodianId, c.custodianName))
        .forEach(custody => {
          (custody.transactions || [])
            .filter(tx => tx.status === 'confirmed')
            .forEach(tx => {
              const amt = Math.round((Number(tx.amount) || 0) * 100) / 100;
              if (amt <= 0) return;
              const isInflowToCustodian = tx.type === 'issue' || tx.type === 'topup';
              rawRows.push({
                id: `stmt-cust-${tx.id}`,
                date: tx.date,
                docTypeKey: 'payment',
                docTypeLabelAr:
                  tx.type === 'issue'
                    ? 'صرف عهدة للموظف'
                    : tx.type === 'topup'
                    ? 'تعزيز عهدة للموظف'
                    : tx.type === 'settlement'
                    ? 'تسوية مصروف من العهدة'
                    : 'رد باقي العهدة للخزنة',
                docTypeLabelEn:
                  tx.type === 'issue'
                    ? 'Custody Issue'
                    : tx.type === 'topup'
                    ? 'Custody Top-up'
                    : tx.type === 'settlement'
                    ? 'Custody Settlement'
                    : 'Custody Return',
                referenceNo: custody.custodyNumber,
                description: tx.description || custody.title,
                debit: isInflowToCustodian ? amt : 0,
                credit: isInflowToCustodian ? 0 : amt,
                statusLabel: tx.status,
                costCenterName: tx.costCenterName || custody.costCenterName,
                branchName: tx.branchName || custody.branchName,
                notes: tx.referenceNumber ? `${isAr ? 'مرجع:' : 'Ref:'} ${tx.referenceNumber}` : custody.title
              });
            });
        });
    }

    const sortedAll = rawRows.sort((a, b) => {
      const dc = (a.date || '').localeCompare(b.date || '');
      if (dc !== 0) return dc;
      return a.referenceNo.localeCompare(b.referenceNo);
    });

    const isDebitNormalParty = ledgerViewMode === 'client'; // Client: Debit - Credit | Supplier & Employee: Credit - Debit
    const deltaOf = (r: { debit: number; credit: number }) =>
      isDebitNormalParty ? r.debit - r.credit : r.credit - r.debit;

    const q = statementSearch.trim().toLowerCase();
    const searchFiltered = q
      ? sortedAll.filter(
          r =>
            r.referenceNo.toLowerCase().includes(q) ||
            r.description.toLowerCase().includes(q) ||
            (isAr ? r.docTypeLabelAr : r.docTypeLabelEn).toLowerCase().includes(q) ||
            (r.notes || '').toLowerCase().includes(q)
        )
      : sortedAll;

    const priorRows = dateFrom ? searchFiltered.filter(r => (r.date || '') < dateFrom) : [];
    const openingDebit = priorRows.reduce((s, r) => s + r.debit, 0);
    const openingCredit = priorRows.reduce((s, r) => s + r.credit, 0);
    const openingNet = Math.round((isDebitNormalParty ? openingDebit - openingCredit : openingCredit - openingDebit) * 100) / 100;

    const inPeriod = searchFiltered.filter(r => {
      if (dateFrom && (r.date || '') < dateFrom) return false;
      if (dateTo && (r.date || '') > dateTo) return false;
      return true;
    });

    let running = openingNet;
    const rows: PartyStatementRow[] = inPeriod.map(r => {
      running = Math.round((running + deltaOf(r)) * 100) / 100;
      return { ...r, runningBalance: running };
    });

    const totalDebit = rows.reduce((s, r) => s + r.debit, 0);
    const totalCredit = rows.reduce((s, r) => s + r.credit, 0);
    const closingNet = Math.round((openingNet + (isDebitNormalParty ? totalDebit - totalCredit : totalCredit - totalDebit)) * 100) / 100;

    return {
      isDebitNormalParty,
      openingDebit,
      openingCredit,
      openingNet,
      totalDebit,
      totalCredit,
      closingNet,
      rows
    };
  }, [
    ledgerViewMode,
    selectedClient,
    selectedSupplier,
    selectedEmployee,
    invoices,
    posInvoices,
    purchaseInvoices,
    paymentEntries,
    custodies,
    journalEntries,
    salarySlips,
    hrPenaltiesRewards,
    employeeExpenseClaims,
    paymentMethods,
    chartOfAccounts,
    settings,
    dateFrom,
    dateTo,
    statementSearch,
    isAr
  ]);

  const activePartyMeta = useMemo(() => {
    if (ledgerViewMode === 'client' && selectedClient) {
      return {
        roleLabel: isAr ? 'العميل' : 'Client',
        statementTitle: isAr ? 'كشف حساب العميل' : 'Client Account Statement',
        name: selectedClient.name || selectedClient.companyName,
        subLabel: selectedClient.groupName || (selectedClient.clientType === 'individual' ? (isAr ? 'فرد' : 'Individual') : isAr ? 'شركة / مؤسسة' : 'Company'),
        phone: selectedClient.phone,
        email: selectedClient.email,
        taxOrCode: selectedClient.taxNumber ? `${isAr ? 'الرقم الضريبي:' : 'VAT #:'} ${selectedClient.taxNumber}` : undefined
      };
    }
    if (ledgerViewMode === 'supplier' && selectedSupplier) {
      return {
        roleLabel: isAr ? 'المورد' : 'Supplier',
        statementTitle: isAr ? 'كشف حساب المورد' : 'Supplier Account Statement',
        name: selectedSupplier.name || selectedSupplier.companyName,
        subLabel: selectedSupplier.groupName || selectedSupplier.category,
        phone: selectedSupplier.phone,
        email: selectedSupplier.email,
        taxOrCode: selectedSupplier.taxNumber ? `${isAr ? 'الرقم الضريبي:' : 'VAT #:'} ${selectedSupplier.taxNumber}` : undefined
      };
    }
    if (ledgerViewMode === 'employee' && selectedEmployee) {
      return {
        roleLabel: isAr ? 'الموظف' : 'Employee',
        statementTitle: isAr ? 'كشف حساب الموظف' : 'Employee Account Statement',
        name: selectedEmployee.name,
        subLabel: `${selectedEmployee.position}${selectedEmployee.department ? ` · ${selectedEmployee.department}` : ''}`,
        phone: selectedEmployee.phone,
        email: selectedEmployee.email,
        taxOrCode: selectedEmployee.employeeCode ? `${isAr ? 'الكود الوظيفي:' : 'Code:'} ${selectedEmployee.employeeCode}` : undefined
      };
    }
    return null;
  }, [ledgerViewMode, selectedClient, selectedSupplier, selectedEmployee, isAr]);

  const formatPartyBalanceText = (val: number, isDebitNormal: boolean) => {
    const absText = formatCurrency(Math.abs(val));
    if (Math.abs(val) < 0.005) return `${absText} (${isAr ? 'متزن' : 'Settled'})`;
    if (isDebitNormal) {
      return val > 0
        ? `${absText} (${isAr ? 'مدين / عليه' : 'Dr / Receivable'})`
        : `${absText} (${isAr ? 'دائن / له' : 'Cr / Advance'})`;
    }
    return val > 0
      ? `${absText} (${isAr ? 'دائن / له' : 'Cr / Payable'})`
      : `${absText} (${isAr ? 'مدين / عليه' : 'Dr / Advance'})`;
  };

  const buildPartyStatementSendPayload = (targetElementId: string) => {
    const meta = activePartyMeta;
    const partyName = meta?.name || '';
    const statementTitle = meta?.statementTitle || (isAr ? 'كشف حساب' : 'Account Statement');
    const periodStr = formatReportPeriodLabel(dateFrom, dateTo, isAr);
    const recentTx = partyStatementData.rows
      .slice(-6)
      .map(
        r =>
          `• ${r.date} | ${isAr ? r.docTypeLabelAr : r.docTypeLabelEn} #${r.referenceNo}: ${
            r.debit > 0
              ? `${isAr ? 'مدين' : 'Dr'} ${formatCurrency(r.debit)}`
              : `${isAr ? 'دائن' : 'Cr'} ${formatCurrency(r.credit)}`
          }`
      )
      .join('\n');

    const defaultMessage = isAr
      ? [
          `مرحباً ${partyName}،`,
          `نرفق لكم ${statementTitle} من ${settings.name} (${periodStr}):`,
          `• الرصيد الافتتاحي: ${formatPartyBalanceText(partyStatementData.openingNet, partyStatementData.isDebitNormalParty)}`,
          `• إجمالي المدين: ${formatCurrency(partyStatementData.totalDebit)}`,
          `• إجمالي الدائن: ${formatCurrency(partyStatementData.totalCredit)}`,
          `• الرصيد الختامي الصافي: ${formatPartyBalanceText(partyStatementData.closingNet, partyStatementData.isDebitNormalParty)}`,
          partyStatementData.rows.length > 0 ? `\nأحدث الحركات (${partyStatementData.rows.length}):\n${recentTx}` : ''
        ]
          .filter(Boolean)
          .join('\n')
      : [
          `Hello ${partyName},`,
          `Please find your ${statementTitle} from ${settings.nameEn || settings.name} (${periodStr}):`,
          `• Opening Balance: ${formatPartyBalanceText(partyStatementData.openingNet, partyStatementData.isDebitNormalParty)}`,
          `• Total Debit: ${formatCurrency(partyStatementData.totalDebit)}`,
          `• Total Credit: ${formatCurrency(partyStatementData.totalCredit)}`,
          `• Closing Net Balance: ${formatPartyBalanceText(partyStatementData.closingNet, partyStatementData.isDebitNormalParty)}`,
          partyStatementData.rows.length > 0 ? `\nRecent Entries (${partyStatementData.rows.length}):\n${recentTx}` : ''
        ]
          .filter(Boolean)
          .join('\n');

    const partyId = selectedClient?.id || selectedSupplier?.id || selectedEmployee?.id || '';
    return {
      docData: {
        id: partyId,
        name: partyName,
        clientName: partyName,
        supplierName: partyName,
        partyName,
        phone: meta?.phone || '',
        email: meta?.email || '',
        openingNet: partyStatementData.openingNet,
        totalDebit: partyStatementData.totalDebit,
        totalCredit: partyStatementData.totalCredit,
        closingNet: partyStatementData.closingNet,
        totalBilled: partyStatementData.isDebitNormalParty
          ? partyStatementData.totalDebit
          : partyStatementData.totalCredit,
        totalPaid: partyStatementData.isDebitNormalParty
          ? partyStatementData.totalCredit
          : partyStatementData.totalDebit,
        balanceDue: partyStatementData.closingNet,
        grandTotal: partyStatementData.closingNet,
        statementRows: partyStatementData.rows.map(r => ({
          name: `${r.date} — ${isAr ? r.docTypeLabelAr : r.docTypeLabelEn} (${r.referenceNo})`,
          qty: 1,
          rate: r.debit > 0 ? r.debit : r.credit,
          total: r.runningBalance
        }))
      },
      referenceId: partyId,
      referenceName: `${statementTitle} - ${partyName}`,
      defaultPhone: meta?.phone || '',
      defaultEmail: meta?.email || '',
      defaultRecipientName: partyName,
      defaultMessage,
      printableElementId: targetElementId,
      pdfPaperSize: 'A4' as const
    };
  };

  const renderPrintablePartyStatement = (elementId: string, scrollable = true) => {
    if (!activePartyMeta) return null;
    return (
      <div
        id={elementId}
        dir={isAr ? 'rtl' : 'ltr'}
        className={`p-8 space-y-6 bg-white text-slate-900 ${scrollable ? 'overflow-y-auto print:overflow-visible' : ''}`}
      >
        {/* Company Header */}
        <div className="flex justify-between items-start pb-5 border-b-2 border-slate-800">
          <div className="flex items-center gap-4">
            {settings.logoUrl && (
              <img src={settings.logoUrl} alt={settings.name} className="w-16 h-16 object-contain rounded-lg border border-slate-200" />
            )}
            <div>
              <h2 className="text-xl font-black text-slate-900">{isAr ? settings.name : settings.nameEn || settings.name}</h2>
              {settings.nameEn && isAr && <div className="text-xs text-slate-500">{settings.nameEn}</div>}
              <div className="text-xs text-slate-600 mt-1 flex flex-wrap gap-3">
                {settings.taxNumber && <span>{isAr ? 'الرقم الضريبي:' : 'VAT #:'} {settings.taxNumber}</span>}
                {settings.phone && <span>{settings.phone}</span>}
              </div>
            </div>
          </div>

          <div className="text-end">
            <span className="inline-block px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-bold">
              {activePartyMeta.statementTitle}
            </span>
            <div className="text-xs text-slate-500 mt-2 font-mono">
              {isAr ? 'تاريخ الطباعة:' : 'Printed:'} {new Date().toISOString().split('T')[0]}
            </div>
            <div className="text-xs text-slate-600 mt-0.5">{formatReportPeriodLabel(dateFrom, dateTo, isAr)}</div>
          </div>
        </div>

        {/* Party Details Box */}
        <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div>
            <span className="text-slate-500 block">{activePartyMeta.roleLabel}:</span>
            <span className="text-sm font-black text-slate-900">{activePartyMeta.name}</span>
            {activePartyMeta.subLabel && <span className="block text-slate-600 mt-0.5">{activePartyMeta.subLabel}</span>}
          </div>
          <div className="text-end space-y-0.5 text-slate-600">
            {activePartyMeta.taxOrCode && <div className="font-mono">{activePartyMeta.taxOrCode}</div>}
            {activePartyMeta.phone && <div className="font-mono" dir="ltr">{activePartyMeta.phone}</div>}
            {activePartyMeta.email && <div>{activePartyMeta.email}</div>}
          </div>
        </div>

        {/* Summary Totals Strip */}
        <div className="grid grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-lg border border-slate-200">
            <span className="text-slate-500 block">{isAr ? 'الرصيد الافتتاحي' : 'Opening'}</span>
            <strong className="font-mono text-slate-900 mt-1 block">
              {formatPartyBalanceText(partyStatementData.openingNet, partyStatementData.isDebitNormalParty)}
            </strong>
          </div>
          <div className="p-3 rounded-lg border border-slate-200">
            <span className="text-slate-500 block">{isAr ? 'إجمالي المدين' : 'Total Debit'}</span>
            <strong className="font-mono text-slate-900 mt-1 block">{formatCurrency(partyStatementData.totalDebit)}</strong>
          </div>
          <div className="p-3 rounded-lg border border-slate-200">
            <span className="text-slate-500 block">{isAr ? 'إجمالي الدائن' : 'Total Credit'}</span>
            <strong className="font-mono text-slate-900 mt-1 block">{formatCurrency(partyStatementData.totalCredit)}</strong>
          </div>
          <div className="p-3 rounded-lg border-2 border-slate-800 bg-slate-50">
            <span className="text-slate-700 font-bold block">{isAr ? 'الرصيد الختامي' : 'Closing Balance'}</span>
            <strong className="font-mono text-slate-900 mt-1 block">
              {formatPartyBalanceText(partyStatementData.closingNet, partyStatementData.isDebitNormalParty)}
            </strong>
          </div>
        </div>

        {/* Print Table */}
        <table className="w-full text-xs text-start border-collapse border border-slate-300">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-300 text-slate-700">
              <th className="py-2 px-2.5 border border-slate-300 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
              <th className="py-2 px-2.5 border border-slate-300 text-start">{isAr ? 'النوع' : 'Type'}</th>
              <th className="py-2 px-2.5 border border-slate-300 text-start">{isAr ? 'المرجع' : 'Ref #'}</th>
              <th className="py-2 px-2.5 border border-slate-300 text-start">{isAr ? 'البيان' : 'Description'}</th>
              <th className="py-2 px-2.5 border border-slate-300 text-end">{isAr ? 'مدين' : 'Debit'}</th>
              <th className="py-2 px-2.5 border border-slate-300 text-end">{isAr ? 'دائن' : 'Credit'}</th>
              <th className="py-2 px-2.5 border border-slate-300 text-end">{isAr ? 'الرصيد' : 'Balance'}</th>
            </tr>
          </thead>
          <tbody>
            {dateFrom && (
              <tr className="bg-slate-50 font-semibold">
                <td className="py-2 px-2.5 border border-slate-300 font-mono">{dateFrom}</td>
                <td colSpan={3} className="py-2 px-2.5 border border-slate-300">
                  {isAr ? 'الرصيد الافتتاحي' : 'Opening Balance'}
                </td>
                <td className="py-2 px-2.5 border border-slate-300 text-end font-mono">{formatCurrency(partyStatementData.openingDebit)}</td>
                <td className="py-2 px-2.5 border border-slate-300 text-end font-mono">{formatCurrency(partyStatementData.openingCredit)}</td>
                <td className="py-2 px-2.5 border border-slate-300 text-end font-mono">
                  {formatPartyBalanceText(partyStatementData.openingNet, partyStatementData.isDebitNormalParty)}
                </td>
              </tr>
            )}
            {partyStatementData.rows.map(row => (
              <tr key={row.id}>
                <td className="py-2 px-2.5 border border-slate-300 font-mono whitespace-nowrap">{row.date}</td>
                <td className="py-2 px-2.5 border border-slate-300 whitespace-nowrap">
                  {isAr ? row.docTypeLabelAr : row.docTypeLabelEn}
                </td>
                <td className="py-2 px-2.5 border border-slate-300 font-mono whitespace-nowrap">{row.referenceNo}</td>
                <td className="py-2 px-2.5 border border-slate-300">
                  <div>{row.description}</div>
                  {statementDisplayMode === 'details' && row.detailLines && row.detailLines.length > 0 && (
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      {row.detailLines
                        .map(dl => `${dl.label}${dl.qty ? ` ×${dl.qty}` : ''}${dl.total !== undefined ? ` (${formatCurrency(dl.total)})` : ''}`)
                        .join(' | ')}
                    </div>
                  )}
                </td>
                <td className="py-2 px-2.5 border border-slate-300 text-end font-mono">
                  {row.debit > 0 ? formatCurrency(row.debit) : '—'}
                </td>
                <td className="py-2 px-2.5 border border-slate-300 text-end font-mono">
                  {row.credit > 0 ? formatCurrency(row.credit) : '—'}
                </td>
                <td className="py-2 px-2.5 border border-slate-300 text-end font-mono font-bold">
                  {formatPartyBalanceText(row.runningBalance, partyStatementData.isDebitNormalParty)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-100 font-bold">
              <td colSpan={4} className="py-2.5 px-2.5 border border-slate-300">
                {isAr ? 'الإجمالي والرصيد النهائي' : 'Grand Totals'}
              </td>
              <td className="py-2.5 px-2.5 border border-slate-300 text-end font-mono">{formatCurrency(partyStatementData.totalDebit)}</td>
              <td className="py-2.5 px-2.5 border border-slate-300 text-end font-mono">{formatCurrency(partyStatementData.totalCredit)}</td>
              <td className="py-2.5 px-2.5 border border-slate-300 text-end font-mono">
                {formatPartyBalanceText(partyStatementData.closingNet, partyStatementData.isDebitNormalParty)}
              </td>
            </tr>
          </tfoot>
        </table>

        {/* Signatures */}
        <div className="grid grid-cols-3 gap-6 pt-8 text-xs text-center text-slate-600">
          <div className="border-t border-slate-300 pt-2">{isAr ? 'أعده المحاسب' : 'Prepared By'}</div>
          <div className="border-t border-slate-300 pt-2">{isAr ? 'الاعتماد والمراجعة' : 'Approved By'}</div>
          <div className="border-t border-slate-300 pt-2">{isAr ? 'توقيع ومصادقة الطرف' : 'Party Confirmation'}</div>
        </div>
      </div>
    );
  };

  const voucherBadge = (row: GeneralLedgerRow) => {
    const styleMap: Record<VoucherCategory, string> = {
      journal: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400',
      payment: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400',
      sales_invoice: 'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-400',
      purchase_invoice: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400',
      pos_invoice: 'bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-400'
    };
    return (
      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap ${styleMap[row.voucherType]}`}>
        {isAr ? row.voucherTypeLabelAr : row.voucherTypeLabelEn}
      </span>
    );
  };

  return (
    <div className="space-y-4">
      {/* 0. TOP LEDGER & PARTY ACCOUNT STATEMENTS BAR */}
      {(!modalMode || ledgerViewMode !== 'gl') && (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2 shadow-xs no-print">
        <div className={`flex flex-wrap items-center gap-2 ${modalMode ? 'justify-end' : 'justify-between'}`}>
          {!modalMode && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLedgerViewMode('gl')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                ledgerViewMode === 'gl'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <BookText className="w-4 h-4" />
              <span>{isAr ? 'دفتر الأستاذ العام' : 'General Ledger'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLedgerViewMode('client');
                setStatementDisplayMode('summary');
                if (!selectedClientId && clients.length > 0) setSelectedClientId(clients[0].id);
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                ledgerViewMode === 'client'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>{isAr ? 'دفتر الأستاذ عملاء' : 'Clients Ledger'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLedgerViewMode('supplier');
                setStatementDisplayMode('summary');
                if (!selectedSupplierId && suppliers.length > 0) setSelectedSupplierId(suppliers[0].id);
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                ledgerViewMode === 'supplier'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Truck className="w-4 h-4" />
              <span>{isAr ? 'دفتر الأستاذ موردين' : 'Suppliers Ledger'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLedgerViewMode('employee');
                setStatementDisplayMode('summary');
                if (!selectedEmployeeId && employees.length > 0) setSelectedEmployeeId(employees[0].id);
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                ledgerViewMode === 'employee'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>{isAr ? 'دفتر الأستاذ موظفين' : 'Employees Ledger'}</span>
            </button>
          </div>
          )}

          {ledgerViewMode !== 'gl' && (
            <div className="flex flex-wrap items-center gap-2">
              {activePartyMeta && (
                <SendActionMenu
                  docType={ledgerViewMode === 'supplier' ? 'supplier' : 'client'}
                  getPayload={() =>
                    buildPartyStatementSendPayload(
                      isPrintStatementOpen ? 'printable-document' : 'gl-party-statement-capture'
                    )
                  }
                />
              )}
              <button
                type="button"
                disabled={!activePartyMeta}
                onClick={() => setIsPrintStatementOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 disabled:opacity-40 text-white transition-colors whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{isAr ? 'طباعة كشف الحساب' : 'Print Statement'}</span>
              </button>

              <button
                type="button"
                onClick={() => setStatementDisplayMode(prev => (prev === 'details' ? 'summary' : 'details'))}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  statementDisplayMode === 'details'
                    ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                    : 'text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{isAr ? 'كافة التفاصيل' : 'All Details'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
      )}

      {ledgerViewMode === 'gl' ? (
        <>
      {/* 1. KPI SUMMARY CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1.5">
            <span className="text-xs font-medium">{isAr ? 'إجمالي المدين (الفترة)' : 'Total Debit'}</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatCurrency(periodTotalDebit)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {dateFrom
              ? `${isAr ? 'الافتتاحي:' : 'Opening:'} ${formatSignedBalance(openingMetrics.net)}`
              : isAr
              ? settings.name
              : settings.nameEn || settings.name}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1.5">
            <span className="text-xs font-medium">{isAr ? 'إجمالي الدائن (الفترة)' : 'Total Credit'}</span>
            <TrendingDown className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-lg font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400">
            {formatCurrency(periodTotalCredit)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {distinctVouchersCount} {isAr ? 'مستند وسند مرحّل' : 'posted vouchers'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1.5">
            <span className="text-xs font-medium">{isAr ? 'الرصيد الختامي / الصافي' : 'Closing Net Balance'}</span>
            <Scale className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-lg font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
            {formatSignedBalance(closingNetBalance)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {accountFilter === 'all'
              ? isAr ? 'الفرق = 0 عند توازن جميع القيود' : 'Zero difference when balanced'
              : sortedAccounts.find(a => a.id === accountFilter)?.nameAr || ''}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1.5">
            <span className="text-xs font-medium">{isAr ? 'حركات دفتر الأستاذ' : 'GL Entries'}</span>
            <BookText className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {ledgerRows.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {distinctAccountsCount} {isAr ? 'حساب نشط بالحركة' : 'active accounts'}
          </div>
        </div>
      </div>

      {/* 2. ERPNEXT-STYLE FILTERS & EXTRACTION TOOLBAR */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <BookText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {isAr ? 'دفتر الأستاذ العام (General Ledger)' : 'General Ledger'}
            </h3>
            <span className="text-[11px] text-slate-400">
              • {formatReportPeriodLabel(dateFrom, dateTo, isAr)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Group By Mode */}
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg text-[11px]">
              <button
                type="button"
                onClick={() => setGroupBy('chronological')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                  groupBy === 'chronological'
                    ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {isAr ? 'كشف زمني' : 'Chronological'}
              </button>
              <button
                type="button"
                onClick={() => setGroupBy('account')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                  groupBy === 'account'
                    ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {isAr ? 'تجميع بالحساب' : 'Group by Account'}
              </button>
              <button
                type="button"
                onClick={() => setGroupBy('voucher')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                  groupBy === 'voucher'
                    ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {isAr ? 'تجميع بالسند' : 'Group by Voucher'}
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportExcel}
              disabled={ledgerRows.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{isAr ? 'تصدير Excel' : 'Export Excel'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              disabled={ledgerRows.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white transition-colors whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>{isAr ? 'تصدير PDF' : 'Export PDF'}</span>
            </button>
          </div>
        </div>

        {/* Filter Row 1: Search, Account (with search/add), Voucher Type, Cost Center, Branch */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div className="relative">
            <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={isAr ? 'بحث برقم السند، الحساب، الطرف أو البيان...' : 'Search voucher, account, party...'}
              className={`w-full py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:border-indigo-500 ${
                isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
              }`}
            />
          </div>

          <SelectOrAdd
            entityType="account"
            value={accountFilter}
            onChange={setAccountFilter}
            options={accountOptions}
            allowAllOption={{ value: 'all', label: isAr ? 'جميع الحسابات (دليل الحسابات)' : 'All Accounts' }}
            placeholder={isAr ? 'اختر الحساب...' : 'Select Account...'}
            compact
          />

          <select
            value={voucherTypeFilter}
            onChange={e => setVoucherTypeFilter(e.target.value as 'all' | VoucherCategory)}
            className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500"
          >
            <option value="all">{isAr ? 'كل أنواع المستندات' : 'All Voucher Types'}</option>
            <option value="journal">{isAr ? 'قيود اليومية' : 'Journal Entries'}</option>
            <option value="payment">{isAr ? 'سندات القبض والصرف' : 'Payment Vouchers'}</option>
            <option value="sales_invoice">{isAr ? 'فواتير المبيعات' : 'Sales Invoices'}</option>
            <option value="purchase_invoice">{isAr ? 'فواتير المشتريات' : 'Purchase Invoices'}</option>
            <option value="pos_invoice">{isAr ? 'فواتير نقاط البيع' : 'POS Invoices'}</option>
          </select>

          <SelectOrAdd
            entityType="cost_center"
            value={costCenterFilter}
            onChange={setCostCenterFilter}
            options={costCenterOptions}
            allowAllOption={{ value: 'all', label: isAr ? 'جميع مراكز التكلفة' : 'All Cost Centers' }}
            placeholder={isAr ? 'مركز التكلفة...' : 'Cost Center...'}
            compact
          />

          <SelectOrAdd
            entityType="branch"
            value={branchFilter}
            onChange={setBranchFilter}
            options={branchOptions}
            allowAllOption={{ value: 'all', label: isAr ? 'جميع الفروع' : 'All Branches' }}
            placeholder={isAr ? 'الفرع...' : 'Branch...'}
            compact
          />
        </div>

        {/* Filter Row 2: Date Range + Active Filter Reset */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <ReportDateRangeFilter
            dateFrom={dateFrom}
            dateTo={dateTo}
            onChangeFrom={setDateFrom}
            onChangeTo={setDateTo}
            onReset={() => {
              setDateFrom('');
              setDateTo('');
            }}
          />

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isAr ? 'إعادة ضبط الفلاتر' : 'Reset Filters'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Selection Export Bar */}
      <SelectionExportBar
        totalCount={ledgerRows.length}
        selectedCount={visibleSelectedCount}
        onToggleSelectAll={handleToggleSelectAll}
        onClearSelection={() => setSelectedIds(new Set())}
        onExportExcel={handleExportExcel}
        onExportPdf={handleExportPdf}
        isAr={isAr}
      />

      {/* 3. LEDGER TABLE / GROUPED VIEWS */}
      {ledgerRows.length === 0 && !dateFrom ? (
        <div className="p-10 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
          <BookText className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            {isAr ? 'لا توجد حركات محاسبية مطابقة للفلاتر المحددة' : 'No General Ledger entries match the selected filters'}
          </p>
          <p className="text-xs text-slate-400">
            {isAr
              ? 'قم بترحيل قيد يومية أو اعتماد سند قبض/صرف أو إصدار فاتورة مبيعات/مشتريات لتظهر القيود هنا تلقائياً'
              : 'Submit Journal Entries, Payment Vouchers, or Invoices to see ledger postings here'}
          </p>
        </div>
      ) : groupBy === 'chronological' ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={handleToggleSelectAll}
                      className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </th>
                  <th className="py-2.5 px-3 text-start font-semibold whitespace-nowrap">{isAr ? 'التاريخ' : 'Posting Date'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold whitespace-nowrap">{isAr ? 'الحساب' : 'Account'}</th>
                  <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">{isAr ? 'مدين' : 'Debit'}</th>
                  <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">{isAr ? 'دائن' : 'Credit'}</th>
                  <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">{isAr ? 'الرصيد التراكمي' : 'Balance'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold whitespace-nowrap">{isAr ? 'نوع ورقم السند' : 'Voucher'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold whitespace-nowrap">{isAr ? 'الحساب المقابل / الطرف' : 'Against / Party'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'البيان' : 'Remarks'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {/* Opening Balance Row (when Date From is active) */}
                {dateFrom && (
                  <tr className="bg-slate-50/80 dark:bg-slate-800/30 font-semibold text-slate-700 dark:text-slate-300">
                    <td className="py-2.5 px-3" />
                    <td className="py-2.5 px-3 font-mono text-[11px]">{dateFrom}</td>
                    <td className="py-2.5 px-3 font-bold">{isAr ? 'الرصيد الافتتاحي لما قبل الفترة' : 'Opening Balance'}</td>
                    <td className="py-2.5 px-3 text-end font-mono tabular-nums">{formatCurrency(openingMetrics.debit)}</td>
                    <td className="py-2.5 px-3 text-end font-mono tabular-nums">{formatCurrency(openingMetrics.credit)}</td>
                    <td className="py-2.5 px-3 text-end font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                      {formatSignedBalance(openingMetrics.net)}
                    </td>
                    <td colSpan={3} className="py-2.5 px-3 text-slate-400 text-[11px]">
                      {isAr ? 'مرحل من الفترات السابقة' : 'Carried forward'}
                    </td>
                  </tr>
                )}

                {ledgerRows.map(row => {
                  const isSelected = selectedIds.has(row.id);
                  return (
                    <tr
                      key={row.id}
                      onClick={() => {
                        if (
                          row.voucherType === 'sales_invoice' ||
                          row.voucherType === 'purchase_invoice' ||
                          row.voucherType === 'payment'
                        ) {
                          const opened = handleOpenReferencedDocument(row.voucherType, row.voucherNo, row.sourceId);
                          if (opened) return;
                        }
                        setInspectedVoucherKey(`${row.voucherType}::${row.voucherNo}`);
                      }}
                      title={
                        row.voucherType === 'sales_invoice' ||
                        row.voucherType === 'purchase_invoice' ||
                        row.voucherType === 'payment'
                          ? isAr
                            ? 'اضغط لفتح المستند ومراجعته أو تعديله أو سداده في نفس الشاشة'
                            : 'Click to open document in place'
                          : undefined
                      }
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-indigo-50/40 dark:bg-indigo-950/25'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-2.5 px-3 text-center" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(row.id)}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {row.postingDate}
                      </td>
                      <td className="py-2.5 px-3" onClick={e => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => setAccountFilter(row.accountId)}
                          title={isAr ? 'تصفية كشف هذا الحساب' : 'Filter by this account'}
                          className="text-start hover:underline group"
                        >
                          <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 me-1.5">
                            {row.accountCode}
                          </span>
                          <span className="font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                            {row.accountName}
                          </span>
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-end font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        {row.debit > 0 ? formatCurrency(row.debit) : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-end font-mono font-semibold tabular-nums text-rose-600 dark:text-rose-400 whitespace-nowrap">
                        {row.credit > 0 ? formatCurrency(row.credit) : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-end font-mono font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                        {formatSignedBalance(row.runningBalance)}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center gap-1.5">
                          {voucherBadge(row)}
                          {row.voucherType === 'sales_invoice' ||
                          row.voucherType === 'purchase_invoice' ||
                          row.voucherType === 'payment' ? (
                            <button
                              type="button"
                              onClick={() => handleOpenReferencedDocument(row.voucherType, row.voucherNo, row.sourceId)}
                              className="font-mono font-semibold text-indigo-600 dark:text-indigo-400 underline decoration-indigo-300 dark:decoration-indigo-700 underline-offset-2 hover:text-indigo-800"
                            >
                              {row.voucherNo}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setInspectedVoucherKey(`${row.voucherType}::${row.voucherNo}`)}
                              className="font-mono font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                            >
                              {row.voucherNo}
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 max-w-[200px]">
                        <div className="truncate text-slate-700 dark:text-slate-300" title={row.againstAccount}>
                          {row.againstAccount}
                        </div>
                        {row.partyName && (
                          <div className="text-[10px] text-slate-400 truncate">
                            {row.partyType}: {row.partyName}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 max-w-[220px]">
                        <div className="truncate text-slate-600 dark:text-slate-400" title={row.remarks}>
                          {row.remarks}
                        </div>
                        {(row.costCenterName || row.branchName) && (
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5 truncate">
                            {row.costCenterName && <span>{row.costCenterName}</span>}
                            {row.branchName && <span>• {row.branchName}</span>}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 font-bold text-slate-900 dark:text-white">
                  <td colSpan={3} className="py-3 px-3">
                    {isAr ? 'الإجمالي والرصيد الختامي' : 'Period Totals & Closing Balance'} ({ledgerRows.length})
                  </td>
                  <td className="py-3 px-3 text-end font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(periodTotalDebit)}
                  </td>
                  <td className="py-3 px-3 text-end font-mono tabular-nums text-rose-600 dark:text-rose-400">
                    {formatCurrency(periodTotalCredit)}
                  </td>
                  <td className="py-3 px-3 text-end font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                    {formatSignedBalance(closingNetBalance)}
                  </td>
                  <td colSpan={3} />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      ) : groupBy === 'account' ? (
        /* GROUPED BY ACCOUNT VIEW (ERPNext Account Statement mode) */
        <div className="space-y-3">
          {groupedByAccount.map(group => (
            <div
              key={group.accountId}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-bold">
                    {group.accountCode}
                  </span>
                  <span className="text-sm font-bold text-slate-900 dark:text-white">{group.accountName}</span>
                  <span className="text-[11px] text-slate-400">({group.rows.length})</span>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
                  {dateFrom && (
                    <span className="text-slate-500">
                      {isAr ? 'افتتاحي:' : 'Open:'} <strong>{formatSignedBalance(group.opening)}</strong>
                    </span>
                  )}
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {isAr ? 'مدين:' : 'Dr:'} <strong>{formatCurrency(group.totalDebit)}</strong>
                  </span>
                  <span className="text-rose-600 dark:text-rose-400">
                    {isAr ? 'دائن:' : 'Cr:'} <strong>{formatCurrency(group.totalCredit)}</strong>
                  </span>
                  <span className="text-indigo-600 dark:text-indigo-400 font-bold">
                    {isAr ? 'الختامي:' : 'Close:'} {formatSignedBalance(group.closing)}
                  </span>
                </div>
              </div>

              {group.rows.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-start">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                        <th className="py-2 px-3 text-start font-semibold">{isAr ? 'التاريخ' : 'Date'}</th>
                        <th className="py-2 px-3 text-start font-semibold">{isAr ? 'السند' : 'Voucher'}</th>
                        <th className="py-2 px-3 text-start font-semibold">{isAr ? 'الحساب المقابل' : 'Against'}</th>
                        <th className="py-2 px-3 text-start font-semibold">{isAr ? 'البيان' : 'Remarks'}</th>
                        <th className="py-2 px-3 text-end font-semibold">{isAr ? 'مدين' : 'Debit'}</th>
                        <th className="py-2 px-3 text-end font-semibold">{isAr ? 'دائن' : 'Credit'}</th>
                        <th className="py-2 px-3 text-end font-semibold">{isAr ? 'الرصيد' : 'Balance'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                      {group.rows.map(r => (
                        <tr
                          key={r.id}
                          onClick={() => {
                            if (
                              r.voucherType === 'sales_invoice' ||
                              r.voucherType === 'purchase_invoice' ||
                              r.voucherType === 'payment'
                            ) {
                              const opened = handleOpenReferencedDocument(r.voucherType, r.voucherNo, r.sourceId);
                              if (opened) return;
                            }
                            setInspectedVoucherKey(`${r.voucherType}::${r.voucherNo}`);
                          }}
                          className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        >
                          <td className="py-2 px-3 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">{r.postingDate}</td>
                          <td className="py-2 px-3 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              {voucherBadge(r)}
                              <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">{r.voucherNo}</span>
                            </div>
                          </td>
                          <td className="py-2 px-3 text-slate-700 dark:text-slate-300 max-w-[180px] truncate">{r.againstAccount}</td>
                          <td className="py-2 px-3 text-slate-600 dark:text-slate-400 max-w-[220px] truncate">{r.remarks}</td>
                          <td className="py-2 px-3 text-end font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                            {r.debit > 0 ? formatCurrency(r.debit) : '—'}
                          </td>
                          <td className="py-2 px-3 text-end font-mono tabular-nums text-rose-600 dark:text-rose-400">
                            {r.credit > 0 ? formatCurrency(r.credit) : '—'}
                          </td>
                          <td className="py-2 px-3 text-end font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                            {formatSignedBalance(r.runningBalance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        /* GROUPED BY VOUCHER VIEW */
        <div className="space-y-3">
          {groupedByVoucher.map(v => (
            <div
              key={v.key}
              onClick={() => setInspectedVoucherKey(`${v.voucherType}::${v.voucherNo}`)}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 rounded-xl overflow-hidden shadow-xs cursor-pointer transition-colors"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2 text-xs">
                  {voucherBadge(v.rows[0])}
                  <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{v.voucherNo}</span>
                  <span className="text-slate-400">• {v.postingDate}</span>
                  <span className="text-slate-600 dark:text-slate-300 truncate max-w-md">{v.remarks}</span>
                </div>
                <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    {isAr ? 'مدين:' : 'Dr:'} {formatCurrency(v.totalDebit)}
                  </span>
                  <span className="text-rose-600 dark:text-rose-400 font-semibold">
                    {isAr ? 'دائن:' : 'Cr:'} {formatCurrency(v.totalCredit)}
                  </span>
                </div>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {v.rows.map(r => (
                  <div key={r.id} className="flex items-center justify-between px-4 py-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {r.accountCode}
                      </span>
                      <span className="font-medium text-slate-900 dark:text-white truncate">{r.accountName}</span>
                    </div>
                    <div className="flex items-center gap-6 font-mono tabular-nums shrink-0">
                      <span className="w-24 text-end text-emerald-600 dark:text-emerald-400">
                        {r.debit > 0 ? formatCurrency(r.debit) : '—'}
                      </span>
                      <span className="w-24 text-end text-rose-600 dark:text-rose-400">
                        {r.credit > 0 ? formatCurrency(r.credit) : '—'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. VOUCHER DRILL-DOWN MODAL */}
      {inspectedVoucherKey && inspectedVoucherLines.length > 0 && (() => {
        const head = inspectedVoucherLines[0];
        const totalDr = inspectedVoucherLines.reduce((s, l) => s + l.debit, 0);
        const totalCr = inspectedVoucherLines.reduce((s, l) => s + l.credit, 0);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
            <div className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-bold">
                      {head.voucherNo}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {isAr ? `تفاصيل القيد المحاسبي (${head.voucherTypeLabelAr})` : `GL Voucher Details (${head.voucherTypeLabelEn})`}
                    </h3>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> {head.postingDate}
                    </span>
                    {head.partyName && (
                      <span>
                        {head.partyType}: <strong>{head.partyName}</strong>
                      </span>
                    )}
                    {head.branchName && (
                      <span className="inline-flex items-center gap-1">
                        <GitBranch className="w-3 h-3" /> {head.branchName}
                      </span>
                    )}
                    {head.costCenterName && (
                      <span className="inline-flex items-center gap-1">
                        <Target className="w-3 h-3" /> {head.costCenterName}
                      </span>
                    )}
                  </p>
                </div>

                <button
                  onClick={() => setInspectedVoucherKey(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-4">
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-700 dark:text-slate-300">
                  <strong className="text-slate-500 dark:text-slate-400 me-1">{isAr ? 'البيان:' : 'Remarks:'}</strong>
                  {head.remarks}
                </div>

                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                  <table className="w-full text-xs text-start">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                        <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'رمز الحساب' : 'Code'}</th>
                        <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'اسم الحساب' : 'Account'}</th>
                        <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'مدين' : 'Debit'}</th>
                        <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'دائن' : 'Credit'}</th>
                        <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'ملاحظات' : 'Notes'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                      {inspectedVoucherLines.map(line => (
                        <tr key={line.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-300">{line.accountCode}</td>
                          <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">{line.accountName}</td>
                          <td className="py-2.5 px-3 text-end font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                            {line.debit > 0 ? formatCurrency(line.debit) : '—'}
                          </td>
                          <td className="py-2.5 px-3 text-end font-mono tabular-nums text-rose-600 dark:text-rose-400 font-semibold">
                            {line.credit > 0 ? formatCurrency(line.credit) : '—'}
                          </td>
                          <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400">{line.remarks}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-bold">
                        <td colSpan={2} className="py-2.5 px-3 text-slate-900 dark:text-white">
                          {isAr ? 'إجمالي طرفي القيد' : 'Totals'}
                        </td>
                        <td className="py-2.5 px-3 text-end font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(totalDr)}
                        </td>
                        <td className="py-2.5 px-3 text-end font-mono tabular-nums text-rose-600 dark:text-rose-400">
                          {formatCurrency(totalCr)}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                          {Math.abs(totalDr - totalCr) < 0.01 ? (isAr ? 'متوازن' : 'Balanced') : ''}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              <div className="flex items-center justify-between px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                <div className="flex items-center gap-2">
                  {(head.voucherType === 'journal' || head.voucherType === 'payment') && (
                    <button
                      type="button"
                      onClick={() => {
                        const targetTab = head.voucherType === 'journal' ? 'journals' : 'treasury';
                        setInspectedVoucherKey(null);
                        setAccountingSubTab(targetTab);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>
                        {head.voucherType === 'journal'
                          ? isAr ? 'الانتقال إلى قيود اليومية' : 'Open Journal Entries'
                          : isAr ? 'الانتقال إلى السندات' : 'Open Vouchers'}
                      </span>
                    </button>
                  )}
                  {(head.voucherType === 'sales_invoice' || head.voucherType === 'purchase_invoice' || head.voucherType === 'payment') && (
                    <button
                      type="button"
                      onClick={() => {
                        setInspectedVoucherKey(null);
                        handleOpenReferencedDocument(head.voucherType, head.voucherNo, head.sourceId);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>
                        {head.voucherType === 'payment'
                          ? isAr ? 'فتح السند للتعديل' : 'Open Voucher'
                          : isAr ? 'فتح الفاتورة (تعديل / دفع / مراجعة)' : 'Open Invoice / Bill'}
                      </span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      triggerPdfExport({
                        title: `${isAr ? 'مستند قيد دفتر الأستاذ' : 'GL Voucher'} - ${head.voucherNo}`,
                        subtitle: `${head.postingDate} | ${head.remarks}`,
                        companyName: isAr ? settings.name : settings.nameEn || settings.name,
                        companyNameEn: settings.nameEn,
                        taxNumber: settings.taxNumber,
                        isAr,
                        columns: [
                          { header: isAr ? 'كود الحساب' : 'Code', key: 'accountCode' },
                          { header: isAr ? 'اسم الحساب' : 'Account', key: 'accountName' },
                          { header: isAr ? 'مدين' : 'Debit', key: 'debit' },
                          { header: isAr ? 'دائن' : 'Credit', key: 'credit' },
                          { header: isAr ? 'البيان' : 'Remarks', key: 'remarks' }
                        ],
                        rows: inspectedVoucherLines.map(l => ({
                          accountCode: l.accountCode,
                          accountName: l.accountName,
                          debit: l.debit,
                          credit: l.credit,
                          remarks: l.remarks
                        }))
                      });
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-900 text-white transition-colors"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>{isAr ? 'طباعة PDF' : 'Print PDF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectedVoucherKey(null)}
                    className="px-4 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-200/70 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                  >
                    {isAr ? 'إغلاق' : 'Close'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
        </>
      ) : (
        /* PARTY STATEMENT VIEW (CLIENT / SUPPLIER / EMPLOYEE) */
        <div className="space-y-4">
          {/* Selector & Date Range Toolbar */}
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3 no-print">
            <div className={`grid grid-cols-1 gap-3 items-end ${modalMode && initialPartyId ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
              {!(modalMode && initialPartyId) && (
              <div>
                {ledgerViewMode === 'client' && (
                  <PartySearchSelect
                    type="client"
                    label={isAr ? 'اختر العميل لعرض كشف الحساب' : 'Select Client'}
                    selectedId={selectedClientId}
                    selectedName={selectedClient?.name || selectedClient?.companyName}
                    onSelect={party => setSelectedClientId(party.id)}
                    placeholder={isAr ? 'ابحث عن عميل بالاسم أو الهاتف...' : 'Search client...'}
                  />
                )}
                {ledgerViewMode === 'supplier' && (
                  <PartySearchSelect
                    type="supplier"
                    label={isAr ? 'اختر المورد لعرض كشف الحساب' : 'Select Supplier'}
                    selectedId={selectedSupplierId}
                    selectedName={selectedSupplier?.name || selectedSupplier?.companyName}
                    onSelect={party => setSelectedSupplierId(party.id)}
                    placeholder={isAr ? 'ابحث عن مورد بالاسم أو الهاتف...' : 'Search supplier...'}
                  />
                )}
                {ledgerViewMode === 'employee' && (
                  <SelectOrAdd
                    entityType="employee"
                    label={isAr ? 'اختر الموظف لعرض كشف الحساب' : 'Select Employee'}
                    value={selectedEmployeeId}
                    onChange={setSelectedEmployeeId}
                    placeholder={isAr ? 'ابحث عن موظف بالاسم أو الكود أو الهاتف...' : 'Search employee...'}
                    options={employees.map(emp => ({
                      value: emp.id,
                      label: [
                        emp.employeeCode ? `${emp.employeeCode} -` : '',
                        emp.name,
                        emp.position ? `(${emp.position})` : '',
                        emp.phone ? `- ${emp.phone}` : ''
                      ]
                        .filter(Boolean)
                        .join(' ')
                    }))}
                  />
                )}
              </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  {isAr ? 'بحث داخل حركات كشف الحساب' : 'Search Statement Lines'}
                </label>
                <div className="relative">
                  <Search className={`w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
                  <input
                    type="text"
                    value={statementSearch}
                    onChange={e => setStatementSearch(e.target.value)}
                    placeholder={isAr ? 'رقم الفاتورة، السند، البيان...' : 'Voucher #, description...'}
                    className={`w-full py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white ${
                      isAr ? 'pr-8 pl-3' : 'pl-8 pr-3'
                    }`}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <ReportDateRangeFilter
                  dateFrom={dateFrom}
                  dateTo={dateTo}
                  onChangeFrom={setDateFrom}
                  onChangeTo={setDateTo}
                  onReset={() => {
                    setDateFrom('');
                    setDateTo('');
                    setStatementSearch('');
                  }}
                />
              </div>
            </div>
          </div>

          {!activePartyMeta ? (
            <div className="p-10 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
              {ledgerViewMode === 'client' && <Users className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />}
              {ledgerViewMode === 'supplier' && <Truck className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />}
              {ledgerViewMode === 'employee' && <UserCheck className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />}
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                {ledgerViewMode === 'client'
                  ? isAr ? 'اختر عميلاً لعرض كشف حسابه التفصيلي' : 'Select a client to view their account statement'
                  : ledgerViewMode === 'supplier'
                  ? isAr ? 'اختر مورداً لعرض كشف حسابه التفصيلي' : 'Select a supplier to view their account statement'
                  : isAr ? 'اختر موظفاً لعرض كشف حسابه التفصيلي' : 'Select an employee to view their account statement'}
              </p>
            </div>
          ) : (
            <>
              {/* Party Info Banner + 4 Summary KPIs */}
              <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold">
                      {activePartyMeta.statementTitle}
                    </span>
                    <h3 className="text-base font-black text-slate-900 dark:text-white">{activePartyMeta.name}</h3>
                    {activePartyMeta.subLabel && (
                      <span className="text-xs text-slate-500 dark:text-slate-400">({activePartyMeta.subLabel})</span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
                    {activePartyMeta.taxOrCode && (
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Hash className="w-3 h-3" /> {activePartyMeta.taxOrCode}
                      </span>
                    )}
                    {activePartyMeta.phone && (
                      <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                        <Phone className="w-3 h-3" /> {activePartyMeta.phone}
                      </span>
                    )}
                    {activePartyMeta.email && (
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3 h-3" /> {activePartyMeta.email}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> {formatReportPeriodLabel(dateFrom, dateTo, isAr)}
                    </span>
                  </div>
                </div>

                <div className="text-end">
                  <span className="text-[11px] text-slate-400 block">
                    {isAr ? 'الوضع الحالي للعرض' : 'Current View Mode'}
                  </span>
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    {statementDisplayMode === 'details'
                      ? isAr ? 'كل التفاصيل (كشف مفصل بالبنود)' : 'All Details Mode'
                      : isAr ? 'ملخص كشف الحساب' : 'Summary Statement Mode'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
                  <span className="text-xs text-slate-500 dark:text-slate-400 block mb-1">
                    {isAr ? 'الرصيد الافتتاحي' : 'Opening Balance'}
                  </span>
                  <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                    {formatPartyBalanceText(partyStatementData.openingNet, partyStatementData.isDebitNormalParty)}
                  </div>
                </div>

                <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
                  <span className="text-xs text-slate-500 dark:text-slate-400 block mb-1">
                    {ledgerViewMode === 'client'
                      ? isAr ? 'إجمالي الفواتير / المدين' : 'Total Billed (Debit)'
                      : ledgerViewMode === 'supplier'
                      ? isAr ? 'المسدد والمرتجعات (مدين)' : 'Paid & Returns (Debit)'
                      : isAr ? 'المنصرف والخصومات (مدين)' : 'Disbursed & Deductions (Debit)'}
                  </span>
                  <div className="text-base font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(partyStatementData.totalDebit)}
                  </div>
                </div>

                <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
                  <span className="text-xs text-slate-500 dark:text-slate-400 block mb-1">
                    {ledgerViewMode === 'client'
                      ? isAr ? 'التحصيل والمرتجعات (دائن)' : 'Collected & Returns (Credit)'
                      : ledgerViewMode === 'supplier'
                      ? isAr ? 'إجمالي المشتريات (دائن)' : 'Total Billed (Credit)'
                      : isAr ? 'المستحقات والرواتب (دائن)' : 'Accrued Pay & Claims (Credit)'}
                  </span>
                  <div className="text-base font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400">
                    {formatCurrency(partyStatementData.totalCredit)}
                  </div>
                </div>

                <div className="p-4 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50 rounded-xl shadow-xs">
                  <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200 block mb-1">
                    {isAr ? 'الرصيد الختامي الصافي' : 'Net Closing Balance'}
                  </span>
                  <div className="text-base font-black font-mono tabular-nums text-indigo-700 dark:text-indigo-300">
                    {formatPartyBalanceText(partyStatementData.closingNet, partyStatementData.isDebitNormalParty)}
                  </div>
                </div>
              </div>

              {/* Statement Table */}
              {partyStatementData.rows.length === 0 && !dateFrom ? (
                <div className="p-10 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
                  <FileText className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {isAr ? 'لا توجد حركات مالية مسجلة لهذا الحساب خلال الفترة' : 'No financial transactions found for this account'}
                  </p>
                </div>
              ) : (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-start">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400">
                          <th className="py-2.5 px-3 text-start font-semibold whitespace-nowrap">{isAr ? 'التاريخ' : 'Date'}</th>
                          <th className="py-2.5 px-3 text-start font-semibold whitespace-nowrap">{isAr ? 'نوع الحركة' : 'Type'}</th>
                          <th className="py-2.5 px-3 text-start font-semibold whitespace-nowrap">{isAr ? 'رقم المستند' : 'Ref #'}</th>
                          <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'البيان' : 'Description'}</th>
                          <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">{isAr ? 'مدين' : 'Debit'}</th>
                          <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">{isAr ? 'دائن' : 'Credit'}</th>
                          <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">{isAr ? 'الرصيد التراكمي' : 'Balance'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                        {dateFrom && (
                          <tr className="bg-slate-50/80 dark:bg-slate-800/30 font-semibold text-slate-700 dark:text-slate-300">
                            <td className="py-2.5 px-3 font-mono text-[11px]">{dateFrom}</td>
                            <td className="py-2.5 px-3" colSpan={3}>
                              {isAr ? 'الرصيد الافتتاحي لما قبل الفترة المحددة' : 'Opening Balance carried forward'}
                            </td>
                            <td className="py-2.5 px-3 text-end font-mono tabular-nums">{formatCurrency(partyStatementData.openingDebit)}</td>
                            <td className="py-2.5 px-3 text-end font-mono tabular-nums">{formatCurrency(partyStatementData.openingCredit)}</td>
                            <td className="py-2.5 px-3 text-end font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                              {formatPartyBalanceText(partyStatementData.openingNet, partyStatementData.isDebitNormalParty)}
                            </td>
                          </tr>
                        )}

                        {partyStatementData.rows.map(row => (
                          <React.Fragment key={row.id}>
                            <tr
                              onClick={() => {
                                if (
                                  row.docTypeKey === 'invoice' ||
                                  row.docTypeKey === 'return' ||
                                  row.docTypeKey === 'bill' ||
                                  row.docTypeKey === 'bill_return' ||
                                  row.docTypeKey === 'payment'
                                ) {
                                  const opened = handleOpenReferencedDocument(row.docTypeKey, row.referenceNo);
                                  if (opened) return;
                                }
                                setInspectedStatementRow(row);
                              }}
                              title={
                                row.docTypeKey === 'invoice' ||
                                row.docTypeKey === 'return' ||
                                row.docTypeKey === 'bill' ||
                                row.docTypeKey === 'bill_return' ||
                                row.docTypeKey === 'payment'
                                  ? isAr
                                    ? 'اضغط لفتح المستند ومراجعته أو تعديله أو سداده في نفس الشاشة'
                                    : 'Click to open document in place'
                                  : undefined
                              }
                              className={`cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                                row.informationalOnly ? 'opacity-70 bg-slate-50/40 dark:bg-slate-800/20' : ''
                              }`}
                            >
                              <td className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                                {row.date}
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                                    row.docTypeKey === 'return' || row.docTypeKey === 'pos_return' || row.docTypeKey === 'bill_return'
                                      ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                                      : row.docTypeKey === 'payment'
                                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                                      : row.docTypeKey === 'payroll' || row.docTypeKey === 'expense_claim'
                                      ? 'bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300'
                                      : 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                                  }`}
                                >
                                  {isAr ? row.docTypeLabelAr : row.docTypeLabelEn}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-mono font-semibold text-indigo-600 dark:text-indigo-400 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                                {row.docTypeKey === 'invoice' ||
                                row.docTypeKey === 'return' ||
                                row.docTypeKey === 'bill' ||
                                row.docTypeKey === 'bill_return' ||
                                row.docTypeKey === 'payment' ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const opened = handleOpenReferencedDocument(row.docTypeKey, row.referenceNo);
                                      if (!opened) setInspectedStatementRow(row);
                                    }}
                                    title={isAr ? 'اضغط لفتح المستند ومراجعته أو تعديله أو دفعه' : 'Open document to review, edit, or pay'}
                                    className="inline-flex items-center gap-1 underline decoration-indigo-300 dark:decoration-indigo-700 underline-offset-2 hover:text-indigo-800 dark:hover:text-indigo-300 cursor-pointer"
                                  >
                                    <FileText className="w-3 h-3 shrink-0" />
                                    <span>{row.referenceNo}</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setInspectedStatementRow(row)}
                                    className="hover:underline"
                                  >
                                    {row.referenceNo}
                                  </button>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-slate-800 dark:text-slate-200 max-w-xs">
                                <div className="font-medium truncate" title={row.description}>
                                  {row.description}
                                </div>
                                {(row.paymentMethodLabel || row.notes) && statementDisplayMode === 'summary' && (
                                  <div className="text-[10px] text-slate-400 truncate">
                                    {[row.paymentMethodLabel, row.notes].filter(Boolean).join(' · ')}
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-end font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                                {row.debit > 0 ? formatCurrency(row.debit) : '—'}
                              </td>
                              <td className="py-2.5 px-3 text-end font-mono font-semibold tabular-nums text-rose-600 dark:text-rose-400 whitespace-nowrap">
                                {row.credit > 0 ? formatCurrency(row.credit) : '—'}
                              </td>
                              <td className="py-2.5 px-3 text-end font-mono font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                                {formatPartyBalanceText(row.runningBalance, partyStatementData.isDebitNormalParty)}
                              </td>
                            </tr>

                            {/* Expanded Full Details Row when 'كل التفاصيل' mode is active */}
                            {statementDisplayMode === 'details' && (row.detailLines?.length || row.againstAccount || row.notes || row.costCenterName || row.branchName) && (
                              <tr className="bg-slate-50/70 dark:bg-slate-800/30">
                                <td />
                                <td colSpan={6} className="py-2 px-3 text-[11px] text-slate-600 dark:text-slate-300">
                                  <div className="flex flex-wrap items-center gap-3 mb-1 text-slate-500 dark:text-slate-400">
                                    {row.paymentMethodLabel && (
                                      <span>
                                        <strong>{isAr ? 'طريقة الدفع:' : 'Method:'}</strong> {row.paymentMethodLabel}
                                      </span>
                                    )}
                                    {row.againstAccount && (
                                      <span>
                                        <strong>{isAr ? 'الحساب المقابل:' : 'Account:'}</strong> {row.againstAccount}
                                      </span>
                                    )}
                                    {row.costCenterName && (
                                      <span>
                                        <strong>{isAr ? 'مركز التكلفة:' : 'Cost Center:'}</strong> {row.costCenterName}
                                      </span>
                                    )}
                                    {row.branchName && (
                                      <span>
                                        <strong>{isAr ? 'الفرع:' : 'Branch:'}</strong> {row.branchName}
                                      </span>
                                    )}
                                    {row.notes && (
                                      <span>
                                        <strong>{isAr ? 'ملاحظات:' : 'Notes:'}</strong> {row.notes}
                                      </span>
                                    )}
                                  </div>
                                  {row.detailLines && row.detailLines.length > 0 && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 mt-1">
                                      {row.detailLines.map((dl, dIdx) => (
                                        <div
                                          key={dIdx}
                                          className="flex items-center justify-between gap-2 px-2.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/70"
                                        >
                                          <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                                            {dl.label}
                                            {dl.qty !== undefined ? ` × ${dl.qty}` : ''}
                                            {dl.note ? ` (${dl.note})` : ''}
                                          </span>
                                          {dl.total !== undefined && (
                                            <span className="font-mono font-semibold text-slate-700 dark:text-slate-300 shrink-0">
                                              {formatCurrency(dl.total)}
                                            </span>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 font-bold text-slate-900 dark:text-white">
                          <td colSpan={4} className="py-3 px-3">
                            {isAr ? 'الإجمالي والرصيد النهائي' : 'Period Totals & Closing Balance'} ({partyStatementData.rows.length})
                          </td>
                          <td className="py-3 px-3 text-end font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                            {formatCurrency(partyStatementData.totalDebit)}
                          </td>
                          <td className="py-3 px-3 text-end font-mono tabular-nums text-rose-600 dark:text-rose-400">
                            {formatCurrency(partyStatementData.totalCredit)}
                          </td>
                          <td className="py-3 px-3 text-end font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                            {formatPartyBalanceText(partyStatementData.closingNet, partyStatementData.isDebitNormalParty)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Row Detail Modal ('كل التفاصيل' single transaction drill-down) */}
          {inspectedStatementRow && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs no-print">
              <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden max-h-[88vh] flex flex-col">
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold">
                        {inspectedStatementRow.referenceNo}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {isAr ? inspectedStatementRow.docTypeLabelAr : inspectedStatementRow.docTypeLabelEn}
                      </h3>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {inspectedStatementRow.date}
                      </span>
                      {activePartyMeta && (
                        <span>
                          {activePartyMeta.roleLabel}: <strong>{activePartyMeta.name}</strong>
                        </span>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedStatementRow(null)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 overflow-y-auto space-y-4 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-1.5">
                    <div className="font-semibold text-slate-900 dark:text-white">{inspectedStatementRow.description}</div>
                    <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
                      {inspectedStatementRow.paymentMethodLabel && (
                        <span>{isAr ? 'طريقة الدفع:' : 'Method:'} {inspectedStatementRow.paymentMethodLabel}</span>
                      )}
                      {inspectedStatementRow.againstAccount && (
                        <span>{isAr ? 'الحساب:' : 'Account:'} {inspectedStatementRow.againstAccount}</span>
                      )}
                      {inspectedStatementRow.costCenterName && (
                        <span>{isAr ? 'مركز التكلفة:' : 'Cost Center:'} {inspectedStatementRow.costCenterName}</span>
                      )}
                      {inspectedStatementRow.branchName && (
                        <span>{isAr ? 'الفرع:' : 'Branch:'} {inspectedStatementRow.branchName}</span>
                      )}
                      {inspectedStatementRow.notes && (
                        <span>{isAr ? 'ملاحظات:' : 'Notes:'} {inspectedStatementRow.notes}</span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 text-center">
                      <span className="text-[11px] text-slate-500 block">{isAr ? 'مدين' : 'Debit'}</span>
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                        {formatCurrency(inspectedStatementRow.debit)}
                      </span>
                    </div>
                    <div className="p-3 rounded-lg bg-rose-50/70 dark:bg-rose-950/30 text-center">
                      <span className="text-[11px] text-slate-500 block">{isAr ? 'دائن' : 'Credit'}</span>
                      <span className="font-mono font-bold text-rose-700 dark:text-rose-300">
                        {formatCurrency(inspectedStatementRow.credit)}
                      </span>
                    </div>
                    <div className="p-3 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 text-center">
                      <span className="text-[11px] text-slate-500 block">{isAr ? 'الرصيد بعد الحركة' : 'Balance After'}</span>
                      <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">
                        {formatPartyBalanceText(inspectedStatementRow.runningBalance, partyStatementData.isDebitNormalParty)}
                      </span>
                    </div>
                  </div>

                  {inspectedStatementRow.detailLines && inspectedStatementRow.detailLines.length > 0 && (
                    <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                      <table className="w-full text-xs text-start">
                        <thead>
                          <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                            <th className="py-2 px-3 text-start font-semibold">{isAr ? 'البند / البيان' : 'Item / Component'}</th>
                            <th className="py-2 px-3 text-center font-semibold">{isAr ? 'الكمية / الوصف' : 'Qty / Info'}</th>
                            <th className="py-2 px-3 text-end font-semibold">{isAr ? 'القيمة' : 'Amount'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                          {inspectedStatementRow.detailLines.map((dl, idx) => (
                            <tr key={idx}>
                              <td className="py-2 px-3 font-medium text-slate-900 dark:text-white">{dl.label}</td>
                              <td className="py-2 px-3 text-center text-slate-500 font-mono">
                                {dl.qty !== undefined ? dl.qty : dl.note || '—'}
                                {dl.unitPrice !== undefined ? ` × ${formatCurrency(dl.unitPrice)}` : ''}
                              </td>
                              <td className="py-2 px-3 text-end font-mono font-semibold text-slate-900 dark:text-white">
                                {dl.total !== undefined ? formatCurrency(dl.total) : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/50 dark:bg-slate-800/30">
                  <div>
                    {(inspectedStatementRow.docTypeKey === 'invoice' ||
                      inspectedStatementRow.docTypeKey === 'return' ||
                      inspectedStatementRow.docTypeKey === 'bill' ||
                      inspectedStatementRow.docTypeKey === 'bill_return' ||
                      inspectedStatementRow.docTypeKey === 'payment') && (
                      <button
                        type="button"
                        onClick={() => {
                          const targetRow = inspectedStatementRow;
                          setInspectedStatementRow(null);
                          handleOpenReferencedDocument(targetRow.docTypeKey, targetRow.referenceNo);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>
                          {inspectedStatementRow.docTypeKey === 'payment'
                            ? isAr ? 'فتح السند' : 'Open Voucher'
                            : isAr ? 'فتح الفاتورة (تعديل / سداد / مراجعة)' : 'Open Invoice / Bill'}
                        </span>
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedStatementRow(null)}
                    className="px-4 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-200/80 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                  >
                    {isAr ? 'إغلاق' : 'Close'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Off-screen Printable Statement for direct multi-channel Send without opening Print Modal */}
          {!isPrintStatementOpen && activePartyMeta && (
            <div
              aria-hidden="true"
              className="no-print"
              style={{
                position: 'fixed',
                left: 0,
                top: 0,
                width: 0,
                height: 0,
                overflow: 'hidden',
                pointerEvents: 'none',
                zIndex: -9999
              }}
            >
              <div style={{ width: '794px', backgroundColor: '#ffffff', color: '#0f172a' }}>
                {renderPrintablePartyStatement('gl-party-statement-capture', false)}
              </div>
            </div>
          )}

          {/* Printable A4 Account Statement Modal */}
          {isPrintStatementOpen && activePartyMeta && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white">
              <div className="w-full max-w-4xl bg-white text-slate-900 rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col print:shadow-none print:border-none print:max-h-none print:overflow-visible print:my-0">
                <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-200 bg-slate-50 no-print">
                  <span className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Printer className="w-4 h-4 text-indigo-600" />
                    {isAr ? 'معاينة طباعة كشف الحساب' : 'Account Statement Print Preview'}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <SendActionMenu
                      docType={ledgerViewMode === 'supplier' ? 'supplier' : 'client'}
                      getPayload={() => buildPartyStatementSendPayload('printable-document')}
                    />
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{isAr ? 'طباعة الآن' : 'Print Now'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPrintStatementOpen(false)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-slate-200 hover:bg-slate-300 transition-colors"
                    >
                      {isAr ? 'إغلاق' : 'Close'}
                    </button>
                  </div>
                </div>

                {renderPrintablePartyStatement('printable-document', true)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
