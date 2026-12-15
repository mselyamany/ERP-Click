import React, { useMemo, useState } from 'react';
import {
  Target,
  Plus,
  Search,
  Trash2,
  FolderTree,
  CheckCircle2,
  XCircle,
  X,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  Wallet,
  Building2
} from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { CostCenter } from '../../types/erp';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { NumericInput } from '../../components/Common/NumericInput';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';

export const CostCentersTab: React.FC = () => {
  const {
    costCenters,
    addCostCenter,
    updateCostCenter,
    deleteCostCenter,
    invoices,
    purchaseInvoices,
    paymentEntries,
    journalEntries,
    employees,
    projects,
    settings,
    formatCurrency,
    language
  } = useErp();

  const isAr = language === 'ar';
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'group' | 'leaf'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCC, setEditingCC] = useState<CostCenter | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [confirmDeleteInModal, setConfirmDeleteInModal] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [code, setCode] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [parentId, setParentId] = useState('');
  const [isGroup, setIsGroup] = useState(false);
  const [managerName, setManagerName] = useState('');
  const [budget, setBudget] = useState<number>(50000);
  const [isActive, setIsActive] = useState(true);
  const [notes, setNotes] = useState('');

  // Compute live financial attribution per cost center
  const metricsByCC = useMemo(() => {
    const map: Record<
      string,
      {
        revenue: number;
        expenses: number;
        net: number;
        projectsCount: number;
        employeesCount: number;
      }
    > = {};

    costCenters.forEach(cc => {
      map[cc.id] = { revenue: 0, expenses: 0, net: 0, projectsCount: 0, employeesCount: 0 };
    });

    invoices
      .filter(inv => inv.type === 'invoice' && inv.status !== 'cancelled' && inv.costCenterId)
      .forEach(inv => {
        const entry = map[inv.costCenterId!];
        if (entry) entry.revenue += inv.grandTotal;
      });

    purchaseInvoices
      .filter(b => b.status !== 'cancelled' && b.costCenterId)
      .forEach(b => {
        const entry = map[b.costCenterId!];
        if (entry) entry.expenses += b.grandTotal;
      });

    paymentEntries
      .filter(p => p.status !== 'draft' && p.status !== 'cancelled' && p.costCenterId)
      .forEach(p => {
        const entry = map[p.costCenterId!];
        if (!entry) return;
        if (p.type === 'pay' && p.partyType !== 'supplier') {
          entry.expenses += p.amount;
        }
      });

    journalEntries
      .filter(j => j.status === 'submitted')
      .forEach(j => {
        j.lines.forEach(line => {
          if (line.costCenterId && map[line.costCenterId]) {
            const codePrefix = line.accountCode?.charAt(0);
            if (codePrefix === '4') {
              map[line.costCenterId].revenue += line.credit - line.debit;
            } else if (codePrefix === '5') {
              map[line.costCenterId].expenses += line.debit - line.credit;
            }
          }
        });
      });

    projects.forEach(p => {
      if (p.costCenterId && map[p.costCenterId]) {
        map[p.costCenterId].projectsCount += 1;
      }
    });

    employees.forEach(e => {
      if (e.costCenterId && map[e.costCenterId]) {
        map[e.costCenterId].employeesCount += 1;
      }
    });

    // Aggregate child metrics into parent groups
    const getAggregated = (id: string): { revenue: number; expenses: number } => {
      const direct = map[id] || { revenue: 0, expenses: 0 };
      const children = costCenters.filter(c => c.parentId === id);
      return children.reduce(
        (acc, child) => {
          const childAgg = getAggregated(child.id);
          return {
            revenue: acc.revenue + childAgg.revenue,
            expenses: acc.expenses + childAgg.expenses
          };
        },
        { revenue: direct.revenue, expenses: direct.expenses }
      );
    };

    costCenters.forEach(cc => {
      if (cc.isGroup) {
        const agg = getAggregated(cc.id);
        map[cc.id].revenue = agg.revenue;
        map[cc.id].expenses = agg.expenses;
      }
      map[cc.id].net = map[cc.id].revenue - map[cc.id].expenses;
    });

    return map;
  }, [costCenters, invoices, purchaseInvoices, paymentEntries, journalEntries, projects, employees]);

  const leafCenters = costCenters.filter(cc => !cc.isGroup);
  const groupCenters = costCenters.filter(cc => cc.isGroup);
  const totalBudget = leafCenters.reduce((s, c) => s + (c.budget || 0), 0);
  const totalRevenue = leafCenters.reduce((s, c) => s + (metricsByCC[c.id]?.revenue || 0), 0);
  const totalExpenses = leafCenters.reduce((s, c) => s + (metricsByCC[c.id]?.expenses || 0), 0);

  const filteredCenters = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return costCenters
      .filter(cc => {
        if (filterType === 'group' && !cc.isGroup) return false;
        if (filterType === 'leaf' && cc.isGroup) return false;
        if (!q) return true;
        return (
          cc.code.toLowerCase().includes(q) ||
          cc.nameAr.toLowerCase().includes(q) ||
          (cc.nameEn || '').toLowerCase().includes(q) ||
          (cc.managerName || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [costCenters, filterType, searchTerm]);

  const openAddModal = () => {
    setEditingCC(null);
    setConfirmDeleteInModal(false);
    setModalError(null);
    setSaveNotice(null);
    setCode(`CC-${(costCenters.length + 1) * 10 + 100}`);
    setNameAr('');
    setNameEn('');
    setParentId(groupCenters[0]?.id || '');
    setIsGroup(false);
    setManagerName('');
    setBudget(50000);
    setIsActive(true);
    setNotes('');
    setErrorBanner(null);
    setModalOpen(true);
  };

  const openEditModal = (cc: CostCenter) => {
    setEditingCC(cc);
    setConfirmDeleteInModal(false);
    setModalError(null);
    setSaveNotice(null);
    setCode(cc.code);
    setNameAr(cc.nameAr);
    setNameEn(cc.nameEn || '');
    setParentId(cc.parentId || '');
    setIsGroup(cc.isGroup);
    setManagerName(cc.managerName || '');
    setBudget(cc.budget || 0);
    setIsActive(cc.isActive);
    setNotes(cc.notes || '');
    setErrorBanner(null);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !nameAr.trim()) return;

    const payload = {
      code: code.trim(),
      nameAr: nameAr.trim(),
      nameEn: nameEn.trim() || '',
      parentId: parentId || undefined,
      isGroup,
      managerName: managerName.trim() || undefined,
      budget: Number(budget) || 0,
      isActive,
      notes: notes.trim() || undefined
    };

    if (editingCC) {
      updateCostCenter(editingCC.id, payload);
      setEditingCC({ ...editingCC, ...payload });
    } else {
      const created = addCostCenter(payload);
      setEditingCC(created);
      setCode(created.code);
    }
    setSaveNotice(language === 'ar' ? 'تم الحفظ بنجاح' : 'Saved successfully');
    setTimeout(() => setSaveNotice(null), 3500);
  };

  const getParentName = (pId?: string) => {
    if (!pId) return '—';
    const parent = costCenters.find(c => c.id === pId);
    if (!parent) return '—';
    return `${parent.code} - ${isAr ? parent.nameAr : parent.nameEn || parent.nameAr}`;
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
    const allSelected = filteredCenters.length > 0 && filteredCenters.every(c => selectedIds.has(c.id));
    setSelectedIds(allSelected ? new Set() : new Set(filteredCenters.map(c => c.id)));
  };

  const handleDeleteSelected = () => {
    setErrorBanner(null);
    const deletedIds = new Set<string>();
    let hasBlocked = false;
    filteredCenters.forEach(cc => {
      if (!selectedIds.has(cc.id)) return;
      const ok = deleteCostCenter(cc.id);
      if (ok) deletedIds.add(cc.id);
      else hasBlocked = true;
    });
    if (deletedIds.size > 0) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        deletedIds.forEach(id => next.delete(id));
        return next;
      });
    }
    if (hasBlocked) {
      setErrorBanner(
        language === 'ar'
          ? 'تعذر حذف بعض مراكز التكلفة المحددة لأنها تحتوي على مراكز فرعية مرتبطة بها.'
          : 'Some selected cost centers could not be deleted because they have child cost centers.'
      );
    }
  };

  const handleExport = (format: 'excel' | 'pdf') => {
    const target = getExportRecords(filteredCenters, selectedIds);
    const columns = [
      { header: isAr ? 'الرمز' : 'Code', key: 'code' },
      { header: isAr ? 'مركز التكلفة' : 'Cost Center', key: 'name' },
      { header: isAr ? 'يتبع لـ' : 'Parent', key: 'parent' },
      { header: isAr ? 'المسؤول' : 'Manager', key: 'manager' },
      { header: isAr ? 'الميزانية' : 'Budget', key: 'budget' },
      { header: isAr ? 'الإيرادات' : 'Revenue', key: 'revenue' },
      { header: isAr ? 'المصروفات' : 'Expenses', key: 'expenses' },
      { header: isAr ? 'الحالة' : 'Status', key: 'status' }
    ];
    const rows = target.map(cc => {
      const m = metricsByCC[cc.id] || { revenue: 0, expenses: 0, net: 0 };
      const b = cc.budget || 0;
      return {
        code: cc.code,
        name: isAr ? cc.nameAr : cc.nameEn || cc.nameAr,
        parent: getParentName(cc.parentId),
        manager: cc.managerName || '—',
        budget: format === 'pdf' ? formatCurrency(b) : b,
        revenue: format === 'pdf' ? formatCurrency(m.revenue) : m.revenue,
        expenses: format === 'pdf' ? formatCurrency(m.expenses) : m.expenses,
        status: cc.isActive ? (isAr ? 'نشط' : 'Active') : isAr ? 'موقوف' : 'Inactive'
      };
    });
    if (format === 'excel') {
      exportToExcel({
        fileName: isAr ? 'مراكز_التكلفة' : 'cost_centers',
        sheetName: isAr ? 'مراكز التكلفة' : 'Cost Centers',
        columns,
        rows,
        isAr
      });
    } else {
      triggerPdfExport({
        title: isAr ? 'تقرير مراكز التكلفة' : 'Cost Centers Report',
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
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-center shrink-0">
            <Target className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
              {language === 'ar' ? 'إدارة مراكز التكلفة والربحية' : 'Cost Centers Management'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {language === 'ar'
                ? 'توزيع الإيرادات والمصروفات والميزانيات التقديرية حسب الأقسام والمشاريع ومراقبة الأداء الفعلي.'
                : 'Allocate revenues, expenses, and budgets across departments and projects.'}
            </p>
          </div>
        </div>
        <button
          onClick={openAddModal}
          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{language === 'ar' ? 'إضافة مركز تكلفة' : 'Add Cost Center'}</span>
        </button>
      </div>

      {errorBanner && (
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorBanner}</span>
          </div>
          <button onClick={() => setErrorBanner(null)} className="p-1 hover:bg-rose-100 dark:hover:bg-rose-900 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-semibold">
            <span>{language === 'ar' ? 'إجمالي مراكز التكلفة' : 'Total Cost Centers'}</span>
            <FolderTree className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono tabular-nums text-slate-900 dark:text-white">
              {costCenters.length}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              ({leafCenters.length} {language === 'ar' ? 'فرعي' : 'leaf'} / {groupCenters.length} {language === 'ar' ? 'تجميعي' : 'group'})
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-semibold">
            <span>{language === 'ar' ? 'الميزانيات المعتمدة' : 'Allocated Budgets'}</span>
            <Wallet className="w-4 h-4 text-sky-500" />
          </div>
          <div className="mt-2 text-2xl font-black font-mono tabular-nums text-slate-900 dark:text-white">
            {formatCurrency(totalBudget)}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-semibold">
            <span>{language === 'ar' ? 'إيرادات المراكز الموزعة' : 'Attributed Revenues'}</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatCurrency(totalRevenue)}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-semibold">
            <span>{language === 'ar' ? 'مصروفات المراكز الفعلية' : 'Attributed Expenses'}</span>
            <TrendingDown className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-2 text-2xl font-black font-mono tabular-nums text-rose-600 dark:text-rose-400">
            {formatCurrency(totalExpenses)}
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 right-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder={language === 'ar' ? 'بحث بالرمز، اسم المركز، أو المسؤول...' : 'Search by code, name, or manager...'}
            className="w-full pr-9 pl-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
          {(['all', 'leaf', 'group'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilterType(f)}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition whitespace-nowrap ${
                filterType === f
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {f === 'all'
                ? language === 'ar'
                  ? 'الكل'
                  : 'All'
                : f === 'leaf'
                ? language === 'ar'
                  ? 'مراكز تنفيذية'
                  : 'Leaf Centers'
                : language === 'ar'
                ? 'مجموعات رئيسية'
                : 'Groups'}
            </button>
          ))}
        </div>
      </div>

      <SelectionExportBar
        totalCount={filteredCenters.length}
        selectedCount={selectedIds.size}
        onToggleSelectAll={toggleSelectAll}
        onClearSelection={() => setSelectedIds(new Set())}
        onExportExcel={() => handleExport('excel')}
        onExportPdf={() => handleExport('pdf')}
        onDeleteSelected={handleDeleteSelected}
        isAr={isAr}
      />

      {/* Cost Centers Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase">
                <th className="py-3 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={filteredCenters.length > 0 && filteredCenters.every(c => selectedIds.has(c.id))}
                    onChange={toggleSelectAll}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-4">{language === 'ar' ? 'الرمز' : 'Code'}</th>
                <th className="py-3 px-4">{language === 'ar' ? 'مركز التكلفة' : 'Cost Center'}</th>
                <th className="py-3 px-4">{language === 'ar' ? 'يتبع لـ' : 'Parent'}</th>
                <th className="py-3 px-4">{language === 'ar' ? 'المسؤول' : 'Manager'}</th>
                <th className="py-3 px-4">{language === 'ar' ? 'الميزانية' : 'Budget'}</th>
                <th className="py-3 px-4">{language === 'ar' ? 'الإيرادات' : 'Revenue'}</th>
                <th className="py-3 px-4">{language === 'ar' ? 'المصروفات' : 'Expenses'}</th>
                <th className="py-3 px-4">{language === 'ar' ? 'الاستهلاك' : 'Usage'}</th>
                <th className="py-3 px-4">{language === 'ar' ? 'الحالة' : 'Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filteredCenters.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400 text-sm">
                    {language === 'ar' ? 'لا توجد مراكز تكلفة مطابقة للبحث' : 'No matching cost centers found'}
                  </td>
                </tr>
              ) : (
                filteredCenters.map(cc => {
                  const m = metricsByCC[cc.id] || {
                    revenue: 0,
                    expenses: 0,
                    net: 0,
                    projectsCount: 0,
                    employeesCount: 0
                  };
                  const budgetAmount = cc.budget || 0;
                  const usagePct = budgetAmount > 0 ? Math.min(100, Math.round((m.expenses / budgetAmount) * 100)) : 0;
                  const isOverBudget = budgetAmount > 0 && m.expenses > budgetAmount;
                  const isSelected = selectedIds.has(cc.id);

                  return (
                    <tr
                      key={cc.id}
                      onClick={() => openEditModal(cc)}
                      className={`cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition ${
                        isSelected
                          ? 'bg-indigo-50/40 dark:bg-indigo-950/25'
                          : cc.isGroup
                          ? 'bg-indigo-50/20 dark:bg-indigo-950/10'
                          : ''
                      }`}
                    >
                      <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(cc.id)}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-4 font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                        {cc.code}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          {cc.isGroup ? (
                            <FolderTree className="w-4 h-4 text-indigo-500 shrink-0" />
                          ) : (
                            <Target className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                              <span>{language === 'ar' ? cc.nameAr : cc.nameEn || cc.nameAr}</span>
                              {cc.isGroup && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300">
                                  {language === 'ar' ? 'مجموعة' : 'Group'}
                                </span>
                              )}
                            </div>
                            {(m.projectsCount > 0 || m.employeesCount > 0) && (
                              <div className="text-[11px] text-slate-400 mt-0.5">
                                {m.projectsCount > 0 && `${m.projectsCount} ${language === 'ar' ? 'مشاريع' : 'projects'}`}
                                {m.projectsCount > 0 && m.employeesCount > 0 && ' • '}
                                {m.employeesCount > 0 && `${m.employeesCount} ${language === 'ar' ? 'موظفين' : 'staff'}`}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">
                        {getParentName(cc.parentId)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300">
                        {cc.managerName || '—'}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {formatCurrency(budgetAmount)}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        {formatCurrency(m.revenue)}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs font-bold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                        {formatCurrency(m.expenses)}
                      </td>
                      <td className="py-3 px-4 min-w-[120px]">
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span
                            className={`font-mono tabular-nums font-bold ${
                              isOverBudget
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {budgetAmount > 0 ? `${Math.round((m.expenses / budgetAmount) * 100)}%` : '—'}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              isOverBudget
                                ? 'bg-rose-500'
                                : usagePct > 75
                                ? 'bg-amber-500'
                                : 'bg-indigo-500'
                            }`}
                            style={{ width: `${usagePct}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                            cc.isActive
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {cc.isActive ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <XCircle className="w-3 h-3" />
                          )}
                          <span>
                            {cc.isActive
                              ? language === 'ar'
                                ? 'نشط'
                                : 'Active'
                              : language === 'ar'
                              ? 'موقوف'
                              : 'Inactive'}
                          </span>
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                </div>
                <h3 className="text-base font-black text-slate-900 dark:text-white truncate">
                  {editingCC
                    ? language === 'ar'
                      ? 'تعديل مركز التكلفة'
                      : 'Edit Cost Center'
                    : language === 'ar'
                    ? 'إضافة مركز تكلفة جديد'
                    : 'Add New Cost Center'}
                </h3>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {editingCC && (
                  !confirmDeleteInModal ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteInModal(true)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold transition whitespace-nowrap"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>{language === 'ar' ? 'حذف المركز' : 'Delete'}</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const ok = deleteCostCenter(editingCC.id);
                          if (!ok) {
                            setModalError(
                              language === 'ar'
                                ? `لا يمكن حذف مركز التكلفة "${editingCC.nameAr}" لأنه يحتوي على مراكز فرعية مرتبطة به.`
                                : `Cannot delete "${editingCC.nameEn || editingCC.nameAr}" because it has child cost centers.`
                            );
                            setConfirmDeleteInModal(false);
                            return;
                          }
                          setSelectedIds(prev => {
                            const next = new Set(prev);
                            next.delete(editingCC.id);
                            return next;
                          });
                          setModalOpen(false);
                          setEditingCC(null);
                          setConfirmDeleteInModal(false);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition whitespace-nowrap"
                      >
                        {language === 'ar' ? 'تأكيد الحذف' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteInModal(false)}
                        className="px-2 py-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium"
                      >
                        {language === 'ar' ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              {modalError && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4">
                <div className="hidden">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    {language === 'ar' ? 'رمز المركز *' : 'Center Code *'}
                  </label>
                  <input
                    type="text"
                    required
                    readOnly
                    disabled
                    value={code}
                    title={language === 'ar' ? 'رمز مركز التكلفة ثابت ولا يمكن تعديله' : 'Cost center code is fixed and cannot be modified'}
                    placeholder="CC-500"
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    {language === 'ar' ? 'الميزانية المعتمدة' : 'Approved Budget'}
                  </label>
                  <NumericInput
                    min={0}
                    value={budget}
                    onChange={setBudget}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    {language === 'ar' ? 'اسم المركز بالعربية *' : 'Name (Arabic) *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={nameAr}
                    onChange={e => setNameAr(e.target.value)}
                    placeholder="مثال: قطاع التشغيل والصيانة"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    {language === 'ar' ? 'الاسم بالإنجليزية' : 'Name (English)'}
                  </label>
                  <input
                    type="text"
                    value={nameEn}
                    onChange={e => setNameEn(e.target.value)}
                    placeholder="Operations & Maintenance"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    {language === 'ar' ? 'المركز التجميعي الأب' : 'Parent Group'}
                  </label>
                  <select
                    value={parentId}
                    onChange={e => setParentId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="">{language === 'ar' ? 'بدون (مركز رئيسي)' : 'None (Root)'}</option>
                    {groupCenters
                      .filter(g => g.id !== editingCC?.id)
                      .map(g => (
                        <option key={g.id} value={g.id}>
                          {g.code} - {language === 'ar' ? g.nameAr : g.nameEn || g.nameAr}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    {language === 'ar' ? 'المسؤول عن المركز' : 'Cost Center Manager'}
                  </label>
                  <input
                    type="text"
                    value={managerName}
                    onChange={e => setManagerName(e.target.value)}
                    placeholder={language === 'ar' ? 'اسم المدير المسؤول' : 'Manager name'}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {language === 'ar' ? 'ملاحظات ووصف النطاق' : 'Notes & Scope'}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={isGroup}
                    onChange={e => setIsGroup(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>{language === 'ar' ? 'مركز تجميعي رئيسي يحتوي على مراكز فرعية' : 'Group cost center'}</span>
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={e => setIsActive(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>{language === 'ar' ? 'مركز نشط متاح للترحيل' : 'Active'}</span>
                </label>
              </div>

              {saveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{saveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-bold hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {language === 'ar' ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition"
                >
                  {editingCC
                    ? language === 'ar'
                      ? 'حفظ التعديلات'
                      : 'Save Changes'
                    : language === 'ar'
                    ? 'إضافة المركز'
                    : 'Create Cost Center'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
