import React, { useEffect, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { useUsers } from './hooks/useUsers';
import { ErpUser, UserPermission, UserRole } from './types';
import { UsersReportsTab } from './UsersReportsTab';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { ModuleSubTabsBar } from '../../components/Common/ModuleSubTabsBar';
import {
  ExportColumn,
  exportToExcel,
  getExportRecords,
  triggerPdfExport
} from '../../utils/exportUtils';
import {
  UserProfileView,
  MODULE_LIST,
  PERMISSION_ACTIONS,
  EMPTY_PERMISSION,
  resolveUserPermissions,
  countEnabledPermissions
} from './UserProfileView';
import { UserAccessPermissionsEditor, UserAccessState } from './UserAccessPermissionsEditor';
import { validateStrongPassword } from '../../utils/securityUtils';
import {
  Users,
  ShieldCheck,
  UserPlus,
  Search,
  LayoutGrid,
  List,
  Trash2,
  Power,
  CheckCircle2,
  Building2,
  GitBranch,
  MonitorSmartphone,
  Mail,
  Phone,
  Clock,
  Shield,
  X,
  BarChart3,
  RotateCcw,
  Check,
  Briefcase,
  AlertCircle,
  Plus
} from 'lucide-react';

export const UsersModule: React.FC = () => {
  const {
    users,
    allUsers,
    roles,
    currentUser,
    selectedUserProfileId,
    setSelectedUserProfileId,
    userProfileTab,
    setUserProfileTab,
    activityLogs,
    stats,
    searchTerm,
    setSearchTerm,
    roleFilter,
    setRoleFilter,
    statusFilter,
    setStatusFilter,
    viewMode,
    setViewMode,
    addUser,
    updateUser,
    deleteUser,
    addRole,
    deleteRole,
    updateRolePermissions,
    resetRolePermissions,
    toggleUserStatus,
    isAr
  } = useUsers();

  const { companies, allBranches, allPosProfiles, settings, hasPermission, isModuleEnabledForCompany, setActiveTab, layoutMode, logout } = useErp();
  const [activeScreen, setActiveScreen] = useState<'users' | 'roles' | 'reports'>('users');
  const [isAddRoleModalOpen, setIsAddRoleModalOpen] = useState(false);
  const buildEmptyPermissionsMap = (): Record<string, UserPermission> => {
    const map: Record<string, UserPermission> = {};
    MODULE_LIST.forEach(m => {
      map[m.key] = { ...EMPTY_PERMISSION };
    });
    return map;
  };
  const [newRoleForm, setNewRoleForm] = useState({
    nameAr: '',
    nameEn: '',
    descriptionAr: '',
    baseRoleToClone: '' as string,
    permissions: buildEmptyPermissionsMap()
  });
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [createdRoleKey, setCreatedRoleKey] = useState<UserRole | null>(null);
  const [roleSaveNotice, setRoleSaveNotice] = useState<string | null>(null);

  const canCreateUser = hasPermission('users', 'create');
  const canEditUser = hasPermission('users', 'edit');
  const canDeleteUser = hasPermission('users', 'delete');
  const canViewUserReports = hasPermission('users', 'reports');
  const canManageUsers = canEditUser || currentUser.role === 'super_admin';
  const canViewDirectory = hasPermission('users', 'view');

  useEffect(() => {
    if (activeScreen === 'reports' && !canViewUserReports) {
      setActiveScreen('users');
    }
  }, [activeScreen, canViewUserReports]);

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ErpUser | null>(null);
  const [confirmDeleteInModal, setConfirmDeleteInModal] = useState(false);
  const [userSaveNotice, setUserSaveNotice] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    username: '',
    password: '',
    role: 'accountant' as UserRole,
    phone: '',
    branch: isAr ? 'المقر الرئيسي - القاهرة' : 'Headquarters - Cairo',
    jobTitle: '',
    department: '',
    status: 'active' as 'active' | 'inactive',
    companyAccessMode: 'all' as 'all' | 'specific',
    allowedCompanyIds: companies.map(c => c.id),
    branchAccessMode: 'all' as 'all' | 'specific',
    allowedBranchIds: allBranches.map(b => b.id),
    posAccessMode: 'all' as 'all' | 'specific' | 'none',
    allowedPosProfileIds: allPosProfiles.map(p => p.id)
  });

  const getUserCompaniesSummary = (u: ErpUser) => {
    if (u.allowedCompanyIds === undefined) {
      return isAr ? 'جميع الشركات' : 'All Companies';
    }
    if (u.allowedCompanyIds.length === 0) {
      return isAr ? 'بدون شركات' : 'No Companies';
    }
    const names = u.allowedCompanyIds
      .map(cid => companies.find(c => c.id === cid))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .map(c => (isAr ? c.settings.name : c.settings.nameEn || c.settings.name));
    return names.length > 0 ? names.join('، ') : isAr ? 'بدون شركات' : 'No Companies';
  };

  const getUserBranchesSummary = (u: ErpUser) => {
    if (u.allowedBranchIds === undefined) {
      return isAr ? 'جميع الفروع' : 'All Branches';
    }
    if (u.allowedBranchIds.length === 0) {
      return isAr ? 'بدون فروع' : 'No Branches';
    }
    const names = u.allowedBranchIds
      .map(bid => allBranches.find(b => b.id === bid))
      .filter((b): b is NonNullable<typeof b> => Boolean(b))
      .map(b => (isAr ? b.nameAr : b.nameEn || b.nameAr));
    return names.length > 0 ? names.join('، ') : isAr ? 'بدون فروع' : 'No Branches';
  };

  const getUserPosSummary = (u: ErpUser) => {
    const compIds = u.allowedCompanyIds ?? companies.map(c => c.id);
    const hasPos = allPosProfiles.some(p => compIds.includes(p.companyId || 'comp-1'));
    if (!hasPos) {
      return isAr ? 'غير متوفر' : 'N/A';
    }
    if (u.allowedPosProfileIds === undefined) {
      return isAr ? 'جميع نقاط البيع' : 'All POS';
    }
    if (u.allowedPosProfileIds.length === 0) {
      return isAr ? 'بدون نقاط بيع' : 'No POS';
    }
    const names = u.allowedPosProfileIds
      .map(pid => allPosProfiles.find(p => p.id === pid))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .map(p => (isAr ? p.nameAr : p.nameEn || p.nameAr));
    return names.length > 0 ? names.join('، ') : isAr ? 'بدون نقاط بيع' : 'No POS';
  };

  const openProfile = (userId: string, tab: 'info' | 'permissions' | 'activity' = 'info') => {
    setUserProfileTab(tab);
    setSelectedUserProfileId(userId);
  };

  const openAddModal = () => {
    setEditingUser(null);
    setConfirmDeleteInModal(false);
    setFormError(null);
    setUserSaveNotice(null);
    setFormData({
      name: '',
      email: '',
      username: '',
      password: '',
      role: 'accountant',
      phone: '',
      branch: isAr ? 'المقر الرئيسي - القاهرة' : 'Headquarters - Cairo',
      jobTitle: '',
      department: '',
      status: 'active',
      companyAccessMode: 'all',
      allowedCompanyIds: companies.map(c => c.id),
      branchAccessMode: 'all',
      allowedBranchIds: allBranches.map(b => b.id),
      posAccessMode: 'all',
      allowedPosProfileIds: allPosProfiles.map(p => p.id)
    });
    setIsAddModalOpen(true);
  };

  const openEditModal = (u: ErpUser) => {
    setEditingUser(u);
    setConfirmDeleteInModal(false);
    setFormError(null);
    setUserSaveNotice(null);
    setFormData({
      name: u.name,
      email: u.email,
      username: u.username,
      password: '',
      role: u.role,
      phone: u.phone || '',
      branch: u.branch || (isAr ? 'المقر الرئيسي - القاهرة' : 'Headquarters - Cairo'),
      jobTitle: u.jobTitle || '',
      department: u.department || '',
      status: u.status,
      companyAccessMode: u.allowedCompanyIds === undefined ? 'all' : 'specific',
      allowedCompanyIds: u.allowedCompanyIds ?? companies.map(c => c.id),
      branchAccessMode: u.allowedBranchIds === undefined ? 'all' : 'specific',
      allowedBranchIds: u.allowedBranchIds ?? allBranches.map(b => b.id),
      posAccessMode:
        u.allowedPosProfileIds === undefined
          ? 'all'
          : u.allowedPosProfileIds.length === 0
          ? 'none'
          : 'specific',
      allowedPosProfileIds: u.allowedPosProfileIds ?? allPosProfiles.map(p => p.id)
    });
    setIsAddModalOpen(true);
  };

  const handleFormAccessChange = (next: UserAccessState) => {
    setFormError(null);
    setFormData(prev => ({
      ...prev,
      companyAccessMode: next.companyAccessMode,
      allowedCompanyIds: next.allowedCompanyIds,
      branchAccessMode: next.branchAccessMode,
      allowedBranchIds: next.allowedBranchIds,
      posAccessMode: next.posAccessMode,
      allowedPosProfileIds: next.allowedPosProfileIds
    }));
  };

  const isCurrentAdministrator =
    currentUser.id === 'user-1' || currentUser.username.trim().toLowerCase() === 'administrator';

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.username.trim()) return;
    if (!isCurrentAdministrator && formData.username.trim().toLowerCase() === 'administrator') {
      setFormError(
        isAr
          ? 'اسم المستخدم "Administrator" محجوز للنظام ولا يمكن استخدامه.'
          : 'Username "Administrator" is reserved for system administration.'
      );
      return;
    }
    if (formData.companyAccessMode === 'specific' && formData.allowedCompanyIds.length === 0) {
      setFormError(
        isAr
          ? 'يرجى تحديد شركة واحدة على الأقل للمستخدم أو اختيار الوصول لجميع الشركات.'
          : 'Please select at least one company or choose All Companies.'
      );
      return;
    }

    const targetCompanyIds =
      formData.companyAccessMode === 'all' ? companies.map(c => c.id) : formData.allowedCompanyIds;
    const availableBranchesCount = allBranches.filter(b =>
      targetCompanyIds.includes(b.companyId || 'comp-1')
    ).length;
    if (
      formData.branchAccessMode === 'specific' &&
      availableBranchesCount > 0 &&
      formData.allowedBranchIds.length === 0
    ) {
      setFormError(
        isAr
          ? 'يرجى تحديد فرع واحد على الأقل من فروع الشركات المختارة أو اختيار جميع الفروع.'
          : 'Please select at least one branch or choose All Branches.'
      );
      return;
    }

    const availablePosCount = allPosProfiles.filter(p =>
      targetCompanyIds.includes(p.companyId || 'comp-1')
    ).length;
    if (
      formData.posAccessMode === 'specific' &&
      availablePosCount > 0 &&
      formData.allowedPosProfileIds.length === 0
    ) {
      setFormError(
        isAr
          ? 'يرجى تحديد نقطة بيع واحدة على الأقل أو اختيار "بدون نقاط بيع".'
          : 'Please select at least one POS profile or choose No POS.'
      );
      return;
    }
    setFormError(null);

    const resolvedCompanyIds =
      formData.companyAccessMode === 'all' ? undefined : formData.allowedCompanyIds;
    const resolvedBranchIds =
      formData.branchAccessMode === 'all' ? undefined : formData.allowedBranchIds;
    const resolvedPosProfileIds =
      formData.posAccessMode === 'all'
        ? undefined
        : formData.posAccessMode === 'none'
        ? []
        : formData.allowedPosProfileIds;

    if (!editingUser) {
      if (!formData.password.trim()) {
        setFormError(
          isAr ? 'كلمة المرور مطلوبة عند إنشاء مستخدم جديد.' : 'Password is required for new users.'
        );
        return;
      }
      const strength = validateStrongPassword(formData.password, 6);
      if (!strength.valid) {
        setFormError(isAr ? strength.reasonAr : strength.reasonEn);
        return;
      }
    } else if (formData.password.trim()) {
      const strength = validateStrongPassword(formData.password, 6);
      if (!strength.valid) {
        setFormError(isAr ? strength.reasonAr : strength.reasonEn);
        return;
      }
    }

    if (editingUser) {
      const updatedFields = {
        name: formData.name,
        email: formData.email,
        username: formData.username,
        ...(formData.password.trim() ? { password: formData.password.trim() } : {}),
        role: formData.role,
        phone: formData.phone,
        branch: formData.branch,
        jobTitle: formData.jobTitle,
        department: formData.department,
        status: formData.status,
        allowedCompanyIds: resolvedCompanyIds,
        allowedBranchIds: resolvedBranchIds,
        allowedPosProfileIds: resolvedPosProfileIds
      };
      updateUser(editingUser.id, updatedFields);
      setEditingUser({ ...editingUser, ...updatedFields });
      setFormData(prev => ({ ...prev, password: '' }));
      setUserSaveNotice(isAr ? 'تم حفظ بيانات المستخدم بنجاح' : 'User saved successfully');
    } else {
      const avatarColors = ['bg-indigo-600', 'bg-emerald-600', 'bg-blue-600', 'bg-purple-600', 'bg-amber-600'];
      const created = addUser({
        name: formData.name,
        email: formData.email,
        username: formData.username,
        password: formData.password.trim(),
        role: formData.role,
        phone: formData.phone,
        branch: formData.branch,
        jobTitle: formData.jobTitle,
        department: formData.department,
        status: formData.status,
        allowedCompanyIds: resolvedCompanyIds,
        allowedBranchIds: resolvedBranchIds,
        allowedPosProfileIds: resolvedPosProfileIds,
        lastLogin: isAr ? 'جديد (لم يدخل بعد)' : 'New (Not logged in)',
        avatarColor: avatarColors[Math.floor(Math.random() * avatarColors.length)]
      });
      if (!created) {
        setFormError(
          isAr ? 'تعذر إضافة المستخدم. تحقق من اسم المستخدم.' : 'Could not add user. Check username.'
        );
        return;
      }
      setEditingUser(created);
      setFormData(prev => ({ ...prev, password: '' }));
      setUserSaveNotice(isAr ? 'تم إنشاء وحفظ المستخدم بنجاح' : 'User created successfully');
    }
  };

  const handleDeleteUser = (u: ErpUser) => {
    if (u.id === currentUser.id) {
      setActionNotice(
        isAr ? 'لا يمكنك حذف حسابك الحالي المستخدم حالياً.' : 'Cannot delete the current active user.'
      );
      setTimeout(() => setActionNotice(null), 3500);
      return;
    }
    deleteUser(u.id);
    setSelectedIds(prev => prev.filter(id => id !== u.id));
    if (selectedUserProfileId === u.id) {
      setSelectedUserProfileId(null);
    }
    setActionNotice(isAr ? `تم حذف المستخدم "${u.name}" من النظام.` : `User "${u.name}" deleted.`);
    setTimeout(() => setActionNotice(null), 3000);
  };

  const handleToggleRolePerm = (roleKey: UserRole, moduleKey: string, actionKey: keyof UserPermission) => {
    const roleCfg = roles.find(r => r.role === roleKey);
    if (!roleCfg) return;
    const rawMod = roleCfg.permissions[moduleKey] || { ...EMPTY_PERMISSION };
    const currentMod: UserPermission = {
      ...EMPTY_PERMISSION,
      ...rawMod,
      reports: rawMod.reports !== undefined ? Boolean(rawMod.reports) : Boolean(rawMod.view),
      settings: rawMod.settings !== undefined ? Boolean(rawMod.settings) : Boolean(rawMod.edit)
    };
    const nextVal = !currentMod[actionKey];
    const nextMod: UserPermission = { ...currentMod, [actionKey]: nextVal };
    if (actionKey !== 'view' && nextVal) {
      nextMod.view = true;
    }
    if (actionKey === 'view' && !nextVal) {
      nextMod.create = false;
      nextMod.edit = false;
      nextMod.delete = false;
      nextMod.post = false;
      nextMod.reports = false;
      nextMod.settings = false;
    }
    updateRolePermissions(roleKey, {
      ...roleCfg.permissions,
      [moduleKey]: nextMod
    });
  };

  const selectedProfileUser = selectedUserProfileId
    ? allUsers.find(u => u.id === selectedUserProfileId) || null
    : null;

  if (selectedProfileUser) {
    return (
      <UserProfileView
        user={selectedProfileUser}
        roles={roles}
        companies={companies}
        allBranches={allBranches}
        allPosProfiles={allPosProfiles}
        isCurrentUser={selectedProfileUser.id === currentUser.id}
        canManageUsers={canManageUsers}
        canDeleteUser={canDeleteUser}
        canViewDirectory={canViewDirectory}
        initialTab={userProfileTab}
        activityLogs={activityLogs}
        onBack={() => {
          setSelectedUserProfileId(null);
          if (!canViewDirectory) {
            setActiveTab(layoutMode === 'icons' ? 'apps' : 'dashboard');
          }
        }}
        onUpdateUser={updateUser}
        onToggleStatus={toggleUserStatus}
        onDeleteUser={(id) => {
          const target = allUsers.find(u => u.id === id);
          if (target) handleDeleteUser(target);
        }}
        onLogout={logout}
        isAr={isAr}
      />
    );
  }

  const getRoleBadge = (roleKey: UserRole) => {
    const r = roles.find(role => role.role === roleKey);
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border ${r?.badgeColor || 'text-slate-600 bg-slate-50 border-slate-200'}`}>
        {isAr ? r?.nameAr || roleKey : r?.nameEn || roleKey}
      </span>
    );
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const allUsersSelected = users.length > 0 && users.every(u => selectedIds.includes(u.id));

  const toggleSelectAll = () => {
    if (allUsersSelected) {
      const visibleSet = new Set(users.map(u => u.id));
      setSelectedIds(prev => prev.filter(id => !visibleSet.has(id)));
    } else {
      setSelectedIds(Array.from(new Set([...selectedIds, ...users.map(u => u.id)])));
    }
  };

  const handleDeleteSelectedUsers = () => {
    if (!canDeleteUser) return;
    const visibleSelected = users.filter(u => selectedIds.includes(u.id));
    const deletable = visibleSelected.filter(u => u.id !== currentUser.id);
    const skippedCurrent = visibleSelected.some(u => u.id === currentUser.id);

    deletable.forEach(u => deleteUser(u.id));
    const deletedSet = new Set(deletable.map(u => u.id));
    setSelectedIds(prev => prev.filter(id => !deletedSet.has(id)));

    if (deletable.length > 0 && skippedCurrent) {
      setActionNotice(
        isAr
          ? `تم حذف ${deletable.length} مستخدم، وتم استثناء حسابك الحالي.`
          : `Deleted ${deletable.length} user(s); your active account was kept.`
      );
    } else if (deletable.length > 0) {
      setActionNotice(
        isAr
          ? `تم حذف ${deletable.length} مستخدم من النظام.`
          : `Deleted ${deletable.length} user(s).`
      );
    } else if (skippedCurrent) {
      setActionNotice(
        isAr
          ? 'لا يمكنك حذف حسابك الحالي المستخدم حالياً.'
          : 'Cannot delete the current active user.'
      );
    }
    setTimeout(() => setActionNotice(null), 3500);
  };

  const userExportColumns: ExportColumn[] = [
    { header: isAr ? 'الاسم' : 'Name', key: 'name' },
    { header: isAr ? 'اسم المستخدم' : 'Username', key: 'username' },
    { header: isAr ? 'البريد الإلكتروني' : 'Email', key: 'email' },
    { header: isAr ? 'الهاتف' : 'Phone', key: 'phone' },
    { header: isAr ? 'المسمى الوظيفي' : 'Job Title', key: 'jobTitle' },
    { header: isAr ? 'القسم' : 'Department', key: 'department' },
    { header: isAr ? 'الفرع' : 'Branch', key: 'branch' },
    { header: isAr ? 'الدور الوظيفي' : 'Role', key: 'role' },
    { header: isAr ? 'الشركات المصرحة' : 'Companies', key: 'companies' },
    { header: isAr ? 'الفروع المصرحة' : 'Authorized Branches', key: 'allowedBranches' },
    { header: isAr ? 'نقاط البيع المصرحة' : 'Authorized POS', key: 'allowedPos' },
    { header: isAr ? 'الحالة' : 'Status', key: 'status' },
    { header: isAr ? 'آخر دخول' : 'Last Login', key: 'lastLogin' }
  ];

  const buildUserExportRows = () =>
    getExportRecords(users, new Set(selectedIds)).map(u => {
      const r = roles.find(role => role.role === u.role);
      return {
        name: u.name,
        username: `@${u.username}`,
        email: u.email || '—',
        phone: u.phone || '—',
        jobTitle: u.jobTitle || '—',
        department: u.department || '—',
        branch: u.branch || '—',
        role: (isAr ? r?.nameAr : r?.nameEn) || u.role,
        companies: getUserCompaniesSummary(u),
        allowedBranches: getUserBranchesSummary(u),
        allowedPos: getUserPosSummary(u),
        status: u.status === 'active' ? (isAr ? 'نشط' : 'Active') : (isAr ? 'معطل' : 'Inactive'),
        lastLogin: u.lastLogin || '—'
      };
    });

  const handleExportExcel = () => {
    const rows = buildUserExportRows();
    exportToExcel({
      fileName: `Users_${new Date().toISOString().split('T')[0]}`,
      sheetName: isAr ? 'المستخدمون' : 'Users',
      columns: userExportColumns,
      rows,
      isAr
    });
  };

  const handleExportPdf = () => {
    const rows = buildUserExportRows();
    triggerPdfExport({
      title: isAr ? 'دليل المستخدمين والصلاحيات' : 'Users & Permissions Directory',
      subtitle: isAr ? `عدد السجلات: ${rows.length}` : `Records: ${rows.length}`,
      companyName: settings.name,
      companyNameEn: settings.nameEn,
      taxNumber: settings.taxNumber,
      isAr,
      columns: userExportColumns,
      rows
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. TOP MODULE KPIS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'إجمالي المستخدمين' : 'Total Users'}</span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
            {stats.totalUsers}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {isAr ? 'حسابات مسجلة بالنظام' : 'Registered accounts'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'المستخدمون النشطون' : 'Active Users'}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 font-mono">
            {stats.activeUsers}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
            {isAr ? 'صلاحيات دخول مفعلة' : 'Enabled access'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'الأدوار المهيأة' : 'Configured Roles'}</span>
            <ShieldCheck className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
            {stats.totalRoles}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {isAr ? 'مستويات الصلاحيات' : 'Permission tiers'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'الجلسات الأخيرة' : 'Active Sessions'}</span>
            <Clock className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
            {stats.recentLogins}
          </div>
          <div className="text-[11px] text-purple-600 dark:text-purple-400 mt-1">
            {isAr ? 'دخول مؤكد اليوم' : 'Active today'}
          </div>
        </div>
      </div>

      {/* 2. SUB-NAVIGATION TABS (Separate Screens) */}
      <ModuleSubTabsBar
        activeId={activeScreen}
        onSelect={setActiveScreen}
        items={[
          { id: 'users' as const, label: isAr ? 'المستخدمين' : 'Users', icon: Users, count: users.length },
          { id: 'roles' as const, label: isAr ? 'الصلاحيات' : 'Permissions', icon: Shield, count: roles.length },
          ...(canViewUserReports
            ? [{ id: 'reports' as const, label: isAr ? 'تقارير المستخدمين' : 'Users Reports', icon: BarChart3 }]
            : [])
        ]}
        actions={
          activeScreen === 'users' || (activeScreen === 'roles' && canManageUsers) ? (
            <>
              {activeScreen === 'users' && (
                <div className="flex flex-wrap items-center gap-2">
                  {/* Cards vs Rows switch */}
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
                      title={isAr ? 'عرض الصفوف' : 'Table view'}
                    >
                      <List className="w-4 h-4" />
                    </button>
                  </div>

                  {canCreateUser && (
                    <button
                      onClick={openAddModal}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs whitespace-nowrap"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>{isAr ? 'إضافة مستخدم' : 'Add User'}</span>
                    </button>
                  )}
                </div>
              )}

              {activeScreen === 'roles' && canManageUsers && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCreatedRoleKey(null);
                      setRoleSaveNotice(null);
                      setNewRoleForm({
                        nameAr: '',
                        nameEn: '',
                        descriptionAr: '',
                        baseRoleToClone: '',
                        permissions: buildEmptyPermissionsMap()
                      });
                      setIsAddRoleModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إضافة دور جديد' : 'Add New Role'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => resetRolePermissions()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isAr ? 'استعادة الافتراضي لكل الأدوار' : 'Reset All Roles'}</span>
                  </button>
                </div>
              )}
            </>
          ) : undefined
        }
      />

      {actionNotice && (
        <div className="px-4 py-2.5 rounded-xl bg-slate-900 text-white dark:bg-slate-800 border border-slate-700 flex items-center justify-between text-xs font-medium">
          <span>{actionNotice}</span>
          <button type="button" onClick={() => setActionNotice(null)} className="p-0.5 text-slate-400 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* SCREEN 1: USERS DIRECTORY */}
      {activeScreen === 'users' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
            <div className="relative flex-1">
              <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={isAr ? 'بحث بالاسم، اسم المستخدم، البريد، أو الفرع...' : 'Search name, username, email, or branch...'}
                className={`w-full py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500 ${
                  isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
                }`}
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={roleFilter}
                onChange={e => setRoleFilter(e.target.value)}
                className="py-1.5 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="all">{isAr ? 'جميع الأدوار' : 'All Roles'}</option>
                {roles.map(r => (
                  <option key={r.role} value={r.role}>
                    {isAr ? r.nameAr : r.nameEn}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="py-1.5 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="all">{isAr ? 'جميع الحالات' : 'All Statuses'}</option>
                <option value="active">{isAr ? 'نشط فقط' : 'Active'}</option>
                <option value="inactive">{isAr ? 'معطل فقط' : 'Inactive'}</option>
              </select>
            </div>
          </div>

          {/* Selection & Export Bar */}
          <SelectionExportBar
            totalCount={users.length}
            selectedCount={users.filter(u => selectedIds.includes(u.id)).length}
            onToggleSelectAll={toggleSelectAll}
            onClearSelection={() => setSelectedIds([])}
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
            onDeleteSelected={canDeleteUser ? handleDeleteSelectedUsers : undefined}
            isAr={isAr}
          />

          {/* CARDS VIEW */}
          {viewMode === 'cards' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {users.map(u => {
                const isCurrent = u.id === currentUser.id;
                const resolvedPerms = resolveUserPermissions(u, roles);
                const permSummary = countEnabledPermissions(resolvedPerms);
                const isSelected = selectedIds.includes(u.id);
                return (
                  <div
                    key={u.id}
                    onClick={() => openProfile(u.id, 'info')}
                    className={`p-4 bg-white dark:bg-slate-900 border rounded-xl transition-all relative flex flex-col justify-between cursor-pointer ${
                      isSelected
                        ? 'border-indigo-500 ring-1 ring-indigo-500/30 bg-indigo-50/20 dark:bg-indigo-950/20'
                        : isCurrent
                        ? 'border-indigo-500 ring-1 ring-indigo-500/20'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2.5 text-start group min-w-0">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onClick={e => e.stopPropagation()}
                            onChange={() => toggleSelect(u.id)}
                            className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                          />
                          <div className={`w-9 h-9 rounded-xl ${u.avatarColor || 'bg-indigo-600'} text-white flex items-center justify-center font-bold text-sm shrink-0`}>
                            {u.name.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate transition-colors">
                                {u.name}
                              </h4>
                              {isCurrent && (
                                <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold shrink-0">
                                  · {isAr ? 'أنت' : 'You'}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-400 font-mono">@{u.username}</span>
                          </div>
                        </div>

                      </div>

                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        {getRoleBadge(u.role)}
                        <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {permSummary.enabled}/{permSummary.total}{' '}
                          {u.customPermissions
                            ? isAr
                              ? '(مخصصة)'
                              : '(Custom)'
                            : ''}
                        </span>
                      </div>

                      <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-3">
                        {u.jobTitle && (
                          <div className="flex items-center gap-2">
                            <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{u.jobTitle}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          <Building2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                          <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                            {getUserCompaniesSummary(u)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <GitBranch className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                          <span className="truncate text-slate-600 dark:text-slate-300">
                            {getUserBranchesSummary(u)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MonitorSmartphone className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span className="truncate text-slate-600 dark:text-slate-300">
                            {getUserPosSummary(u)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate font-mono text-[11px]">{u.email}</span>
                        </div>
                        {u.phone && (
                          <div className="flex items-center gap-2">
                            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="font-mono text-[11px]">{u.phone}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-2 text-[11px] text-slate-400 pt-1">
                          <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{isAr ? `آخر دخول: ${u.lastLogin || 'غير متوفر'}` : `Last login: ${u.lastLogin || 'N/A'}`}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TABLE ROWS VIEW */}
          {viewMode === 'table' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-semibold">
                    <tr>
                      <th className="py-3 px-3 text-center w-10">
                        <input
                          type="checkbox"
                          checked={allUsersSelected}
                          onChange={toggleSelectAll}
                          className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </th>
                      <th className="py-3 px-4 text-start">{isAr ? 'المستخدم' : 'User'}</th>
                      <th className="py-3 px-4 text-start">{isAr ? 'الدور الوظيفي' : 'Role'}</th>
                      <th className="py-3 px-4 text-start">{isAr ? 'الشركات المصرحة' : 'Companies'}</th>
                      <th className="py-3 px-4 text-start">{isAr ? 'الفروع ونقاط البيع' : 'Branches & POS'}</th>
                      <th className="py-3 px-4 text-start">{isAr ? 'الصلاحيات' : 'Permissions'}</th>
                      <th className="py-3 px-4 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                      <th className="py-3 px-4 text-start">{isAr ? 'آخر دخول' : 'Last Login'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {users.map(u => {
                      const isCurrent = u.id === currentUser.id;
                      const resolvedPerms = resolveUserPermissions(u, roles);
                      const permSummary = countEnabledPermissions(resolvedPerms);
                      const isSelected = selectedIds.includes(u.id);
                      return (
                        <tr
                          key={u.id}
                          onClick={() => openProfile(u.id, 'info')}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-indigo-50/60 dark:bg-indigo-950/30 hover:bg-indigo-50 dark:hover:bg-indigo-950/40'
                              : isCurrent
                              ? 'bg-indigo-50/40 dark:bg-indigo-950/20 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                          }`}
                        >
                          <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelect(u.id)}
                              className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5 text-start group">
                              <div className={`w-7 h-7 rounded-lg ${u.avatarColor || 'bg-indigo-600'} text-white flex items-center justify-center font-bold text-xs shrink-0`}>
                                {u.name.charAt(0)}
                              </div>
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <span className="font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                    {u.name}
                                  </span>
                                  {isCurrent && (
                                    <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold">
                                      · {isAr ? 'أنت' : 'You'}
                                    </span>
                                  )}
                                </div>
                                <span className="text-[11px] text-slate-400 font-mono">
                                  @{u.username}{u.jobTitle ? ` · ${u.jobTitle}` : ''}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4">{getRoleBadge(u.role)}</td>
                          <td className="py-3 px-4 text-slate-700 dark:text-slate-300 font-medium max-w-[180px] truncate">
                            {getUserCompaniesSummary(u)}
                          </td>
                          <td className="py-3 px-4 max-w-[200px]">
                            <div className="text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate">
                              {getUserBranchesSummary(u)}
                            </div>
                            <div className="text-[10px] text-emerald-600 dark:text-emerald-400 truncate mt-0.5">
                              {getUserPosSummary(u)}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-flex items-center gap-1.5 text-xs font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                              <span>{permSummary.enabled}/{permSummary.total}</span>
                              <span className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                                {u.customPermissions
                                  ? isAr
                                    ? '(مخصصة)'
                                    : '(Custom)'
                                  : isAr
                                  ? '(حسب الدور)'
                                  : '(Role)'}
                              </span>
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`text-[11px] font-semibold ${
                                u.status === 'active'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {u.status === 'active' ? (isAr ? 'نشط' : 'Active') : (isAr ? 'معطل' : 'Inactive')}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-[11px] text-slate-500 dark:text-slate-400">{u.lastLogin || '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {users.length === 0 && (
            <div className="p-8 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-500 text-xs">
              {isAr ? 'لم يتم العثور على أي مستخدمين يطابقون شروط البحث.' : 'No users match the search filters.'}
            </div>
          )}
        </div>
      )}

      {/* SCREEN 2: EDITABLE ROLES & PERMISSIONS MATRIX */}
      {activeScreen === 'roles' && (
        <div className="space-y-4">
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <p className="text-slate-600 dark:text-slate-300">
              {isAr
                ? 'اضغط على أي مربع صلاحية لتعديل الصلاحيات الافتراضية لأي دور وظيفي، أو أضف دوراً جديداً بصلاحيات مخصصة، أو افتح بيانات أي مستخدم لتعديل صلاحياته الفردية.'
                : 'Click any permission cell below to edit role defaults directly, add a new custom role with its own permissions, or open any user details page to customize per-user permissions.'}
            </p>
            <span className="font-mono text-[11px] text-slate-400 shrink-0">
              {isAr ? `${roles.length} أدوار مفعلة` : `${roles.length} Roles`}
            </span>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {roles.map(r => {
              const isCustomRole = r.isSystem === false;
              return (
                <div
                  key={r.role}
                  className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                        <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                          {isAr ? r.nameAr : r.nameEn}
                        </h3>
                        {isCustomRole && (
                          <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            {isAr ? 'مخصص' : 'Custom'}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        {isAr ? r.descriptionAr : r.descriptionEn}
                      </p>
                    </div>
                    {canManageUsers && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {!isCustomRole ? (
                          <button
                            type="button"
                            onClick={() => resetRolePermissions(r.role)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
                            title={isAr ? 'استعادة صلاحيات الدور الافتراضية' : 'Reset role to defaults'}
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>{isAr ? 'افتراضي' : 'Reset'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              const ok = deleteRole(r.role);
                              if (!ok) {
                                setActionNotice(
                                  isAr
                                    ? 'لا يمكن حذف دور مرتبط بمستخدمين حاليين، قم بتغيير دورهم أولاً.'
                                    : 'Cannot delete a role currently assigned to users.'
                                );
                                setTimeout(() => setActionNotice(null), 3500);
                              } else {
                                setActionNotice(
                                  isAr ? `تم حذف الدور "${r.nameAr}"` : `Deleted role "${r.nameEn}"`
                                );
                                setTimeout(() => setActionNotice(null), 3000);
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-md transition-colors whitespace-nowrap"
                            title={isAr ? 'حذف الدور المخصص' : 'Delete custom role'}
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>{isAr ? 'حذف' : 'Delete'}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Editable Role Permissions Table */}
                  <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
                    <table className="w-full text-[11px] text-start">
                      <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="py-2 px-2.5 text-start font-semibold whitespace-nowrap">{isAr ? 'الموديول' : 'Module'}</th>
                          {PERMISSION_ACTIONS.map(act => (
                            <th key={act.key} className="py-2 px-1 text-center font-semibold whitespace-nowrap">
                              {isAr ? act.labelAr : act.labelEn}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                        {MODULE_LIST.filter(mod => isModuleEnabledForCompany(mod.key)).map(mod => {
                          const rawPerm = r.permissions[mod.key] || EMPTY_PERMISSION;
                          const perm: UserPermission = {
                            ...EMPTY_PERMISSION,
                            ...rawPerm,
                            reports: rawPerm.reports !== undefined ? Boolean(rawPerm.reports) : Boolean(rawPerm.view),
                            settings: rawPerm.settings !== undefined ? Boolean(rawPerm.settings) : Boolean(rawPerm.edit)
                          };
                          return (
                            <tr key={mod.key} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                              <td className="py-1.5 px-2.5 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                {isAr ? mod.labelAr : mod.labelEn}
                              </td>
                              {PERMISSION_ACTIONS.map(act => {
                                const enabled = Boolean(perm[act.key]);
                                return (
                                  <td key={act.key} className="py-1.5 px-1 text-center">
                                    <button
                                      type="button"
                                      disabled={!canManageUsers}
                                      onClick={() => handleToggleRolePerm(r.role, mod.key, act.key)}
                                      className={`w-6 h-6 rounded inline-flex items-center justify-center border transition-colors disabled:cursor-not-allowed ${
                                        enabled
                                          ? 'bg-indigo-600 border-indigo-600 text-white hover:bg-indigo-700'
                                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-300 dark:text-slate-600 hover:border-indigo-400'
                                      }`}
                                    >
                                      {enabled ? <Check className="w-3 h-3" /> : <span className="text-[10px]">—</span>}
                                    </button>
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>

          {/* MODAL: ADD NEW ROLE WITH PERMISSIONS */}
          {isAddRoleModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
              <div className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      {isAr ? 'إضافة دور جديد بصلاحيات مخصصة' : 'Add New Role & Permissions'}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsAddRoleModalOpen(false)}
                    className="p-1 rounded-md text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form
                  onSubmit={e => {
                    e.preventDefault();
                    if (!newRoleForm.nameAr.trim()) return;
                    if (createdRoleKey) {
                      updateRolePermissions(createdRoleKey, newRoleForm.permissions);
                      setRoleSaveNotice(
                        isAr ? 'تم حفظ صلاحيات الدور بنجاح' : 'Role permissions saved successfully'
                      );
                      return;
                    }
                    const created = addRole({
                      nameAr: newRoleForm.nameAr.trim(),
                      nameEn: newRoleForm.nameEn.trim() || newRoleForm.nameAr.trim(),
                      descriptionAr: newRoleForm.descriptionAr.trim(),
                      descriptionEn: newRoleForm.descriptionAr.trim(),
                      badgeColor: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800',
                      permissions: newRoleForm.permissions
                    });
                    setCreatedRoleKey(created.role);
                    setRoleSaveNotice(
                      isAr
                        ? `تم حفظ الدور "${created.nameAr}" بصلاحياته بنجاح.`
                        : `Saved role "${created.nameEn}" successfully.`
                    );
                  }}
                  className="p-5 space-y-4 text-xs overflow-y-auto"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم الدور الوظيفي (عربي)' : 'Role Name (Arabic)'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={newRoleForm.nameAr}
                        onChange={e => setNewRoleForm({ ...newRoleForm, nameAr: e.target.value })}
                        placeholder={isAr ? 'مثال: مراقب مالي / أمين خزينة' : 'e.g. Financial Auditor'}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم الدور (إنجليزي)' : 'Role Name (English)'}
                      </label>
                      <input
                        type="text"
                        value={newRoleForm.nameEn}
                        onChange={e => setNewRoleForm({ ...newRoleForm, nameEn: e.target.value })}
                        placeholder="Financial Auditor"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'الوصف' : 'Description'}
                      </label>
                      <input
                        type="text"
                        value={newRoleForm.descriptionAr}
                        onChange={e => setNewRoleForm({ ...newRoleForm, descriptionAr: e.target.value })}
                        placeholder={isAr ? 'وصف مهام وصلاحيات الدور...' : 'Role description...'}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'نسخ صلاحيات مبدئية من دور (اختياري):' : 'Copy initial permissions from (optional):'}
                      </label>
                      <select
                        value={newRoleForm.baseRoleToClone}
                        onChange={e => {
                          const selectedRoleKey = e.target.value;
                          const matched = roles.find(r => r.role === selectedRoleKey);
                          const nextPerms = buildEmptyPermissionsMap();
                          if (matched) {
                            MODULE_LIST.forEach(m => {
                              nextPerms[m.key] = { ...(matched.permissions[m.key] || EMPTY_PERMISSION) };
                            });
                          }
                          setNewRoleForm({
                            ...newRoleForm,
                            baseRoleToClone: selectedRoleKey,
                            permissions: nextPerms
                          });
                        }}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      >
                        <option value="">{isAr ? '— بدء بصلاحيات فارغة —' : '— Start empty —'}</option>
                        {roles.map(r => (
                          <option key={r.role} value={r.role}>
                            {isAr ? r.nameAr : r.nameEn}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Permissions Picker for the New Role */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {isAr ? 'صلاحيات الدور الجديد:' : 'New Role Permissions:'}
                      </span>
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => {
                            const next: Record<string, UserPermission> = {};
                            MODULE_LIST.forEach(m => {
                              next[m.key] = { view: true, create: true, edit: true, delete: true, post: true, reports: true, settings: true };
                            });
                            setNewRoleForm({ ...newRoleForm, permissions: next });
                          }}
                          className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 text-slate-700 dark:text-slate-200 font-semibold"
                        >
                          {isAr ? 'تحديد الكل' : 'Select All'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next: Record<string, UserPermission> = {};
                            MODULE_LIST.forEach(m => {
                              next[m.key] = { view: true, create: false, edit: false, delete: false, post: false, reports: false, settings: false };
                            });
                            setNewRoleForm({ ...newRoleForm, permissions: next });
                          }}
                          className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 text-slate-700 dark:text-slate-200 font-semibold"
                        >
                          {isAr ? 'عرض فقط' : 'View Only'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setNewRoleForm({ ...newRoleForm, permissions: buildEmptyPermissionsMap() })}
                          className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 text-slate-700 dark:text-slate-200 hover:text-rose-600 font-semibold"
                        >
                          {isAr ? 'مسح الكل' : 'Clear'}
                        </button>
                      </div>
                    </div>

                    <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-auto max-h-64">
                      <table className="w-full text-[11px] text-start">
                        <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 sticky top-0">
                          <tr>
                            <th className="py-2 px-2.5 text-start font-semibold whitespace-nowrap">{isAr ? 'الموديول' : 'Module'}</th>
                            {PERMISSION_ACTIONS.map(act => (
                              <th key={act.key} className="py-2 px-1 text-center font-semibold whitespace-nowrap">
                                {isAr ? act.labelAr : act.labelEn}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                          {MODULE_LIST.filter(mod => isModuleEnabledForCompany(mod.key)).map(mod => {
                            const perm = newRoleForm.permissions[mod.key] || EMPTY_PERMISSION;
                            return (
                              <tr key={mod.key} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                                <td className="py-1.5 px-2.5 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                  {isAr ? mod.labelAr : mod.labelEn}
                                </td>
                                {PERMISSION_ACTIONS.map(act => {
                                  const enabled = Boolean(perm[act.key]);
                                  return (
                                    <td key={act.key} className="py-1.5 px-1 text-center">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const currentMod = newRoleForm.permissions[mod.key] || { ...EMPTY_PERMISSION };
                                          const nextVal = !currentMod[act.key];
                                          const nextMod: UserPermission = { ...currentMod, [act.key]: nextVal };
                                          if (act.key !== 'view' && nextVal) nextMod.view = true;
                                          if (act.key === 'view' && !nextVal) {
                                            nextMod.create = false;
                                            nextMod.edit = false;
                                            nextMod.delete = false;
                                            nextMod.post = false;
                                            nextMod.reports = false;
                                            nextMod.settings = false;
                                          }
                                          setNewRoleForm({
                                            ...newRoleForm,
                                            permissions: {
                                              ...newRoleForm.permissions,
                                              [mod.key]: nextMod
                                            }
                                          });
                                        }}
                                        className={`w-6 h-6 rounded inline-flex items-center justify-center border transition-colors ${
                                          enabled
                                            ? 'bg-indigo-600 border-indigo-600 text-white hover:bg-indigo-700'
                                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-300 dark:text-slate-600 hover:border-indigo-400'
                                        }`}
                                      >
                                        {enabled ? <Check className="w-3 h-3" /> : <span className="text-[10px]">—</span>}
                                      </button>
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {roleSaveNotice && (
                    <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{roleSaveNotice}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setIsAddRoleModalOpen(false)}
                      className="px-3 py-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {isAr ? 'إغلاق' : 'Close'}
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-lg font-semibold text-white bg-indigo-600 hover:bg-indigo-700"
                    >
                      {createdRoleKey ? (isAr ? 'حفظ التعديلات' : 'Save Changes') : (isAr ? 'حفظ الدور الجديد' : 'Save New Role')}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SCREEN 3: USERS REPORTS */}
      {activeScreen === 'reports' && canViewUserReports && <UsersReportsTab />}

      {/* MODAL: ADD / EDIT USER */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-100">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <UserPlus className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {editingUser
                    ? (isAr ? `تعديل بيانات المستخدم: ${editingUser.name}` : `Edit User: ${editingUser.name}`)
                    : (isAr ? 'إضافة مستخدم جديد للنظام' : 'Add New User')}
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingUser && canDeleteUser && editingUser.id !== currentUser.id && (
                  confirmDeleteInModal ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          handleDeleteUser(editingUser);
                          setConfirmDeleteInModal(false);
                          setIsAddModalOpen(false);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تأكيد الحذف' : 'Confirm Delete'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteInModal(false)}
                        className="px-2 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
                      >
                        {isAr ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteInModal(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveUser} className="p-5 space-y-3.5 text-xs overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الاسم بالكامل' : 'Full Name'} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    placeholder={isAr ? 'e.g. م. أحمد ممدوح' : 'e.g. John Doe'}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'اسم المستخدم (Login)' : 'Username'} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.username}
                    onChange={e => setFormData({ ...formData, username: e.target.value })}
                    placeholder="ahmed.mamdouh"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الدور الوظيفي والصلاحية' : 'Role'} <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.role}
                    onChange={e => setFormData({ ...formData, role: e.target.value as UserRole })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    {roles.map(r => (
                      <option key={r.role} value={r.role}>
                        {isAr ? r.nameAr : r.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'حالة الحساب' : 'Status'}
                  </label>
                  <select
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="active">{isAr ? 'نشط (مفعل)' : 'Active'}</option>
                    <option value="inactive">{isAr ? 'معطل (موقوف)' : 'Inactive'}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'البريد الإلكتروني' : 'Email'}
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    placeholder="user@erpclick.eg"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'رقم الهاتف' : 'Phone'}
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+20 10 1234 5678"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'المسمى الوظيفي' : 'Job Title'}
                  </label>
                  <input
                    type="text"
                    value={formData.jobTitle}
                    onChange={e => setFormData({ ...formData, jobTitle: e.target.value })}
                    placeholder={isAr ? 'مثال: محاسب مالي' : 'e.g. Financial Accountant'}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الإدارة / القسم' : 'Department'}
                  </label>
                  <input
                    type="text"
                    value={formData.department}
                    onChange={e => setFormData({ ...formData, department: e.target.value })}
                    placeholder={isAr ? 'مثال: الإدارة المالية' : 'e.g. Finance'}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الفرع / الموقع' : 'Branch / Location'}
                  </label>
                  <input
                    type="text"
                    value={formData.branch}
                    onChange={e => setFormData({ ...formData, branch: e.target.value })}
                    placeholder={isAr ? 'المقر الرئيسي - القاهرة' : 'HQ - Cairo'}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {editingUser
                      ? isAr ? 'كلمة مرور جديدة (اختياري)' : 'New Password (optional)'
                      : isAr ? 'كلمة المرور *' : 'Password *'}
                  </label>
                  <input
                    type="password"
                    required={!editingUser}
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              {/* Company, Branch & POS Access Assignment */}
              <UserAccessPermissionsEditor
                companies={companies}
                allBranches={allBranches}
                allPosProfiles={allPosProfiles}
                value={{
                  companyAccessMode: formData.companyAccessMode,
                  allowedCompanyIds: formData.allowedCompanyIds,
                  branchAccessMode: formData.branchAccessMode,
                  allowedBranchIds: formData.allowedBranchIds,
                  posAccessMode: formData.posAccessMode,
                  allowedPosProfileIds: formData.allowedPosProfileIds
                }}
                onChange={handleFormAccessChange}
                isAr={isAr}
                compact
              />

              {formError && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-300">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {userSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{userSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs"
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
