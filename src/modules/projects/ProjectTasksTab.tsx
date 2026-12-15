import React, { useState, useMemo } from 'react';
import { useErp } from '../../context/ErpContext';
import { ProjectTask, ProjectTaskStatus } from './types';
import { TASK_TYPE_COLOR_CLASSES } from './TaskTypesTab';
import { AttachmentItem } from '../../types/erp';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { PartySearchSelect } from '../../components/Common/PartySearchSelect';
import { AttachmentsField } from '../../components/Common/AttachmentsField';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';
import {
  CheckSquare,
  Plus,
  Search,
  LayoutGrid,
  List,
  MapPin,
  UserCheck,
  FolderKanban,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  Tags,
  Briefcase,
  Trash2,
  X,
  Paperclip,
  PlayCircle,
  Ban
} from 'lucide-react';

export const ProjectTasksTab: React.FC = () => {
  const {
    projectTasks,
    addProjectTask,
    updateProjectTask,
    deleteProjectTask,
    taskTypes,
    resolveTaskType,
    getTaskTypeLabel,
    projects,
    employees,
    clients,
    settings,
    language
  } = useErp();

  const isAr = language === 'ar';
  const todayStr = new Date().toISOString().split('T')[0];

  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectTaskStatus>('all');
  const [scopeFilter, setScopeFilter] = useState<string>('all'); // 'all' | 'standalone' | 'project_only' | project.id
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [employeeFilter, setEmployeeFilter] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<ProjectTask | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');

  // Form state
  const [taskNumber, setTaskNumber] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [taskTypeId, setTaskTypeId] = useState('');
  const [location, setLocation] = useState('');
  const [projectId, setProjectId] = useState('');
  const [clientId, setClientId] = useState('');
  const [clientName, setClientName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [status, setStatus] = useState<ProjectTaskStatus>('pending');
  const [startDate, setStartDate] = useState(todayStr);
  const [dueDate, setDueDate] = useState(todayStr);
  const [completedDate, setCompletedDate] = useState('');
  const [notes, setNotes] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [formError, setFormError] = useState('');

  // Active Task Types options for SelectOrAdd
  const taskTypeOptions = useMemo(
    () =>
      taskTypes
        .filter(tt => tt.isActive)
        .map(tt => ({
          value: tt.id,
          label: `${tt.code} — ${isAr ? tt.nameAr : tt.nameEn || tt.nameAr}`
        })),
    [taskTypes, isAr]
  );

  // KPI calculations
  const totalTasksCount = projectTasks.length;
  const completedCount = useMemo(
    () => projectTasks.filter(t => t.status === 'completed').length,
    [projectTasks]
  );
  const remainingCount = useMemo(
    () => projectTasks.filter(t => t.status === 'pending' || t.status === 'in_progress').length,
    [projectTasks]
  );
  const overdueCount = useMemo(
    () =>
      projectTasks.filter(
        t => (t.status === 'pending' || t.status === 'in_progress') && t.dueDate && t.dueDate < todayStr
      ).length,
    [projectTasks, todayStr]
  );
  const standaloneCount = useMemo(
    () => projectTasks.filter(t => !t.projectId).length,
    [projectTasks]
  );
  const completionPercent =
    totalTasksCount > 0 ? Math.round((completedCount / totalTasksCount) * 100) : 0;

  // Filter tasks
  const filteredTasks = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return projectTasks.filter(t => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (employeeFilter !== 'all' && t.employeeId !== employeeFilter) return false;

      if (typeFilter !== 'all') {
        const resolved = resolveTaskType(t.taskTypeId || t.taskType);
        if ((resolved?.id || t.taskTypeId || t.taskType) !== typeFilter) return false;
      }

      if (scopeFilter === 'standalone' && t.projectId) return false;
      if (scopeFilter === 'project_only' && !t.projectId) return false;
      if (
        scopeFilter !== 'all' &&
        scopeFilter !== 'standalone' &&
        scopeFilter !== 'project_only' &&
        t.projectId !== scopeFilter
      ) {
        return false;
      }

      if (!q) return true;
      const typeLabel = getTaskTypeLabel(t.taskTypeId || t.taskType, t.taskTypeName).toLowerCase();
      return (
        t.taskNumber.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.employeeName.toLowerCase().includes(q) ||
        typeLabel.includes(q) ||
        (t.location && t.location.toLowerCase().includes(q)) ||
        (t.projectName && t.projectName.toLowerCase().includes(q)) ||
        (t.clientName && t.clientName.toLowerCase().includes(q))
      );
    });
  }, [projectTasks, searchTerm, statusFilter, scopeFilter, typeFilter, employeeFilter, resolveTaskType, getTaskTypeLabel]);

  const employeeOptions = useMemo(
    () =>
      employees.map(emp => ({
        value: emp.id,
        label: emp.department ? `${emp.name} — ${emp.department}` : emp.name
      })),
    [employees]
  );

  const openAddModal = () => {
    const nextNum = `TSK-${new Date().getFullYear()}-${(projectTasks.length + 1)
      .toString()
      .padStart(3, '0')}`;
    const defaultType = taskTypes.find(tt => tt.isActive) || taskTypes[0];
    setEditingTask(null);
    setConfirmDelete(false);
    setSaveNotice('');
    setFormError('');
    setTaskNumber(nextNum);
    setTitle('');
    setDescription('');
    setTaskTypeId(defaultType?.id || '');
    setLocation('');
    setProjectId('');
    setClientId('');
    setClientName('');
    setEmployeeId(employees[0]?.id || '');
    setPriority('medium');
    setStatus('pending');
    setStartDate(todayStr);
    setDueDate(todayStr);
    setCompletedDate('');
    setNotes('');
    setAttachments([]);
    setIsModalOpen(true);
  };

  const openEditModal = (t: ProjectTask) => {
    const matchedType = resolveTaskType(t.taskTypeId || t.taskType);
    setEditingTask(t);
    setConfirmDelete(false);
    setSaveNotice('');
    setFormError('');
    setTaskNumber(t.taskNumber);
    setTitle(t.title);
    setDescription(t.description || '');
    setTaskTypeId(matchedType?.id || t.taskTypeId || t.taskType || '');
    setLocation(t.location || '');
    setProjectId(t.projectId || '');
    setClientId(t.clientId || '');
    setClientName(t.clientName || '');
    setEmployeeId(t.employeeId);
    setPriority(t.priority || 'medium');
    setStatus(t.status);
    setStartDate(t.startDate || t.dueDate || todayStr);
    setDueDate(t.dueDate || todayStr);
    setCompletedDate(t.completedDate || '');
    setNotes(t.notes || '');
    setAttachments(t.attachments || []);
    setIsModalOpen(true);
  };

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError(isAr ? 'يرجى إدخال عنوان المهمة.' : 'Please enter task title.');
      return;
    }
    if (!employeeId) {
      setFormError(isAr ? 'يرجى اختيار الموظف المكلف بالمهمة.' : 'Please select an employee.');
      return;
    }

    const emp = employees.find(em => em.id === employeeId);
    const proj = projectId ? projects.find(p => p.id === projectId) : undefined;
    const cli = clientId ? clients.find(c => c.id === clientId) : undefined;
    const resolvedType = resolveTaskType(taskTypeId);
    const resolvedTypeLabel = resolvedType
      ? isAr
        ? resolvedType.nameAr
        : resolvedType.nameEn || resolvedType.nameAr
      : getTaskTypeLabel(taskTypeId);

    const effectiveCompletedDate =
      status === 'completed' ? completedDate || todayStr : undefined;

    const payload: Omit<ProjectTask, 'id' | 'createdAt'> = {
      taskNumber: taskNumber.trim() || `TSK-${Date.now().toString().slice(-4)}`,
      title: title.trim(),
      description: description.trim() || undefined,
      taskType: resolvedType?.id || taskTypeId || 'other',
      taskTypeId: resolvedType?.id || taskTypeId || undefined,
      taskTypeName: resolvedTypeLabel,
      location: location.trim() || undefined,
      projectId: proj?.id || undefined,
      projectName: proj?.title || undefined,
      clientId: cli?.id || (clientId || undefined),
      clientName: cli?.companyName || cli?.name || clientName.trim() || undefined,
      employeeId,
      employeeName: emp?.name || editingTask?.employeeName || (isAr ? 'موظف' : 'Employee'),
      priority,
      status,
      startDate: startDate || undefined,
      dueDate: dueDate || todayStr,
      completedDate: effectiveCompletedDate,
      notes: notes.trim() || undefined,
      attachments
    };

    setFormError('');
    if (editingTask) {
      updateProjectTask(editingTask.id, payload);
      setEditingTask({ ...editingTask, ...payload });
    } else {
      const created = addProjectTask(payload);
      setEditingTask(created);
      setTaskNumber(created.taskNumber);
    }

    setSaveNotice(isAr ? 'تم حفظ المهمة بنجاح' : 'Task saved successfully');
  };

  const handleQuickStatusChange = (task: ProjectTask, nextStatus: ProjectTaskStatus) => {
    const nextCompleted = nextStatus === 'completed' ? todayStr : undefined;
    updateProjectTask(task.id, {
      status: nextStatus,
      completedDate: nextCompleted
    });
    if (editingTask?.id === task.id) {
      setStatus(nextStatus);
      setCompletedDate(nextCompleted || '');
      setEditingTask(prev => (prev ? { ...prev, status: nextStatus, completedDate: nextCompleted } : prev));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const visibleSelectedCount = filteredTasks.filter(t => selectedIds.has(t.id)).length;
  const allVisibleSelected = filteredTasks.length > 0 && visibleSelectedCount === filteredTasks.length;

  const handleToggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredTasks.forEach(t => next.delete(t.id));
        return next;
      });
    } else {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredTasks.forEach(t => next.add(t.id));
        return next;
      });
    }
  };

  const handleDeleteSelected = () => {
    const idsToDelete = filteredTasks.filter(t => selectedIds.has(t.id)).map(t => t.id);
    idsToDelete.forEach(id => deleteProjectTask(id));
    setSelectedIds(prev => {
      const next = new Set(prev);
      idsToDelete.forEach(id => next.delete(id));
      return next;
    });
  };

  const getStatusPlainText = (st: ProjectTaskStatus) => {
    switch (st) {
      case 'pending': return isAr ? 'قيد الانتظار' : 'Pending';
      case 'in_progress': return isAr ? 'قيد التنفيذ' : 'In Progress';
      case 'completed': return isAr ? 'منجزة' : 'Completed';
      case 'cancelled': return isAr ? 'ملغاة' : 'Cancelled';
    }
  };

  const getStatusBadge = (st: ProjectTaskStatus, isOverdue: boolean) => {
    if (isOverdue && (st === 'pending' || st === 'in_progress')) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
          <AlertCircle className="w-3 h-3" />
          {isAr ? 'متأخرة' : 'Overdue'}
        </span>
      );
    }
    switch (st) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <CheckCircle2 className="w-3 h-3" />
            {isAr ? 'منجزة' : 'Completed'}
          </span>
        );
      case 'in_progress':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            <PlayCircle className="w-3 h-3" />
            {isAr ? 'قيد التنفيذ' : 'In Progress'}
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <Ban className="w-3 h-3" />
            {isAr ? 'ملغاة' : 'Cancelled'}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            <Clock className="w-3 h-3" />
            {isAr ? 'قيد الانتظار' : 'Pending'}
          </span>
        );
    }
  };

  const getPriorityBadge = (pr: 'low' | 'medium' | 'high') => {
    switch (pr) {
      case 'high':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
            {isAr ? 'عالية' : 'High'}
          </span>
        );
      case 'medium':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300">
            {isAr ? 'متوسطة' : 'Medium'}
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
            {isAr ? 'عادية' : 'Low'}
          </span>
        );
    }
  };

  const getTypeBadge = (t: ProjectTask) => {
    const resolved = resolveTaskType(t.taskTypeId || t.taskType);
    const label = getTaskTypeLabel(t.taskTypeId || t.taskType, t.taskTypeName);
    const colorKey = resolved?.color || 'indigo';
    const cls = (TASK_TYPE_COLOR_CLASSES[colorKey] || TASK_TYPE_COLOR_CLASSES.indigo).cls;
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-semibold ${cls}`}>
        {label}
      </span>
    );
  };

  const buildTasksExport = () => {
    const records = getExportRecords(filteredTasks, selectedIds);
    const exportTitle = isAr ? 'سجل المهام' : 'Tasks Register';
    const columns = [
      { header: isAr ? 'رقم المهمة' : 'Task #', key: 'taskNumber' },
      { header: isAr ? 'عنوان المهمة' : 'Title', key: 'title' },
      { header: isAr ? 'نوع المهمة' : 'Task Type', key: 'typeLabel' },
      { header: isAr ? 'الموظف المكلف' : 'Assigned To', key: 'employeeName' },
      { header: isAr ? 'المشروع / النطاق' : 'Project / Scope', key: 'projectLabel' },
      { header: isAr ? 'موقع التنفيذ' : 'Location', key: 'location' },
      { header: isAr ? 'تاريخ الاستحقاق' : 'Due Date', key: 'dueDate' },
      { header: isAr ? 'تاريخ الإنجاز' : 'Completed Date', key: 'completedDate' },
      { header: isAr ? 'الحالة' : 'Status', key: 'statusLabel' }
    ];
    const rows = records.map(t => ({
      taskNumber: t.taskNumber,
      title: t.title,
      typeLabel: getTaskTypeLabel(t.taskTypeId || t.taskType, t.taskTypeName),
      employeeName: t.employeeName,
      projectLabel: t.projectName || (isAr ? 'بدون مشروع (مهمة عامة)' : 'Standalone (No Project)'),
      location: t.location || '-',
      dueDate: t.dueDate,
      completedDate: t.completedDate || '-',
      statusLabel: getStatusPlainText(t.status)
    }));
    return { title: exportTitle, columns, rows };
  };

  return (
    <div className="space-y-4">
      {/* Tasks Mini KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1.5">
            <span className="text-xs font-medium">{isAr ? 'إجمالي المهام' : 'Total Tasks'}</span>
            <CheckSquare className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
            {totalTasksCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {isAr
              ? `${totalTasksCount - standaloneCount} بمشروع · ${standaloneCount} بدون مشروع`
              : `${totalTasksCount - standaloneCount} project · ${standaloneCount} standalone`}
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1.5">
            <span className="text-xs font-medium">{isAr ? 'المهام المنجزة' : 'Completed Tasks'}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
            {completedCount}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">
            %{completionPercent} {isAr ? 'نسبة الإنجاز' : 'completion rate'}
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1.5">
            <span className="text-xs font-medium">{isAr ? 'المهام المتبقية' : 'Remaining Tasks'}</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-amber-600 dark:text-amber-400 font-mono tabular-nums">
            {remainingCount}
          </div>
          <div className="text-[11px] text-rose-500 mt-0.5">
            {overdueCount > 0
              ? isAr
                ? `${overdueCount} مهام متأخرة عن الموعد`
                : `${overdueCount} overdue`
              : isAr
              ? 'ضمن الجدول الزمني'
              : 'On schedule'}
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1.5">
            <span className="text-xs font-medium">{isAr ? 'مهام بدون مشروع' : 'Standalone Tasks'}</span>
            <Tags className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-xl font-bold text-purple-600 dark:text-purple-400 font-mono tabular-nums">
            {standaloneCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {isAr ? 'مهام منفصلة بدون مشروع' : 'Tasks without a project'}
          </div>
        </div>
      </div>

      {/* Filters & Actions Bar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px]">
            <Search
              className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${
                isAr ? 'right-3' : 'left-3'
              }`}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder={
                isAr
                  ? 'بحث برقم المهمة، العنوان، النوع، الموظف، المكان، أو المشروع...'
                  : 'Search task #, title, type, employee, location, or project...'
              }
              className={`w-full py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500 ${
                isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
              }`}
            />
          </div>

          <select
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value)}
            className="py-1.5 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500"
          >
            <option value="all">{isAr ? 'كل أنواع المهام' : 'All Task Types'}</option>
            {taskTypes.map(tt => (
              <option key={tt.id} value={tt.id}>
                {isAr ? tt.nameAr : tt.nameEn || tt.nameAr}
              </option>
            ))}
          </select>

          <select
            value={scopeFilter}
            onChange={e => setScopeFilter(e.target.value)}
            className="py-1.5 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500"
          >
            <option value="all">{isAr ? 'كل النطاقات (الكل)' : 'All Scopes'}</option>
            <option value="standalone">{isAr ? 'بدون مشروع (مهام عامة)' : 'No Project (Standalone)'}</option>
            <option value="project_only">{isAr ? 'مرتبطة بمشاريع فقط' : 'Project-Linked Only'}</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>

          <select
            value={employeeFilter}
            onChange={e => setEmployeeFilter(e.target.value)}
            className="py-1.5 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500"
          >
            <option value="all">{isAr ? 'كل الموظفين' : 'All Employees'}</option>
            {employees.map(emp => (
              <option key={emp.id} value={emp.id}>
                {emp.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as 'all' | ProjectTaskStatus)}
            className="py-1.5 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500"
          >
            <option value="all">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
            <option value="pending">{isAr ? 'قيد الانتظار' : 'Pending'}</option>
            <option value="in_progress">{isAr ? 'قيد التنفيذ' : 'In Progress'}</option>
            <option value="completed">{isAr ? 'منجزة' : 'Completed'}</option>
            <option value="cancelled">{isAr ? 'ملغاة' : 'Cancelled'}</option>
          </select>
        </div>

        <div className="flex items-center justify-end gap-2 shrink-0">
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'cards'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
              }`}
              title={isAr ? 'عرض الكروت' : 'Cards view'}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
              }`}
              title={isAr ? 'عرض الجدول' : 'Table view'}
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'إضافة مهمة جديدة' : 'New Task'}</span>
          </button>
        </div>
      </div>

      {/* Selection Export Bar */}
      <SelectionExportBar
        totalCount={filteredTasks.length}
        selectedCount={visibleSelectedCount}
        onToggleSelectAll={handleToggleSelectAll}
        onClearSelection={() => setSelectedIds(new Set())}
        onExportExcel={() => {
          const { title: expTitle, columns, rows } = buildTasksExport();
          exportToExcel({
            fileName: isAr ? 'سجل_المهام' : 'tasks_register',
            sheetName: expTitle,
            columns,
            rows,
            isAr
          });
        }}
        onExportPdf={() => {
          const { title: expTitle, columns, rows } = buildTasksExport();
          triggerPdfExport({
            title: expTitle,
            companyName: isAr ? settings.name : settings.nameEn || settings.name,
            companyNameEn: settings.nameEn,
            taxNumber: settings.taxNumber,
            isAr,
            columns,
            rows
          });
        }}
        onDeleteSelected={handleDeleteSelected}
        isAr={isAr}
      />

      {/* Tasks Display */}
      {filteredTasks.length === 0 ? (
        <div className="p-10 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <CheckSquare className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {isAr ? 'لا توجد مهام مطابقة للبحث أو التصفية' : 'No matching tasks found'}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {isAr
              ? 'يمكنك إنشاء مهمة لمشروع معين أو تسجيلها كمهمة مستقلة بدون مشروع مثل التصوير الميداني أو المأموريات.'
              : 'Create a project-linked task or a standalone task without a project.'}
          </p>
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTasks.map(t => {
            const isOverdue =
              (t.status === 'pending' || t.status === 'in_progress') && t.dueDate < todayStr;
            const isSelected = selectedIds.has(t.id);

            return (
              <div
                key={t.id}
                onClick={() => openEditModal(t)}
                className={`p-4 bg-white dark:bg-slate-900 border rounded-xl shadow-xs flex flex-col justify-between cursor-pointer transition-all hover:border-indigo-400 dark:hover:border-indigo-600 ${
                  isSelected
                    ? 'border-indigo-500 ring-1 ring-indigo-500/40'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onClick={e => e.stopPropagation()}
                        onChange={() => toggleSelect(t.id)}
                        className="w-3.5 h-3.5 rounded accent-indigo-600 cursor-pointer"
                      />
                      <span className="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                        {t.taskNumber}
                      </span>
                      {getTypeBadge(t)}
                    </div>
                    {getStatusBadge(t.status, isOverdue)}
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2">
                      {t.title}
                    </h4>
                    {t.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                        {t.description}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <div className="flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span className="font-semibold truncate">{t.employeeName}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {t.projectId ? (
                        <>
                          <FolderKanban className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span className="truncate text-emerald-700 dark:text-emerald-400 font-medium">
                            {t.projectName}
                          </span>
                        </>
                      ) : (
                        <>
                          <Briefcase className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                          <span className="truncate text-purple-700 dark:text-purple-300 font-medium">
                            {isAr ? 'بدون مشروع (مهمة عامة)' : 'Standalone (No Project)'}
                          </span>
                        </>
                      )}
                    </div>

                    {t.location && (
                      <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                        <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span className="truncate">{t.location}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{t.dueDate}</span>
                    {t.attachments && t.attachments.length > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-indigo-500">
                        <Paperclip className="w-3 h-3" />
                        {t.attachments.length}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {getPriorityBadge(t.priority)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-3 w-8 text-center">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={handleToggleSelectAll}
                      className="w-3.5 h-3.5 rounded accent-indigo-600 cursor-pointer"
                    />
                  </th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'رقم المهمة' : 'Task #'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'عنوان المهمة ومكان التنفيذ' : 'Title & Location'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'نوع المهمة' : 'Task Type'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الموظف المكلف' : 'Employee'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'المشروع / النطاق' : 'Project'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الاستحقاق' : 'Due Date'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {filteredTasks.map(t => {
                  const isOverdue =
                    (t.status === 'pending' || t.status === 'in_progress') && t.dueDate < todayStr;
                  const isSelected = selectedIds.has(t.id);

                  return (
                    <tr
                      key={t.id}
                      onClick={() => openEditModal(t)}
                      className={`cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                        isSelected ? 'bg-indigo-50/50 dark:bg-indigo-950/20' : ''
                      }`}
                    >
                      <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(t.id)}
                          className="w-3.5 h-3.5 rounded accent-indigo-600 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                        <div>{t.taskNumber}</div>
                        <div className="mt-1">{getPriorityBadge(t.priority)}</div>
                      </td>
                      <td className="py-3 px-3 max-w-[260px]">
                        <div className="font-semibold text-slate-900 dark:text-white line-clamp-1">
                          {t.title}
                        </div>
                        {t.location && (
                          <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                            <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                            <span className="truncate">{t.location}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {getTypeBadge(t)}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {t.employeeName}
                      </td>
                      <td className="py-3 px-3 max-w-[200px]">
                        {t.projectId ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium truncate max-w-full">
                            <FolderKanban className="w-3 h-3 shrink-0" />
                            <span className="truncate">{t.projectName}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 text-[11px] font-medium">
                            <Briefcase className="w-3 h-3 shrink-0" />
                            {isAr ? 'بدون مشروع (عامة)' : 'Standalone'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        <div>{t.dueDate}</div>
                        {t.completedDate && (
                          <div className="text-[10px] text-emerald-600 dark:text-emerald-400">
                            ✓ {t.completedDate}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        {getStatusBadge(t.status, isOverdue)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD / EDIT TASK MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-slate-200 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900 z-10">
              <div className="text-start min-w-0 flex-1">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {editingTask
                    ? isAr
                      ? `تعديل المهمة (${editingTask.taskNumber})`
                      : `Edit Task (${editingTask.taskNumber})`
                    : isAr
                    ? 'إنشاء مهمة جديدة'
                    : 'Create New Task'}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isAr
                    ? 'يمكن ربط المهمة بمشروع معين أو تسجيلها كمهمة مستقلة بدون مشروع'
                    : 'Link to a specific project or record as a standalone task without a project'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingTask && (
                  <>
                    {status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => handleQuickStatusChange(editingTask, 'in_progress')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:text-indigo-300 transition-colors"
                      >
                        <PlayCircle className="w-3.5 h-3.5" />
                        <span>{isAr ? 'بدء التنفيذ' : 'Start'}</span>
                      </button>
                    )}
                    {status !== 'completed' && status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => handleQuickStatusChange(editingTask, 'completed')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'إتمام المهمة' : 'Complete'}</span>
                      </button>
                    )}
                    {status === 'completed' && (
                      <button
                        type="button"
                        onClick={() => handleQuickStatusChange(editingTask, 'in_progress')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 transition-colors"
                      >
                        <span>{isAr ? 'إعادة فتح' : 'Reopen'}</span>
                      </button>
                    )}
                  </>
                )}
                {editingTask && (
                  confirmDelete ? (
                    <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800">
                      <button
                        type="button"
                        onClick={() => {
                          deleteProjectTask(editingTask.id);
                          setIsModalOpen(false);
                        }}
                        className="px-2.5 py-1 rounded bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-2 py-1 rounded text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
                      >
                        {isAr ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveTask} className="p-5 space-y-4">
              {formError && (
                <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-300">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="hidden">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'رقم المهمة' : 'Task Number'}
                  </label>
                  <input
                    type="text"
                    required
                    readOnly
                    disabled
                    value={taskNumber}
                    title={isAr ? 'رقم المهمة ثابت ولا يمكن تعديله' : 'Task number is fixed and cannot be modified'}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                  />
                </div>

                <div>
                  <SelectOrAdd
                    entityType="task_type"
                    label={isAr ? 'نوع المهمة' : 'Task Type'}
                    value={taskTypeId}
                    onChange={setTaskTypeId}
                    options={taskTypeOptions}
                    fallbackDisplay={editingTask?.taskTypeName}
                    placeholder={isAr ? 'اختر نوع المهمة أو أضف جديد...' : 'Select or add task type...'}
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الأولوية' : 'Priority'}
                  </label>
                  <select
                    value={priority}
                    onChange={e => setPriority(e.target.value as 'low' | 'medium' | 'high')}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500"
                  >
                    <option value="high">{isAr ? 'عالية وعاجلة' : 'High'}</option>
                    <option value="medium">{isAr ? 'متوسطة' : 'Medium'}</option>
                    <option value="low">{isAr ? 'عادية' : 'Low'}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'عنوان المهمة *' : 'Task Title *'}
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder={
                    isAr
                      ? 'مثال: تصوير ميداني لموقع العميل أو تسليم مستندات...'
                      : 'e.g., On-site photography or document delivery...'
                  }
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <SelectOrAdd
                    entityType="employee"
                    label={isAr ? 'الموظف المكلف بالتنفيذ *' : 'Assigned Employee *'}
                    value={employeeId}
                    onChange={setEmployeeId}
                    options={employeeOptions}
                    placeholder={isAr ? 'اختر الموظف أو أضف موظفاً...' : 'Select or add employee...'}
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'المشروع المرتبط (اختياري)' : 'Linked Project (Optional)'}
                  </label>
                  <select
                    value={projectId}
                    onChange={e => {
                      const nextProjId = e.target.value;
                      setProjectId(nextProjId);
                      const matched = projects.find(p => p.id === nextProjId);
                      if (matched?.clientId && !clientId) {
                        setClientId(matched.clientId);
                        setClientName(matched.clientName || '');
                      }
                    }}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500"
                  >
                    <option value="">
                      {isAr ? '— بدون مشروع (مهمة مستقلة) —' : '— No Project (Standalone Task) —'}
                    </option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'مكان التنفيذ / الموقع' : 'Location / Venue'}
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={e => setLocation(e.target.value)}
                    placeholder={isAr ? 'مثال: مقر العميل - الرياض / الفرع الرئيسي...' : 'e.g., Client Site / Studio...'}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {isAr ? 'العميل (اختياري)' : 'Client (Optional)'}
                    </label>
                    {(clientId || clientName) && (
                      <button
                        type="button"
                        onClick={() => {
                          setClientId('');
                          setClientName('');
                        }}
                        className="text-[11px] text-rose-500 hover:text-rose-600 font-medium"
                      >
                        {isAr ? 'مسح العميل' : 'Clear'}
                      </button>
                    )}
                  </div>
                  <PartySearchSelect
                    type="client"
                    selectedId={clientId}
                    selectedName={clientName}
                    onSelect={party => {
                      setClientId(party.id);
                      setClientName(party.companyName || party.name);
                    }}
                    placeholder={isAr ? 'اختر عميلاً أو اتركه فارغاً...' : 'Optional client...'}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الحالة' : 'Status'}
                  </label>
                  <select
                    value={status}
                    onChange={e => {
                      const nextSt = e.target.value as ProjectTaskStatus;
                      setStatus(nextSt);
                      if (nextSt === 'completed' && !completedDate) {
                        setCompletedDate(todayStr);
                      }
                    }}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500"
                  >
                    <option value="pending">{isAr ? 'قيد الانتظار' : 'Pending'}</option>
                    <option value="in_progress">{isAr ? 'قيد التنفيذ' : 'In Progress'}</option>
                    <option value="completed">{isAr ? 'منجزة' : 'Completed'}</option>
                    <option value="cancelled">{isAr ? 'ملغاة' : 'Cancelled'}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'تاريخ التكليف' : 'Start Date'}
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'تاريخ الاستحقاق' : 'Due Date'}
                  </label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={e => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'تاريخ الإنجاز الفعلي' : 'Completed Date'}
                  </label>
                  <input
                    type="date"
                    disabled={status !== 'completed'}
                    value={status === 'completed' ? completedDate : ''}
                    onChange={e => setCompletedDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white disabled:opacity-50 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'تفاصيل المهمة والملاحظات' : 'Task Description & Notes'}
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder={isAr ? 'أدخل تفاصيل التنفيذ، المطلوب من الموظف، أو نتائج المهمة...' : 'Task details or instructions...'}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'تقرير الإنجاز / ملاحظات المتابعة' : 'Follow-up Notes'}
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder={isAr ? 'ملاحظات إضافية عند التنفيذ أو الإغلاق...' : 'Optional notes...'}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              <AttachmentsField
                attachments={attachments}
                onChange={setAttachments}
                compact
              />

              {saveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{saveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-xs"
                >
                  {editingTask
                    ? isAr
                      ? 'حفظ التعديلات'
                      : 'Save Changes'
                    : isAr
                    ? 'حفظ وإسناد المهمة'
                    : 'Create & Assign Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
