import React, { useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { TaskTypeMaster } from './types';
import { Tags, Plus, Search, Trash2, X, CheckCircle2, XCircle } from 'lucide-react';

export const TASK_TYPE_COLOR_CLASSES: Record<
  NonNullable<TaskTypeMaster['color']>,
  { ar: string; en: string; cls: string }
> = {
  indigo: {
    ar: 'أزرق نيلي',
    en: 'Indigo',
    cls: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/70'
  },
  purple: {
    ar: 'بنفسجي',
    en: 'Purple',
    cls: 'bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 border-purple-200 dark:border-purple-800/70'
  },
  amber: {
    ar: 'كهرماني',
    en: 'Amber',
    cls: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800/70'
  },
  sky: {
    ar: 'سماوي',
    en: 'Sky',
    cls: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 border-sky-200 dark:border-sky-800/70'
  },
  teal: {
    ar: 'تركواز',
    en: 'Teal',
    cls: 'bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300 border-teal-200 dark:border-teal-800/70'
  },
  emerald: {
    ar: 'أخضر',
    en: 'Emerald',
    cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70'
  },
  rose: {
    ar: 'أحمر وردي',
    en: 'Rose',
    cls: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200 dark:border-rose-800/70'
  },
  slate: {
    ar: 'رمادي',
    en: 'Slate',
    cls: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'
  }
};

export const TaskTypesTab: React.FC = () => {
  const {
    taskTypes,
    projectTasks,
    addTaskType,
    updateTaskType,
    deleteTaskType,
    language
  } = useErp();

  const isAr = language === 'ar';
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<TaskTypeMaster | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');

  const [code, setCode] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<NonNullable<TaskTypeMaster['color']>>('indigo');
  const [isActive, setIsActive] = useState(true);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return taskTypes.filter(tt => {
      if (statusFilter === 'active' && !tt.isActive) return false;
      if (statusFilter === 'inactive' && tt.isActive) return false;
      if (!q) return true;
      return (
        tt.code.toLowerCase().includes(q) ||
        tt.nameAr.toLowerCase().includes(q) ||
        (tt.nameEn || '').toLowerCase().includes(q) ||
        (tt.description || '').toLowerCase().includes(q)
      );
    });
  }, [taskTypes, searchTerm, statusFilter]);

  const usageCountMap = useMemo(() => {
    const map = new Map<string, number>();
    projectTasks.forEach(t => {
      const key = t.taskTypeId || t.taskType;
      const matched = taskTypes.find(
        tt =>
          tt.id === key ||
          tt.id.endsWith(`-${key}`) ||
          tt.code.toLowerCase() === String(key).toLowerCase()
      );
      if (matched) {
        map.set(matched.id, (map.get(matched.id) || 0) + 1);
      }
    });
    return map;
  }, [projectTasks, taskTypes]);

  const openAddModal = () => {
    setEditingItem(null);
    setConfirmDelete(false);
    setSaveNotice('');
    setCode(`TSK-${String(taskTypes.length + 1).padStart(2, '0')}`);
    setNameAr('');
    setNameEn('');
    setDescription('');
    setColor('indigo');
    setIsActive(true);
    setIsModalOpen(true);
  };

  const openEditModal = (tt: TaskTypeMaster) => {
    setEditingItem(tt);
    setConfirmDelete(false);
    setSaveNotice('');
    setCode(tt.code);
    setNameAr(tt.nameAr);
    setNameEn(tt.nameEn || '');
    setDescription(tt.description || '');
    setColor(tt.color || 'indigo');
    setIsActive(tt.isActive);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !nameAr.trim()) return;

    const payload = {
      code: code.trim(),
      nameAr: nameAr.trim(),
      nameEn: nameEn.trim() || nameAr.trim(),
      description: description.trim() || undefined,
      color,
      isActive
    };

    if (editingItem) {
      updateTaskType(editingItem.id, payload);
      setEditingItem({ ...editingItem, ...payload });
    } else {
      const created = addTaskType(payload);
      setEditingItem(created);
      setCode(created.code);
    }
    setSaveNotice(isAr ? 'تم حفظ نوع المهمة بنجاح' : 'Task type saved successfully');
  };

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Tags className="w-4 h-4 text-indigo-500" />
            <span>{isAr ? 'البيانات الرئيسية لأنواع المهام' : 'Task Types Master Data'}</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {isAr
              ? 'إدارة وتصنيف أنواع المهام المستخدمة عند إسناد المهام للموظفين وفي تقارير الأداء'
              : 'Configure task types used when assigning tasks and generating performance reports'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px]">
            <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder={isAr ? 'بحث بالكود أو الاسم...' : 'Search code or name...'}
              className={`w-full py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500 ${
                isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
              }`}
            />
          </div>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
            className="py-1.5 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
          >
            <option value="all">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
            <option value="active">{isAr ? 'نشط فقط' : 'Active Only'}</option>
            <option value="inactive">{isAr ? 'معطل' : 'Inactive'}</option>
          </select>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'إضافة نوع مهمة' : 'Add Task Type'}</span>
          </button>
        </div>
      </div>

      {/* Master Data Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'الكود' : 'Code'}</th>
                <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'اسم نوع المهمة' : 'Task Type Name'}</th>
                <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'الوصف' : 'Description'}</th>
                <th className="py-2.5 px-4 text-center font-semibold">{isAr ? 'المهام المرتبطة' : 'Tasks Count'}</th>
                <th className="py-2.5 px-4 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filtered.map(tt => {
                const colorMeta = TASK_TYPE_COLOR_CLASSES[tt.color || 'indigo'] || TASK_TYPE_COLOR_CLASSES.indigo;
                const count = usageCountMap.get(tt.id) || 0;
                return (
                  <tr
                    key={tt.id}
                    onClick={() => openEditModal(tt)}
                    className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                      {tt.code}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className={`px-2.5 py-0.5 rounded-md border text-[11px] font-semibold ${colorMeta.cls}`}>
                          {isAr ? tt.nameAr : tt.nameEn || tt.nameAr}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {isAr ? tt.nameEn : tt.nameAr}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 max-w-xs truncate">
                      {tt.description || '—'}
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold tabular-nums text-slate-700 dark:text-slate-300">
                      {count}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      {tt.isActive ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                          <CheckCircle2 className="w-3 h-3" />
                          {isAr ? 'نشط' : 'Active'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          <XCircle className="w-3 h-3" />
                          {isAr ? 'معطل' : 'Inactive'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    {isAr ? 'لا توجد أنواع مهام مطابقة' : 'No matching task types'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Task Type Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl shadow-xl overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingItem
                  ? isAr
                    ? `تعديل نوع المهمة (${editingItem.code})`
                    : `Edit Task Type (${editingItem.code})`
                  : isAr
                  ? 'إضافة نوع مهمة جديد'
                  : 'Add New Task Type'}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingItem && (
                  confirmDelete ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteTaskType(editingItem.id);
                          setIsModalOpen(false);
                        }}
                        className="px-2.5 py-1 rounded bg-rose-600 text-white text-xs font-semibold"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-2 py-1 rounded text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        {isAr ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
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

            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div className="grid grid-cols-1 gap-3">
                <div className="hidden">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الكود *' : 'Code *'}
                  </label>
                  <input
                    type="text"
                    required
                    readOnly
                    disabled
                    value={code}
                    title={isAr ? 'الكود ثابت ولا يمكن تعديله' : 'Code is fixed and cannot be modified'}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'لون التمييز' : 'Color'}
                  </label>
                  <select
                    value={color}
                    onChange={e => setColor(e.target.value as NonNullable<TaskTypeMaster['color']>)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    {(Object.keys(TASK_TYPE_COLOR_CLASSES) as NonNullable<TaskTypeMaster['color']>[]).map(cKey => (
                      <option key={cKey} value={cKey}>
                        {isAr ? TASK_TYPE_COLOR_CLASSES[cKey].ar : TASK_TYPE_COLOR_CLASSES[cKey].en}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'اسم نوع المهمة (عربي) *' : 'Task Type Name (AR) *'}
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={nameAr}
                  onChange={e => setNameAr(e.target.value)}
                  placeholder={isAr ? 'مثال: تصوير ميداني / زيارة عميل / تسليم...' : 'Task type name'}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'الاسم بالإنجليزية (اختياري)' : 'Name (English)'}
                </label>
                <input
                  type="text"
                  value={nameEn}
                  onChange={e => setNameEn(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'الوصف' : 'Description'}
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={e => setIsActive(e.target.checked)}
                  className="w-4 h-4 rounded accent-indigo-600"
                />
                <span>{isAr ? 'نوع مهمة نشط ومفعل في الاختيارات' : 'Active in task assignment dropdown'}</span>
              </label>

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
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs"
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
