import React, { useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { WorkShift } from './types';
import { CheckCircle2, Clock, Plus, Search, Trash2, Users, X } from 'lucide-react';

const WEEK_DAYS = [
  { key: 'sat', ar: 'السبت', en: 'Sat' },
  { key: 'sun', ar: 'الأحد', en: 'Sun' },
  { key: 'mon', ar: 'الاثنين', en: 'Mon' },
  { key: 'tue', ar: 'الثلاثاء', en: 'Tue' },
  { key: 'wed', ar: 'الأربعاء', en: 'Wed' },
  { key: 'thu', ar: 'الخميس', en: 'Thu' },
  { key: 'fri', ar: 'الجمعة', en: 'Fri' }
];

export const HrShiftsTab: React.FC = () => {
  const {
    hrShifts,
    addHrShift,
    updateHrShift,
    deleteHrShift,
    employees,
    updateEmployee,
    language
  } = useErp();

  const isAr = language === 'ar';
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<WorkShift | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');

  const [code, setCode] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [graceMinutes, setGraceMinutes] = useState(15);
  const [workDays, setWorkDays] = useState<string[]>(['sun', 'mon', 'tue', 'wed', 'thu']);
  const [isDefault, setIsDefault] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [notes, setNotes] = useState('');

  // Quick assign employees modal
  const [assignShift, setAssignShift] = useState<WorkShift | null>(null);
  const [empAssignSearch, setEmpAssignSearch] = useState('');
  const [selectedEmpIds, setSelectedEmpIds] = useState<string[]>([]);
  const [assignNotice, setAssignNotice] = useState('');

  const openAddModal = () => {
    setEditingShift(null);
    setConfirmDelete(false);
    setSaveNotice('');
    setCode(`SHF-${String(hrShifts.length + 1).padStart(2, '0')}`);
    setNameAr('');
    setNameEn('');
    setStartTime('09:00');
    setEndTime('17:00');
    setGraceMinutes(15);
    setWorkDays(['sun', 'mon', 'tue', 'wed', 'thu']);
    setIsDefault(hrShifts.length === 0);
    setIsActive(true);
    setNotes('');
    setIsModalOpen(true);
  };

  const openEditModal = (shift: WorkShift) => {
    setEditingShift(shift);
    setConfirmDelete(false);
    setSaveNotice('');
    setCode(shift.code);
    setNameAr(shift.nameAr);
    setNameEn(shift.nameEn || '');
    setStartTime(shift.startTime || '09:00');
    setEndTime(shift.endTime || '17:00');
    setGraceMinutes(shift.graceMinutes ?? 15);
    setWorkDays(shift.workDays || ['sun', 'mon', 'tue', 'wed', 'thu']);
    setIsDefault(Boolean(shift.isDefault));
    setIsActive(shift.isActive);
    setNotes(shift.notes || '');
    setIsModalOpen(true);
  };

  const openAssignModal = (shift: WorkShift) => {
    setAssignShift(shift);
    setEmpAssignSearch('');
    setAssignNotice('');
    setSelectedEmpIds(employees.filter(e => e.shiftId === shift.id && !e.customShift).map(e => e.id));
    setIsModalOpen(false);
  };

  const toggleWorkDay = (dayKey: string) => {
    setWorkDays(prev => (prev.includes(dayKey) ? prev.filter(d => d !== dayKey) : [...prev, dayKey]));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim() || !code.trim()) return;

    const payload = {
      code: code.trim(),
      nameAr: nameAr.trim(),
      nameEn: nameEn.trim() || undefined,
      startTime: startTime || '09:00',
      endTime: endTime || '17:00',
      graceMinutes: Math.max(0, Number(graceMinutes) || 0),
      workDays,
      isDefault,
      isActive,
      notes: notes.trim() || undefined
    };

    if (editingShift) {
      updateHrShift(editingShift.id, payload);
      setEditingShift({ ...editingShift, ...payload });
    } else {
      const created = addHrShift(payload);
      setEditingShift(created);
      setCode(created.code);
    }
    setSaveNotice(isAr ? 'تم حفظ بيانات الوردية بنجاح' : 'Shift saved successfully');
  };

  const handleSaveAssignment = () => {
    if (!assignShift) return;
    const selectedSet = new Set(selectedEmpIds);
    employees.forEach(emp => {
      if (selectedSet.has(emp.id)) {
        updateEmployee(emp.id, {
          shiftId: assignShift.id,
          shiftName: assignShift.nameAr,
          customShift: false,
          shiftStart: assignShift.startTime,
          shiftEnd: assignShift.endTime
        });
      } else if (emp.shiftId === assignShift.id && !emp.customShift) {
        updateEmployee(emp.id, {
          shiftId: undefined,
          shiftName: undefined
        });
      }
    });
    setAssignNotice(
      isAr
        ? `تم تعيين الوردية لـ ${selectedEmpIds.length} موظف بنجاح`
        : `Shift assigned to ${selectedEmpIds.length} employees`
    );
  };

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return hrShifts.filter(
      s =>
        !q ||
        s.nameAr.toLowerCase().includes(q) ||
        (s.nameEn || '').toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q)
    );
  }, [hrShifts, searchTerm]);

  const filteredAssignEmployees = useMemo(() => {
    const q = empAssignSearch.trim().toLowerCase();
    return employees.filter(
      e =>
        !q ||
        e.name.toLowerCase().includes(q) ||
        (e.employeeCode || '').toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q)
    );
  }, [employees, empAssignSearch]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <div className="relative flex-1 max-w-md">
          <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder={isAr ? 'بحث في الوراديات بالاسم أو الكود...' : 'Search shifts by name or code...'}
            className={`w-full py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white ${
              isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
            }`}
          />
        </div>
        <button
          onClick={openAddModal}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap shrink-0 transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>{isAr ? 'إضافة وردية دوام جديدة' : 'New Work Shift'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(shift => {
          const shiftEmployees = employees.filter(e => e.shiftId === shift.id && !e.customShift);
          return (
            <div
              key={shift.id}
              onClick={() => openEditModal(shift)}
              className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-indigo-400 dark:hover:border-indigo-700 cursor-pointer transition-colors space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold">
                      {shift.code}
                    </span>
                    {shift.isDefault && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold">
                        {isAr ? 'افتراضية' : 'Default'}
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1.5">{shift.nameAr}</h4>
                  {shift.nameEn && <p className="text-[11px] text-slate-400">{shift.nameEn}</p>}
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                    shift.isActive
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                  }`}
                >
                  {shift.isActive ? (isAr ? 'نشطة' : 'Active') : isAr ? 'موقوفة' : 'Inactive'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px]">{isAr ? 'ميعاد الحضور والانصراف' : 'Shift Hours'}</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1 mt-0.5">
                    <Clock className="w-3.5 h-3.5 text-indigo-500" />
                    {shift.startTime} — {shift.endTime}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">{isAr ? 'سماح التأخير' : 'Grace Period'}</span>
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-300 mt-0.5 block">
                    {shift.graceMinutes ?? 15} {isAr ? 'دقيقة' : 'min'}
                  </span>
                </div>
              </div>

              {shift.workDays && shift.workDays.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {WEEK_DAYS.filter(d => shift.workDays?.includes(d.key)).map(d => (
                    <span
                      key={d.key}
                      className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    >
                      {isAr ? d.ar : d.en}
                    </span>
                  ))}
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 font-semibold">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  {shiftEmployees.length} {isAr ? 'موظف على هذه الوردية' : 'employees'}
                </span>
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    openAssignModal(shift);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
                >
                  {isAr ? 'تسكين موظفين' : 'Assign Staff'}
                </button>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="col-span-full py-12 text-center text-xs text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            {isAr ? 'لا توجد وراديات مطابقة للبحث' : 'No work shifts match your search'}
          </div>
        )}
      </div>

      {/* Add / Edit Shift Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden my-6">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingShift
                  ? `${isAr ? 'تعديل الوردية:' : 'Edit Shift:'} ${editingShift.nameAr}`
                  : isAr
                  ? 'إضافة وردية دوام جديدة'
                  : 'New Work Shift'}
              </h3>
              <div className="flex items-center gap-2">
                {editingShift && (
                  confirmDelete ? (
                    <div className="flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/50 px-2.5 py-1 rounded-lg">
                      <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                        {isAr ? 'تأكيد الحذف؟' : 'Delete?'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          deleteHrShift(editingShift.id);
                          setIsModalOpen(false);
                        }}
                        className="px-2 py-0.5 text-[11px] font-bold text-white bg-rose-600 rounded"
                      >
                        {isAr ? 'نعم' : 'Yes'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-2 py-0.5 text-[11px] text-slate-600 bg-white dark:bg-slate-800 rounded"
                      >
                        {isAr ? 'لا' : 'No'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg"
                      title={isAr ? 'حذف الوردية' : 'Delete Shift'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'كود الوردية' : 'Code'}
                  </label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={e => setCode(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'اسم الوردية (عربي) *' : 'Shift Name (Arabic) *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={nameAr}
                    onChange={e => setNameAr(e.target.value)}
                    placeholder={isAr ? 'مثال: الوردية الصباحية / شيفت الفتره المسائية' : 'Morning Shift'}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'بداية الدوام *' : 'Start Time *'}
                  </label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={e => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'نهاية الدوام *' : 'End Time *'}
                  </label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={e => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'سماح التأخير (دقيقة)' : 'Grace (min)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={graceMinutes}
                    onChange={e => setGraceMinutes(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAr ? 'أيام العمل الرسمية للوردية' : 'Work Days'}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {WEEK_DAYS.map(d => {
                    const selected = workDays.includes(d.key);
                    return (
                      <button
                        key={d.key}
                        type="button"
                        onClick={() => toggleWorkDay(d.key)}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                          selected
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {isAr ? d.ar : d.en}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'ملاحظات (اختياري)' : 'Notes'}
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder={isAr ? 'مثال: وردية فريق المبيعات أو خدمة العملاء' : 'Shift notes'}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isDefault}
                    onChange={e => setIsDefault(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {isAr ? 'تعيين كوردية افتراضية للموظفين الجدد' : 'Set as default shift'}
                  </span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={e => setIsActive(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {isAr ? 'وردية نشطة' : 'Active'}
                  </span>
                </label>
              </div>

              {saveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{saveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
                >
                  {isAr ? 'حفظ الوردية' : 'Save Shift'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Employees to Shift Modal */}
      {assignShift && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden my-6">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr ? 'تسكين الموظفين على:' : 'Assign Staff to:'} {assignShift.nameAr}
                </h3>
                <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {assignShift.startTime} — {assignShift.endTime}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssignShift(null)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <div className="relative">
                <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
                <input
                  type="text"
                  value={empAssignSearch}
                  onChange={e => setEmpAssignSearch(e.target.value)}
                  placeholder={isAr ? 'ابحث عن موظف بالاسم أو القسم...' : 'Search employee...'}
                  className={`w-full py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white ${
                    isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
                  }`}
                />
              </div>

              <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                {filteredAssignEmployees.map(emp => {
                  const checked = selectedEmpIds.includes(emp.id);
                  return (
                    <label
                      key={emp.id}
                      className="flex items-center justify-between gap-2 px-3 py-2.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedEmpIds(prev =>
                              prev.includes(emp.id) ? prev.filter(id => id !== emp.id) : [...prev, emp.id]
                            )
                          }
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 dark:text-white truncate">{emp.name}</div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {emp.department} · {emp.position}
                          </div>
                        </div>
                      </div>
                      {emp.customShift && (
                        <span className="px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 text-[10px] shrink-0">
                          {isAr ? 'وقت مخصص' : 'Custom time'}
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>

              {assignNotice && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{assignNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setAssignShift(null)}
                  className="px-4 py-2 font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="button"
                  onClick={handleSaveAssignment}
                  className="px-5 py-2 font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
                >
                  {isAr ? 'حفظ التسكين' : 'Save Assignment'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
