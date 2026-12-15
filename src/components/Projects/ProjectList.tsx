import React, { useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { Project, ProjectStatus, Task } from '../../types/erp';
import {
  FolderKanban,
  Plus,
  CheckCircle2,
  Circle,
  Calendar,
  Clock,
  Trash2,
  Users,
  CheckSquare,
  X
} from 'lucide-react';
import { PartySearchSelect } from '../Common/PartySearchSelect';
import { SelectOrAdd } from '../Common/SelectOrAdd';
import { SelectionExportBar } from '../Common/SelectionExportBar';
import { NumericInput } from '../Common/NumericInput';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';

export const ProjectList: React.FC = () => {
  const {
    projects,
    addProject,
    updateProject,
    deleteProject,
    toggleTask,
    clients,
    employees,
    costCenters,
    formatCurrency,
    settings,
    language
  } = useErp();

  const isAr = language === 'ar';
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [confirmDeleteProject, setConfirmDeleteProject] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Form states
  const [title, setTitle] = useState('');
  const [clientId, setClientId] = useState('');
  const [budget, setBudget] = useState(0);
  const [spent, setSpent] = useState(0);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [deadline, setDeadline] = useState(new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]);
  const [status, setStatus] = useState<ProjectStatus>('in_progress');
  const [costCenterId, setCostCenterId] = useState('');
  const [description, setDescription] = useState('');
  const [tasks, setTasks] = useState<Task[]>([
    { id: 't-1', title: '', completed: false, priority: 'high' }
  ]);

  const openAddModal = () => {
    setEditingProject(null);
    setConfirmDeleteProject(false);
    setSaveNotice('');
    setTitle('');
    setClientId('');
    setBudget(0);
    setSpent(0);
    setStartDate(new Date().toISOString().split('T')[0]);
    setDeadline(new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]);
    setStatus('in_progress');
    setCostCenterId('');
    setDescription('');
    setTasks([
      { id: 't-' + Date.now(), title: isAr ? 'المرحلة الأولى وتجهيز المتطلبات' : 'Initial requirements', completed: false, priority: 'high' }
    ]);
    setIsModalOpen(true);
  };

  const openEditModal = (proj: Project) => {
    setEditingProject(proj);
    setConfirmDeleteProject(false);
    setSaveNotice('');
    setTitle(proj.title);
    setClientId(proj.clientId || '');
    setBudget(proj.budget);
    setSpent(proj.spent);
    setStartDate(proj.startDate);
    setDeadline(proj.deadline);
    setStatus(proj.status);
    setCostCenterId(proj.costCenterId || '');
    setDescription(proj.description || '');
    setTasks(proj.tasks);
    setIsModalOpen(true);
  };

  const handleAddTaskField = () => {
    setTasks(prev => [
      ...prev,
      { id: 't-' + Date.now(), title: '', completed: false, priority: 'medium' }
    ]);
  };

  const handleRemoveTaskField = (idx: number) => {
    setTasks(prev => prev.filter((_, i) => i !== idx));
  };

  const handleTaskChange = <K extends keyof Task>(idx: number, field: K, val: Task[K]) => {
    setTasks(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: val };
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const selectedClient = clients.find(c => c.id === clientId);
    const selectedCC = costCenters.find(cc => cc.id === costCenterId);
    const validTasks = tasks.filter(t => t.title.trim() !== '');
    const completedCount = validTasks.filter(t => t.completed).length;
    const progressPercent = validTasks.length > 0 ? Math.round((completedCount / validTasks.length) * 100) : 0;

    const payload = {
      title,
      clientId: clientId || undefined,
      clientName: selectedClient ? (selectedClient.companyName || selectedClient.name) : (isAr ? 'مشروع داخلي' : 'Internal Project'),
      budget: Number(budget),
      spent: Number(spent),
      startDate,
      deadline,
      status,
      progressPercent,
      tasks: validTasks,
      costCenterId: costCenterId || undefined,
      costCenterName: selectedCC ? `${selectedCC.code} - ${isAr ? selectedCC.nameAr : selectedCC.nameEn || selectedCC.nameAr}` : undefined,
      description
    };

    if (editingProject) {
      updateProject(editingProject.id, payload);
      setEditingProject({ ...editingProject, ...payload });
    } else {
      const created = addProject(payload);
      setEditingProject(created);
    }
    setSaveNotice(isAr ? 'تم حفظ بيانات المشروع بنجاح' : 'Project saved successfully');
  };

  const getStatusBadge = (st: ProjectStatus) => {
    switch (st) {
      case 'completed':
        return <span className="text-emerald-700 dark:text-emerald-400 font-medium text-xs">{isAr ? 'مكتمل' : 'Completed'}</span>;
      case 'in_progress':
        return <span className="text-indigo-700 dark:text-indigo-400 font-medium text-xs">{isAr ? 'قيد التنفيذ' : 'In Progress'}</span>;
      case 'review':
        return <span className="text-amber-700 dark:text-amber-400 font-medium text-xs">{isAr ? 'مراجعة وتدقيق' : 'Review'}</span>;
      case 'planning':
        return <span className="text-blue-700 dark:text-blue-400 font-medium text-xs">{isAr ? 'تخطيط' : 'Planning'}</span>;
      default:
        return <span className="text-slate-500 font-medium text-xs">{isAr ? 'معلق' : 'On Hold'}</span>;
    }
  };

  const getStatusPlainText = (st: ProjectStatus) => {
    switch (st) {
      case 'completed': return isAr ? 'مكتمل' : 'Completed';
      case 'in_progress': return isAr ? 'قيد التنفيذ' : 'In Progress';
      case 'review': return isAr ? 'مراجعة وتدقيق' : 'Review';
      case 'planning': return isAr ? 'تخطيط' : 'Planning';
      default: return isAr ? 'معلق' : 'On Hold';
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
  const visibleSelectedCount = projects.filter(p => selectedIds.has(p.id)).length;
  const allVisibleSelected = projects.length > 0 && visibleSelectedCount === projects.length;
  const handleToggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(projects.map(p => p.id)));
    }
  };
  const handleDeleteSelectedProjects = () => {
    const idsToDelete = projects.filter(p => selectedIds.has(p.id)).map(p => p.id);
    idsToDelete.forEach(id => deleteProject(id));
    setSelectedIds(prev => {
      const next = new Set(prev);
      idsToDelete.forEach(id => next.delete(id));
      return next;
    });
  };
  const buildProjectsExport = () => {
    const records = getExportRecords(projects, selectedIds);
    const title = isAr ? 'قائمة المشاريع والمهام' : 'Projects Directory';
    const columns = [
      { header: isAr ? 'اسم المشروع' : 'Project Title', key: 'title' },
      { header: isAr ? 'العميل' : 'Client', key: 'clientName' },
      { header: isAr ? 'مركز التكلفة' : 'Cost Center', key: 'costCenterName' },
      { header: isAr ? 'الميزانية' : 'Budget', key: 'budget' },
      { header: isAr ? 'نسبة الإنجاز %' : 'Progress %', key: 'progressPercent' },
      { header: isAr ? 'تاريخ التسليم' : 'Deadline', key: 'deadline' },
      { header: isAr ? 'الحالة' : 'Status', key: 'statusLabel' }
    ];
    const rows = records.map(p => ({
      title: p.title,
      clientName: p.clientName,
      costCenterName: p.costCenterName || '-',
      budget: p.budget,
      progressPercent: `${p.progressPercent}%`,
      deadline: p.deadline,
      statusLabel: getStatusPlainText(p.status)
    }));
    return { title, columns, rows };
  };

  return (
    <div className="space-y-4">
      {/* Top Header */}
      <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {isAr ? 'إدارة المشاريع والمهام التعاقدية' : 'Projects & Deliverables'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'متابعة خطط العمل ومراحل التسليم وتكلفة كل مشروع' : 'Monitor milestones, tasks, and budgets'}
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="flex items-center gap-1.5 py-2 px-3.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{isAr ? 'مشروع جديد' : 'New Project'}</span>
        </button>
      </div>

      <SelectionExportBar
        totalCount={projects.length}
        selectedCount={visibleSelectedCount}
        onToggleSelectAll={handleToggleSelectAll}
        onClearSelection={() => setSelectedIds(new Set())}
        onExportExcel={() => {
          const { title, columns, rows } = buildProjectsExport();
          exportToExcel({
            fileName: `projects-${new Date().toISOString().split('T')[0]}`,
            sheetName: title,
            columns,
            rows,
            isAr
          });
        }}
        onExportPdf={() => {
          const { title, columns, rows } = buildProjectsExport();
          triggerPdfExport({
            title,
            companyName: settings.name,
            companyNameEn: settings.nameEn,
            taxNumber: settings.taxNumber,
            isAr,
            columns,
            rows
          });
        }}
        onDeleteSelected={handleDeleteSelectedProjects}
        isAr={isAr}
      />

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {projects.map(project => {
          const completedTasks = project.tasks.filter(t => t.completed).length;
          const isSelected = selectedIds.has(project.id);

          return (
            <div
              key={project.id}
              onClick={() => openEditModal(project)}
              className={`p-5 bg-white dark:bg-slate-900 border rounded-xl space-y-4 flex flex-col justify-between transition-colors cursor-pointer ${
                isSelected
                  ? 'border-indigo-500 ring-1 ring-indigo-500/30 bg-indigo-50/20 dark:bg-indigo-950/10'
                  : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
              }`}
            >
              <div>
                {/* Title & Status */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onClick={e => e.stopPropagation()}
                      onChange={() => toggleSelect(project.id)}
                      className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1">
                        {project.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                        {project.clientName}
                      </p>
                      {project.costCenterName && (
                        <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium mt-0.5">
                          {isAr ? 'مركز التكلفة: ' : 'Cost Center: '}{project.costCenterName}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="shrink-0">{getStatusBadge(project.status)}</div>
                </div>

                {project.description && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 line-clamp-2">
                    {project.description}
                  </p>
                )}

                {/* Progress Bar */}
                <div className="mt-4 space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <span>{isAr ? 'نسبة الإنجاز' : 'Progress'}</span>
                    <span className="tabular-nums font-mono">%{project.progressPercent}</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                      style={{ width: `${project.progressPercent}%` }}
                    />
                  </div>
                </div>

                {/* Tasks List */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold">
                    <span>{isAr ? 'قائمة المهام' : 'Checklist'}</span>
                    <span className="tabular-nums">
                      {completedTasks} / {project.tasks.length} {isAr ? 'منجز' : 'done'}
                    </span>
                  </div>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pe-1" onClick={e => e.stopPropagation()}>
                    {project.tasks.map(task => (
                      <button
                        key={task.id}
                        onClick={() => toggleTask(project.id, task.id)}
                        className="w-full flex items-center gap-2 p-1.5 rounded hover:bg-slate-50 dark:hover:bg-slate-800/50 text-start transition-colors group"
                      >
                        {task.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-indigo-500 shrink-0" />
                        )}
                        <span
                          className={`text-xs truncate flex-1 ${
                            task.completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {task.title}
                        </span>
                        {task.assignedTo && (
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {task.assignedTo.split(' ')[0]}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom Budget & Timeline */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex justify-between text-xs">
                  <div className="text-slate-500">
                    <span>{isAr ? 'الميزانية:' : 'Budget:'}</span>{' '}
                    <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                      {formatCurrency(project.budget)}
                    </span>
                  </div>
                  <div className="text-slate-500 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span className="tabular-nums">{project.deadline}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Project Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 max-h-[90vh] flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingProject ? (isAr ? 'تعديل بيانات المشروع' : 'Edit Project') : (isAr ? 'بدء مشروع جديد' : 'New Project')}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingProject && (
                  !confirmDeleteProject ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteProject(true)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteProject(editingProject.id);
                          setIsModalOpen(false);
                          setEditingProject(null);
                          setConfirmDeleteProject(false);
                        }}
                        className="px-2.5 py-1 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteProject(false)}
                        className="px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                      >
                        {isAr ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'عنوان المشروع / التعاقد' : 'Project Title'}
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder={isAr ? 'مثال: تطوير منصة التجارة الإلكترونية' : 'e.g. Website revamp'}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'العميل' : 'Client'}
                  </label>
                  <PartySearchSelect
                    type="client"
                    selectedId={clientId}
                    onSelect={party => setClientId(party.id)}
                    placeholder={isAr ? 'اختر عميل أو أضف جديد (اختياري)...' : 'Select client or add new (optional)...'}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'حالة المشروع' : 'Status'}
                  </label>
                  <select
                    value={status}
                    onChange={e => setStatus(e.target.value as ProjectStatus)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="planning">{isAr ? 'تخطيط وتجهيز' : 'Planning'}</option>
                    <option value="in_progress">{isAr ? 'قيد التنفيذ' : 'In Progress'}</option>
                    <option value="review">{isAr ? 'مراجعة وتدقيق' : 'Review'}</option>
                    <option value="completed">{isAr ? 'مكتمل' : 'Completed'}</option>
                    <option value="on_hold">{isAr ? 'معلق مؤقتاً' : 'On Hold'}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الميزانية المعتمدة' : 'Budget'}
                  </label>
                  <NumericInput
                    min={0}
                    value={budget}
                    onChange={setBudget}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الموعد النهائي للتسليم' : 'Deadline'}
                  </label>
                  <input
                    type="date"
                    required
                    value={deadline}
                    onChange={e => setDeadline(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'مركز التكلفة' : 'Cost Center'}
                  </label>
                  <SelectOrAdd
                    entityType="cost_center"
                    compact
                    value={costCenterId}
                    onChange={setCostCenterId}
                    allowAllOption={{ value: '', label: isAr ? '— بدون مركز تكلفة —' : '— None —' }}
                    options={costCenters
                      .filter(cc => !cc.isGroup && cc.isActive)
                      .map(cc => ({
                        value: cc.id,
                        label: `${cc.code} - ${isAr ? cc.nameAr : cc.nameEn || cc.nameAr}`
                      }))}
                    placeholder={isAr ? 'اختر مركز التكلفة...' : 'Select cost center...'}
                  />
                </div>
              </div>

              {/* Tasks Editor */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {isAr ? 'مهام ومراحل المشروع' : 'Tasks & Milestones'}
                  </label>
                  <button
                    type="button"
                    onClick={handleAddTaskField}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    +{isAr ? 'إضافة مهمة' : 'Add task'}
                  </button>
                </div>
                <div className="space-y-2">
                  {tasks.map((task, idx) => (
                    <div key={task.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={task.title}
                        onChange={e => handleTaskChange(idx, 'title', e.target.value)}
                        placeholder={isAr ? `مهمة ${idx + 1}...` : `Task ${idx + 1}...`}
                        className="flex-1 px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                      <div className="w-40">
                        <SelectOrAdd
                          entityType="employee"
                          compact
                          value={employees.find(e => e.name === task.assignedTo)?.id || ''}
                          fallbackDisplay={task.assignedTo || ''}
                          allowAllOption={{ value: '', label: isAr ? 'المسؤول' : 'Assignee' }}
                          onChange={empId => {
                            const emp = employees.find(e => e.id === empId);
                            handleTaskChange(idx, 'assignedTo', emp ? emp.name : '');
                          }}
                          onCreated={emp => handleTaskChange(idx, 'assignedTo', emp?.name || '')}
                          options={employees.map(emp => ({
                            value: emp.id,
                            label: emp.name
                          }))}
                          placeholder={isAr ? 'المسؤول...' : 'Assignee...'}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveTaskField(idx)}
                        className="text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'ملاحظات وتفاصيل إضافية' : 'Notes'}
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              {saveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{saveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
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
