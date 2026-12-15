import React, { useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { HrCategory, HrCategoryScope } from './types';
import { AlertTriangle, Award, CalendarCheck, CheckCircle2, Plus, Receipt, Search, Tags, Trash2, X } from 'lucide-react';

export const HrCategoriesTab: React.FC = () => {
  const {
    hrCategories,
    addHrCategory,
    updateHrCategory,
    deleteHrCategory,
    language
  } = useErp();

  const isAr = language === 'ar';
  const [scopeFilter, setScopeFilter] = useState<'all' | HrCategoryScope>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<HrCategory | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');

  const [code, setCode] = useState('');
  const [scope, setScope] = useState<HrCategoryScope>('expense');
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);

  const scopeMeta: Record<
    HrCategoryScope,
    { ar: string; en: string; cls: string; icon: React.FC<{ className?: string }> }
  > = {
    penalty: {
      ar: 'جزاءات وخصومات',
      en: 'Penalties & Deductions',
      cls: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
      icon: AlertTriangle
    },
    bonus: {
      ar: 'مكافآت وحوافز',
      en: 'Bonuses & Incentives',
      cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
      icon: Award
    },
    expense: {
      ar: 'مصروفات وعُهد الموظفين',
      en: 'Employee Expenses',
      cls: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
      icon: Receipt
    },
    leave: {
      ar: 'أنواع الإجازات الإضافية',
      en: 'Custom Leave Types',
      cls: 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
      icon: CalendarCheck
    }
  };

  const counts = useMemo(
    () => ({
      all: hrCategories.length,
      penalty: hrCategories.filter(c => c.scope === 'penalty').length,
      bonus: hrCategories.filter(c => c.scope === 'bonus').length,
      expense: hrCategories.filter(c => c.scope === 'expense').length,
      leave: hrCategories.filter(c => c.scope === 'leave').length
    }),
    [hrCategories]
  );

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return hrCategories.filter(cat => {
      if (scopeFilter !== 'all' && cat.scope !== scopeFilter) return false;
      if (q) {
        return (
          cat.nameAr.toLowerCase().includes(q) ||
          (cat.nameEn || '').toLowerCase().includes(q) ||
          cat.code.toLowerCase().includes(q) ||
          (cat.description || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [hrCategories, scopeFilter, searchTerm]);

  const openAddModal = () => {
    const targetScope: HrCategoryScope = scopeFilter === 'all' ? 'expense' : scopeFilter;
    const prefix =
      targetScope === 'penalty'
        ? 'PEN'
        : targetScope === 'bonus'
        ? 'BON'
        : targetScope === 'leave'
        ? 'LV'
        : 'EXP';
    const nextNum = String(hrCategories.filter(c => c.scope === targetScope).length + 1).padStart(2, '0');
    setEditingCat(null);
    setConfirmDelete(false);
    setSaveNotice('');
    setCode(`${prefix}-${nextNum}`);
    setScope(targetScope);
    setNameAr('');
    setNameEn('');
    setDescription('');
    setIsActive(true);
    setIsModalOpen(true);
  };

  const openEditModal = (cat: HrCategory) => {
    setEditingCat(cat);
    setConfirmDelete(false);
    setSaveNotice('');
    setCode(cat.code);
    setScope(cat.scope);
    setNameAr(cat.nameAr);
    setNameEn(cat.nameEn || '');
    setDescription(cat.description || '');
    setIsActive(cat.isActive);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !nameAr.trim()) return;

    const payload = {
      code: code.trim(),
      scope,
      nameAr: nameAr.trim(),
      nameEn: nameEn.trim() || nameAr.trim(),
      description: description.trim() || undefined,
      isActive
    };

    if (editingCat) {
      updateHrCategory(editingCat.id, payload);
      setEditingCat({ ...editingCat, ...payload });
    } else {
      const created = addHrCategory(payload);
      setEditingCat(created);
      setCode(created.code);
    }
    setSaveNotice(isAr ? 'تم حفظ التصنيف بنجاح' : 'Category saved successfully');
  };

  return (
    <div className="space-y-4">
      {/* Scope Filter Cards / Header */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
        {(
          [
            { key: 'all', ar: 'كل التصنيفات (بيانات رئيسية)', en: 'All Categories' },
            { key: 'penalty', ar: 'تصنيفات الجزاءات والخصومات', en: 'Penalty Categories' },
            { key: 'bonus', ar: 'تصنيفات المكافآت والحوافز', en: 'Bonus Categories' },
            { key: 'expense', ar: 'تصنيفات مصروفات الموظف', en: 'Expense Categories' },
            { key: 'leave', ar: 'أنواع الإجازات المخصصة', en: 'Custom Leave Types' }
          ] as Array<{ key: 'all' | HrCategoryScope; ar: string; en: string }>
        ).map(item => {
          const active = scopeFilter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setScopeFilter(item.key)}
              className={`p-3.5 rounded-xl border text-start transition-colors ${
                active
                  ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-400 dark:border-indigo-700'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              <span className="text-slate-500 dark:text-slate-400 block">{isAr ? item.ar : item.en}</span>
              <span className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1 block">
                {counts[item.key]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <div className="relative flex-1 max-w-md">
          <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder={isAr ? 'بحث بالكود أو اسم التصنيف...' : 'Search code or category name...'}
            className={`w-full py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white ${
              isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
            }`}
          />
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>{isAr ? 'إضافة تصنيف جديد' : 'Add Category'}</span>
        </button>
      </div>

      {/* Master Data Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
          <Tags className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {isAr ? 'دليل التصنيفات الرئيسية للموارد البشرية' : 'HR Master Categories'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isAr
                ? 'بيانات رئيسية مرجعية تُستخدم في تسجيل الجزاءات والمكافآت ومصروفات الموظفين'
                : 'Master reference classifications used across HR penalties, bonuses & expense claims'}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
              <tr>
                <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'الكود' : 'Code'}</th>
                <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'اسم التصنيف (عربي)' : 'Name (AR)'}</th>
                <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'الاسم بالإنجليزية' : 'Name (EN)'}</th>
                <th className="py-2.5 px-4 text-center font-semibold">{isAr ? 'النطاق / الاستخدام' : 'Scope'}</th>
                <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'الوصف' : 'Description'}</th>
                <th className="py-2.5 px-4 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filtered.map(cat => {
                const sm = scopeMeta[cat.scope];
                return (
                  <tr
                    key={cat.id}
                    onClick={() => openEditModal(cat)}
                    className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {cat.code}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                      {cat.nameAr}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      {cat.nameEn || '—'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${sm.cls}`}>
                        {isAr ? sm.ar : sm.en}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 max-w-xs truncate">
                      {cat.description || '—'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          cat.isActive
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {cat.isActive ? (isAr ? 'نشط' : 'Active') : isAr ? 'معطل' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    {isAr ? 'لا توجد تصنيفات مسجلة مطابقة للبحث' : 'No categories found'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex-1 min-w-0 truncate">
                {editingCat
                  ? isAr ? `تعديل التصنيف: ${editingCat.nameAr}` : `Edit Category: ${editingCat.nameAr}`
                  : isAr ? 'إضافة تصنيف رئيسي جديد' : 'New Master Category'}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingCat && (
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
                          deleteHrCategory(editingCat.id);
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

            <form onSubmit={handleSave} className="p-6 space-y-3.5 text-xs">
              <div className="grid grid-cols-1 gap-3">
                <div className="hidden">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الكود' : 'Code'} *
                  </label>
                  <input
                    type="text"
                    required
                    readOnly
                    disabled
                    value={code}
                    title={isAr ? 'الكود ثابت ولا يمكن تعديله' : 'Code is fixed and cannot be modified'}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'النطاق / الاستخدام' : 'Category Scope'} *
                  </label>
                  <select
                    value={scope}
                    onChange={e => setScope(e.target.value as HrCategoryScope)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="penalty">{isAr ? 'جزاءات وخصومات' : 'Penalties & Deductions'}</option>
                    <option value="bonus">{isAr ? 'مكافآت وحوافز' : 'Bonuses & Incentives'}</option>
                    <option value="expense">{isAr ? 'مصروفات وعُهد الموظفين' : 'Employee Expenses'}</option>
                    <option value="leave">{isAr ? 'أنواع الإجازات المخصصة' : 'Custom Leave Types'}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'اسم التصنيف (عربي)' : 'Name (Arabic)'} *
                </label>
                <input
                  type="text"
                  required
                  value={nameAr}
                  onChange={e => setNameAr(e.target.value)}
                  placeholder={isAr ? 'مثال: بدل مأمورية / جزاء إداري' : 'Category name'}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'الاسم بالإنجليزية (اختياري)' : 'Name (English)'}
                </label>
                <input
                  type="text"
                  value={nameEn}
                  onChange={e => setNameEn(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'الوصف / القواعد' : 'Description'}
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={e => setIsActive(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                />
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {isAr ? 'تصنيف نشط ومفعل في القوائم' : 'Active'}
                </span>
              </label>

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
