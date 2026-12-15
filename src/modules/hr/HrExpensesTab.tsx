import React, { useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { EmployeeExpenseClaim, ExpenseClaimCategory } from './types';
import { AttachmentItem } from '../../types/erp';
import { AttachmentsField } from '../../components/Common/AttachmentsField';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { NumericInput } from '../../components/Common/NumericInput';
import {
  ExportColumn,
  exportToExcel,
  getExportRecords,
  triggerPdfExport
} from '../../utils/exportUtils';
import {
  CheckCircle2,
  FileSpreadsheet,
  Plus,
  Receipt,
  Search,
  Trash2,
  Wallet,
  X
} from 'lucide-react';

export const HrExpensesTab: React.FC = () => {
  const {
    employees,
    hrCategories,
    getHrCategoryLabel,
    costCenters,
    chartOfAccounts,
    employeeExpenseClaims,
    addEmployeeExpenseClaim,
    updateEmployeeExpenseClaim,
    deleteEmployeeExpenseClaim,
    addJournalEntry,
    settings,
    formatCurrency,
    language
  } = useErp();

  const isAr = language === 'ar';
  const todayIso = new Date().toISOString().split('T')[0];
  const currentMonth = todayIso.slice(0, 7);

  const [filterMonth, setFilterMonth] = useState(currentMonth);
  const [filterEmployeeId, setFilterEmployeeId] = useState('all');
  const [filterStatus, setFilterStatus] = useState<'all' | EmployeeExpenseClaim['status']>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Claim Add/Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClaim, setEditingClaim] = useState<EmployeeExpenseClaim | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');

  const [claimNumber, setClaimNumber] = useState('');
  const [date, setDate] = useState(todayIso);
  const [month, setMonth] = useState(currentMonth);
  const [employeeId, setEmployeeId] = useState('');
  const [costCenterId, setCostCenterId] = useState('');
  const [category, setCategory] = useState<ExpenseClaimCategory>('travel');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState(0);
  const [reimburseViaPayroll, setReimburseViaPayroll] = useState(true);
  const [status, setStatus] = useState<EmployeeExpenseClaim['status']>('approved');
  const [notes, setNotes] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);

  // Post-to-Accounting Modal for standalone reimbursement
  const [postingClaim, setPostingClaim] = useState<EmployeeExpenseClaim | null>(null);
  const [debitAccountId, setDebitAccountId] = useState('');
  const [creditAccountId, setCreditAccountId] = useState('');
  const [postingDate, setPostingDate] = useState(todayIso);
  const [postedBanner, setPostedBanner] = useState('');

  const statusLabels: Record<EmployeeExpenseClaim['status'], { ar: string; en: string; cls: string }> = {
    draft: {
      ar: 'مسودة',
      en: 'Draft',
      cls: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
    },
    approved: {
      ar: 'معتمد',
      en: 'Approved',
      cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
    },
    paid: {
      ar: 'مصروف / مسدد',
      en: 'Paid / Settled',
      cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
    },
    rejected: {
      ar: 'مرفوض',
      en: 'Rejected',
      cls: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
    }
  };

  const postingAccounts = useMemo(
    () => chartOfAccounts.filter(a => !a.isGroup),
    [chartOfAccounts]
  );

  const expenseAccounts = useMemo(
    () => postingAccounts.filter(a => a.rootType === 'Expense' || a.code.startsWith('5')),
    [postingAccounts]
  );

  const cashBankAccounts = useMemo(
    () =>
      postingAccounts.filter(
        a => a.rootType === 'Asset' || a.rootType === 'Liability'
      ),
    [postingAccounts]
  );

  const filteredClaims = useMemo(() => {
    return employeeExpenseClaims
      .filter(c => {
        if (filterMonth && c.month !== filterMonth) return false;
        if (filterEmployeeId !== 'all' && c.employeeId !== filterEmployeeId) return false;
        if (filterStatus !== 'all' && c.status !== filterStatus) return false;
        if (searchTerm.trim()) {
          const q = searchTerm.toLowerCase();
          if (
            !c.employeeName.toLowerCase().includes(q) &&
            !c.description.toLowerCase().includes(q) &&
            !c.claimNumber.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [employeeExpenseClaims, filterMonth, filterEmployeeId, filterStatus, searchTerm]);

  const kpis = useMemo(() => {
    const activeClaims = filteredClaims.filter(c => c.status !== 'rejected');
    const payrollPending = activeClaims
      .filter(c => c.reimburseViaPayroll && c.status !== 'paid')
      .reduce((s, c) => s + c.amount, 0);
    const paidTotal = activeClaims
      .filter(c => c.status === 'paid' || c.postedToAccounting)
      .reduce((s, c) => s + c.amount, 0);
    return {
      totalCount: filteredClaims.length,
      totalAmount: activeClaims.reduce((s, c) => s + c.amount, 0),
      payrollPending,
      paidTotal
    };
  }, [filteredClaims]);

  const openNewModal = () => {
    const defaultEmp = employees.find(e => e.isActive) || employees[0];
    const defaultCat = hrCategories.find(c => c.scope === 'expense' && c.isActive)?.id || 'travel';
    setEditingClaim(null);
    setConfirmDelete(false);
    setSaveNotice('');
    setClaimNumber(`EXP-${Date.now().toString().slice(-5)}`);
    setDate(todayIso);
    setMonth(filterMonth || currentMonth);
    setEmployeeId(defaultEmp?.id || '');
    setCostCenterId(defaultEmp?.costCenterId || '');
    setCategory(defaultCat);
    setDescription('');
    setAmount(0);
    setReimburseViaPayroll(true);
    setStatus('approved');
    setNotes('');
    setAttachments([]);
    setIsModalOpen(true);
  };

  const openEditModal = (claim: EmployeeExpenseClaim) => {
    setEditingClaim(claim);
    setConfirmDelete(false);
    setSaveNotice('');
    setClaimNumber(claim.claimNumber);
    setDate(claim.date);
    setMonth(claim.month);
    setEmployeeId(claim.employeeId);
    setCostCenterId(claim.costCenterId || '');
    setCategory(claim.category);
    setDescription(claim.description);
    setAmount(claim.amount);
    setReimburseViaPayroll(claim.reimburseViaPayroll);
    setStatus(claim.status);
    setNotes(claim.notes || '');
    setAttachments(claim.attachments || []);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find(x => x.id === employeeId);
    if (!emp || amount <= 0 || !description.trim()) return;

    const payload = {
      claimNumber: claimNumber.trim() || `EXP-${Date.now().toString().slice(-5)}`,
      date,
      month: month || date.slice(0, 7),
      employeeId: emp.id,
      employeeName: emp.name,
      department: emp.department,
      costCenterId: costCenterId || emp.costCenterId || undefined,
      category,
      description: description.trim(),
      amount: Math.max(0, Number(amount) || 0),
      reimburseViaPayroll,
      status,
      notes: notes.trim() || undefined,
      attachments
    };

    if (editingClaim) {
      updateEmployeeExpenseClaim(editingClaim.id, payload);
      setEditingClaim({ ...editingClaim, ...payload });
    } else {
      const created = addEmployeeExpenseClaim(payload);
      setEditingClaim(created);
      setClaimNumber(created.claimNumber);
    }
    setSaveNotice(isAr ? 'تم حفظ مصروف الموظف بنجاح' : 'Expense claim saved successfully');
  };

  const openPostModal = (claim: EmployeeExpenseClaim, e: React.MouseEvent) => {
    e.stopPropagation();
    const defaultDebit =
      expenseAccounts[0]?.id ||
      postingAccounts.find(a => a.code.startsWith('5'))?.id ||
      postingAccounts[0]?.id ||
      '';
    const defaultCredit =
      cashBankAccounts.find(a => a.code === '1110' || a.code === '1100')?.id ||
      cashBankAccounts[0]?.id ||
      postingAccounts[0]?.id ||
      '';

    setPostingClaim(claim);
    setDebitAccountId(defaultDebit);
    setCreditAccountId(defaultCredit);
    setPostingDate(todayIso);
  };

  const handlePostClaimToAccounting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!postingClaim || !debitAccountId || !creditAccountId) return;

    const debitAcc = postingAccounts.find(a => a.id === debitAccountId);
    const creditAcc = postingAccounts.find(a => a.id === creditAccountId);
    if (!debitAcc || !creditAcc) return;

    const selectedCC = costCenters.find(c => c.id === postingClaim.costCenterId);

    const je = addJournalEntry({
      entryNumber: `${settings.journalPrefix}-HR-EXP-${Date.now().toString().slice(-4)}`,
      date: postingDate,
      postingDate,
      lines: [
        {
          id: `hr-exp-dr-${Date.now()}`,
          accountId: debitAcc.id,
          accountCode: debitAcc.code,
          accountName: isAr ? debitAcc.nameAr : debitAcc.nameEn || debitAcc.nameAr,
          debit: postingClaim.amount,
          credit: 0,
          costCenterId: selectedCC?.id,
          costCenterName: selectedCC
            ? `${selectedCC.code} - ${isAr ? selectedCC.nameAr : selectedCC.nameEn || selectedCC.nameAr}`
            : undefined,
          notes: `${postingClaim.claimNumber} - ${postingClaim.employeeName}: ${postingClaim.description}`
        },
        {
          id: `hr-exp-cr-${Date.now()}`,
          accountId: creditAcc.id,
          accountCode: creditAcc.code,
          accountName: isAr ? creditAcc.nameAr : creditAcc.nameEn || creditAcc.nameAr,
          debit: 0,
          credit: postingClaim.amount,
          notes: `${isAr ? 'سداد مصروف موظف' : 'Reimbursement'} - ${postingClaim.employeeName}`
        }
      ],
      totalDebit: postingClaim.amount,
      totalCredit: postingClaim.amount,
      status: 'submitted',
      remarks: `${isAr ? 'سداد عهدة / مصروف موظف:' : 'Employee Expense Claim:'} ${postingClaim.claimNumber} — ${postingClaim.employeeName}`,
      reference: postingClaim.claimNumber,
      attachments: postingClaim.attachments
    });

    updateEmployeeExpenseClaim(postingClaim.id, {
      status: 'paid',
      postedToAccounting: true,
      journalEntryId: je.id,
      reimburseViaPayroll: false
    });

    setPostedBanner(
      isAr
        ? `تم ترحيل المطالبة ${postingClaim.claimNumber} (${formatCurrency(postingClaim.amount)}) إلى المحاسبة بقيد رقم ${je.entryNumber}`
        : `Expense claim ${postingClaim.claimNumber} posted as Journal Entry ${je.entryNumber}`
    );
    setTimeout(() => setPostedBanner(''), 4000);
    setPostingClaim(null);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    const visibleIds = filteredClaims.map(c => c.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every(id => selectedIds.has(id));
    if (allSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        visibleIds.forEach(id => next.delete(id));
        return next;
      });
    } else {
      setSelectedIds(prev => new Set([...prev, ...visibleIds]));
    }
  };

  const handleDeleteSelected = () => {
    const ids = filteredClaims.filter(c => selectedIds.has(c.id)).map(c => c.id);
    ids.forEach(id => deleteEmployeeExpenseClaim(id));
    setSelectedIds(prev => {
      const next = new Set(prev);
      ids.forEach(id => next.delete(id));
      return next;
    });
  };

  const exportColumns: ExportColumn[] = [
    { header: isAr ? 'رقم المطالبة' : 'Claim #', key: 'claimNumber' },
    { header: isAr ? 'التاريخ' : 'Date', key: 'date' },
    { header: isAr ? 'الشهر' : 'Month', key: 'month' },
    { header: isAr ? 'الموظف' : 'Employee', key: 'employeeName' },
    { header: isAr ? 'الفئة' : 'Category', key: 'category' },
    { header: isAr ? 'البيان' : 'Description', key: 'description' },
    { header: isAr ? 'المبلغ' : 'Amount', key: 'amount' },
    { header: isAr ? 'التسوية' : 'Settlement', key: 'settlement' },
    { header: isAr ? 'الحالة' : 'Status', key: 'status' }
  ];

  const buildRows = () =>
    getExportRecords(filteredClaims, selectedIds).map(c => ({
      claimNumber: c.claimNumber,
      date: c.date,
      month: c.month,
      employeeName: c.employeeName,
      category: getHrCategoryLabel(c.category, isAr),
      description: c.description,
      amount: c.amount,
      settlement: c.reimburseViaPayroll
        ? isAr ? 'مع الراتب' : 'Via Payroll'
        : isAr ? 'صرف مباشر' : 'Direct / Ledger',
      status: isAr ? statusLabels[c.status].ar : statusLabels[c.status].en
    }));

  return (
    <div className="space-y-5">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{isAr ? 'عدد المطالبات' : 'Expense Claims'}</span>
            <Receipt className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {kpis.totalCount}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{isAr ? 'إجمالي المصروفات المعتمدة' : 'Total Claimed'}</span>
            <Wallet className="w-4 h-4 text-sky-500" />
          </div>
          <div className="mt-1.5 text-xl font-bold font-mono tabular-nums text-sky-600 dark:text-sky-400">
            {formatCurrency(kpis.totalAmount)}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{isAr ? 'تُصرف مع مسير الرواتب' : 'Queued for Payroll'}</span>
            <FileSpreadsheet className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-1.5 text-xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
            {formatCurrency(kpis.payrollPending)}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{isAr ? 'تم صرفها / ترحيلها' : 'Paid / Posted'}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-1.5 text-xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatCurrency(kpis.paidTotal)}
          </div>
        </div>
      </div>

      {postedBanner && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{postedBanner}</span>
        </div>
      )}

      {/* Filter & Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder={isAr ? 'بحث بالموظف أو البيان...' : 'Search claim or employee...'}
              className={`w-full py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white ${
                isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
              }`}
            />
          </div>

          <input
            type="month"
            value={filterMonth}
            onChange={e => setFilterMonth(e.target.value)}
            className="px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
          />

          <SelectOrAdd
            entityType="employee"
            hideQuickAdd
            value={filterEmployeeId}
            onChange={setFilterEmployeeId}
            allowAllOption={{ value: 'all', label: isAr ? 'كل الموظفين' : 'All Employees' }}
            placeholder={isAr ? 'كل الموظفين' : 'All Employees'}
            className="min-w-[170px]"
            options={employees.map(emp => ({
              value: emp.id,
              label: `${emp.employeeCode ? `${emp.employeeCode} - ` : ''}${emp.name}`
            }))}
          />

          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value as 'all' | EmployeeExpenseClaim['status'])}
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
          >
            <option value="all">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
            <option value="draft">{isAr ? 'مسودة' : 'Draft'}</option>
            <option value="approved">{isAr ? 'معتمد' : 'Approved'}</option>
            <option value="paid">{isAr ? 'مسدد' : 'Paid'}</option>
            <option value="rejected">{isAr ? 'مرفوض' : 'Rejected'}</option>
          </select>
        </div>

        <button
          onClick={openNewModal}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>{isAr ? 'إضافة مصروف / عهدة موظف' : 'New Expense Claim'}</span>
        </button>
      </div>

      <SelectionExportBar
        totalCount={filteredClaims.length}
        selectedCount={filteredClaims.filter(c => selectedIds.has(c.id)).length}
        onToggleSelectAll={toggleSelectAll}
        onClearSelection={() => setSelectedIds(new Set())}
        onExportExcel={() =>
          exportToExcel({
            fileName: `Employee_Expenses_${filterMonth || 'All'}`,
            sheetName: isAr ? 'مصروفات الموظفين' : 'Employee Expenses',
            columns: exportColumns,
            rows: buildRows(),
            isAr
          })
        }
        onExportPdf={() =>
          triggerPdfExport({
            title: isAr ? 'تقرير مصروفات وعُهد الموظفين' : 'Employee Expense Claims Report',
            subtitle: filterMonth || undefined,
            companyName: settings.name,
            companyNameEn: settings.nameEn,
            taxNumber: settings.taxNumber,
            isAr,
            columns: exportColumns,
            rows: buildRows()
          })
        }
        onDeleteSelected={handleDeleteSelected}
        isAr={isAr}
      />

      {/* Claims Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={filteredClaims.length > 0 && filteredClaims.every(c => selectedIds.has(c.id))}
                    onChange={toggleSelectAll}
                    className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 cursor-pointer"
                  />
                </th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الرقم والتاريخ' : 'Claim / Date'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الموظف' : 'Employee'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الفئة والبيان' : 'Category & Description'}</th>
                <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المبلغ' : 'Amount'}</th>
                <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'طريقة التسوية' : 'Settlement'}</th>
                <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'ترحيل للمحاسبة' : 'Accounting'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filteredClaims.map(claim => {
                const isSelected = selectedIds.has(claim.id);
                const st = statusLabels[claim.status];
                return (
                  <tr
                    key={claim.id}
                    onClick={() => openEditModal(claim)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-indigo-50/60 dark:bg-indigo-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(claim.id)}
                        className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 cursor-pointer"
                      />
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{claim.claimNumber}</div>
                      <div className="text-[11px] text-slate-400">{claim.date}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900 dark:text-white">{claim.employeeName}</div>
                      <div className="text-[11px] text-slate-400">{claim.department}</div>
                    </td>
                    <td className="py-3 px-3 max-w-xs">
                      <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 mb-1">
                        {getHrCategoryLabel(claim.category, isAr)}
                      </span>
                      <div className="text-slate-700 dark:text-slate-300 line-clamp-1">{claim.description}</div>
                    </td>
                    <td className="py-3 px-3 text-end font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(claim.amount)}
                    </td>
                    <td className="py-3 px-3 text-center">
                      {claim.reimburseViaPayroll ? (
                        <span className="inline-block px-2 py-0.5 rounded text-[11px] bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-medium">
                          {isAr ? `مع راتب ${claim.month}` : `Payroll ${claim.month}`}
                        </span>
                      ) : (
                        <span className="inline-block px-2 py-0.5 rounded text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {isAr ? 'سند / قيد منفصل' : 'Standalone'}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${st.cls}`}>
                        {isAr ? st.ar : st.en}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      {claim.postedToAccounting ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {isAr ? 'مرحّل' : 'Posted'}
                        </span>
                      ) : claim.status !== 'rejected' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {isAr ? 'بانتظار الترحيل' : 'Pending Post'}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filteredClaims.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    {isAr
                      ? 'لا توجد مطالبات مصروفات موظفين لهذا الفلتر'
                      : 'No employee expense claims found for the selected filter'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Claim Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden my-6">
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {editingClaim
                    ? isAr ? 'تعديل مصروف / عهدة موظف' : 'Edit Expense Claim'
                    : isAr ? 'تسجيل مصروف موظف جديد' : 'New Employee Expense Claim'}
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingClaim && !editingClaim.postedToAccounting && editingClaim.status !== 'rejected' && (
                  <button
                    type="button"
                    onClick={e => openPostModal(editingClaim, e)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 rounded-lg transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'ترحيل قيد للمحاسبة' : 'Post to Accounting'}</span>
                  </button>
                )}
                {editingClaim && editingClaim.postedToAccounting && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold border border-emerald-200 dark:border-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'مرحّل للمحاسبة' : 'Posted'}</span>
                  </span>
                )}
                {editingClaim && (
                  confirmDelete ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteEmployeeExpenseClaim(editingClaim.id);
                          setConfirmDelete(false);
                          setIsModalOpen(false);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تأكيد الحذف' : 'Confirm Delete'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-2 py-1 text-xs font-medium text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-300 rounded-lg"
                      >
                        {isAr ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-1 gap-3">
                <div className="hidden">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'رقم المطالبة' : 'Claim #'}
                  </label>
                  <input
                    type="text"
                    required
                    readOnly
                    disabled
                    value={claimNumber}
                    title={isAr ? 'رقم المطالبة ثابت ولا يمكن تعديله' : 'Claim number is fixed and cannot be modified'}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'تاريخ المصروف' : 'Expense Date'}
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={e => {
                      setDate(e.target.value);
                      setMonth(e.target.value.slice(0, 7));
                    }}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الموظف' : 'Employee'}
                  </label>
                  <SelectOrAdd
                    entityType="employee"
                    required
                    value={employeeId}
                    onChange={nextId => {
                      setEmployeeId(nextId);
                      const emp = employees.find(x => x.id === nextId);
                      if (emp?.costCenterId) setCostCenterId(emp.costCenterId);
                    }}
                    options={employees.map(emp => ({
                      value: emp.id,
                      label: `${emp.name} (${emp.department})`
                    }))}
                    placeholder={isAr ? 'اختر أو أضف موظفاً...' : 'Select or add employee...'}
                    fallbackDisplay={editingClaim?.employeeName}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'شهر التسوية بالرواتب' : 'Payroll Month'}
                  </label>
                  <input
                    type="month"
                    required
                    value={month}
                    onChange={e => setMonth(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'تصنيف المصروف' : 'Category'}
                  </label>
                  <SelectOrAdd
                    entityType="hr_category"
                    defaultCategoryScope="expense"
                    value={category}
                    onChange={nextCat => setCategory(nextCat as ExpenseClaimCategory)}
                    options={hrCategories
                      .filter(c => c.isActive && c.scope === 'expense')
                      .map(c => ({
                        value: c.id,
                        label: isAr ? c.nameAr : c.nameEn || c.nameAr
                      }))}
                    placeholder={isAr ? 'اختر أو أضف تصنيفاً...' : 'Select or add category...'}
                    fallbackDisplay={getHrCategoryLabel(category, isAr)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'المبلغ' : 'Amount'}
                  </label>
                  <NumericInput
                    min={0}
                    required
                    value={amount}
                    onChange={setAmount}
                    className="w-full px-3 py-2 text-xs font-mono font-bold tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'البيان / سبب الصرف' : 'Description'}
                </label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder={isAr ? 'مثال: مصاريف انتقالات معاينة مشروع...' : 'e.g. Site visit transportation...'}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'مركز التكلفة' : 'Cost Center'}
                  </label>
                  <SelectOrAdd
                    entityType="cost_center"
                    value={costCenterId}
                    onChange={setCostCenterId}
                    options={costCenters
                      .filter(c => !c.isGroup && c.isActive)
                      .map(c => ({
                        value: c.id,
                        label: `${c.code} - ${isAr ? c.nameAr : c.nameEn || c.nameAr}`
                      }))}
                    placeholder={isAr ? '— بدون —' : '— None —'}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الحالة' : 'Status'}
                  </label>
                  <select
                    value={status}
                    onChange={e => setStatus(e.target.value as EmployeeExpenseClaim['status'])}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="draft">{isAr ? 'مسودة' : 'Draft'}</option>
                    <option value="approved">{isAr ? 'معتمد' : 'Approved'}</option>
                    <option value="paid">{isAr ? 'مسدد' : 'Paid'}</option>
                    <option value="rejected">{isAr ? 'مرفوض' : 'Rejected'}</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={reimburseViaPayroll}
                  onChange={e => setReimburseViaPayroll(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                />
                <div className="text-xs">
                  <div className="font-semibold text-slate-800 dark:text-slate-200">
                    {isAr ? 'تعويض المبلغ ضمن مسير الراتب الشهري' : 'Reimburse within Monthly Payroll'}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {isAr
                      ? 'عند التفعيل يُضاف المبلغ تلقائياً لقسيمة راتب الموظف عند احتساب الشهر'
                      : 'When enabled, automatically added to employee salary slip earnings'}
                  </div>
                </div>
              </label>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'ملاحظات إضافية' : 'Notes'}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <AttachmentsField
                attachments={attachments}
                onChange={setAttachments}
                title={isAr ? 'مرفقات الفواتير والإيصالات' : 'Receipts & Attachments'}
              />

              {saveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{saveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                >
                  {isAr ? 'حفظ المصروف' : 'Save Claim'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Standalone Post-to-Accounting Modal */}
      {postingClaim && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr ? 'ترحيل مصروف موظف للمحاسبة' : 'Post Expense Claim to Accounting'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {postingClaim.claimNumber} · {postingClaim.employeeName} · {formatCurrency(postingClaim.amount)}
                </p>
              </div>
              <button
                onClick={() => setPostingClaim(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePostClaimToAccounting} className="p-6 space-y-4">
              <div>
                <SelectOrAdd
                  entityType="account"
                  required
                  label={isAr ? 'حساب المصروف (المدين)' : 'Debit Expense Account'}
                  value={debitAccountId}
                  onChange={setDebitAccountId}
                  placeholder={isAr ? 'اختر حساب المصروف...' : 'Select expense account...'}
                  options={postingAccounts.map(acc => ({
                    value: acc.id,
                    label: `${acc.code} - ${isAr ? acc.nameAr : acc.nameEn || acc.nameAr}`
                  }))}
                />
              </div>

              <div>
                <SelectOrAdd
                  entityType="account"
                  required
                  label={isAr ? 'حساب الصرف / الصندوق / البنك (الدائن)' : 'Credit Cash / Bank Account'}
                  value={creditAccountId}
                  onChange={setCreditAccountId}
                  placeholder={isAr ? 'اختر حساب الصرف...' : 'Select credit account...'}
                  options={postingAccounts.map(acc => ({
                    value: acc.id,
                    label: `${acc.code} - ${isAr ? acc.nameAr : acc.nameEn || acc.nameAr}`
                  }))}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'تاريخ القيد' : 'Posting Date'}
                </label>
                <input
                  type="date"
                  required
                  value={postingDate}
                  onChange={e => setPostingDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setPostingClaim(null)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                >
                  {isAr ? 'ترحيل القيد واعتماد الصرف' : 'Post Journal Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
