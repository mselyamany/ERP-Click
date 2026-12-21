import React, { useEffect, useMemo, useState } from 'react';
import { HrSubTab, useErp } from '../../context/ErpContext';
import {
  AttachmentItem
} from '../../types/erp';
import {
  Employee,
  EmployeeLifecycleStatus,
  EmploymentType
} from './types';
import {
  calculateAttendanceStats,
  generateNextBiometricPin,
  getEmployeeLeaveBalances,
  getLeaveTypeOptions,
  summarizeEmployeeMonthAttendance
} from './hrLogic';
import { HrDepartmentsTab } from './HrDepartmentsTab';
import { HrShiftsTab } from './HrShiftsTab';
import { HrCategoriesTab } from './HrCategoriesTab';
import { HrAttendanceTab } from './HrAttendanceTab';
import { HrPenaltiesTab } from './HrPenaltiesTab';
import { HrExpensesTab } from './HrExpensesTab';
import { HrLeavesTab } from './HrLeavesTab';
import { HrReportsTab } from './HrReportsTab';
import { AttachmentsField } from '../../components/Common/AttachmentsField';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { NumericInput } from '../../components/Common/NumericInput';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { ModuleSettingsPanel } from '../../components/Common/ModuleSettingsPanel';
import { ModuleSubTabsBar } from '../../components/Common/ModuleSubTabsBar';
import { PartyStatementModal } from '../../components/Common/PartyStatementModal';
import {
  ExportColumn,
  exportToExcel,
  getExportRecords,
  triggerPdfExport
} from '../../utils/exportUtils';
import {
  AlertTriangle,
  BarChart3,
  Building,
  Building2,
  CalendarCheck,
  Check,
  ClipboardCheck,
  Clock,
  Eye,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Settings,
  Tags,
  Trash2,
  UserPlus,
  Users,
  X,
  CheckCircle2
} from 'lucide-react';

export const HrModule: React.FC = () => {
  const {
    employees,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    getEmployeeTransactionsCount,
    hrDepartments,
    hrShifts,
    hrCategories,
    addHrCategory,
    attendanceRecords,
    hrPenaltiesRewards,
    employeeExpenseClaims,
    hrLeaveRequests,
    branches,
    users,
    settings,
    costCenters,
    formatCurrency,
    hrSubTab,
    setHrSubTab,
    hasPermission,
    language
  } = useErp();

  const isAr = language === 'ar';
  const currentMonthKey = new Date().toISOString().slice(0, 7);

  const activeSubTab = hrSubTab;
  const setActiveSubTab = setHrSubTab;
  const canViewHrReports = hasPermission('hr', 'reports');
  const canAccessHrSettings = hasPermission('hr', 'settings');

  useEffect(() => {
    if (
      (activeSubTab === 'reports' && !canViewHrReports) ||
      (activeSubTab === 'settings' && !canAccessHrSettings)
    ) {
      setActiveSubTab('directory');
    }
  }, [activeSubTab, canViewHrReports, canAccessHrSettings, setActiveSubTab]);
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [branchFilter, setBranchFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | EmployeeLifecycleStatus>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Employee Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<'job' | 'personal' | 'compensation'>('job');
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [statementEmployee, setStatementEmployee] = useState<Employee | null>(null);
  const [confirmDeleteEmployee, setConfirmDeleteEmployee] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');
  const [employeeDeleteWarning, setEmployeeDeleteWarning] = useState('');
  const [employeeModalError, setEmployeeModalError] = useState('');

  // Employee Form states
  const [employeeCode, setEmployeeCode] = useState('');
  const [biometricUserId, setBiometricUserId] = useState('');
  const [name, setName] = useState('');
  const [position, setPosition] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [department, setDepartment] = useState('');
  const [branchId, setBranchId] = useState('');
  const [reportsToId, setReportsToId] = useState('');
  const [leaveApproverUserIds, setLeaveApproverUserIds] = useState<string[]>([]);
  const [approverSearch, setApproverSearch] = useState('');
  const [isApproverPickerOpen, setIsApproverPickerOpen] = useState(false);
  const [employmentType, setEmploymentType] = useState<EmploymentType>('full_time');
  const [employmentStatus, setEmploymentStatus] = useState<EmployeeLifecycleStatus>('active');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [joinDate, setJoinDate] = useState(new Date().toISOString().split('T')[0]);
  const [contractEndDate, setContractEndDate] = useState('');
  const [costCenterId, setCostCenterId] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [address, setAddress] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  const [shiftId, setShiftId] = useState('');
  const [customShift, setCustomShift] = useState(false);
  const [shiftStart, setShiftStart] = useState('09:00');
  const [shiftEnd, setShiftEnd] = useState('17:00');
  const [bankName, setBankName] = useState('');
  const [bankIban, setBankIban] = useState('');
  const [basicSalary, setBasicSalary] = useState(8000);
  const [housingAllowance, setHousingAllowance] = useState(2000);
  const [transportAllowance, setTransportAllowance] = useState(800);
  const [otherAllowancesDefault, setOtherAllowancesDefault] = useState(0);
  const [gosiEnabled, setGosiEnabled] = useState(false);
  const [gosiRatePercent, setGosiRatePercent] = useState(9.75);
  const [annualLeaveBalance, setAnnualLeaveBalance] = useState(21);
  const [leaveBalances, setLeaveBalances] = useState<Record<string, number>>({
    annual: 21,
    sick: 14,
    casual: 7,
    emergency: 5
  });
  const [isAddLeaveTypeOpen, setIsAddLeaveTypeOpen] = useState(false);
  const [newLeaveTypeAr, setNewLeaveTypeAr] = useState('');
  const [newLeaveTypeBalance, setNewLeaveTypeBalance] = useState(7);
  const [notes, setNotes] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);

  const stats = calculateAttendanceStats(employees);

  const monthPenaltiesTotal = useMemo(
    () =>
      hrPenaltiesRewards
        .filter(p => p.month === currentMonthKey && p.status === 'approved' && p.recordType === 'penalty')
        .reduce((s, p) => s + p.amount, 0),
    [hrPenaltiesRewards, currentMonthKey]
  );

  const monthClaimsTotal = useMemo(
    () =>
      employeeExpenseClaims
        .filter(c => c.month === currentMonthKey && c.status !== 'rejected')
        .reduce((s, c) => s + c.amount, 0),
    [employeeExpenseClaims, currentMonthKey]
  );

  const pendingLeavesCount = useMemo(
    () => hrLeaveRequests.filter(l => l.status === 'pending').length,
    [hrLeaveRequests]
  );

  const openAddModal = () => {
    const defaultDept = hrDepartments.find(d => d.isActive) || hrDepartments[0];
    const defaultBranch = branches.find(b => b.isDefault) || branches[0];
    const defaultShift = hrShifts.find(s => s.isDefault && s.isActive) || hrShifts.find(s => s.isActive) || hrShifts[0];

    setEditingEmployee(null);
    setConfirmDeleteEmployee(false);
    setSaveNotice('');
    setModalTab('job');
    setEmployeeCode(`EMP-${String(employees.length + 1).padStart(3, '0')}`);
    setBiometricUserId(generateNextBiometricPin(employees));
    setName('');
    setPosition('');
    setDepartmentId(defaultDept?.id || '');
    setDepartment(
      defaultDept
        ? isAr ? defaultDept.nameAr : defaultDept.nameEn || defaultDept.nameAr
        : isAr ? 'الإدارة العامة' : 'Administration'
    );
    setBranchId(defaultBranch?.id || '');
    setReportsToId('');
    setLeaveApproverUserIds([]);
    setApproverSearch('');
    setIsApproverPickerOpen(false);
    setEmploymentType('full_time');
    setEmploymentStatus('active');
    setEmail('');
    setPhone('');
    setJoinDate(new Date().toISOString().split('T')[0]);
    setContractEndDate('');
    setCostCenterId(defaultDept?.costCenterId || '');
    setNationalId('');
    setBirthDate('');
    setGender('male');
    setAddress('');
    setEmergencyContactName('');
    setEmergencyContactPhone('');
    setShiftId(defaultShift?.id || '');
    setCustomShift(false);
    setShiftStart(defaultShift?.startTime || defaultDept?.defaultShiftStart || '09:00');
    setShiftEnd(defaultShift?.endTime || defaultDept?.defaultShiftEnd || '17:00');
    setBankName('');
    setBankIban('');
    setBasicSalary(8000);
    setHousingAllowance(2000);
    setTransportAllowance(800);
    setOtherAllowancesDefault(0);
    setGosiEnabled(false);
    setGosiRatePercent(9.75);
    const defaultBals = getEmployeeLeaveBalances(null, hrCategories);
    setAnnualLeaveBalance(defaultBals.annual ?? 21);
    setLeaveBalances(defaultBals);
    setIsAddLeaveTypeOpen(false);
    setNewLeaveTypeAr('');
    setNewLeaveTypeBalance(7);
    setNotes('');
    setAttachments([]);
    setIsModalOpen(true);
  };

  const openEditModal = (emp: Employee) => {
    setEditingEmployee(emp);
    setConfirmDeleteEmployee(false);
    setSaveNotice('');
    setEmployeeModalError('');
    setModalTab('job');
    setEmployeeCode(emp.employeeCode || '');
    setBiometricUserId(emp.biometricUserId || '');
    setName(emp.name);
    setPosition(emp.position);
    setDepartmentId(emp.departmentId || '');
    setDepartment(emp.department);
    setBranchId(emp.branchId || '');
    setReportsToId(emp.reportsToId || '');
    const existingApprovers = Array.from(
      new Set([
        ...(emp.leaveApproverUserIds || []),
        ...(emp.leaveApproverUserId ? [emp.leaveApproverUserId] : [])
      ])
    ).filter(Boolean);
    setLeaveApproverUserIds(existingApprovers);
    setApproverSearch('');
    setIsApproverPickerOpen(false);
    setEmploymentType(emp.employmentType || 'full_time');
    setEmploymentStatus(emp.employmentStatus || (emp.isActive ? 'active' : 'terminated'));
    setEmail(emp.email);
    setPhone(emp.phone);
    setJoinDate(emp.joinDate);
    setContractEndDate(emp.contractEndDate || '');
    setCostCenterId(emp.costCenterId || '');
    setNationalId(emp.nationalId || '');
    setBirthDate(emp.birthDate || '');
    setGender(emp.gender || 'male');
    setAddress(emp.address || '');
    setEmergencyContactName(emp.emergencyContactName || '');
    setEmergencyContactPhone(emp.emergencyContactPhone || '');
    setShiftId(emp.shiftId || '');
    setCustomShift(Boolean(emp.customShift));
    const matchedShift = emp.shiftId ? hrShifts.find(s => s.id === emp.shiftId) : undefined;
    setShiftStart(
      emp.customShift
        ? emp.shiftStart || '09:00'
        : matchedShift?.startTime || emp.shiftStart || '09:00'
    );
    setShiftEnd(
      emp.customShift
        ? emp.shiftEnd || '17:00'
        : matchedShift?.endTime || emp.shiftEnd || '17:00'
    );
    setBankName(emp.bankName || '');
    setBankIban(emp.bankIban || '');
    setBasicSalary(emp.basicSalary);
    setHousingAllowance(emp.housingAllowance);
    setTransportAllowance(emp.transportAllowance);
    setOtherAllowancesDefault(emp.otherAllowancesDefault || 0);
    setGosiEnabled(Boolean(emp.gosiEnabled));
    setGosiRatePercent(emp.gosiRatePercent ?? 9.75);
    const loadedBals = getEmployeeLeaveBalances(emp, hrCategories);
    setAnnualLeaveBalance(loadedBals.annual ?? emp.annualLeaveBalance ?? 21);
    setLeaveBalances(loadedBals);
    setIsAddLeaveTypeOpen(false);
    setNewLeaveTypeAr('');
    setNewLeaveTypeBalance(7);
    setNotes(emp.notes || '');
    setAttachments(emp.attachments || []);
    setIsModalOpen(true);
  };

  const handleDepartmentChange = (newDeptId: string) => {
    setDepartmentId(newDeptId);
    if (!newDeptId) {
      return;
    }
    const deptObj = hrDepartments.find(d => d.id === newDeptId);
    if (deptObj) {
      setDepartment(isAr ? deptObj.nameAr : deptObj.nameEn || deptObj.nameAr);
      if (deptObj.costCenterId) setCostCenterId(deptObj.costCenterId);
      if (deptObj.defaultShiftStart) setShiftStart(deptObj.defaultShiftStart);
      if (deptObj.defaultShiftEnd) setShiftEnd(deptObj.defaultShiftEnd);
      if (deptObj.managerId && !reportsToId) setReportsToId(deptObj.managerId);
    }
  };

  useEffect(() => {
    if (!isModalOpen || !departmentId) return;
    const deptObj = hrDepartments.find(d => d.id === departmentId);
    if (deptObj) {
      setDepartment(isAr ? deptObj.nameAr : deptObj.nameEn || deptObj.nameAr);
    }
  }, [isModalOpen, departmentId, hrDepartments, isAr]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;

    const selectedCC = costCenters.find(cc => cc.id === costCenterId);
    const costCenterName = selectedCC
      ? `${selectedCC.code} - ${isAr ? selectedCC.nameAr : selectedCC.nameEn || selectedCC.nameAr}`
      : undefined;

    const selectedBranch = branches.find(b => b.id === branchId);
    const branchName = selectedBranch
      ? isAr ? selectedBranch.nameAr : selectedBranch.nameEn || selectedBranch.nameAr
      : undefined;

    const selectedManager = employees.find(m => m.id === reportsToId);
    const reportsToName = selectedManager?.name;

    const cleanApproverIds = Array.from(new Set(leaveApproverUserIds)).filter(Boolean);
    const cleanApproverNames = cleanApproverIds
      .map(uid => users.find(u => u.id === uid)?.name || '')
      .filter(Boolean);

    const matchedShift = shiftId ? hrShifts.find(s => s.id === shiftId) : undefined;
    const resolvedShiftStart = !customShift && matchedShift ? matchedShift.startTime : shiftStart || '09:00';
    const resolvedShiftEnd = !customShift && matchedShift ? matchedShift.endTime : shiftEnd || '17:00';

    const resolvedBioPin =
      biometricUserId.trim() ||
      generateNextBiometricPin(employees, editingEmployee?.id);

    const normalizedBalances: Record<string, number> = {};
    Object.entries(leaveBalances).forEach(([k, v]) => {
      normalizedBalances[k] = Math.max(0, Number(v) || 0);
    });
    const resolvedAnnualBalance = normalizedBalances.annual ?? Math.max(0, Number(annualLeaveBalance) || 0);
    normalizedBalances.annual = resolvedAnnualBalance;

    const isActive = employmentStatus === 'active' || employmentStatus === 'on_leave';

    const payload = {
      employeeCode: employeeCode.trim() || undefined,
      biometricUserId: resolvedBioPin,
      name: name.trim(),
      position: position.trim() || (isAr ? 'موظف' : 'Employee'),
      departmentId: departmentId || undefined,
      department: department.trim() || (isAr ? 'عام' : 'General'),
      branchId: branchId || undefined,
      branchName,
      reportsToId: reportsToId || undefined,
      reportsToName,
      leaveApproverUserIds: cleanApproverIds.length > 0 ? cleanApproverIds : undefined,
      leaveApproverNames: cleanApproverNames.length > 0 ? cleanApproverNames : undefined,
      leaveApproverUserId: cleanApproverIds[0] || undefined,
      leaveApproverName: cleanApproverNames.length > 0 ? cleanApproverNames.join('، ') : undefined,
      employmentType,
      employmentStatus,
      email: email.trim(),
      phone: phone.trim(),
      joinDate,
      contractEndDate: contractEndDate || undefined,
      costCenterId: costCenterId || undefined,
      costCenterName,
      nationalId: nationalId.trim() || undefined,
      birthDate: birthDate || undefined,
      gender,
      address: address.trim() || undefined,
      emergencyContactName: emergencyContactName.trim() || undefined,
      emergencyContactPhone: emergencyContactPhone.trim() || undefined,
      shiftId: shiftId || undefined,
      shiftName: customShift ? (isAr ? 'دوام مخصص' : 'Custom Schedule') : matchedShift?.nameAr,
      customShift,
      shiftStart: resolvedShiftStart,
      shiftEnd: resolvedShiftEnd,
      bankName: bankName.trim() || undefined,
      bankIban: bankIban.trim() || undefined,
      basicSalary: Math.max(0, Number(basicSalary) || 0),
      housingAllowance: Math.max(0, Number(housingAllowance) || 0),
      transportAllowance: Math.max(0, Number(transportAllowance) || 0),
      otherAllowancesDefault: Math.max(0, Number(otherAllowancesDefault) || 0),
      gosiEnabled,
      gosiRatePercent: Math.max(0, Number(gosiRatePercent) || 0),
      annualLeaveBalance: resolvedAnnualBalance,
      leaveBalances: normalizedBalances,
      notes: notes.trim() || undefined,
      attachments,
      isActive
    };

    if (editingEmployee) {
      updateEmployee(editingEmployee.id, payload);
      setEditingEmployee({ ...editingEmployee, ...payload });
      setBiometricUserId(resolvedBioPin);
    } else {
      const created = addEmployee({
        ...payload,
        todayStatus: 'present'
      });
      setEditingEmployee(created);
      setEmployeeCode(created.employeeCode || '');
      setBiometricUserId(created.biometricUserId || resolvedBioPin);
    }
    setSaveNotice(isAr ? 'تم حفظ ملف الموظف بنجاح' : 'Employee profile saved successfully');
  };

  const departmentOptions = useMemo(() => {
    const names = new Set<string>([
      ...hrDepartments.map(d => (isAr ? d.nameAr : d.nameEn || d.nameAr)),
      ...employees.map(e => e.department).filter(Boolean)
    ]);
    return Array.from(names);
  }, [hrDepartments, employees, isAr]);

  const filteredEmployees = useMemo(() => {
    return employees.filter(e => {
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.position.toLowerCase().includes(q) ||
        e.phone.includes(q) ||
        (e.employeeCode || '').toLowerCase().includes(q);
      const matchesDept = departmentFilter === 'all' || e.department === departmentFilter;
      const matchesBranch = branchFilter === 'all' || e.branchId === branchFilter;
      const empLifecycle = e.employmentStatus || (e.isActive ? 'active' : 'terminated');
      const matchesStatus = statusFilter === 'all' || empLifecycle === statusFilter;
      return matchesSearch && matchesDept && matchesBranch && matchesStatus;
    });
  }, [employees, searchTerm, departmentFilter, branchFilter, statusFilter]);

  const employmentTypeLabels: Record<EmploymentType, { ar: string; en: string }> = {
    full_time: { ar: 'دوام كامل', en: 'Full-Time' },
    part_time: { ar: 'دوام جزئي', en: 'Part-Time' },
    contract: { ar: 'عقد مؤقت', en: 'Contract' },
    intern: { ar: 'تدريب / تحت التجربة', en: 'Probation / Intern' }
  };

  const lifecycleLabels: Record<EmployeeLifecycleStatus, { ar: string; en: string; cls: string }> = {
    active: {
      ar: 'على رأس العمل',
      en: 'Active',
      cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
    },
    on_leave: {
      ar: 'في إجازة',
      en: 'On Leave',
      cls: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
    },
    suspended: {
      ar: 'موقوف مؤقتاً',
      en: 'Suspended',
      cls: 'bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300'
    },
    terminated: {
      ar: 'منتهي الخدمة',
      en: 'Left',
      cls: 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const allFilteredSelected =
    filteredEmployees.length > 0 && filteredEmployees.every(emp => selectedIds.includes(emp.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredEmployees.map(e => e.id));
      setSelectedIds(prev => prev.filter(id => !filteredSet.has(id)));
    } else {
      setSelectedIds(Array.from(new Set([...selectedIds, ...filteredEmployees.map(e => e.id)])));
    }
  };

  const handleDeleteSelectedEmployees = () => {
    const idsToDelete = filteredEmployees
      .filter(e => selectedIds.includes(e.id))
      .map(e => e.id);
    if (idsToDelete.length === 0) return;
    const deletedIds: string[] = [];
    const blockedMsgs: string[] = [];
    idsToDelete.forEach(id => {
      const res = deleteEmployee(id);
      if (res.ok) deletedIds.push(id);
      else blockedMsgs.push(isAr ? res.messageAr || '' : res.messageEn || '');
    });
    if (deletedIds.length > 0) {
      const deleteSet = new Set(deletedIds);
      setSelectedIds(prev => prev.filter(id => !deleteSet.has(id)));
    }
    if (blockedMsgs.length > 0) {
      setEmployeeDeleteWarning(
        blockedMsgs.filter(Boolean).slice(0, 3).join(' | ') +
          (blockedMsgs.length > 3
            ? isAr
              ? ` ... (+${blockedMsgs.length - 3} آخرين)`
              : ` ... (+${blockedMsgs.length - 3} more)`
            : '')
      );
    } else {
      setEmployeeDeleteWarning('');
    }
  };

  const employeeExportColumns: ExportColumn[] = [
    { header: isAr ? 'الكود' : 'Code', key: 'employeeCode' },
    { header: isAr ? 'اسم الموظف' : 'Employee', key: 'name' },
    { header: isAr ? 'المسمى الوظيفي' : 'Position', key: 'position' },
    { header: isAr ? 'القسم' : 'Department', key: 'department' },
    { header: isAr ? 'الفرع' : 'Branch', key: 'branchName' },
    { header: isAr ? 'الهاتف' : 'Phone', key: 'phone' },
    { header: isAr ? 'تاريخ الانضمام' : 'Join Date', key: 'joinDate' },
    { header: isAr ? 'الراتب الأساسي' : 'Basic Salary', key: 'basicSalary' },
    { header: isAr ? 'إجمالي الحزمة' : 'Total Salary', key: 'totalSalary' }
  ];

  const buildEmployeeExportRows = () =>
    getExportRecords(filteredEmployees, new Set(selectedIds)).map(e => ({
      employeeCode: e.employeeCode || '—',
      name: e.name,
      position: e.position,
      department: e.department,
      branchName: e.branchName || '—',
      phone: e.phone,
      joinDate: e.joinDate,
      basicSalary: e.basicSalary,
      totalSalary:
        (e.basicSalary || 0) +
        (e.housingAllowance || 0) +
        (e.transportAllowance || 0) +
        (e.otherAllowancesDefault || 0)
    }));

  const editingEmpMonthSummary = useMemo(() => {
    if (!editingEmployee) return null;
    const att = summarizeEmployeeMonthAttendance(attendanceRecords, editingEmployee.id, currentMonthKey);
    const pen = hrPenaltiesRewards
      .filter(p => p.employeeId === editingEmployee.id && p.month === currentMonthKey && p.status === 'approved' && p.recordType === 'penalty')
      .reduce((s, p) => s + p.amount, 0);
    const bon = hrPenaltiesRewards
      .filter(p => p.employeeId === editingEmployee.id && p.month === currentMonthKey && p.status === 'approved' && p.recordType === 'bonus')
      .reduce((s, p) => s + p.amount, 0);
    const exp = employeeExpenseClaims
      .filter(c => c.employeeId === editingEmployee.id && c.month === currentMonthKey && c.status !== 'rejected')
      .reduce((s, c) => s + c.amount, 0);
    return { att, pen, bon, exp };
  }, [editingEmployee, attendanceRecords, hrPenaltiesRewards, employeeExpenseClaims, currentMonthKey]);

  const subTabs: Array<{
    id: HrSubTab;
    labelAr: string;
    labelEn: string;
    icon: React.FC<{ className?: string }>;
    badge?: number | string;
  }> = [
    {
      id: 'directory',
      labelAr: 'الموظفين',
      labelEn: 'Employees',
      icon: Users,
      badge: employees.length
    },
    {
      id: 'departments',
      labelAr: 'الأقسام',
      labelEn: 'Departments',
      icon: Building2,
      badge: hrDepartments.length
    },
    {
      id: 'shifts',
      labelAr: 'الوراديات والدوام',
      labelEn: 'Work Shifts',
      icon: Clock,
      badge: hrShifts.length
    },
    {
      id: 'categories',
      labelAr: 'التصنيفات',
      labelEn: 'Categories',
      icon: Tags,
      badge: hrCategories.length
    },
    {
      id: 'attendance',
      labelAr: 'الحضور والانصراف',
      labelEn: 'Daily Attendance',
      icon: ClipboardCheck,
      badge: attendanceRecords.filter(r => r.date.startsWith(currentMonthKey)).length
    },
    {
      id: 'penalties',
      labelAr: 'الجزاءات والمكافآت',
      labelEn: 'Penalties & Bonuses',
      icon: AlertTriangle,
      badge: hrPenaltiesRewards.filter(p => p.month === currentMonthKey).length
    },
    {
      id: 'expenses',
      labelAr: 'مصروفات الموظف',
      labelEn: 'Expense Claims',
      icon: Receipt,
      badge: employeeExpenseClaims.filter(c => c.month === currentMonthKey).length
    },
    {
      id: 'leaves',
      labelAr: 'الإجازات',
      labelEn: 'Leaves',
      icon: CalendarCheck,
      badge: pendingLeavesCount > 0 ? pendingLeavesCount : hrLeaveRequests.length
    },
    ...(canViewHrReports
      ? [
          {
            id: 'reports' as HrSubTab,
            labelAr: 'تقارير الموارد البشرية',
            labelEn: 'HR Reports',
            icon: BarChart3
          }
        ]
      : []),
    ...(canAccessHrSettings
      ? [
          {
            id: 'settings' as HrSubTab,
            labelAr: 'الإعدادات',
            labelEn: 'Settings',
            icon: Settings
          }
        ]
      : [])
  ];

  return (
    <div className="space-y-6">
      {/* Top HR Overview KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isAr ? 'الموظفون النشطون' : 'Active Staff'}</span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {stats.total}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {employees.length} {isAr ? 'إجمالي الملفات' : 'total profiles'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isAr ? 'الأقسام والفروع' : 'Depts & Branches'}</span>
            <Building2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {hrDepartments.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {branches.length} {isAr ? 'فروع مسجلة' : 'branches'} · {hrCategories.length} {isAr ? 'تصنيف' : 'categories'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isAr ? 'طلبات الإجازات' : 'Leave Requests'}</span>
            <CalendarCheck className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
            {pendingLeavesCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {hrLeaveRequests.length} {isAr ? 'إجمالي طلبات الإجازة' : 'total requests'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isAr ? 'جزاءات هذا الشهر' : 'Month Penalties'}</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-1.5 text-xl font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400">
            {formatCurrency(monthPenaltiesTotal)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 font-mono">{currentMonthKey}</div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isAr ? 'مصروفات وعُهد الشهر' : 'Month Claims'}</span>
            <Receipt className="w-4 h-4 text-sky-500" />
          </div>
          <div className="mt-1.5 text-xl font-bold font-mono tabular-nums text-sky-600 dark:text-sky-400">
            {formatCurrency(monthClaimsTotal)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 font-mono">{currentMonthKey}</div>
        </div>
      </div>

      {/* ERPNext-Style Sub-tabs Navigation Bar */}
      <ModuleSubTabsBar
        activeId={activeSubTab}
        onSelect={setActiveSubTab}
        items={subTabs.map(tab => ({
          id: tab.id,
          label: isAr ? tab.labelAr : tab.labelEn,
          icon: tab.icon,
          count: tab.badge
        }))}
        actions={
          activeSubTab === 'directory' ? (
            <button
              onClick={openAddModal}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              <span>{isAr ? 'إضافة موظف' : 'Add Employee'}</span>
            </button>
          ) : undefined
        }
      />

      {/* Sub-Tab Views */}
      {activeSubTab === 'directory' && (
        <>
          {/* Filters */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div className="flex flex-wrap flex-1 items-center gap-2">
              <div className="relative flex-1 min-w-[210px] max-w-sm">
                <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder={isAr ? 'بحث بالاسم، الكود، المسمى أو الهاتف...' : 'Search name, code, position...'}
                  className={`w-full py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white ${
                    isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
                  }`}
                />
              </div>

              <select
                value={departmentFilter}
                onChange={e => setDepartmentFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="all">{isAr ? 'جميع الأقسام' : 'All Departments'}</option>
                {departmentOptions.map(dept => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>

              {branches.length > 0 && (
                <select
                  value={branchFilter}
                  onChange={e => setBranchFilter(e.target.value)}
                  className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  <option value="all">{isAr ? 'كل الفروع' : 'All Branches'}</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>
                      {isAr ? b.nameAr : b.nameEn || b.nameAr}
                    </option>
                  ))}
                </select>
              )}

              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value as 'all' | EmployeeLifecycleStatus)}
                className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="all">{isAr ? 'كل الحالات الوظيفية' : 'All Statuses'}</option>
                <option value="active">{isAr ? 'على رأس العمل' : 'Active'}</option>
                <option value="on_leave">{isAr ? 'في إجازة' : 'On Leave'}</option>
                <option value="suspended">{isAr ? 'موقوف' : 'Suspended'}</option>
                <option value="terminated">{isAr ? 'منتهي الخدمة' : 'Left'}</option>
              </select>
            </div>
          </div>

          <SelectionExportBar
            totalCount={filteredEmployees.length}
            selectedCount={filteredEmployees.filter(e => selectedIds.includes(e.id)).length}
            onToggleSelectAll={toggleSelectAll}
            onClearSelection={() => setSelectedIds([])}
            onExportExcel={() =>
              exportToExcel({
                fileName: `Employees_${new Date().toISOString().split('T')[0]}`,
                sheetName: isAr ? 'الموظفين' : 'Employees',
                columns: employeeExportColumns,
                rows: buildEmployeeExportRows(),
                isAr
              })
            }
            onExportPdf={() =>
              triggerPdfExport({
                title: isAr ? 'دليل وملفات الموظفين' : 'Employees Directory',
                subtitle: isAr ? `عدد السجلات: ${filteredEmployees.length}` : `Records: ${filteredEmployees.length}`,
                companyName: settings.name,
                companyNameEn: settings.nameEn,
                taxNumber: settings.taxNumber,
                isAr,
                columns: employeeExportColumns,
                rows: buildEmployeeExportRows()
              })
            }
            onDeleteSelected={handleDeleteSelectedEmployees}
            isAr={isAr}
          />

          {employeeDeleteWarning && (
            <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{employeeDeleteWarning}</span>
              </div>
              <button
                type="button"
                onClick={() => setEmployeeDeleteWarning('')}
                className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-900/50"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Employees Directory Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'ملفات وسجل الموظفين' : 'Employee Profiles'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr
                  ? 'اضغط على أي موظف لعرض أو تعديل ملفه الكامل (القسم، الفرع، الوردية، البنك، الراتب والمرفقات)'
                  : 'Click any employee to view or edit full profile, shift, bank & documents'}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-3 text-center w-10">
                      <input
                        type="checkbox"
                        checked={allFilteredSelected}
                        onChange={toggleSelectAll}
                        className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 cursor-pointer"
                      />
                    </th>
                    <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الموظف' : 'Employee'}</th>
                    <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'القسم والفرع' : 'Dept & Branch'}</th>
                    <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الاتصال والدوام' : 'Contact & Shift'}</th>
                    <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'حزمة الراتب' : 'Monthly Package'}</th>
                    <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'ملخص الشهر' : 'Month Record'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {filteredEmployees.map(emp => {
                    const isSelected = selectedIds.includes(emp.id);
                    const totalPkg =
                      (emp.basicSalary || 0) +
                      (emp.housingAllowance || 0) +
                      (emp.transportAllowance || 0) +
                      (emp.otherAllowancesDefault || 0);
                    const lifecycle = emp.employmentStatus || (emp.isActive ? 'active' : 'terminated');
                    const lcBadge = lifecycleLabels[lifecycle];
                    const attMonth = summarizeEmployeeMonthAttendance(attendanceRecords, emp.id, currentMonthKey);
                    const empPenCount = hrPenaltiesRewards.filter(
                      p => p.employeeId === emp.id && p.month === currentMonthKey && p.recordType === 'penalty'
                    ).length;

                    return (
                      <tr
                        key={emp.id}
                        onClick={() => openEditModal(emp)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-indigo-50/60 dark:bg-indigo-950/30 hover:bg-indigo-50 dark:hover:bg-indigo-950/40'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelect(emp.id)}
                            className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-900 dark:text-white">
                          <div className="flex items-center gap-1.5">
                            {emp.employeeCode && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px] text-slate-500">
                                {emp.employeeCode}
                              </span>
                            )}
                            <span className="font-semibold">{emp.name}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 font-normal mt-0.5 flex flex-wrap items-center gap-2">
                            <span>{emp.position}</span>
                            <span className={`px-1.5 py-0.2 rounded text-[10px] font-semibold ${lcBadge.cls}`}>
                              {isAr ? lcBadge.ar : lcBadge.en}
                            </span>
                          </div>
                          {(emp.leaveApproverName || emp.reportsToName) && (
                            <div className="text-[10px] text-indigo-600 dark:text-indigo-400 font-normal mt-0.5">
                              {isAr ? 'معتمد الإجازات:' : 'Leave Approver:'}{' '}
                              {emp.leaveApproverName || emp.reportsToName}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                          <span className="inline-block px-2 py-0.5 rounded text-[11px] bg-slate-100 dark:bg-slate-800 font-medium">
                            {emp.department}
                          </span>
                          {emp.branchName && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                              <Building className="w-3 h-3" />
                              <span>{emp.branchName}</span>
                            </div>
                          )}
                          {emp.costCenterName && (
                            <div className="text-[10px] text-indigo-600 dark:text-indigo-400 mt-0.5">
                              {emp.costCenterName}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                          <div className="font-mono text-[11px]">{emp.phone}</div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {emp.shiftStart || '09:00'} — {emp.shiftEnd || '17:00'}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-end font-mono tabular-nums">
                          <div className="font-bold text-slate-900 dark:text-white">{formatCurrency(totalPkg)}</div>
                          <div className="text-[10px] text-slate-400">
                            {isAr ? 'الأساسي:' : 'Basic:'} {formatCurrency(emp.basicSalary)}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <div className="inline-flex items-center gap-1.5 text-[11px]">
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-mono">
                              {attMonth.effectivePresentDays}{isAr ? 'ح' : 'P'}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-mono">
                              {attMonth.effectiveAbsentDays}{isAr ? 'غ' : 'A'}
                            </span>
                            {empPenCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-mono">
                                {empPenCount}{isAr ? 'ج' : '!'}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredEmployees.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        {isAr ? 'لا يوجد موظفون مطابقون لخيارات البحث' : 'No employees match the selected filters'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeSubTab === 'departments' && <HrDepartmentsTab />}
      {activeSubTab === 'shifts' && <HrShiftsTab />}
      {activeSubTab === 'categories' && <HrCategoriesTab />}
      {activeSubTab === 'attendance' && <HrAttendanceTab />}
      {activeSubTab === 'penalties' && <HrPenaltiesTab />}
      {activeSubTab === 'expenses' && <HrExpensesTab />}
      {activeSubTab === 'leaves' && <HrLeavesTab />}
      {activeSubTab === 'reports' && canViewHrReports && <HrReportsTab />}
      {activeSubTab === 'settings' && canAccessHrSettings && <ModuleSettingsPanel moduleKey="hr" />}

      {/* Tabbed ERPNext-style Employee Profile Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden my-6">
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {editingEmployee
                    ? `${isAr ? 'ملف الموظف:' : 'Employee Profile:'} ${editingEmployee.name}`
                    : isAr ? 'إضافة ملف موظف جديد' : 'New Employee Profile'}
                </h3>
                {editingEmployee && editingEmpMonthSummary && (
                  <p className="text-[11px] text-slate-500 mt-1 flex flex-wrap gap-3">
                    <span>
                      {isAr ? 'حضور الشهر:' : 'Present:'}{' '}
                      <strong className="text-emerald-600 font-mono">{editingEmpMonthSummary.att.effectivePresentDays}</strong>
                    </span>
                    <span>
                      {isAr ? 'غياب:' : 'Absent:'}{' '}
                      <strong className="text-rose-600 font-mono">{editingEmpMonthSummary.att.effectiveAbsentDays}</strong>
                    </span>
                    <span>
                      {isAr ? 'جزاءات:' : 'Penalties:'}{' '}
                      <strong className="text-rose-600 font-mono">{formatCurrency(editingEmpMonthSummary.pen)}</strong>
                    </span>
                    <span>
                      {isAr ? 'مصروفات:' : 'Claims:'}{' '}
                      <strong className="text-sky-600 font-mono">{formatCurrency(editingEmpMonthSummary.exp)}</strong>
                    </span>
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingEmployee && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = editingEmployee;
                      setIsModalOpen(false);
                      setStatementEmployee(target);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{isAr ? 'كشف الحساب' : 'Statement'}</span>
                  </button>
                )}
                {editingEmployee && (() => {
                  const empTxCount = getEmployeeTransactionsCount(editingEmployee.id);
                  const attemptDeleteEmployee = () => {
                    const res = deleteEmployee(editingEmployee.id);
                    if (!res.ok) {
                      setConfirmDeleteEmployee(false);
                      setEmployeeModalError(
                        isAr
                          ? res.messageAr || 'لا يمكن حذف الموظف لوجود معاملات مرتبطة به على النظام.'
                          : res.messageEn || 'Cannot delete employee with linked transactions.'
                      );
                      return;
                    }
                    setSelectedIds(prev => prev.filter(id => id !== editingEmployee.id));
                    setConfirmDeleteEmployee(false);
                    setIsModalOpen(false);
                  };
                  return confirmDeleteEmployee ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={attemptDeleteEmployee}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تأكيد الحذف' : 'Confirm Delete'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteEmployee(false)}
                        className="px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg"
                      >
                        {isAr ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (empTxCount > 0) {
                          attemptDeleteEmployee();
                        } else {
                          setConfirmDeleteEmployee(true);
                        }
                      }}
                      title={
                        empTxCount > 0
                          ? isAr
                            ? 'لا يمكن حذف الموظف لوجود معاملات مرتبطة به على النظام'
                            : 'Cannot delete employee with linked transactions'
                          : isAr
                          ? 'حذف الموظف'
                          : 'Delete employee'
                      }
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                        empTxCount > 0
                          ? 'text-slate-400 bg-slate-100 dark:bg-slate-800 cursor-not-allowed'
                          : 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  );
                })()}
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {employeeModalError && (
              <div className="mx-6 mt-4 flex items-center justify-between gap-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{employeeModalError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setEmployeeModalError('')}
                  className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-900/50"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Profile Inner Tabs */}
            <div className="flex items-center gap-1 px-6 pt-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30">
              {[
                { id: 'job', ar: 'البيانات الوظيفية والتواصل', en: 'Employment & Contact' },
                { id: 'personal', ar: 'الهوية والدوام والبنك', en: 'Personal, Shift & Bank' },
                { id: 'compensation', ar: 'هيكل الراتب والمرفقات', en: 'Salary & Documents' }
              ].map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setModalTab(t.id as 'job' | 'personal' | 'compensation')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-colors whitespace-nowrap ${
                    modalTab === t.id
                      ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-white dark:bg-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  {isAr ? t.ar : t.en}
                </button>
              ))}
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              {modalTab === 'job' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-3">
                    <div className="hidden">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'الرقم الوظيفي' : 'Employee Code'}
                      </label>
                      <input
                        type="text"
                        readOnly
                        disabled
                        value={employeeCode}
                        placeholder="EMP-001"
                        title={isAr ? 'الرقم الوظيفي ثابت ولا يمكن تعديله' : 'Employee code is fixed and cannot be modified'}
                        className="w-full px-3 py-2 text-xs font-mono bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'اسم الموظف *' : 'Employee Name *'}
                        </label>
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={e => setName(e.target.value)}
                          placeholder={isAr ? 'مثال: أحمد محمد عبد الله' : 'Full Name'}
                          className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'رقم البصمة (PIN)' : 'Biometric PIN'}
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={biometricUserId}
                            onChange={e => setBiometricUserId(e.target.value)}
                            placeholder={isAr ? 'يُولّد تلقائياً' : 'Auto generated'}
                            dir="ltr"
                            className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setBiometricUserId(generateNextBiometricPin(employees, editingEmployee?.id))
                            }
                            title={isAr ? 'توليد رقم بصمة تلقائي متاح' : 'Generate next available PIN'}
                            className="px-2.5 py-2 text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 rounded-lg shrink-0 inline-flex items-center gap-1 transition-colors"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>{isAr ? 'توليد' : 'Auto'}</span>
                          </button>
                        </div>
                        {biometricUserId.trim() &&
                          employees.some(
                            emp =>
                              emp.id !== editingEmployee?.id &&
                              (emp.biometricUserId || '').trim() === biometricUserId.trim()
                          ) && (
                            <p className="text-[10px] text-amber-600 dark:text-amber-400 mt-1">
                              {isAr ? 'تنبيه: رقم البصمة مستخدم لدى موظف آخر' : 'Warning: PIN already assigned'}
                            </p>
                          )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'المسمى الوظيفي *' : 'Designation / Job Title *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={position}
                        onChange={e => setPosition(e.target.value)}
                        placeholder={isAr ? 'مثال: محاسب أول / مهندس' : 'e.g. Senior Accountant'}
                        className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <SelectOrAdd
                        entityType="hr_department"
                        label={isAr ? 'القسم / الإدارة' : 'Department'}
                        value={departmentId}
                        onChange={handleDepartmentChange}
                        fallbackDisplay={department}
                        options={hrDepartments.map(d => ({
                          value: d.id,
                          label: `${d.code} - ${isAr ? d.nameAr : d.nameEn || d.nameAr}`
                        }))}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <SelectOrAdd
                        entityType="branch"
                        label={isAr ? 'الفرع' : 'Branch'}
                        value={branchId}
                        onChange={setBranchId}
                        placeholder={isAr ? '— المركز الرئيسي —' : '— Head Office —'}
                        options={branches.map(b => ({
                          value: b.id,
                          label: `${b.code} - ${isAr ? b.nameAr : b.nameEn || b.nameAr}`
                        }))}
                      />
                    </div>

                    <div>
                      <SelectOrAdd
                        entityType="employee"
                        label={isAr ? 'المدير المباشر' : 'Reports To'}
                        value={reportsToId}
                        onChange={nextMgrId => {
                          setReportsToId(nextMgrId);
                          if (leaveApproverUserIds.length === 0 && nextMgrId) {
                            const mgrEmp = employees.find(m => m.id === nextMgrId);
                            if (mgrEmp) {
                              const matchedUser = users.find(
                                u =>
                                  u.status === 'active' &&
                                  ((mgrEmp.email &&
                                    u.email &&
                                    u.email.trim().toLowerCase() === mgrEmp.email.trim().toLowerCase()) ||
                                    u.name.trim().toLowerCase() === mgrEmp.name.trim().toLowerCase())
                              );
                              if (matchedUser) setLeaveApproverUserIds([matchedUser.id]);
                            }
                          }
                        }}
                        placeholder={isAr ? '— اختر المدير المباشر —' : '— Select Manager —'}
                        options={employees
                          .filter(m => !editingEmployee || m.id !== editingEmployee.id)
                          .map(m => ({
                            value: m.id,
                            label: `${m.name} (${m.position})`
                          }))}
                      />
                    </div>

                    <div>
                      <SelectOrAdd
                        entityType="cost_center"
                        label={isAr ? 'مركز التكلفة' : 'Cost Center'}
                        value={costCenterId}
                        onChange={setCostCenterId}
                        placeholder={isAr ? '— اختر مركز التكلفة —' : '— Select Cost Center —'}
                        options={costCenters
                          .filter(cc => !cc.isGroup && cc.isActive)
                          .map(cc => ({
                            value: cc.id,
                            label: `${cc.code} - ${isAr ? cc.nameAr : cc.nameEn || cc.nameAr}`
                          }))}
                      />
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-900/60 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {isAr
                          ? 'معتمدو الإجازات (المدير المباشر / المسؤولون عن الموافقة أو الرفض)'
                          : 'Leave Approvers (Authorized Managers)'}
                      </label>
                      {leaveApproverUserIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setLeaveApproverUserIds([])}
                          className="text-[11px] font-semibold text-rose-600 hover:underline"
                        >
                          {isAr ? 'مسح الكل' : 'Clear all'}
                        </button>
                      )}
                    </div>

                    {/* Selected approvers chips */}
                    {leaveApproverUserIds.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {leaveApproverUserIds.map(uid => {
                          const u = users.find(item => item.id === uid);
                          const display = u
                            ? `${u.name}${u.jobTitle ? ` (${u.jobTitle})` : ''}`
                            : uid;
                          return (
                            <span
                              key={uid}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 shadow-2xs"
                            >
                              <span>{display}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setLeaveApproverUserIds(prev => prev.filter(id => id !== uid))
                                }
                                className="text-slate-400 hover:text-rose-500"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* Searchable Multi-Select User Picker */}
                    <div className="relative">
                      <div className="relative">
                        <Search
                          className={`w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 text-slate-400 ${
                            isAr ? 'right-3' : 'left-3'
                          }`}
                        />
                        <input
                          type="text"
                          value={approverSearch}
                          onFocus={() => setIsApproverPickerOpen(true)}
                          onChange={e => {
                            setApproverSearch(e.target.value);
                            setIsApproverPickerOpen(true);
                          }}
                          placeholder={
                            isAr
                              ? 'ابحث باسم المدير أو المسمى الوظيفي لإضافته كمعتمد...'
                              : 'Search manager by name or title to add...'
                          }
                          className={`w-full py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500 ${
                            isAr ? 'pr-9 pl-8' : 'pl-9 pr-8'
                          }`}
                        />
                        {isApproverPickerOpen && (
                          <button
                            type="button"
                            onClick={() => setIsApproverPickerOpen(false)}
                            className={`absolute top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-[11px] font-semibold ${
                              isAr ? 'left-2.5' : 'right-2.5'
                            }`}
                          >
                            {isAr ? 'إغلاق' : 'Done'}
                          </button>
                        )}
                      </div>

                      {isApproverPickerOpen && (
                        <div className="mt-1.5 max-h-44 overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 shadow-lg">
                          {users
                            .filter(u => {
                              if (u.status !== 'active') return false;
                              const q = approverSearch.trim().toLowerCase();
                              if (!q) return true;
                              return (
                                u.name.toLowerCase().includes(q) ||
                                (u.jobTitle || '').toLowerCase().includes(q) ||
                                u.username.toLowerCase().includes(q) ||
                                (u.email || '').toLowerCase().includes(q)
                              );
                            })
                            .map(u => {
                              const selected = leaveApproverUserIds.includes(u.id);
                              return (
                                <button
                                  key={u.id}
                                  type="button"
                                  onClick={() =>
                                    setLeaveApproverUserIds(prev =>
                                      prev.includes(u.id)
                                        ? prev.filter(id => id !== u.id)
                                        : [...prev, u.id]
                                    )
                                  }
                                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-start text-xs transition-colors ${
                                    selected
                                      ? 'bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-semibold'
                                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div className="truncate">{u.name}</div>
                                    <div className="text-[10px] text-slate-400 truncate">
                                      {u.jobTitle || `@${u.username}`}
                                    </div>
                                  </div>
                                  {selected && <Check className="w-4 h-4 text-indigo-600 shrink-0" />}
                                </button>
                              );
                            })}
                        </div>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isAr
                        ? 'يمكنك اختيار شخص واحد أو أكثر؛ أي معتمد مختار هنا يملك صلاحية الموافقة أو الرفض لطلبات إجازة هذا الموظف.'
                        : 'You can pick one or more managers; any selected approver can approve or reject leave requests for this employee.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'نوع التوظيف' : 'Employment Type'}
                      </label>
                      <select
                        value={employmentType}
                        onChange={e => setEmploymentType(e.target.value as EmploymentType)}
                        className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      >
                        {Object.entries(employmentTypeLabels).map(([k, v]) => (
                          <option key={k} value={k}>
                            {isAr ? v.ar : v.en}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'الحالة الوظيفية' : 'Status'}
                      </label>
                      <select
                        value={employmentStatus}
                        onChange={e => setEmploymentStatus(e.target.value as EmployeeLifecycleStatus)}
                        className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      >
                        {Object.entries(lifecycleLabels).map(([k, v]) => (
                          <option key={k} value={k}>
                            {isAr ? v.ar : v.en}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'تاريخ التعيين' : 'Join Date'}
                      </label>
                      <input
                        type="date"
                        required
                        value={joinDate}
                        onChange={e => setJoinDate(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رقم الهاتف *' : 'Phone *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={phone}
                        onChange={e => setPhone(e.target.value)}
                        placeholder="+20 100 000 0000"
                        className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'البريد الإلكتروني' : 'Email'}
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="employee@company.com"
                        className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              {modalTab === 'personal' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رقم الهوية / الرقم القومي' : 'National ID'}
                      </label>
                      <input
                        type="text"
                        value={nationalId}
                        onChange={e => setNationalId(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'تاريخ الميلاد' : 'Date of Birth'}
                      </label>
                      <input
                        type="date"
                        value={birthDate}
                        onChange={e => setBirthDate(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'النوع' : 'Gender'}
                      </label>
                      <select
                        value={gender}
                        onChange={e => setGender(e.target.value as 'male' | 'female')}
                        className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      >
                        <option value="male">{isAr ? 'ذكر' : 'Male'}</option>
                        <option value="female">{isAr ? 'أنثى' : 'Female'}</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'عنوان السكن' : 'Residential Address'}
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={e => setAddress(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Work Shift & Custom Schedule */}
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                      <div className="sm:col-span-2">
                        <SelectOrAdd
                          entityType="searchable"
                          label={isAr ? 'الوردية ومواعيد الدوام' : 'Assigned Work Shift'}
                          value={shiftId}
                          onChange={nextShiftId => {
                            setShiftId(nextShiftId);
                            const sh = hrShifts.find(s => s.id === nextShiftId);
                            if (sh && !customShift) {
                              setShiftStart(sh.startTime);
                              setShiftEnd(sh.endTime);
                            }
                          }}
                          placeholder={isAr ? 'اختر الوردية الرسمية...' : 'Select work shift...'}
                          options={hrShifts
                            .filter(s => s.isActive || s.id === shiftId)
                            .map(s => ({
                              value: s.id,
                              label: `${s.nameAr} (${s.startTime} — ${s.endTime})`
                            }))}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          {isAr ? 'انتهاء العقد' : 'Contract End'}
                        </label>
                        <input
                          type="date"
                          value={contractEndDate}
                          onChange={e => setContractEndDate(e.target.value)}
                          className="w-full px-2.5 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={customShift}
                          onChange={e => {
                            const nextCustom = e.target.checked;
                            setCustomShift(nextCustom);
                            if (!nextCustom && shiftId) {
                              const sh = hrShifts.find(s => s.id === shiftId);
                              if (sh) {
                                setShiftStart(sh.startTime);
                                setShiftEnd(sh.endTime);
                              }
                            }
                          }}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                        />
                        <span>
                          {isAr
                            ? 'تخصيص وقت حضور وانصراف خاص لهذا الموظف (بدلاً من وقت الوردية)'
                            : 'Custom shift hours for this employee'}
                        </span>
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          {isAr ? 'بداية الدوام' : 'Shift Start'}
                        </label>
                        <input
                          type="time"
                          disabled={!customShift && Boolean(shiftId)}
                          value={shiftStart}
                          onChange={e => setShiftStart(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 disabled:opacity-60 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          {isAr ? 'نهاية الدوام' : 'Shift End'}
                        </label>
                        <input
                          type="time"
                          disabled={!customShift && Boolean(shiftId)}
                          value={shiftEnd}
                          onChange={e => setShiftEnd(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 disabled:opacity-60 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Per-Employee Leave Balances by Type */}
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          {isAr ? 'رصيد الإجازات حسب النوع (أيام)' : 'Leave Balances by Type (Days)'}
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {isAr
                            ? 'حدد أو زوّد رصيد كل نوع إجازة لهذا الموظف أو أضف نوع إجازة جديد.'
                            : 'Configure or increase each leave type balance for this employee.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsAddLeaveTypeOpen(prev => !prev)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isAr ? 'إضافة نوع إجازة' : 'Add Leave Type'}</span>
                      </button>
                    </div>

                    {isAddLeaveTypeOpen && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-indigo-200 dark:border-indigo-800">
                        <input
                          type="text"
                          value={newLeaveTypeAr}
                          onChange={e => setNewLeaveTypeAr(e.target.value)}
                          placeholder={isAr ? 'اسم النوع (مثل: إجازة حج / زواج)' : 'Leave type name'}
                          className="sm:col-span-1 px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] text-slate-500 shrink-0">{isAr ? 'الرصيد:' : 'Days:'}</span>
                          <NumericInput
                            min="0"
                            integerOnly
                            value={newLeaveTypeBalance}
                            onChange={val => setNewLeaveTypeBalance(val)}
                            className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const label = newLeaveTypeAr.trim();
                            if (!label) return;
                            const createdCat = addHrCategory({
                              code: `LV-${String(hrCategories.filter(c => c.scope === 'leave').length + 1).padStart(2, '0')}`,
                              scope: 'leave',
                              nameAr: label,
                              nameEn: label,
                              isActive: true
                            });
                            setLeaveBalances(prev => ({
                              ...prev,
                              [createdCat.id]: Math.max(0, Number(newLeaveTypeBalance) || 0)
                            }));
                            setNewLeaveTypeAr('');
                            setNewLeaveTypeBalance(7);
                            setIsAddLeaveTypeOpen(false);
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                        >
                          {isAr ? 'إضافة وتعيين' : 'Add & Set'}
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {getLeaveTypeOptions(hrCategories)
                        .filter(lt => lt.hasBalance)
                        .map(lt => {
                          const val = leaveBalances[lt.key] ?? lt.defaultBalance;
                          return (
                            <div key={lt.key}>
                              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1 truncate">
                                {isAr ? lt.ar : lt.en}
                              </label>
                              <NumericInput
                                min="0"
                                integerOnly
                                value={val}
                                onChange={nextVal => {
                                  setLeaveBalances(prev => ({ ...prev, [lt.key]: nextVal }));
                                  if (lt.key === 'annual') setAnnualLeaveBalance(nextVal);
                                }}
                                className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                              />
                            </div>
                          );
                        })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم البنك' : 'Bank Name'}
                      </label>
                      <input
                        type="text"
                        value={bankName}
                        onChange={e => setBankName(e.target.value)}
                        placeholder={isAr ? 'مثال: البنك التجاري الدولي / الراجحي' : 'Bank Name'}
                        className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رقم الآيبان / الحساب البنكي' : 'Bank Account / IBAN'}
                      </label>
                      <input
                        type="text"
                        value={bankIban}
                        onChange={e => setBankIban(e.target.value)}
                        placeholder="SA / EG ..."
                        className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'جهة اتصال للطوارئ' : 'Emergency Contact'}
                      </label>
                      <input
                        type="text"
                        value={emergencyContactName}
                        onChange={e => setEmergencyContactName(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'هاتف الطوارئ' : 'Emergency Phone'}
                      </label>
                      <input
                        type="text"
                        value={emergencyContactPhone}
                        onChange={e => setEmergencyContactPhone(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              {modalTab === 'compensation' && (
                <div className="space-y-4">
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-3 border border-slate-200 dark:border-slate-700">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                      {isAr ? 'هيكل الراتب والبدلات الشهرية الافتراضي' : 'Default Monthly Salary Structure'}
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                          {isAr ? 'الراتب الأساسي' : 'Basic Salary'}
                        </label>
                        <NumericInput
                          min="0"
                          value={basicSalary}
                          onChange={val => setBasicSalary(val)}
                          className="w-full px-2.5 py-1.5 text-xs font-mono font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                          {isAr ? 'بدل سكن' : 'Housing'}
                        </label>
                        <NumericInput
                          min="0"
                          value={housingAllowance}
                          onChange={val => setHousingAllowance(val)}
                          className="w-full px-2.5 py-1.5 text-xs font-mono font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                          {isAr ? 'بدل نقل' : 'Transport'}
                        </label>
                        <NumericInput
                          min="0"
                          value={transportAllowance}
                          onChange={val => setTransportAllowance(val)}
                          className="w-full px-2.5 py-1.5 text-xs font-mono font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                          {isAr ? 'بدلات أخرى' : 'Other Allowances'}
                        </label>
                        <NumericInput
                          min="0"
                          value={otherAllowancesDefault}
                          onChange={val => setOtherAllowancesDefault(val)}
                          className="w-full px-2.5 py-1.5 text-xs font-mono font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-white tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
                      <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={gosiEnabled}
                          onChange={e => setGosiEnabled(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                        />
                        <span>{isAr ? 'تطبيق استقطاع التأمينات الاجتماعية تلقائياً' : 'Enable Statutory GOSI Deduction'}</span>
                      </label>
                      {gosiEnabled && (
                        <div className="flex items-center gap-1.5 text-xs">
                          <span className="text-slate-500">{isAr ? 'النسبة %:' : 'Rate %:'}</span>
                          <NumericInput
                            min="0"
                            value={gosiRatePercent}
                            onChange={val => setGosiRatePercent(val)}
                            className="w-20 px-2 py-1 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                          />
                        </div>
                      )}
                    </div>

                    <div className="flex justify-between items-center text-xs font-bold pt-2 border-t border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400">
                      <span>{isAr ? 'إجمالي الراتب الشهري التعاقدي:' : 'Total Monthly Package:'}</span>
                      <span className="font-mono tabular-nums text-sm">
                        {formatCurrency(basicSalary + housingAllowance + transportAllowance + otherAllowancesDefault)}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'ملاحظات ملف الموظف' : 'HR Notes'}
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>

                  <AttachmentsField
                    attachments={attachments}
                    onChange={setAttachments}
                    title={isAr ? 'مستندات الموظف (العقد، الهوية، مسوغات التعيين)' : 'Employee Documents'}
                  />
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
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
                >
                  {isAr ? 'حفظ ملف الموظف' : 'Save Employee Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <PartyStatementModal
        isOpen={Boolean(statementEmployee)}
        partyType="employee"
        partyId={statementEmployee?.id || ''}
        partyName={statementEmployee?.name}
        onClose={() => setStatementEmployee(null)}
      />
    </div>
  );
};
