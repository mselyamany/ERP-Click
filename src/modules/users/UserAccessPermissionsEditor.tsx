import React, { useMemo } from 'react';
import { Branch, Company, PosProfile } from '../../types/erp';
import { Building2, Check, GitBranch, MonitorSmartphone, ShieldAlert } from 'lucide-react';

export interface UserAccessState {
  companyAccessMode: 'all' | 'specific';
  allowedCompanyIds: string[];
  branchAccessMode: 'all' | 'specific';
  allowedBranchIds: string[];
  posAccessMode: 'all' | 'specific' | 'none';
  allowedPosProfileIds: string[];
}

interface UserAccessPermissionsEditorProps {
  companies: Company[];
  allBranches: Branch[];
  allPosProfiles: PosProfile[];
  value: UserAccessState;
  onChange: (next: UserAccessState) => void;
  disabled?: boolean;
  isAr: boolean;
  compact?: boolean;
}

export const UserAccessPermissionsEditor: React.FC<UserAccessPermissionsEditorProps> = ({
  companies,
  allBranches,
  allPosProfiles,
  value,
  onChange,
  disabled = false,
  isAr,
  compact = false
}) => {
  const effectiveCompanyIds = useMemo(() => {
    if (value.companyAccessMode === 'all') {
      return companies.map(c => c.id);
    }
    return value.allowedCompanyIds;
  }, [value.companyAccessMode, value.allowedCompanyIds, companies]);

  const effectiveCompanySet = useMemo(() => new Set(effectiveCompanyIds), [effectiveCompanyIds]);

  const targetCompanies = useMemo(
    () => companies.filter(c => effectiveCompanySet.has(c.id)),
    [companies, effectiveCompanySet]
  );

  const branchesByCompany = useMemo(
    () =>
      targetCompanies.map(comp => ({
        company: comp,
        branches: allBranches.filter(b => (b.companyId || 'comp-1') === comp.id)
      })),
    [targetCompanies, allBranches]
  );

  const totalBranchesInTarget = useMemo(
    () => branchesByCompany.reduce((sum, g) => sum + g.branches.length, 0),
    [branchesByCompany]
  );

  const posByCompany = useMemo(
    () =>
      targetCompanies
        .map(comp => ({
          company: comp,
          profiles: allPosProfiles.filter(p => (p.companyId || 'comp-1') === comp.id)
        }))
        .filter(group => group.profiles.length > 0),
    [targetCompanies, allPosProfiles]
  );

  const totalPosInTarget = useMemo(
    () => posByCompany.reduce((sum, g) => sum + g.profiles.length, 0),
    [posByCompany]
  );

  const toggleCompany = (companyId: string) => {
    if (disabled) return;
    const exists = value.allowedCompanyIds.includes(companyId);
    const nextCompanies = exists
      ? value.allowedCompanyIds.filter(id => id !== companyId)
      : [...value.allowedCompanyIds, companyId];

    const validSet = new Set(nextCompanies);
    const nextBranches = value.allowedBranchIds.filter(bid => {
      const b = allBranches.find(item => item.id === bid);
      return b ? validSet.has(b.companyId || 'comp-1') : false;
    });
    const nextPos = value.allowedPosProfileIds.filter(pid => {
      const p = allPosProfiles.find(item => item.id === pid);
      return p ? validSet.has(p.companyId || 'comp-1') : false;
    });

    onChange({
      ...value,
      allowedCompanyIds: nextCompanies,
      allowedBranchIds: nextBranches,
      allowedPosProfileIds: nextPos
    });
  };

  const toggleBranch = (branchId: string) => {
    if (disabled) return;
    const exists = value.allowedBranchIds.includes(branchId);
    const nextBranches = exists
      ? value.allowedBranchIds.filter(id => id !== branchId)
      : [...value.allowedBranchIds, branchId];
    onChange({ ...value, allowedBranchIds: nextBranches });
  };

  const toggleAllCompanyBranches = (companyBranches: Branch[]) => {
    if (disabled || companyBranches.length === 0) return;
    const ids = companyBranches.map(b => b.id);
    const allSelected = ids.every(id => value.allowedBranchIds.includes(id));
    if (allSelected) {
      const removeSet = new Set(ids);
      onChange({
        ...value,
        allowedBranchIds: value.allowedBranchIds.filter(id => !removeSet.has(id))
      });
    } else {
      onChange({
        ...value,
        allowedBranchIds: Array.from(new Set([...value.allowedBranchIds, ...ids]))
      });
    }
  };

  const togglePosProfile = (profileId: string) => {
    if (disabled) return;
    const exists = value.allowedPosProfileIds.includes(profileId);
    const nextPos = exists
      ? value.allowedPosProfileIds.filter(id => id !== profileId)
      : [...value.allowedPosProfileIds, profileId];
    onChange({ ...value, allowedPosProfileIds: nextPos });
  };

  const toggleAllCompanyPos = (profiles: PosProfile[]) => {
    if (disabled || profiles.length === 0) return;
    const ids = profiles.map(p => p.id);
    const allSelected = ids.every(id => value.allowedPosProfileIds.includes(id));
    if (allSelected) {
      const removeSet = new Set(ids);
      onChange({
        ...value,
        allowedPosProfileIds: value.allowedPosProfileIds.filter(id => !removeSet.has(id))
      });
    } else {
      onChange({
        ...value,
        allowedPosProfileIds: Array.from(new Set([...value.allowedPosProfileIds, ...ids]))
      });
    }
  };

  const branchNameLookup = useMemo(() => {
    const map = new Map<string, Branch>();
    allBranches.forEach(b => map.set(b.id, b));
    return map;
  }, [allBranches]);

  const cardGridClass = compact
    ? 'grid grid-cols-1 sm:grid-cols-2 gap-2'
    : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2';

  return (
    <div className="space-y-3 text-xs">
      {/* 1. COMPANIES */}
      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/45 border border-slate-200 dark:border-slate-700/80 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <div>
              <div className="font-bold text-slate-900 dark:text-white">
                {isAr ? '1. الشركات المصرح بالوصول إليها' : '1. Authorized Companies'}
              </div>
              {!compact && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isAr
                    ? 'حدد ما إذا كان المستخدم يدخل على جميع الشركات أم شركات محددة.'
                    : 'Choose whether this user can access all companies or specific ones.'}
                </div>
              )}
            </div>
          </div>

          <div className="inline-flex bg-white dark:bg-slate-900 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange({ ...value, companyAccessMode: 'all' })}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed ${
                value.companyAccessMode === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isAr ? 'جميع الشركات' : 'All Companies'}
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() =>
                onChange({
                  ...value,
                  companyAccessMode: 'specific',
                  allowedCompanyIds:
                    value.allowedCompanyIds.length > 0
                      ? value.allowedCompanyIds
                      : companies.slice(0, 1).map(c => c.id)
                })
              }
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed ${
                value.companyAccessMode === 'specific'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isAr ? 'شركات محددة' : 'Specific'}
            </button>
          </div>
        </div>

        {value.companyAccessMode === 'all' ? (
          <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
            {isAr
              ? `يمكن للمستخدم الدخول والتبديل بين كافة الشركات (${companies.length}).`
              : `User can access all current and future companies (${companies.length}).`}
          </p>
        ) : (
          <div className={cardGridClass}>
            {companies.map(comp => {
              const isChecked = value.allowedCompanyIds.includes(comp.id);
              const compBranchesCount = allBranches.filter(
                b => (b.companyId || 'comp-1') === comp.id
              ).length;
              const compPosCount = allPosProfiles.filter(
                p => (p.companyId || 'comp-1') === comp.id
              ).length;
              return (
                <button
                  key={comp.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleCompany(comp.id)}
                  className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-start transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${
                    isChecked
                      ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-400 dark:border-indigo-700 text-slate-900 dark:text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate">
                      {isAr ? comp.settings.name : comp.settings.nameEn || comp.settings.name}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1.5 flex-wrap">
                      <span>{comp.code}</span>
                      <span>·</span>
                      <span>
                        {compBranchesCount} {isAr ? 'فروع' : 'branches'}
                      </span>
                      {compPosCount > 0 && (
                        <>
                          <span>·</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-sans font-semibold">
                            {compPosCount} {isAr ? 'نقاط بيع' : 'POS'}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                      isChecked
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {isChecked && <Check className="w-2.5 h-2.5" />}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. BRANCHES WITHIN SELECTED COMPANIES */}
      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/45 border border-slate-200 dark:border-slate-700/80 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <div>
              <div className="font-bold text-slate-900 dark:text-white">
                {isAr ? '2. الفروع المصرح بها داخل الشركات' : '2. Authorized Branches'}
              </div>
              {!compact && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isAr
                    ? 'حدد الفروع التي يمكن للمستخدم التعامل معها ضمن الشركات المصرح بها.'
                    : 'Choose which branches within the authorized companies the user can operate in.'}
                </div>
              )}
            </div>
          </div>

          <div className="inline-flex bg-white dark:bg-slate-900 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange({ ...value, branchAccessMode: 'all' })}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed ${
                value.branchAccessMode === 'all'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isAr ? 'جميع الفروع' : 'All Branches'}
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                const validIds = allBranches
                  .filter(b => effectiveCompanySet.has(b.companyId || 'comp-1'))
                  .map(b => b.id);
                const preserved = value.allowedBranchIds.filter(id => validIds.includes(id));
                onChange({
                  ...value,
                  branchAccessMode: 'specific',
                  allowedBranchIds: preserved.length > 0 ? preserved : validIds.slice(0, 1)
                });
              }}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed ${
                value.branchAccessMode === 'specific'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isAr ? 'فروع محددة' : 'Specific'}
            </button>
          </div>
        </div>

        {targetCompanies.length === 0 ? (
          <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
            {isAr ? 'اختر شركة واحدة على الأقل لعرض فروعها.' : 'Select at least one company to view its branches.'}
          </p>
        ) : value.branchAccessMode === 'all' ? (
          <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
            {isAr
              ? `يمتلك المستخدم صلاحية على جميع الفروع (${totalBranchesInTarget}) في الشركات المصرح بها.`
              : `User can access all branches (${totalBranchesInTarget}) in the authorized companies.`}
          </p>
        ) : (
          <div className="space-y-2.5">
            {branchesByCompany.map(({ company, branches }) => {
              const allSelected =
                branches.length > 0 && branches.every(b => value.allowedBranchIds.includes(b.id));
              return (
                <div
                  key={company.id}
                  className="p-2.5 rounded-lg bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700/70 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-bold text-[11px] text-slate-800 dark:text-slate-200 truncate">
                        {isAr ? company.settings.name : company.settings.nameEn || company.settings.name}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">({branches.length})</span>
                    </div>
                    {branches.length > 0 && !disabled && (
                      <button
                        type="button"
                        onClick={() => toggleAllCompanyBranches(branches)}
                        className="text-[10px] font-semibold text-teal-600 dark:text-teal-400 hover:underline shrink-0"
                      >
                        {allSelected
                          ? isAr ? 'إلغاء الكل' : 'Unselect All'
                          : isAr ? 'تحديد الكل' : 'Select All'}
                      </button>
                    )}
                  </div>

                  {branches.length === 0 ? (
                    <p className="text-[11px] text-slate-400">
                      {isAr ? 'لا توجد فروع مسجلة لهذه الشركة' : 'No branches registered for this company'}
                    </p>
                  ) : (
                    <div className={cardGridClass}>
                      {branches.map(br => {
                        const isChecked = value.allowedBranchIds.includes(br.id);
                        return (
                          <button
                            key={br.id}
                            type="button"
                            disabled={disabled}
                            onClick={() => toggleBranch(br.id)}
                            className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-start transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${
                              isChecked
                                ? 'bg-teal-50/80 dark:bg-teal-950/40 border-teal-400 dark:border-teal-700 text-slate-900 dark:text-white'
                                : 'bg-slate-50/60 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="font-semibold truncate">
                                {isAr ? br.nameAr : br.nameEn || br.nameAr}
                              </div>
                              <div className="text-[10px] font-mono text-slate-400 truncate">
                                {br.code}
                                {br.city ? ` · ${br.city}` : ''}
                              </div>
                            </div>
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                                isChecked
                                  ? 'bg-teal-600 border-teal-600 text-white'
                                  : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600'
                              }`}
                            >
                              {isChecked && <Check className="w-2.5 h-2.5" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. POS PROFILES (ONLY WHEN SELECTED COMPANIES HAVE POS) */}
      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/45 border border-slate-200 dark:border-slate-700/80 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MonitorSmartphone className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div>
              <div className="font-bold text-slate-900 dark:text-white">
                {isAr ? '3. نقاط البيع المصرح بها' : '3. Authorized POS Profiles'}
              </div>
              {!compact && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isAr
                    ? 'تظهر نقاط البيع الخاصة بالشركات التي تعمل بنظام نقاط البيع لتخصيص الكاشير.'
                    : 'Assign POS registers available in the authorized POS-enabled companies.'}
                </div>
              )}
            </div>
          </div>

          {posByCompany.length > 0 && (
            <div className="inline-flex bg-white dark:bg-slate-900 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange({ ...value, posAccessMode: 'all' })}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed ${
                  value.posAccessMode === 'all'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isAr ? 'جميع نقاط البيع' : 'All POS'}
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  const validPosIds = posByCompany.flatMap(g => g.profiles.map(p => p.id));
                  const preserved = value.allowedPosProfileIds.filter(id => validPosIds.includes(id));
                  onChange({
                    ...value,
                    posAccessMode: 'specific',
                    allowedPosProfileIds: preserved.length > 0 ? preserved : validPosIds.slice(0, 1)
                  });
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed ${
                  value.posAccessMode === 'specific'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isAr ? 'نقاط بيع محددة' : 'Specific'}
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange({ ...value, posAccessMode: 'none', allowedPosProfileIds: [] })}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed ${
                  value.posAccessMode === 'none'
                    ? 'bg-rose-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isAr ? 'بدون نقاط بيع' : 'No POS'}
              </button>
            </div>
          )}
        </div>

        {targetCompanies.length === 0 ? (
          <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
            {isAr ? 'اختر شركة واحدة على الأقل لعرض نقاط البيع الخاصة بها.' : 'Select at least one company first.'}
          </p>
        ) : posByCompany.length === 0 ? (
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {isAr
              ? 'الشركات المختارة لا تحتوي على نقاط بيع مسجلة حالياً (غير مفعّلة كنقاط بيع).'
              : 'Selected companies do not have any POS profiles configured.'}
          </p>
        ) : value.posAccessMode === 'all' ? (
          <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
            {isAr
              ? `يمكن للمستخدم تشغيل كافة نقاط البيع (${totalPosInTarget}) ضمن الشركات والفروع المصرح بها.`
              : `User can operate all POS profiles (${totalPosInTarget}) in authorized companies/branches.`}
          </p>
        ) : value.posAccessMode === 'none' ? (
          <div className="flex items-center gap-1.5 text-[11px] text-rose-600 dark:text-rose-400 font-medium">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>
              {isAr
                ? 'تم منع هذا المستخدم من فتح أو استخدام أي نقطة بيع في الشركات المحددة.'
                : 'This user has no access to any POS terminal.'}
            </span>
          </div>
        ) : (
          <div className="space-y-2.5">
            {posByCompany.map(({ company, profiles }) => {
              const allSelected =
                profiles.length > 0 && profiles.every(p => value.allowedPosProfileIds.includes(p.id));
              return (
                <div
                  key={company.id}
                  className="p-2.5 rounded-lg bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700/70 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-bold text-[11px] text-slate-800 dark:text-slate-200 truncate">
                        {isAr ? company.settings.name : company.settings.nameEn || company.settings.name}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">({profiles.length})</span>
                    </div>
                    {!disabled && (
                      <button
                        type="button"
                        onClick={() => toggleAllCompanyPos(profiles)}
                        className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline shrink-0"
                      >
                        {allSelected
                          ? isAr ? 'إلغاء الكل' : 'Unselect All'
                          : isAr ? 'تحديد الكل' : 'Select All'}
                      </button>
                    )}
                  </div>

                  <div className={cardGridClass}>
                    {profiles.map(prof => {
                      const isChecked = value.allowedPosProfileIds.includes(prof.id);
                      const linkedBranch = prof.branchId ? branchNameLookup.get(prof.branchId) : undefined;
                      const branchMismatch =
                        value.branchAccessMode === 'specific' &&
                        prof.branchId &&
                        !value.allowedBranchIds.includes(prof.branchId);
                      return (
                        <button
                          key={prof.id}
                          type="button"
                          disabled={disabled}
                          onClick={() => togglePosProfile(prof.id)}
                          className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-start transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${
                            isChecked
                              ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700 text-slate-900 dark:text-white'
                              : 'bg-slate-50/60 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-semibold truncate">
                              {isAr ? prof.nameAr : prof.nameEn || prof.nameAr}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400 truncate">
                              {prof.code}
                              {linkedBranch
                                ? ` · ${isAr ? linkedBranch.nameAr : linkedBranch.nameEn || linkedBranch.nameAr}`
                                : ''}
                            </div>
                            {branchMismatch && isChecked && (
                              <div className="text-[10px] text-amber-600 dark:text-amber-400 mt-0.5 truncate">
                                {isAr ? 'ملاحظة: فرع هذه النقطة غير محدد أعلاه' : 'Note: linked branch not selected above'}
                              </div>
                            )}
                          </div>
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                              isChecked
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {isChecked && <Check className="w-2.5 h-2.5" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
