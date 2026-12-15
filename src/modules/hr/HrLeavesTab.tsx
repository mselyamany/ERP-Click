import React, { useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { Employee, HrLeaveRequest, LeaveType } from './types';
import type { ErpUser } from '../../types/erp';
import { getEmployeeLeaveBalances, getLeaveTypeLabel, getLeaveTypeOptions } from './hrLogic';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import {
  ExportColumn,
  exportToExcel,
  getExportRecords,
  triggerPdfExport
} from '../../utils/exportUtils';
import {
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Lock,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
  XCircle
} from 'lucide-react';

function enumerateDateRange(fromIso: string, toIso: string): string[] {
  if (!fromIso || !toIso) return [];
  const start = new Date(`${fromIso}T00:00:00`);
  const end = new Date(`${toIso}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return [];

  const dates: string[] = [];
  const cursor = new Date(start);
  let safety = 0;
  while (cursor <= end && safety < 62) {
    dates.push(cursor.toISOString().split('T')[0]);
    cursor.setDate(cursor.getDate() + 1);
    safety += 1;
  }
  return dates;
}

function calcDaysInclusive(fromIso: string, toIso: string): number {
  const start = new Date(`${fromIso}T00:00:00`);
  const end = new Date(`${toIso}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return 0;
  const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return diff + 1;
}

const DEFAULT_LEAVE_REASONS: Record<string, { ar: string; en: string }> = {
  annual: { ar: 'طلب إجازة سنوية', en: 'Annual leave request' },
  sick: { ar: 'طلب إجازة مرضية', en: 'Sick leave request' },
  casual: { ar: 'طلب إجازة عارضة', en: 'Casual leave request' },
  emergency: { ar: 'طلب إجازة طارئة', en: 'Emergency leave request' },
  unpaid: { ar: 'طلب إجازة بدون راتب', en: 'Unpaid leave request' }
};

const AUTO_LEAVE_REASONS = new Set<string>(
  Object.values(DEFAULT_LEAVE_REASONS).flatMap(v => [v.ar, v.en])
);

export const HrLeavesTab: React.FC = () => {
  const {
    employees,
    hrDepartments,
    hrCategories,
    users,
    currentUser,
    hasPermission,
    hrLeaveRequests,
    addHrLeaveRequest,
    updateHrLeaveRequest,
    deleteHrLeaveRequest,
    upsertAttendanceRecord,
    settings,
    language
  } = useErp();

  const isAr = language === 'ar';
  const todayIso = new Date().toISOString().split('T')[0];

  const [filterStatus, setFilterStatus] = useState<'all' | HrLeaveRequest['status']>('all');
  const [filterEmployeeId, setFilterEmployeeId] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<HrLeaveRequest | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');
  const [decisionError, setDecisionError] = useState('');

  const [employeeId, setEmployeeId] = useState('');
  const [leaveType, setLeaveType] = useState<LeaveType>('annual');
  const [fromDate, setFromDate] = useState(todayIso);
  const [toDate, setToDate] = useState(todayIso);
  const [reason, setReason] = useState(DEFAULT_LEAVE_REASONS.annual.ar);
  const [status, setStatus] = useState<HrLeaveRequest['status']>('pending');
  const [decisionNote, setDecisionNote] = useState('');
  const [syncAttendanceOnApprove, setSyncAttendanceOnApprove] = useState(true);

  const leaveTypeOptions = useMemo(() => getLeaveTypeOptions(hrCategories), [hrCategories]);
  const getLeaveLabel = (typeKey: string) => getLeaveTypeLabel(typeKey, hrCategories, isAr);

  const statusLabels: Record<HrLeaveRequest['status'], { ar: string; en: string; cls: string }> = {
    pending: {
      ar: 'قيد المراجعة',
      en: 'Pending',
      cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
    },
    approved: {
      ar: 'معتمدة',
      en: 'Approved',
      cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
    },
    rejected: {
      ar: 'مرفوضة',
      en: 'Rejected',
      cls: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
    }
  };

  const getDefaultReason = (type: LeaveType) => {
    const preset = DEFAULT_LEAVE_REASONS[type];
    if (preset) return isAr ? preset.ar : preset.en;
    const label = getLeaveLabel(type);
    return isAr ? `طلب ${label}` : `${label} request`;
  };

  const resolveEmployeeApprover = (emp?: Employee): {
    approverUser?: ErpUser;
    approverUsers: ErpUser[];
    approverIds: string[];
    approverName: string;
    isExplicitlyAssigned: boolean;
  } => {
    if (!emp) {
      return { approverUsers: [], approverIds: [], approverName: '', isExplicitlyAssigned: false };
    }
    const explicitIds = Array.from(
      new Set([
        ...(emp.leaveApproverUserIds || []),
        ...(emp.leaveApproverUserId ? [emp.leaveApproverUserId] : [])
      ])
    ).filter(Boolean);

    if (explicitIds.length > 0) {
      const matchedUsers = explicitIds
        .map(uid => users.find(u => u.id === uid))
        .filter((u): u is ErpUser => Boolean(u));
      const names =
        matchedUsers.length > 0
          ? matchedUsers.map(u => u.name)
          : emp.leaveApproverNames && emp.leaveApproverNames.length > 0
          ? emp.leaveApproverNames
          : emp.leaveApproverName
          ? [emp.leaveApproverName]
          : [];
      return {
        approverUser: matchedUsers[0],
        approverUsers: matchedUsers,
        approverIds: explicitIds,
        approverName: names.join('، '),
        isExplicitlyAssigned: true
      };
    }

    const matchUserForManager = (mgr?: Employee): ErpUser | undefined => {
      if (!mgr) return undefined;
      return users.find(
        u =>
          u.status === 'active' &&
          ((mgr.email && u.email && u.email.trim().toLowerCase() === mgr.email.trim().toLowerCase()) ||
            u.name.trim().toLowerCase() === mgr.name.trim().toLowerCase())
      );
    };

    if (emp.reportsToId) {
      const mgrEmp = employees.find(m => m.id === emp.reportsToId);
      const matchedUser = matchUserForManager(mgrEmp);
      return {
        approverUser: matchedUser,
        approverUsers: matchedUser ? [matchedUser] : [],
        approverIds: matchedUser ? [matchedUser.id] : [],
        approverName: matchedUser?.name || mgrEmp?.name || emp.reportsToName || '',
        isExplicitlyAssigned: true
      };
    }

    if (emp.departmentId) {
      const dept = hrDepartments.find(d => d.id === emp.departmentId);
      if (dept?.managerId) {
        const deptMgr = employees.find(m => m.id === dept.managerId);
        const matchedUser = matchUserForManager(deptMgr);
        if (matchedUser || deptMgr) {
          return {
            approverUser: matchedUser,
            approverUsers: matchedUser ? [matchedUser] : [],
            approverIds: matchedUser ? [matchedUser.id] : [],
            approverName: matchedUser?.name || deptMgr?.name || dept.managerName || '',
            isExplicitlyAssigned: Boolean(matchedUser)
          };
        }
      }
    }

    return { approverUsers: [], approverIds: [], approverName: '', isExplicitlyAssigned: false };
  };

  const selectedEmployee = useMemo(
    () => employees.find(e => e.id === employeeId),
    [employees, employeeId]
  );

  const selectedEmployeeBalances = useMemo(
    () => getEmployeeLeaveBalances(selectedEmployee, hrCategories),
    [selectedEmployee, hrCategories]
  );

  const selectedTypeUsedDays = useMemo(() => {
    if (!selectedEmployee) return 0;
    return hrLeaveRequests
      .filter(
        r =>
          r.employeeId === selectedEmployee.id &&
          r.leaveType === leaveType &&
          r.status === 'approved' &&
          r.id !== editingItem?.id
      )
      .reduce((s, r) => s + (r.days || 0), 0);
  }, [hrLeaveRequests, selectedEmployee, leaveType, editingItem]);

  const approverInfo = useMemo(
    () => resolveEmployeeApprover(selectedEmployee),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedEmployee, employees, hrDepartments, users]
  );

  const canDecideCurrentLeave = useMemo(() => {
    if (!selectedEmployee) return false;
    if (approverInfo.approverIds.length > 0) {
      return approverInfo.approverIds.includes(currentUser.id);
    }
    if (selectedEmployee.reportsToId) {
      return (
        currentUser.role === 'super_admin' ||
        currentUser.name.trim().toLowerCase() === (selectedEmployee.reportsToName || '').trim().toLowerCase()
      );
    }
    return hasPermission('hr', 'edit') || currentUser.role === 'super_admin';
  }, [selectedEmployee, approverInfo.approverIds, currentUser, hasPermission]);

  const filtered = useMemo(() => {
    return hrLeaveRequests
      .filter(req => {
        if (filterStatus !== 'all' && req.status !== filterStatus) return false;
        if (filterEmployeeId !== 'all' && req.employeeId !== filterEmployeeId) return false;
        if (searchTerm.trim()) {
          const q = searchTerm.toLowerCase();
          if (
            !req.employeeName.toLowerCase().includes(q) &&
            !req.reason.toLowerCase().includes(q) &&
            !req.department.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => b.fromDate.localeCompare(a.fromDate));
  }, [hrLeaveRequests, filterStatus, filterEmployeeId, searchTerm]);

  const kpis = useMemo(() => {
    const pending = hrLeaveRequests.filter(r => r.status === 'pending').length;
    const approved = hrLeaveRequests.filter(r => r.status === 'approved').length;
    const totalDaysApproved = hrLeaveRequests
      .filter(r => r.status === 'approved')
      .reduce((s, r) => s + (r.days || 0), 0);
    return { total: hrLeaveRequests.length, pending, approved, totalDaysApproved };
  }, [hrLeaveRequests]);

  const syncLeaveToAttendance = (
    req: Pick<HrLeaveRequest, 'employeeId' | 'employeeName' | 'department' | 'fromDate' | 'toDate' | 'leaveType'>
  ) => {
    const emp = employees.find(e => e.id === req.employeeId);
    const dates = enumerateDateRange(req.fromDate, req.toDate);
    dates.forEach(date => {
      upsertAttendanceRecord({
        date,
        employeeId: req.employeeId,
        employeeName: emp?.name || req.employeeName,
        department: emp?.department || req.department,
        branchId: emp?.branchId,
        status: 'leave',
        notes: isAr
          ? `إجازة معتمدة (${getLeaveLabel(req.leaveType)})`
          : `Approved ${getLeaveLabel(req.leaveType)}`
      });
    });
  };

  const openAddModal = () => {
    const defaultEmp = employees.find(e => e.isActive) || employees[0];
    setEditingItem(null);
    setConfirmDelete(false);
    setSaveNotice('');
    setDecisionError('');
    setEmployeeId(defaultEmp?.id || '');
    setLeaveType('annual');
    setFromDate(todayIso);
    setToDate(todayIso);
    setReason(getDefaultReason('annual'));
    setStatus('pending');
    setDecisionNote('');
    setSyncAttendanceOnApprove(true);
    setIsModalOpen(true);
  };

  const openEditModal = (req: HrLeaveRequest) => {
    setEditingItem(req);
    setConfirmDelete(false);
    setSaveNotice('');
    setDecisionError('');
    setEmployeeId(req.employeeId);
    setLeaveType(req.leaveType);
    setFromDate(req.fromDate);
    setToDate(req.toDate);
    setReason(req.reason || getDefaultReason(req.leaveType));
    setStatus(req.status);
    setDecisionNote(req.decisionNote || '');
    setSyncAttendanceOnApprove(true);
    setIsModalOpen(true);
  };

  const handleLeaveTypeChange = (nextType: LeaveType) => {
    setLeaveType(nextType);
    const prevAuto = AUTO_LEAVE_REASONS.has(reason.trim()) || reason.trim().startsWith('طلب ');
    if (!reason.trim() || prevAuto) {
      setReason(getDefaultReason(nextType));
    }
  };

  const persistRequest = (
    overrideStatus?: HrLeaveRequest['status'],
    decisionMeta?: {
      approvedByUserId?: string;
      approvedByName?: string;
      decisionDate?: string;
      decisionNote?: string;
    }
  ): HrLeaveRequest | null => {
    const emp = employees.find(x => x.id === employeeId);
    if (!emp || !fromDate || !toDate) return null;
    const days = Math.max(1, calcDaysInclusive(fromDate, toDate));
    const nextStatus = overrideStatus ?? status;

    const payload: Omit<HrLeaveRequest, 'id' | 'createdAt'> = {
      employeeId: emp.id,
      employeeName: emp.name,
      department: emp.department,
      leaveType,
      fromDate,
      toDate,
      days,
      reason: reason.trim() || getDefaultReason(leaveType),
      status: nextStatus,
      approvedByUserId:
        decisionMeta !== undefined
          ? decisionMeta.approvedByUserId
          : editingItem?.approvedByUserId,
      approvedByName:
        decisionMeta !== undefined
          ? decisionMeta.approvedByName
          : editingItem?.approvedByName,
      decisionDate:
        decisionMeta !== undefined
          ? decisionMeta.decisionDate
          : editingItem?.decisionDate,
      decisionNote:
        decisionMeta !== undefined
          ? decisionMeta.decisionNote
          : decisionNote.trim() || editingItem?.decisionNote
    };

    if (editingItem) {
      updateHrLeaveRequest(editingItem.id, payload);
      const updated = { ...editingItem, ...payload };
      setEditingItem(updated);
      setStatus(nextStatus);
      if (nextStatus === 'approved' && syncAttendanceOnApprove && editingItem.status !== 'approved') {
        syncLeaveToAttendance(payload);
      }
      return updated;
    }

    const created = addHrLeaveRequest(payload);
    setEditingItem(created);
    setStatus(nextStatus);
    if (nextStatus === 'approved' && syncAttendanceOnApprove) {
      syncLeaveToAttendance(payload);
    }
    return created;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setDecisionError('');
    const saved = persistRequest();
    if (!saved) return;
    setSaveNotice(isAr ? 'تم حفظ طلب الإجازة بنجاح' : 'Leave request saved successfully');
  };

  const handleDecision = (nextStatus: 'approved' | 'rejected' | 'pending') => {
    setSaveNotice('');
    setDecisionError('');
    if (!canDecideCurrentLeave) {
      setDecisionError(
        isAr
          ? `غير مصرح لك باتخاذ القرار. المدير المختص باعتماد إجازات هذا الموظف هو: ${approverInfo.approverName || 'غير محدد'}.`
          : `You are not authorized to decide this leave. Designated approver: ${approverInfo.approverName || 'Unassigned'}.`
      );
      return;
    }

    const meta =
      nextStatus === 'pending'
        ? {
            approvedByUserId: undefined,
            approvedByName: undefined,
            decisionDate: undefined,
            decisionNote: undefined
          }
        : {
            approvedByUserId: currentUser.id,
            approvedByName: currentUser.name,
            decisionDate: todayIso,
            decisionNote: decisionNote.trim() || undefined
          };

    const saved = persistRequest(nextStatus, meta);
    if (!saved) return;

    setSaveNotice(
      nextStatus === 'approved'
        ? isAr
          ? 'تم اعتماد الإجازة وتسجيلها بواسطة المدير المختص'
          : 'Leave request approved'
        : nextStatus === 'rejected'
        ? isAr
          ? 'تم رفض طلب الإجازة'
          : 'Leave request rejected'
        : isAr
        ? 'تمت إعادة الطلب للمراجعة'
        : 'Leave request returned to pending'
    );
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
    const visibleIds = filtered.map(r => r.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every(id => selectedIds.has(id));
    if (allSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        visibleIds.forEach(id => next.delete(id));
        return next;
      });
    } else {
      setSelectedIds(prev => new Set([...prev, ...visibleIds]));
    }
  };

  const handleDeleteSelected = () => {
    const ids = filtered.filter(r => selectedIds.has(r.id)).map(r => r.id);
    ids.forEach(id => deleteHrLeaveRequest(id));
    setSelectedIds(prev => {
      const next = new Set(prev);
      ids.forEach(id => next.delete(id));
      return next;
    });
  };

  const exportColumns: ExportColumn[] = [
    { header: isAr ? 'الموظف' : 'Employee', key: 'employeeName' },
    { header: isAr ? 'القسم' : 'Department', key: 'department' },
    { header: isAr ? 'نوع الإجازة' : 'Type', key: 'leaveType' },
    { header: isAr ? 'من تاريخ' : 'From', key: 'fromDate' },
    { header: isAr ? 'إلى تاريخ' : 'To', key: 'toDate' },
    { header: isAr ? 'الأيام' : 'Days', key: 'days' },
    { header: isAr ? 'السبب' : 'Reason', key: 'reason' },
    { header: isAr ? 'الحالة' : 'Status', key: 'status' },
    { header: isAr ? 'معتمد القرار' : 'Approver', key: 'approvedByName' }
  ];

  const buildRows = () =>
    getExportRecords(filtered, selectedIds).map(r => ({
      employeeName: r.employeeName,
      department: r.department,
      leaveType: getLeaveLabel(r.leaveType),
      fromDate: r.fromDate,
      toDate: r.toDate,
      days: r.days,
      reason: r.reason,
      status: isAr ? statusLabels[r.status].ar : statusLabels[r.status].en,
      approvedByName: r.approvedByName || '—'
    }));

  const computedDays = calcDaysInclusive(fromDate, toDate);

  return (
    <div className="space-y-5">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{isAr ? 'إجمالي الطلبات' : 'Total Requests'}</span>
            <CalendarCheck className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {kpis.total}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{isAr ? 'بانتظار الاعتماد' : 'Pending Approval'}</span>
            <CalendarClock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
            {kpis.pending}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{isAr ? 'الطلبات المعتمدة' : 'Approved'}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {kpis.approved}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{isAr ? 'أيام الإجازات المعتمدة' : 'Approved Days'}</span>
            <CalendarCheck className="w-4 h-4 text-sky-500" />
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-sky-600 dark:text-sky-400">
            {kpis.totalDaysApproved}
          </div>
        </div>
      </div>

      {/* Filters & Add */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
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

          <SelectOrAdd
            entityType="employee"
            hideQuickAdd
            value={filterEmployeeId}
            onChange={setFilterEmployeeId}
            allowAllOption={{ value: 'all', label: isAr ? 'كل الموظفين' : 'All Employees' }}
            placeholder={isAr ? 'كل الموظفين' : 'All Employees'}
            className="min-w-[170px]"
            options={employees.map(emp => ({
              value: emp.id,
              label: `${emp.employeeCode ? `${emp.employeeCode} - ` : ''}${emp.name}`
            }))}
          />

          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value as 'all' | HrLeaveRequest['status'])}
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
          >
            <option value="all">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
            <option value="pending">{isAr ? 'قيد المراجعة' : 'Pending'}</option>
            <option value="approved">{isAr ? 'معتمدة' : 'Approved'}</option>
            <option value="rejected">{isAr ? 'مرفوضة' : 'Rejected'}</option>
          </select>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>{isAr ? 'تسجيل طلب إجازة' : 'New Leave Request'}</span>
        </button>
      </div>

      <SelectionExportBar
        totalCount={filtered.length}
        selectedCount={filtered.filter(r => selectedIds.has(r.id)).length}
        onToggleSelectAll={toggleSelectAll}
        onClearSelection={() => setSelectedIds(new Set())}
        onExportExcel={() =>
          exportToExcel({
            fileName: `Leave_Requests_${todayIso}`,
            sheetName: isAr ? 'الإجازات' : 'Leaves',
            columns: exportColumns,
            rows: buildRows(),
            isAr
          })
        }
        onExportPdf={() =>
          triggerPdfExport({
            title: isAr ? 'سجل طلبات الإجازات' : 'Leave Requests Register',
            companyName: settings.name,
            companyNameEn: settings.nameEn,
            taxNumber: settings.taxNumber,
            isAr,
            columns: exportColumns,
            rows: buildRows()
          })
        }
        onDeleteSelected={handleDeleteSelected}
        isAr={isAr}
      />

      {/* Leaves Table — Clicking any row opens the Leave Document */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && filtered.every(r => selectedIds.has(r.id))}
                    onChange={toggleSelectAll}
                    className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 cursor-pointer"
                  />
                </th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الموظف' : 'Employee'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'نوع الإجازة' : 'Leave Type'}</th>
                <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الفترة' : 'Date Range'}</th>
                <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الأيام' : 'Days'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'السبب / الملاحظات' : 'Reason / Notes'}</th>
                <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الحالة والاعتماد' : 'Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filtered.map(req => {
                const st = statusLabels[req.status];
                const isSelected = selectedIds.has(req.id);
                const emp = employees.find(e => e.id === req.employeeId);
                const empApprover = resolveEmployeeApprover(emp);
                return (
                  <tr
                    key={req.id}
                    onClick={() => openEditModal(req)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-indigo-50/60 dark:bg-indigo-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(req.id)}
                        className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 cursor-pointer"
                      />
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900 dark:text-white">{req.employeeName}</div>
                      <div className="text-[11px] text-slate-400">{req.department}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-block px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                        {getLeaveLabel(req.leaveType)}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {req.fromDate} → {req.toDate}
                    </td>
                    <td className="py-3 px-3 text-center font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                      {req.days}
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300 max-w-xs truncate">
                      {req.reason}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${st.cls}`}>
                        {isAr ? st.ar : st.en}
                      </span>
                      {req.approvedByName ? (
                        <div className="text-[10px] text-slate-400 mt-0.5">{req.approvedByName}</div>
                      ) : (
                        empApprover.approverName && (
                          <div className="text-[10px] text-indigo-500 dark:text-indigo-400 mt-0.5">
                            {isAr ? 'المعتمد:' : 'Approver:'} {empApprover.approverName}
                          </div>
                        )
                      )}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    {isAr ? 'لا توجد طلبات إجازات مسجلة' : 'No leave requests found'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Leave Document Modal — All Details & Manager Approval Inside */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden my-6">
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {editingItem
                    ? isAr ? 'مستند طلب الإجازة' : 'Leave Request Document'
                    : isAr ? 'طلب إجازة جديد' : 'New Leave Request'}
                </h3>
                <span className={`inline-block px-2.5 py-0.5 rounded text-[11px] font-semibold ${statusLabels[status].cls}`}>
                  {isAr ? statusLabels[status].ar : statusLabels[status].en}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingItem && (
                  confirmDelete ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteHrLeaveRequest(editingItem.id);
                          setConfirmDelete(false);
                          setIsModalOpen(false);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تأكيد الحذف' : 'Confirm'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-2 py-1 text-xs font-medium text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-300 rounded-lg"
                      >
                        {isAr ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الموظف' : 'Employee'}
                  </label>
                  <SelectOrAdd
                    entityType="employee"
                    required
                    value={employeeId}
                    onChange={setEmployeeId}
                    options={employees.map(emp => ({
                      value: emp.id,
                      label: `${emp.name} (${emp.department}) — ${isAr ? `رصيد: ${emp.annualLeaveBalance ?? 21} يوم` : `Bal: ${emp.annualLeaveBalance ?? 21}d`}`
                    }))}
                    placeholder={isAr ? 'اختر أو أضف موظفاً...' : 'Select or add employee...'}
                    fallbackDisplay={editingItem?.employeeName}
                  />
                </div>

                <div>
                  <SelectOrAdd
                    entityType="hr_category"
                    defaultCategoryScope="leave"
                    required
                    label={isAr ? 'نوع الإجازة' : 'Leave Type'}
                    value={leaveType}
                    onChange={val => handleLeaveTypeChange(val as LeaveType)}
                    placeholder={isAr ? 'اختر أو أضف نوع إجازة...' : 'Select or add leave type...'}
                    options={leaveTypeOptions.map(lt => ({
                      value: lt.key,
                      label: isAr ? lt.ar : lt.en
                    }))}
                  />
                </div>
              </div>

              {selectedEmployee && leaveType !== 'unpaid' && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-lg bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/50 text-[11px]">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {isAr ? 'رصيد الموظف لهذا النوع' : 'Balance for selected type'} ({getLeaveLabel(leaveType)}):
                  </span>
                  <div className="flex items-center gap-3 font-mono tabular-nums">
                    <span className="text-slate-600 dark:text-slate-300">
                      {isAr ? 'المخصص:' : 'Allocated:'}{' '}
                      <strong>{selectedEmployeeBalances[leaveType] ?? 0}</strong>
                    </span>
                    <span className="text-amber-700 dark:text-amber-400">
                      {isAr ? 'المستخدم:' : 'Used:'} <strong>{selectedTypeUsedDays}</strong>
                    </span>
                    <span
                      className={
                        (selectedEmployeeBalances[leaveType] ?? 0) - selectedTypeUsedDays < 0
                          ? 'text-rose-600 dark:text-rose-400 font-bold'
                          : 'text-emerald-700 dark:text-emerald-400 font-bold'
                      }
                    >
                      {isAr ? 'المتبقي:' : 'Remaining:'}{' '}
                      {(selectedEmployeeBalances[leaveType] ?? 0) - selectedTypeUsedDays}{' '}
                      {isAr ? 'يوم' : 'd'}
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'من تاريخ' : 'From Date'}
                  </label>
                  <input
                    type="date"
                    required
                    value={fromDate}
                    onChange={e => setFromDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'إلى تاريخ' : 'To Date'}
                  </label>
                  <input
                    type="date"
                    required
                    value={toDate}
                    onChange={e => setToDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div className="flex flex-col justify-end">
                  <div className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                    <span className="text-slate-500">{isAr ? 'المدة:' : 'Days:'}</span>
                    <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {computedDays} {isAr ? 'يوم' : 'days'}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'سبب الإجازة / ملاحظات' : 'Reason / Notes'}
                </label>
                <textarea
                  rows={2}
                  required
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              {/* Manager Approval Section Inside the Document */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                    <UserCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span>{isAr ? 'اعتماد المدير المختص' : 'Manager Approval'}</span>
                  </div>
                  <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    {approverInfo.approverName ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                        <ShieldCheck className="w-3 h-3" />
                        {isAr ? 'المسؤول عن الاعتماد:' : 'Approver:'} {approverInfo.approverName}
                      </span>
                    ) : (
                      <span className="text-amber-600 dark:text-amber-400">
                        {isAr
                          ? 'لم يُحدد معتمد إجازات في ملف الموظف (يُسمح لمسؤول الموارد البشرية بالاعتماد)'
                          : 'No leave approver assigned in employee profile (HR fallback active)'}
                      </span>
                    )}
                  </div>
                </div>

                {editingItem?.approvedByName && (
                  <div className="text-[11px] text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-2">
                    <span>
                      {status === 'approved'
                        ? isAr ? 'تمت الموافقة بواسطة:' : 'Approved by:'
                        : isAr ? 'تم الرفض بواسطة:' : 'Rejected by:'}{' '}
                      <strong className="text-slate-900 dark:text-white">{editingItem.approvedByName}</strong>
                    </span>
                    {editingItem.decisionDate && (
                      <span className="font-mono text-slate-400">({editingItem.decisionDate})</span>
                    )}
                  </div>
                )}

                {canDecideCurrentLeave ? (
                  <>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        {isAr ? 'ملاحظة المدير عند الاعتماد أو الرفض (اختياري)' : 'Manager Decision Note (Optional)'}
                      </label>
                      <input
                        type="text"
                        value={decisionNote}
                        onChange={e => setDecisionNote(e.target.value)}
                        placeholder={isAr ? 'أضف ملاحظة القرار إن وجدت...' : 'Optional decision note...'}
                        className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>

                    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={syncAttendanceOnApprove}
                        onChange={e => setSyncAttendanceOnApprove(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                      />
                      <span>
                        {isAr
                          ? 'تسجيل الأيام تلقائياً كحالة "إجازة" في سجل الحضور عند الموافقة'
                          : 'Auto-mark dates as Leave in Daily Attendance upon approval'}
                      </span>
                    </label>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => handleDecision('approved')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{isAr ? 'موافقة واعتماد الإجازة' : 'Approve Leave'}</span>
                        </button>
                      )}
                      {status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => handleDecision('rejected')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>{isAr ? 'رفض الإجازة' : 'Reject Leave'}</span>
                        </button>
                      )}
                      {status !== 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleDecision('pending')}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>{isAr ? 'إعادة للمراجعة' : 'Reset to Pending'}</span>
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {isAr
                        ? `الاعتماد (موافقة أو رفض) مقتصر على المدير المختص (${approverInfo.approverName}). حسابك الحالي: ${currentUser.name}.`
                        : `Only the designated manager (${approverInfo.approverName}) can approve or reject this request. Current user: ${currentUser.name}.`}
                    </span>
                  </div>
                )}
              </div>

              {decisionError && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg">
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>{decisionError}</span>
                </div>
              )}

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
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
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
