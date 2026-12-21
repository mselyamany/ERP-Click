import React, { useMemo, useRef, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { InventoryItem, ItemType } from '../../types/erp';
import {
  Package,
  Plus,
  Search,
  Trash2,
  Boxes,
  X,
  LayoutGrid,
  List,
  ScanBarcode,
  Printer,
  ImagePlus,
  Wand2,
  BookOpen,
  Tags,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { SelectionExportBar } from '../Common/SelectionExportBar';
import { SelectOrAdd } from '../Common/SelectOrAdd';
import { NumericInput } from '../Common/NumericInput';
import { BarcodePrintModal } from './BarcodePrintModal';
import {
  CustomFieldsSection,
  buildCustomFieldInitialValues,
  validateRequiredCustomFields
} from '../Common/CustomFieldsSection';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';
import {
  advanceStockNumberingOnCreate,
  formatNextItemCode,
  generateBarcodeFromSettings,
  resolveStockNumbering
} from '../../utils/barcodeUtils';
import { processItemImageFile } from '../../utils/fileUtils';

export const InventoryList: React.FC = () => {
  const {
    inventory,
    warehouses,
    itemGroups,
    itemUnits,
    chartOfAccounts,
    getDefaultItemAccounts,
    priceLists,
    itemPrices,
    addInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    formatCurrency,
    settings,
    systemSettings,
    updateSettings,
    getDocTypeConfig,
    evaluateBuildRules,
    language
  } = useErp();

  const isAr = language === 'ar';
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ItemType>('all');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>(
    systemSettings?.defaultListView === 'cards' ? 'cards' : 'table'
  );
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState(false);
  const [barcodePrintItem, setBarcodePrintItem] = useState<InventoryItem | null>(null);

  // Form states
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [barcodeTouched, setBarcodeTouched] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<ItemType>('product');
  const [category, setCategory] = useState('');
  const [unit, setUnit] = useState('قطعة');
  const [salePrice, setSalePrice] = useState(0);
  const [costPrice, setCostPrice] = useState(0);
  const [stockQuantity, setStockQuantity] = useState(0);
  const [minStockAlert, setMinStockAlert] = useState(0);
  const [warehouseId, setWarehouseId] = useState(
    warehouses.find(w => w.isDefault)?.id || warehouses[0]?.id || 'wh-main'
  );
  const [incomeAccountId, setIncomeAccountId] = useState('');
  const [expenseAccountId, setExpenseAccountId] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageError, setImageError] = useState('');
  const [description, setDescription] = useState('');
  const [customFields, setCustomFields] = useState<Record<string, string | number | boolean>>({});
  const [formError, setFormError] = useState('');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const itemDocCfg = getDocTypeConfig('item');
  const stdOv = (key: string) => itemDocCfg.standardOverrides?.[key] || {};
  const listCustomFields = itemDocCfg.customFields.filter(f => f.showInList);

  const incomeAccountOptions = useMemo(
    () =>
      chartOfAccounts
        .filter(a => !a.isGroup && a.rootType === 'Income')
        .map(a => ({
          value: a.id,
          label: `${a.code} — ${isAr ? a.nameAr : a.nameEn || a.nameAr}`
        })),
    [chartOfAccounts, isAr]
  );

  const expenseAccountOptions = useMemo(
    () =>
      chartOfAccounts
        .filter(a => !a.isGroup && a.rootType === 'Expense')
        .map(a => ({
          value: a.id,
          label: `${a.code} — ${isAr ? a.nameAr : a.nameEn || a.nameAr}`
        })),
    [chartOfAccounts, isAr]
  );

  const editingItemPrices = useMemo(() => {
    if (!editingItem) return [];
    return itemPrices
      .filter(ip => ip.itemId === editingItem.id)
      .map(ip => {
        const pl = priceLists.find(p => p.id === ip.priceListId);
        return {
          ...ip,
          listName: pl ? (isAr ? pl.name : pl.nameEn || pl.name) : ip.priceListId,
          listType: pl?.type || ip.type
        };
      });
  }, [editingItem, itemPrices, priceLists, isAr]);

  const stockNumCfg = useMemo(
    () => resolveStockNumbering(settings.stockNumbering),
    [settings.stockNumbering]
  );

  const itemGroupOptions = useMemo(() => {
    const opts = itemGroups
      .filter(g => g.isActive)
      .map(g => ({
        value: g.nameAr,
        label: isAr ? g.nameAr : g.nameEn || g.nameAr
      }));
    if (category && !opts.some(o => o.value === category)) {
      opts.unshift({ value: category, label: category });
    }
    return opts;
  }, [itemGroups, category, isAr]);

  const itemUnitOptions = useMemo(() => {
    const opts = itemUnits
      .filter(u => u.isActive)
      .map(u => ({
        value: u.nameAr,
        label: isAr ? u.nameAr : u.nameEn || u.nameAr
      }));
    if (unit && !opts.some(o => o.value === unit)) {
      opts.unshift({ value: unit, label: unit });
    }
    return opts;
  }, [itemUnits, unit, isAr]);

  const openAddModal = () => {
    setEditingItem(null);
    setConfirmDeleteItem(false);
    setImageError('');
    setFormError('');
    setSaveNotice(null);
    setBarcodeTouched(false);

    const ov = itemDocCfg.standardOverrides || {};
    const existingSkus = inventory.map(i => i.sku);
    const existingBarcodes = inventory.map(i => i.barcode || '');
    const initialSku = stockNumCfg.itemCodeAutoGenerate
      ? formatNextItemCode(stockNumCfg, existingSkus)
      : '';
    const initialBarcode = generateBarcodeFromSettings(
      stockNumCfg,
      initialSku,
      existingBarcodes
    );

    setSku(initialSku);
    setBarcode(initialBarcode);
    setName('');
    setType(
      ov.type?.defaultValue === 'service'
        ? 'service'
        : ov.type?.defaultValue === 'raw_material'
        ? 'raw_material'
        : 'product'
    );
    setCategory(itemGroups[0]?.nameAr || (isAr ? 'منتجات وبضائع' : 'Products & Goods'));
    setUnit(String(ov.unit?.defaultValue || '') || itemUnits[0]?.nameAr || (isAr ? 'قطعة' : 'Piece'));
    setSalePrice(
      ov.salePrice?.defaultValue !== undefined && ov.salePrice.defaultValue !== ''
        ? Math.max(0, Number(ov.salePrice.defaultValue) || 0)
        : 0
    );
    setCostPrice(
      ov.costPrice?.defaultValue !== undefined && ov.costPrice.defaultValue !== ''
        ? Math.max(0, Number(ov.costPrice.defaultValue) || 0)
        : 0
    );
    setStockQuantity(0);
    setMinStockAlert(
      ov.minStockAlert?.defaultValue !== undefined && ov.minStockAlert.defaultValue !== ''
        ? Math.max(0, Number(ov.minStockAlert.defaultValue) || 0)
        : 0
    );
    setWarehouseId(warehouses.find(w => w.isDefault)?.id || warehouses[0]?.id || 'wh-main');
    const defAccs = getDefaultItemAccounts();
    setIncomeAccountId(defAccs.incomeAccountId);
    setExpenseAccountId(defAccs.expenseAccountId);
    setImageUrl('');
    setDescription('');
    setCustomFields(buildCustomFieldInitialValues(itemDocCfg.customFields));
    setIsModalOpen(true);
  };

  const openEditModal = (item: InventoryItem) => {
    setEditingItem(item);
    setConfirmDeleteItem(false);
    setImageError('');
    setFormError('');
    setSaveNotice(null);
    setBarcodeTouched(true);
    setSku(item.sku);
    setBarcode(item.barcode || '');
    setName(item.name);
    setType(item.type);
    setCategory(item.category);
    setUnit(item.unit);
    setSalePrice(item.salePrice);
    setCostPrice(item.costPrice);
    setStockQuantity(item.stockQuantity);
    setMinStockAlert(item.minStockAlert ?? 0);
    setWarehouseId(item.warehouseId || warehouses.find(w => w.isDefault)?.id || warehouses[0]?.id || 'wh-main');
    const defAccs = getDefaultItemAccounts();
    setIncomeAccountId(item.incomeAccountId || defAccs.incomeAccountId);
    setExpenseAccountId(item.expenseAccountId || defAccs.expenseAccountId);
    setImageUrl(item.imageUrl || '');
    setDescription(item.description || '');
    setCustomFields(buildCustomFieldInitialValues(itemDocCfg.customFields, item.customFields));
    setIsModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageError('');
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await processItemImageFile(file, isAr);
    if (res.error) {
      setImageError(res.error);
    } else if (res.dataUrl) {
      setImageUrl(res.dataUrl);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSkuChange = (nextSku: string) => {
    setSku(nextSku);
    if (!editingItem && !barcodeTouched && (!stockNumCfg.barcodeEnabled || stockNumCfg.barcodeMethod === 'item_code')) {
      setBarcode(nextSku);
    }
  };

  const handleAutoGenerateSku = () => {
    const generated = formatNextItemCode(
      stockNumCfg,
      inventory.filter(i => i.id !== editingItem?.id).map(i => i.sku)
    );
    setSku(generated);
    if (!editingItem && !barcodeTouched && (!stockNumCfg.barcodeEnabled || stockNumCfg.barcodeMethod === 'item_code')) {
      setBarcode(generated);
    }
  };

  const handleAutoGenerateBarcode = () => {
    const existingBarcodes = inventory.filter(i => i.id !== editingItem?.id).map(i => i.barcode || '');
    const generated = generateBarcodeFromSettings(stockNumCfg, sku, existingBarcodes);
    setBarcode(generated);
    setBarcodeTouched(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaveNotice(null);
    if (!name.trim()) return;
    if (stdOv('unit').required && !unit.trim()) {
      setFormError(isAr ? 'وحدة القياس إلزامية حسب تخصيص Build.' : 'Unit of measure is required per Build customization.');
      return;
    }
    if (stdOv('barcode').required && !stdOv('barcode').hidden && !barcode.trim()) {
      setFormError(isAr ? 'الباركود إلزامي حسب تخصيص Build.' : 'Barcode is required per Build customization.');
      return;
    }
    if (stdOv('salePrice').required && !(Number(salePrice) > 0)) {
      setFormError(isAr ? 'سعر البيع يجب أن يكون أكبر من صفر حسب تخصيص Build.' : 'Sale price must be greater than zero per Build customization.');
      return;
    }
    if (stdOv('costPrice').required && !(Number(costPrice) > 0)) {
      setFormError(isAr ? 'سعر التكلفة يجب أن يكون أكبر من صفر حسب تخصيص Build.' : 'Cost price must be greater than zero per Build customization.');
      return;
    }
    const cfError = validateRequiredCustomFields(itemDocCfg.customFields, customFields, isAr);
    if (cfError) {
      setFormError(cfError);
      return;
    }

    const existingSkus = inventory.filter(i => i.id !== editingItem?.id).map(i => i.sku);
    const existingBarcodes = inventory.filter(i => i.id !== editingItem?.id).map(i => i.barcode || '');
    const resolvedSku = sku.trim() || formatNextItemCode(stockNumCfg, existingSkus);
    const resolvedBarcode =
      barcode.trim() ||
      generateBarcodeFromSettings(stockNumCfg, resolvedSku, existingBarcodes) ||
      resolvedSku;

    const cleanSale = Math.max(0, Number(salePrice) || 0);
    const cleanCost = Math.max(0, Number(costPrice) || 0);

    const ruleRes = evaluateBuildRules('before_save', 'item', {
      sku: resolvedSku,
      barcode: resolvedBarcode,
      name: name.trim(),
      type,
      category: category.trim(),
      unit: unit.trim(),
      salePrice: cleanSale,
      costPrice: cleanCost,
      minStockAlert: Math.max(0, Number(minStockAlert) || 0),
      description,
      customFields
    });
    if (ruleRes.blockedError) {
      setFormError(ruleRes.blockedError);
      return;
    }
    const patched = ruleRes.patchedFields || {};
    const stdKeys = new Set(['unit', 'salePrice', 'costPrice', 'minStockAlert', 'description', 'barcode']);
    const cfPatches: Record<string, string | number | boolean> = {};
    Object.entries(patched).forEach(([k, v]) => {
      if (!stdKeys.has(k)) cfPatches[k] = v;
    });
    const mergedCf = { ...customFields, ...cfPatches };

    const defAccs = getDefaultItemAccounts();
    const resolvedIncomeId = incomeAccountId || defAccs.incomeAccountId;
    const resolvedExpenseId = expenseAccountId || defAccs.expenseAccountId;
    const incAcc = chartOfAccounts.find(a => a.id === resolvedIncomeId);
    const expAcc = chartOfAccounts.find(a => a.id === resolvedExpenseId);

    const payload = {
      sku: resolvedSku,
      barcode: (patched.barcode !== undefined ? String(patched.barcode) : resolvedBarcode) || undefined,
      name: name.trim(),
      type,
      category: category.trim() || (isAr ? 'منتجات وبضائع' : 'Products & Goods'),
      unit: (patched.unit !== undefined ? String(patched.unit) : unit.trim()) || (isAr ? 'قطعة' : 'Piece'),
      salePrice: patched.salePrice !== undefined ? Number(patched.salePrice) : cleanSale,
      costPrice: patched.costPrice !== undefined ? Number(patched.costPrice) : cleanCost,
      stockQuantity: Math.max(0, Number(stockQuantity) || 0),
      minStockAlert: patched.minStockAlert !== undefined ? Number(patched.minStockAlert) : Math.max(0, Number(minStockAlert) || 0),
      warehouseId: warehouseId || undefined,
      incomeAccountId: resolvedIncomeId || undefined,
      incomeAccountName: incAcc
        ? `${incAcc.code} - ${isAr ? incAcc.nameAr : incAcc.nameEn || incAcc.nameAr}`
        : defAccs.incomeAccountName || undefined,
      expenseAccountId: resolvedExpenseId || undefined,
      expenseAccountName: expAcc
        ? `${expAcc.code} - ${isAr ? expAcc.nameAr : expAcc.nameEn || expAcc.nameAr}`
        : defAccs.expenseAccountName || undefined,
      imageUrl: imageUrl.trim() || undefined,
      description: patched.description !== undefined ? String(patched.description) : description,
      customFields: Object.keys(mergedCf).length > 0 ? mergedCf : undefined,
      isActive: true
    };

    if (editingItem) {
      updateInventoryItem(editingItem.id, payload);
      setEditingItem(prev => (prev ? { ...prev, ...payload } : null));
      setSaveNotice(isAr ? 'تم حفظ تعديلات الصنف بنجاح' : 'Item changes saved');
    } else {
      const created = addInventoryItem(payload);
      const nextCfg = advanceStockNumberingOnCreate(
        stockNumCfg,
        resolvedSku,
        resolvedBarcode,
        existingSkus,
        existingBarcodes
      );
      updateSettings({ stockNumbering: nextCfg });
      setEditingItem(created);
      setSku(created.sku);
      setBarcode(created.barcode || '');
      setSaveNotice(isAr ? 'تم حفظ الصنف بنجاح' : 'Item created successfully');
    }
  };

  const filteredItems = inventory.filter(item => {
    const q = searchTerm.toLowerCase().trim();
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.sku.toLowerCase().includes(q) ||
      (item.barcode || '').toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);

    if (!matchesSearch) return false;

    if (typeFilter === 'all') return true;
    return item.type === typeFilter;
  });

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const visibleSelectedCount = filteredItems.filter(i => selectedIds.has(i.id)).length;
  const allVisibleSelected = filteredItems.length > 0 && visibleSelectedCount === filteredItems.length;

  const handleToggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredItems.forEach(i => next.delete(i.id));
        return next;
      });
    } else {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredItems.forEach(i => next.add(i.id));
        return next;
      });
    }
  };

  const buildInventoryExport = () => {
    const records = getExportRecords(filteredItems, selectedIds);
    const title = isAr ? 'كتالوج الأصناف' : 'Items Catalog';
    const columns = [
      { header: isAr ? 'كود الصنف' : 'Item Code', key: 'sku' },
      { header: isAr ? 'الباركود' : 'Barcode', key: 'barcode' },
      { header: isAr ? 'الاسم' : 'Name', key: 'name' },
      { header: isAr ? 'نوع الصنف' : 'Type', key: 'typeLabel' },
      { header: isAr ? 'مجموعة الصنف' : 'Item Group', key: 'category' },
      { header: isAr ? 'وحدة القياس' : 'Unit', key: 'unit' },
      { header: isAr ? 'سعر البيع' : 'Sale Price', key: 'salePrice' },
      { header: isAr ? 'سعر التكلفة' : 'Cost Price', key: 'costPrice' }
    ];
    const rows = records.map(item => ({
      sku: item.sku,
      barcode: item.barcode || '—',
      name: item.name,
      typeLabel:
        item.type === 'service'
          ? (isAr ? 'خدمة' : 'Service')
          : item.type === 'raw_material'
          ? (isAr ? 'مادة خام' : 'Raw Material')
          : (isAr ? 'منتج يخزن' : 'Stock Product'),
      category: item.category,
      unit: item.unit,
      salePrice: item.salePrice,
      costPrice: item.costPrice
    }));
    return { title, columns, rows };
  };

  return (
    <div className="space-y-4">
      {/* Top Filter & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute top-2.5 start-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder={isAr ? 'البحث بالاسم أو كود الصنف أو الباركود أو المجموعة...' : 'Search name, item code, barcode, group...'}
            className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:border-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              onClick={() => setTypeFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                typeFilter === 'all'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {isAr ? 'الكل' : 'All'}
            </button>
            <button
              onClick={() => setTypeFilter('product')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                typeFilter === 'product'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {isAr ? 'منتج يخزن' : 'Stock Product'}
            </button>
            <button
              onClick={() => setTypeFilter('raw_material')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                typeFilter === 'raw_material'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {isAr ? 'مادة خام' : 'Raw Material'}
            </button>
            <button
              onClick={() => setTypeFilter('service')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                typeFilter === 'service'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {isAr ? 'خدمة' : 'Service'}
            </button>
          </div>

          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            <button
              onClick={() => setViewMode('table')}
              title={isAr ? 'عرض الجدول' : 'Table View'}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('cards')}
              title={isAr ? 'عرض الكروت' : 'Cards View'}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'cards'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={openAddModal}
            className="flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'إضافة صنف' : 'Add Item'}</span>
          </button>
        </div>
      </div>

      <SelectionExportBar
        totalCount={filteredItems.length}
        selectedCount={visibleSelectedCount}
        onToggleSelectAll={handleToggleSelectAll}
        onClearSelection={() => setSelectedIds(new Set())}
        onExportExcel={() => {
          const { title, columns, rows } = buildInventoryExport();
          exportToExcel({
            fileName: `inventory-${new Date().toISOString().split('T')[0]}`,
            sheetName: title,
            columns,
            rows,
            isAr
          });
        }}
        onExportPdf={() => {
          const { title, columns, rows } = buildInventoryExport();
          triggerPdfExport({
            title,
            companyName: settings.name,
            companyNameEn: settings.nameEn,
            taxNumber: settings.taxNumber,
            isAr,
            columns,
            rows
          });
        }}
        onDeleteSelected={() => {
          const idsToDelete = filteredItems.filter(i => selectedIds.has(i.id)).map(i => i.id);
          if (idsToDelete.length === 0) return;
          idsToDelete.forEach(id => deleteInventoryItem(id));
          setSelectedIds(prev => {
            const next = new Set(prev);
            idsToDelete.forEach(id => next.delete(id));
            return next;
          });
        }}
        isAr={isAr}
      />

      {/* Catalog Table or Cards */}
      {filteredItems.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-400">
          <Boxes className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-xs">{isAr ? 'لا توجد أصناف مطابقة لبحثك' : 'No items match your query'}</p>
        </div>
      ) : viewMode === 'table' ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={handleToggleSelectAll}
                      className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-4 text-start font-semibold">{isAr ? 'كود الصنف والباركود' : 'Code & Barcode'}</th>
                  <th className="py-3 px-4 text-start font-semibold">{isAr ? 'الصنف' : 'Item'}</th>
                  <th className="py-3 px-4 text-start font-semibold">{isAr ? 'النوع والمجموعة' : 'Type & Group'}</th>
                  {listCustomFields.map(cf => (
                    <th key={cf.id} className="py-3 px-4 text-start font-semibold whitespace-nowrap">
                      {isAr ? cf.labelAr : cf.labelEn || cf.labelAr}
                    </th>
                  ))}
                  <th className="py-3 px-4 text-end font-semibold">{isAr ? 'سعر البيع' : 'Sale Price'}</th>
                  <th className="py-3 px-4 text-end font-semibold">{isAr ? 'سعر التكلفة' : 'Cost Price'}</th>
                  <th className="py-3 px-4 text-center font-semibold">{isAr ? 'هامش الربح' : 'Margin'}</th>
                  <th className="py-3 px-3 text-center font-semibold">{isAr ? 'الباركود' : 'Barcode'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredItems.map(item => {
                  const profitMargin =
                    item.salePrice > 0 ? Math.round(((item.salePrice - item.costPrice) / item.salePrice) * 100) : 0;
                  const isSelected = selectedIds.has(item.id);

                  return (
                    <tr
                      key={item.id}
                      onClick={() => openEditModal(item)}
                      className={`transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-50/40 dark:bg-indigo-950/20'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                      }`}
                    >
                      <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(item.id)}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono font-semibold text-slate-700 dark:text-slate-300 block">
                          {item.sku}
                        </span>
                        {item.barcode && (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400" dir="ltr">
                            <ScanBarcode className="w-3 h-3 text-indigo-400" />
                            {item.barcode}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0 bg-white"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 shrink-0">
                              <Package className="w-4 h-4" />
                            </div>
                          )}
                          <div>
                            <span className="font-semibold text-slate-900 dark:text-white block">{item.name}</span>
                            {item.description && (
                              <span className="text-[11px] text-slate-500 line-clamp-1">{item.description}</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                        <span className="block font-medium">{item.category}</span>
                        <span className="text-[11px] text-slate-400">
                          {item.type === 'service'
                            ? (isAr ? 'خدمة' : 'Service')
                            : item.type === 'raw_material'
                            ? (isAr ? 'مادة خام' : 'Raw Material')
                            : (isAr ? 'منتج يخزن' : 'Stock Product')}
                        </span>
                      </td>
                      {listCustomFields.map(cf => {
                        const val = item.customFields?.[cf.fieldKey];
                        return (
                          <td key={cf.id} className="py-3 px-4 text-slate-600 dark:text-slate-300">
                            {val === undefined || val === ''
                              ? '—'
                              : typeof val === 'boolean'
                              ? val ? (isAr ? 'نعم' : 'Yes') : (isAr ? 'لا' : 'No')
                              : String(val)}
                          </td>
                        );
                      })}
                      <td className="py-3 px-4 text-end font-bold text-slate-900 dark:text-white tabular-nums">
                        {formatCurrency(item.salePrice)}
                      </td>
                      <td className="py-3 px-4 text-end text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatCurrency(item.costPrice)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                          %{profitMargin}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => setBarcodePrintItem(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300 transition-colors whitespace-nowrap"
                          title={isAr ? 'طباعة الباركود' : 'Print Barcode'}
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>{isAr ? 'طباعة' : 'Print'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map(item => {
            const isSelected = selectedIds.has(item.id);

            return (
              <div
                key={item.id}
                onClick={() => openEditModal(item)}
                className={`p-4 bg-white dark:bg-slate-900 border rounded-xl space-y-3 transition-colors shadow-xs cursor-pointer ${
                  isSelected
                    ? 'border-indigo-500 ring-1 ring-indigo-500/30 bg-indigo-50/20 dark:bg-indigo-950/10'
                    : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                }`}
              >
                {item.imageUrl && (
                  <div className="w-full h-32 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-white">
                    <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                  </div>
                )}

                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onClick={e => e.stopPropagation()}
                      onChange={() => toggleSelect(item.id)}
                      className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                    />
                    {!item.imageUrl && (
                      <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 shrink-0">
                        <Package className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <span className="font-mono text-[11px] text-slate-400 block truncate">
                        {item.sku} {item.barcode ? `· ${item.barcode}` : ''}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 truncate">{item.name}</h4>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold shrink-0 ${
                      item.type === 'service'
                        ? 'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-400'
                        : item.type === 'raw_material'
                        ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400'
                        : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {item.type === 'service'
                      ? (isAr ? 'خدمة' : 'Service')
                      : item.type === 'raw_material'
                      ? (isAr ? 'مادة خام' : 'Raw Material')
                      : (isAr ? 'منتج يخزن' : 'Stock Product')}
                  </span>
                </div>

                {item.description && (
                  <p className="text-xs text-slate-500 line-clamp-2">{item.description}</p>
                )}

                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-500">{isAr ? 'سعر البيع:' : 'Price:'}</span>
                    <div className="font-bold text-slate-900 dark:text-white font-mono">
                      {formatCurrency(item.salePrice)}
                    </div>
                  </div>
                  <div className="text-end">
                    <span className="text-slate-500">{isAr ? 'التكلفة:' : 'Cost:'}</span>
                    <div className="font-mono text-slate-600 dark:text-slate-400">
                      {formatCurrency(item.costPrice)}
                    </div>
                  </div>
                </div>

                {listCustomFields.length > 0 && item.customFields && (
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {listCustomFields.map(cf => {
                      const v = item.customFields?.[cf.fieldKey];
                      if (v === undefined || v === '') return null;
                      return (
                        <span key={cf.id}>
                          <strong className="font-semibold text-slate-600 dark:text-slate-300">
                            {isAr ? cf.labelAr : cf.labelEn || cf.labelAr}:
                          </strong>{' '}
                          {typeof v === 'boolean' ? (v ? (isAr ? 'نعم' : 'Yes') : (isAr ? 'لا' : 'No')) : String(v)}
                        </span>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100 dark:border-slate-800 gap-2">
                  <span className="text-slate-500 dark:text-slate-400 text-[11px] truncate">
                    {item.category} · {item.unit}
                  </span>

                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      setBarcodePrintItem(item);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-950/50 transition-colors shrink-0"
                  >
                    <Printer className="w-3 h-3" />
                    <span>{isAr ? 'طباعة الباركود' : 'Print Barcode'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Item Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingItem ? (isAr ? 'تعديل بيانات الصنف' : 'Edit Item') : (isAr ? 'إضافة صنف جديد' : 'Add New Item')}
              </h3>
              <div className="flex items-center gap-1.5 shrink-0">
                {editingItem && (
                  <button
                    type="button"
                    onClick={() => setBarcodePrintItem({ ...editingItem, barcode: barcode || editingItem.barcode, sku, name, salePrice })}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 rounded-lg transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{isAr ? 'طباعة الباركود' : 'Print Barcode'}</span>
                  </button>
                )}
                {editingItem && (
                  confirmDeleteItem ? (
                    <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800">
                      <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                        {isAr ? 'تأكيد الحذف؟' : 'Confirm?'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          deleteInventoryItem(editingItem.id);
                          setConfirmDeleteItem(false);
                          setIsModalOpen(false);
                        }}
                        className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold"
                      >
                        {isAr ? 'نعم' : 'Yes'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteItem(false)}
                        className="px-2 py-0.5 rounded text-slate-600 dark:text-slate-300 text-[11px]"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteItem(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              {formError && (
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Type & SKU & Barcode */}
              <div className={`grid grid-cols-1 ${!(Boolean(editingItem) || stockNumCfg.itemCodeAutoGenerate) && !stdOv('barcode').hidden ? 'sm:grid-cols-3' : !(Boolean(editingItem) || stockNumCfg.itemCodeAutoGenerate) || !stdOv('barcode').hidden ? 'sm:grid-cols-2' : ''} gap-3`}>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'نوع الصنف' : 'Item Type'}
                  </label>
                  <select
                    value={type}
                    onChange={e => setType(e.target.value as ItemType)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="product">{isAr ? 'منتج يخزن' : 'Stock Product'}</option>
                    <option value="raw_material">{isAr ? 'مادة خام' : 'Raw Material'}</option>
                    <option value="service">{isAr ? 'خدمة' : 'Service'}</option>
                  </select>
                </div>
                <div className={Boolean(editingItem) || stockNumCfg.itemCodeAutoGenerate ? 'hidden' : ''}>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'كود الصنف' : 'Item Code'}
                  </label>
                  <div className="flex items-center gap-1">
                    {(() => {
                      const isSkuLocked = Boolean(editingItem) || stockNumCfg.itemCodeAutoGenerate;
                      return (
                        <>
                          <input
                            type="text"
                            dir="ltr"
                            readOnly={isSkuLocked}
                            disabled={isSkuLocked}
                            value={sku}
                            onChange={e => handleSkuChange(e.target.value)}
                            title={
                              isSkuLocked
                                ? isAr
                                  ? 'كود الصنف ثابت ولا يمكن تعديله'
                                  : 'Item code is fixed and cannot be modified'
                                : undefined
                            }
                            placeholder={isAr ? 'تلقائي أو اكتب الكود' : 'Auto or manual code'}
                            className={`w-full min-w-0 px-2.5 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-lg font-mono ${
                              isSkuLocked
                                ? 'bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 cursor-not-allowed select-all'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white'
                            }`}
                          />
                          {!isSkuLocked && (
                            <button
                              type="button"
                              onClick={handleAutoGenerateSku}
                              title={isAr ? 'توليد كود الصنف' : 'Generate Item Code'}
                              className="px-2.5 py-2 text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/50 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 shrink-0"
                            >
                              <Wand2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
                {!stdOv('barcode').hidden && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {(isAr ? stdOv('barcode').labelAr : stdOv('barcode').labelEn) ||
                        (isAr ? 'الباركود' : 'Barcode')}
                      {stdOv('barcode').required && <span className="text-rose-500 ms-1">*</span>}
                    </label>
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        dir="ltr"
                        required={Boolean(stdOv('barcode').required)}
                        value={barcode}
                        onChange={e => {
                          setBarcodeTouched(true);
                          setBarcode(e.target.value);
                        }}
                        placeholder={stockNumCfg.barcodeEnabled ? '628...' : sku || (isAr ? 'كود الصنف' : 'Item Code')}
                        className="w-full min-w-0 px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleAutoGenerateBarcode}
                        title={isAr ? 'توليد الباركود حسب الإعدادات' : 'Generate Barcode'}
                        className="px-2.5 py-2 text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/50 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 shrink-0"
                      >
                        <Wand2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Item Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'اسم الصنف' : 'Item Name'} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              {/* Item Group & Unit of Measure (linked to Stock Settings) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'مجموعة الصنف' : 'Item Group'}
                  </label>
                  <SelectOrAdd
                    entityType="item_group"
                    value={category}
                    onChange={setCategory}
                    placeholder={isAr ? 'اختر مجموعة الصنف أو أضف جديدة...' : 'Select or add item group...'}
                    options={itemGroupOptions}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {(isAr ? stdOv('unit').labelAr : stdOv('unit').labelEn) ||
                      (isAr ? 'وحدة القياس' : 'Unit of Measure')}
                    {stdOv('unit').required && <span className="text-rose-500 ms-1">*</span>}
                  </label>
                  <SelectOrAdd
                    entityType="item_unit"
                    value={unit}
                    onChange={setUnit}
                    placeholder={isAr ? 'اختر وحدة القياس أو أضف جديدة...' : 'Select or add unit...'}
                    options={itemUnitOptions}
                  />
                </div>
              </div>

              {/* Sale Price & Cost Price (Easy Direct Typing NumericInput) */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {(isAr ? stdOv('salePrice').labelAr : stdOv('salePrice').labelEn) ||
                      (isAr ? 'سعر البيع الافتراضي' : 'Sale Price')}
                    {stdOv('salePrice').required && <span className="text-rose-500 ms-1">*</span>}
                  </label>
                  <NumericInput
                    min={0}
                    value={salePrice}
                    onChange={setSalePrice}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {(isAr ? stdOv('costPrice').labelAr : stdOv('costPrice').labelEn) ||
                      (isAr ? 'سعر التكلفة' : 'Cost Price')}
                    {stdOv('costPrice').required && <span className="text-rose-500 ms-1">*</span>}
                  </label>
                  <NumericInput
                    min={0}
                    value={costPrice}
                    onChange={setCostPrice}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white tabular-nums"
                  />
                </div>
              </div>

              {/* Recorded Prices Across Price Lists (Edit Mode) */}
              {editingItem && editingItemPrices.length > 0 && (
                <div className="p-3 bg-indigo-50/50 dark:bg-indigo-950/20 rounded-xl border border-indigo-200/70 dark:border-indigo-900/50 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    <Tags className="w-3.5 h-3.5" />
                    <span>{isAr ? 'الأسعار المسجلة في قوائم الأسعار' : 'Recorded Price List Rates'}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {editingItemPrices.map(ip => (
                      <div
                        key={ip.id}
                        className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px]"
                      >
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            ip.listType === 'selling'
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                              : 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                          }`}
                        >
                          {ip.listType === 'selling' ? (isAr ? 'بيع' : 'Selling') : (isAr ? 'شراء' : 'Buying')}
                        </span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200">{ip.listName}:</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {formatCurrency(ip.rate)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Stock Qty & Min Reorder Alert (Defaults to 0, optional) & Default Warehouse */}
              {type !== 'service' && (
                <div className="space-y-3 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'الكمية الإجمالية في المخزون' : 'Total Stock Quantity'}
                      </label>
                      <NumericInput
                        min={0}
                        value={stockQuantity}
                        onChange={setStockQuantity}
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'حد تنبيه إعادة الطلب (اختياري)' : 'Reorder Alert (Optional)'}
                      </label>
                      <NumericInput
                        min={0}
                        value={minStockAlert}
                        onChange={setMinStockAlert}
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white tabular-nums"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'المستودع الافتراضي للصنف' : 'Default Warehouse'}
                    </label>
                    <SelectOrAdd
                      entityType="warehouse"
                      value={warehouseId}
                      onChange={setWarehouseId}
                      placeholder={isAr ? 'اختر المستودع أو أضف جديد...' : 'Select or add warehouse...'}
                      options={warehouses.map(w => ({
                        value: w.id,
                        label: `${w.code} - ${w.name}`
                      }))}
                    />
                  </div>
                </div>
              )}

              {/* Default Accounting Accounts (Income & Cost/Expense) */}
              <div className="space-y-3 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                  <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>{isAr ? 'الحسابات المحاسبية الافتراضية للصنف' : 'Default Accounting Accounts'}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <SelectOrAdd
                      entityType="account"
                      defaultAccountRootType="Income"
                      label={isAr ? 'حساب الإيرادات الافتراضي' : 'Default Income Account'}
                      value={incomeAccountId}
                      onChange={setIncomeAccountId}
                      placeholder={isAr ? 'اختر حساب الإيرادات...' : 'Select income account...'}
                      options={incomeAccountOptions}
                    />
                  </div>
                  <div>
                    <SelectOrAdd
                      entityType="account"
                      defaultAccountRootType="Expense"
                      label={isAr ? 'حساب التكاليف الافتراضي' : 'Default Cost / Expense Account'}
                      value={expenseAccountId}
                      onChange={setExpenseAccountId}
                      placeholder={isAr ? 'اختر حساب التكاليف...' : 'Select cost/expense account...'}
                      options={expenseAccountOptions}
                    />
                  </div>
                </div>
              </div>

              {/* Item Image Upload & Preview */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {isAr ? 'صورة الصنف (اختياري)' : 'Item Image (Optional)'}
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  {imageUrl ? (
                    <div className="relative w-14 h-14 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white shrink-0">
                      <img src={imageUrl} alt={name || 'Item'} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setImageUrl('')}
                        title={isAr ? 'إزالة الصورة' : 'Remove image'}
                        className="absolute top-0.5 end-0.5 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="w-14 h-14 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-400 shrink-0">
                      <ImagePlus className="w-5 h-5" />
                    </div>
                  )}

                  <div className="flex-1 min-w-[200px] space-y-1.5">
                    <div className="flex items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 rounded-lg text-slate-700 dark:text-slate-200 transition-colors"
                      >
                        <ImagePlus className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span>{isAr ? 'رفع صورة من الجهاز' : 'Upload Image'}</span>
                      </button>
                      <input
                        type="url"
                        dir="ltr"
                        value={imageUrl.startsWith('data:') ? '' : imageUrl}
                        onChange={e => {
                          setImageError('');
                          setImageUrl(e.target.value);
                        }}
                        placeholder={isAr ? 'أو الصق رابط الصورة URL...' : 'Or paste image URL...'}
                        className="flex-1 px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    {imageError && <p className="text-[11px] text-rose-600 dark:text-rose-400">{imageError}</p>}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'الوصف والتفاصيل' : 'Description'}
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <CustomFieldsSection
                fields={itemDocCfg.customFields}
                values={customFields}
                onChange={setCustomFields}
                isAr={isAr}
                titleAr={itemDocCfg.customSectionTitleAr}
                titleEn={itemDocCfg.customSectionTitleEn}
              />

              {saveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{saveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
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

      {/* Printable Barcode Modal */}
      {barcodePrintItem && (
        <BarcodePrintModal
          item={barcodePrintItem}
          companyName={isAr ? settings.name : settings.nameEn || settings.name}
          currencySymbol={settings.currencySymbol}
          isAr={isAr}
          onClose={() => setBarcodePrintItem(null)}
        />
      )}
    </div>
  );
};
