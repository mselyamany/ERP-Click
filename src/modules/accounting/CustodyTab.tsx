import React, { useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { CustodyRecord, CustodyTransaction, CustodyTransactionType } from './types';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { triggerPdfExport } from '../../utils/exportUtils';
import {
  Briefcase,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Ban,
  X,
  ArrowDownLeft,
  ArrowUpRight,
  RotateCcw,
  Receipt,
  Printer,
  Trash2,
  AlertCircle,
  Landmark,
  Wallet,
  Edit3
} from 'lucide-react';

export const computeCustodyTotals = (custody: CustodyRecord) => {
  if ((custody.custodyKind || 'cash') === 'asset') {
    return { issued: 0, settled: 0, returned: 0, remaining: 0 };
  }
  const confirmed = (custody.transactions || []).filter(t => t.status === 'confirmed');
  const issued = confirmed
    .filter(t => t.type === 'issue' || t.type === 'topup')
    .reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const settled = confirmed
    .filter(t => t.type === 'settlement')
    .reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const returned = confirmed
    .filter(t => t.type === 'return')
    .reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const remaining = Math.round((issued - settled - returned) * 100) / 100;
  return { issued, settled, returned, remaining };
};

export const CustodyTab: React.FC = () => {
  const {
    custodies,
    fixedAssets,
    addCustody,
    updateCustody,
    returnAssetCustody,
    deleteCustody,
    addCustodyTransaction,
    updateCustodyTransaction,
    confirmCustodyTransaction,
    cancelCustodyTransaction,
    deleteCustodyTransaction,
    ensureCustodyAccount,
    chartOfAccounts,
    expenseCategoryAccounts,
    getExpenseCategoryLabel,
    employees,
    branches,
    costCenters,
    settings,
    formatCurrency,
    hasPermission,
    language
  } = useErp();

  const isAr = language === 'ar';
  const canPost = hasPermission('accounting', 'post');
  const canDelete = hasPermission('accounting', 'delete');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'partially_settled' | 'closed'>('all');
  const [kindFilter, setKindFilter] = useState<'all' | 'cash' | 'asset'>('all');

  // New Custody Modal State
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [newCustodyKind, setNewCustodyKind] = useState<'cash' | 'asset'>('cash');
  const [newTitle, setNewTitle] = useState('');
  const [newCustodianType, setNewCustodianType] = useState<'employee' | 'other'>('employee');
  const [newCustodianId, setNewCustodianId] = useState('');
  const [newCustodianName, setNewCustodianName] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newSourceCashId, setNewSourceCashId] = useState('');
  const [newAssetId, setNewAssetId] = useState('');
  const [newBranchId, setNewBranchId] = useState('');
  const [newCostCenterId, setNewCostCenterId] = useState('');
  const [newOpenedDate, setNewOpenedDate] = useState(new Date().toISOString().split('T')[0]);
  const [newRef, setNewRef] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [newError, setNewError] = useState<string | null>(null);

  // Custody Detail & Action Modal State
  const [selectedCustodyId, setSelectedCustodyId] = useState<string | null>(null);
  const [activeTxForm, setActiveTxForm] = useState<'settlement' | 'topup' | 'return' | 'asset_return' | null>(null);
  const [txAmount, setTxAmount] = useState('');
  const [txDate, setTxDate] = useState(new Date().toISOString().split('T')[0]);
  const [txCashAccountId, setTxCashAccountId] = useState('');
  const [txExpenseAccountId, setTxExpenseAccountId] = useState('');
  const [txCostCenterId, setTxCostCenterId] = useState('');
  const [txRef, setTxRef] = useState('');
  const [txDescription, setTxDescription] = useState('');
  const [txError, setTxError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  // Edit Custody Record State (inside modal)
  const [isEditingCustody, setIsEditingCustody] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editCustodianType, setEditCustodianType] = useState<'employee' | 'other'>('employee');
  const [editCustodianId, setEditCustodianId] = useState('');
  const [editCustodianName, setEditCustodianName] = useState('');
  const [editOpenedDate, setEditOpenedDate] = useState('');
  const [editBranchId, setEditBranchId] = useState('');
  const [editCostCenterId, setEditCostCenterId] = useState('');
  const [editAssetId, setEditAssetId] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editCustodyError, setEditCustodyError] = useState<string | null>(null);
  const [custodyNotice, setCustodyNotice] = useState<string | null>(null);

  // Edit Clicked Transaction State (inside modal)
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [editTxDate, setEditTxDate] = useState('');
  const [editTxAmount, setEditTxAmount] = useState('');
  const [editTxCashAccountId, setEditTxCashAccountId] = useState('');
  const [editTxExpenseAccountId, setEditTxExpenseAccountId] = useState('');
  const [editTxCostCenterId, setEditTxCostCenterId] = useState('');
  const [editTxRef, setEditTxRef] = useState('');
  const [editTxDescription, setEditTxDescription] = useState('');
  const [editTxError, setEditTxError] = useState<string | null>(null);

  const cashBankAccounts = useMemo(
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

  const activeCostCenters = useMemo(() => costCenters.filter(cc => !cc.isGroup && cc.isActive), [costCenters]);

  const activeAssetCustodyMap = useMemo(() => {
    const map = new Map<string, CustodyRecord>();
    custodies.forEach(c => {
      if ((c.custodyKind || 'cash') === 'asset' && c.assetId && c.status !== 'closed') {
        map.set(c.assetId, c);
      }
    });
    return map;
  }, [custodies]);

  const availableAssets = useMemo(
    () => fixedAssets.filter(a => a.status !== 'disposed'),
    [fixedAssets]
  );

  const kpis = useMemo(() => {
    let totalIssued = 0;
    let totalSettled = 0;
    let totalReturned = 0;
    let totalRemaining = 0;
    let openCashCount = 0;
    let openAssetCount = 0;
    let totalAssetCustodyValue = 0;

    custodies.forEach(c => {
      if ((c.custodyKind || 'cash') === 'asset') {
        totalAssetCustodyValue += Number(c.assetValue) || 0;
        if (c.status !== 'closed') openAssetCount += 1;
        return;
      }
      const t = computeCustodyTotals(c);
      totalIssued += t.issued;
      totalSettled += t.settled;
      totalReturned += t.returned;
      totalRemaining += Math.max(0, t.remaining);
      if (c.status !== 'closed' && t.remaining > 0.01) openCashCount += 1;
    });

    return {
      totalIssued,
      totalSettled,
      totalReturned,
      totalRemaining,
      openCount: openCashCount + openAssetCount,
      openCashCount,
      openAssetCount,
      totalAssetCustodyValue
    };
  }, [custodies]);

  const filteredCustodies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return custodies.filter(c => {
      const k = c.custodyKind || 'cash';
      if (kindFilter !== 'all' && k !== kindFilter) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.custodyNumber.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.custodianName.toLowerCase().includes(q) ||
        (c.assetName || '').toLowerCase().includes(q) ||
        (c.assetCode || '').toLowerCase().includes(q)
      );
    });
  }, [custodies, search, statusFilter, kindFilter]);

  const selectedCustody = useMemo(
    () => custodies.find(c => c.id === selectedCustodyId) || null,
    [custodies, selectedCustodyId]
  );

  const openNewCustodyModal = () => {
    const defCash =
      cashBankAccounts.find(a => a.code === '1110') || cashBankAccounts[0];
    const defBranch = branches.find(b => b.isActive && b.isDefault) || branches.find(b => b.isActive);
    setNewCustodyKind('cash');
    setNewTitle('');
    setNewCustodianType('employee');
    setNewCustodianId('');
    setNewCustodianName('');
    setNewAmount('');
    setNewSourceCashId(defCash?.id || '');
    setNewAssetId('');
    setNewBranchId(defBranch?.id || '');
    setNewCostCenterId(defBranch?.costCenterId || '');
    setNewOpenedDate(new Date().toISOString().split('T')[0]);
    setNewRef('');
    setNewNotes('');
    setNewError(null);
    setIsNewModalOpen(true);
  };

  const handleCreateCustody = (e: React.FormEvent) => {
    e.preventDefault();
    setNewError(null);
    let resolvedCustodianName = newCustodianName.trim();
    if (newCustodianType === 'employee') {
      const emp = employees.find(em => em.id === newCustodianId);
      if (!emp) {
        setNewError(isAr ? 'يرجى اختيار الموظف المستلم للعهدة.' : 'Please select an employee.');
        return;
      }
      resolvedCustodianName = emp.name;
    } else if (!resolvedCustodianName) {
      setNewError(isAr ? 'يرجى إدخال اسم المستلم.' : 'Please enter custodian name.');
      return;
    }

    const selBranch = branches.find(b => b.id === newBranchId);
    const selCC = costCenters.find(cc => cc.id === newCostCenterId);

    if (newCustodyKind === 'asset') {
      const selectedAsset = fixedAssets.find(a => a.id === newAssetId);
      if (!selectedAsset) {
        setNewError(isAr ? 'يرجى اختيار الأصل الثابت المسجل بالنظام.' : 'Please select a registered fixed asset.');
        return;
      }
      const existingHolder = activeAssetCustodyMap.get(selectedAsset.id);
      if (existingHolder) {
        setNewError(
          isAr
            ? `هذا الأصل مسجل بالفعل في عهدة مفتوحة (${existingHolder.custodyNumber} — ${existingHolder.custodianName}). يرجى استرداده أولاً.`
            : `This asset is already assigned in an open custody (${existingHolder.custodyNumber}).`
        );
        return;
      }
      const resolvedTitle =
        newTitle.trim() || `${isAr ? 'عهدة أصل:' : 'Asset Custody:'} ${selectedAsset.name}`;

      const created = addCustody({
        custodyNumber: `AST-C-${Date.now().toString().slice(-4)}`,
        custodyKind: 'asset',
        title: resolvedTitle,
        custodianType: newCustodianType,
        custodianId: newCustodianType === 'employee' ? newCustodianId : undefined,
        custodianName: resolvedCustodianName,
        custodyAccountId: '',
        assetId: selectedAsset.id,
        assetCode: selectedAsset.assetCode,
        assetName: selectedAsset.name,
        assetValue: selectedAsset.purchaseCost,
        branchId: newBranchId || undefined,
        branchName: selBranch ? (isAr ? selBranch.nameAr : selBranch.nameEn || selBranch.nameAr) : undefined,
        costCenterId: newCostCenterId || selectedAsset.costCenterId || undefined,
        costCenterName: selCC ? (isAr ? selCC.nameAr : selCC.nameEn || selCC.nameAr) : undefined,
        openedDate: newOpenedDate,
        notes: newNotes.trim() || undefined,
        initialRef: newRef.trim() || undefined
      });
      setIsNewModalOpen(false);
      setSelectedCustodyId(created.id);
      setActiveTxForm(null);
      return;
    }

    if (!newTitle.trim()) {
      setNewError(isAr ? 'يرجى إدخال عنوان أو غرض العهدة.' : 'Please enter custody title.');
      return;
    }
    const amt = parseFloat(newAmount);
    if (isNaN(amt) || amt <= 0) {
      setNewError(isAr ? 'يرجى إدخال مبلغ عهدة صحيح أكبر من صفر.' : 'Please enter a valid positive amount.');
      return;
    }
    if (!newSourceCashId) {
      setNewError(isAr ? 'يرجى اختيار الخزينة أو البنك المصروف منه.' : 'Please select source cash/bank account.');
      return;
    }

    const custodyAcc = ensureCustodyAccount();

    const created = addCustody({
      custodyNumber: `CUST-${Date.now().toString().slice(-4)}`,
      custodyKind: 'cash',
      title: newTitle.trim(),
      custodianType: newCustodianType,
      custodianId: newCustodianType === 'employee' ? newCustodianId : undefined,
      custodianName: resolvedCustodianName,
      custodyAccountId: custodyAcc.id,
      sourceCashAccountId: newSourceCashId,
      branchId: newBranchId || undefined,
      branchName: selBranch ? (isAr ? selBranch.nameAr : selBranch.nameEn || selBranch.nameAr) : undefined,
      costCenterId: newCostCenterId || undefined,
      costCenterName: selCC ? (isAr ? selCC.nameAr : selCC.nameEn || selCC.nameAr) : undefined,
      openedDate: newOpenedDate,
      notes: newNotes.trim() || undefined,
      initialAmount: amt,
      initialRef: newRef.trim() || undefined,
      initialDescription: isAr ? `صرف عهدة: ${newTitle.trim()}` : `Custody issued: ${newTitle.trim()}`,
      autoConfirm: canPost
    });

    setIsNewModalOpen(false);
    setSelectedCustodyId(created.id);
    setActiveTxForm(null);
  };

  const openTxActionForm = (kind: 'settlement' | 'topup' | 'return', custody: CustodyRecord) => {
    const totals = computeCustodyTotals(custody);
    setActiveTxForm(kind);
    setTxError(null);
    setTxDate(new Date().toISOString().split('T')[0]);
    setTxAmount(kind === 'return' && totals.remaining > 0 ? String(totals.remaining) : '');
    setTxCashAccountId(custody.sourceCashAccountId || cashBankAccounts[0]?.id || '');
    setTxExpenseAccountId(expenseCategoryAccounts[0]?.id || '');
    setTxCostCenterId(custody.costCenterId || '');
    setTxRef('');
    setTxDescription('');
  };

  const handleAddCustodyTx = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustody || !activeTxForm || activeTxForm === 'asset_return') return;
    setTxError(null);

    const amt = parseFloat(txAmount);
    if (isNaN(amt) || amt <= 0) {
      setTxError(isAr ? 'يرجى إدخال مبلغ صحيح أكبر من صفر.' : 'Please enter a valid positive amount.');
      return;
    }

    const totals = computeCustodyTotals(selectedCustody);
    if ((activeTxForm === 'settlement' || activeTxForm === 'return') && amt > totals.remaining + 0.01) {
      setTxError(
        isAr
          ? `المبلغ يتجاوز الرصيد المتبقي في العهدة (${formatCurrency(totals.remaining)}).`
          : `Amount exceeds remaining custody balance (${formatCurrency(totals.remaining)}).`
      );
      return;
    }
    if (activeTxForm === 'settlement' && !txExpenseAccountId) {
      setTxError(isAr ? 'يرجى اختيار بند/حساب المصروف للتسوية.' : 'Please select an expense account.');
      return;
    }
    if ((activeTxForm === 'topup' || activeTxForm === 'return') && !txCashAccountId) {
      setTxError(isAr ? 'يرجى اختيار حساب الخزينة أو البنك.' : 'Please select a cash/bank account.');
      return;
    }

    const selCC = costCenters.find(cc => cc.id === txCostCenterId);
    const defaultDesc =
      activeTxForm === 'settlement'
        ? `${isAr ? 'تسوية مصروف من العهدة:' : 'Custody expense settlement:'} ${getExpenseCategoryLabel(txExpenseAccountId)}`
        : activeTxForm === 'topup'
        ? isAr ? 'تعزيز وزيادة رصيد العهدة' : 'Custody top-up'
        : isAr ? 'رد باقي العهدة للخزنة' : 'Return custody balance to treasury';

    addCustodyTransaction(selectedCustody.id, {
      date: txDate,
      type: activeTxForm,
      amount: amt,
      status: canPost ? 'confirmed' : 'draft',
      bankOrCashAccountId: activeTxForm !== 'settlement' ? txCashAccountId : undefined,
      expenseAccountId: activeTxForm === 'settlement' ? txExpenseAccountId : undefined,
      expenseCategory: activeTxForm === 'settlement' ? txExpenseAccountId : undefined,
      costCenterId: txCostCenterId || selectedCustody.costCenterId,
      costCenterName: selCC
        ? isAr ? selCC.nameAr : selCC.nameEn || selCC.nameAr
        : selectedCustody.costCenterName,
      branchId: selectedCustody.branchId,
      branchName: selectedCustody.branchName,
      referenceNumber: txRef.trim() || undefined,
      description: txDescription.trim() || defaultDesc
    });

    setActiveTxForm(null);
  };

  const handlePrintCustody = (custody: CustodyRecord) => {
    if ((custody.custodyKind || 'cash') === 'asset') {
      const assetObj = custody.assetId ? fixedAssets.find(a => a.id === custody.assetId) : undefined;
      triggerPdfExport({
        title: `${isAr ? 'إيصال عهدة أصل ثابت:' : 'Asset Custody Receipt:'} ${custody.custodyNumber}`,
        subtitle: `${custody.assetCode || ''} — ${custody.assetName || custody.title} | ${isAr ? 'المستلم:' : 'Custodian:'} ${custody.custodianName}`,
        companyName: isAr ? settings.name : settings.nameEn || settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber,
        isAr,
        columns: [
          { header: isAr ? 'البيان' : 'Field', key: 'field' },
          { header: isAr ? 'التفاصيل' : 'Details', key: 'value' }
        ],
        rows: [
          { field: isAr ? 'رقم العهدة' : 'Custody #', value: custody.custodyNumber },
          { field: isAr ? 'رمز الأصل' : 'Asset Code', value: custody.assetCode || assetObj?.assetCode || '—' },
          { field: isAr ? 'اسم الأصل' : 'Asset Name', value: custody.assetName || assetObj?.name || custody.title },
          { field: isAr ? 'الرقم التسلسلي' : 'Serial #', value: assetObj?.serialNumber || '—' },
          { field: isAr ? 'القيمة المرجعية' : 'Asset Value', value: formatCurrency(custody.assetValue || assetObj?.purchaseCost || 0) },
          { field: isAr ? 'مسؤول العهدة' : 'Custodian', value: custody.custodianName },
          { field: isAr ? 'تاريخ التسليم' : 'Issue Date', value: custody.openedDate },
          { field: isAr ? 'الحالة' : 'Status', value: custody.status === 'closed' ? (isAr ? `تم الاسترداد (${custody.returnedDate || ''})` : `Returned (${custody.returnedDate || ''})`) : (isAr ? 'بحوزة المستلم' : 'Assigned') },
          { field: isAr ? 'ملاحظات' : 'Notes', value: custody.returnedNotes || custody.notes || '—' }
        ]
      });
      return;
    }

    const totals = computeCustodyTotals(custody);
    const typeLabel = (type: CustodyTransactionType) => {
      if (type === 'issue') return isAr ? 'صرف عهدة' : 'Issue';
      if (type === 'topup') return isAr ? 'تعزيز عهدة' : 'Top-up';
      if (type === 'settlement') return isAr ? 'تسوية مصروف' : 'Settlement';
      return isAr ? 'رد للخزنة' : 'Return';
    };
    triggerPdfExport({
      title: `${isAr ? 'كشف حركة عهدة:' : 'Custody Ledger:'} ${custody.custodyNumber}`,
      subtitle: `${custody.title} — ${custody.custodianName} | ${isAr ? 'المتبقي:' : 'Remaining:'} ${formatCurrency(totals.remaining)}`,
      companyName: isAr ? settings.name : settings.nameEn || settings.name,
      companyNameEn: settings.nameEn,
      taxNumber: settings.taxNumber,
      isAr,
      columns: [
        { header: isAr ? 'التاريخ' : 'Date', key: 'date' },
        { header: isAr ? 'نوع الحركة' : 'Type', key: 'type' },
        { header: isAr ? 'البيان' : 'Description', key: 'description' },
        { header: isAr ? 'المرجع' : 'Ref', key: 'ref' },
        { header: isAr ? 'المبلغ' : 'Amount', key: 'amount' },
        { header: isAr ? 'الحالة' : 'Status', key: 'status' }
      ],
      rows: custody.transactions.map(tx => ({
        date: tx.date,
        type: typeLabel(tx.type),
        description: tx.description,
        ref: tx.referenceNumber || '—',
        amount: formatCurrency(tx.amount),
        status:
          tx.status === 'confirmed'
            ? isAr ? 'مؤكد' : 'Confirmed'
            : tx.status === 'cancelled'
            ? isAr ? 'ملغي' : 'Cancelled'
            : isAr ? 'مسودة' : 'Draft'
      }))
    });
  };

  const getStatusBadge = (status: CustodyRecord['status']) => {
    if (status === 'closed') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
          <CheckCircle2 className="w-3 h-3" />
          <span>{isAr ? 'مغلقة ومسواة بالكامل' : 'Closed'}</span>
        </span>
      );
    }
    if (status === 'partially_settled') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded">
          <Clock className="w-3 h-3" />
          <span>{isAr ? 'مسواة جزئياً' : 'Partially Settled'}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded">
        <Briefcase className="w-3 h-3" />
        <span>{isAr ? 'مفتوحة' : 'Open'}</span>
      </span>
    );
  };

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'إجمالي العهد المالية المنصرفة' : 'Total Cash Issued'}</div>
          <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatCurrency(kpis.totalIssued)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {custodies.length} {isAr ? 'سجل عهدة (مالية وأصول)' : 'total custody records'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'المسوى والمرتجع للخزنة' : 'Settled & Returned'}</div>
          <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
            {formatCurrency(kpis.totalSettled + kpis.totalReturned)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {isAr ? `مصروفات ${formatCurrency(kpis.totalSettled)} · مرتجع ${formatCurrency(kpis.totalReturned)}` : `Exp: ${formatCurrency(kpis.totalSettled)} · Ret: ${formatCurrency(kpis.totalReturned)}`}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'الرصيد النقدي المتبقي المفتوح' : 'Open Cash Balance'}</div>
          <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
            {formatCurrency(kpis.totalRemaining)}
          </div>
          <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
            {kpis.openCashCount} {isAr ? 'عهدة مالية مفتوحة' : 'open cash custodies'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'عهد الأصول الثابتة المسلمة' : 'Fixed Asset Custodies'}</div>
          <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-sky-600 dark:text-sky-400">
            {kpis.openAssetCount} {isAr ? 'أصل بالعهدة' : 'assets assigned'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {isAr ? `قيمة الأصول: ${formatCurrency(kpis.totalAssetCustodyValue)}` : `Value: ${formatCurrency(kpis.totalAssetCustodyValue)}`}
          </div>
        </div>
      </div>

      {/* Main List Card */}
      <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={isAr ? 'بحث برقم العهدة، الأصل، الغرض، أو الموظف...' : 'Search custody #, asset, title, custodian...'}
                className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg text-xs">
              {[
                { id: 'all' as const, label: isAr ? 'كل الأنواع' : 'All Types' },
                { id: 'cash' as const, label: isAr ? 'مالية' : 'Cash' },
                { id: 'asset' as const, label: isAr ? 'أصول ثابتة' : 'Assets' }
              ].map(k => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setKindFilter(k.id)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
                    kindFilter === k.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {k.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg text-xs">
              {[
                { id: 'all' as const, label: isAr ? 'الكل' : 'All' },
                { id: 'open' as const, label: isAr ? 'مفتوحة' : 'Open' },
                { id: 'partially_settled' as const, label: isAr ? 'جزئية' : 'Partial' },
                { id: 'closed' as const, label: isAr ? 'مغلقة' : 'Closed' }
              ].map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
                    statusFilter === f.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={openNewCustodyModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? 'صرف عهدة جديدة (مالية / أصل)' : 'Issue New Custody'}</span>
          </button>
        </div>

        {listError && (
          <div className="flex items-center gap-2 px-3 py-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{listError}</span>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'رقم العهدة' : 'Custody #'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'النوع' : 'Kind'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'مسؤول العهدة / الغرض أو الأصل' : 'Custodian & Purpose / Asset'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'التاريخ' : 'Date'}</th>
                <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المنصرف / القيمة' : 'Issued / Value'}</th>
                <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المسوى' : 'Settled'}</th>
                <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المرتجع' : 'Returned'}</th>
                <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المتبقي بالعهدة' : 'Remaining'}</th>
                <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filteredCustodies.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    {isAr
                      ? 'لا توجد عهد مسجلة بعد. اضغط «صرف عهدة جديدة» لصرف مبلغ مالي أو تسليم أصل ثابت كعهدة.'
                      : 'No custodies found. Click "Issue New Custody" to issue cash or a fixed asset.'}
                  </td>
                </tr>
              ) : (
                filteredCustodies.map(c => {
                  const isAssetCustody = (c.custodyKind || 'cash') === 'asset';
                  const totals = computeCustodyTotals(c);
                  return (
                    <tr
                      key={c.id}
                      onClick={() => {
                        setSelectedCustodyId(c.id);
                        setActiveTxForm(null);
                        setIsEditingCustody(false);
                        setEditingTxId(null);
                        setCustodyNotice(null);
                      }}
                      title={isAr ? 'اضغط على العهدة لفتحها وتعديلها وإدارة حركاتها' : 'Click to open, edit, and manage custody'}
                      className="cursor-pointer hover:bg-indigo-50/40 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="py-3 px-3 font-mono font-semibold text-indigo-600 dark:text-indigo-400 whitespace-nowrap underline decoration-indigo-200 dark:decoration-indigo-800 underline-offset-2">{c.custodyNumber}</td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {isAssetCustody ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/40 px-2 py-0.5 rounded">
                            <Landmark className="w-3 h-3" />
                            <span>{isAr ? 'أصل ثابت' : 'Asset'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded">
                            <Wallet className="w-3 h-3" />
                            <span>{isAr ? 'مالية' : 'Cash'}</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900 dark:text-white">{c.custodianName}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[260px]">
                          {isAssetCustody
                            ? `${c.assetCode ? `${c.assetCode} — ` : ''}${c.assetName || c.title}`
                            : c.title}
                        </div>
                      </td>
                      <td className="py-3 px-3 tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">{c.openedDate}</td>
                      <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {isAssetCustody ? (
                          <span className="text-sky-700 dark:text-sky-400">{formatCurrency(c.assetValue || 0)}</span>
                        ) : (
                          formatCurrency(totals.issued)
                        )}
                      </td>
                      <td className="py-3 px-3 text-end font-mono tabular-nums text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                        {isAssetCustody ? '—' : formatCurrency(totals.settled)}
                      </td>
                      <td className="py-3 px-3 text-end font-mono tabular-nums text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        {isAssetCustody ? (c.returnedDate || '—') : formatCurrency(totals.returned)}
                      </td>
                      <td className={`py-3 px-3 text-end font-mono font-bold tabular-nums whitespace-nowrap ${
                        isAssetCustody
                          ? c.status === 'closed'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-sky-600 dark:text-sky-400'
                          : totals.remaining > 0.01
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-500'
                      }`}>
                        {isAssetCustody
                          ? c.status === 'closed'
                            ? isAr ? 'مُسترد' : 'Returned'
                            : isAr ? 'بحوزته' : 'Held'
                          : formatCurrency(totals.remaining)}
                      </td>
                      <td className="py-3 px-3 text-center whitespace-nowrap">{getStatusBadge(c.status)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* NEW CUSTODY MODAL */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {newCustodyKind === 'asset'
                  ? isAr ? 'تسليم أصل ثابت كعهدة لموظف / جهة' : 'Assign Fixed Asset as Custody'
                  : isAr ? 'فتح وصرف عهدة مالية جديدة' : 'Issue New Petty Cash Custody'}
              </h3>
              <button
                type="button"
                onClick={() => setIsNewModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCustody} className="p-5 space-y-4">
              {newError && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{newError}</span>
                </div>
              )}

              {/* Custody Kind Switcher */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAr ? 'نوع العهدة' : 'Custody Kind'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNewCustodyKind('cash');
                      setNewError(null);
                    }}
                    className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                      newCustodyKind === 'cash'
                        ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 text-indigo-700 dark:text-indigo-300'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Wallet className="w-4 h-4" />
                    <span>{isAr ? 'عهدة مالية (مبلغ نقدي)' : 'Cash Custody'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewCustodyKind('asset');
                      setNewError(null);
                    }}
                    className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                      newCustodyKind === 'asset'
                        ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-500 text-sky-700 dark:text-sky-300'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Landmark className="w-4 h-4" />
                    <span>{isAr ? 'عهدة أصل من الأصول المسجلة' : 'Fixed Asset Custody'}</span>
                  </button>
                </div>
              </div>

              {newCustodyKind === 'asset' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الأصل الثابت المسجل' : 'Registered Fixed Asset'} <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={newAssetId}
                    onChange={e => {
                      const id = e.target.value;
                      setNewAssetId(id);
                      const ast = fixedAssets.find(a => a.id === id);
                      if (ast && !newTitle.trim()) {
                        setNewTitle(`${isAr ? 'عهدة أصل:' : 'Asset:'} ${ast.name}`);
                      }
                      if (ast?.costCenterId) {
                        setNewCostCenterId(ast.costCenterId);
                      }
                    }}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="">
                      {availableAssets.length === 0
                        ? isAr ? '— لا توجد أصول ثابتة مسجلة بالنظام —' : '— No registered assets —'
                        : isAr ? '— اختر الأصل الثابت المراد تسليمه كعهدة —' : '— Select Fixed Asset —'}
                    </option>
                    {availableAssets.map(ast => {
                      const heldBy = activeAssetCustodyMap.get(ast.id);
                      return (
                        <option key={ast.id} value={ast.id} disabled={Boolean(heldBy)}>
                          {ast.assetCode} — {ast.name}
                          {ast.serialNumber ? ` (${ast.serialNumber})` : ''}
                          {heldBy
                            ? ` [${isAr ? `بعهدة ${heldBy.custodianName}` : `Held by ${heldBy.custodianName}`}]`
                            : ` — ${formatCurrency(ast.purchaseCost)}`}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'عنوان / غرض العهدة' : 'Custody Purpose / Title'}
                  {newCustodyKind === 'cash' && <span className="text-rose-500"> *</span>}
                </label>
                <input
                  type="text"
                  required={newCustodyKind === 'cash'}
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  placeholder={
                    newCustodyKind === 'asset'
                      ? isAr ? 'مثال: تسليم جهاز لاب توب أو سيارة للموظف' : 'e.g. Company Laptop / Vehicle assignment'
                      : isAr ? 'مثال: عهدة مصروفات تشغيلية / مشتريات فرع الرياض' : 'e.g. Operations Petty Cash'
                  }
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'نوع المستلم' : 'Custodian Type'}
                  </label>
                  <select
                    value={newCustodianType}
                    onChange={e => {
                      setNewCustodianType(e.target.value as 'employee' | 'other');
                      setNewCustodianId('');
                      setNewCustodianName('');
                    }}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="employee">{isAr ? 'موظف بالنظام' : 'Employee'}</option>
                    <option value="other">{isAr ? 'مستلم آخر' : 'Other'}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'مسؤول العهدة (المستلم)' : 'Custodian'} <span className="text-rose-500">*</span>
                  </label>
                  {newCustodianType === 'employee' ? (
                    <SelectOrAdd
                      entityType="employee"
                      required
                      value={newCustodianId}
                      onChange={setNewCustodianId}
                      placeholder={isAr ? 'اختر الموظف...' : 'Select employee...'}
                      options={employees.map(em => ({
                        value: em.id,
                        label: `${em.name} — ${em.position}`
                      }))}
                    />
                  ) : (
                    <input
                      type="text"
                      required
                      value={newCustodianName}
                      onChange={e => setNewCustodianName(e.target.value)}
                      placeholder={isAr ? 'اسم مسؤول العهدة' : 'Custodian name'}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  )}
                </div>
              </div>

              {newCustodyKind === 'cash' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'مبلغ العهدة المنصرف' : 'Initial Amount'} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      dir="ltr"
                      required
                      value={newAmount}
                      onChange={e => setNewAmount(e.target.value.replace(/[^\d.]/g, ''))}
                      placeholder="0.00"
                      className="w-full px-3 py-2 text-xs font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'تصرف من حساب (الخزينة / البنك)' : 'Paid From Cash/Bank'} <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      value={newSourceCashId}
                      onChange={e => setNewSourceCashId(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    >
                      <option value="">{isAr ? '— اختر الخزينة أو البنك —' : '— Select Cash / Bank —'}</option>
                      {cashBankAccounts.map(acc => (
                        <option key={acc.id} value={acc.id}>
                          {acc.code} - {isAr ? acc.nameAr : acc.nameEn || acc.nameAr} ({formatCurrency(acc.balance)})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'تاريخ الصرف' : 'Date'}
                  </label>
                  <input
                    type="date"
                    required
                    value={newOpenedDate}
                    onChange={e => setNewOpenedDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'مركز التكلفة' : 'Cost Center'}
                  </label>
                  <select
                    value={newCostCenterId}
                    onChange={e => setNewCostCenterId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="">{isAr ? '— بدون —' : '— None —'}</option>
                    {activeCostCenters.map(cc => (
                      <option key={cc.id} value={cc.id}>
                        {cc.code} - {isAr ? cc.nameAr : cc.nameEn || cc.nameAr}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'رقم الإيصال / المرجع' : 'Reference #'}
                  </label>
                  <input
                    type="text"
                    value={newRef}
                    onChange={e => setNewRef(e.target.value)}
                    placeholder="e.g. CSH-001"
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'ملاحظات إضافية' : 'Notes'}
                </label>
                <textarea
                  rows={2}
                  value={newNotes}
                  onChange={e => setNewNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                >
                  {isAr ? 'صرف واعتماد العهدة' : 'Issue Custody'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CUSTODY DETAIL & SETTLEMENT MODAL */}
      {selectedCustody && (() => {
        const isAssetCustody = (selectedCustody.custodyKind || 'cash') === 'asset';
        const linkedAsset = selectedCustody.assetId
          ? fixedAssets.find(a => a.id === selectedCustody.assetId)
          : undefined;
        const totals = computeCustodyTotals(selectedCustody);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
            <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
              {/* Header */}
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {selectedCustody.custodyNumber} — {selectedCustody.custodianName}
                    </h3>
                    {getStatusBadge(selectedCustody.status)}
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      isAssetCustody
                        ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300'
                        : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300'
                    }`}>
                      {isAssetCustody ? (isAr ? 'عهدة أصل ثابت' : 'Asset Custody') : (isAr ? 'عهدة مالية' : 'Cash Custody')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{selectedCustody.title}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!isEditingCustody) {
                        setEditTitle(selectedCustody.title);
                        setEditCustodianType(selectedCustody.custodianType);
                        setEditCustodianId(selectedCustody.custodianId || '');
                        setEditCustodianName(selectedCustody.custodianName);
                        setEditOpenedDate(selectedCustody.openedDate);
                        setEditBranchId(selectedCustody.branchId || '');
                        setEditCostCenterId(selectedCustody.costCenterId || '');
                        setEditAssetId(selectedCustody.assetId || '');
                        setEditNotes(selectedCustody.notes || '');
                        setEditCustodyError(null);
                      }
                      setIsEditingCustody(v => !v);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                      isEditingCustody
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تعديل العهدة' : 'Edit Custody'}</span>
                  </button>
                  {canDelete && !selectedCustody.transactions.some(tx => tx.status === 'confirmed') && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = deleteCustody(selectedCustody.id);
                        if (res.ok) {
                          setSelectedCustodyId(null);
                          setActiveTxForm(null);
                        } else {
                          setCustodyNotice(
                            isAr ? 'تعذر حذف العهدة لوجود حركات مؤكدة.' : 'Cannot delete custody with confirmed entries.'
                          );
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded-lg hover:bg-rose-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف العهدة' : 'Delete'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handlePrintCustody(selectedCustody)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-lg hover:bg-slate-50"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{isAr ? 'طباعة كشف العهدة' : 'Print'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCustodyId(null);
                      setActiveTxForm(null);
                      setIsEditingCustody(false);
                      setEditingTxId(null);
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {custodyNotice && (
                  <div className="flex items-center gap-2 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{custodyNotice}</span>
                  </div>
                )}

                {isEditingCustody && (
                  <form
                    onSubmit={e => {
                      e.preventDefault();
                      setEditCustodyError(null);
                      const resolvedCustodianName =
                        editCustodianType === 'employee'
                          ? employees.find(em => em.id === editCustodianId)?.name || editCustodianName
                          : editCustodianName.trim();
                      if (!resolvedCustodianName) {
                        setEditCustodyError(isAr ? 'يرجى تحديد مسؤول العهدة.' : 'Please specify custodian.');
                        return;
                      }
                      const selCC = costCenters.find(cc => cc.id === editCostCenterId);
                      const selBranch = branches.find(b => b.id === editBranchId);
                      const selAsset = isAssetCustody ? fixedAssets.find(a => a.id === editAssetId) : undefined;
                      updateCustody(selectedCustody.id, {
                        title: editTitle.trim() || selectedCustody.title,
                        custodianType: editCustodianType,
                        custodianId: editCustodianType === 'employee' ? editCustodianId : undefined,
                        custodianName: resolvedCustodianName,
                        openedDate: editOpenedDate || selectedCustody.openedDate,
                        branchId: editBranchId || undefined,
                        branchName: selBranch ? (isAr ? selBranch.nameAr : selBranch.nameEn || selBranch.nameAr) : undefined,
                        costCenterId: editCostCenterId || undefined,
                        costCenterName: selCC ? (isAr ? selCC.nameAr : selCC.nameEn || selCC.nameAr) : undefined,
                        ...(isAssetCustody && selAsset
                          ? {
                              assetId: selAsset.id,
                              assetCode: selAsset.assetCode,
                              assetName: selAsset.name,
                              assetValue: selAsset.purchaseCost
                            }
                          : {}),
                        notes: editNotes.trim() || undefined
                      });
                      setIsEditingCustody(false);
                      setCustodyNotice(isAr ? 'تم حفظ تعديلات العهدة بنجاح.' : 'Custody details updated.');
                    }}
                    className="p-4 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900/50 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                        {isAr ? 'تعديل بيانات العهدة الأساسية' : 'Edit Custody Record'}
                      </h4>
                      <button
                        type="button"
                        onClick={() => setIsEditingCustody(false)}
                        className="text-slate-400 hover:text-slate-700"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    {editCustodyError && (
                      <div className="text-xs text-rose-600 dark:text-rose-400">{editCustodyError}</div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'عنوان / غرض العهدة' : 'Title'}
                        </label>
                        <input
                          type="text"
                          required
                          value={editTitle}
                          onChange={e => setEditTitle(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'تاريخ الفتح / التسليم' : 'Opened Date'}
                        </label>
                        <input
                          type="date"
                          required
                          value={editOpenedDate}
                          onChange={e => setEditOpenedDate(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'نوع المستلم' : 'Custodian Type'}
                        </label>
                        <select
                          value={editCustodianType}
                          onChange={e => {
                            setEditCustodianType(e.target.value as 'employee' | 'other');
                            setEditCustodianId('');
                          }}
                          className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        >
                          <option value="employee">{isAr ? 'موظف بالنظام' : 'Employee'}</option>
                          <option value="other">{isAr ? 'مستلم آخر' : 'Other'}</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'مسؤول العهدة' : 'Custodian'}
                        </label>
                        {editCustodianType === 'employee' ? (
                          <select
                            value={editCustodianId}
                            onChange={e => setEditCustodianId(e.target.value)}
                            className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          >
                            <option value="">{isAr ? '— اختر الموظف —' : '— Select Employee —'}</option>
                            {employees.map(em => (
                              <option key={em.id} value={em.id}>
                                {em.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={editCustodianName}
                            onChange={e => setEditCustodianName(e.target.value)}
                            className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          />
                        )}
                      </div>
                      {isAssetCustody && selectedCustody.status !== 'closed' && (
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            {isAr ? 'الأصل الثابت المسلم' : 'Assigned Asset'}
                          </label>
                          <select
                            value={editAssetId}
                            onChange={e => setEditAssetId(e.target.value)}
                            className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          >
                            {availableAssets.map(ast => {
                              const holder = activeAssetCustodyMap.get(ast.id);
                              const blocked = Boolean(holder && holder.id !== selectedCustody.id);
                              return (
                                <option key={ast.id} value={ast.id} disabled={blocked}>
                                  {ast.assetCode} — {ast.name}
                                </option>
                              );
                            })}
                          </select>
                        </div>
                      )}
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'مركز التكلفة' : 'Cost Center'}
                        </label>
                        <select
                          value={editCostCenterId}
                          onChange={e => setEditCostCenterId(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        >
                          <option value="">{isAr ? '— بدون —' : '— None —'}</option>
                          {activeCostCenters.map(cc => (
                            <option key={cc.id} value={cc.id}>
                              {cc.code} - {isAr ? cc.nameAr : cc.nameEn || cc.nameAr}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'ملاحظات' : 'Notes'}
                        </label>
                        <input
                          type="text"
                          value={editNotes}
                          onChange={e => setEditNotes(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingCustody(false)}
                        className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                      >
                        {isAr ? 'حفظ تعديلات العهدة' : 'Save Custody Changes'}
                      </button>
                    </div>
                  </form>
                )}
                {isAssetCustody ? (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/60">
                        <div className="text-[11px] text-sky-700 dark:text-sky-400">{isAr ? 'رمز الأصل' : 'Asset Code'}</div>
                        <div className="text-sm font-bold font-mono text-slate-900 dark:text-white mt-0.5">
                          {selectedCustody.assetCode || linkedAsset?.assetCode || '—'}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                        <div className="text-[11px] text-slate-500">{isAr ? 'الأصل الثابت' : 'Fixed Asset'}</div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                          {selectedCustody.assetName || linkedAsset?.name || selectedCustody.title}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                        <div className="text-[11px] text-slate-500">{isAr ? 'القيمة الدفترية / الشرائية' : 'Asset Value'}</div>
                        <div className="text-sm font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400 mt-0.5">
                          {formatCurrency(selectedCustody.assetValue || linkedAsset?.purchaseCost || 0)}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                        <div className="text-[11px] text-slate-500">
                          {selectedCustody.status === 'closed'
                            ? isAr ? 'تاريخ الاسترداد' : 'Returned Date'
                            : isAr ? 'تاريخ التسليم' : 'Issued Date'}
                        </div>
                        <div className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                          {selectedCustody.status === 'closed'
                            ? selectedCustody.returnedDate || selectedCustody.closedDate
                            : selectedCustody.openedDate}
                        </div>
                      </div>
                    </div>

                    {linkedAsset && (
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
                        {linkedAsset.serialNumber && (
                          <div>
                            <span className="text-slate-400">{isAr ? 'الرقم التسلسلي: ' : 'S/N: '}</span>
                            <span className="font-mono font-semibold">{linkedAsset.serialNumber}</span>
                          </div>
                        )}
                        {linkedAsset.location && (
                          <div>
                            <span className="text-slate-400">{isAr ? 'الموقع: ' : 'Location: '}</span>
                            <span className="font-semibold">{linkedAsset.location}</span>
                          </div>
                        )}
                        <div>
                          <span className="text-slate-400">{isAr ? 'الحالة بالنظام: ' : 'System Status: '}</span>
                          <span className="font-semibold">{linkedAsset.status}</span>
                        </div>
                      </div>
                    )}

                    {selectedCustody.status !== 'closed' ? (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTxForm('asset_return');
                              setTxDate(new Date().toISOString().split('T')[0]);
                              setTxDescription('');
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>{isAr ? 'استرداد الأصل وإخلاء طرف العهدة' : 'Return Asset & Close Custody'}</span>
                          </button>
                        </div>

                        {activeTxForm === 'asset_return' && (
                          <form
                            onSubmit={e => {
                              e.preventDefault();
                              returnAssetCustody(selectedCustody.id, txDate, txDescription);
                              setActiveTxForm(null);
                            }}
                            className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3"
                          >
                            <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                              {isAr ? 'تأكيد استرداد الأصل الثابت من مسؤول العهدة' : 'Confirm Asset Return'}
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                                  {isAr ? 'تاريخ الاسترداد' : 'Return Date'}
                                </label>
                                <input
                                  type="date"
                                  required
                                  value={txDate}
                                  onChange={e => setTxDate(e.target.value)}
                                  className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                                />
                              </div>
                              <div className="sm:col-span-2">
                                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                                  {isAr ? 'ملاحظات حالة الأصل عند الاسترداد' : 'Condition Notes'}
                                </label>
                                <input
                                  type="text"
                                  value={txDescription}
                                  onChange={e => setTxDescription(e.target.value)}
                                  placeholder={isAr ? 'الأصل بحالة سليمة وتمت إعادته...' : 'Returned in good condition...'}
                                  className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                                />
                              </div>
                            </div>
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setActiveTxForm(null)}
                                className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
                              >
                                {isAr ? 'إلغاء' : 'Cancel'}
                              </button>
                              <button
                                type="submit"
                                className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                              >
                                {isAr ? 'تأكيد استرداد الأصل وإغلاق العهدة' : 'Confirm Return & Close'}
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    ) : (
                      <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>
                          {isAr
                            ? `تم استرداد الأصل وإخلاء طرف مسؤول العهدة بتاريخ ${selectedCustody.returnedDate || selectedCustody.closedDate || ''}${selectedCustody.returnedNotes ? ` — ${selectedCustody.returnedNotes}` : ''}`
                            : `Asset returned and custody closed on ${selectedCustody.returnedDate || selectedCustody.closedDate || ''}`}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                {/* Summary Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] text-slate-500">{isAr ? 'إجمالي المنصرف' : 'Issued'}</div>
                    <div className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                      {formatCurrency(totals.issued)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] text-slate-500">{isAr ? 'المسوى كمصروفات' : 'Settled'}</div>
                    <div className="text-sm font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400 mt-0.5">
                      {formatCurrency(totals.settled)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] text-slate-500">{isAr ? 'المرتجع للخزنة' : 'Returned'}</div>
                    <div className="text-sm font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                      {formatCurrency(totals.returned)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60">
                    <div className="text-[11px] text-amber-700 dark:text-amber-400">{isAr ? 'الرصيد المتبقي الفعلي' : 'Remaining'}</div>
                    <div className="text-sm font-bold font-mono tabular-nums text-amber-700 dark:text-amber-300 mt-0.5">
                      {formatCurrency(totals.remaining)}
                    </div>
                  </div>
                </div>

                {/* Action Buttons Bar */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={totals.remaining <= 0.01}
                    onClick={() => openTxActionForm('settlement', selectedCustody)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-40 whitespace-nowrap"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تسوية مصروف من العهدة' : 'Settle Expense'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openTxActionForm('topup', selectedCustody)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 text-white whitespace-nowrap"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تعزيز / زيادة العهدة' : 'Top-up Custody'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={totals.remaining <= 0.01}
                    onClick={() => openTxActionForm('return', selectedCustody)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-40 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isAr ? 'رد باقي العهدة للخزنة' : 'Return to Treasury'}</span>
                  </button>
                </div>

                {/* Inline Action Form */}
                {activeTxForm && activeTxForm !== 'asset_return' && (
                  <form
                    onSubmit={handleAddCustodyTx}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                        {activeTxForm === 'settlement'
                          ? isAr ? 'تسجيل تسوية مصروف من العهدة' : 'Settle Expense from Custody'
                          : activeTxForm === 'topup'
                          ? isAr ? 'تعزيز رصيد العهدة من الخزينة' : 'Top-up Custody from Cash/Bank'
                          : isAr ? 'رد المبلغ المتبقي من العهدة للخزنة' : 'Return Balance to Cash/Bank'}
                      </h4>
                      <button
                        type="button"
                        onClick={() => setActiveTxForm(null)}
                        className="text-xs text-slate-400 hover:text-slate-700"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {txError && (
                      <div className="flex items-center gap-2 px-3 py-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{txError}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          {isAr ? 'المبلغ' : 'Amount'} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          dir="ltr"
                          required
                          value={txAmount}
                          onChange={e => setTxAmount(e.target.value.replace(/[^\d.]/g, ''))}
                          placeholder="0.00"
                          className="w-full px-3 py-1.5 text-xs font-mono font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white tabular-nums"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          {isAr ? 'التاريخ' : 'Date'}
                        </label>
                        <input
                          type="date"
                          required
                          value={txDate}
                          onChange={e => setTxDate(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>

                      {activeTxForm === 'settlement' ? (
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            {isAr ? 'بند / حساب المصروف' : 'Expense Account'} <span className="text-rose-500">*</span>
                          </label>
                          <select
                            required
                            value={txExpenseAccountId}
                            onChange={e => setTxExpenseAccountId(e.target.value)}
                            className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          >
                            <option value="">{isAr ? '— اختر حساب المصروف —' : '— Select Expense —'}</option>
                            {expenseCategoryAccounts.map(acc => (
                              <option key={acc.id} value={acc.id}>
                                {acc.code} - {isAr ? acc.nameAr : acc.nameEn || acc.nameAr}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            {activeTxForm === 'topup'
                              ? isAr ? 'الخزينة / البنك المصدر' : 'Source Cash/Bank'
                              : isAr ? 'الخزينة / البنك المستلم' : 'Target Cash/Bank'}{' '}
                            <span className="text-rose-500">*</span>
                          </label>
                          <select
                            required
                            value={txCashAccountId}
                            onChange={e => setTxCashAccountId(e.target.value)}
                            className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          >
                            {cashBankAccounts.map(acc => (
                              <option key={acc.id} value={acc.id}>
                                {acc.code} - {isAr ? acc.nameAr : acc.nameEn || acc.nameAr}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          {isAr ? 'البيان / وصف الفاتورة' : 'Description'}
                        </label>
                        <input
                          type="text"
                          value={txDescription}
                          onChange={e => setTxDescription(e.target.value)}
                          placeholder={isAr ? 'تفاصيل الفاتورة أو المصروف...' : 'Invoice or expense details...'}
                          className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          {isAr ? 'رقم الفاتورة / المرجع' : 'Ref #'}
                        </label>
                        <input
                          type="text"
                          value={txRef}
                          onChange={e => setTxRef(e.target.value)}
                          placeholder="INV-..."
                          className="w-full px-3 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveTxForm(null)}
                        className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                      >
                        {isAr ? 'تأكيد وحفظ الحركة' : 'Save Transaction'}
                      </button>
                    </div>
                  </form>
                )}

                {/* Transactions History Table (100% clickable rows, no Action column) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {isAr ? 'سجل حركات العهدة' : 'Custody Transactions History'}
                    </h4>
                    <span className="text-[11px] text-slate-400">
                      {isAr ? 'اضغط على أي حركة لتعديلها أو اعتمادها أو إلغائها' : 'Click any transaction row to edit or manage'}
                    </span>
                  </div>

                  {/* Clicked Transaction Editor */}
                  {editingTxId && (() => {
                    const clickedTx: CustodyTransaction | undefined = selectedCustody.transactions.find(
                      t => t.id === editingTxId
                    );
                    if (!clickedTx) return null;
                    return (
                      <form
                        onSubmit={e => {
                          e.preventDefault();
                          setEditTxError(null);
                          const amt = parseFloat(editTxAmount);
                          if (isNaN(amt) || amt <= 0) {
                            setEditTxError(isAr ? 'يرجى إدخال مبلغ صحيح أكبر من صفر.' : 'Enter a valid amount.');
                            return;
                          }
                          const selCC = costCenters.find(cc => cc.id === editTxCostCenterId);
                          updateCustodyTransaction(selectedCustody.id, clickedTx.id, {
                            date: editTxDate || clickedTx.date,
                            amount: amt,
                            bankOrCashAccountId: clickedTx.type !== 'settlement' ? editTxCashAccountId : undefined,
                            expenseAccountId: clickedTx.type === 'settlement' ? editTxExpenseAccountId : undefined,
                            expenseCategory: clickedTx.type === 'settlement' ? editTxExpenseAccountId : undefined,
                            costCenterId: editTxCostCenterId || undefined,
                            costCenterName: selCC ? (isAr ? selCC.nameAr : selCC.nameEn || selCC.nameAr) : undefined,
                            referenceNumber: editTxRef.trim() || undefined,
                            description: editTxDescription.trim() || clickedTx.description
                          });
                          setEditingTxId(null);
                          setCustodyNotice(isAr ? 'تم تحديث الحركة بنجاح.' : 'Transaction updated.');
                        }}
                        className="p-4 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <h5 className="text-xs font-bold text-slate-900 dark:text-white">
                            {isAr ? 'تعديل وإدارة الحركة المختارة' : 'Edit Selected Transaction'}
                          </h5>
                          <button
                            type="button"
                            onClick={() => setEditingTxId(null)}
                            className="text-slate-400 hover:text-slate-700"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        {editTxError && <div className="text-xs text-rose-600">{editTxError}</div>}

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                              {isAr ? 'المبلغ' : 'Amount'}
                            </label>
                            <input
                              type="text"
                              inputMode="decimal"
                              dir="ltr"
                              required
                              value={editTxAmount}
                              onChange={e => setEditTxAmount(e.target.value.replace(/[^\d.]/g, ''))}
                              className="w-full px-3 py-1.5 text-xs font-mono font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                              {isAr ? 'التاريخ' : 'Date'}
                            </label>
                            <input
                              type="date"
                              required
                              value={editTxDate}
                              onChange={e => setEditTxDate(e.target.value)}
                              className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                            />
                          </div>
                          {clickedTx.type === 'settlement' ? (
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                                {isAr ? 'بند / حساب المصروف' : 'Expense Account'}
                              </label>
                              <select
                                value={editTxExpenseAccountId}
                                onChange={e => setEditTxExpenseAccountId(e.target.value)}
                                className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                              >
                                <option value="">{isAr ? '— اختر —' : '— Select —'}</option>
                                {expenseCategoryAccounts.map(acc => (
                                  <option key={acc.id} value={acc.id}>
                                    {acc.code} - {isAr ? acc.nameAr : acc.nameEn || acc.nameAr}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ) : (
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                                {isAr ? 'الخزينة / البنك' : 'Cash / Bank'}
                              </label>
                              <select
                                value={editTxCashAccountId}
                                onChange={e => setEditTxCashAccountId(e.target.value)}
                                className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                              >
                                {cashBankAccounts.map(acc => (
                                  <option key={acc.id} value={acc.id}>
                                    {acc.code} - {isAr ? acc.nameAr : acc.nameEn || acc.nameAr}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                              {isAr ? 'البيان' : 'Description'}
                            </label>
                            <input
                              type="text"
                              value={editTxDescription}
                              onChange={e => setEditTxDescription(e.target.value)}
                              className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                              {isAr ? 'المرجع' : 'Ref #'}
                            </label>
                            <input
                              type="text"
                              value={editTxRef}
                              onChange={e => setEditTxRef(e.target.value)}
                              className="w-full px-3 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-amber-200/70 dark:border-amber-900/40">
                          <div className="flex flex-wrap items-center gap-2">
                            {clickedTx.status === 'draft' && canPost && (
                              <button
                                type="button"
                                onClick={() => {
                                  confirmCustodyTransaction(selectedCustody.id, clickedTx.id);
                                  setEditingTxId(null);
                                  setCustodyNotice(isAr ? 'تم اعتماد الحركة.' : 'Transaction confirmed.');
                                }}
                                className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg"
                              >
                                {isAr ? 'اعتماد الحركة' : 'Confirm'}
                              </button>
                            )}
                            {clickedTx.status === 'confirmed' && canPost && (
                              <button
                                type="button"
                                onClick={() => {
                                  cancelCustodyTransaction(selectedCustody.id, clickedTx.id);
                                  setEditingTxId(null);
                                  setCustodyNotice(isAr ? 'تم إلغاء الحركة.' : 'Transaction cancelled.');
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 rounded-lg hover:bg-rose-100"
                              >
                                <Ban className="w-3.5 h-3.5" />
                                <span>{isAr ? 'إلغاء الحركة' : 'Cancel Transaction'}</span>
                              </button>
                            )}
                            {clickedTx.status !== 'confirmed' && canDelete && (
                              <button
                                type="button"
                                onClick={() => {
                                  deleteCustodyTransaction(selectedCustody.id, clickedTx.id);
                                  setEditingTxId(null);
                                  setCustodyNotice(isAr ? 'تم حذف الحركة.' : 'Transaction deleted.');
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>{isAr ? 'حذف الحركة' : 'Delete'}</span>
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingTxId(null)}
                              className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
                            >
                              {isAr ? 'إغلاق' : 'Close'}
                            </button>
                            <button
                              type="submit"
                              className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                            >
                              {isAr ? 'حفظ تعديلات الحركة' : 'Save Changes'}
                            </button>
                          </div>
                        </div>
                      </form>
                    );
                  })()}

                  <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                    <table className="w-full text-xs text-start">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-slate-500">
                          <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'التاريخ' : 'Date'}</th>
                          <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'النوع' : 'Type'}</th>
                          <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'البيان' : 'Description'}</th>
                          <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المبلغ' : 'Amount'}</th>
                          <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                        {selectedCustody.transactions.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-8 text-center text-slate-400">
                              {isAr ? 'لا توجد حركات مسجلة لهذه العهدة.' : 'No transactions recorded.'}
                            </td>
                          </tr>
                        ) : (
                          selectedCustody.transactions.map(tx => {
                            const isSelectedTx = editingTxId === tx.id;
                            return (
                              <tr
                                key={tx.id}
                                onClick={() => {
                                  if (isSelectedTx) {
                                    setEditingTxId(null);
                                  } else {
                                    setEditingTxId(tx.id);
                                    setEditTxDate(tx.date);
                                    setEditTxAmount(String(tx.amount));
                                    setEditTxCashAccountId(tx.bankOrCashAccountId || selectedCustody.sourceCashAccountId || cashBankAccounts[0]?.id || '');
                                    setEditTxExpenseAccountId(tx.expenseAccountId || tx.expenseCategory || '');
                                    setEditTxCostCenterId(tx.costCenterId || '');
                                    setEditTxRef(tx.referenceNumber || '');
                                    setEditTxDescription(tx.description || '');
                                    setEditTxError(null);
                                  }
                                }}
                                title={isAr ? 'اضغط لتعديل أو اعتماد أو إلغاء هذه الحركة' : 'Click to edit or manage this transaction'}
                                className={`cursor-pointer transition-colors ${
                                  isSelectedTx
                                    ? 'bg-amber-50/70 dark:bg-amber-950/30'
                                    : 'hover:bg-indigo-50/40 dark:hover:bg-slate-800/40'
                                }`}
                              >
                                <td className="py-2.5 px-3 tabular-nums text-slate-600 dark:text-slate-300">{tx.date}</td>
                                <td className="py-2.5 px-3">
                                  {tx.type === 'issue' && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                                      <ArrowUpRight className="w-3 h-3" />
                                      {isAr ? 'صرف عهدة' : 'Issue'}
                                    </span>
                                  )}
                                  {tx.type === 'topup' && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                                      <Plus className="w-3 h-3" />
                                      {isAr ? 'تعزيز' : 'Top-up'}
                                    </span>
                                  )}
                                  {tx.type === 'settlement' && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-400">
                                      <Receipt className="w-3 h-3" />
                                      {isAr ? 'تسوية مصروف' : 'Settlement'}
                                    </span>
                                  )}
                                  {tx.type === 'return' && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                      <ArrowDownLeft className="w-3 h-3" />
                                      {isAr ? 'رد للخزنة' : 'Return'}
                                    </span>
                                  )}
                                </td>
                                <td className="py-2.5 px-3 text-slate-800 dark:text-slate-200">
                                  <div>{tx.description}</div>
                                  {tx.referenceNumber && (
                                    <div className="text-[10px] text-slate-400 font-mono">{tx.referenceNumber}</div>
                                  )}
                                </td>
                                <td className="py-2.5 px-3 text-end font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                                  {formatCurrency(tx.amount)}
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  {tx.status === 'confirmed' ? (
                                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                      {isAr ? 'مؤكد' : 'Confirmed'}
                                    </span>
                                  ) : tx.status === 'cancelled' ? (
                                    <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                                      {isAr ? 'ملغي' : 'Cancelled'}
                                    </span>
                                  ) : (
                                    <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                                      {isAr ? 'مسودة' : 'Draft'}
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
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
