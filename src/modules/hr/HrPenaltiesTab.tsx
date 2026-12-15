import React, { useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import {
  HrPenaltyReward,
  PenaltyRewardCategory,
  PenaltyRewardType
} from './types';
import { AttachmentItem } from '../../types/erp';
import { getEmployeeDailySalaryRate } from './hrLogic';
import { AttachmentsField } from '../../components/Common/AttachmentsField';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { NumericInput } from '../../components/Common/NumericInput';
import { exportToExcel, getExportRecords, triggerPdfExport, ExportColumn } from '../../utils/exportUtils';
import {
  AlertTriangle,
  Award,
  Plus,
  Search,
  Trash2,
  X,
  CheckCircle2
} from 'lucide-react';

export const HrPenaltiesTab: React.FC = () => {
  const {
    employees,
    hrCategories,
    getHrCategoryLabel,
    hrPenaltiesRewards,
    addHrPenaltyReward,
    updateHrPenaltyReward,
    deleteHrPenaltyReward,
    settings,
    formatCurrency,
    language
  } = useErp();

  const isAr = language === 'ar';
  const todayIso = new Date().toISOString().split('T')[0];
  const currentMonth = todayIso.slice(0, 7);

  const [filterMonth, setFilterMonth] = useState(currentMonth);
  const [filterType, setFilterType] = useState<'all' | PenaltyRewardType>('all');
  const [filterEmployeeId, setFilterEmployeeId] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<HrPenaltyReward | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');

  const [referenceNumber, setReferenceNumber] = useState('');
  const [date, setDate] = useState(todayIso);
  const [month, setMonth] = useState(currentMonth);
  const [employeeId, setEmployeeId] = useState('');
  const [recordType, setRecordType] = useState<PenaltyRewardType>('penalty');
  const [category, setCategory] = useState<PenaltyRewardCategory>('lateness');
  const [calculationMode, setCalculationMode] = useState<'fixed' | 'days'>('fixed');
  const [daysCount, setDaysCount] = useState(1);
  const [amount, setAmount] = useState(0);
  const [reason, setReason] = useState('');
  const [status, setStatus] = useState<'pending' | 'approved' | 'cancelled'>('approved');
  const [notes, setNotes] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);

  const filtered = useMemo(() => {
    return hrPenaltiesRewards
      .filter(item => {
        if (filterMonth && item.month !== filterMonth) return false;
        if (filterType !== 'all' && item.recordType !== filterType) return false;
        if (filterEmployeeId !== 'all' && item.employeeId !== filterEmployeeId) return false;
        if (searchTerm.trim()) {
          const q = searchTerm.toLowerCase();
          if (
            !item.employeeName.toLowerCase().includes(q) &&
            !item.reason.toLowerCase().includes(q) &&
            !item.referenceNumber.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [hrPenaltiesRewards, filterMonth, filterType, filterEmployeeId, searchTerm]);

  const totals = useMemo(() => {
    const approved = filtered.filter(i => i.status === 'approved');
    return {
      penalties: approved.filter(i => i.recordType === 'penalty').reduce((s, i) => s + i.amount, 0),
      bonuses: approved.filter(i => i.recordType === 'bonus').reduce((s, i) => s + i.amount, 0),
      count: filtered.length
    };
  }, [filtered]);

  const openAddModal = (defaultType: PenaltyRewardType = 'penalty') => {
    const emp = employees[0];
    const defaultCat =
      hrCategories.find(c => c.scope === defaultType && c.isActive)?.id ||
      (defaultType === 'bonus' ? 'performance' : 'lateness');
    setEditingItem(null);
    setConfirmDelete(false);
    setSaveNotice('');
    setReferenceNumber(
      `${defaultType === 'bonus' ? 'BON' : 'PEN'}-2026-${(hrPenaltiesRewards.length + 1).toString().padStart(3, '0')}`
    );
    setDate(todayIso);
    setMonth(filterMonth || currentMonth);
    setEmployeeId(emp?.id || '');
    setRecordType(defaultType);
    setCategory(defaultCat);
    setCalculationMode('fixed');
    setDaysCount(1);
    setAmount(defaultType === 'bonus' ? 500 : 200);
    setReason('');
    setStatus('approved');
    setNotes('');
    setAttachments([]);
    setIsModalOpen(true);
  };

  const openEditModal = (item: HrPenaltyReward) => {
    setEditingItem(item);
    setConfirmDelete(false);
    setSaveNotice('');
    setReferenceNumber(item.referenceNumber);
    setDate(item.date);
    setMonth(item.month);
    setEmployeeId(item.employeeId);
    setRecordType(item.recordType);
    setCategory(item.category);
    setCalculationMode(item.calculationMode);
    setDaysCount(item.daysCount || 1);
    setAmount(item.amount);
    setReason(item.reason);
    setStatus(item.status);
    setNotes(item.notes || '');
    setAttachments(item.attachments || []);
    setIsModalOpen(true);
  };

  const recalcDaysAmount = (empId: string, days: number) => {
    const emp = employees.find(e => e.id === empId);
    const daily = getEmployeeDailySalaryRate(emp, 30);
    setAmount(Math.round(daily * days));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find(em => em.id === employeeId);
    if (!emp || !reason.trim()) return;

    const payload = {
      referenceNumber: referenceNumber.trim() || `HR-${Date.now().toString().slice(-4)}`,
      date,
      month,
      employeeId: emp.id,
      employeeName: emp.name,
      department: emp.department,
      recordType,
      category,
      calculationMode,
      daysCount: calculationMode === 'days' ? daysCount : undefined,
      amount: Math.max(0, amount),
      reason: reason.trim(),
      status,
      notes: notes.trim() || undefined,
      attachments
    };

    if (editingItem) {
      updateHrPenaltyReward(editingItem.id, payload);
      setEditingItem({ ...editingItem, ...payload });
    } else {
      const created = addHrPenaltyReward(payload);
      setEditingItem(created);
      setReferenceNumber(created.referenceNumber);
    }
    setSaveNotice(isAr ? 'تم حفظ السجل بنجاح' : 'Record saved successfully');
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const visibleSelectedCount = filtered.filter(i => selectedIds.has(i.id)).length;
  const allVisibleSelected = filtered.length > 0 && visibleSelectedCount === filtered.length;

  const exportCols: ExportColumn[] = [
    { header: isAr ? 'المرجع' : 'Ref #', key: 'referenceNumber' },
    { header: isAr ? 'التاريخ' : 'Date', key: 'date' },
    { header: isAr ? 'شهر الراتب' : 'Payroll Month', key: 'month' },
    { header: isAr ? 'الموظف' : 'Employee', key: 'employeeName' },
    { header: isAr ? 'النوع' : 'Type', key: 'typeLabel' },
    { header: isAr ? 'التصنيف' : 'Category', key: 'categoryLabel' },
    { header: isAr ? 'المبلغ' : 'Amount', key: 'amount' },
    { header: isAr ? 'السبب' : 'Reason', key: 'reason' }
  ];

  const getExportRows = () =>
    getExportRecords(filtered, selectedIds).map(i => ({
      referenceNumber: i.referenceNumber,
      date: i.date,
      month: i.month,
      employeeName: i.employeeName,
      typeLabel: i.recordType === 'penalty' ? (isAr ? 'جزاء / خصم' : 'Penalty') : (isAr ? 'مكافأة' : 'Bonus'),
      categoryLabel: getHrCategoryLabel(i.category, isAr),
      amount: i.amount,
      reason: i.reason
    }));

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
          <div className="relative flex-1 max-w-xs">
            <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder={isAr ? 'بحث بالموظف أو السبب...' : 'Search employee or reason...'}
              className={`w-full py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white ${
                isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
              }`}
            />
          </div>

          <input
            type="month"
            value={filterMonth}
            onChange={e => setFilterMonth(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
          />

          <SelectOrAdd
            entityType="employee"
            hideQuickAdd
            value={filterEmployeeId}
            onChange={setFilterEmployeeId}
            allowAllOption={{ value: 'all', label: isAr ? 'كل الموظفين' : 'All Staff' }}
            placeholder={isAr ? 'كل الموظفين' : 'All Staff'}
            className="min-w-[170px]"
            options={employees.map(emp => ({
              value: emp.id,
              label: `${emp.employeeCode ? `${emp.employeeCode} - ` : ''}${emp.name}`
            }))}
          />

          <select
            value={filterType}
            onChange={e => setFilterType(e.target.value as 'all' | PenaltyRewardType)}
            className="px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
          >
            <option value="all">{isAr ? 'الكل (جزاءات ومكافآت)' : 'All Types'}</option>
            <option value="penalty">{isAr ? 'الجزاءات والخصومات فقط' : 'Penalties Only'}</option>
            <option value="bonus">{isAr ? 'المكافآت والإضافي فقط' : 'Bonuses Only'}</option>
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openAddModal('bonus')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 border border-emerald-200 dark:border-emerald-800 rounded-lg transition-colors"
          >
            <Award className="w-4 h-4" />
            <span>{isAr ? 'إضافة مكافأة' : 'Add Bonus'}</span>
          </button>
          <button
            type="button"
            onClick={() => openAddModal('penalty')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'تسجيل جزاء / خصم' : 'Add Penalty'}</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-slate-500 block">{isAr ? 'إجمالي الجزاءات المعتمدة للشهر' : 'Approved Penalties'}</span>
            <span className="text-lg font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-0.5 block">
              -{formatCurrency(totals.penalties)}
            </span>
          </div>
          <AlertTriangle className="w-5 h-5 text-rose-500" />
        </div>
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-slate-500 block">{isAr ? 'إجمالي المكافآت المعتمدة للشهر' : 'Approved Bonuses'}</span>
            <span className="text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5 block">
              +{formatCurrency(totals.bonuses)}
            </span>
          </div>
          <Award className="w-5 h-5 text-emerald-500" />
        </div>
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <span className="text-slate-500 block">{isAr ? 'عدد القرارات المسجلة' : 'Total Records'}</span>
          <span className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5 block">
            {totals.count}
          </span>
        </div>
      </div>

      <SelectionExportBar
        totalCount={filtered.length}
        selectedCount={visibleSelectedCount}
        onToggleSelectAll={() => {
          if (allVisibleSelected) setSelectedIds(new Set());
          else setSelectedIds(new Set(filtered.map(i => i.id)));
        }}
        onClearSelection={() => setSelectedIds(new Set())}
        onExportExcel={() =>
          exportToExcel({
            fileName: `Penalties_Bonuses_${filterMonth}`,
            sheetName: isAr ? 'الجزاءات والمكافآت' : 'Penalties',
            columns: exportCols,
            rows: getExportRows(),
            isAr
          })
        }
        onExportPdf={() =>
          triggerPdfExport({
            title: isAr ? `سجل الجزاءات والمكافآت (${filterMonth})` : `Penalties & Bonuses (${filterMonth})`,
            companyName: settings.name,
            companyNameEn: settings.nameEn,
            taxNumber: settings.taxNumber,
            isAr,
            columns: exportCols,
            rows: getExportRows()
          })
        }
        onDeleteSelected={() => {
          filtered.filter(i => selectedIds.has(i.id)).forEach(i => deleteHrPenaltyReward(i.id));
          setSelectedIds(new Set());
        }}
        isAr={isAr}
      />

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
              <tr>
                <th className="py-2.5 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={() => {
                      if (allVisibleSelected) setSelectedIds(new Set());
                      else setSelectedIds(new Set(filtered.map(i => i.id)));
                    }}
                    className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 cursor-pointer"
                  />
                </th>
                <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'المرجع' : 'Ref'}</th>
                <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'التاريخ' : 'Date'}</th>
                <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'الموظف' : 'Employee'}</th>
                <th className="py-2.5 px-4 text-center font-semibold">{isAr ? 'النوع' : 'Type'}</th>
                <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'التصنيف والسبب' : 'Reason'}</th>
                <th className="py-2.5 px-4 text-end font-semibold">{isAr ? 'القيمة' : 'Amount'}</th>
                <th className="py-2.5 px-4 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filtered.map(item => (
                <tr
                  key={item.id}
                  onClick={() => openEditModal(item)}
                  className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selectedIds.has(item.id)}
                      onChange={() => toggleSelect(item.id)}
                      className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 cursor-pointer"
                    />
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                    {item.referenceNumber}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {item.date}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                    <div>{item.employeeName}</div>
                    <div className="text-[10px] text-slate-400 font-normal">{item.department}</div>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        item.recordType === 'penalty'
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {item.recordType === 'penalty'
                        ? isAr ? 'جزاء / خصم' : 'Penalty'
                        : isAr ? 'مكافأة' : 'Bonus'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">
                      {getHrCategoryLabel(item.category, isAr)}
                      {item.calculationMode === 'days' && item.daysCount
                        ? ` (${item.daysCount} ${isAr ? 'يوم' : 'days'})`
                        : ''}
                    </div>
                    <div className="text-[11px] text-slate-500 line-clamp-1">{item.reason}</div>
                  </td>
                  <td
                    className={`py-3 px-4 text-end font-mono font-bold tabular-nums ${
                      item.recordType === 'penalty'
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {item.recordType === 'penalty' ? '-' : '+'}
                    {formatCurrency(item.amount)}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        item.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : item.status === 'pending'
                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {item.status === 'approved'
                        ? isAr ? 'معتمد للراتب' : 'Approved'
                        : item.status === 'pending'
                        ? isAr ? 'قيد المراجعة' : 'Pending'
                        : isAr ? 'ملغى' : 'Cancelled'}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    {isAr ? 'لا توجد جزاءات أو مكافآت مسجلة لهذا الشهر' : 'No penalties or bonuses found'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD / EDIT PENALTY MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-xl max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingItem
                  ? isAr ? `تعديل ${editingItem.referenceNumber}` : `Edit ${editingItem.referenceNumber}`
                  : recordType === 'penalty'
                  ? isAr ? 'تسجيل جزاء أو خصم إداري' : 'Record Penalty / Deduction'
                  : isAr ? 'تسجيل مكافأة أو إضافي' : 'Record Bonus / Reward'}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingItem && (
                  !confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteHrPenaltyReward(editingItem.id);
                          setIsModalOpen(false);
                        }}
                        className="px-2.5 py-1 text-xs bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg"
                      >
                        {isAr ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'النوع' : 'Type'}
                  </label>
                  <select
                    value={recordType}
                    onChange={e => {
                      const nextType = e.target.value as PenaltyRewardType;
                      setRecordType(nextType);
                      const stillValid = hrCategories.some(c => c.id === category && c.scope === nextType);
                      if (!stillValid) {
                        const firstCat = hrCategories.find(c => c.scope === nextType && c.isActive);
                        setCategory(firstCat?.id || (nextType === 'bonus' ? 'performance' : 'lateness'));
                      }
                    }}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="penalty">{isAr ? 'جزاء / خصم' : 'Penalty'}</option>
                    <option value="bonus">{isAr ? 'مكافأة / إضافي' : 'Bonus'}</option>
                  </select>
                </div>
                <div className="hidden">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'المرجع' : 'Ref #'}
                  </label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={referenceNumber}
                    title={isAr ? 'رقم المرجع ثابت ولا يمكن تعديله' : 'Reference number is fixed and cannot be modified'}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الحالة' : 'Status'}
                  </label>
                  <select
                    value={status}
                    onChange={e => setStatus(e.target.value as 'pending' | 'approved' | 'cancelled')}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="approved">{isAr ? 'معتمد (يدرج بالراتب)' : 'Approved'}</option>
                    <option value="pending">{isAr ? 'قيد المراجعة' : 'Pending'}</option>
                    <option value="cancelled">{isAr ? 'ملغى' : 'Cancelled'}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الموظف' : 'Employee'} *
                  </label>
                  <SelectOrAdd
                    entityType="employee"
                    required
                    value={employeeId}
                    onChange={nextId => {
                      setEmployeeId(nextId);
                      if (calculationMode === 'days') recalcDaysAmount(nextId, daysCount);
                    }}
                    options={employees.map(emp => ({
                      value: emp.id,
                      label: `${emp.name} (${emp.department})`
                    }))}
                    placeholder={isAr ? 'اختر أو أضف موظفاً...' : 'Select or add employee...'}
                    fallbackDisplay={editingItem?.employeeName}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'التصنيف' : 'Category'}
                  </label>
                  <SelectOrAdd
                    entityType="hr_category"
                    defaultCategoryScope={recordType}
                    value={category}
                    onChange={nextCat => setCategory(nextCat as PenaltyRewardCategory)}
                    options={hrCategories
                      .filter(c => c.isActive && c.scope === recordType)
                      .map(c => ({
                        value: c.id,
                        label: isAr ? c.nameAr : c.nameEn || c.nameAr
                      }))}
                    placeholder={isAr ? 'اختر أو أضف تصنيفاً...' : 'Select or add category...'}
                    fallbackDisplay={getHrCategoryLabel(category, isAr)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'تاريخ الواقعة' : 'Date'} *
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={e => {
                      setDate(e.target.value);
                      if (e.target.value) setMonth(e.target.value.slice(0, 7));
                    }}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'تطبق في مسير شهر' : 'Payroll Month'} *
                  </label>
                  <input
                    type="month"
                    required
                    value={month}
                    onChange={e => setMonth(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'طريقة الاحتساب' : 'Calculation'}
                  </label>
                  <select
                    value={calculationMode}
                    onChange={e => {
                      const mode = e.target.value as 'fixed' | 'days';
                      setCalculationMode(mode);
                      if (mode === 'days') recalcDaysAmount(employeeId, daysCount);
                    }}
                    className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="fixed">{isAr ? 'مبلغ ثابت' : 'Fixed Amount'}</option>
                    <option value="days">{isAr ? 'بعدد الأيام' : 'By Days'}</option>
                  </select>
                </div>
                {calculationMode === 'days' && (
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'عدد الأيام' : 'Days'}
                    </label>
                    <NumericInput
                      min={0.25}
                      value={daysCount}
                      onChange={d => {
                        setDaysCount(d);
                        recalcDaysAmount(employeeId, d);
                      }}
                      className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                )}
                <div className={calculationMode === 'days' ? '' : 'col-span-2'}>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'القيمة النهائية' : 'Amount'} *
                  </label>
                  <NumericInput
                    required
                    min={0}
                    value={amount}
                    onChange={setAmount}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold text-slate-900 dark:text-white tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'السبب والبيان الإداري' : 'Reason'} *
                </label>
                <textarea
                  rows={2}
                  required
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  placeholder={isAr ? 'تفاصيل المخالفة أو مبرر المكافأة...' : 'Details...'}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <AttachmentsField attachments={attachments} onChange={setAttachments} compact />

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
                  className="px-3 py-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold"
                >
                  {isAr ? 'حفظ' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
