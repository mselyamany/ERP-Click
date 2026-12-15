import React, { useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { HrDepartment } from './types';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { Building2, CheckCircle2, Plus, Trash2, Users, Clock, X, Search } from 'lucide-react';

export const HrDepartmentsTab: React.FC = () => {
  const {
    hrDepartments,
    addHrDepartment,
    updateHrDepartment,
    deleteHrDepartment,
    employees,
    costCenters,
    formatCurrency,
    language
  } = useErp();

  const isAr = language === 'ar';
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<HrDepartment | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');

  const [code, setCode] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [parentDepartmentId, setParentDepartmentId] = useState('');
  const [managerId, setManagerId] = useState('');
  const [costCenterId, setCostCenterId] = useState('');
  const [defaultShiftStart, setDefaultShiftStart] = useState('09:00');
  const [defaultShiftEnd, setDefaultShiftEnd] = useState('17:00');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);

  const openAddModal = () => {
    setEditingDept(null);
    setConfirmDelete(false);
    setSaveNotice('');
    setCode(`DEP-${(hrDepartments.length + 1).toString().padStart(2, '0')}`);
    setNameAr('');
    setNameEn('');
    setParentDepartmentId('');
    setManagerId('');
    setCostCenterId('');
    setDefaultShiftStart('09:00');
    setDefaultShiftEnd('17:00');
    setDescription('');
    setIsActive(true);
    setIsModalOpen(true);
  };

  const openEditModal = (dept: HrDepartment) => {
    setEditingDept(dept);
    setConfirmDelete(false);
    setSaveNotice('');
    setCode(dept.code);
    setNameAr(dept.nameAr);
    setNameEn(dept.nameEn || '');
    setParentDepartmentId(dept.parentDepartmentId || '');
    setManagerId(dept.managerId || '');
    setCostCenterId(dept.costCenterId || '');
    setDefaultShiftStart(dept.defaultShiftStart || '09:00');
    setDefaultShiftEnd(dept.defaultShiftEnd || '17:00');
    setDescription(dept.description || '');
    setIsActive(dept.isActive);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim() || !code.trim()) return;

    const mgr = employees.find(em => em.id === managerId);
    const cc = costCenters.find(c => c.id === costCenterId);
    const costCenterName = cc ? `${cc.code} - ${isAr ? cc.nameAr : cc.nameEn || cc.nameAr}` : undefined;

    const payload = {
      code: code.trim(),
      nameAr: nameAr.trim(),
      nameEn: nameEn.trim() || undefined,
      parentDepartmentId: parentDepartmentId || undefined,
      managerId: managerId || undefined,
      managerName: mgr?.name,
      costCenterId: costCenterId || undefined,
      costCenterName,
      defaultShiftStart,
      defaultShiftEnd,
      description: description.trim() || undefined,
      isActive
    };

    if (editingDept) {
      updateHrDepartment(editingDept.id, payload);
      setEditingDept({ ...editingDept, ...payload });
    } else {
      const created = addHrDepartment(payload);
      setEditingDept(created);
      setCode(created.code);
    }
    setSaveNotice(isAr ? 'تم حفظ بيانات القسم بنجاح' : 'Department saved successfully');
  };

  const filtered = hrDepartments.filter(
    d =>
      d.nameAr.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (d.nameEn || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <div className="relative flex-1 max-w-md">
          <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder={isAr ? 'بحث بكود أو اسم القسم...' : 'Search department code or name...'}
            className={`w-full py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white ${
              isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
            }`}
          />
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{isAr ? 'إضافة قسم جديد' : 'Add Department'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(dept => {
          const deptStaff = employees.filter(
            e => e.departmentId === dept.id || e.department === dept.nameAr
          );
          const monthlyBudget = deptStaff.reduce(
            (s, e) => s + (e.basicSalary || 0) + (e.housingAllowance || 0) + (e.transportAllowance || 0),
            0
          );
          const parentDept = hrDepartments.find(p => p.id === dept.parentDepartmentId);

          return (
            <div
              key={dept.id}
              onClick={() => openEditModal(dept)}
              className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 rounded-xl shadow-xs cursor-pointer transition-all space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                        {dept.code}
                      </span>
                      {!dept.isActive && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px]">
                          {isAr ? 'معطل' : 'Inactive'}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {isAr ? dept.nameAr : dept.nameEn || dept.nameAr}
                    </h4>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-semibold tabular-nums shrink-0">
                  <Users className="w-3 h-3" />
                  {deptStaff.length}
                </span>
              </div>

              {dept.description && (
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {dept.description}
                </p>
              )}

              <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>{isAr ? 'مدير القسم:' : 'Head:'}</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {dept.managerName || '—'}
                  </span>
                </div>
                {parentDept && (
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>{isAr ? 'يتبع إدارة:' : 'Parent Dept:'}</span>
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {parentDept.nameAr}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {isAr ? 'مواعيد الدوام:' : 'Shift:'}
                  </span>
                  <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {dept.defaultShiftStart || '09:00'} — {dept.defaultShiftEnd || '17:00'}
                  </span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500">{isAr ? 'تكلفة رواتب القسم:' : 'Monthly Payroll:'}</span>
                  <span className="font-mono font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                    {formatCurrency(monthlyBudget)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="p-8 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-400">
          {isAr ? 'لا توجد أقسام مسجلة مطابقة لبحثك' : 'No departments found'}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingDept
                  ? isAr ? `تعديل بيانات القسم: ${editingDept.nameAr}` : `Edit Department: ${editingDept.nameAr}`
                  : isAr ? 'إضافة قسم / إدارة جديدة' : 'New Department'}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingDept && (
                  !confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteHrDepartment(editingDept.id);
                          setIsModalOpen(false);
                        }}
                        className="px-2.5 py-1 text-xs bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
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
              <div className="grid grid-cols-1 gap-3">
                <div className="hidden">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'كود القسم' : 'Code'} *
                  </label>
                  <input
                    type="text"
                    required
                    readOnly
                    disabled
                    value={code}
                    title={isAr ? 'كود القسم ثابت ولا يمكن تعديله' : 'Department code is fixed and cannot be modified'}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'اسم القسم (عربي)' : 'Department Name (AR)'} *
                  </label>
                  <input
                    type="text"
                    required
                    value={nameAr}
                    onChange={e => setNameAr(e.target.value)}
                    placeholder={isAr ? 'مثال: الموارد البشرية / المبيعات' : 'Sales / HR'}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الاسم بالإنجليزية' : 'Name (EN)'}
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
                    {isAr ? 'الإدارة الأم' : 'Parent Department'}
                  </label>
                  <SelectOrAdd
                    entityType="hr_department"
                    value={parentDepartmentId}
                    onChange={setParentDepartmentId}
                    options={hrDepartments
                      .filter(d => d.id !== editingDept?.id)
                      .map(d => ({
                        value: d.id,
                        label: `${d.code} - ${isAr ? d.nameAr : d.nameEn || d.nameAr}`
                      }))}
                    placeholder={isAr ? '— قسم رئيسي —' : '— Root Department —'}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'مدير / رئيس القسم' : 'Department Manager'}
                  </label>
                  <SelectOrAdd
                    entityType="employee"
                    value={managerId}
                    onChange={setManagerId}
                    options={employees.map(emp => ({
                      value: emp.id,
                      label: `${emp.name} (${emp.department})`
                    }))}
                    placeholder={isAr ? '— لم يحدد —' : '— Unassigned —'}
                    fallbackDisplay={editingDept?.managerName}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'مركز التكلفة المرتبط' : 'Cost Center'}
                  </label>
                  <SelectOrAdd
                    entityType="cost_center"
                    value={costCenterId}
                    onChange={setCostCenterId}
                    options={costCenters
                      .filter(cc => !cc.isGroup && cc.isActive)
                      .map(cc => ({
                        value: cc.id,
                        label: `${cc.code} - ${isAr ? cc.nameAr : cc.nameEn || cc.nameAr}`
                      }))}
                    placeholder={isAr ? '— بدون مركز تكلفة —' : '— None —'}
                    fallbackDisplay={editingDept?.costCenterName}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'بداية الدوام الافتراضي' : 'Default Shift Start'}
                  </label>
                  <input
                    type="time"
                    value={defaultShiftStart}
                    onChange={e => setDefaultShiftStart(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'نهاية الدوام الافتراضي' : 'Default Shift End'}
                  </label>
                  <input
                    type="time"
                    value={defaultShiftEnd}
                    onChange={e => setDefaultShiftEnd(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'الوصف والمهام' : 'Description'}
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
                  {isAr ? 'قسم نشط ومفعل' : 'Active Department'}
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
