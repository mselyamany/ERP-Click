import React, { useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { AttendanceRecord, AttendanceStatus } from './types';
import { computeShiftMetrics, resolveEmployeeShiftTimes, summarizeEmployeeMonthAttendance } from './hrLogic';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { exportToExcel, getExportRecords, triggerPdfExport, ExportColumn } from '../../utils/exportUtils';
import {
  Calendar,
  Clock,
  Plus,
  Users,
  CheckCircle2,
  X,
  Trash2,
  ListChecks,
  Search,
  Fingerprint,
  RefreshCw,
  AlertTriangle
} from 'lucide-react';
import { HrBiometricTab } from './HrBiometricTab';

export const HrAttendanceTab: React.FC = () => {
  const {
    employees,
    hrDepartments,
    hrShifts,
    attendanceRecords,
    upsertAttendanceRecord,
    bulkMarkAttendance,
    deleteAttendanceRecord,
    biometricDevices,
    isBiometricSyncing,
    syncBiometricDevicesNow,
    settings,
    language
  } = useErp();

  const isAr = language === 'ar';
  const todayIso = new Date().toISOString().split('T')[0];
  const currentMonthIso = todayIso.slice(0, 7);

  const [viewMode, setViewMode] = useState<'log' | 'monthly_summary' | 'biometric'>('log');
  const [bioSyncNotice, setBioSyncNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [filterMode, setFilterMode] = useState<'month' | 'date' | 'all'>('month');
  const [filterDate, setFilterDate] = useState(todayIso);
  const [filterMonth, setFilterMonth] = useState(currentMonthIso);
  const [filterEmployeeId, setFilterEmployeeId] = useState('all');
  const [filterDept, setFilterDept] = useState('all');
  const [filterStatus, setFilterStatus] = useState<'all' | AttendanceStatus>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Single record modal
  const [isSingleModalOpen, setIsSingleModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [recDate, setRecDate] = useState(todayIso);
  const [recEmployeeId, setRecEmployeeId] = useState('');
  const [recStatus, setRecStatus] = useState<AttendanceStatus>('present');
  const [recCheckIn, setRecCheckIn] = useState('09:00');
  const [recCheckOut, setRecCheckOut] = useState('17:00');
  const [recNotes, setRecNotes] = useState('');
  const [singleSaveNotice, setSingleSaveNotice] = useState<string | null>(null);
  const [confirmDeleteSingle, setConfirmDeleteSingle] = useState(false);

  // Bulk mark attendance modal
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkDate, setBulkDate] = useState(todayIso);
  const [bulkRows, setBulkRows] = useState<
    Record<
      string,
      { status: AttendanceStatus; checkIn: string; checkOut: string; notes: string }
    >
  >({});

  const activeEmployees = useMemo(() => employees.filter(e => e.isActive), [employees]);

  const statusMeta: Record<
    AttendanceStatus,
    { ar: string; en: string; cls: string }
  > = {
    present: {
      ar: 'حاضر بالمقر',
      en: 'Present',
      cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
    },
    remote: {
      ar: 'عمل عن بعد',
      en: 'Remote',
      cls: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
    },
    half_day: {
      ar: 'نصف يوم',
      en: 'Half Day',
      cls: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
    },
    leave: {
      ar: 'إجازة',
      en: 'On Leave',
      cls: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
    },
    absent: {
      ar: 'غائب',
      en: 'Absent',
      cls: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
    }
  };

  const filteredRecords = useMemo(() => {
    return attendanceRecords
      .filter(rec => {
        if (filterMode === 'date' && rec.date !== filterDate) return false;
        if (filterMode === 'month' && !rec.date.startsWith(filterMonth)) return false;
        if (filterEmployeeId !== 'all' && rec.employeeId !== filterEmployeeId) return false;
        if (filterDept !== 'all' && rec.department !== filterDept) return false;
        if (filterStatus !== 'all' && rec.status !== filterStatus) return false;
        if (searchTerm.trim()) {
          const q = searchTerm.toLowerCase();
          if (
            !rec.employeeName.toLowerCase().includes(q) &&
            !rec.department.toLowerCase().includes(q) &&
            !(rec.notes || '').toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [
    attendanceRecords,
    filterMode,
    filterDate,
    filterMonth,
    filterEmployeeId,
    filterDept,
    filterStatus,
    searchTerm
  ]);

  const monthStats = useMemo(() => {
    const scope = attendanceRecords.filter(r =>
      filterMode === 'date'
        ? r.date === filterDate
        : filterMode === 'month'
        ? r.date.startsWith(filterMonth)
        : true
    );
    return {
      total: scope.length,
      present: scope.filter(r => r.status === 'present' || r.status === 'remote').length,
      absent: scope.filter(r => r.status === 'absent').length,
      totalLateMins: scope.reduce((s, r) => s + (r.lateMinutes || 0), 0)
    };
  }, [attendanceRecords, filterMode, filterDate, filterMonth]);

  const openAddSingleModal = () => {
    setEditingRecord(null);
    setSingleSaveNotice(null);
    setConfirmDeleteSingle(false);
    const defaultEmp = activeEmployees[0];
    const defaultTimes = defaultEmp
      ? resolveEmployeeShiftTimes(defaultEmp, hrDepartments, hrShifts)
      : { shiftStart: '09:00', shiftEnd: '17:00' };
    setRecDate(filterMode === 'date' ? filterDate : todayIso);
    setRecEmployeeId(defaultEmp?.id || '');
    setRecStatus('present');
    setRecCheckIn(defaultTimes.shiftStart);
    setRecCheckOut(defaultTimes.shiftEnd);
    setRecNotes('');
    setIsSingleModalOpen(true);
  };

  const openEditSingleModal = (rec: AttendanceRecord) => {
    setEditingRecord(rec);
    setSingleSaveNotice(null);
    setConfirmDeleteSingle(false);
    setRecDate(rec.date);
    setRecEmployeeId(rec.employeeId);
    setRecStatus(rec.status);
    setRecCheckIn(rec.checkIn || '09:00');
    setRecCheckOut(rec.checkOut || '17:00');
    setRecNotes(rec.notes || '');
    setIsSingleModalOpen(true);
  };

  const handleSaveSingle = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find(em => em.id === recEmployeeId);
    if (!emp || !recDate) return;

    const resolvedShift = resolveEmployeeShiftTimes(emp, hrDepartments, hrShifts);
    const shiftStart = resolvedShift.shiftStart;
    const shiftEnd = resolvedShift.shiftEnd;

    const hasTimes = recStatus === 'present' || recStatus === 'remote' || recStatus === 'half_day';
    const metrics = hasTimes
      ? computeShiftMetrics({
          checkIn: recCheckIn,
          checkOut: recCheckOut,
          shiftStart,
          shiftEnd
        })
      : { lateMinutes: 0, earlyLeaveMinutes: 0, overtimeMinutes: 0, workingHours: 0 };

    const saved = upsertAttendanceRecord({
      date: recDate,
      employeeId: emp.id,
      employeeName: emp.name,
      department: emp.department,
      branchId: emp.branchId,
      status: recStatus,
      checkIn: hasTimes ? recCheckIn : undefined,
      checkOut: hasTimes ? recCheckOut : undefined,
      lateMinutes: metrics.lateMinutes,
      earlyLeaveMinutes: metrics.earlyLeaveMinutes,
      overtimeMinutes: metrics.overtimeMinutes,
      workingHours: metrics.workingHours,
      notes: recNotes.trim() || undefined
    });
    setEditingRecord(saved);
    setSingleSaveNotice(
      isAr ? 'تم حفظ سجل الحضور بنجاح' : 'Attendance record saved successfully'
    );
  };

  const initBulkForDate = (targetDate: string) => {
    const map: Record<
      string,
      { status: AttendanceStatus; checkIn: string; checkOut: string; notes: string }
    > = {};
    activeEmployees.forEach(emp => {
      const existing = attendanceRecords.find(
        r => r.date === targetDate && r.employeeId === emp.id
      );
      const resolvedShift = resolveEmployeeShiftTimes(emp, hrDepartments, hrShifts);
      map[emp.id] = {
        status: existing?.status || 'present',
        checkIn: existing?.checkIn || resolvedShift.shiftStart,
        checkOut: existing?.checkOut || resolvedShift.shiftEnd,
        notes: existing?.notes || ''
      };
    });
    setBulkRows(map);
  };

  const openBulkModal = () => {
    const target = filterMode === 'date' ? filterDate : todayIso;
    setBulkDate(target);
    initBulkForDate(target);
    setIsBulkModalOpen(true);
  };

  const handleSaveBulk = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = activeEmployees.map(emp => {
      const row = bulkRows[emp.id] || {
        status: 'present' as AttendanceStatus,
        checkIn: '09:00',
        checkOut: '17:00',
        notes: ''
      };
      const resolvedShift = resolveEmployeeShiftTimes(emp, hrDepartments, hrShifts);
      const shiftStart = resolvedShift.shiftStart;
      const shiftEnd = resolvedShift.shiftEnd;
      const hasTimes = row.status === 'present' || row.status === 'remote' || row.status === 'half_day';
      const metrics = hasTimes
        ? computeShiftMetrics({
            checkIn: row.checkIn,
            checkOut: row.checkOut,
            shiftStart,
            shiftEnd
          })
        : { lateMinutes: 0, earlyLeaveMinutes: 0, overtimeMinutes: 0, workingHours: 0 };

      return {
        employeeId: emp.id,
        employeeName: emp.name,
        department: emp.department,
        branchId: emp.branchId,
        status: row.status,
        checkIn: hasTimes ? row.checkIn : undefined,
        checkOut: hasTimes ? row.checkOut : undefined,
        lateMinutes: metrics.lateMinutes,
        earlyLeaveMinutes: metrics.earlyLeaveMinutes,
        overtimeMinutes: metrics.overtimeMinutes,
        workingHours: metrics.workingHours,
        notes: row.notes.trim() || undefined
      };
    });

    bulkMarkAttendance(bulkDate, payload);
    setIsBulkModalOpen(false);
  };

  const departmentsList = Array.from(new Set(employees.map(e => e.department).filter(Boolean)));

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const visibleSelectedCount = filteredRecords.filter(r => selectedIds.has(r.id)).length;
  const allVisibleSelected =
    filteredRecords.length > 0 && visibleSelectedCount === filteredRecords.length;

  const handleToggleAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredRecords.forEach(r => next.delete(r.id));
        return next;
      });
    } else {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredRecords.forEach(r => next.add(r.id));
        return next;
      });
    }
  };

  const exportCols: ExportColumn[] = [
    { header: isAr ? 'التاريخ' : 'Date', key: 'date' },
    { header: isAr ? 'الموظف' : 'Employee', key: 'employeeName' },
    { header: isAr ? 'القسم' : 'Department', key: 'department' },
    { header: isAr ? 'الحالة' : 'Status', key: 'statusLabel' },
    { header: isAr ? 'الحضور' : 'Check In', key: 'checkIn' },
    { header: isAr ? 'الانصراف' : 'Check Out', key: 'checkOut' },
    { header: isAr ? 'التأخير (د)' : 'Late (m)', key: 'lateMinutes' },
    { header: isAr ? 'ساعات العمل' : 'Hours', key: 'workingHours' },
    { header: isAr ? 'ملاحظات' : 'Notes', key: 'notes' }
  ];

  const getExportRows = () =>
    getExportRecords(filteredRecords, selectedIds).map(r => ({
      date: r.date,
      employeeName: r.employeeName,
      department: r.department,
      statusLabel: isAr ? statusMeta[r.status].ar : statusMeta[r.status].en,
      checkIn: r.checkIn || '—',
      checkOut: r.checkOut || '—',
      lateMinutes: r.lateMinutes || 0,
      workingHours: r.workingHours || 0,
      notes: r.notes || '—'
    }));

  return (
    <div className="space-y-4">
      {/* Top Action & View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('log')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                viewMode === 'log'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {isAr ? 'سجل الحضور والانصراف التاريخي' : 'Daily Attendance Log'}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('monthly_summary')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                viewMode === 'monthly_summary'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {isAr ? 'ملخص الحضور والغياب الشهري بالموظف' : 'Monthly Employee Summary'}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('biometric')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                viewMode === 'biometric'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Fingerprint className="w-3.5 h-3.5" />
              <span>{isAr ? 'إعدادات جهاز البصمة' : 'Biometric Devices'}</span>
              {biometricDevices.length > 0 && (
                <span className="font-mono tabular-nums text-[10px] opacity-75">
                  ({biometricDevices.length})
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {viewMode !== 'biometric' && (
            <button
              type="button"
              disabled={isBiometricSyncing}
              onClick={async () => {
                if (biometricDevices.length === 0) {
                  setViewMode('biometric');
                  return;
                }
                const res = await syncBiometricDevicesNow({ trigger: 'manual' });
                setBioSyncNotice({ ok: res.ok, text: res.message });
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800 rounded-lg transition-colors disabled:opacity-60"
            >
              {isBiometricSyncing ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Fingerprint className="w-3.5 h-3.5" />
              )}
              <span>
                {biometricDevices.length === 0
                  ? isAr
                    ? 'ربط جهاز البصمة'
                    : 'Setup Biometric'
                  : isBiometricSyncing
                  ? isAr
                    ? 'جاري السحب...'
                    : 'Syncing...'
                  : isAr
                  ? 'سحب من البصمة الآن'
                  : 'Pull from Biometric'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={openBulkModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 rounded-lg transition-colors"
          >
            <ListChecks className="w-4 h-4" />
            <span>{isAr ? 'تسجيل حضور جماعي ليوم' : 'Bulk Mark Date'}</span>
          </button>
          <button
            type="button"
            onClick={openAddSingleModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'تسجيل حضور / انصراف' : 'Log Attendance'}</span>
          </button>
        </div>
      </div>

      {bioSyncNotice && viewMode !== 'biometric' && (
        <div
          className={`flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl border text-xs ${
            bioSyncNotice.ok
              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {bioSyncNotice.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{bioSyncNotice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBioSyncNotice(null)}
            className="p-0.5 opacity-70 hover:opacity-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {viewMode === 'biometric' ? (
        <HrBiometricTab />
      ) : (
        <>
      {/* Period & Filter Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs">
        <div className="lg:col-span-3 relative">
          <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder={isAr ? 'بحث بالموظف أو الملاحظات...' : 'Search employee or notes...'}
            className={`w-full py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white ${
              isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
            }`}
          />
        </div>

        <div className="lg:col-span-4 flex flex-wrap items-center gap-2">
          <select
            value={filterMode}
            onChange={e => setFilterMode(e.target.value as 'month' | 'date' | 'all')}
            className="px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
          >
            <option value="month">{isAr ? 'عرض شهر كامل' : 'By Month'}</option>
            <option value="date">{isAr ? 'عرض يوم محدد' : 'Exact Date'}</option>
            <option value="all">{isAr ? 'كل السجل التاريخي' : 'All History'}</option>
          </select>

          {filterMode === 'month' && (
            <input
              type="month"
              value={filterMonth}
              onChange={e => setFilterMonth(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
            />
          )}
          {filterMode === 'date' && (
            <input
              type="date"
              value={filterDate}
              onChange={e => setFilterDate(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
            />
          )}
        </div>

        <div className="lg:col-span-5 grid grid-cols-3 gap-2">
          <SelectOrAdd
            entityType="employee"
            hideQuickAdd
            value={filterEmployeeId}
            onChange={setFilterEmployeeId}
            allowAllOption={{ value: 'all', label: isAr ? 'كل الموظفين' : 'All Staff' }}
            placeholder={isAr ? 'كل الموظفين' : 'All Staff'}
            options={employees.map(emp => ({
              value: emp.id,
              label: `${emp.employeeCode ? `${emp.employeeCode} - ` : ''}${emp.name}`
            }))}
          />

          <select
            value={filterDept}
            onChange={e => setFilterDept(e.target.value)}
            className="px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
          >
            <option value="all">{isAr ? 'كل الأقسام' : 'All Depts'}</option>
            {departmentsList.map(d => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value as 'all' | AttendanceStatus)}
            className="px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
          >
            <option value="all">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
            <option value="present">{isAr ? 'حاضر بالمقر' : 'Present'}</option>
            <option value="remote">{isAr ? 'عن بعد' : 'Remote'}</option>
            <option value="half_day">{isAr ? 'نصف يوم' : 'Half Day'}</option>
            <option value="leave">{isAr ? 'إجازة' : 'Leave'}</option>
            <option value="absent">{isAr ? 'غائب' : 'Absent'}</option>
          </select>
        </div>
      </div>

      {/* Period Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <span className="text-slate-500 block">{isAr ? 'إجمالي السجلات المسجلة' : 'Logged Entries'}</span>
          <span className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5 block">
            {monthStats.total}
          </span>
        </div>
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <span className="text-slate-500 block">{isAr ? 'أيام حضور وعمل' : 'Present Days'}</span>
          <span className="text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5 block">
            {monthStats.present}
          </span>
        </div>
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <span className="text-slate-500 block">{isAr ? 'أيام الغياب المسجلة' : 'Absent Days'}</span>
          <span className="text-lg font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-0.5 block">
            {monthStats.absent}
          </span>
        </div>
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <span className="text-slate-500 block">{isAr ? 'إجمالي دقائق التأخير' : 'Late Minutes'}</span>
          <span className="text-lg font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-0.5 block">
            {monthStats.totalLateMins} {isAr ? 'دقيقة' : 'min'}
          </span>
        </div>
      </div>

      {viewMode === 'log' ? (
        <>
          <SelectionExportBar
            totalCount={filteredRecords.length}
            selectedCount={visibleSelectedCount}
            onToggleSelectAll={handleToggleAll}
            onClearSelection={() => setSelectedIds(new Set())}
            onExportExcel={() =>
              exportToExcel({
                fileName: `Attendance_${filterMonth}`,
                sheetName: isAr ? 'الحضور والانصراف' : 'Attendance',
                columns: exportCols,
                rows: getExportRows(),
                isAr
              })
            }
            onExportPdf={() =>
              triggerPdfExport({
                title: isAr ? 'سجل الحضور والانصراف اليومي' : 'Daily Attendance Register',
                companyName: settings.name,
                companyNameEn: settings.nameEn,
                taxNumber: settings.taxNumber,
                isAr,
                columns: exportCols,
                rows: getExportRows()
              })
            }
            onDeleteSelected={() => {
              filteredRecords
                .filter(r => selectedIds.has(r.id))
                .forEach(r => deleteAttendanceRecord(r.id));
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
                        onChange={handleToggleAll}
                        className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 cursor-pointer"
                      />
                    </th>
                    <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'التاريخ' : 'Date'}</th>
                    <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'الموظف' : 'Employee'}</th>
                    <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'القسم' : 'Department'}</th>
                    <th className="py-2.5 px-4 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                    <th className="py-2.5 px-4 text-center font-semibold">{isAr ? 'الحضور' : 'Check In'}</th>
                    <th className="py-2.5 px-4 text-center font-semibold">{isAr ? 'الانصراف' : 'Check Out'}</th>
                    <th className="py-2.5 px-4 text-center font-semibold">{isAr ? 'التأخير' : 'Late'}</th>
                    <th className="py-2.5 px-4 text-center font-semibold">{isAr ? 'الساعات' : 'Hours'}</th>
                    <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'ملاحظات' : 'Notes'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {filteredRecords.map(rec => {
                    const meta = statusMeta[rec.status] || statusMeta.present;
                    return (
                      <tr
                        key={rec.id}
                        onClick={() => openEditSingleModal(rec)}
                        className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedIds.has(rec.id)}
                            onChange={() => toggleSelect(rec.id)}
                            className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400 tabular-nums whitespace-nowrap">
                          {rec.date}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                          {rec.employeeName}
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                          {rec.department}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${meta.cls}`}>
                            {isAr ? meta.ar : meta.en}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {rec.checkIn || '—'}
                        </td>
                        <td className="py-3 px-4 text-center font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {rec.checkOut || '—'}
                        </td>
                        <td className="py-3 px-4 text-center font-mono tabular-nums">
                          {(rec.lateMinutes || 0) > 0 ? (
                            <span className="text-amber-600 dark:text-amber-400 font-bold">
                              {rec.lateMinutes} {isAr ? 'د' : 'm'}
                            </span>
                          ) : (
                            <span className="text-slate-400">0</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                          {rec.workingHours || 0}
                        </td>
                        <td className="py-3 px-4 text-slate-500 dark:text-slate-400 max-w-[220px] truncate">
                          {rec.source === 'biometric' ? (
                            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                              <Fingerprint className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{rec.notes || rec.biometricDeviceName || (isAr ? 'بصمة' : 'Biometric')}</span>
                            </span>
                          ) : (
                            rec.notes || '—'
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredRecords.length === 0 && (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-slate-400">
                        {isAr ? 'لا توجد سجلات حضور وانصراف لهذه الفترة' : 'No attendance records found'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* MONTHLY EMPLOYEE SUMMARY VIEW */
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? `ملخص الحضور والانصراف لشهر ${filterMonth}` : `Monthly Summary (${filterMonth})`}
              </h4>
              <p className="text-xs text-slate-500">
                {isAr
                  ? 'اضغط على أي موظف لعرض سجلات أيامه التفصيلية'
                  : 'Click an employee to inspect their daily log'}
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                <tr>
                  <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'الموظف' : 'Employee'}</th>
                  <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'القسم' : 'Department'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'أيام الحضور' : 'Present'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'عن بعد' : 'Remote'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'نصف يوم' : 'Half Day'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'إجازة' : 'Leave'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'أيام الغياب' : 'Absent'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'التأخير (دقيقة)' : 'Late (min)'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'إضافي (دقيقة)' : 'Overtime (min)'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'إجمالي الساعات' : 'Total Hours'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {activeEmployees.map(emp => {
                  const summary = summarizeEmployeeMonthAttendance(
                    attendanceRecords,
                    emp.id,
                    filterMonth
                  );
                  return (
                    <tr
                      key={emp.id}
                      onClick={() => {
                        setFilterEmployeeId(emp.id);
                        setFilterMode('month');
                        setViewMode('log');
                      }}
                      className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                        {emp.name}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                        {emp.department}
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {summary.presentDays}
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-sky-600 dark:text-sky-400 tabular-nums">
                        {summary.remoteDays}
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-indigo-600 dark:text-indigo-400 tabular-nums">
                        {summary.halfDays}
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-amber-600 dark:text-amber-400 tabular-nums">
                        {summary.leaveDays}
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                        {summary.absentDays}
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                        {summary.lateMinutes}
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {summary.overtimeMinutes}
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                        {summary.workingHours}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
        </>
      )}

      {/* SINGLE ATTENDANCE RECORD MODAL */}
      {isSingleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <Clock className="w-4 h-4 text-indigo-600 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {editingRecord
                    ? isAr ? `تعديل سجل الحضور (${editingRecord.date})` : `Edit Attendance (${editingRecord.date})`
                    : isAr ? 'تسجيل حضور وانصراف يومي' : 'Log Daily Attendance'}
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingRecord && (
                  confirmDeleteSingle ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteAttendanceRecord(editingRecord.id);
                          setConfirmDeleteSingle(false);
                          setIsSingleModalOpen(false);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تأكيد الحذف' : 'Confirm'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSingle(false)}
                        className="px-2 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-300 rounded-lg"
                      >
                        {isAr ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSingle(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف السجل' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setIsSingleModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveSingle} className="flex-1 overflow-y-auto p-6 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'التاريخ' : 'Date'} *
                  </label>
                  <input
                    type="date"
                    required
                    value={recDate}
                    onChange={e => setRecDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'حالة الحضور' : 'Status'} *
                  </label>
                  <select
                    value={recStatus}
                    onChange={e => setRecStatus(e.target.value as AttendanceStatus)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="present">{isAr ? 'حاضر بالمقر' : 'Present'}</option>
                    <option value="remote">{isAr ? 'عمل عن بعد' : 'Remote'}</option>
                    <option value="half_day">{isAr ? 'نصف يوم' : 'Half Day'}</option>
                    <option value="leave">{isAr ? 'إجازة' : 'On Leave'}</option>
                    <option value="absent">{isAr ? 'غائب بدون إذن' : 'Absent'}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'الموظف' : 'Employee'} *
                </label>
                <SelectOrAdd
                  entityType="employee"
                  required
                  value={recEmployeeId}
                  onChange={nextId => {
                    setRecEmployeeId(nextId);
                    const emp = employees.find(em => em.id === nextId);
                    if (emp) {
                      const resolved = resolveEmployeeShiftTimes(emp, hrDepartments, hrShifts);
                      setRecCheckIn(resolved.shiftStart);
                      setRecCheckOut(resolved.shiftEnd);
                    }
                  }}
                  options={employees.map(emp => ({
                    value: emp.id,
                    label: `${emp.name} (${emp.department})`
                  }))}
                  placeholder={isAr ? 'اختر أو أضف موظفاً...' : 'Select or add employee...'}
                  fallbackDisplay={editingRecord?.employeeName}
                />
              </div>

              {(recStatus === 'present' || recStatus === 'remote' || recStatus === 'half_day') && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'وقت الحضور (Check In)' : 'Check In'}
                    </label>
                    <input
                      type="time"
                      value={recCheckIn}
                      onChange={e => setRecCheckIn(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'وقت الانصراف (Check Out)' : 'Check Out'}
                    </label>
                    <input
                      type="time"
                      value={recCheckOut}
                      onChange={e => setRecCheckOut(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'ملاحظات (سبب التأخير / الإذن / الإجازة)' : 'Notes'}
                </label>
                <textarea
                  rows={2}
                  value={recNotes}
                  onChange={e => setRecNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              {singleSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{singleSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsSingleModalOpen(false)}
                  className="px-3 py-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold"
                >
                  {isAr ? 'حفظ السجل' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BULK MARK ATTENDANCE MODAL */}
      {isBulkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <Users className="w-4 h-4 text-indigo-600 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {isAr ? 'تسجيل الحضور والانصراف الجماعي اليومي' : 'Bulk Daily Attendance Entry'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsBulkModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBulk} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-indigo-600" />
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {isAr ? 'تاريخ اليوم المسجل:' : 'Attendance Date:'}
                  </span>
                  <input
                    type="date"
                    required
                    value={bulkDate}
                    onChange={e => {
                      setBulkDate(e.target.value);
                      initBulkForDate(e.target.value);
                    }}
                    className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <span className="text-[11px] text-slate-500">
                  {isAr
                    ? 'يتم حساب دقائق التأخير وساعات العمل تلقائياً عند الحفظ'
                    : 'Late minutes and work hours are computed automatically'}
                </span>
              </div>

              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                <table className="w-full text-xs text-start">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                    <tr>
                      <th className="py-2.5 px-3 text-start">{isAr ? 'الموظف' : 'Employee'}</th>
                      <th className="py-2.5 px-3 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                      <th className="py-2.5 px-3 text-center">{isAr ? 'وقت الحضور' : 'Check In'}</th>
                      <th className="py-2.5 px-3 text-center">{isAr ? 'وقت الانصراف' : 'Check Out'}</th>
                      <th className="py-2.5 px-3 text-start">{isAr ? 'ملاحظات' : 'Notes'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {activeEmployees.map(emp => {
                      const row = bulkRows[emp.id] || {
                        status: 'present' as AttendanceStatus,
                        checkIn: '09:00',
                        checkOut: '17:00',
                        notes: ''
                      };
                      const updateRow = (patch: Partial<typeof row>) =>
                        setBulkRows(prev => ({
                          ...prev,
                          [emp.id]: { ...row, ...patch }
                        }));
                      return (
                        <tr key={emp.id}>
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-slate-900 dark:text-white">{emp.name}</div>
                            <div className="text-[10px] text-slate-400">{emp.department}</div>
                          </td>
                          <td className="py-2.5 px-3">
                            <select
                              value={row.status}
                              onChange={e =>
                                updateRow({ status: e.target.value as AttendanceStatus })
                              }
                              className="px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                            >
                              <option value="present">{isAr ? 'حاضر بالمقر' : 'Present'}</option>
                              <option value="remote">{isAr ? 'عن بعد' : 'Remote'}</option>
                              <option value="half_day">{isAr ? 'نصف يوم' : 'Half Day'}</option>
                              <option value="leave">{isAr ? 'إجازة' : 'Leave'}</option>
                              <option value="absent">{isAr ? 'غائب' : 'Absent'}</option>
                            </select>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <input
                              type="time"
                              disabled={row.status === 'absent' || row.status === 'leave'}
                              value={row.checkIn}
                              onChange={e => updateRow({ checkIn: e.target.value })}
                              className="px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-mono disabled:opacity-40"
                            />
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <input
                              type="time"
                              disabled={row.status === 'absent' || row.status === 'leave'}
                              value={row.checkOut}
                              onChange={e => updateRow({ checkOut: e.target.value })}
                              className="px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-mono disabled:opacity-40"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="text"
                              value={row.notes}
                              onChange={e => updateRow({ notes: e.target.value })}
                              placeholder={isAr ? 'ملاحظة...' : 'Note...'}
                              className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsBulkModalOpen(false)}
                  className="px-3.5 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isAr ? 'اعتماد وحفظ حضور اليوم' : 'Save Daily Attendance'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
