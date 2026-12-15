import React, { useEffect, useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { ItemGroup, ItemUnit, StockBarcodeMethod, StockNumberingSettings } from '../../types/erp';
import { NumericInput } from '../../components/Common/NumericInput';
import {
  buildCode128SvgBars,
  formatNextItemCode,
  generateBarcodeFromSettings,
  resolveStockNumbering
} from '../../utils/barcodeUtils';
import {
  CheckCircle2,
  FolderTree,
  Hash,
  Plus,
  Ruler,
  Save,
  ScanBarcode,
  Search,
  Sparkles,
  Trash2,
  SlidersHorizontal,
  X
} from 'lucide-react';

type SettingsInnerTab = 'groups' | 'units' | 'numbering' | 'valuation';

export const StockSettingsTab: React.FC = () => {
  const {
    itemGroups,
    addItemGroup,
    updateItemGroup,
    deleteItemGroup,
    itemUnits,
    addItemUnit,
    updateItemUnit,
    deleteItemUnit,
    inventory,
    warehouses,
    chartOfAccounts,
    settings,
    updateSettings,
    language
  } = useErp();

  const isAr = language === 'ar';
  const [innerTab, setInnerTab] = useState<SettingsInnerTab>('groups');
  const [search, setSearch] = useState('');

  // Valuation & Stock Policies state
  const [valuationMethod, setValuationMethod] = useState<'Moving Average' | 'FIFO'>(
    settings.stockValuationMethod || 'Moving Average'
  );
  const [stockEntryPrefix, setStockEntryPrefix] = useState(settings.stockEntryPrefix || 'STE-2026-');
  const [defaultWarehouseId, setDefaultWarehouseId] = useState(settings.defaultWarehouseId || '');
  const [defaultInventoryAccountId, setDefaultInventoryAccountId] = useState(
    settings.defaultInventoryAccountId || ''
  );
  const [enablePerpetualInventory, setEnablePerpetualInventory] = useState<boolean>(
    settings.enablePerpetualInventory ?? true
  );
  const [allowNegativeStock, setAllowNegativeStock] = useState<boolean>(
    settings.allowNegativeStock ?? false
  );
  const [valSavedToast, setValSavedToast] = useState(false);

  useEffect(() => {
    setValuationMethod(settings.stockValuationMethod || 'Moving Average');
    setStockEntryPrefix(settings.stockEntryPrefix || 'STE-2026-');
    setDefaultWarehouseId(settings.defaultWarehouseId || '');
    setDefaultInventoryAccountId(settings.defaultInventoryAccountId || '');
    setEnablePerpetualInventory(settings.enablePerpetualInventory ?? true);
    setAllowNegativeStock(settings.allowNegativeStock ?? false);
  }, [
    settings.stockValuationMethod,
    settings.stockEntryPrefix,
    settings.defaultWarehouseId,
    settings.defaultInventoryAccountId,
    settings.enablePerpetualInventory,
    settings.allowNegativeStock
  ]);

  const handleSaveValuation = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      stockValuationMethod: valuationMethod,
      stockEntryPrefix: stockEntryPrefix.trim() || 'STE-2026-',
      defaultWarehouseId: defaultWarehouseId || undefined,
      defaultInventoryAccountId: defaultInventoryAccountId || undefined,
      enablePerpetualInventory,
      allowNegativeStock
    });
    setValSavedToast(true);
    setTimeout(() => setValSavedToast(false), 2600);
  };

  // Unified Item Code & Barcode Numbering Settings state
  const [numCfg, setNumCfg] = useState<StockNumberingSettings>(() =>
    resolveStockNumbering(settings.stockNumbering)
  );
  const [numSavedToast, setNumSavedToast] = useState(false);

  useEffect(() => {
    setNumCfg(resolveStockNumbering(settings.stockNumbering));
  }, [settings.stockNumbering]);

  const previewItemCode = useMemo(
    () =>
      numCfg.itemCodeAutoGenerate
        ? formatNextItemCode(numCfg, inventory.map(i => i.sku))
        : (isAr ? 'إدخال يدوي عند إنشاء الصنف' : 'Manual entry on item'),
    [numCfg, inventory, isAr]
  );

  const previewBarcode = useMemo(() => {
    const sampleCode = numCfg.itemCodeAutoGenerate
      ? formatNextItemCode(numCfg, inventory.map(i => i.sku))
      : `${numCfg.itemCodePrefix || 'ITEM-'}${String(numCfg.itemCodeNextIndex || 1).padStart(numCfg.itemCodeDigits || 4, '0')}`;
    return generateBarcodeFromSettings(
      numCfg,
      sampleCode,
      inventory.map(i => i.barcode || '')
    );
  }, [numCfg, inventory]);

  const previewSvg = useMemo(() => buildCode128SvgBars(previewBarcode || '000000'), [previewBarcode]);

  const handleSaveNumbering = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = resolveStockNumbering(numCfg);
    updateSettings({ stockNumbering: cleaned });
    setNumCfg(cleaned);
    setNumSavedToast(true);
    setTimeout(() => setNumSavedToast(false), 2600);
  };

  // Group Modal State
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<ItemGroup | null>(null);
  const [confirmDeleteGroup, setConfirmDeleteGroup] = useState(false);
  const [grpCode, setGrpCode] = useState('');
  const [grpNameAr, setGrpNameAr] = useState('');
  const [grpNameEn, setGrpNameEn] = useState('');
  const [grpDesc, setGrpDesc] = useState('');
  const [groupSaveNotice, setGroupSaveNotice] = useState<string | null>(null);

  // Unit Modal State
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<ItemUnit | null>(null);
  const [confirmDeleteUnit, setConfirmDeleteUnit] = useState(false);
  const [uomCode, setUomCode] = useState('');
  const [uomNameAr, setUomNameAr] = useState('');
  const [uomNameEn, setUomNameEn] = useState('');
  const [uomSymbol, setUomSymbol] = useState('');
  const [unitSaveNotice, setUnitSaveNotice] = useState<string | null>(null);

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return itemGroups.filter(
      g =>
        !q ||
        g.nameAr.toLowerCase().includes(q) ||
        (g.nameEn || '').toLowerCase().includes(q) ||
        g.code.toLowerCase().includes(q)
    );
  }, [itemGroups, search]);

  const filteredUnits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return itemUnits.filter(
      u =>
        !q ||
        u.nameAr.toLowerCase().includes(q) ||
        (u.nameEn || '').toLowerCase().includes(q) ||
        u.code.toLowerCase().includes(q) ||
        (u.symbol || '').toLowerCase().includes(q)
    );
  }, [itemUnits, search]);

  const openAddGroup = () => {
    setEditingGroup(null);
    setConfirmDeleteGroup(false);
    setGroupSaveNotice(null);
    setGrpCode(`GRP-${String(itemGroups.length + 1).padStart(2, '0')}`);
    setGrpNameAr('');
    setGrpNameEn('');
    setGrpDesc('');
    setIsGroupModalOpen(true);
  };

  const openEditGroup = (group: ItemGroup) => {
    setEditingGroup(group);
    setConfirmDeleteGroup(false);
    setGroupSaveNotice(null);
    setGrpCode(group.code);
    setGrpNameAr(group.nameAr);
    setGrpNameEn(group.nameEn || '');
    setGrpDesc(group.description || '');
    setIsGroupModalOpen(true);
  };

  const handleSaveGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!grpNameAr.trim()) return;
    const payload = {
      code: grpCode.trim() || `GRP-${String(itemGroups.length + 1).padStart(2, '0')}`,
      nameAr: grpNameAr.trim(),
      nameEn: grpNameEn.trim() || grpNameAr.trim(),
      description: grpDesc.trim(),
      isActive: true
    };
    if (editingGroup) {
      updateItemGroup(editingGroup.id, payload);
      setEditingGroup(prev => (prev ? { ...prev, ...payload } : null));
      setGroupSaveNotice(isAr ? 'تم حفظ تعديلات المجموعة بنجاح' : 'Item group updated successfully');
    } else {
      const created = addItemGroup(payload);
      setEditingGroup(created);
      setGrpCode(created.code);
      setGroupSaveNotice(isAr ? 'تم حفظ المجموعة بنجاح' : 'Item group created successfully');
    }
  };

  const openAddUnit = () => {
    setEditingUnit(null);
    setConfirmDeleteUnit(false);
    setUnitSaveNotice(null);
    setUomCode(`UOM-${String(itemUnits.length + 1).padStart(2, '0')}`);
    setUomNameAr('');
    setUomNameEn('');
    setUomSymbol('');
    setIsUnitModalOpen(true);
  };

  const openEditUnit = (unit: ItemUnit) => {
    setEditingUnit(unit);
    setConfirmDeleteUnit(false);
    setUnitSaveNotice(null);
    setUomCode(unit.code);
    setUomNameAr(unit.nameAr);
    setUomNameEn(unit.nameEn || '');
    setUomSymbol(unit.symbol || '');
    setIsUnitModalOpen(true);
  };

  const handleSaveUnit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uomNameAr.trim()) return;
    const payload = {
      code: uomCode.trim() || `UOM-${String(itemUnits.length + 1).padStart(2, '0')}`,
      nameAr: uomNameAr.trim(),
      nameEn: uomNameEn.trim() || uomNameAr.trim(),
      symbol: uomSymbol.trim() || uomNameAr.trim(),
      isActive: true
    };
    if (editingUnit) {
      updateItemUnit(editingUnit.id, payload);
      setEditingUnit(prev => (prev ? { ...prev, ...payload } : null));
      setUnitSaveNotice(isAr ? 'تم حفظ تعديلات وحدة القياس بنجاح' : 'Unit updated successfully');
    } else {
      const created = addItemUnit(payload);
      setEditingUnit(created);
      setUomCode(created.code);
      setUnitSaveNotice(isAr ? 'تم حفظ وحدة القياس بنجاح' : 'Unit created successfully');
    }
  };

  const seedDefaultGroups = () => {
    const existing = new Set(itemGroups.map(g => g.nameAr.trim().toLowerCase()));
    const defaults = [
      { code: 'GRP-01', nameAr: 'منتجات وبضائع', nameEn: 'Products & Goods', description: 'الأصناف والمنتجات المخزنية الجاهزة للبيع' },
      { code: 'GRP-02', nameAr: 'أجهزة ومعدات', nameEn: 'Devices & Equipment', description: 'الأجهزة الإلكترونية والمعدات الفنية' },
      { code: 'GRP-03', nameAr: 'مستلزمات ومواد خام', nameEn: 'Consumables & Raw Materials', description: 'مستلزمات التشغيل والمواد الأولية' },
      { code: 'GRP-04', nameAr: 'خدمات واستشارات', nameEn: 'Services & Consulting', description: 'الخدمات والاستشارات غير المخزنية' }
    ];
    defaults.forEach(d => {
      if (!existing.has(d.nameAr.toLowerCase())) {
        addItemGroup({ ...d, isActive: true });
      }
    });
  };

  const seedDefaultUnits = () => {
    const existing = new Set(itemUnits.map(u => u.nameAr.trim().toLowerCase()));
    const defaults = [
      { code: 'UOM-01', nameAr: 'قطعة', nameEn: 'Piece', symbol: 'قطعة' },
      { code: 'UOM-02', nameAr: 'علبة', nameEn: 'Box', symbol: 'علبة' },
      { code: 'UOM-03', nameAr: 'كرتونة', nameEn: 'Carton', symbol: 'كرتونة' },
      { code: 'UOM-04', nameAr: 'كيلو', nameEn: 'Kilogram', symbol: 'كجم' },
      { code: 'UOM-05', nameAr: 'لتر', nameEn: 'Liter', symbol: 'لتر' },
      { code: 'UOM-06', nameAr: 'متر', nameEn: 'Meter', symbol: 'م' },
      { code: 'UOM-07', nameAr: 'ساعة', nameEn: 'Hour', symbol: 'ساعة' },
      { code: 'UOM-08', nameAr: 'خدمة', nameEn: 'Service', symbol: 'خدمة' }
    ];
    defaults.forEach(d => {
      if (!existing.has(d.nameAr.toLowerCase())) {
        addItemUnit({ ...d, isActive: true });
      }
    });
  };

  return (
    <div className="space-y-4">
      {/* Header & Sub-Tabs inside Stock Settings */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setInnerTab('groups');
              setSearch('');
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              innerTab === 'groups'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FolderTree className="w-4 h-4" />
            <span>{isAr ? 'مجموعات الأصناف' : 'Item Groups'}</span>
            <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono">
              {itemGroups.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setInnerTab('units');
              setSearch('');
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              innerTab === 'units'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Ruler className="w-4 h-4" />
            <span>{isAr ? 'وحدات القياس' : 'Units of Measure'}</span>
            <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono">
              {itemUnits.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setInnerTab('numbering');
              setSearch('');
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              innerTab === 'numbering'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <ScanBarcode className="w-4 h-4" />
            <span>{isAr ? 'إعدادات الكود والباركود' : 'Item Code & Barcode'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setInnerTab('valuation');
              setSearch('');
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              innerTab === 'valuation'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{isAr ? 'السياسات وتقييم المخزون' : 'Valuation & Policies'}</span>
          </button>
        </div>

        {innerTab !== 'numbering' && innerTab !== 'valuation' && (
          <div className="flex flex-wrap items-center gap-2 flex-1 sm:justify-end">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="w-4 h-4 absolute top-2.5 start-3 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={
                  innerTab === 'groups'
                    ? isAr ? 'بحث في مجموعات الأصناف...' : 'Search item groups...'
                    : isAr ? 'بحث في وحدات القياس...' : 'Search units...'
                }
                className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:border-indigo-500"
              />
            </div>

            {innerTab === 'groups' ? (
              <button
                type="button"
                onClick={openAddGroup}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>{isAr ? 'إضافة مجموعة أصناف' : 'Add Item Group'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={openAddUnit}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>{isAr ? 'إضافة وحدة قياس' : 'Add Unit'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* INNER TAB 1: ITEM GROUPS */}
      {innerTab === 'groups' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          {filteredGroups.length === 0 ? (
            <div className="p-10 text-center space-y-3 text-slate-500 dark:text-slate-400">
              <FolderTree className="w-8 h-8 mx-auto opacity-40" />
              <p className="text-xs">
                {isAr
                  ? 'لا توجد مجموعات أصناف مسجلة حالياً. يمكنك إضافة مجموعات أصناف بالعدد الذي تريده.'
                  : 'No item groups found yet.'}
              </p>
              {itemGroups.length === 0 && (
                <button
                  type="button"
                  onClick={seedDefaultGroups}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 rounded-lg hover:bg-indigo-100"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إضافة مجموعات افتراضية شائعة' : 'Load Starter Groups'}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4 text-start font-semibold w-28">{isAr ? 'الكود' : 'Code'}</th>
                    <th className="py-3 px-4 text-start font-semibold">{isAr ? 'اسم المجموعة' : 'Group Name'}</th>
                    <th className="py-3 px-4 text-start font-semibold">{isAr ? 'الاسم بالإنجليزية' : 'English Name'}</th>
                    <th className="py-3 px-4 text-start font-semibold">{isAr ? 'الوصف' : 'Description'}</th>
                    <th className="py-3 px-4 text-center font-semibold w-28">{isAr ? 'الأصناف المرتبطة' : 'Linked Items'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {filteredGroups.map(group => {
                    const linkedCount = inventory.filter(
                      it => it.category === group.nameAr || it.category === group.nameEn
                    ).length;
                    return (
                      <tr
                        key={group.id}
                        onClick={() => openEditGroup(group)}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                          {group.code}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{group.nameAr}</td>
                        <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{group.nameEn || '—'}</td>
                        <td className="py-3 px-4 text-slate-500 dark:text-slate-400 line-clamp-1">
                          {group.description || '—'}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="inline-block px-2 py-0.5 rounded font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {linkedCount}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* INNER TAB 2: UNITS OF MEASURE */}
      {innerTab === 'units' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          {filteredUnits.length === 0 ? (
            <div className="p-10 text-center space-y-3 text-slate-500 dark:text-slate-400">
              <Ruler className="w-8 h-8 mx-auto opacity-40" />
              <p className="text-xs">
                {isAr
                  ? 'لا توجد وحدات قياس مسجلة حالياً. أضف وحدات القياس التي تتعامل بها منشأتك.'
                  : 'No units of measure found yet.'}
              </p>
              {itemUnits.length === 0 && (
                <button
                  type="button"
                  onClick={seedDefaultUnits}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 rounded-lg hover:bg-indigo-100"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إضافة وحدات قياس افتراضية (قطعة، علبة، كرتونة، كيلو...)' : 'Load Starter Units'}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4 text-start font-semibold w-28">{isAr ? 'الكود' : 'Code'}</th>
                    <th className="py-3 px-4 text-start font-semibold">{isAr ? 'وحدة القياس' : 'Unit Name'}</th>
                    <th className="py-3 px-4 text-start font-semibold">{isAr ? 'الاسم بالإنجليزية' : 'English Name'}</th>
                    <th className="py-3 px-4 text-center font-semibold w-28">{isAr ? 'الرمز المختصر' : 'Symbol'}</th>
                    <th className="py-3 px-4 text-center font-semibold w-28">{isAr ? 'الأصناف المرتبطة' : 'Linked Items'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {filteredUnits.map(u => {
                    const linkedCount = inventory.filter(
                      it => it.unit === u.nameAr || it.unit === u.nameEn || it.unit === u.symbol
                    ).length;
                    return (
                      <tr
                        key={u.id}
                        onClick={() => openEditUnit(u)}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                          {u.code}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{u.nameAr}</td>
                        <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{u.nameEn || '—'}</td>
                        <td className="py-3 px-4 text-center">
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-semibold text-slate-700 dark:text-slate-300">
                            {u.symbol || u.nameAr}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="inline-block px-2 py-0.5 rounded font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {linkedCount}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* INNER TAB 3: UNIFIED ITEM CODE & BARCODE SETTINGS */}
      {innerTab === 'numbering' && (
        <form onSubmit={handleSaveNumbering} className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Section 1: Item Code (كود الصنف) Settings */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 shadow-xs">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
                    <Hash className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {isAr ? 'إعدادات كود الصنف' : 'Item Code Settings'}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isAr
                        ? 'اختر بين التوليد التلقائي المتسلسل أو الكتابة اليدوية عند إضافة الصنف.'
                        : 'Choose auto-increment generation or manual entry when creating items.'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs">
                <button
                  type="button"
                  onClick={() => setNumCfg(prev => ({ ...prev, itemCodeAutoGenerate: true }))}
                  className={`py-2 px-3 rounded-lg font-semibold transition-colors ${
                    numCfg.itemCodeAutoGenerate
                      ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {isAr ? 'توليد تلقائي (بالإندكس)' : 'Auto-Generate (Indexed)'}
                </button>
                <button
                  type="button"
                  onClick={() => setNumCfg(prev => ({ ...prev, itemCodeAutoGenerate: false }))}
                  className={`py-2 px-3 rounded-lg font-semibold transition-colors ${
                    !numCfg.itemCodeAutoGenerate
                      ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {isAr ? 'إدخال يدوي (كتابة حرة)' : 'Manual Entry'}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'البادئة (Prefix)' : 'Prefix'}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={numCfg.itemCodePrefix}
                    onChange={e => setNumCfg(prev => ({ ...prev, itemCodePrefix: e.target.value }))}
                    placeholder="ITEM-"
                    className="w-full px-3 py-2 font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'عدد الخانات' : 'Digits'}
                  </label>
                  <NumericInput
                    min={1}
                    max={10}
                    integerOnly
                    value={numCfg.itemCodeDigits}
                    onChange={val => setNumCfg(prev => ({ ...prev, itemCodeDigits: Math.max(1, Math.min(10, val || 4)) }))}
                    className="w-full px-3 py-2 font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الإندكس التالي' : 'Next Index'}
                  </label>
                  <NumericInput
                    min={1}
                    integerOnly
                    value={numCfg.itemCodeNextIndex}
                    onChange={val => setNumCfg(prev => ({ ...prev, itemCodeNextIndex: Math.max(1, val || 1) }))}
                    className="w-full px-3 py-2 font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">
                  {isAr ? 'المعاينة لكود الصنف:' : 'Next Item Code Preview:'}
                </span>
                <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400" dir="ltr">
                  {previewItemCode}
                </span>
              </div>
            </div>

            {/* Section 2: Barcode Settings (إعدادات الباركود) */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 shadow-xs">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
                    <ScanBarcode className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {isAr ? 'إعدادات توليد الباركود' : 'Barcode Generation Settings'}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isAr
                        ? 'عند التفعيل يتم التوليد حسب الإندكس والطريقة المختارة؛ وعند الإيقاف يأخذ الباركود كود الصنف تلقائياً.'
                        : 'When enabled, generates barcode per method & index; when disabled, defaults to Item Code.'}
                    </p>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 cursor-pointer shrink-0 pt-1">
                  <input
                    type="checkbox"
                    checked={numCfg.barcodeEnabled}
                    onChange={e => setNumCfg(prev => ({ ...prev, barcodeEnabled: e.target.checked }))}
                    className="w-4 h-4 rounded text-indigo-600"
                  />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {isAr ? 'تفعيل التوليد' : 'Enable'}
                  </span>
                </label>
              </div>

              {!numCfg.barcodeEnabled ? (
                <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                  {isAr
                    ? 'إعدادات توليد الباركود غير مفعلة حالياً — سيعتمد النظام تلقائياً على «كود الصنف» كقيمة للباركود عند إضافة أي صنف جديد.'
                    : 'Barcode rule is currently disabled — new items will automatically use their Item Code as the barcode.'}
                </div>
              ) : (
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'طريقة توليد الباركود' : 'Generation Method'}
                    </label>
                    <select
                      value={numCfg.barcodeMethod}
                      onChange={e => setNumCfg(prev => ({ ...prev, barcodeMethod: e.target.value as StockBarcodeMethod }))}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    >
                      <option value="ean13_index">
                        {isAr ? 'EAN-13 تسلسلي (بادئة + إندكس + رقم تحقق)' : 'Sequential EAN-13 (Prefix + Index + Checksum)'}
                      </option>
                      <option value="prefix_index">
                        {isAr ? 'بادئة + رقم تسلسلي بالإندكس' : 'Prefix + Padded Index'}
                      </option>
                      <option value="ean13_random">
                        {isAr ? 'EAN-13 عشوائي بالبادئة' : 'Random EAN-13 with Prefix'}
                      </option>
                      <option value="item_code">
                        {isAr ? 'استخدام كود الصنف نفسه' : 'Same as Item Code'}
                      </option>
                    </select>
                  </div>

                  {numCfg.barcodeMethod !== 'item_code' && (
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'بادئة الباركود' : 'Barcode Prefix'}
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={numCfg.barcodePrefix}
                          onChange={e => setNumCfg(prev => ({ ...prev, barcodePrefix: e.target.value }))}
                          placeholder="628"
                          className="w-full px-3 py-2 font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                      {numCfg.barcodeMethod !== 'ean13_random' && (
                        <>
                          <div>
                            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                              {isAr ? 'طول التسلسل' : 'Digits'}
                            </label>
                            <NumericInput
                              min={2}
                              max={12}
                              integerOnly
                              value={numCfg.barcodeDigits}
                              onChange={val => setNumCfg(prev => ({ ...prev, barcodeDigits: Math.max(2, Math.min(12, val || 6)) }))}
                              className="w-full px-3 py-2 font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                              {isAr ? 'الإندكس التالي' : 'Next Index'}
                            </label>
                            <NumericInput
                              min={1}
                              integerOnly
                              value={numCfg.barcodeNextIndex}
                              onChange={val => setNumCfg(prev => ({ ...prev, barcodeNextIndex: Math.max(1, val || 1) }))}
                              className="w-full px-3 py-2 font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                            />
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Live Visual Preview of Next Barcode */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-xs">
                  <span className="text-slate-500 dark:text-slate-400 block">
                    {isAr ? 'معاينة الباركود الناتج:' : 'Barcode Preview:'}
                  </span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white" dir="ltr">
                    {previewBarcode || '—'}
                  </span>
                </div>
                <div className="bg-white px-3 py-1.5 rounded-lg border border-slate-200">
                  <svg
                    viewBox={`0 0 ${previewSvg.totalWidth} 34`}
                    className="w-36 h-8"
                    preserveAspectRatio="none"
                  >
                    <rect x={0} y={0} width={previewSvg.totalWidth} height={34} fill="#ffffff" />
                    {previewSvg.bars.map((b, i) => (
                      <rect key={i} x={b.x} y={2} width={b.width} height={30} fill="#0f172a" />
                    ))}
                  </svg>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-3">
            {numSavedToast && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                <span>{isAr ? 'تم حفظ إعدادات الكود والباركود بنجاح' : 'Settings saved successfully'}</span>
              </span>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>{isAr ? 'حفظ الإعدادات' : 'Save Settings'}</span>
            </button>
          </div>
        </form>
      )}

      {/* INNER TAB 4: STOCK VALUATION & POLICIES */}
      {innerTab === 'valuation' && (
        <form onSubmit={handleSaveValuation} className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
                  <span>{isAr ? 'سياسات المخزون وطريقة التقييم' : 'Stock Policies & Valuation Method'}</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {isAr
                    ? 'تحديد طريقة احتساب تكلفة المخزون، المستودع الافتراضي، تسلسل أذون الحركة، وسياسة الرصيد السالب والجرد المستمر.'
                    : 'Configure stock costing method, default warehouse, stock entry numbering, and perpetual inventory rules.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAr ? 'طريقة تقييم المخزون' : 'Stock Valuation Method'}
                </label>
                <select
                  value={valuationMethod}
                  onChange={e => setValuationMethod(e.target.value as 'Moving Average' | 'FIFO')}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  <option value="Moving Average">
                    {isAr ? 'المتوسط المرجح المتحرك (Moving Average)' : 'Moving Average'}
                  </option>
                  <option value="FIFO">
                    {isAr ? 'الوارد أولاً صادر أولاً (FIFO)' : 'FIFO (First In First Out)'}
                  </option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAr ? 'بادئة أذون وحركات المخزون' : 'Stock Entry Prefix'}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={stockEntryPrefix}
                  onChange={e => setStockEntryPrefix(e.target.value)}
                  placeholder="STE-2026-"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAr ? 'المستودع الافتراضي للعمليات' : 'Default Operations Warehouse'}
                </label>
                <select
                  value={defaultWarehouseId}
                  onChange={e => setDefaultWarehouseId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  <option value="">{isAr ? '— اختيار تلقائي —' : '— Auto Select —'}</option>
                  {warehouses.map(wh => (
                    <option key={wh.id} value={wh.id}>
                      {wh.code} — {wh.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAr ? 'حساب المخزون الافتراضي' : 'Default Inventory Account'}
                </label>
                <select
                  value={defaultInventoryAccountId}
                  onChange={e => setDefaultInventoryAccountId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  <option value="">{isAr ? '— الافتراضي للشجرة —' : '— Chart Default —'}</option>
                  {chartOfAccounts
                    .filter(a => !a.isGroup && a.rootType === 'Asset')
                    .map(acc => (
                      <option key={acc.id} value={acc.id}>
                        {acc.code} — {isAr ? acc.nameAr : acc.nameEn || acc.nameAr}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enablePerpetualInventory}
                  onChange={e => setEnablePerpetualInventory(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <div>
                  <span className="block text-xs font-bold text-slate-900 dark:text-white">
                    {isAr ? 'تفعيل الجرد المستمر (ربط المخزون بالقيود المحاسبية)' : 'Enable Perpetual Inventory'}
                  </span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {isAr
                      ? 'إنشاء قيود محاسبية تلقائية عند حركات الاستلام والصرف والفواتير.'
                      : 'Automatically generate accounting GL entries for stock movements and invoices.'}
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowNegativeStock}
                  onChange={e => setAllowNegativeStock(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <div>
                  <span className="block text-xs font-bold text-slate-900 dark:text-white">
                    {isAr ? 'السماح بالصرف والبيع بالرصيد السالب' : 'Allow Negative Stock'}
                  </span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {isAr
                      ? 'تخطي قيود منع الصرف عند عدم توفر رصيد كافٍ في المستودع.'
                      : 'Allow stock issue/sale transactions even when warehouse balance is zero.'}
                  </span>
                </div>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-3">
            {valSavedToast && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                <span>{isAr ? 'تم حفظ سياسات وتقييم المخزون بنجاح' : 'Stock policies saved successfully'}</span>
              </span>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>{isAr ? 'حفظ الإعدادات' : 'Save Settings'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Modal: Add / Edit Item Group */}
      {isGroupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingGroup
                  ? isAr ? 'تعديل مجموعة الصنف' : 'Edit Item Group'
                  : isAr ? 'إضافة مجموعة أصناف جديدة' : 'Add New Item Group'}
              </h3>
              <div className="flex items-center gap-1.5 shrink-0">
                {editingGroup && (
                  confirmDeleteGroup ? (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800">
                      <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                        {isAr ? 'تأكيد؟' : 'Confirm?'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          deleteItemGroup(editingGroup.id);
                          setIsGroupModalOpen(false);
                        }}
                        className="px-2 py-0.5 rounded bg-rose-600 text-white text-[11px] font-semibold"
                      >
                        {isAr ? 'حذف' : 'Yes'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteGroup(false)}
                        className="px-1.5 py-0.5 text-slate-500 text-[11px]"
                      >
                        {isAr ? 'إلغاء' : 'No'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteGroup(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setIsGroupModalOpen(false)}
                  className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveGroup} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-1 gap-3">
                <div className="hidden">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الكود' : 'Code'}
                  </label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={grpCode}
                    title={isAr ? 'كود المجموعة ثابت ولا يمكن تعديله' : 'Group code is fixed and cannot be modified'}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'اسم المجموعة' : 'Group Name'} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={grpNameAr}
                    onChange={e => setGrpNameAr(e.target.value)}
                    placeholder={isAr ? 'مثال: إلكترونيات، أدوية، مواد غذائية...' : 'e.g. Electronics'}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'الاسم بالإنجليزية (اختياري)' : 'English Name (Optional)'}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={grpNameEn}
                  onChange={e => setGrpNameEn(e.target.value)}
                  placeholder="Optional English Name"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'الوصف' : 'Description'}
                </label>
                <textarea
                  rows={2}
                  value={grpDesc}
                  onChange={e => setGrpDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              {groupSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{groupSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsGroupModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
                >
                  {isAr ? 'حفظ' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add / Edit Unit of Measure */}
      {isUnitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingUnit
                  ? isAr ? 'تعديل وحدة القياس' : 'Edit Unit of Measure'
                  : isAr ? 'إضافة وحدة قياس جديدة' : 'Add New Unit of Measure'}
              </h3>
              <div className="flex items-center gap-1.5 shrink-0">
                {editingUnit && (
                  confirmDeleteUnit ? (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800">
                      <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                        {isAr ? 'تأكيد؟' : 'Confirm?'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          deleteItemUnit(editingUnit.id);
                          setIsUnitModalOpen(false);
                        }}
                        className="px-2 py-0.5 rounded bg-rose-600 text-white text-[11px] font-semibold"
                      >
                        {isAr ? 'حذف' : 'Yes'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteUnit(false)}
                        className="px-1.5 py-0.5 text-slate-500 text-[11px]"
                      >
                        {isAr ? 'إلغاء' : 'No'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteUnit(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setIsUnitModalOpen(false)}
                  className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveUnit} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-1 gap-3">
                <div className="hidden">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الكود' : 'Code'}
                  </label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={uomCode}
                    title={isAr ? 'كود وحدة القياس ثابت ولا يمكن تعديله' : 'Unit code is fixed and cannot be modified'}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'اسم الوحدة' : 'Unit Name'} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={uomNameAr}
                    onChange={e => setUomNameAr(e.target.value)}
                    placeholder={isAr ? 'مثال: قطعة، علبة، كرتونة، كيلو، طن...' : 'e.g. Piece, Box, Kg'}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الاسم بالإنجليزية' : 'English Name'}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={uomNameEn}
                    onChange={e => setUomNameEn(e.target.value)}
                    placeholder="e.g. Piece"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الرمز المختصر' : 'Symbol'}
                  </label>
                  <input
                    type="text"
                    value={uomSymbol}
                    onChange={e => setUomSymbol(e.target.value)}
                    placeholder={isAr ? 'مثال: كجم، م، قطعة' : 'pcs, kg'}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {unitSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{unitSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsUnitModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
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
