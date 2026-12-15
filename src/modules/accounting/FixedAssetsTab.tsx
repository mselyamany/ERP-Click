import React, { useMemo, useState } from 'react';
import {
  Landmark,
  Plus,
  Search,
  Trash2,
  Eye,
  X,
  AlertCircle,
  CheckCircle2,
  Wrench,
  Archive,
  Tags
} from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { AssetCategory, AssetCategoryMaster, AssetStatus, FixedAsset } from './types';
import { AttachmentItem } from '../../types/erp';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { AttachmentsField } from '../../components/Common/AttachmentsField';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';

const sanitizeDecimalInput = (raw: string): string => {
  const normalized = raw
    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\d.]/g, '');
  const parts = normalized.split('.');
  return parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : normalized;
};

export const ASSET_CATEGORY_LABELS: Record<AssetCategory, { ar: string; en: string }> = {
  buildings: { ar: 'مباني وأراضي وعقارات', en: 'Buildings & Real Estate' },
  vehicles: { ar: 'سيارات ومركبات نقل', en: 'Vehicles & Fleet' },
  equipment: { ar: 'آلات ومعدات تشغيلية', en: 'Machinery & Equipment' },
  computers: { ar: 'أجهزة حاسب وخوادم وشبكات', en: 'Computers, IT & Servers' },
  furniture: { ar: 'أثاث وتجهيزات مكتبية', en: 'Furniture & Fixtures' },
  intangible: { ar: 'أصول غير ملموسة وتراخيص', en: 'Intangible Assets & Licenses' },
  other: { ar: 'أصول أخرى', en: 'Other Assets' }
};

export const ASSET_STATUS_LABELS: Record<AssetStatus, { ar: string; en: string }> = {
  active: { ar: 'نشط بالخدمة', en: 'Active' },
  maintenance: { ar: 'تحت الصيانة', en: 'In Maintenance' },
  disposed: { ar: 'مستبعد / مباع', en: 'Disposed' }
};

export const FixedAssetsTab: React.FC = () => {
  const {
    fixedAssets,
    addFixedAsset,
    updateFixedAsset,
    deleteFixedAsset,
    assetCategories,
    addAssetCategory,
    updateAssetCategory,
    deleteAssetCategory,
    getAssetCategoryLabel,
    chartOfAccounts,
    costCenters,
    employees,
    settings,
    formatCurrency,
    language
  } = useErp();

  const isAr = language === 'ar';

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<AssetCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<AssetStatus | 'all'>('all');
  const [accountFilter, setAccountFilter] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<FixedAsset | null>(null);
  const [inspectingAsset, setInspectingAsset] = useState<FixedAsset | null>(null);
  const [confirmDeleteInModal, setConfirmDeleteInModal] = useState(false);
  const [confirmDeleteInInspect, setConfirmDeleteInInspect] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Asset Categories manager modal state
  const [catManagerOpen, setCatManagerOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<AssetCategoryMaster | null>(null);
  const [catNameAr, setCatNameAr] = useState('');
  const [catNameEn, setCatNameEn] = useState('');
  const [catUsefulLife, setCatUsefulLife] = useState('');
  const [catFormError, setCatFormError] = useState<string | null>(null);
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null);

  // Form fields
  const [assetCode, setAssetCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<AssetCategory>('equipment');
  const [accountId, setAccountId] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [purchaseCostInput, setPurchaseCostInput] = useState('');
  const [depreciationInput, setDepreciationInput] = useState('0');
  const [usefulLifeInput, setUsefulLifeInput] = useState('');
  const [salvageInput, setSalvageInput] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [location, setLocation] = useState('');
  const [custodianName, setCustodianName] = useState('');
  const [costCenterId, setCostCenterId] = useState('');
  const [status, setStatus] = useState<AssetStatus>('active');
  const [notes, setNotes] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [syncAccountBalance, setSyncAccountBalance] = useState(false);

  // Leaf asset accounts sorted cleanly (Fixed/Non-current 12xx prioritized first, then all Asset leaf accounts)
  const assetLedgerAccounts = useMemo(() => {
    const leafs = chartOfAccounts.filter(a => !a.isGroup && a.rootType === 'Asset');
    return [...leafs].sort((a, b) => {
      const aIsFixed = a.code.startsWith('12') ? 0 : 1;
      const bIsFixed = b.code.startsWith('12') ? 0 : 1;
      if (aIsFixed !== bIsFixed) return aIsFixed - bIsFixed;
      return a.code.localeCompare(b.code, undefined, { numeric: true });
    });
  }, [chartOfAccounts]);

  const activeCostCenters = useMemo(
    () => costCenters.filter(cc => !cc.isGroup && cc.isActive),
    [costCenters]
  );

  const getAccountDisplay = (accId: string) => {
    const acc = chartOfAccounts.find(a => a.id === accId);
    if (!acc) return isAr ? 'حساب غير محدد' : 'Unlinked Account';
    return `${acc.code} - ${isAr ? acc.nameAr : acc.nameEn || acc.nameAr}`;
  };

  const getNextAssetCode = () => {
    const nums = fixedAssets
      .map(a => {
        const m = a.assetCode.match(/\d+/);
        return m ? parseInt(m[0], 10) : 0;
      })
      .filter(n => !isNaN(n));
    const nextNum = nums.length > 0 ? Math.max(...nums) + 1 : 1;
    return `AST-${String(nextNum).padStart(3, '0')}`;
  };

  const openAddModal = () => {
    setEditingAsset(null);
    setConfirmDeleteInModal(false);
    setFormError(null);
    setSaveNotice(null);
    setAssetCode(getNextAssetCode());
    setName('');
    const defaultCat = assetCategories.find(c => c.isActive);
    setCategory(defaultCat?.id || 'equipment');
    const defaultFixedAcc =
      assetLedgerAccounts.find(a => a.code.startsWith('12'))?.id ||
      assetLedgerAccounts[0]?.id ||
      '';
    setAccountId(defaultFixedAcc);
    setPurchaseDate(new Date().toISOString().split('T')[0]);
    setPurchaseCostInput('');
    setDepreciationInput('0');
    setUsefulLifeInput(defaultCat?.defaultUsefulLifeYears ? String(defaultCat.defaultUsefulLifeYears) : '');
    setSalvageInput('');
    setSerialNumber('');
    setLocation('');
    setCustodianName('');
    setCostCenterId('');
    setStatus('active');
    setNotes('');
    setAttachments([]);
    setSyncAccountBalance(false);
    setModalOpen(true);
  };

  const openEditModal = (asset: FixedAsset) => {
    setEditingAsset(asset);
    setConfirmDeleteInModal(false);
    setFormError(null);
    setSaveNotice(null);
    setAssetCode(asset.assetCode);
    setName(asset.name);
    setCategory(asset.category);
    setAccountId(asset.accountId);
    setPurchaseDate(asset.purchaseDate);
    setPurchaseCostInput(String(asset.purchaseCost));
    setDepreciationInput(String(asset.accumulatedDepreciation || 0));
    setUsefulLifeInput(asset.usefulLifeYears ? String(asset.usefulLifeYears) : '');
    setSalvageInput(asset.salvageValue !== undefined ? String(asset.salvageValue) : '');
    setSerialNumber(asset.serialNumber || '');
    setLocation(asset.location || '');
    setCustodianName(asset.custodianName || '');
    setCostCenterId(asset.costCenterId || '');
    setStatus(asset.status);
    setNotes(asset.notes || '');
    setAttachments(asset.attachments || []);
    setSyncAccountBalance(false);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!assetCode.trim() || !name.trim()) {
      setFormError(isAr ? 'يرجى إدخال رمز الأصل واسم الأصل.' : 'Please enter asset code and name.');
      return;
    }
    if (!accountId) {
      setFormError(
        isAr
          ? 'يرجى ربط الأصل بحساب في شجرة الحسابات.'
          : 'Please link the asset to an account in the Chart of Accounts.'
      );
      return;
    }
    const costVal = parseFloat(purchaseCostInput);
    if (isNaN(costVal) || costVal <= 0) {
      setFormError(
        isAr ? 'يرجى إدخال قيمة شراء صحيحة أكبر من صفر.' : 'Please enter a valid purchase cost greater than 0.'
      );
      return;
    }
    const depVal = depreciationInput.trim() === '' ? 0 : parseFloat(depreciationInput);
    if (isNaN(depVal) || depVal < 0) {
      setFormError(
        isAr ? 'مجمع الإهلاك لا يمكن أن يكون قيمة سالبة.' : 'Accumulated depreciation cannot be negative.'
      );
      return;
    }
    if (depVal > costVal) {
      setFormError(
        isAr
          ? 'مجمع الإهلاك المتراكم يجب ألا يتجاوز تكلفة الأصل.'
          : 'Accumulated depreciation cannot exceed purchase cost.'
      );
      return;
    }

    const usefulLifeVal = usefulLifeInput.trim() ? parseFloat(usefulLifeInput) : undefined;
    const salvageVal = salvageInput.trim() ? parseFloat(salvageInput) : undefined;

    const payload = {
      assetCode: assetCode.trim(),
      name: name.trim(),
      category,
      accountId,
      purchaseDate,
      purchaseCost: costVal,
      accumulatedDepreciation: depVal,
      usefulLifeYears: usefulLifeVal && usefulLifeVal > 0 ? usefulLifeVal : undefined,
      salvageValue: salvageVal !== undefined && !isNaN(salvageVal) ? salvageVal : undefined,
      serialNumber: serialNumber.trim() || undefined,
      location: location.trim() || undefined,
      custodianName: custodianName.trim() || undefined,
      costCenterId: costCenterId || undefined,
      status,
      notes: notes.trim() || undefined,
      attachments
    };

    if (editingAsset) {
      updateFixedAsset(editingAsset.id, payload);
      setEditingAsset({ ...editingAsset, ...payload });
    } else {
      const created = addFixedAsset(payload, { syncAccountBalance });
      setEditingAsset(created);
      setSyncAccountBalance(false);
    }
    setSaveNotice(isAr ? 'تم الحفظ بنجاح' : 'Saved successfully');
    setTimeout(() => setSaveNotice(null), 3500);
  };

  // Summary metrics across non-disposed vs all
  const summary = useMemo(() => {
    const activeList = fixedAssets.filter(a => a.status !== 'disposed');
    const totalOriginalCost = activeList.reduce((s, a) => s + a.purchaseCost, 0);
    const totalDepreciation = activeList.reduce((s, a) => s + (a.accumulatedDepreciation || 0), 0);
    const netBookValue = Math.max(0, totalOriginalCost - totalDepreciation);
    const linkedAccountsCount = new Set(activeList.map(a => a.accountId).filter(Boolean)).size;

    return {
      totalCount: fixedAssets.length,
      activeCount: activeList.length,
      disposedCount: fixedAssets.length - activeList.length,
      totalOriginalCost,
      totalDepreciation,
      netBookValue,
      linkedAccountsCount
    };
  }, [fixedAssets]);

  const filteredAssets = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return fixedAssets.filter(asset => {
      if (categoryFilter !== 'all' && asset.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && asset.status !== statusFilter) return false;
      if (accountFilter !== 'all' && asset.accountId !== accountFilter) return false;
      if (!q) return true;
      const accText = getAccountDisplay(asset.accountId).toLowerCase();
      return (
        asset.assetCode.toLowerCase().includes(q) ||
        asset.name.toLowerCase().includes(q) ||
        (asset.serialNumber || '').toLowerCase().includes(q) ||
        (asset.location || '').toLowerCase().includes(q) ||
        (asset.custodianName || '').toLowerCase().includes(q) ||
        accText.includes(q)
      );
    });
  }, [fixedAssets, categoryFilter, statusFilter, accountFilter, searchTerm, chartOfAccounts, isAr]);

  const filteredTotals = useMemo(() => {
    const cost = filteredAssets.reduce((s, a) => s + a.purchaseCost, 0);
    const dep = filteredAssets.reduce((s, a) => s + (a.accumulatedDepreciation || 0), 0);
    return { cost, dep, nbv: Math.max(0, cost - dep) };
  }, [filteredAssets]);

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    const allSelected = filteredAssets.length > 0 && filteredAssets.every(a => selectedIds.has(a.id));
    setSelectedIds(allSelected ? new Set() : new Set(filteredAssets.map(a => a.id)));
  };

  const handleDeleteSelected = () => {
    const idsToDelete = filteredAssets.filter(a => selectedIds.has(a.id)).map(a => a.id);
    idsToDelete.forEach(id => deleteFixedAsset(id));
    setSelectedIds(prev => {
      const next = new Set(prev);
      idsToDelete.forEach(id => next.delete(id));
      return next;
    });
  };

  const handleExport = (format: 'excel' | 'pdf') => {
    const target = getExportRecords(filteredAssets, selectedIds);
    const columns = [
      { header: isAr ? 'رمز الأصل' : 'Code', key: 'assetCode' },
      { header: isAr ? 'اسم الأصل' : 'Asset Name', key: 'name' },
      { header: isAr ? 'التصنيف' : 'Category', key: 'category' },
      { header: isAr ? 'الحساب في الدليل' : 'COA Account', key: 'account' },
      { header: isAr ? 'تاريخ الشراء' : 'Purchase Date', key: 'purchaseDate' },
      { header: isAr ? 'التكلفة الأصلية' : 'Cost', key: 'cost' },
      { header: isAr ? 'مجمع الإهلاك' : 'Depreciation', key: 'depreciation' },
      { header: isAr ? 'صافي القيمة' : 'Net Book Value', key: 'nbv' },
      { header: isAr ? 'الحالة' : 'Status', key: 'status' }
    ];
    const rows = target.map(a => {
      const nbv = Math.max(0, a.purchaseCost - (a.accumulatedDepreciation || 0));
      return {
        assetCode: a.assetCode,
        name: a.name,
        category: getAssetCategoryLabel(a.category),
        account: getAccountDisplay(a.accountId),
        purchaseDate: a.purchaseDate,
        cost: format === 'pdf' ? formatCurrency(a.purchaseCost) : a.purchaseCost,
        depreciation: format === 'pdf' ? formatCurrency(a.accumulatedDepreciation || 0) : a.accumulatedDepreciation || 0,
        nbv: format === 'pdf' ? formatCurrency(nbv) : nbv,
        status: isAr ? ASSET_STATUS_LABELS[a.status].ar : ASSET_STATUS_LABELS[a.status].en
      };
    });
    if (format === 'excel') {
      exportToExcel({
        fileName: isAr ? 'سجل_الأصول_الثابتة' : 'fixed_assets',
        sheetName: isAr ? 'الأصول' : 'Assets',
        columns,
        rows,
        isAr
      });
    } else {
      triggerPdfExport({
        title: isAr ? 'سجل الأصول الثابتة' : 'Fixed Assets Registry',
        companyName: isAr ? settings.name : settings.nameEn || settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber,
        isAr,
        columns,
        rows
      });
    }
  };

  const getStatusDisplay = (s: AssetStatus) => {
    const label = isAr ? ASSET_STATUS_LABELS[s].ar : ASSET_STATUS_LABELS[s].en;
    if (s === 'active') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{label}</span>
        </span>
      );
    }
    if (s === 'maintenance') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
          <Wrench className="w-3.5 h-3.5 shrink-0" />
          <span>{label}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
        <Archive className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* KPI Summary Row (single-level border, tabular-nums) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'عدد الأصول المسجلة' : 'Registered Assets'}
          </p>
          <p className="text-xl font-black text-slate-900 dark:text-white font-mono tabular-nums mt-1">
            {summary.totalCount}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {isAr
              ? `${summary.activeCount} نشط · ${summary.linkedAccountsCount} حساب مرتبط`
              : `${summary.activeCount} active · ${summary.linkedAccountsCount} linked accounts`}
          </p>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'إجمالي تكلفة الأصول' : 'Total Purchase Cost'}
          </p>
          <p className="text-xl font-black text-slate-900 dark:text-white font-mono tabular-nums mt-1">
            {formatCurrency(summary.totalOriginalCost)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {isAr ? 'القيمة التاريخية للأصول القائمة' : 'Historical cost of held assets'}
          </p>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'مجمع الإهلاك المتراكم' : 'Accumulated Depreciation'}
          </p>
          <p className="text-xl font-black text-amber-700 dark:text-amber-400 font-mono tabular-nums mt-1">
            {formatCurrency(summary.totalDepreciation)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {isAr ? 'إجمالي الاستهلاك المسجل' : 'Total recorded depreciation'}
          </p>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'صافي القيمة الدفترية' : 'Net Book Value'}
          </p>
          <p className="text-xl font-black text-indigo-600 dark:text-indigo-400 font-mono tabular-nums mt-1">
            {formatCurrency(summary.netBookValue)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {isAr ? 'التكلفة مطروحاً منها الإهلاك' : 'Cost less accumulated depreciation'}
          </p>
        </div>
      </div>

      {/* Main Assets Registry Container */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {/* Header & Filters */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Landmark className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>{isAr ? 'سجل الأصول الثابتة وربطها بشجرة الحسابات' : 'Fixed Assets Registry & Ledger Mapping'}</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isAr
                ? 'سجّل أصول المنشأة واربط كل أصل بالحساب المختص في شجرة الحسابات لمتابعة قيمتها وتفاصيلها'
                : 'Register company assets and map each asset to a Chart of Accounts node'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingCat(null);
                setCatNameAr('');
                setCatNameEn('');
                setCatUsefulLife('');
                setCatFormError(null);
                setConfirmDeleteCatId(null);
                setCatManagerOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <Tags className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>{isAr ? 'تصنيفات الأصول' : 'Asset Categories'}</span>
            </button>

            <button
              type="button"
              onClick={openAddModal}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'تسجيل أصل جديد' : 'Register Asset'}</span>
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="p-3 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder={
                isAr
                  ? 'ابحث بالاسم، الكود، الرقم التسلسلي، الموقع، العهدة أو الحساب...'
                  : 'Search name, code, serial, location, custodian or account...'
              }
              className="w-full ps-9 pe-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <select
            value={accountFilter}
            onChange={e => setAccountFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
          >
            <option value="all">{isAr ? 'كل حسابات الأصول' : 'All Asset Accounts'}</option>
            {assetLedgerAccounts.map(acc => (
              <option key={acc.id} value={acc.id}>
                {acc.code} - {isAr ? acc.nameAr : acc.nameEn || acc.nameAr}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value as AssetCategory | 'all')}
            className="px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
          >
            <option value="all">{isAr ? 'كل التصنيفات' : 'All Categories'}</option>
            {assetCategories.map(cat => (
              <option key={cat.id} value={cat.id}>
                {isAr ? cat.nameAr : cat.nameEn || cat.nameAr}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as AssetStatus | 'all')}
            className="px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
          >
            <option value="all">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
            {(Object.keys(ASSET_STATUS_LABELS) as AssetStatus[]).map(st => (
              <option key={st} value={st}>
                {isAr ? ASSET_STATUS_LABELS[st].ar : ASSET_STATUS_LABELS[st].en}
              </option>
            ))}
          </select>
        </div>

        <div className="p-3 border-b border-slate-200 dark:border-slate-800">
          <SelectionExportBar
            totalCount={filteredAssets.length}
            selectedCount={selectedIds.size}
            onToggleSelectAll={toggleSelectAll}
            onClearSelection={() => setSelectedIds(new Set())}
            onExportExcel={() => handleExport('excel')}
            onExportPdf={() => handleExport('pdf')}
            onDeleteSelected={handleDeleteSelected}
            isAr={isAr}
          />
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {filteredAssets.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-3">
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {fixedAssets.length === 0
                  ? isAr
                    ? 'لا توجد أصول مسجلة لهذه الشركة حتى الآن'
                    : 'No fixed assets registered yet'
                  : isAr
                  ? 'لا توجد أصول مطابقة لخيارات البحث والتصفية'
                  : 'No assets match the current filters'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {isAr
                  ? 'يمكنك تسجيل كل أصل موجود لديك وربطه مباشرة بالحساب المخصص له في شجرة الحسابات لمتابعته في تقارير المحاسبة.'
                  : 'Register your company assets and map each one to a Chart of Accounts node to track values in reports.'}
              </p>
              {fixedAssets.length === 0 && (
                <button
                  type="button"
                  onClick={openAddModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isAr ? 'تسجيل أول أصل' : 'Register First Asset'}</span>
                </button>
              )}
            </div>
          ) : (
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 bg-slate-50/50 dark:bg-slate-800/30">
                  <th className="py-3 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={filteredAssets.length > 0 && filteredAssets.every(a => selectedIds.has(a.id))}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-4 text-start font-semibold whitespace-nowrap">
                    {isAr ? 'رمز الأصل' : 'Code'}
                  </th>
                  <th className="py-3 px-4 text-start font-semibold">
                    {isAr ? 'بيان الأصل وتفاصيله' : 'Asset & Metadata'}
                  </th>
                  <th className="py-3 px-4 text-start font-semibold whitespace-nowrap">
                    {isAr ? 'الحساب في شجرة الحسابات' : 'COA Account'}
                  </th>
                  <th className="py-3 px-4 text-start font-semibold whitespace-nowrap">
                    {isAr ? 'تاريخ الشراء' : 'Purchase Date'}
                  </th>
                  <th className="py-3 px-4 text-end font-semibold whitespace-nowrap">
                    {isAr ? 'التكلفة الأصلية' : 'Cost'}
                  </th>
                  <th className="py-3 px-4 text-end font-semibold whitespace-nowrap">
                    {isAr ? 'مجمع الإهلاك' : 'Depreciation'}
                  </th>
                  <th className="py-3 px-4 text-end font-semibold whitespace-nowrap">
                    {isAr ? 'صافي القيمة' : 'Net Book Value'}
                  </th>
                  <th className="py-3 px-4 text-start font-semibold whitespace-nowrap">
                    {isAr ? 'الحالة' : 'Status'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {filteredAssets.map(asset => {
                  const nbv = Math.max(0, asset.purchaseCost - (asset.accumulatedDepreciation || 0));
                  const catLabel = getAssetCategoryLabel(asset.category);
                  const metaItems = [
                    catLabel,
                    asset.serialNumber ? `${isAr ? 'ر.ت' : 'S/N'}: ${asset.serialNumber}` : '',
                    asset.location || '',
                    asset.custodianName ? `${isAr ? 'العهدة' : 'Custodian'}: ${asset.custodianName}` : ''
                  ].filter(Boolean);
                  const isSelected = selectedIds.has(asset.id);

                  return (
                    <tr
                      key={asset.id}
                      onClick={() => openEditModal(asset)}
                      className={`cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors ${
                        isSelected ? 'bg-indigo-50/40 dark:bg-indigo-950/25' : ''
                      }`}
                    >
                      <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(asset.id)}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                        {asset.assetCode}
                      </td>
                      <td className="py-3 px-4 min-w-[230px]">
                        <div className="font-bold text-slate-900 dark:text-white text-start">
                          {asset.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-1.5">
                          {metaItems.map((m, idx) => (
                            <React.Fragment key={idx}>
                              {idx > 0 && <span aria-hidden="true">·</span>}
                              <span>{m}</span>
                            </React.Fragment>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {getAccountDisplay(asset.accountId)}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {asset.purchaseDate}
                      </td>
                      <td className="py-3 px-4 text-end font-mono tabular-nums font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        {formatCurrency(asset.purchaseCost)}
                      </td>
                      <td className="py-3 px-4 text-end font-mono tabular-nums text-amber-700 dark:text-amber-400 whitespace-nowrap">
                        {formatCurrency(asset.accumulatedDepreciation || 0)}
                      </td>
                      <td className="py-3 px-4 text-end font-mono tabular-nums font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                        {formatCurrency(nbv)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">{getStatusDisplay(asset.status)}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-bold">
                  <td colSpan={5} className="py-3 px-4 text-slate-900 dark:text-white">
                    {isAr
                      ? `الإجمالي (${filteredAssets.length} أصل)`
                      : `Total (${filteredAssets.length} assets)`}
                  </td>
                  <td className="py-3 px-4 text-end font-mono tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                    {formatCurrency(filteredTotals.cost)}
                  </td>
                  <td className="py-3 px-4 text-end font-mono tabular-nums text-amber-700 dark:text-amber-400 whitespace-nowrap">
                    {formatCurrency(filteredTotals.dep)}
                  </td>
                  <td className="py-3 px-4 text-end font-mono tabular-nums text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                    {formatCurrency(filteredTotals.nbv)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      </div>

      {/* Add / Edit Asset Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 shrink-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white min-w-0 flex-1">
                {editingAsset
                  ? isAr
                    ? `تعديل بيانات الأصل: ${editingAsset.assetCode}`
                    : `Edit Asset: ${editingAsset.assetCode}`
                  : isAr
                  ? 'تسجيل أصل ثابت جديد وربطه بشجرة الحسابات'
                  : 'Register New Fixed Asset'}
              </h3>
              <div className="flex items-center gap-1.5 shrink-0">
                {editingAsset && (
                  <button
                    type="button"
                    onClick={() => {
                      setModalOpen(false);
                      setConfirmDeleteInInspect(false);
                      setInspectingAsset(editingAsset);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{isAr ? 'عرض التفاصيل' : 'View Details'}</span>
                  </button>
                )}
                {editingAsset && (
                  !confirmDeleteInModal ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteInModal(true)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف الأصل' : 'Delete'}</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteFixedAsset(editingAsset.id);
                          setModalOpen(false);
                          setEditingAsset(null);
                          setConfirmDeleteInModal(false);
                        }}
                        className="px-2.5 py-1 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors whitespace-nowrap"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteInModal(false)}
                        className="px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                      >
                        {isAr ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors shrink-0"
                  aria-label={isAr ? 'إغلاق' : 'Close'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              {formError && (
                <div className="flex items-center gap-2 px-3 py-2 text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3">
                <div className="hidden">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'رمز الأصل' : 'Asset Code'} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    readOnly
                    disabled
                    dir="ltr"
                    value={assetCode}
                    placeholder="AST-001"
                    title={isAr ? 'رمز الأصل ثابت ولا يمكن تعديله' : 'Asset code is fixed and cannot be modified'}
                    className={`w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all ${
                      isAr ? 'text-right' : 'text-left'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'اسم الأصل / البيان' : 'Asset Name'} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder={isAr ? 'مثال: سيارة توزيع تويوتا هايلكس 2026' : 'e.g. Delivery Vehicle'}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الحساب المرتبط في شجرة الحسابات' : 'Linked COA Account'}{' '}
                    <span className="text-rose-500">*</span>
                  </label>
                  <SelectOrAdd
                    entityType="account"
                    defaultAccountRootType="Asset"
                    required
                    value={accountId}
                    onChange={setAccountId}
                    placeholder={isAr ? 'اختر حساب الأصل أو أنشئ حساباً جديداً...' : 'Select or add asset account...'}
                    options={assetLedgerAccounts.map(acc => ({
                      value: acc.id,
                      label: `${acc.code} - ${isAr ? acc.nameAr : acc.nameEn || acc.nameAr}`
                    }))}
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'تصنيف الأصل' : 'Asset Category'}
                  </label>
                  <SelectOrAdd
                    entityType="asset_category"
                    value={category}
                    onChange={val => {
                      setCategory(val as AssetCategory);
                      const picked = assetCategories.find(c => c.id === val);
                      if (!editingAsset && picked?.defaultUsefulLifeYears && !usefulLifeInput.trim()) {
                        setUsefulLifeInput(String(picked.defaultUsefulLifeYears));
                      }
                    }}
                    onCreated={(created: AssetCategoryMaster) => {
                      if (!editingAsset && created?.defaultUsefulLifeYears && !usefulLifeInput.trim()) {
                        setUsefulLifeInput(String(created.defaultUsefulLifeYears));
                      }
                    }}
                    placeholder={isAr ? 'اختر تصنيف الأصل أو أضف تصنيفاً جديداً...' : 'Select or add asset category...'}
                    fallbackDisplay={category ? getAssetCategoryLabel(category) : ''}
                    options={assetCategories
                      .filter(c => c.isActive || c.id === category)
                      .map(cat => ({
                        value: cat.id,
                        label: isAr ? cat.nameAr : cat.nameEn || cat.nameAr
                      }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'قيمة / تكلفة الأصل' : 'Purchase Cost'} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    required
                    value={purchaseCostInput}
                    onChange={e => setPurchaseCostInput(sanitizeDecimalInput(e.target.value))}
                    placeholder="0.00"
                    className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold tabular-nums text-slate-900 dark:text-white ${
                      isAr ? 'text-right' : 'text-left'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'مجمع الإهلاك المتراكم' : 'Accumulated Depreciation'}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    value={depreciationInput}
                    onChange={e => setDepreciationInput(sanitizeDecimalInput(e.target.value))}
                    placeholder="0"
                    className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono tabular-nums text-slate-900 dark:text-white ${
                      isAr ? 'text-right' : 'text-left'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'تاريخ الشراء / الاقتناء' : 'Purchase Date'} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={purchaseDate}
                    onChange={e => setPurchaseDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الحالة' : 'Status'}
                  </label>
                  <select
                    value={status}
                    onChange={e => setStatus(e.target.value as AssetStatus)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    {(Object.keys(ASSET_STATUS_LABELS) as AssetStatus[]).map(st => (
                      <option key={st} value={st}>
                        {isAr ? ASSET_STATUS_LABELS[st].ar : ASSET_STATUS_LABELS[st].en}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'العمر الإنتاجي (سنوات)' : 'Useful Life (Years)'}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    value={usefulLifeInput}
                    onChange={e => setUsefulLifeInput(sanitizeDecimalInput(e.target.value))}
                    placeholder={isAr ? 'مثال: 5' : 'e.g. 5'}
                    className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono tabular-nums text-slate-900 dark:text-white ${
                      isAr ? 'text-right' : 'text-left'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'القيمة التخريدية المتوقعة' : 'Salvage Value'}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    value={salvageInput}
                    onChange={e => setSalvageInput(sanitizeDecimalInput(e.target.value))}
                    placeholder="0"
                    className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono tabular-nums text-slate-900 dark:text-white ${
                      isAr ? 'text-right' : 'text-left'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الرقم التسلسلي / رقم اللوحة' : 'Serial / Plate Number'}
                  </label>
                  <input
                    type="text"
                    value={serialNumber}
                    onChange={e => setSerialNumber(e.target.value)}
                    placeholder={isAr ? 'اختياري' : 'Optional'}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الموقع / الفرع' : 'Location'}
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={e => setLocation(e.target.value)}
                    placeholder={isAr ? 'مثال: المقر الرئيسي - الدور الثاني' : 'e.g. Headquarters'}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'المسؤول / العهدة' : 'Custodian / Assigned To'}
                  </label>
                  <input
                    type="text"
                    list="asset-custodian-suggestions"
                    value={custodianName}
                    onChange={e => setCustodianName(e.target.value)}
                    placeholder={isAr ? 'اسم الموظف أو القسم المسؤول' : 'Employee or department'}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                  <datalist id="asset-custodian-suggestions">
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.name} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'مركز التكلفة' : 'Cost Center'}
                  </label>
                  <SelectOrAdd
                    entityType="cost_center"
                    value={costCenterId}
                    onChange={setCostCenterId}
                    placeholder={isAr ? 'اختر مركز التكلفة (اختياري)...' : 'Select cost center...'}
                    options={activeCostCenters.map(cc => ({
                      value: cc.id,
                      label: `${cc.code} - ${isAr ? cc.nameAr : cc.nameEn || cc.nameAr}`
                    }))}
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'ملاحظات وتفاصيل إضافية' : 'Notes & Specifications'}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder={isAr ? 'المواصفات الفنية، الضمان، المورد أو تفاصيل الصيانة...' : 'Specifications, warranty, etc.'}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              {!editingAsset && (
                <label className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncAccountBalance}
                    onChange={e => setSyncAccountBalance(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                      {isAr
                        ? 'إضافة قيمة الأصل إلى رصيد الحساب المرتبط في شجرة الحسابات'
                        : 'Add asset purchase cost to linked COA account balance'}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isAr
                        ? 'فعّل هذا الخيار إذا لم تكن قد سجلت قيمة الأصل مسبقاً كرصيد افتتاحي أو بقيد يومية في الدليل.'
                        : 'Enable only if this asset is not already reflected in the account opening balance or journal entries.'}
                    </span>
                  </div>
                </label>
              )}

              <AttachmentsField
                attachments={attachments}
                onChange={setAttachments}
                compact
              />

              {saveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{saveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
                >
                  {editingAsset ? (isAr ? 'حفظ التعديلات' : 'Save Changes') : isAr ? 'حفظ الأصل' : 'Save Asset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inspect Asset Details Modal */}
      {inspectingAsset && (() => {
        const nbv = Math.max(0, inspectingAsset.purchaseCost - (inspectingAsset.accumulatedDepreciation || 0));
        const depreciableBase = Math.max(0, inspectingAsset.purchaseCost - (inspectingAsset.salvageValue || 0));
        const annualDep =
          inspectingAsset.usefulLifeYears && inspectingAsset.usefulLifeYears > 0
            ? depreciableBase / inspectingAsset.usefulLifeYears
            : null;
        const linkedCC = costCenters.find(c => c.id === inspectingAsset.costCenterId);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
            <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-slate-100 dark:border-slate-800">
                <div className="min-w-0 flex-1">
                  <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    {inspectingAsset.assetCode}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                    {inspectingAsset.name}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const target = inspectingAsset;
                      setInspectingAsset(null);
                      setConfirmDeleteInInspect(false);
                      openEditModal(target);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-lg transition-colors whitespace-nowrap"
                  >
                    {isAr ? 'تعديل الأصل' : 'Edit Asset'}
                  </button>
                  {!confirmDeleteInInspect ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteInInspect(true)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف الأصل' : 'Delete'}</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteFixedAsset(inspectingAsset.id);
                          setInspectingAsset(null);
                          setConfirmDeleteInInspect(false);
                        }}
                        className="px-2.5 py-1 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors whitespace-nowrap"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteInInspect(false)}
                        className="px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                      >
                        {isAr ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setInspectingAsset(null);
                      setConfirmDeleteInInspect(false);
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-4 text-xs">
                <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800">
                  <div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      {isAr ? 'التكلفة الأصلية' : 'Original Cost'}
                    </span>
                    <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1 block">
                      {formatCurrency(inspectingAsset.purchaseCost)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      {isAr ? 'مجمع الإهلاك' : 'Depreciation'}
                    </span>
                    <span className="font-mono tabular-nums font-bold text-amber-700 dark:text-amber-400 mt-1 block">
                      {formatCurrency(inspectingAsset.accumulatedDepreciation || 0)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      {isAr ? 'صافي القيمة الدفترية' : 'Net Book Value'}
                    </span>
                    <span className="font-mono tabular-nums font-black text-indigo-600 dark:text-indigo-400 mt-1 block">
                      {formatCurrency(nbv)}
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  <div className="py-2 flex justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400">{isAr ? 'الحساب في شجرة الحسابات' : 'COA Account'}</span>
                    <span className="font-semibold text-slate-900 dark:text-white text-end">
                      {getAccountDisplay(inspectingAsset.accountId)}
                    </span>
                  </div>
                  <div className="py-2 flex justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400">{isAr ? 'التصنيف' : 'Category'}</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {getAssetCategoryLabel(inspectingAsset.category)}
                    </span>
                  </div>
                  <div className="py-2 flex justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400">{isAr ? 'تاريخ الشراء' : 'Purchase Date'}</span>
                    <span className="font-mono tabular-nums text-slate-900 dark:text-white">{inspectingAsset.purchaseDate}</span>
                  </div>
                  <div className="py-2 flex justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400">{isAr ? 'الحالة' : 'Status'}</span>
                    {getStatusDisplay(inspectingAsset.status)}
                  </div>
                  {inspectingAsset.serialNumber && (
                    <div className="py-2 flex justify-between gap-4">
                      <span className="text-slate-500 dark:text-slate-400">{isAr ? 'الرقم التسلسلي' : 'Serial #'}</span>
                      <span className="font-mono text-slate-900 dark:text-white">{inspectingAsset.serialNumber}</span>
                    </div>
                  )}
                  {inspectingAsset.location && (
                    <div className="py-2 flex justify-between gap-4">
                      <span className="text-slate-500 dark:text-slate-400">{isAr ? 'الموقع' : 'Location'}</span>
                      <span className="text-slate-900 dark:text-white">{inspectingAsset.location}</span>
                    </div>
                  )}
                  {inspectingAsset.custodianName && (
                    <div className="py-2 flex justify-between gap-4">
                      <span className="text-slate-500 dark:text-slate-400">{isAr ? 'المسؤول / العهدة' : 'Custodian'}</span>
                      <span className="text-slate-900 dark:text-white">{inspectingAsset.custodianName}</span>
                    </div>
                  )}
                  {linkedCC && (
                    <div className="py-2 flex justify-between gap-4">
                      <span className="text-slate-500 dark:text-slate-400">{isAr ? 'مركز التكلفة' : 'Cost Center'}</span>
                      <span className="text-slate-900 dark:text-white">
                        {linkedCC.code} - {isAr ? linkedCC.nameAr : linkedCC.nameEn || linkedCC.nameAr}
                      </span>
                    </div>
                  )}
                  {annualDep !== null && (
                    <div className="py-2 flex justify-between gap-4">
                      <span className="text-slate-500 dark:text-slate-400">
                        {isAr ? `الإهلاك السنوي التقديري (${inspectingAsset.usefulLifeYears} سنوات)` : 'Est. Annual Depreciation'}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(Math.round(annualDep * 100) / 100)}
                      </span>
                    </div>
                  )}
                  {inspectingAsset.notes && (
                    <div className="py-2.5 space-y-1">
                      <span className="text-slate-500 dark:text-slate-400 block">{isAr ? 'الملاحظات' : 'Notes'}</span>
                      <p className="text-slate-800 dark:text-slate-200 leading-relaxed">{inspectingAsset.notes}</p>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setInspectingAsset(null);
                      setConfirmDeleteInInspect(false);
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 rounded-lg transition-colors"
                  >
                    {isAr ? 'إغلاق' : 'Close'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Asset Categories Manager Modal */}
      {catManagerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-xl max-h-[88vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 shrink-0">
              <div className="flex items-center gap-2">
                <Tags className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr ? 'تصنيفات الأصول الثابتة' : 'Fixed Asset Categories'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCatManagerOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
              <form
                onSubmit={e => {
                  e.preventDefault();
                  setCatFormError(null);
                  if (!catNameAr.trim()) {
                    setCatFormError(isAr ? 'يرجى إدخال اسم التصنيف.' : 'Category name is required.');
                    return;
                  }
                  const lifeVal = catUsefulLife.trim() ? parseFloat(catUsefulLife) : undefined;
                  if (editingCat) {
                    updateAssetCategory(editingCat.id, {
                      nameAr: catNameAr.trim(),
                      nameEn: catNameEn.trim() || catNameAr.trim(),
                      defaultUsefulLifeYears: lifeVal && lifeVal > 0 ? lifeVal : undefined
                    });
                    setEditingCat(null);
                  } else {
                    addAssetCategory({
                      code: `ACAT-${String(assetCategories.length + 1).padStart(2, '0')}`,
                      nameAr: catNameAr.trim(),
                      nameEn: catNameEn.trim() || catNameAr.trim(),
                      defaultUsefulLifeYears: lifeVal && lifeVal > 0 ? lifeVal : undefined,
                      isActive: true
                    });
                  }
                  setCatNameAr('');
                  setCatNameEn('');
                  setCatUsefulLife('');
                }}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3"
              >
                <div className="font-bold text-slate-800 dark:text-slate-200">
                  {editingCat
                    ? isAr
                      ? `تعديل التصنيف: ${editingCat.nameAr}`
                      : `Edit Category: ${editingCat.nameEn}`
                    : isAr
                    ? 'إضافة تصنيف أصل جديد'
                    : 'Add New Asset Category'}
                </div>
                {catFormError && (
                  <div className="text-rose-600 dark:text-rose-400 font-semibold">{catFormError}</div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      {isAr ? 'اسم التصنيف *' : 'Name (AR) *'}
                    </label>
                    <input
                      type="text"
                      value={catNameAr}
                      onChange={e => setCatNameAr(e.target.value)}
                      placeholder={isAr ? 'مثال: معدات طبية' : 'Category name'}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      {isAr ? 'الاسم بالإنجليزية' : 'Name (EN)'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={catNameEn}
                      onChange={e => setCatNameEn(e.target.value)}
                      placeholder="Optional"
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      {isAr ? 'العمر الافتراضي (سنة)' : 'Default Life (Yrs)'}
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      dir="ltr"
                      value={catUsefulLife}
                      onChange={e => setCatUsefulLife(sanitizeDecimalInput(e.target.value))}
                      placeholder="5"
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  {editingCat && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCat(null);
                        setCatNameAr('');
                        setCatNameEn('');
                        setCatUsefulLife('');
                      }}
                      className="px-3 py-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 font-medium"
                    >
                      {isAr ? 'إلغاء التعديل' : 'Cancel Edit'}
                    </button>
                  )}
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                  >
                    {editingCat ? (isAr ? 'حفظ التعديل' : 'Save Update') : isAr ? '+ إضافة التصنيف' : '+ Add Category'}
                  </button>
                </div>
              </form>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {assetCategories.map(cat => {
                  const usedCount = fixedAssets.filter(a => a.category === cat.id).length;
                  return (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white truncate">
                          {isAr ? cat.nameAr : cat.nameEn || cat.nameAr}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2">
                          <span className="font-mono">{cat.code}</span>
                          {cat.defaultUsefulLifeYears && (
                            <span>
                              · {isAr ? `${cat.defaultUsefulLifeYears} سنوات` : `${cat.defaultUsefulLifeYears} yrs`}
                            </span>
                          )}
                          <span>
                            · {isAr ? `${usedCount} أصل` : `${usedCount} assets`}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCat(cat);
                            setCatNameAr(cat.nameAr);
                            setCatNameEn(cat.nameEn || '');
                            setCatUsefulLife(cat.defaultUsefulLifeYears ? String(cat.defaultUsefulLifeYears) : '');
                            setConfirmDeleteCatId(null);
                          }}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                        >
                          {isAr ? 'تعديل' : 'Edit'}
                        </button>
                        {usedCount === 0 && (
                          confirmDeleteCatId === cat.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  deleteAssetCategory(cat.id);
                                  setConfirmDeleteCatId(null);
                                }}
                                className="px-2 py-0.5 rounded bg-rose-600 text-white text-[11px] font-semibold"
                              >
                                {isAr ? 'تأكيد' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCatId(null)}
                                className="px-1.5 py-0.5 text-[11px] text-slate-500"
                              >
                                {isAr ? 'إلغاء' : 'Cancel'}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCatId(cat.id)}
                              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              title={isAr ? 'حذف التصنيف' : 'Delete Category'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
