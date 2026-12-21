import React, { useEffect, useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { SalarySlip } from './types';
import {
  PAYROLL_MONTHS,
  buildSlipFromHrData,
  generatePayrollSummary,
  recomputeSlipTotals,
  resolveMonthKey
} from './payrollLogic';
import { PayrollReportsTab } from './PayrollReportsTab';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { NumericInput } from '../../components/Common/NumericInput';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { ModuleSettingsPanel } from '../../components/Common/ModuleSettingsPanel';
import { DocumentPrintModal } from '../../components/Common/DocumentPrintModal';
import { ModuleSubTabsBar } from '../../components/Common/ModuleSubTabsBar';
import { PartyStatementModal } from '../../components/Common/PartyStatementModal';
import { mapSalarySlipToPrintable } from '../../utils/printableDocMappers';
import {
  ExportColumn,
  exportToExcel,
  getExportRecords,
  triggerPdfExport
} from '../../utils/exportUtils';
import {
  BarChart3,
  CheckCircle2,
  CreditCard,
  Edit3,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  LayoutGrid,
  List,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Settings,
  Trash2,
  X
} from 'lucide-react';

export const PayrollModule: React.FC = () => {
  const {
    employees,
    attendanceRecords,
    hrPenaltiesRewards,
    employeeExpenseClaims,
    salarySlips,
    upsertSalarySlip,
    upsertManySalarySlips,
    deleteSalarySlip,
    markSalarySlipsPosted,
    chartOfAccounts,
    costCenters,
    settings,
    formatCurrency,
    addJournalEntry,
    payrollSubTab,
    setPayrollSubTab,
    hasPermission,
    language
  } = useErp();

  const isAr = language === 'ar';
  const now = new Date();
  const currentMonthAr = PAYROLL_MONTHS[now.getMonth()]?.ar || 'مارس';

  const activeSubTab = payrollSubTab;
  const setActiveSubTab = setPayrollSubTab;
  const canViewPayrollReports = hasPermission('payroll', 'reports');
  const canAccessPayrollSettings = hasPermission('payroll', 'settings');

  useEffect(() => {
    if (
      (activeSubTab === 'reports' && !canViewPayrollReports) ||
      (activeSubTab === 'settings' && !canAccessPayrollSettings)
    ) {
      setActiveSubTab('register');
    }
  }, [activeSubTab, canViewPayrollReports, canAccessPayrollSettings, setActiveSubTab]);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthAr);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Payslip print modal
  const [previewSlip, setPreviewSlip] = useState<SalarySlip | null>(null);

  // Manual Salary Slip Editor Modal
  const [editingSlip, setEditingSlip] = useState<SalarySlip | null>(null);
  const [statementEmployee, setStatementEmployee] = useState<{ id: string; name: string } | null>(null);
  const [isNewManualSlip, setIsNewManualSlip] = useState(false);
  const [confirmDeleteSlip, setConfirmDeleteSlip] = useState(false);
  const [pendingEmpSwitchId, setPendingEmpSwitchId] = useState<string | null>(null);
  const [slipSaveNotice, setSlipSaveNotice] = useState<string | null>(null);

  // Explicit Accounting Posting Modal
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [postDebitAccountId, setPostDebitAccountId] = useState('');
  const [postCreditAccountId, setPostCreditAccountId] = useState('');
  const [postCostCenterId, setPostCostCenterId] = useState('');
  const [postDate, setPostDate] = useState(now.toISOString().split('T')[0]);
  const [postStatus, setPostStatus] = useState<'submitted' | 'draft'>('submitted');
  const [postRemarks, setPostRemarks] = useState('');
  const [postFeedback, setPostFeedback] = useState('');

  const monthKey = resolveMonthKey(selectedMonth, selectedYear);

  // Use persisted salary slips for selected (monthKey), ordered cleanly
  const slipsForMonth = useMemo(
    () =>
      salarySlips
        .filter(s => s.monthKey === monthKey)
        .sort((a, b) => a.employeeName.localeCompare(b.employeeName)),
    [salarySlips, monthKey]
  );

  const summary = useMemo(
    () => generatePayrollSummary(slipsForMonth, selectedMonth, selectedYear),
    [slipsForMonth, selectedMonth, selectedYear]
  );

  const postingAccounts = useMemo(
    () => chartOfAccounts.filter(a => !a.isGroup),
    [chartOfAccounts]
  );

  // Generate or Sync salary slips from HR attendance, penalties, bonuses & expense claims
  const handleSyncFromHr = () => {
    const activeEmployees = employees.filter(e => e.isActive);
    if (activeEmployees.length === 0) return;

    const existingMap = new Map<string, SalarySlip>(
      slipsForMonth.map(s => [s.employeeId, s])
    );

    const updatedSlips: SalarySlip[] = activeEmployees.map(emp => {
      const existing = existingMap.get(emp.id);
      if (existing?.postedToAccounting) {
        return existing;
      }
      return buildSlipFromHrData({
        employee: emp,
        month: selectedMonth,
        year: selectedYear,
        attendanceRecords,
        penaltiesRewards: hrPenaltiesRewards,
        expenseClaims: employeeExpenseClaims,
        existingSlip: existing
      });
    });

    upsertManySalarySlips(updatedSlips);
    setPostFeedback(
      isAr
        ? `تم احتساب وتحديث مسير رواتب شهر ${selectedMonth} ${selectedYear} بناءً على الحضور والانصراف والجزاءات والمصروفات.`
        : `Payroll synced for ${selectedMonth} ${selectedYear} from HR attendance, penalties & claims.`
    );
    setTimeout(() => setPostFeedback(''), 4000);
  };

  const openManualSlipModal = (slip?: SalarySlip) => {
    setConfirmDeleteSlip(false);
    setSlipSaveNotice(null);
    if (slip) {
      setIsNewManualSlip(false);
      setEditingSlip({ ...slip });
      return;
    }

    const existingEmpIds = new Set(slipsForMonth.map(s => s.employeeId));
    const candidate =
      employees.find(e => e.isActive && !existingEmpIds.has(e.id)) ||
      employees.find(e => e.isActive) ||
      employees[0];

    if (!candidate) return;
    setIsNewManualSlip(true);
    setEditingSlip(
      buildSlipFromHrData({
        employee: candidate,
        month: selectedMonth,
        year: selectedYear,
        attendanceRecords,
        penaltiesRewards: hrPenaltiesRewards,
        expenseClaims: employeeExpenseClaims
      })
    );
  };

  const updateEditingField = <K extends keyof SalarySlip>(field: K, value: SalarySlip[K]) => {
    setEditingSlip(prev => {
      if (!prev) return null;
      return recomputeSlipTotals({
        ...prev,
        [field]: value
      });
    });
  };

  const handleEmployeeSwitchInModal = (newEmpId: string) => {
    const emp = employees.find(e => e.id === newEmpId);
    if (!emp) {
      setPendingEmpSwitchId(newEmpId);
      setEditingSlip(prev => (prev ? { ...prev, employeeId: newEmpId } : null));
      return;
    }
    setPendingEmpSwitchId(null);
    const existing = slipsForMonth.find(s => s.employeeId === emp.id);
    setEditingSlip(
      buildSlipFromHrData({
        employee: emp,
        month: selectedMonth,
        year: selectedYear,
        attendanceRecords,
        penaltiesRewards: hrPenaltiesRewards,
        expenseClaims: employeeExpenseClaims,
        existingSlip: existing
      })
    );
  };

  useEffect(() => {
    if (!pendingEmpSwitchId || !editingSlip) return;
    const emp = employees.find(e => e.id === pendingEmpSwitchId);
    if (!emp) return;
    setPendingEmpSwitchId(null);
    const existing = slipsForMonth.find(s => s.employeeId === emp.id);
    setEditingSlip(
      buildSlipFromHrData({
        employee: emp,
        month: selectedMonth,
        year: selectedYear,
        attendanceRecords,
        penaltiesRewards: hrPenaltiesRewards,
        expenseClaims: employeeExpenseClaims,
        existingSlip: existing
      })
    );
  }, [
    pendingEmpSwitchId,
    employees,
    editingSlip,
    slipsForMonth,
    selectedMonth,
    selectedYear,
    attendanceRecords,
    hrPenaltiesRewards,
    employeeExpenseClaims
  ]);

  const handlePullEmployeeHrIntoModal = () => {
    if (!editingSlip) return;
    const emp = employees.find(e => e.id === editingSlip.employeeId);
    if (!emp) return;
    const refreshed = buildSlipFromHrData({
      employee: emp,
      month: selectedMonth,
      year: selectedYear,
      attendanceRecords,
      penaltiesRewards: hrPenaltiesRewards,
      expenseClaims: employeeExpenseClaims,
      existingSlip: editingSlip
    });
    setEditingSlip(refreshed);
  };

  const handleApplyRatesFromDays = () => {
    if (!editingSlip) return;
    const days = editingSlip.workingDaysInMonth || 30;
    const monthlyBase =
      (editingSlip.basicSalary || 0) +
      (editingSlip.housingAllowance || 0) +
      (editingSlip.transportAllowance || 0);
    const dailyRate = days > 0 ? monthlyBase / days : 0;
    const minuteRate = dailyRate / (8 * 60);
    const hourRate = dailyRate / 8;

    setEditingSlip(prev =>
      prev
        ? recomputeSlipTotals({
            ...prev,
            absenceDeduction: Math.round((prev.absentDays || 0) * dailyRate),
            lateDeduction: Math.round((prev.lateMinutes || 0) * minuteRate),
            overtimeAmount: Math.round((prev.overtimeHours || 0) * hourRate * 1.5)
          })
        : null
    );
  };

  const handleSaveManualSlip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlip) return;
    const saved = upsertSalarySlip(recomputeSlipTotals(editingSlip));
    setEditingSlip(saved);
    setIsNewManualSlip(false);
    setSlipSaveNotice(isAr ? 'تم حفظ قسيمة الراتب بنجاح' : 'Salary slip saved successfully');
  };

  // Determine slips eligible for Accounting Posting modal
  const unpostedSlips = useMemo(() => {
    const selectedSet = new Set(selectedIds);
    const base =
      selectedSet.size > 0
        ? slipsForMonth.filter(s => selectedSet.has(s.id) && !s.postedToAccounting && s.netSalary > 0)
        : slipsForMonth.filter(s => !s.postedToAccounting && s.netSalary > 0);
    return base;
  }, [slipsForMonth, selectedIds]);

  const openPostAccountingModal = () => {
    if (slipsForMonth.length === 0) return;

    const defaultDebit =
      settings.defaultPayrollAccountId ||
      postingAccounts.find(a => a.code === '5110')?.id ||
      postingAccounts.find(a => a.rootType === 'Expense' || a.code.startsWith('5'))?.id ||
      postingAccounts[0]?.id ||
      '';
    const defaultCredit =
      settings.defaultBankAccountId ||
      postingAccounts.find(a => a.code === '1110')?.id ||
      postingAccounts.find(a => a.rootType === 'Asset' || a.rootType === 'Liability')?.id ||
      postingAccounts[0]?.id ||
      '';

    setPostDebitAccountId(defaultDebit);
    setPostCreditAccountId(defaultCredit);
    setPostCostCenterId('');
    setPostDate(new Date().toISOString().split('T')[0]);
    setPostStatus('submitted');
    setPostRemarks(
      isAr
        ? `قيد استحقاق وصرف مسير رواتب شهر ${selectedMonth} ${selectedYear}`
        : `Payroll accounting entry for ${selectedMonth} ${selectedYear}`
    );
    setIsPostModalOpen(true);
  };

  const handleConfirmPostToAccounting = (e: React.FormEvent) => {
    e.preventDefault();
    if (unpostedSlips.length === 0 || !postDebitAccountId || !postCreditAccountId) return;

    const debitAcc = postingAccounts.find(a => a.id === postDebitAccountId);
    const creditAcc = postingAccounts.find(a => a.id === postCreditAccountId);
    if (!debitAcc || !creditAcc) return;

    const selectedCC = costCenters.find(c => c.id === postCostCenterId);
    const totalToPost = Math.round(unpostedSlips.reduce((s, x) => s + x.netSalary, 0) * 100) / 100;
    if (totalToPost <= 0) return;

    const je = addJournalEntry({
      entryNumber: `${settings.journalPrefix}-PR-${Date.now().toString().slice(-4)}`,
      date: postDate,
      postingDate: postDate,
      lines: [
        {
          id: `pr-exp-${Date.now()}`,
          accountId: debitAcc.id,
          accountCode: debitAcc.code,
          accountName: isAr ? debitAcc.nameAr : debitAcc.nameEn || debitAcc.nameAr,
          debit: totalToPost,
          credit: 0,
          costCenterId: selectedCC?.id,
          costCenterName: selectedCC
            ? `${selectedCC.code} - ${isAr ? selectedCC.nameAr : selectedCC.nameEn || selectedCC.nameAr}`
            : undefined,
          notes: `${isAr ? 'رواتب وأجور' : 'Salaries'} (${unpostedSlips.length} ${isAr ? 'موظف' : 'staff'}) — ${selectedMonth} ${selectedYear}`
        },
        {
          id: `pr-cr-${Date.now()}`,
          accountId: creditAcc.id,
          accountCode: creditAcc.code,
          accountName: isAr ? creditAcc.nameAr : creditAcc.nameEn || creditAcc.nameAr,
          debit: 0,
          credit: totalToPost,
          notes: `${isAr ? 'صرف صافي الرواتب' : 'Net Payroll Payable / Paid'} — ${selectedMonth} ${selectedYear}`
        }
      ],
      totalDebit: totalToPost,
      totalCredit: totalToPost,
      status: postStatus,
      remarks: postRemarks,
      reference: `PAYROLL-${monthKey}`
    });

    markSalarySlipsPosted(
      unpostedSlips.map(s => s.id),
      je.id
    );

    setIsPostModalOpen(false);
    setSelectedIds([]);
    setPostFeedback(
      isAr
        ? `تم ترحيل ${unpostedSlips.length} قسيمة راتب بإجمالي ${formatCurrency(totalToPost)} بقيد رقم ${je.entryNumber}.`
        : `Posted ${unpostedSlips.length} slips totaling ${formatCurrency(totalToPost)} (${je.entryNumber}).`
    );
    setTimeout(() => setPostFeedback(''), 5000);
  };

  const filteredSlips = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return slipsForMonth.filter(
      s =>
        !q ||
        s.employeeName.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q) ||
        s.position.toLowerCase().includes(q)
    );
  }, [slipsForMonth, searchTerm]);

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const allFilteredSelected =
    filteredSlips.length > 0 && filteredSlips.every(s => selectedIds.includes(s.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredSlips.map(s => s.id));
      setSelectedIds(prev => prev.filter(id => !filteredSet.has(id)));
    } else {
      setSelectedIds(Array.from(new Set([...selectedIds, ...filteredSlips.map(s => s.id)])));
    }
  };

  const handleDeleteSelectedSlips = () => {
    const ids = filteredSlips.filter(s => selectedIds.includes(s.id)).map(s => s.id);
    ids.forEach(id => deleteSalarySlip(id));
    setSelectedIds([]);
  };

  const payrollExportColumns: ExportColumn[] = [
    { header: isAr ? 'الموظف' : 'Employee', key: 'employeeName' },
    { header: isAr ? 'القسم' : 'Department', key: 'department' },
    { header: isAr ? 'أيام الحضور' : 'Present', key: 'presentDays' },
    { header: isAr ? 'الغياب' : 'Absent', key: 'absentDays' },
    { header: isAr ? 'الأساسي' : 'Basic', key: 'basicSalary' },
    { header: isAr ? 'البدلات' : 'Allowances', key: 'allowances' },
    { header: isAr ? 'مكافآت ومصروفات' : 'Bonuses & Claims', key: 'extras' },
    { header: isAr ? 'خصم غياب وتأخير' : 'Absence/Late', key: 'attDed' },
    { header: isAr ? 'الجزاءات' : 'Penalties', key: 'penaltiesDeduction' },
    { header: isAr ? 'الصافي المستحق' : 'Net Salary', key: 'netSalary' }
  ];

  const buildPayrollExportRows = () =>
    getExportRecords(filteredSlips, new Set(selectedIds)).map(s => ({
      employeeName: s.employeeName,
      department: s.department,
      presentDays: s.presentDays,
      absentDays: s.absentDays,
      basicSalary: s.basicSalary,
      allowances: s.housingAllowance + s.transportAllowance + s.otherAllowances,
      extras: s.overtimeAmount + s.bonusesAmount + s.expenseReimbursement,
      attDed: s.absenceDeduction + s.lateDeduction,
      penaltiesDeduction: s.penaltiesDeduction,
      netSalary: s.netSalary
    }));

  const slipStatusBadges: Record<SalarySlip['status'], { ar: string; en: string; cls: string }> = {
    draft: {
      ar: 'مسودة',
      en: 'Draft',
      cls: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
    },
    approved: {
      ar: 'معتمد',
      en: 'Approved',
      cls: 'bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300'
    },
    submitted: {
      ar: 'معتمد',
      en: 'Submitted',
      cls: 'bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300'
    },
    paid: {
      ar: 'مصروف',
      en: 'Paid',
      cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar: Period Selector & Manual/Sync/Post Actions */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {isAr ? 'إدارة الأجور ومسيرات الرواتب الشهرية' : 'Payroll Processing & Manual Salary Slips'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isAr
                ? 'أدخل وعدّل الرواتب والحضور والغياب والجزاءات يدوياً أو اسحبها من الموارد البشرية، ثم رحّلها للمحاسبة وقت الاعتماد'
                : 'Enter or sync attendance, absences, penalties & expenses manually, then post to accounting on demand'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedMonth}
            onChange={e => setSelectedMonth(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-medium"
          >
            {PAYROLL_MONTHS.map(m => (
              <option key={m.key} value={m.ar}>
                {isAr ? m.ar : m.en} ({m.key})
              </option>
            ))}
          </select>

          <select
            value={selectedYear}
            onChange={e => setSelectedYear(parseInt(e.target.value))}
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
          >
            {[2024, 2025, 2026, 2027].map(y => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleSyncFromHr}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-950 border border-indigo-200 dark:border-indigo-800 transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isAr ? 'مزامنة من الحضور والجزاءات' : 'Sync from HR'}</span>
          </button>

          <button
            type="button"
            onClick={() => openManualSlipModal()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-800 dark:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? 'إدخال راتب يدوي' : 'Manual Entry'}</span>
          </button>

          <button
            type="button"
            onClick={openPostAccountingModal}
            disabled={unpostedSlips.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors shadow-xs whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>
              {isAr
                ? `ترحيل للمحاسبة (${unpostedSlips.length})`
                : `Post to Accounts (${unpostedSlips.length})`}
            </span>
          </button>
        </div>
      </div>

      {postFeedback && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{postFeedback}</span>
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <span className="text-xs text-slate-500 dark:text-slate-400 block">
            {isAr ? 'الرواتب الأساسية والبدلات' : 'Basic & Allowances'}
          </span>
          <span className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1 block">
            {formatCurrency(summary.totalBasic + summary.totalAllowances)}
          </span>
          <span className="text-[11px] text-slate-400 mt-1 block">
            {summary.totalEmployees} {isAr ? 'قسيمة مسجلة' : 'slips entered'} · +{formatCurrency(summary.totalBonusesAndExpenses)}{' '}
            {isAr ? 'مكافآت/مصروفات' : 'bonuses/claims'}
          </span>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <span className="text-xs text-slate-500 dark:text-slate-400 block">
            {isAr ? 'خصومات الغياب والتأخير والجزاءات' : 'Absence, Late & Penalties'}
          </span>
          <span className="text-xl font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-1 block">
            -{formatCurrency(summary.totalPenaltiesAndAbsence)}
          </span>
          <span className="text-[11px] text-slate-400 mt-1 block">
            {isAr ? 'إجمالي الاستقطاعات الكلية:' : 'Total Deductions:'} -{formatCurrency(summary.totalDeductions)}
          </span>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <span className="text-xs text-slate-500 dark:text-slate-400 block">
            {isAr ? 'حالة الترحيل المحاسبي' : 'Accounting Posting'}
          </span>
          <span className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1 block">
            {summary.postedCount} / {summary.totalEmployees}
          </span>
          <span className="text-[11px] text-slate-400 mt-1 block">
            {summary.postedCount === summary.totalEmployees && summary.totalEmployees > 0
              ? isAr ? 'جميع القسائم مرحلة بالكامل' : 'All slips posted'
              : isAr ? 'رحّل يدوياً بعد مراجعة الرواتب' : 'Review & post manually when ready'}
          </span>
        </div>

        <div className="p-4 bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/50 rounded-xl shadow-xs">
          <span className="text-xs font-semibold text-indigo-900 dark:text-indigo-300 block">
            {isAr ? 'صافي الرواتب المستحقة للصرف' : 'Net Payable to Staff'}
          </span>
          <span className="text-xl font-black font-mono tabular-nums text-indigo-700 dark:text-indigo-200 mt-1 block">
            {formatCurrency(summary.totalNet)}
          </span>
          <span className="text-[11px] text-indigo-600 dark:text-indigo-400 mt-1 block font-mono">
            {monthKey}
          </span>
        </div>
      </div>

      {/* Sub-tabs */}
      <ModuleSubTabsBar
        activeId={activeSubTab}
        onSelect={setActiveSubTab}
        items={[
          { id: 'register' as const, label: isAr ? 'مسير وقسائم الرواتب' : 'Payroll Register', icon: CreditCard, count: slipsForMonth.length },
          ...(canViewPayrollReports
            ? [{ id: 'reports' as const, label: isAr ? 'تقارير الأجور' : 'Payroll Reports', icon: BarChart3 }]
            : []),
          ...(canAccessPayrollSettings
            ? [{ id: 'settings' as const, label: isAr ? 'الإعدادات' : 'Settings', icon: Settings }]
            : [])
        ]}
      />

      {activeSubTab === 'settings' && canAccessPayrollSettings ? (
        <ModuleSettingsPanel moduleKey="payroll" />
      ) : activeSubTab === 'reports' && canViewPayrollReports ? (
        <PayrollReportsTab
          slips={slipsForMonth}
          summary={summary}
          selectedMonth={selectedMonth}
          selectedYear={selectedYear}
        />
      ) : (
        <>
          {/* Search & View Toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div className="relative flex-1 max-w-md">
              <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={isAr ? 'بحث باسم الموظف أو القسم أو المسمى...' : 'Search employee name or department...'}
                className={`w-full py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white ${
                  isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
                }`}
              />
            </div>

            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('cards')}
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'cards'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>

          <SelectionExportBar
            totalCount={filteredSlips.length}
            selectedCount={filteredSlips.filter(s => selectedIds.includes(s.id)).length}
            onToggleSelectAll={toggleSelectAll}
            onClearSelection={() => setSelectedIds([])}
            onExportExcel={() =>
              exportToExcel({
                fileName: `Payroll_${monthKey}`,
                sheetName: isAr ? 'مسير الرواتب' : 'Payroll',
                columns: payrollExportColumns,
                rows: buildPayrollExportRows(),
                isAr
              })
            }
            onExportPdf={() =>
              triggerPdfExport({
                title: isAr ? `مسير رواتب شهر ${selectedMonth} ${selectedYear}` : `Payroll Register - ${selectedMonth} ${selectedYear}`,
                subtitle: isAr ? `عدد القسائم: ${filteredSlips.length}` : `Slips: ${filteredSlips.length}`,
                companyName: settings.name,
                companyNameEn: settings.nameEn,
                taxNumber: settings.taxNumber,
                isAr,
                columns: payrollExportColumns,
                rows: buildPayrollExportRows()
              })
            }
            onDeleteSelected={handleDeleteSelectedSlips}
            isAr={isAr}
          />

          {/* Empty state encouraging Manual Entry or HR Sync */}
          {filteredSlips.length === 0 ? (
            <div className="p-10 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {isAr
                  ? `لم يتم إنشاء قسائم رواتب لشهر ${selectedMonth} ${selectedYear} بعد`
                  : `No salary slips entered for ${selectedMonth} ${selectedYear} yet`}
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {isAr
                  ? 'يمكنك سحب بيانات الموظفين والحضور والانصراف والجزاءات والمصروفات تلقائياً لتعديلها، أو إضافة رواتب الموظفين يدوياً موظفاً بموظف.'
                  : 'Sync from HR attendance & penalties to review and edit, or add salary slips manually employee by employee.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleSyncFromHr}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isAr ? 'مزامنة من الحضور والجزاءات للمراجعة' : 'Generate Draft Slips from HR'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openManualSlipModal()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إدخال راتب موظف يدوياً' : 'Add Manual Slip'}</span>
                </button>
              </div>
            </div>
          ) : viewMode === 'table' ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
              <div className="p-4 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr ? `مسير رواتب ${selectedMonth} ${selectedYear}` : `Payroll Register — ${selectedMonth} ${selectedYear}`}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {isAr
                    ? 'اضغط على أي صف لتعديل الراتب وأيام الحضور والغياب والجزاءات يدوياً، أو اضغط "قسيمة" للطباعة'
                    : 'Click any row to edit attendance, penalties, bonuses or salary amounts manually'}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 px-3 text-center w-10">
                        <input
                          type="checkbox"
                          checked={allFilteredSelected}
                          onChange={toggleSelectAll}
                          className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 cursor-pointer"
                        />
                      </th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الموظف' : 'Employee'}</th>
                      <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الحضور / الغياب / التأخير' : 'Attendance'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الأساسي والبدلات' : 'Base & Allow.'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'إضافي / مكافآت / مصروف' : 'Extras & Claims'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الخصومات والجزاءات' : 'Deductions'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الصافي' : 'Net Pay'}</th>
                      <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الترحيل' : 'Ledger'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {filteredSlips.map(slip => {
                      const isSelected = selectedIds.includes(slip.id);
                      const basePlusAllow =
                        slip.basicSalary + slip.housingAllowance + slip.transportAllowance + slip.otherAllowances;
                      const extras = slip.overtimeAmount + slip.bonusesAmount + slip.expenseReimbursement;
                      const st = slipStatusBadges[slip.status] || slipStatusBadges.draft;

                      return (
                        <tr
                          key={slip.id}
                          onClick={() => openManualSlipModal(slip)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-indigo-50/60 dark:bg-indigo-950/30 hover:bg-indigo-50'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelect(slip.id)}
                              className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-semibold text-slate-900 dark:text-white">{slip.employeeName}</div>
                            <div className="text-[11px] text-slate-400">
                              {slip.position} · {slip.department}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <div className="inline-flex items-center gap-1 font-mono text-[11px]">
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                                {slip.presentDays}{isAr ? 'ح' : 'P'}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300">
                                {slip.absentDays}{isAr ? 'غ' : 'A'}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">
                                {slip.lateMinutes}{isAr ? 'د' : 'm'}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-700 dark:text-slate-300">
                            {formatCurrency(basePlusAllow)}
                          </td>
                          <td className="py-3 px-3 text-end font-mono tabular-nums text-sky-600 dark:text-sky-400">
                            {extras > 0 ? `+${formatCurrency(extras)}` : '—'}
                          </td>
                          <td className="py-3 px-3 text-end font-mono tabular-nums text-rose-600 dark:text-rose-400">
                            -{formatCurrency(slip.totalDeductions)}
                          </td>
                          <td className="py-3 px-3 text-end font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400 text-sm">
                            {formatCurrency(slip.netSalary)}
                          </td>
                          <td className="py-3 px-3 text-center">
                            {slip.postedToAccounting ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold">
                                <CheckCircle2 className="w-3 h-3" />
                                {isAr ? 'مرحّل' : 'Posted'}
                              </span>
                            ) : (
                              <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${st.cls}`}>
                                {isAr ? st.ar : st.en}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSlips.map(slip => {
                const isSelected = selectedIds.includes(slip.id);
                return (
                  <div
                    key={slip.id}
                    onClick={() => openManualSlipModal(slip)}
                    className={`p-5 bg-white dark:bg-slate-900 border rounded-xl space-y-3.5 transition-colors shadow-xs cursor-pointer ${
                      isSelected
                        ? 'border-indigo-500 ring-1 ring-indigo-500/30 bg-indigo-50/20'
                        : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onClick={e => e.stopPropagation()}
                          onChange={() => toggleSelect(slip.id)}
                          className="mt-1 w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 cursor-pointer shrink-0"
                        />
                        <div>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">{slip.employeeName}</h4>
                          <p className="text-xs text-slate-500">{slip.position} • {slip.department}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                        {isAr ? 'حضور:' : 'P:'} {slip.presentDays}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700">
                        {isAr ? 'غياب:' : 'A:'} {slip.absentDays}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700">
                        {isAr ? 'تأخير:' : 'L:'} {slip.lateMinutes}m
                      </span>
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg space-y-1.5 text-xs">
                      <div className="flex justify-between text-slate-600 dark:text-slate-400">
                        <span>{isAr ? 'إجمالي الاستحقاقات:' : 'Gross:'}</span>
                        <span className="font-mono font-medium text-slate-900 dark:text-white">{formatCurrency(slip.grossSalary)}</span>
                      </div>
                      <div className="flex justify-between text-rose-600 dark:text-rose-400">
                        <span>{isAr ? 'إجمالي الاستقطاعات:' : 'Deductions:'}</span>
                        <span className="font-mono font-medium">-{formatCurrency(slip.totalDeductions)}</span>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-700 font-bold text-sm">
                        <span className="text-slate-900 dark:text-white">{isAr ? 'الصافي المستحق:' : 'Net Salary:'}</span>
                        <span className="font-mono text-emerald-600 dark:text-emerald-400">{formatCurrency(slip.netSalary)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Manual Salary Slip Editor Modal */}
      {editingSlip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden my-6">
            <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {isAr
                    ? `إدخال وتعديل قسيمة راتب — ${selectedMonth} ${selectedYear}`
                    : `Manual Salary Slip Editor — ${selectedMonth} ${selectedYear}`}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 font-mono">{editingSlip.slipNumber}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingSlip.employeeId && (
                  <button
                    type="button"
                    onClick={() =>
                      setStatementEmployee({
                        id: editingSlip.employeeId,
                        name: editingSlip.employeeName
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 rounded-lg whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{isAr ? 'كشف حساب الموظف' : 'Statement'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const slipToPrint = upsertSalarySlip(recomputeSlipTotals(editingSlip));
                    setEditingSlip(slipToPrint);
                    setIsNewManualSlip(false);
                    setSlipSaveNotice(isAr ? 'تم حفظ قسيمة الراتب بنجاح' : 'Salary slip saved successfully');
                    setPreviewSlip(slipToPrint);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 rounded-lg"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{isAr ? 'حفظ وطباعة' : 'Save & Print'}</span>
                </button>
                {!isNewManualSlip && (
                  confirmDeleteSlip ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteSalarySlip(editingSlip.id);
                          setConfirmDeleteSlip(false);
                          setEditingSlip(null);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تأكيد الحذف' : 'Confirm'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSlip(false)}
                        className="px-2 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-300 rounded-lg"
                      >
                        {isAr ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSlip(true)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف القسيمة' : 'Delete Slip'}</span>
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setEditingSlip(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveManualSlip} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              {/* Employee & Slip Meta */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الموظف' : 'Employee'}
                  </label>
                  <SelectOrAdd
                    entityType="employee"
                    disabled={!isNewManualSlip}
                    value={editingSlip.employeeId}
                    onChange={handleEmployeeSwitchInModal}
                    options={employees.map(emp => ({
                      value: emp.id,
                      label: `${emp.name} (${emp.department})`
                    }))}
                    placeholder={isAr ? 'اختر أو أضف موظفاً...' : 'Select or add employee...'}
                    fallbackDisplay={editingSlip.employeeName}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'حالة القسيمة' : 'Slip Status'}
                  </label>
                  <select
                    value={editingSlip.status}
                    onChange={e => updateEditingField('status', e.target.value as SalarySlip['status'])}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="draft">{isAr ? 'مسودة للمراجعة' : 'Draft'}</option>
                    <option value="approved">{isAr ? 'معتمدة للصرف' : 'Approved'}</option>
                    <option value="paid">{isAr ? 'تم الصرف' : 'Paid'}</option>
                  </select>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handlePullEmployeeHrIntoModal}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 rounded-lg"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{isAr ? 'جلب من الحضور والجزاءات' : 'Pull HR Data'}</span>
                  </button>
                </div>
              </div>

              {/* Section 1: Attendance Breakdown */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {isAr ? '1. ملخص الحضور والانصراف والغياب للشهر' : '1. Monthly Attendance & Overtime'}
                  </span>
                  <button
                    type="button"
                    onClick={handleApplyRatesFromDays}
                    className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    {isAr ? 'احتساب خصم الغياب والتأخير والإضافي تلقائياً' : 'Auto-calc Absence / Late / Overtime'}
                  </button>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">{isAr ? 'أيام الشهر' : 'Work Days'}</label>
                    <NumericInput
                      min="1"
                      max="31"
                      integerOnly
                      value={editingSlip.workingDaysInMonth}
                      onChange={val => updateEditingField('workingDaysInMonth', val || 30)}
                      className="w-full px-2 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">{isAr ? 'أيام الحضور' : 'Present'}</label>
                    <NumericInput
                      min="0"
                      value={editingSlip.presentDays}
                      onChange={val => updateEditingField('presentDays', val)}
                      className="w-full px-2 py-1.5 text-xs font-mono font-bold text-emerald-700 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">{isAr ? 'أيام الغياب' : 'Absent'}</label>
                    <NumericInput
                      min="0"
                      value={editingSlip.absentDays}
                      onChange={val => updateEditingField('absentDays', val)}
                      className="w-full px-2 py-1.5 text-xs font-mono font-bold text-rose-600 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">{isAr ? 'الإجازات' : 'Leave'}</label>
                    <NumericInput
                      min="0"
                      value={editingSlip.leaveDays}
                      onChange={val => updateEditingField('leaveDays', val)}
                      className="w-full px-2 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">{isAr ? 'التأخير (د)' : 'Late (min)'}</label>
                    <NumericInput
                      min="0"
                      integerOnly
                      value={editingSlip.lateMinutes}
                      onChange={val => updateEditingField('lateMinutes', val)}
                      className="w-full px-2 py-1.5 text-xs font-mono text-amber-600 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">{isAr ? 'ساعات إضافي' : 'OT (hrs)'}</label>
                    <NumericInput
                      min="0"
                      value={editingSlip.overtimeHours}
                      onChange={val => updateEditingField('overtimeHours', val)}
                      className="w-full px-2 py-1.5 text-xs font-mono text-sky-600 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2 & 3: Earnings & Deductions side by side */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Earnings */}
                <div className="p-4 rounded-xl bg-emerald-50/40 dark:bg-emerald-950/15 border border-emerald-200 dark:border-emerald-900/50 space-y-2.5">
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 block">
                    {isAr ? '2. المستحقات والبدلات والمكافآت' : '2. Earnings, Bonuses & Claims'}
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {[
                      { k: 'basicSalary', ar: 'الراتب الأساسي', en: 'Basic Salary' },
                      { k: 'housingAllowance', ar: 'بدل السكن', en: 'Housing' },
                      { k: 'transportAllowance', ar: 'بدل النقل', en: 'Transport' },
                      { k: 'otherAllowances', ar: 'بدلات أخرى', en: 'Other Allow.' },
                      { k: 'overtimeAmount', ar: 'أجر الساعات الإضافية', en: 'Overtime Pay' },
                      { k: 'bonusesAmount', ar: 'المكافآت والحوافز', en: 'Bonuses' },
                      { k: 'expenseReimbursement', ar: 'تعويض مصروفات موظف', en: 'Expense Claims' }
                    ].map(f => (
                      <div key={f.k} className={f.k === 'expenseReimbursement' ? 'col-span-2' : ''}>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-0.5">
                          {isAr ? f.ar : f.en}
                        </label>
                        <NumericInput
                          min="0"
                          value={editingSlip[f.k as keyof SalarySlip] as number}
                          onChange={val =>
                            updateEditingField(f.k as keyof SalarySlip, val as never)
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white tabular-nums"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Deductions */}
                <div className="p-4 rounded-xl bg-rose-50/40 dark:bg-rose-950/15 border border-rose-200 dark:border-rose-900/50 space-y-2.5">
                  <span className="text-xs font-bold text-rose-800 dark:text-rose-300 block">
                    {isAr ? '3. الاستقطاعات والجزاءات والغياب' : '3. Deductions & Penalties'}
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {[
                      { k: 'absenceDeduction', ar: 'خصم الغياب', en: 'Absence Deduction' },
                      { k: 'lateDeduction', ar: 'خصم التأخير', en: 'Lateness Deduction' },
                      { k: 'penaltiesDeduction', ar: 'الجزاءات والسلف', en: 'HR Penalties / Advances' },
                      { k: 'gosiDeduction', ar: 'تأمينات اجتماعية (اختياري)', en: 'GOSI (Optional)' },
                      { k: 'taxDeduction', ar: 'ضريبة كسب عمل', en: 'Income Tax' },
                      { k: 'otherDeductions', ar: 'خصومات أخرى', en: 'Other Deductions' }
                    ].map(f => (
                      <div key={f.k}>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-0.5">
                          {isAr ? f.ar : f.en}
                        </label>
                        <NumericInput
                          min="0"
                          value={editingSlip[f.k as keyof SalarySlip] as number}
                          onChange={val =>
                            updateEditingField(f.k as keyof SalarySlip, val as never)
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-rose-600 dark:text-rose-400 tabular-nums"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Totals Preview Strip */}
              <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/50 text-xs">
                <div>
                  <span className="text-slate-500 block">{isAr ? 'إجمالي المستحقات' : 'Gross Pay'}</span>
                  <span className="font-mono font-bold text-sm text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(editingSlip.grossSalary)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">{isAr ? 'إجمالي الاستقطاعات' : 'Deductions'}</span>
                  <span className="font-mono font-bold text-sm text-rose-600 tabular-nums">
                    -{formatCurrency(editingSlip.totalDeductions)}
                  </span>
                </div>
                <div>
                  <span className="text-indigo-800 dark:text-indigo-300 font-semibold block">
                    {isAr ? 'صافي الراتب المستحق' : 'Net Payable'}
                  </span>
                  <span className="font-mono font-black text-base text-indigo-700 dark:text-indigo-200 tabular-nums">
                    {formatCurrency(editingSlip.netSalary)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'ملاحظات القسيمة' : 'Remarks'}
                </label>
                <input
                  type="text"
                  value={editingSlip.notes || ''}
                  onChange={e => updateEditingField('notes', e.target.value)}
                  placeholder={isAr ? 'ملاحظات إضافية على صرف الراتب أو الخصومات...' : 'Optional remarks...'}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              {slipSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{slipSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingSlip(null)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                >
                  {isAr ? 'حفظ الراتب' : 'Save Salary Slip'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Explicit Post-to-Accounting Confirmation Modal */}
      {isPostModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr ? 'ترحيل مسير الرواتب إلى المحاسبة' : 'Post Payroll to Accounting Ledger'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isAr
                    ? `سيتم ترحيل ${unpostedSlips.length} قسيمة غير مرحلة بإجمالي صافي ${formatCurrency(
                        unpostedSlips.reduce((s, x) => s + x.netSalary, 0)
                      )}`
                    : `Posting ${unpostedSlips.length} unposted slips totaling ${formatCurrency(
                        unpostedSlips.reduce((s, x) => s + x.netSalary, 0)
                      )}`}
                </p>
              </div>
              <button
                onClick={() => setIsPostModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmPostToAccounting} className="p-6 space-y-4">
              <div>
                <SelectOrAdd
                  entityType="account"
                  required
                  label={isAr ? 'حساب مصروف الرواتب والأجور (المدين)' : 'Debit Salaries Expense Account'}
                  value={postDebitAccountId}
                  onChange={setPostDebitAccountId}
                  placeholder={isAr ? 'اختر حساب مصروف الرواتب...' : 'Select debit account...'}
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
                  label={isAr ? 'حساب الصرف / البنك / مستحقات الرواتب (الدائن)' : 'Credit Bank / Cash / Payable Account'}
                  value={postCreditAccountId}
                  onChange={setPostCreditAccountId}
                  placeholder={isAr ? 'اختر حساب الصرف...' : 'Select credit account...'}
                  options={postingAccounts.map(acc => ({
                    value: acc.id,
                    label: `${acc.code} - ${isAr ? acc.nameAr : acc.nameEn || acc.nameAr}`
                  }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'تاريخ القيد المحاسبي' : 'Posting Date'}
                  </label>
                  <input
                    type="date"
                    required
                    value={postDate}
                    onChange={e => setPostDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'مركز التكلفة' : 'Cost Center'}
                  </label>
                  <SelectOrAdd
                    entityType="cost_center"
                    value={postCostCenterId}
                    onChange={setPostCostCenterId}
                    options={costCenters
                      .filter(c => !c.isGroup && c.isActive)
                      .map(c => ({
                        value: c.id,
                        label: `${c.code} - ${isAr ? c.nameAr : c.nameEn || c.nameAr}`
                      }))}
                    placeholder={isAr ? '— عام —' : '— General —'}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'حالة القيد في اليومية' : 'Journal Entry Status'}
                </label>
                <select
                  value={postStatus}
                  onChange={e => setPostStatus(e.target.value as 'submitted' | 'draft')}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  <option value="submitted">{isAr ? 'مرحل ومعتمد مباشرة (Submitted)' : 'Submitted'}</option>
                  <option value="draft">{isAr ? 'مسودة للمراجعة المحاسبية (Draft)' : 'Draft'}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'بيان / شرح القيد' : 'Remarks'}
                </label>
                <input
                  type="text"
                  required
                  value={postRemarks}
                  onChange={e => setPostRemarks(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsPostModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                >
                  {isAr ? 'تأكيد الترحيل وإنشاء القيد' : 'Post Payroll Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Official Payslip Modal */}
      {previewSlip && (
        <DocumentPrintModal
          doc={mapSalarySlipToPrintable(previewSlip, isAr)}
          onClose={() => setPreviewSlip(null)}
          titleAr={`قسيمة راتب شهرية: ${previewSlip.slipNumber}`}
          titleEn={`Monthly Salary Slip: ${previewSlip.slipNumber}`}
          elementId="printable-slip"
        />
      )}
      <PartyStatementModal
        isOpen={Boolean(statementEmployee)}
        partyType="employee"
        partyId={statementEmployee?.id || ''}
        partyName={statementEmployee?.name}
        onClose={() => setStatementEmployee(null)}
      />
    </div>
  );
};
