import React, { useState, useEffect, useMemo } from 'react';
import {
  Branch,
  Company,
  ErpUser,
  PosProfile,
  UserPermission,
  UserRole,
  UserRoleConfig,
  ActivityLog
} from '../../types/erp';
import { useErp } from '../../context/ErpContext';
import { UserAccessPermissionsEditor, UserAccessState } from './UserAccessPermissionsEditor';
import { validateStrongPassword } from '../../utils/securityUtils';
import {
  ArrowRight,
  ArrowLeft,
  User as UserIcon,
  Shield,
  Clock,
  Save,
  RotateCcw,
  Check,
  CheckCircle2,
  Building,
  Building2,
  GitBranch,
  MonitorSmartphone,
  Mail,
  Phone,
  Briefcase,
  Layers,
  Power,
  LogOut,
  AlertCircle,
  Trash2,
  Bell
} from 'lucide-react';
import { NotificationSettingsForm } from '../../components/NotificationSettingsForm';

export const MODULE_LIST: { key: string; labelAr: string; labelEn: string }[] = [
  { key: 'accounting', labelAr: 'المحاسبة العامة والمالية', labelEn: 'Accounting & Finance' },
  { key: 'selling', labelAr: 'المبيعات والعملاء', labelEn: 'Sales & Customers' },
  { key: 'pos', labelAr: 'نقاط البيع', labelEn: 'Point of Sale' },
  { key: 'buying', labelAr: 'المشتريات والموردين', labelEn: 'Buying & Suppliers' },
  { key: 'stock', labelAr: 'المخزون والمستودعات', labelEn: 'Stock & Warehouses' },
  { key: 'manufacturing', labelAr: 'التصنيع والإنتاج', labelEn: 'Manufacturing' },
  { key: 'crm', labelAr: 'إدارة علاقات العملاء', labelEn: 'CRM' },
  { key: 'maintenance', labelAr: 'إدارة الصيانة والأعطال', labelEn: 'Maintenance' },
  { key: 'healthcare', labelAr: 'الرعاية الصحية والاستقبال', labelEn: 'Healthcare & Reception' },
  { key: 'projects', labelAr: 'المشاريع والعقود', labelEn: 'Projects & Contracts' },
  { key: 'hr', labelAr: 'الموارد البشرية والحضور', labelEn: 'Human Resources' },
  { key: 'payroll', labelAr: 'الرواتب والأجور', labelEn: 'Payroll' },
  { key: 'wa_pilot', labelAr: 'واتساب', labelEn: 'WhatsApp' },
  { key: 'zatca', labelAr: 'الفوترة الإلكترونية (ZATCA)', labelEn: 'ZATCA E-Invoicing' },
  { key: 'ai', labelAr: 'الذكاء الاصطناعي', labelEn: 'AI Intelligence' },
  { key: 'users', labelAr: 'المستخدمين والصلاحيات', labelEn: 'Users & Permissions' },
  { key: 'settings', labelAr: 'إعدادات النظام', labelEn: 'System Settings' }
];

export const PERMISSION_ACTIONS: { key: keyof UserPermission; labelAr: string; labelEn: string }[] = [
  { key: 'view', labelAr: 'عرض', labelEn: 'View' },
  { key: 'create', labelAr: 'إضافة', labelEn: 'Create' },
  { key: 'edit', labelAr: 'تعديل', labelEn: 'Edit' },
  { key: 'delete', labelAr: 'حذف', labelEn: 'Delete' },
  { key: 'post', labelAr: 'اعتماد', labelEn: 'Approve' },
  { key: 'reports', labelAr: 'تقارير', labelEn: 'Reports' },
  { key: 'settings', labelAr: 'إعدادات', labelEn: 'Settings' }
];

export const AVATAR_COLORS = [
  { class: 'bg-indigo-600', label: 'Indigo' },
  { class: 'bg-emerald-600', label: 'Emerald' },
  { class: 'bg-blue-600', label: 'Blue' },
  { class: 'bg-amber-600', label: 'Amber' },
  { class: 'bg-purple-600', label: 'Purple' },
  { class: 'bg-teal-600', label: 'Teal' },
  { class: 'bg-rose-600', label: 'Rose' }
];

export const EMPTY_PERMISSION: UserPermission = {
  view: false,
  create: false,
  edit: false,
  delete: false,
  post: false,
  reports: false,
  settings: false
};

export function resolveUserPermissions(
  user: ErpUser,
  roles: UserRoleConfig[]
): Record<string, UserPermission> {
  const baseRole = roles.find(r => r.role === user.role);
  const source = user.customPermissions || baseRole?.permissions || {};
  const result: Record<string, UserPermission> = {};
  for (const mod of MODULE_LIST) {
    const p = source[mod.key] || EMPTY_PERMISSION;
    const legacyHcReports = mod.key === 'healthcare' ? source.healthcare_reports : undefined;
    const legacyHcSettings = mod.key === 'healthcare' ? source.healthcare_settings : undefined;
    result[mod.key] = {
      view: Boolean(p.view),
      create: Boolean(p.create),
      edit: Boolean(p.edit),
      delete: Boolean(p.delete),
      post: Boolean(p.post),
      reports:
        p.reports !== undefined
          ? Boolean(p.reports)
          : legacyHcReports !== undefined
          ? Boolean(legacyHcReports.view)
          : Boolean(p.view),
      settings:
        p.settings !== undefined
          ? Boolean(p.settings)
          : legacyHcSettings !== undefined
          ? Boolean(legacyHcSettings.view || legacyHcSettings.edit)
          : Boolean(p.edit)
    };
  }
  return result;
}

export function countEnabledPermissions(perms: Record<string, UserPermission>): { enabled: number; total: number } {
  let enabled = 0;
  const total = MODULE_LIST.length * PERMISSION_ACTIONS.length;
  for (const mod of MODULE_LIST) {
    const p = perms[mod.key] || EMPTY_PERMISSION;
    for (const act of PERMISSION_ACTIONS) {
      if (p[act.key]) enabled += 1;
    }
  }
  return { enabled, total };
}

interface UserProfileViewProps {
  user: ErpUser;
  roles: UserRoleConfig[];
  companies: Company[];
  allBranches: Branch[];
  allPosProfiles: PosProfile[];
  isCurrentUser: boolean;
  canManageUsers: boolean;
  canDeleteUser?: boolean;
  canViewDirectory: boolean;
  initialTab?: 'info' | 'permissions' | 'notifications' | 'activity';
  activityLogs: ActivityLog[];
  onBack: () => void;
  onUpdateUser: (id: string, updated: Partial<ErpUser>) => void;
  onToggleStatus: (id: string) => void;
  onDeleteUser?: (id: string) => void;
  onLogout?: () => void;
  isAr: boolean;
}

export const UserProfileView: React.FC<UserProfileViewProps> = ({
  user,
  roles,
  companies,
  allBranches,
  allPosProfiles,
  isCurrentUser,
  canManageUsers,
  canDeleteUser = false,
  canViewDirectory,
  initialTab = 'info',
  activityLogs,
  onBack,
  onUpdateUser,
  onToggleStatus,
  onDeleteUser,
  onLogout,
  isAr
}) => {
  const { isModuleEnabledForCompany } = useErp();
  const visibleModules = useMemo(
    () => MODULE_LIST.filter(mod => isModuleEnabledForCompany(mod.key)),
    [isModuleEnabledForCompany]
  );
  const [activeTab, setActiveTab] = useState<'info' | 'permissions' | 'notifications' | 'activity'>(initialTab);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
    setConfirmDeleteUser(false);
  }, [initialTab, user.id]);

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    name: user.name,
    username: user.username,
    email: user.email,
    phone: user.phone || '',
    branch: user.branch || '',
    jobTitle: user.jobTitle || '',
    department: user.department || '',
    bio: user.bio || '',
    role: user.role,
    status: user.status,
    avatarColor: user.avatarColor || 'bg-indigo-600',
    newPassword: '',
    companyAccessMode: (user.allowedCompanyIds === undefined ? 'all' : 'specific') as 'all' | 'specific',
    allowedCompanyIds: user.allowedCompanyIds ?? companies.map(c => c.id),
    branchAccessMode: (user.allowedBranchIds === undefined ? 'all' : 'specific') as 'all' | 'specific',
    allowedBranchIds: user.allowedBranchIds ?? allBranches.map(b => b.id),
    posAccessMode: (user.allowedPosProfileIds === undefined
      ? 'all'
      : user.allowedPosProfileIds.length === 0
      ? 'none'
      : 'specific') as 'all' | 'specific' | 'none',
    allowedPosProfileIds: user.allowedPosProfileIds ?? allPosProfiles.map(p => p.id)
  });

  useEffect(() => {
    setProfileForm({
      name: user.name,
      username: user.username,
      email: user.email,
      phone: user.phone || '',
      branch: user.branch || '',
      jobTitle: user.jobTitle || '',
      department: user.department || '',
      bio: user.bio || '',
      role: user.role,
      status: user.status,
      avatarColor: user.avatarColor || 'bg-indigo-600',
      newPassword: '',
      companyAccessMode: user.allowedCompanyIds === undefined ? 'all' : 'specific',
      allowedCompanyIds: user.allowedCompanyIds ?? companies.map(c => c.id),
      branchAccessMode: user.allowedBranchIds === undefined ? 'all' : 'specific',
      allowedBranchIds: user.allowedBranchIds ?? allBranches.map(b => b.id),
      posAccessMode:
        user.allowedPosProfileIds === undefined
          ? 'all'
          : user.allowedPosProfileIds.length === 0
          ? 'none'
          : 'specific',
      allowedPosProfileIds: user.allowedPosProfileIds ?? allPosProfiles.map(p => p.id)
    });
    setFormError(null);
  }, [user, companies, allBranches, allPosProfiles]);

  // Permissions draft state
  const roleDefaults = useMemo(() => {
    const roleCfg = roles.find(r => r.role === user.role);
    const map: Record<string, UserPermission> = {};
    for (const mod of MODULE_LIST) {
      map[mod.key] = { ...(roleCfg?.permissions[mod.key] || EMPTY_PERMISSION) };
    }
    return map;
  }, [roles, user.role]);

  const [permDraft, setPermDraft] = useState<Record<string, UserPermission>>(() =>
    resolveUserPermissions(user, roles)
  );

  useEffect(() => {
    setPermDraft(resolveUserPermissions(user, roles));
  }, [user, roles]);

  const isCustomized = Boolean(user.customPermissions);

  const hasUnsavedPerms = useMemo(() => {
    const savedEffective = resolveUserPermissions(user, roles);
    return MODULE_LIST.some(mod =>
      PERMISSION_ACTIONS.some(
        act => permDraft[mod.key]?.[act.key] !== savedEffective[mod.key]?.[act.key]
      )
    );
  }, [permDraft, user, roles]);

  const { enabled: permCount, total: totalPerms } = useMemo(() => {
    let enabled = 0;
    const total = visibleModules.length * PERMISSION_ACTIONS.length;
    for (const mod of visibleModules) {
      const p = permDraft[mod.key] || EMPTY_PERMISSION;
      for (const act of PERMISSION_ACTIONS) {
        if (p[act.key]) enabled += 1;
      }
    }
    return { enabled, total };
  }, [permDraft, visibleModules]);

  const userRoleConfig = roles.find(r => r.role === user.role);

  const showNotice = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const assignedCompaniesSummary = useMemo(() => {
    if (user.allowedCompanyIds === undefined) {
      return isAr ? 'جميع الشركات' : 'All Companies';
    }
    if (user.allowedCompanyIds.length === 0) {
      return isAr ? 'بدون شركات مصرحة' : 'No assigned companies';
    }
    const names = user.allowedCompanyIds
      .map(cid => companies.find(c => c.id === cid))
      .filter((c): c is Company => Boolean(c))
      .map(c => (isAr ? c.settings.name : c.settings.nameEn || c.settings.name));
    return names.length > 0 ? names.join('، ') : isAr ? 'بدون شركات مصرحة' : 'No assigned companies';
  }, [user.allowedCompanyIds, companies, isAr]);

  const assignedBranchesSummary = useMemo(() => {
    if (user.allowedBranchIds === undefined) {
      return isAr ? 'جميع الفروع' : 'All Branches';
    }
    if (user.allowedBranchIds.length === 0) {
      return isAr ? 'بدون فروع' : 'No Branches';
    }
    const names = user.allowedBranchIds
      .map(bid => allBranches.find(b => b.id === bid))
      .filter((b): b is Branch => Boolean(b))
      .map(b => (isAr ? b.nameAr : b.nameEn || b.nameAr));
    return names.length > 0 ? names.join('، ') : isAr ? 'بدون فروع' : 'No Branches';
  }, [user.allowedBranchIds, allBranches, isAr]);

  const assignedPosSummary = useMemo(() => {
    const userCompIds = user.allowedCompanyIds ?? companies.map(c => c.id);
    const hasPosCompanies = allPosProfiles.some(p => userCompIds.includes(p.companyId || 'comp-1'));
    if (!hasPosCompanies) {
      return isAr ? 'لا توجد نقاط بيع بالشركة' : 'No POS in company';
    }
    if (user.allowedPosProfileIds === undefined) {
      return isAr ? 'جميع نقاط البيع' : 'All POS';
    }
    if (user.allowedPosProfileIds.length === 0) {
      return isAr ? 'بدون نقاط بيع' : 'No POS';
    }
    const names = user.allowedPosProfileIds
      .map(pid => allPosProfiles.find(p => p.id === pid))
      .filter((p): p is PosProfile => Boolean(p))
      .map(p => (isAr ? p.nameAr : p.nameEn || p.nameAr));
    return names.length > 0 ? names.join('، ') : isAr ? 'بدون نقاط بيع' : 'No POS';
  }, [user.allowedPosProfileIds, user.allowedCompanyIds, companies, allPosProfiles, isAr]);

  const handleAccessChange = (next: UserAccessState) => {
    setFormError(null);
    setProfileForm(prev => ({
      ...prev,
      companyAccessMode: next.companyAccessMode,
      allowedCompanyIds: next.allowedCompanyIds,
      branchAccessMode: next.branchAccessMode,
      allowedBranchIds: next.allowedBranchIds,
      posAccessMode: next.posAccessMode,
      allowedPosProfileIds: next.allowedPosProfileIds
    }));
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileForm.name.trim() || !profileForm.username.trim()) return;
    if (
      user.username.trim().toLowerCase() !== 'administrator' &&
      profileForm.username.trim().toLowerCase() === 'administrator'
    ) {
      setFormError(
        isAr
          ? 'اسم المستخدم "Administrator" محجوز للنظام ولا يمكن استخدامه.'
          : 'Username "Administrator" is reserved.'
      );
      return;
    }
    if (canManageUsers) {
      if (profileForm.companyAccessMode === 'specific' && profileForm.allowedCompanyIds.length === 0) {
        setFormError(
          isAr
            ? 'يرجى تحديد شركة واحدة على الأقل للمستخدم أو اختيار الوصول لجميع الشركات.'
            : 'Please select at least one company or choose All Companies.'
        );
        return;
      }

      const targetCompanyIds =
        profileForm.companyAccessMode === 'all'
          ? companies.map(c => c.id)
          : profileForm.allowedCompanyIds;
      const availableBranchesCount = allBranches.filter(b =>
        targetCompanyIds.includes(b.companyId || 'comp-1')
      ).length;
      if (
        profileForm.branchAccessMode === 'specific' &&
        availableBranchesCount > 0 &&
        profileForm.allowedBranchIds.length === 0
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
        profileForm.posAccessMode === 'specific' &&
        availablePosCount > 0 &&
        profileForm.allowedPosProfileIds.length === 0
      ) {
        setFormError(
          isAr
            ? 'يرجى تحديد نقطة بيع واحدة على الأقل أو اختيار "بدون نقاط بيع".'
            : 'Please select at least one POS profile or choose No POS.'
        );
        return;
      }
    }
    if (profileForm.newPassword.trim()) {
      const strength = validateStrongPassword(profileForm.newPassword, 8);
      if (!strength.valid) {
        setFormError(isAr ? strength.reasonAr : strength.reasonEn);
        return;
      }
    }
    setFormError(null);
    onUpdateUser(user.id, {
      name: profileForm.name.trim(),
      username: profileForm.username.trim(),
      email: profileForm.email.trim(),
      phone: profileForm.phone.trim(),
      branch: profileForm.branch.trim(),
      jobTitle: profileForm.jobTitle.trim(),
      department: profileForm.department.trim(),
      bio: profileForm.bio.trim(),
      avatarColor: profileForm.avatarColor,
      ...(canManageUsers
        ? {
            role: profileForm.role,
            status: profileForm.status,
            allowedCompanyIds:
              profileForm.companyAccessMode === 'all' ? undefined : profileForm.allowedCompanyIds,
            allowedBranchIds:
              profileForm.branchAccessMode === 'all' ? undefined : profileForm.allowedBranchIds,
            allowedPosProfileIds:
              profileForm.posAccessMode === 'all'
                ? undefined
                : profileForm.posAccessMode === 'none'
                ? []
                : profileForm.allowedPosProfileIds
          }
        : {}),
      ...(profileForm.newPassword.trim() ? { password: profileForm.newPassword.trim() } : {})
    });
    setProfileForm(prev => ({ ...prev, newPassword: '' }));
    showNotice(isAr ? 'تم حفظ بيانات المستخدم بنجاح' : 'User details saved successfully');
  };

  const handleTogglePermCell = (moduleKey: string, actionKey: keyof UserPermission) => {
    setPermDraft(prev => {
      const current = prev[moduleKey] || { ...EMPTY_PERMISSION };
      const nextVal = !current[actionKey];
      const nextMod: UserPermission = { ...current, [actionKey]: nextVal };
      // If granting any action other than view, ensure view is enabled automatically
      if (actionKey !== 'view' && nextVal) {
        nextMod.view = true;
      }
      // If disabling view, disable dependent actions
      if (actionKey === 'view' && !nextVal) {
        nextMod.create = false;
        nextMod.edit = false;
        nextMod.delete = false;
        nextMod.post = false;
        nextMod.reports = false;
        nextMod.settings = false;
      }
      return { ...prev, [moduleKey]: nextMod };
    });
  };

  const handleToggleModuleRow = (moduleKey: string) => {
    setPermDraft(prev => {
      const current = prev[moduleKey] || { ...EMPTY_PERMISSION };
      const allEnabled = PERMISSION_ACTIONS.every(act => current[act.key]);
      const nextVal = !allEnabled;
      return {
        ...prev,
        [moduleKey]: {
          view: nextVal,
          create: nextVal,
          edit: nextVal,
          delete: nextVal,
          post: nextVal,
          reports: nextVal,
          settings: nextVal
        }
      };
    });
  };

  const handlePresetAll = (mode: 'full' | 'view_only' | 'none') => {
    const next: Record<string, UserPermission> = {};
    for (const mod of MODULE_LIST) {
      if (mode === 'full') {
        next[mod.key] = {
          view: true,
          create: true,
          edit: true,
          delete: true,
          post: true,
          reports: true,
          settings: true
        };
      } else if (mode === 'view_only') {
        next[mod.key] = {
          view: true,
          create: false,
          edit: false,
          delete: false,
          post: false,
          reports: false,
          settings: false
        };
      } else {
        next[mod.key] = {
          view: false,
          create: false,
          edit: false,
          delete: false,
          post: false,
          reports: false,
          settings: false
        };
      }
    }
    setPermDraft(next);
  };

  const handleSavePermissions = () => {
    onUpdateUser(user.id, { customPermissions: permDraft });
    showNotice(isAr ? 'تم حفظ الصلاحيات المخصصة للمستخدم' : 'User permissions saved');
  };

  const handleResetToRoleDefaults = () => {
    onUpdateUser(user.id, { customPermissions: undefined });
    setPermDraft(roleDefaults);
    showNotice(
      isAr
        ? 'تمت استعادة صلاحيات الدور الافتراضي للمستخدم'
        : 'Restored user permissions to role defaults'
    );
  };

  return (
    <div className="space-y-5">
      {/* Top Breadcrumb & Back */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 rounded-lg transition-colors"
        >
          {isAr ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
          <span>
            {canViewDirectory
              ? isAr
                ? 'العودة إلى قائمة المستخدمين'
                : 'Back to Users Directory'
              : isAr
              ? 'العودة للرئيسية'
              : 'Return Home'}
          </span>
        </button>

        {savedNotice && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{savedNotice}</span>
          </div>
        )}
      </div>

      {/* Profile Header Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div
              className={`w-14 h-14 rounded-2xl ${user.avatarColor || 'bg-indigo-600'} text-white flex items-center justify-center font-black text-xl shrink-0`}
            >
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white truncate">
                  {user.name}
                </h2>
                {isCurrentUser && (
                  <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                    {isAr ? '· المستخدم الحالي' : '· Current User'}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono text-slate-700 dark:text-slate-300">@{user.username}</span>
                <span aria-hidden="true">·</span>
                <span>{isAr ? userRoleConfig?.nameAr || user.role : userRoleConfig?.nameEn || user.role}</span>
                {user.jobTitle && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{user.jobTitle}</span>
                  </>
                )}
                {user.branch && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{user.branch}</span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400 pt-0.5">
                <span
                  className={
                    user.status === 'active'
                      ? 'font-semibold text-emerald-600 dark:text-emerald-400'
                      : 'font-semibold text-slate-500'
                  }
                >
                  {user.status === 'active' ? (isAr ? 'حساب نشط' : 'Active') : isAr ? 'حساب معطل' : 'Inactive'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {isAr
                    ? `الصلاحيات: ${permCount}/${totalPerms} (${isCustomized ? 'مخصصة' : 'حسب الدور'})`
                    : `Permissions: ${permCount}/${totalPerms} (${isCustomized ? 'Custom' : 'Role'})`}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {isAr ? `الشركات: ${assignedCompaniesSummary}` : `Companies: ${assignedCompaniesSummary}`}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {isAr ? `الفروع: ${assignedBranchesSummary}` : `Branches: ${assignedBranchesSummary}`}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {isAr ? `نقاط البيع: ${assignedPosSummary}` : `POS: ${assignedPosSummary}`}
                </span>
                {user.lastLogin && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {isAr ? 'آخر دخول:' : 'Last login:'} {user.lastLogin}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isCurrentUser && onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/70 transition-colors whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
              </button>
            )}
            {canManageUsers && (
              <button
                type="button"
                onClick={() => onToggleStatus(user.id)}
                disabled={isCurrentUser}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                  isCurrentUser
                    ? 'opacity-40 cursor-not-allowed bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400'
                    : user.status === 'active'
                    ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-rose-400 hover:text-rose-600'
                    : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                <span>
                  {user.status === 'active'
                    ? isAr
                      ? 'تعطيل الحساب'
                      : 'Deactivate'
                    : isAr
                    ? 'تفعيل الحساب'
                    : 'Activate'}
                </span>
              </button>
            )}
            {canDeleteUser && !isCurrentUser && onDeleteUser && (
              confirmDeleteUser ? (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onDeleteUser(user.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تأكيد الحذف' : 'Confirm Delete'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteUser(false)}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                  >
                    {isAr ? 'تراجع' : 'Cancel'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteUser(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/70 transition-colors whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isAr ? 'حذف المستخدم' : 'Delete User'}</span>
                </button>
              )
            )}
          </div>
        </div>

        {/* Profile Sub-Tabs */}
        <div className="flex items-center gap-1.5 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('info')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'info'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <UserIcon className="w-3.5 h-3.5" />
            <span>{isAr ? 'بيانات المستخدم' : 'User Details'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('permissions')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'permissions'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>{isAr ? 'صلاحيات المستخدم' : 'User Permissions'}</span>
            <span
              className={`font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded ${
                activeTab === 'permissions'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {permCount}/{totalPerms}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('notifications')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'notifications'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>{isAr ? 'إعدادات الإشعارات' : 'Notification Settings'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('activity')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'activity'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{isAr ? 'معلومات الحساب والنشاط' : 'Account & Activity'}</span>
          </button>
        </div>
      </div>

      {/* TAB 1: PROFILE INFO */}
      {activeTab === 'info' && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'المعلومات الشخصية والوظيفية' : 'Personal & Job Information'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr
                  ? 'تحديث بيانات التواصل والمسمى الوظيفي والدور الافتراضي للمستخدم'
                  : 'Update contact details, job title, and primary role assignment'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'الاسم بالكامل' : 'Full Name'} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={profileForm.name}
                onChange={e => setProfileForm({ ...profileForm, name: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'اسم المستخدم' : 'Username'} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={profileForm.username}
                onChange={e => setProfileForm({ ...profileForm, username: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'الدور الوظيفي' : 'Role'}
              </label>
              <select
                value={profileForm.role}
                disabled={!canManageUsers}
                onChange={e => setProfileForm({ ...profileForm, role: e.target.value as UserRole })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {roles.map(r => (
                  <option key={r.role} value={r.role}>
                    {isAr ? r.nameAr : r.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'المسمى الوظيفي' : 'Job Title'}
              </label>
              <input
                type="text"
                value={profileForm.jobTitle}
                onChange={e => setProfileForm({ ...profileForm, jobTitle: e.target.value })}
                placeholder={isAr ? 'مثال: محاسب أول / مدير مبيعات' : 'e.g. Senior Accountant'}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'الإدارة / القسم' : 'Department'}
              </label>
              <input
                type="text"
                value={profileForm.department}
                onChange={e => setProfileForm({ ...profileForm, department: e.target.value })}
                placeholder={isAr ? 'مثال: الإدارة المالية' : 'e.g. Finance'}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'الفرع / الموقع' : 'Branch'}
              </label>
              <input
                type="text"
                value={profileForm.branch}
                onChange={e => setProfileForm({ ...profileForm, branch: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'البريد الإلكتروني' : 'Email'}
              </label>
              <input
                type="email"
                value={profileForm.email}
                onChange={e => setProfileForm({ ...profileForm, email: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'رقم الهاتف' : 'Phone'}
              </label>
              <input
                type="text"
                value={profileForm.phone}
                onChange={e => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'كلمة مرور جديدة (اختياري)' : 'New Password (optional)'}
              </label>
              <input
                type="password"
                value={profileForm.newPassword}
                onChange={e => setProfileForm({ ...profileForm, newPassword: e.target.value })}
                placeholder="••••••"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'لون الصورة الرمزية' : 'Avatar Color'}
              </label>
              <div className="flex items-center gap-2 pt-1">
                {AVATAR_COLORS.map(c => (
                  <button
                    key={c.class}
                    type="button"
                    onClick={() => setProfileForm({ ...profileForm, avatarColor: c.class })}
                    className={`w-7 h-7 rounded-lg ${c.class} flex items-center justify-center text-white transition-transform ${
                      profileForm.avatarColor === c.class ? 'ring-2 ring-offset-2 ring-indigo-500 scale-105' : 'opacity-80 hover:opacity-100'
                    }`}
                    title={c.label}
                  >
                    {profileForm.avatarColor === c.class && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <UserAccessPermissionsEditor
            companies={companies}
            allBranches={allBranches}
            allPosProfiles={allPosProfiles}
            value={{
              companyAccessMode: profileForm.companyAccessMode,
              allowedCompanyIds: profileForm.allowedCompanyIds,
              branchAccessMode: profileForm.branchAccessMode,
              allowedBranchIds: profileForm.allowedBranchIds,
              posAccessMode: profileForm.posAccessMode,
              allowedPosProfileIds: profileForm.allowedPosProfileIds
            }}
            onChange={handleAccessChange}
            disabled={!canManageUsers}
            isAr={isAr}
          />

          <div className="text-xs">
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? 'نبذة وملاحظات إدارية' : 'Bio & Notes'}
            </label>
            <textarea
              rows={3}
              value={profileForm.bio}
              onChange={e => setProfileForm({ ...profileForm, bio: e.target.value })}
              placeholder={isAr ? 'ملخص المهام والمسؤوليات الوظيفية للمستخدم...' : 'Summary of responsibilities...'}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          {formError && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isAr ? 'حفظ بيانات المستخدم' : 'Save User Details'}</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: PER-USER PERMISSIONS EDITOR */}
      {activeTab === 'permissions' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr ? `مصفوفة صلاحيات المستخدم: ${user.name}` : `User Permissions: ${user.name}`}
                </h3>
                <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                  {isCustomized
                    ? isAr
                      ? '· صلاحيات مخصصة'
                      : '· Custom Overrides'
                    : isAr
                    ? `· يتبع الدور (${userRoleConfig?.nameAr || user.role})`
                    : `· Role Defaults (${userRoleConfig?.nameEn || user.role})`}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr
                  ? 'يمكنك تعديل أي صلاحية على مستوى كل موديول بشكل مستقل لهذا المستخدم أو استعادة صلاحيات دوره الوظيفي.'
                  : 'Customize per-module permissions specifically for this user, or reset to role defaults.'}
              </p>
            </div>

            {canManageUsers ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePresetAll('full')}
                  className="px-2.5 py-1.5 text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-slate-700 dark:text-slate-200 hover:text-indigo-700 dark:hover:text-indigo-300 rounded-lg transition-colors whitespace-nowrap"
                >
                  {isAr ? 'تحديد الكل' : 'Grant All'}
                </button>
                <button
                  type="button"
                  onClick={() => handlePresetAll('view_only')}
                  className="px-2.5 py-1.5 text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-slate-700 dark:text-slate-200 hover:text-indigo-700 dark:hover:text-indigo-300 rounded-lg transition-colors whitespace-nowrap"
                >
                  {isAr ? 'عرض فقط' : 'View Only'}
                </button>
                <button
                  type="button"
                  onClick={() => handlePresetAll('none')}
                  className="px-2.5 py-1.5 text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-700 dark:text-slate-200 hover:text-rose-600 rounded-lg transition-colors whitespace-nowrap"
                >
                  {isAr ? 'إلغاء الكل' : 'Clear All'}
                </button>
                {isCustomized && (
                  <button
                    type="button"
                    onClick={handleResetToRoleDefaults}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg hover:bg-amber-100 transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{isAr ? 'استعادة صلاحيات الدور' : 'Reset to Role'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSavePermissions}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isAr ? 'حفظ الصلاحيات' : 'Save Permissions'}</span>
                </button>
              </div>
            ) : (
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {isAr ? 'وضع العرض فقط — التعديل متاح لمسؤول المستخدمين' : 'Read-only view'}
              </span>
            )}
          </div>

          {hasUnsavedPerms && canManageUsers && (
            <div className="px-5 py-2 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800/60 flex items-center justify-between text-xs text-amber-800 dark:text-amber-300">
              <span>
                {isAr
                  ? 'يوجد تعديلات غير محفوظة على صلاحيات هذا المستخدم — اضغط "حفظ الصلاحيات" لتطبيقها.'
                  : 'You have unsaved permission changes — click Save Permissions to apply.'}
              </span>
              <span className="font-mono tabular-nums font-bold">
                {permCount}/{totalPerms}
              </span>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-semibold">
                <tr>
                  <th className="py-3 px-4 text-start">{isAr ? 'الموديول / القسم' : 'Module'}</th>
                  {PERMISSION_ACTIONS.map(act => (
                    <th key={act.key} className="py-3 px-3 text-center w-24">
                      {isAr ? act.labelAr : act.labelEn}
                    </th>
                  ))}
                  {canManageUsers && (
                    <th className="py-3 px-4 text-center w-28">{isAr ? 'كامل الصف' : 'Row'}</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {visibleModules.map(mod => {
                  const modPerms = permDraft[mod.key] || EMPTY_PERMISSION;
                  const allRowOn = PERMISSION_ACTIONS.every(act => modPerms[act.key]);
                  return (
                    <tr key={mod.key} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {isAr ? mod.labelAr : mod.labelEn}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">{mod.key}</div>
                      </td>
                      {PERMISSION_ACTIONS.map(act => {
                        const checked = Boolean(modPerms[act.key]);
                        const roleDefaultVal = Boolean(roleDefaults[mod.key]?.[act.key]);
                        const differsFromRole = checked !== roleDefaultVal;
                        return (
                          <td key={act.key} className="py-3 px-3 text-center">
                            <button
                              type="button"
                              disabled={!canManageUsers}
                              onClick={() => handleTogglePermCell(mod.key, act.key)}
                              title={differsFromRole ? (isAr ? 'معدّل عن الدور الافتراضي' : 'Modified from role') : undefined}
                              className={`w-8 h-8 rounded-lg inline-flex items-center justify-center border transition-colors disabled:cursor-not-allowed ${
                                checked
                                  ? 'bg-indigo-600 border-indigo-600 text-white hover:bg-indigo-700'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-300 dark:text-slate-600 hover:border-indigo-400'
                              } ${differsFromRole ? 'ring-2 ring-amber-400/60' : ''}`}
                            >
                              {checked ? <Check className="w-4 h-4" /> : <span className="text-[10px]">—</span>}
                            </button>
                          </td>
                        );
                      })}
                      {canManageUsers && (
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleModuleRow(mod.key)}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                              allRowOn
                                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-700'
                            }`}
                          >
                            {allRowOn ? (isAr ? 'إلغاء الصف' : 'Unselect') : isAr ? 'تحديد الكل' : 'Select All'}
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: NOTIFICATION SETTINGS */}
      {activeTab === 'notifications' && <NotificationSettingsForm />}

      {/* TAB 3: ACCOUNT DETAILS & LOGS */}
      {activeTab === 'activity' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
              {isAr ? 'ملخص ملف المستخدم' : 'Account Summary'}
            </h3>
            <div className="space-y-2.5 text-slate-600 dark:text-slate-300">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>{isAr ? 'المسمى الوظيفي' : 'Job Title'}</span>
                </span>
                <span className="font-semibold text-end">{user.jobTitle || '—'}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  <span>{isAr ? 'الإدارة / القسم' : 'Department'}</span>
                </span>
                <span className="font-semibold text-end">{user.department || '—'}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>{isAr ? 'الشركات المصرحة' : 'Authorized Companies'}</span>
                </span>
                <span className="font-semibold text-end">{assignedCompaniesSummary}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <GitBranch className="w-3.5 h-3.5" />
                  <span>{isAr ? 'الفروع المصرحة' : 'Authorized Branches'}</span>
                </span>
                <span className="font-semibold text-end">{assignedBranchesSummary}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <MonitorSmartphone className="w-3.5 h-3.5" />
                  <span>{isAr ? 'نقاط البيع المصرحة' : 'Authorized POS'}</span>
                </span>
                <span className="font-semibold text-end">{assignedPosSummary}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5" />
                  <span>{isAr ? 'الفرع' : 'Branch'}</span>
                </span>
                <span className="font-semibold text-end">{user.branch || '—'}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" />
                  <span>{isAr ? 'البريد' : 'Email'}</span>
                </span>
                <span className="font-mono text-end">{user.email}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" />
                  <span>{isAr ? 'الهاتف' : 'Phone'}</span>
                </span>
                <span className="font-mono text-end">{user.phone || '—'}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تاريخ الإنشاء' : 'Created'}</span>
                </span>
                <span className="font-mono tabular-nums">{user.createdAt.split('T')[0]}</span>
              </div>
            </div>
            {user.bio && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="text-[11px] font-semibold text-slate-400 mb-1">
                  {isAr ? 'نبذة عن المهام' : 'Bio'}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{user.bio}</p>
              </div>
            )}
          </div>

          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
              {isAr ? 'أحدث سجلات العمليات بالنظام' : 'Recent System Activity'}
            </h3>
            {activityLogs.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                {isAr ? 'لا توجد حركات مسجلة حالياً' : 'No recent logs found'}
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
                {activityLogs.slice(0, 12).map(log => (
                  <div key={log.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {log.action}
                      </div>
                      {log.details && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {log.details}
                        </div>
                      )}
                    </div>
                    <span className="font-mono tabular-nums text-[11px] text-slate-400 shrink-0">
                      {new Date(log.timestamp).toLocaleDateString(isAr ? 'ar-EG' : 'en-US')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
