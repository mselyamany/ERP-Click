import React, { useEffect, useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { Branch, Company } from '../../types/erp';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { CompanyFormView } from '../../components/Settings/CompanyFormView';
import { exportToExcel, triggerPdfExport } from '../../utils/exportUtils';
import { getDomainLabel } from '../../utils/companyDomains';
import {
  Building2,
  Plus,
  Check,
  X,
  AlertCircle,
  Search,
  List,
  GitFork,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  MapPin,
  Phone,
  User,
  Trash2,
  Save,
  Warehouse as WarehouseIcon,
  Landmark,
  CheckCircle2
} from 'lucide-react';

export const CompaniesTab: React.FC = () => {
  const {
    companies,
    allowedCompanies,
    activeCompany,
    switchCompany,
    deleteCompany,
    allBranches,
    addBranch,
    updateBranch,
    deleteBranch,
    getCompanyBranches,
    getCompanyCostCenters,
    getCompanyWarehouses,
    hasPermission,
    focusedCompanyId,
    setFocusedCompanyId,
    companiesSection,
    setCompaniesSection,
    currentUser,
    language
  } = useErp();

  const isAr = language === 'ar';

  // Companies view state
  const [viewMode, setViewMode] = useState<'tree' | 'list'>('tree');
  const [companyFilter, setCompanyFilter] = useState<'all' | 'group' | 'operating'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [openCompanyForm, setOpenCompanyForm] = useState<{
    mode: 'new' | 'edit';
    companyId?: string;
    parentCompanyId?: string;
  } | null>(null);
  const [collapsedNodes, setCollapsedNodes] = useState<Set<string>>(new Set());
  const [selectedCompanyIds, setSelectedCompanyIds] = useState<Set<string>>(new Set());

  // Branches view state
  const [branchCompanyFilter, setBranchCompanyFilter] = useState<string>(activeCompany.id);
  const [branchSearch, setBranchSearch] = useState('');
  const [selectedBranchIds, setSelectedBranchIds] = useState<Set<string>>(new Set());
  const [isBranchModalOpen, setIsBranchModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [confirmDeleteBranch, setConfirmDeleteBranch] = useState(false);
  const [branchFormError, setBranchFormError] = useState<string | null>(null);
  const [branchSaveNotice, setBranchSaveNotice] = useState<string | null>(null);

  const [branchForm, setBranchForm] = useState({
    companyId: activeCompany.id,
    code: '',
    nameAr: '',
    nameEn: '',
    city: '',
    address: '',
    phone: '',
    managerName: '',
    costCenterId: '',
    warehouseId: '',
    isDefault: false,
    isActive: true,
    notes: ''
  });

  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (focusedCompanyId) {
      setOpenCompanyForm({ mode: 'edit', companyId: focusedCompanyId });
      setFocusedCompanyId(null);
    }
  }, [focusedCompanyId, setFocusedCompanyId]);

  useEffect(() => {
    if (companiesSection === 'branches') {
      setOpenCompanyForm(null);
      setBranchCompanyFilter(activeCompany.id);
    }
  }, [companiesSection, activeCompany.id]);

  // ----------------------------------------------------
  // COMPANIES DATA & FILTERS
  // ----------------------------------------------------
  const companyById = useMemo(() => {
    const map = new Map<string, Company>();
    companies.forEach(c => map.set(c.id, c));
    return map;
  }, [companies]);

  const allowedCompanyIds = useMemo(() => new Set(allowedCompanies.map(c => c.id)), [allowedCompanies]);
  const allowedBranchIdSet = useMemo(
    () => (currentUser?.allowedBranchIds ? new Set(currentUser.allowedBranchIds) : null),
    [currentUser]
  );

  const filteredCompanies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allowedCompanies.filter(c => {
      if (companyFilter === 'group' && !c.isGroup) return false;
      if (companyFilter === 'operating' && c.isGroup) return false;
      if (!q) return true;
      return [
        c.settings.name,
        c.settings.nameEn,
        c.abbr || c.settings.abbr || '',
        c.code,
        c.settings.country || '',
        c.settings.domain || '',
        c.settings.currency
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [allowedCompanies, searchQuery, companyFilter]);

  const rootCompanies = useMemo(() => {
    const visibleIds = new Set(filteredCompanies.map(c => c.id));
    return filteredCompanies.filter(c => !c.parentCompanyId || !visibleIds.has(c.parentCompanyId));
  }, [filteredCompanies]);

  const getChildren = (parentId: string) =>
    filteredCompanies.filter(c => c.parentCompanyId === parentId);

  const toggleCollapse = (id: string) => {
    setCollapsedNodes(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectCompany = (id: string) => {
    setSelectedCompanyIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleSelectAllCompanies = () => {
    if (filteredCompanies.length > 0 && selectedCompanyIds.size >= filteredCompanies.length) {
      setSelectedCompanyIds(new Set());
    } else {
      setSelectedCompanyIds(new Set(filteredCompanies.map(c => c.id)));
    }
  };

  const companyExportColumns = [
    { header: isAr ? 'الكود' : 'Code', key: 'code' },
    { header: isAr ? 'الاختصار' : 'Abbr', key: 'abbr' },
    { header: isAr ? 'اسم الشركة' : 'Company Name', key: 'name' },
    { header: isAr ? 'التصنيف' : 'Type', key: 'type' },
    { header: isAr ? 'الشركة الأم' : 'Parent Company', key: 'parent' },
    { header: isAr ? 'عدد الفروع' : 'Branches', key: 'branchCount' },
    { header: isAr ? 'الدولة' : 'Country', key: 'country' },
    { header: isAr ? 'العملة والضريبة' : 'Currency & VAT', key: 'currency' },
    { header: isAr ? 'السنة المالية' : 'Fiscal Year', key: 'fiscalYear' },
    { header: isAr ? 'الرقم الضريبي' : 'Tax ID', key: 'taxNumber' }
  ];

  const getCompanyExportRows = () =>
    filteredCompanies
      .filter(c => selectedCompanyIds.has(c.id))
      .map(c => {
        const parent = c.parentCompanyId ? companyById.get(c.parentCompanyId) : undefined;
        return {
          code: c.code,
          abbr: c.abbr || c.settings.abbr || '—',
          name: c.settings.name,
          type: c.isGroup
            ? isAr
              ? 'مجموعة (أم)'
              : 'Group Company'
            : isAr
            ? 'شركة تشغيلية'
            : 'Operating Company',
          parent: parent ? parent.settings.name : '—',
          branchCount: getCompanyBranches(c.id).length,
          country: c.settings.country || '—',
          currency: `${c.settings.currency} (${c.settings.taxRate}%)`,
          fiscalYear: c.settings.fiscalYear,
          taxNumber: c.settings.taxNumber || '—'
        };
      });

  const handleExportCompaniesExcel = () => {
    const rows = getCompanyExportRows();
    if (rows.length === 0) return;
    exportToExcel({
      fileName: `companies-${new Date().toISOString().slice(0, 10)}`,
      sheetName: isAr ? 'دليل الشركات' : 'Companies',
      columns: companyExportColumns,
      rows,
      isAr
    });
  };

  const handleExportCompaniesPdf = () => {
    const rows = getCompanyExportRows();
    if (rows.length === 0) return;
    triggerPdfExport({
      title: isAr ? 'دليل الشركات والكيانات القانونية' : 'Companies & Group Hierarchy Registry',
      subtitle: isAr ? `إجمالي الشركات المحددة: ${rows.length}` : `Selected companies: ${rows.length}`,
      companyName: activeCompany.settings.name,
      companyNameEn: activeCompany.settings.nameEn,
      taxNumber: activeCompany.settings.taxNumber,
      isAr,
      columns: companyExportColumns,
      rows
    });
  };

  const handleBulkDeleteCompanies = () => {
    setErrorMsg(null);
    let deletedCount = 0;
    let skipped = 0;
    for (const id of Array.from(selectedCompanyIds)) {
      if (deleteCompany(id)) deletedCount++;
      else skipped++;
    }
    setSelectedCompanyIds(new Set());
    if (skipped > 0) {
      setErrorMsg(
        isAr
          ? `تم حذف ${deletedCount} شركة، وتعذر حذف ${skipped} شركة (لا يمكن حذف شركة تحتوي على معاملات مالية قبل حذف وتصفير معاملاتها، أو الشركة الوحيدة، أو شركة تضم شركات تابعة).`
          : `Deleted ${deletedCount}; skipped ${skipped} (cannot delete a company with financial transactions before clearing & zeroing them, sole company, or parent with subsidiaries).`
      );
    } else if (deletedCount > 0) {
      setNotice(isAr ? `تم حذف ${deletedCount} شركة بنجاح.` : `Deleted ${deletedCount} companies.`);
      setTimeout(() => setNotice(null), 3000);
    }
  };

  // ----------------------------------------------------
  // BRANCHES DATA & FILTERS
  // ----------------------------------------------------
  const filteredBranches = useMemo(() => {
    const q = branchSearch.trim().toLowerCase();
    return allBranches.filter(br => {
      if (!allowedCompanyIds.has(br.companyId)) return false;
      if (allowedBranchIdSet && !allowedBranchIdSet.has(br.id)) return false;
      if (branchCompanyFilter !== 'all' && br.companyId !== branchCompanyFilter) return false;
      if (!q) return true;
      const comp = companyById.get(br.companyId);
      return [
        br.nameAr,
        br.nameEn,
        br.code,
        br.city || '',
        br.address || '',
        br.managerName || '',
        br.phone || '',
        comp?.settings.name || ''
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [allBranches, allowedCompanyIds, allowedBranchIdSet, branchCompanyFilter, branchSearch, companyById]);

  const toggleSelectBranch = (id: string) => {
    setSelectedBranchIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleSelectAllBranches = () => {
    if (filteredBranches.length > 0 && selectedBranchIds.size >= filteredBranches.length) {
      setSelectedBranchIds(new Set());
    } else {
      setSelectedBranchIds(new Set(filteredBranches.map(b => b.id)));
    }
  };

  const openNewBranchModal = (defaultCompanyId?: string) => {
    const targetCompId =
      defaultCompanyId || (branchCompanyFilter !== 'all' ? branchCompanyFilter : activeCompany.id);
    const existingCount = getCompanyBranches(targetCompId).length;
    setEditingBranch(null);
    setConfirmDeleteBranch(false);
    setBranchFormError(null);
    setBranchSaveNotice(null);
    setBranchForm({
      companyId: targetCompId,
      code: `BR-${String(existingCount + 1).padStart(2, '0')}`,
      nameAr: '',
      nameEn: '',
      city: '',
      address: '',
      phone: '',
      managerName: '',
      costCenterId: '',
      warehouseId: '',
      isDefault: existingCount === 0,
      isActive: true,
      notes: ''
    });
    setIsBranchModalOpen(true);
  };

  const openEditBranchModal = (br: Branch) => {
    setEditingBranch(br);
    setConfirmDeleteBranch(false);
    setBranchFormError(null);
    setBranchSaveNotice(null);
    setBranchForm({
      companyId: br.companyId,
      code: br.code,
      nameAr: br.nameAr,
      nameEn: br.nameEn || '',
      city: br.city || '',
      address: br.address || '',
      phone: br.phone || '',
      managerName: br.managerName || '',
      costCenterId: br.costCenterId || '',
      warehouseId: br.warehouseId || '',
      isDefault: Boolean(br.isDefault),
      isActive: br.isActive,
      notes: br.notes || ''
    });
    setIsBranchModalOpen(true);
  };

  const handleSaveBranch = (e: React.FormEvent) => {
    e.preventDefault();
    setBranchFormError(null);
    setBranchSaveNotice(null);
    if (!branchForm.nameAr.trim()) {
      setBranchFormError(isAr ? 'يرجى إدخال اسم الفرع.' : 'Branch name is required.');
      return;
    }
    if (!branchForm.companyId) {
      setBranchFormError(isAr ? 'يرجى تحديد الشركة التابع لها الفرع.' : 'Parent company is required.');
      return;
    }

    const payload = {
      companyId: branchForm.companyId,
      code: branchForm.code.trim().toUpperCase() || `BR-${Date.now().toString().slice(-3)}`,
      nameAr: branchForm.nameAr.trim(),
      nameEn: branchForm.nameEn.trim() || branchForm.nameAr.trim(),
      city: branchForm.city.trim() || undefined,
      address: branchForm.address.trim() || undefined,
      phone: branchForm.phone.trim() || undefined,
      managerName: branchForm.managerName.trim() || undefined,
      costCenterId: branchForm.costCenterId || undefined,
      warehouseId: branchForm.warehouseId || undefined,
      isDefault: branchForm.isDefault,
      isActive: branchForm.isActive,
      notes: branchForm.notes.trim() || undefined
    };

    if (editingBranch) {
      updateBranch(editingBranch.id, payload);
      setEditingBranch(prev => (prev ? { ...prev, ...payload } : null));
      setBranchSaveNotice(isAr ? `تم حفظ تعديلات "${payload.nameAr}" بنجاح.` : `Saved changes to "${payload.nameEn}".`);
      setNotice(isAr ? `تم تحديث بيانات "${payload.nameAr}" بنجاح.` : `Updated "${payload.nameEn}".`);
    } else {
      const created = addBranch(payload);
      setEditingBranch(created);
      setBranchForm(prev => ({ ...prev, code: created.code }));
      setBranchSaveNotice(isAr ? `تم حفظ وإنشاء "${payload.nameAr}" بنجاح.` : `Created "${payload.nameEn}" successfully.`);
      setNotice(isAr ? `تم إضافة "${payload.nameAr}" بنجاح.` : `Created "${payload.nameEn}".`);
    }
    setTimeout(() => setNotice(null), 3000);
  };

  const handleDeleteBranchConfirm = () => {
    if (!editingBranch) return;
    if (deleteBranch(editingBranch.id)) {
      setNotice(isAr ? `تم حذف "${editingBranch.nameAr}" بنجاح.` : `Deleted "${editingBranch.nameEn}".`);
      setTimeout(() => setNotice(null), 3000);
      setIsBranchModalOpen(false);
      setEditingBranch(null);
    }
  };

  const branchExportColumns = [
    { header: isAr ? 'كود الفرع' : 'Code', key: 'code' },
    { header: isAr ? 'اسم الفرع' : 'Branch Name', key: 'name' },
    { header: isAr ? 'الشركة التابع لها' : 'Company', key: 'company' },
    { header: isAr ? 'المدينة / المحافظة' : 'City', key: 'city' },
    { header: isAr ? 'مدير الفرع' : 'Manager', key: 'manager' },
    { header: isAr ? 'الهاتف' : 'Phone', key: 'phone' },
    { header: isAr ? 'الحالة' : 'Status', key: 'status' }
  ];

  const getBranchExportRows = () =>
    filteredBranches
      .filter(b => selectedBranchIds.has(b.id))
      .map(b => {
        const comp = companyById.get(b.companyId);
        return {
          code: b.code,
          name: isAr ? b.nameAr : b.nameEn || b.nameAr,
          company: comp ? comp.settings.name : '—',
          city: b.city || '—',
          manager: b.managerName || '—',
          phone: b.phone || '—',
          status: b.isActive ? (isAr ? 'نشط' : 'Active') : isAr ? 'غير نشط' : 'Inactive'
        };
      });

  const handleExportBranchesExcel = () => {
    const rows = getBranchExportRows();
    if (rows.length === 0) return;
    exportToExcel({
      fileName: `branches-${new Date().toISOString().slice(0, 10)}`,
      sheetName: isAr ? 'إدارة الفروع' : 'Branches',
      columns: branchExportColumns,
      rows,
      isAr
    });
  };

  const handleExportBranchesPdf = () => {
    const rows = getBranchExportRows();
    if (rows.length === 0) return;
    triggerPdfExport({
      title: isAr ? 'سجل الفروع التشغيلية (Branches Registry)' : 'Operating Branches Registry',
      subtitle: isAr ? `إجمالي الفروع المحددة: ${rows.length}` : `Selected branches: ${rows.length}`,
      companyName: activeCompany.settings.name,
      companyNameEn: activeCompany.settings.nameEn,
      taxNumber: activeCompany.settings.taxNumber,
      isAr,
      columns: branchExportColumns,
      rows
    });
  };

  const handleBulkDeleteBranches = () => {
    let deletedCount = 0;
    for (const id of Array.from(selectedBranchIds)) {
      if (deleteBranch(id)) deletedCount++;
    }
    setSelectedBranchIds(new Set());
    if (deletedCount > 0) {
      setNotice(isAr ? `تم حذف ${deletedCount} فرع بنجاح.` : `Deleted ${deletedCount} branches.`);
      setTimeout(() => setNotice(null), 3000);
    }
  };

  // Cost centers & warehouses scoped to selected company in Branch Modal
  const modalCompanyCostCenters = useMemo(
    () => getCompanyCostCenters(branchForm.companyId).filter(cc => !cc.isGroup && cc.isActive),
    [branchForm.companyId, getCompanyCostCenters]
  );
  const modalCompanyWarehouses = useMemo(
    () => getCompanyWarehouses(branchForm.companyId),
    [branchForm.companyId, getCompanyWarehouses]
  );

  // ----------------------------------------------------
  // COMPANY FORM OPEN OVERRIDE
  // ----------------------------------------------------
  const editingCompanyTarget =
    openCompanyForm?.mode === 'edit' && openCompanyForm.companyId
      ? companyById.get(openCompanyForm.companyId) || null
      : null;

  if (openCompanyForm) {
    return (
      <CompanyFormView
        company={editingCompanyTarget}
        initialParentCompanyId={openCompanyForm.parentCompanyId}
        onBack={() => setOpenCompanyForm(null)}
        onSaved={saved => {
          setOpenCompanyForm({ mode: 'edit', companyId: saved.id });
        }}
        onDeleted={() => {
          setOpenCompanyForm(null);
        }}
      />
    );
  }

  // ----------------------------------------------------
  // RENDER TREE NODE FOR COMPANIES HIERARCHY
  // ----------------------------------------------------
  const renderTreeNode = (comp: Company, depth = 0): React.ReactNode => {
    const children = getChildren(comp.id);
    const hasChildren = children.length > 0;
    const isCollapsed = collapsedNodes.has(comp.id);
    const isCurrent = comp.id === activeCompany.id;
    const isSelected = selectedCompanyIds.has(comp.id);
    const branchCount = getCompanyBranches(comp.id).length;

    return (
      <div key={comp.id} className="space-y-1">
        <div
          onClick={() => setOpenCompanyForm({ mode: 'edit', companyId: comp.id })}
          style={{ paddingInlineStart: `${depth * 24 + 12}px` }}
          className={`flex flex-wrap items-center justify-between gap-3 py-3 px-3 rounded-xl border cursor-pointer transition-colors ${
            isCurrent
              ? 'bg-indigo-50/50 dark:bg-indigo-950/25 border-indigo-300 dark:border-indigo-800'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <input
              type="checkbox"
              checked={isSelected}
              onClick={e => e.stopPropagation()}
              onChange={() => toggleSelectCompany(comp.id)}
              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 shrink-0"
            />

            {hasChildren ? (
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  toggleCollapse(comp.id);
                }}
                className="p-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-500 shrink-0"
              >
                {isCollapsed ? (
                  isAr ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            ) : (
              <span className="w-6 shrink-0" />
            )}

            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                comp.isGroup
                  ? 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {comp.isGroup ? <GitFork className="w-4 h-4" /> : <Building2 className="w-4 h-4" />}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                  {isAr ? comp.settings.name : comp.settings.nameEn || comp.settings.name}
                </span>
                {isCurrent && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    <Check className="w-3 h-3" />
                    <span>{isAr ? 'نشطة الآن' : 'Active'}</span>
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                <span className="font-mono">{comp.code}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {comp.isGroup
                    ? isAr
                      ? 'شركة مجموعة (أم)'
                      : 'Group Company'
                    : isAr
                    ? 'شركة تابعة / تشغيلية'
                    : 'Operating Company'}
                </span>
                {comp.settings.domain && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                      {getDomainLabel(comp.settings.domain, isAr)}
                    </span>
                  </>
                )}
                {comp.settings.country && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{comp.settings.country}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {comp.settings.currency} ({comp.settings.taxRate}%)
                </span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    setBranchCompanyFilter(comp.id);
                    setCompaniesSection('branches');
                  }}
                  className="text-teal-700 dark:text-teal-400 hover:underline font-medium tabular-nums"
                >
                  {isAr ? `${branchCount} فروع` : `${branchCount} branches`}
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0" onClick={e => e.stopPropagation()}>
            {comp.isGroup && hasPermission('accounting', 'create') && (
              <button
                type="button"
                onClick={() =>
                  setOpenCompanyForm({
                    mode: 'new',
                    parentCompanyId: comp.id
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-700 dark:text-slate-200 text-[11px] font-semibold transition-colors whitespace-nowrap"
              >
                <Plus className="w-3 h-3" />
                <span>{isAr ? 'إضافة شركة تابعة' : 'Add Subsidiary'}</span>
              </button>
            )}

            {!isCurrent && (
              <button
                type="button"
                onClick={() => switchCompany(comp.id)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-600 hover:text-white text-slate-700 dark:text-slate-200 text-[11px] font-semibold transition-colors whitespace-nowrap"
              >
                {isAr ? 'تفعيل' : 'Switch'}
              </button>
            )}
          </div>
        </div>

        {hasChildren && !isCollapsed && (
          <div className="space-y-1">{children.map(child => renderTreeNode(child, depth + 1))}</div>
        )}
      </div>
    );
  };

  const inputClass =
    'w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500 transition-colors';
  const labelClass = 'block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1';

  return (
    <div className="space-y-4">
      {/* Section Switcher: Companies Hierarchy vs Standalone Branches */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setCompaniesSection('companies')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              companiesSection === 'companies'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>{isAr ? 'دليل الشركات (المجموعة والشركات التابعة)' : 'Companies (Group & Subsidiaries)'}</span>
            <span className="font-mono text-[11px] opacity-80 tabular-nums">({allowedCompanies.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setCompaniesSection('branches')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              companiesSection === 'branches'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <GitBranch className="w-4 h-4" />
            <span>{isAr ? 'إدارة الفروع التشغيلية (Branches)' : 'Branches Directory'}</span>
            <span className="font-mono text-[11px] opacity-80 tabular-nums">
              ({allBranches.filter(b => allowedCompanyIds.has(b.companyId)).length})
            </span>
          </button>
        </div>

        <div className="px-2.5 text-[11px] text-slate-500 dark:text-slate-400 hidden xl:block">
          {companiesSection === 'companies'
            ? isAr
              ? 'كل شركة لها دليل حسابات ودفاتر وسنة مالية مستقلة'
              : 'Each Company is a legal entity with its own COA & ledgers'
            : isAr
            ? 'فروع تشغيلية تتبع الشركة (القاهرة، الشرقية، الجيزة...) وتشارك نفس دليل الحسابات'
            : 'Operational locations under a Company sharing its COA'}
        </div>
      </div>

      {/* Inline Feedback */}
      {notice && (
        <div className="flex items-center justify-between gap-2 px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="p-1 rounded hover:bg-emerald-100 dark:hover:bg-emerald-900">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      {errorMsg && (
        <div className="flex items-center justify-between gap-2 px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button type="button" onClick={() => setErrorMsg(null)} className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-900">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ============================================================
          SECTION 1: COMPANIES HIERARCHY (GROUP & SUBSIDIARIES)
         ============================================================ */}
      {companiesSection === 'companies' && (
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {isAr ? 'هيكل الشركات (الشركة الأم والشركات التابعة)' : 'Companies Tree & Legal Entities'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr
                  ? 'إدارة الشركات القابضة (Group Level) والشركات التابعة المستقلة محاسبياً وضريبياً مع كامل إعداداتها الافتراضية.'
                  : 'Manage Parent Group Companies and subsidiary legal entities with independent COA, VAT, and fiscal years.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setViewMode('tree')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    viewMode === 'tree'
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <GitFork className="w-3.5 h-3.5" />
                  <span>{isAr ? 'شجرة' : 'Tree'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    viewMode === 'list'
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  <span>{isAr ? 'قائمة' : 'List'}</span>
                </button>
              </div>

              {hasPermission('accounting', 'create') && (
                <button
                  type="button"
                  onClick={() => setOpenCompanyForm({ mode: 'new' })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isAr ? 'شركة جديدة' : 'New Company'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3.5' : 'left-3.5'}`} />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={
                  isAr
                    ? 'بحث باسم الشركة، الكود، الاختصار، الدولة، العملة...'
                    : 'Search by company name, code, abbr, country, or currency...'
                }
                className={`w-full py-2.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500 ${
                  isAr ? 'pr-10 pl-4' : 'pl-10 pr-4'
                }`}
              />
            </div>

            <div className="inline-flex items-center p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shrink-0">
              {[
                { id: 'all' as const, ar: 'الكل', en: 'All' },
                { id: 'group' as const, ar: 'شركات أم (Group)', en: 'Group' },
                { id: 'operating' as const, ar: 'شركات تشغيلية', en: 'Operating' }
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCompanyFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    companyFilter === tab.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {isAr ? tab.ar : tab.en}
                </button>
              ))}
            </div>
          </div>

          <SelectionExportBar
            totalCount={filteredCompanies.length}
            selectedCount={selectedCompanyIds.size}
            onToggleSelectAll={handleToggleSelectAllCompanies}
            onClearSelection={() => setSelectedCompanyIds(new Set())}
            onExportExcel={handleExportCompaniesExcel}
            onExportPdf={handleExportCompaniesPdf}
            onDeleteSelected={hasPermission('accounting', 'delete') ? handleBulkDeleteCompanies : undefined}
            isAr={isAr}
          />

          {viewMode === 'tree' ? (
            <div className="space-y-2">
              {rootCompanies.map(root => renderTreeNode(root, 0))}
              {rootCompanies.length === 0 && (
                <div className="p-8 text-center text-xs text-slate-500 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                  {isAr ? 'لا توجد شركات مطابقة لبحثك.' : 'No companies match your search.'}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400">
                      <th className="py-3 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={filteredCompanies.length > 0 && selectedCompanyIds.size >= filteredCompanies.length}
                          onChange={handleToggleSelectAllCompanies}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                        />
                      </th>
                      <th className="py-3 px-3 text-start font-semibold">{isAr ? 'الشركة' : 'Company'}</th>
                      <th className="py-3 px-3 text-start font-semibold">{isAr ? 'الكود' : 'Code'}</th>
                      <th className="py-3 px-3 text-start font-semibold">{isAr ? 'المستوى والتبعية' : 'Hierarchy'}</th>
                      <th className="py-3 px-3 text-start font-semibold">{isAr ? 'الفروع' : 'Branches'}</th>
                      <th className="py-3 px-3 text-start font-semibold">{isAr ? 'العملة والضريبة' : 'Currency'}</th>
                      <th className="py-3 px-3 text-start font-semibold">{isAr ? 'السنة المالية' : 'Fiscal Year'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {filteredCompanies.map(comp => {
                      const isCurrent = comp.id === activeCompany.id;
                      const parent = comp.parentCompanyId ? companyById.get(comp.parentCompanyId) : undefined;
                      const branchCount = getCompanyBranches(comp.id).length;
                      return (
                        <tr
                          key={comp.id}
                          onClick={() => setOpenCompanyForm({ mode: 'edit', companyId: comp.id })}
                          className={`cursor-pointer transition-colors ${
                            isCurrent
                              ? 'bg-indigo-50/40 dark:bg-indigo-950/20 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/35'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={selectedCompanyIds.has(comp.id)}
                              onChange={() => toggleSelectCompany(comp.id)}
                              className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                            />
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 dark:text-white">
                                {isAr ? comp.settings.name : comp.settings.nameEn || comp.settings.name}
                              </span>
                              {isCurrent && (
                                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                  · {isAr ? 'نشطة' : 'Active'}
                                </span>
                              )}
                            </div>
                            {(comp.settings.domain || comp.settings.country) && (
                              <div className="text-[11px] text-slate-400">
                                {comp.settings.domain && (
                                  <span className="text-indigo-600 dark:text-indigo-400 font-medium">
                                    {getDomainLabel(comp.settings.domain, isAr)}
                                  </span>
                                )}
                                {comp.settings.domain && comp.settings.country && ' · '}
                                {comp.settings.country}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                            {comp.code}
                          </td>
                          <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                            <div>
                              {comp.isGroup
                                ? isAr
                                  ? 'شركة أم (Group)'
                                  : 'Group Company'
                                : isAr
                                ? 'شركة تشغيلية'
                                : 'Operating'}
                            </div>
                            {parent && (
                              <div className="text-[11px] text-slate-400">
                                {isAr ? 'تتبع:' : 'Parent:'} {parent.settings.name}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3" onClick={e => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => {
                                setBranchCompanyFilter(comp.id);
                                setCompaniesSection('branches');
                              }}
                              className="text-teal-700 dark:text-teal-400 hover:underline font-semibold tabular-nums"
                            >
                              {isAr ? `${branchCount} فروع` : `${branchCount} branches`}
                            </button>
                          </td>
                          <td className="py-3 px-3 font-mono tabular-nums text-slate-800 dark:text-slate-200">
                            {comp.settings.currency} ({comp.settings.taxRate}%)
                          </td>
                          <td className="py-3 px-3 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                            {comp.settings.fiscalYear}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================
          SECTION 2: STANDALONE BRANCHES DIRECTORY (إدارة الفروع المستقلة)
         ============================================================ */}
      {companiesSection === 'branches' && (
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {isAr ? 'إدارة الفروع (Branches)' : 'Branches Management'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr
                  ? 'الفروع التشغيلية ومواقع العمل التابعة لكل شركة (مثل فرع القاهرة، فرع الشرقية، فرع الجيزة)، مع ربط اختياري بمركز التكلفة والمستودع دون إنشاء شركة منفصلة.'
                  : 'Operational locations belonging to a Company (e.g., Cairo, Sharqia, Giza) with optional default Cost Center & Warehouse, without creating a separate legal Company.'}
              </p>
            </div>

            {hasPermission('accounting', 'create') && (
              <button
                type="button"
                onClick={() => openNewBranchModal()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>{isAr ? 'إضافة فرع جديد' : 'Add Branch'}</span>
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3.5' : 'left-3.5'}`} />
              <input
                type="text"
                value={branchSearch}
                onChange={e => setBranchSearch(e.target.value)}
                placeholder={
                  isAr
                    ? 'بحث باسم الفرع، الكود، المدينة، المدير، الهاتف...'
                    : 'Search branch name, code, city, manager, phone...'
                }
                className={`w-full py-2.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500 ${
                  isAr ? 'pr-10 pl-4' : 'pl-10 pr-4'
                }`}
              />
            </div>

            <div className="sm:w-72 shrink-0">
              <select
                value={branchCompanyFilter}
                onChange={e => setBranchCompanyFilter(e.target.value)}
                aria-label={isAr ? 'تصفية حسب الشركة' : 'Filter by Company'}
                className="w-full px-3 py-2.5 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500"
              >
                <option value="all">{isAr ? 'جميع الشركات المصرّح بها' : 'All Allowed Companies'}</option>
                {allowedCompanies.map(c => (
                  <option key={c.id} value={c.id}>
                    {isAr ? c.settings.name : c.settings.nameEn || c.settings.name} ({c.abbr || c.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <SelectionExportBar
            totalCount={filteredBranches.length}
            selectedCount={selectedBranchIds.size}
            onToggleSelectAll={handleToggleSelectAllBranches}
            onClearSelection={() => setSelectedBranchIds(new Set())}
            onExportExcel={handleExportBranchesExcel}
            onExportPdf={handleExportBranchesPdf}
            onDeleteSelected={hasPermission('accounting', 'delete') ? handleBulkDeleteBranches : undefined}
            isAr={isAr}
          />

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={filteredBranches.length > 0 && selectedBranchIds.size >= filteredBranches.length}
                        onChange={handleToggleSelectAllBranches}
                        className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                      />
                    </th>
                    <th className="py-3 px-3 text-start font-semibold">{isAr ? 'الفرع' : 'Branch'}</th>
                    <th className="py-3 px-3 text-start font-semibold">{isAr ? 'الكود' : 'Code'}</th>
                    <th className="py-3 px-3 text-start font-semibold">{isAr ? 'الشركة التابع لها' : 'Company'}</th>
                    <th className="py-3 px-3 text-start font-semibold">{isAr ? 'المدينة والعنوان' : 'Location'}</th>
                    <th className="py-3 px-3 text-start font-semibold">{isAr ? 'مدير الفرع' : 'Manager'}</th>
                    <th className="py-3 px-3 text-start font-semibold">{isAr ? 'الربط التشغيلي' : 'Linked Defaults'}</th>
                    <th className="py-3 px-3 text-start font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {filteredBranches.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 px-4 text-center text-slate-500 dark:text-slate-400">
                        {isAr
                          ? 'لا توجد فروع مسجلة لهذه الشركة حالياً. اضغط "إضافة فرع جديد" لإضافة فرع القاهرة أو غيره.'
                          : 'No branches found. Click "Add Branch" to create one.'}
                      </td>
                    </tr>
                  ) : (
                    filteredBranches.map(br => {
                      const comp = companyById.get(br.companyId);
                      const compCCs = getCompanyCostCenters(br.companyId);
                      const compWhs = getCompanyWarehouses(br.companyId);
                      const linkedCC = br.costCenterId ? compCCs.find(c => c.id === br.costCenterId) : undefined;
                      const linkedWh = br.warehouseId ? compWhs.find(w => w.id === br.warehouseId) : undefined;

                      return (
                        <tr
                          key={br.id}
                          onClick={() => openEditBranchModal(br)}
                          className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={selectedBranchIds.has(br.id)}
                              onChange={() => toggleSelectBranch(br.id)}
                              className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                            />
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 dark:text-white">
                                {isAr ? br.nameAr : br.nameEn || br.nameAr}
                              </span>
                              {br.isDefault && (
                                <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                                  · {isAr ? 'افتراضي' : 'Default'}
                                </span>
                              )}
                            </div>
                            {isAr && br.nameEn && (
                              <div className="text-[11px] text-slate-400">{br.nameEn}</div>
                            )}
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                            {br.code}
                          </td>
                          <td className="py-3 px-3 text-slate-700 dark:text-slate-300 font-medium">
                            {comp ? (isAr ? comp.settings.name : comp.settings.nameEn || comp.settings.name) : '—'}
                          </td>
                          <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                            <div className="flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                              <span>{br.city || '—'}</span>
                            </div>
                            {br.address && (
                              <div className="text-[11px] text-slate-400 truncate max-w-[200px]">{br.address}</div>
                            )}
                          </td>
                          <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                            <div>{br.managerName || '—'}</div>
                            {br.phone && (
                              <div className="text-[11px] text-slate-400 font-mono">{br.phone}</div>
                            )}
                          </td>
                          <td className="py-3 px-3 text-[11px] text-slate-500 dark:text-slate-400">
                            {linkedCC && <div>{linkedCC.code} - {isAr ? linkedCC.nameAr : linkedCC.nameEn}</div>}
                            {linkedWh && <div>{linkedWh.name}</div>}
                            {!linkedCC && !linkedWh && <span>—</span>}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`text-xs font-semibold ${
                                br.isActive
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-slate-400'
                              }`}
                            >
                              {br.isActive ? (isAr ? 'نشط' : 'Active') : isAr ? 'معطّل' : 'Inactive'}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          BRANCH FORM MODAL (CREATE / EDIT / DELETE)
         ============================================================ */}
      {isBranchModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden my-6">
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="w-9 h-9 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                  <GitBranch className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {editingBranch
                      ? isAr
                        ? `تعديل بيانات الفرع: ${editingBranch.nameAr}`
                        : `Edit Branch: ${editingBranch.nameEn}`
                      : isAr
                      ? 'إضافة فرع تشغيلي جديد (Branch)'
                      : 'New Operating Branch'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isAr
                      ? 'فرع تشغيلي يتبع شركة محددة دون فصل دليل الحسابات أو الدفاتر المحاسبية'
                      : 'Operational location under a Company'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {editingBranch && hasPermission('accounting', 'delete') && (
                  confirmDeleteBranch ? (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800">
                      <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                        {isAr ? 'تأكيد الحذف؟' : 'Confirm delete?'}
                      </span>
                      <button
                        type="button"
                        onClick={handleDeleteBranchConfirm}
                        className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold"
                      >
                        {isAr ? 'نعم' : 'Yes'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteBranch(false)}
                        className="px-2 py-0.5 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 text-[11px]"
                      >
                        {isAr ? 'إلغاء' : 'No'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteBranch(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-semibold transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف الفرع' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setIsBranchModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveBranch} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {branchFormError && (
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{branchFormError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3.5">
                <div>
                  <label className={labelClass}>{isAr ? 'الشركة التابع لها *' : 'Company *'}</label>
                  <select
                    required
                    value={branchForm.companyId}
                    onChange={e =>
                      setBranchForm(prev => ({
                        ...prev,
                        companyId: e.target.value,
                        costCenterId: '',
                        warehouseId: ''
                      }))
                    }
                    className={inputClass}
                  >
                    {allowedCompanies.map(c => (
                      <option key={c.id} value={c.id}>
                        {isAr ? c.settings.name : c.settings.nameEn || c.settings.name} ({c.abbr || c.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="hidden">
                  <label className={labelClass}>{isAr ? 'كود الفرع *' : 'Branch Code *'}</label>
                  <input
                    type="text"
                    required
                    readOnly
                    disabled
                    value={branchForm.code}
                    title={isAr ? 'كود الفرع ثابت ولا يمكن تعديله' : 'Branch code is fixed and cannot be modified'}
                    placeholder="BR-CAI"
                    className={`${inputClass} font-mono uppercase !bg-slate-100 dark:!bg-slate-800/70 !text-slate-600 dark:!text-slate-300 cursor-not-allowed select-all`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelClass}>{isAr ? 'اسم الفرع (بالعربية) *' : 'Branch Name (AR) *'}</label>
                  <input
                    type="text"
                    required
                    value={branchForm.nameAr}
                    onChange={e => setBranchForm(prev => ({ ...prev, nameAr: e.target.value }))}
                    placeholder={isAr ? 'مثال: فرع القاهرة / فرع الشرقية / فرع الجيزة' : 'Cairo Branch'}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>{isAr ? 'اسم الفرع (بالإنجليزية)' : 'Branch Name (EN)'}</label>
                  <input
                    type="text"
                    value={branchForm.nameEn}
                    onChange={e => setBranchForm(prev => ({ ...prev, nameEn: e.target.value }))}
                    placeholder="Cairo Branch"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className={labelClass}>{isAr ? 'المدينة / المحافظة' : 'City'}</label>
                  <input
                    type="text"
                    value={branchForm.city}
                    onChange={e => setBranchForm(prev => ({ ...prev, city: e.target.value }))}
                    placeholder={isAr ? 'القاهرة / الشرقية / الجيزة' : 'City'}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    <span className="inline-flex items-center gap-1">
                      <User className="w-3 h-3" />
                      {isAr ? 'مدير الفرع' : 'Branch Manager'}
                    </span>
                  </label>
                  <input
                    type="text"
                    value={branchForm.managerName}
                    onChange={e => setBranchForm(prev => ({ ...prev, managerName: e.target.value }))}
                    placeholder={isAr ? 'اسم المسؤول عن الفرع' : 'Manager Name'}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      {isAr ? 'هاتف الفرع' : 'Phone'}
                    </span>
                  </label>
                  <input
                    type="text"
                    value={branchForm.phone}
                    onChange={e => setBranchForm(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="+20 2 ..."
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'العنوان التفصيلي' : 'Address'}</label>
                <input
                  type="text"
                  value={branchForm.address}
                  onChange={e => setBranchForm(prev => ({ ...prev, address: e.target.value }))}
                  placeholder={isAr ? 'الشارع، المنطقة، المحافظة' : 'Full branch address'}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelClass}>
                    <span className="inline-flex items-center gap-1">
                      <Landmark className="w-3 h-3" />
                      {isAr ? 'مركز التكلفة الافتراضي (اختياري)' : 'Default Cost Center (Optional)'}
                    </span>
                  </label>
                  <select
                    value={branchForm.costCenterId}
                    onChange={e => setBranchForm(prev => ({ ...prev, costCenterId: e.target.value }))}
                    className={inputClass}
                  >
                    <option value="">{isAr ? '-- بدون ربط تلقائي --' : '-- None --'}</option>
                    {modalCompanyCostCenters.map(cc => (
                      <option key={cc.id} value={cc.id}>
                        {cc.code} - {isAr ? cc.nameAr : cc.nameEn || cc.nameAr}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>
                    <span className="inline-flex items-center gap-1">
                      <WarehouseIcon className="w-3 h-3" />
                      {isAr ? 'المستودع الافتراضي (اختياري)' : 'Default Warehouse (Optional)'}
                    </span>
                  </label>
                  <select
                    value={branchForm.warehouseId}
                    onChange={e => setBranchForm(prev => ({ ...prev, warehouseId: e.target.value }))}
                    className={inputClass}
                  >
                    <option value="">{isAr ? '-- بدون ربط تلقائي --' : '-- None --'}</option>
                    {modalCompanyWarehouses.map(wh => (
                      <option key={wh.id} value={wh.id}>
                        {wh.code} - {wh.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'ملاحظات' : 'Notes'}</label>
                <input
                  type="text"
                  value={branchForm.notes}
                  onChange={e => setBranchForm(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder={isAr ? 'ملاحظات تشغيلية عن الفرع...' : 'Optional notes...'}
                  className={inputClass}
                />
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={branchForm.isDefault}
                    onChange={e => setBranchForm(prev => ({ ...prev, isDefault: e.target.checked }))}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                  />
                  <span>{isAr ? 'تعيين كفرع افتراضي للشركة' : 'Set as Default Branch'}</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={branchForm.isActive}
                    onChange={e => setBranchForm(prev => ({ ...prev, isActive: e.target.checked }))}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                  />
                  <span>{isAr ? 'فرع نشط' : 'Active'}</span>
                </label>
              </div>

              {branchSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{branchSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsBranchModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{editingBranch ? (isAr ? 'حفظ التغييرات' : 'Save Changes') : isAr ? 'حفظ' : 'Save'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
