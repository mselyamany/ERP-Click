import React, { useState, useMemo } from 'react';
import { useErp } from '../../context/ErpContext';
import { ProjectTaskStatus } from './types';
import {
  Printer,
  CheckCircle2,
  Clock,
  AlertCircle,
  CheckSquare,
  FileSpreadsheet,
  FileText,
  Briefcase,
  FolderKanban
} from 'lucide-react';
import {
  ReportDateRangeFilter,
  isDateInRange,
  formatReportPeriodLabel
} from '../../components/Common/ReportDateRangeFilter';
import { exportToExcel, triggerPdfExport } from '../../utils/exportUtils';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';

export const ProjectsReportsTab: React.FC = () => {
  const {
    projects,
    projectTasks,
    getTaskTypeLabel,
    employees,
    contracts,
    settings,
    formatCurrency,
    language
  } = useErp();
  const isAr = language === 'ar';
  const todayStr = new Date().toISOString().split('T')[0];

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [taskEmployeeFilter, setTaskEmployeeFilter] = useState<string>('all');
  const [taskScopeFilter, setTaskScopeFilter] = useState<'all' | 'project_only' | 'standalone'>('all');

  const periodLabel = formatReportPeriodLabel(dateFrom, dateTo, isAr);

  const filteredProjects = projects.filter(p => isDateInRange(p.startDate, dateFrom, dateTo));
  const filteredContracts = contracts.filter(c => isDateInRange(c.startDate, dateFrom, dateTo));

  const filteredTasks = useMemo(() => {
    return projectTasks.filter(t => {
      if (!isDateInRange(t.dueDate, dateFrom, dateTo)) return false;
      if (taskEmployeeFilter !== 'all' && t.employeeId !== taskEmployeeFilter) return false;
      if (taskScopeFilter === 'project_only' && !t.projectId) return false;
      if (taskScopeFilter === 'standalone' && t.projectId) return false;
      return true;
    });
  }, [projectTasks, dateFrom, dateTo, taskEmployeeFilter, taskScopeFilter]);

  const totalBudget = filteredProjects.reduce((s, p) => s + (p.budget || 0), 0);
  const totalSpent = filteredProjects.reduce((s, p) => s + (p.spent || 0), 0);
  const avgProgress =
    filteredProjects.length > 0
      ? Math.round(filteredProjects.reduce((s, p) => s + (p.progressPercent || 0), 0) / filteredProjects.length)
      : 0;
  const totalContractsVal = filteredContracts.reduce((s, c) => s + (c.totalAmount || 0), 0);

  // Tasks KPIs
  const taskStats = useMemo(() => {
    const total = filteredTasks.length;
    const completed = filteredTasks.filter(t => t.status === 'completed').length;
    const inProgress = filteredTasks.filter(t => t.status === 'in_progress').length;
    const pending = filteredTasks.filter(t => t.status === 'pending').length;
    const remaining = inProgress + pending;
    const cancelled = filteredTasks.filter(t => t.status === 'cancelled').length;
    const overdue = filteredTasks.filter(
      t => (t.status === 'pending' || t.status === 'in_progress') && t.dueDate && t.dueDate < todayStr
    ).length;
    const standalone = filteredTasks.filter(t => !t.projectId).length;
    const projectLinked = total - standalone;
    const activeDenominator = total - cancelled;
    const completionRate =
      activeDenominator > 0 ? Math.round((completed / activeDenominator) * 100) : 0;

    return {
      total,
      completed,
      inProgress,
      pending,
      remaining,
      cancelled,
      overdue,
      standalone,
      projectLinked,
      completionRate
    };
  }, [filteredTasks, todayStr]);

  // Per-employee tasks performance breakdown
  const employeePerformanceRows = useMemo(() => {
    const map = new Map<
      string,
      {
        employeeId: string;
        employeeName: string;
        department: string;
        total: number;
        completed: number;
        inProgress: number;
        pending: number;
        cancelled: number;
        remaining: number;
        overdue: number;
        projectLinked: number;
        standalone: number;
        completionPct: number;
      }
    >();

    // Seed employees when viewing all employees
    if (taskEmployeeFilter === 'all') {
      employees.forEach(emp => {
        map.set(emp.id, {
          employeeId: emp.id,
          employeeName: emp.name,
          department: emp.department || '—',
          total: 0,
          completed: 0,
          inProgress: 0,
          pending: 0,
          cancelled: 0,
          remaining: 0,
          overdue: 0,
          projectLinked: 0,
          standalone: 0,
          completionPct: 0
        });
      });
    }

    filteredTasks.forEach(t => {
      const emp = employees.find(e => e.id === t.employeeId);
      const existing = map.get(t.employeeId) || {
        employeeId: t.employeeId,
        employeeName: emp?.name || t.employeeName,
        department: emp?.department || '—',
        total: 0,
        completed: 0,
        inProgress: 0,
        pending: 0,
        cancelled: 0,
        remaining: 0,
        overdue: 0,
        projectLinked: 0,
        standalone: 0,
        completionPct: 0
      };

      existing.total += 1;
      if (t.status === 'completed') existing.completed += 1;
      else if (t.status === 'in_progress') existing.inProgress += 1;
      else if (t.status === 'pending') existing.pending += 1;
      else if (t.status === 'cancelled') existing.cancelled += 1;

      if (t.status === 'pending' || t.status === 'in_progress') {
        existing.remaining += 1;
        if (t.dueDate && t.dueDate < todayStr) {
          existing.overdue += 1;
        }
      }

      if (t.projectId) existing.projectLinked += 1;
      else existing.standalone += 1;

      map.set(t.employeeId, existing);
    });

    return Array.from(map.values())
      .map(row => {
        const denom = row.total - row.cancelled;
        return {
          ...row,
          completionPct: denom > 0 ? Math.round((row.completed / denom) * 100) : 0
        };
      })
      .sort((a, b) => b.total - a.total || b.completed - a.completed);
  }, [employees, filteredTasks, taskEmployeeFilter, todayStr]);

  const projectStatusLabels: Record<string, { ar: string; en: string; cls: string }> = {
    in_progress: { ar: 'قيد التنفيذ', en: 'In Progress', cls: 'text-indigo-600 dark:text-indigo-400' },
    completed: { ar: 'مكتمل', en: 'Completed', cls: 'text-emerald-600 dark:text-emerald-400' },
    planning: { ar: 'مخطط له', en: 'Planned', cls: 'text-slate-500 dark:text-slate-400' },
    planned: { ar: 'مخطط له', en: 'Planned', cls: 'text-slate-500 dark:text-slate-400' },
    review: { ar: 'قيد المراجعة', en: 'In Review', cls: 'text-purple-600 dark:text-purple-400' },
    on_hold: { ar: 'معلق', en: 'On Hold', cls: 'text-amber-600 dark:text-amber-400' }
  };

  const contractStatusLabels: Record<string, { ar: string; en: string; cls: string }> = {
    active: { ar: 'ساري ونشط', en: 'Active', cls: 'text-emerald-600 dark:text-emerald-400' },
    completed: { ar: 'مكتمل', en: 'Completed', cls: 'text-blue-600 dark:text-blue-400' },
    on_hold: { ar: 'معلق', en: 'On Hold', cls: 'text-amber-600 dark:text-amber-400' },
    terminated: { ar: 'ملغى', en: 'Terminated', cls: 'text-rose-600 dark:text-rose-400' }
  };

  const taskStatusLabels: Record<ProjectTaskStatus, { ar: string; en: string; cls: string }> = {
    completed: { ar: 'منجزة', en: 'Completed', cls: 'text-emerald-600 dark:text-emerald-400' },
    in_progress: { ar: 'قيد التنفيذ', en: 'In Progress', cls: 'text-indigo-600 dark:text-indigo-400' },
    pending: { ar: 'قيد الانتظار', en: 'Pending', cls: 'text-amber-600 dark:text-amber-400' },
    cancelled: { ar: 'ملغاة', en: 'Cancelled', cls: 'text-slate-400' }
  };

  const handleExportEmployeeTasksReport = (format: 'excel' | 'pdf') => {
    const title = isAr ? 'تقرير إنجاز المهام حسب الموظف' : 'Employee Tasks Performance Report';
    const columns = [
      { header: isAr ? 'الموظف' : 'Employee', key: 'employeeName' },
      { header: isAr ? 'القسم' : 'Department', key: 'department' },
      { header: isAr ? 'إجمالي المهام' : 'Total', key: 'total' },
      { header: isAr ? 'المنجزة' : 'Completed', key: 'completed' },
      { header: isAr ? 'قيد التنفيذ' : 'In Progress', key: 'inProgress' },
      { header: isAr ? 'قيد الانتظار' : 'Pending', key: 'pending' },
      { header: isAr ? 'المتبقية' : 'Remaining', key: 'remaining' },
      { header: isAr ? 'المتأخرة' : 'Overdue', key: 'overdue' },
      { header: isAr ? 'بمشروع' : 'Project', key: 'projectLinked' },
      { header: isAr ? 'بدون مشروع' : 'Standalone', key: 'standalone' },
      { header: isAr ? 'نسبة الإنجاز %' : 'Completion %', key: 'completionLabel' }
    ];
    const rows = employeePerformanceRows.map(r => ({
      ...r,
      completionLabel: `${r.completionPct}%`
    }));

    if (format === 'excel') {
      exportToExcel({
        fileName: isAr ? 'تقرير_إنجاز_مهام_الموظفين' : 'employee_tasks_report',
        sheetName: isAr ? 'إنجاز المهام' : 'Tasks Performance',
        columns,
        rows,
        isAr
      });
    } else {
      triggerPdfExport({
        title,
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl no-print">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {isAr ? 'تقارير إنجاز المشاريع والمهام والعقود' : 'Projects, Tasks & Contracts Performance Reports'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isAr
              ? 'متابعة إنجاز الموظفين للمهام، نسب الإنجاز، مقارنة الميزانيات وموقف العقود'
              : 'Track employee task completion, project budget variance, and contract status breakdown'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <SelectOrAdd
            entityType="employee"
            hideQuickAdd
            compact
            value={taskEmployeeFilter}
            onChange={setTaskEmployeeFilter}
            allowAllOption={{ value: 'all', label: isAr ? 'كل الموظفين' : 'All Employees' }}
            placeholder={isAr ? 'كل الموظفين' : 'All Employees'}
            className="min-w-[175px]"
            options={employees.map(emp => ({
              value: emp.id,
              label: `${emp.employeeCode ? `${emp.employeeCode} - ` : ''}${emp.name}`
            }))}
          />

          <select
            value={taskScopeFilter}
            onChange={e => setTaskScopeFilter(e.target.value as 'all' | 'project_only' | 'standalone')}
            className="py-1.5 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500"
          >
            <option value="all">{isAr ? 'كل المهام (بمشروع وبدون)' : 'All Tasks'}</option>
            <option value="project_only">{isAr ? 'مهام المشاريع فقط' : 'Project Tasks Only'}</option>
            <option value="standalone">{isAr ? 'مهام بدون مشروع فقط' : 'Standalone Tasks Only'}</option>
          </select>

          <ReportDateRangeFilter
            dateFrom={dateFrom}
            dateTo={dateTo}
            onChangeFrom={setDateFrom}
            onChangeTo={setDateTo}
            onReset={() => {
              setDateFrom('');
              setDateTo('');
              setTaskEmployeeFilter('all');
              setTaskScopeFilter('all');
            }}
          />
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 py-1.5 px-3.5 rounded-lg text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isAr ? 'طباعة التقرير' : 'Print Report'}</span>
          </button>
        </div>
      </div>

      <div id="printable-report" className="space-y-5">
        {/* SECTION 1: EMPLOYEE TASKS COMPLETION REPORT */}
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-5">
          <div className="flex flex-wrap justify-between items-start gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 block">
                {isAr ? 'تقرير متابعة إنجاز المهام حسب الموظف' : 'Employee Tasks Completion Report'}
              </span>
              <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                {isAr ? 'إحصائيات أداء الموظفين في المهام المسندة' : 'Employee Task Execution Metrics'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isAr
                  ? `${taskStats.total} مهمة (${taskStats.projectLinked} مرتبطة بمشاريع · ${taskStats.standalone} بدون مشروع)`
                  : `${taskStats.total} tasks (${taskStats.projectLinked} project-linked · ${taskStats.standalone} standalone)`}{' '}
                · {periodLabel}
              </p>
            </div>

            <div className="flex items-center gap-2 no-print">
              <button
                type="button"
                onClick={() => handleExportEmployeeTasksReport('excel')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 border border-emerald-200 dark:border-emerald-800/70 transition-colors"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>{isAr ? 'تصدير Excel' : 'Export Excel'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleExportEmployeeTasksReport('pdf')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 border border-amber-200 dark:border-amber-800/70 transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{isAr ? 'تصدير PDF' : 'Export PDF'}</span>
              </button>
            </div>
          </div>

          {/* Tasks Summary KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 flex items-center gap-1">
                <CheckSquare className="w-3.5 h-3.5 text-indigo-500" />
                {isAr ? 'إجمالي المهام' : 'Total Tasks'}
              </span>
              <span className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1 block">
                {taskStats.total}
              </span>
            </div>

            <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/20 rounded-lg border border-emerald-100 dark:border-emerald-900/40">
              <span className="text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isAr ? 'المهام المنجزة' : 'Completed'}
              </span>
              <span className="text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1 block">
                {taskStats.completed}
              </span>
            </div>

            <div className="p-3 bg-amber-50/70 dark:bg-amber-950/20 rounded-lg border border-amber-100 dark:border-amber-900/40">
              <span className="text-amber-700 dark:text-amber-300 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {isAr ? 'المهام المتبقية' : 'Remaining'}
              </span>
              <span className="text-lg font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-1 block">
                {taskStats.remaining}
              </span>
              <span className="text-[10px] text-slate-500">
                {isAr
                  ? `${taskStats.inProgress} جارية · ${taskStats.pending} انتظار`
                  : `${taskStats.inProgress} active · ${taskStats.pending} pending`}
              </span>
            </div>

            <div className="p-3 bg-rose-50/70 dark:bg-rose-950/20 rounded-lg border border-rose-100 dark:border-rose-900/40">
              <span className="text-rose-700 dark:text-rose-300 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                {isAr ? 'مهام متأخرة' : 'Overdue'}
              </span>
              <span className="text-lg font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-1 block">
                {taskStats.overdue}
              </span>
            </div>

            <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/20 rounded-lg border border-indigo-100 dark:border-indigo-900/40">
              <span className="text-indigo-700 dark:text-indigo-300 block">
                {isAr ? 'نسبة الإنجاز الكلية' : 'Completion Rate'}
              </span>
              <span className="text-lg font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400 mt-1 block">
                %{taskStats.completionRate}
              </span>
            </div>
          </div>

          {/* Per-Employee Tasks Summary Table */}
          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-3">
              {isAr ? 'ملخص إنجاز المهام لكل موظف (المنجز والمتبقي)' : 'Employee Tasks Completion Breakdown'}
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 bg-slate-50 dark:bg-slate-800/50">
                    <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الموظف' : 'Employee'}</th>
                    <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'إجمالي المهام' : 'Total'}</th>
                    <th className="py-2.5 px-3 text-center font-semibold text-emerald-600 dark:text-emerald-400">
                      {isAr ? 'المنجزة' : 'Completed'}
                    </th>
                    <th className="py-2.5 px-3 text-center font-semibold text-indigo-600 dark:text-indigo-400">
                      {isAr ? 'قيد التنفيذ' : 'In Progress'}
                    </th>
                    <th className="py-2.5 px-3 text-center font-semibold text-amber-600 dark:text-amber-400">
                      {isAr ? 'لم تبدأ' : 'Pending'}
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold text-slate-800 dark:text-slate-200">
                      {isAr ? 'المتبقي' : 'Remaining'}
                    </th>
                    <th className="py-2.5 px-3 text-center font-semibold text-rose-600 dark:text-rose-400">
                      {isAr ? 'متأخرة' : 'Overdue'}
                    </th>
                    <th className="py-2.5 px-3 text-center font-semibold">
                      {isAr ? 'بمشروع / بدون' : 'Proj / Free'}
                    </th>
                    <th className="py-2.5 px-3 text-center font-semibold min-w-[130px]">
                      {isAr ? 'نسبة الإنجاز' : 'Completion %'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {employeePerformanceRows.map(row => (
                    <tr
                      key={row.employeeId}
                      onClick={() =>
                        setTaskEmployeeFilter(prev =>
                          prev === row.employeeId ? 'all' : row.employeeId
                        )
                      }
                      className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      title={isAr ? 'انقر للتصفية حسب هذا الموظف' : 'Click to filter by this employee'}
                    >
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900 dark:text-white">{row.employeeName}</div>
                        <div className="text-[11px] text-slate-400">{row.department}</div>
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                        {row.total}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {row.completed}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                        {row.inProgress}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums text-amber-600 dark:text-amber-400">
                        {row.pending}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                        {row.remaining}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums text-rose-600 dark:text-rose-400">
                        {row.overdue > 0 ? row.overdue : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono text-[11px] text-slate-500">
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{row.projectLinked}</span>
                        {' / '}
                        <span className="text-purple-600 dark:text-purple-400 font-semibold">{row.standalone}</span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                row.completionPct >= 75
                                  ? 'bg-emerald-500'
                                  : row.completionPct >= 40
                                  ? 'bg-indigo-500'
                                  : 'bg-amber-500'
                              }`}
                              style={{ width: `${row.completionPct}%` }}
                            />
                          </div>
                          <span className="font-mono font-bold tabular-nums w-9 text-end text-slate-700 dark:text-slate-300">
                            %{row.completionPct}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {employeePerformanceRows.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-6 text-center text-slate-400">
                        {isAr ? 'لا توجد بيانات مهام مطابقة' : 'No matching task data'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Detailed Tasks Register Table */}
          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-3">
              {isAr ? 'سجل تفاصيل المهام ضمن التقرير' : 'Detailed Tasks Log'}
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'رقم المهمة' : 'Task #'}</th>
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'المهمة والمكان' : 'Task & Location'}</th>
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'النوع' : 'Type'}</th>
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'المشروع / النطاق' : 'Project / Scope'}</th>
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'الموظف' : 'Employee'}</th>
                    <th className="py-2 px-3 text-center font-semibold">{isAr ? 'الاستحقاق' : 'Due Date'}</th>
                    <th className="py-2 px-3 text-center font-semibold">{isAr ? 'تاريخ الإنجاز' : 'Completed'}</th>
                    <th className="py-2 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {filteredTasks.map(t => {
                    const st = taskStatusLabels[t.status] || taskStatusLabels.pending;
                    const typeLbl = getTaskTypeLabel(t.taskTypeId || t.taskType, t.taskTypeName);
                    return (
                      <tr key={t.id}>
                        <td className="py-2 px-3 font-mono font-semibold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                          {t.taskNumber}
                        </td>
                        <td className="py-2 px-3">
                          <div className="font-medium text-slate-900 dark:text-white">{t.title}</div>
                          {t.location && (
                            <div className="text-[11px] text-slate-400">{t.location}</div>
                          )}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                          {typeLbl}
                        </td>
                        <td className="py-2 px-3">
                          {t.projectId ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                              <FolderKanban className="w-3 h-3 shrink-0" />
                              {t.projectName}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-purple-600 dark:text-purple-400 font-medium">
                              <Briefcase className="w-3 h-3 shrink-0" />
                              {isAr ? 'بدون مشروع (عامة)' : 'Standalone'}
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {t.employeeName}
                        </td>
                        <td className="py-2 px-3 text-center font-mono tabular-nums text-slate-500 whitespace-nowrap">
                          {t.dueDate}
                        </td>
                        <td className="py-2 px-3 text-center font-mono tabular-nums text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                          {t.completedDate || '—'}
                        </td>
                        <td className={`py-2 px-3 text-center font-semibold whitespace-nowrap ${st.cls}`}>
                          {isAr ? st.ar : st.en}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredTasks.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-6 text-center text-slate-400">
                        {isAr ? 'لا توجد مهام في هذه الفترة أو التصفية' : 'No tasks in selected filter'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* SECTION 2: PROJECTS BUDGET & COMPLETION */}
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-5">
          <div className="flex justify-between items-start pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 block">
                {isAr ? 'تقرير أداء المشاريع والالتزامات التعاقدية' : 'Projects & Contracts Status Report'}
              </span>
              <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                {isAr ? settings.name : settings.nameEn}
              </h3>
              <p className="text-xs text-slate-500">
                {isAr
                  ? `${filteredProjects.length} مشاريع · ${filteredContracts.length} عقود مسجلة`
                  : `${filteredProjects.length} projects · ${filteredContracts.length} contracts`}{' '}
                · {periodLabel}
              </p>
            </div>
            <div className="text-end font-mono text-xs text-slate-500">
              <div>{todayStr}</div>
              <div className="mt-1 font-semibold text-slate-800 dark:text-slate-200">{settings.currency}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'متوسط نسبة الإنجاز' : 'Avg Completion'}</span>
              <span className="text-base font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400 mt-1 block">
                %{avgProgress}
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'ميزانية المشاريع المعتمدة' : 'Total Budget'}</span>
              <span className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1 block">
                {formatCurrency(totalBudget)}
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'المنصرف الفعلي للمشاريع' : 'Actual Spent'}</span>
              <span className="text-base font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-1 block">
                {formatCurrency(totalSpent)}
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'إجمالي قيمة العقود' : 'Total Contracts Value'}</span>
              <span className="text-base font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1 block">
                {formatCurrency(totalContractsVal)}
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-3">
              {isAr ? 'تفاصيل الميزانية والإنجاز لكل مشروع' : 'Project Budget vs Completion Breakdown'}
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'المشروع' : 'Project'}</th>
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'العميل' : 'Client'}</th>
                    <th className="py-2 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                    <th className="py-2 px-3 text-center font-semibold">{isAr ? 'الإنجاز' : 'Progress'}</th>
                    <th className="py-2 px-3 text-end font-semibold">{isAr ? 'الميزانية' : 'Budget'}</th>
                    <th className="py-2 px-3 text-end font-semibold">{isAr ? 'المنصرف' : 'Spent'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {filteredProjects.map(p => {
                    const st = projectStatusLabels[p.status] || projectStatusLabels.planned;
                    return (
                      <tr key={p.id}>
                        <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white">{p.title}</td>
                        <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400">{p.clientName || '—'}</td>
                        <td className={`py-2.5 px-3 text-center font-semibold ${st.cls}`}>{isAr ? st.ar : st.en}</td>
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums font-bold">%{p.progressPercent}</td>
                        <td className="py-2.5 px-3 text-end font-mono tabular-nums">{formatCurrency(p.budget)}</td>
                        <td className="py-2.5 px-3 text-end font-mono tabular-nums text-amber-600 dark:text-amber-400">
                          {formatCurrency(p.spent)}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredProjects.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400">
                        {isAr ? 'لا توجد مشاريع في هذه الفترة' : 'No projects in selected period'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* SECTION 3: Contracts Summary Table */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
            {isAr ? 'سجل العقود والاتفاقيات السارية والمنتهية' : 'Contracts Register Summary'}
          </h4>
          {filteredContracts.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">{isAr ? 'لا توجد عقود مسجلة في هذه الفترة' : 'No contracts recorded in selected period'}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'رقم العقد' : 'Contract #'}</th>
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'العنوان' : 'Title'}</th>
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'العميل' : 'Client'}</th>
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'تاريخ الانتهاء' : 'End Date'}</th>
                    <th className="py-2 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                    <th className="py-2 px-3 text-end font-semibold">{isAr ? 'القيمة' : 'Value'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {filteredContracts.map(c => {
                    const cst = contractStatusLabels[c.status] || contractStatusLabels.active;
                    return (
                      <tr key={c.id}>
                        <td className="py-2 px-3 font-mono font-medium text-slate-900 dark:text-white">{c.contractNumber}</td>
                        <td className="py-2 px-3 font-medium text-slate-900 dark:text-white">{c.title}</td>
                        <td className="py-2 px-3 text-slate-500 dark:text-slate-400">{c.clientName || '—'}</td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-500">{c.endDate}</td>
                        <td className={`py-2 px-3 text-center font-semibold ${cst.cls}`}>{isAr ? cst.ar : cst.en}</td>
                        <td className="py-2 px-3 text-end font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                          {formatCurrency(c.totalAmount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
