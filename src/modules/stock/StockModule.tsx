import React, { useState, useEffect } from 'react';
import { useErp } from '../../context/ErpContext';
import { InventoryList } from '../../components/Inventory/InventoryList';
import {
  calculateWarehouseInventorySummary,
  getItemWarehouseQuantity,
  getStockEntryLines,
  formatStockEntryItemsSummary
} from './stockLogic';
import {
  Warehouse,
  StockEntry,
  StockEntryItemLine,
  StockMovementType,
  AttachmentItem,
  StockReconciliationPurpose
} from '../../types/erp';
import { StockReportsTab } from './StockReportsTab';
import { StockReconciliationTab } from './StockReconciliationTab';
import { StockBalanceTab } from './StockBalanceTab';
import { StockSettingsTab } from './StockSettingsTab';
import { PriceListsManager } from '../../components/Common/PriceListsManager';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { NumericInput } from '../../components/Common/NumericInput';
import { AttachmentsField } from '../../components/Common/AttachmentsField';
import { DocumentPrintModal } from '../../components/Common/DocumentPrintModal';
import { ModuleSubTabsBar } from '../../components/Common/ModuleSubTabsBar';
import { mapStockEntryToPrintable } from '../../utils/printableDocMappers';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';
import {
  Package,
  Warehouse as WarehouseIcon,
  ArrowRightLeft,
  ArrowDownToLine,
  ArrowUpFromLine,
  Plus,
  CheckCircle2,
  AlertCircle,
  MapPin,
  User,
  X,
  Search,
  LayoutGrid,
  List,
  Coins,
  AlertTriangle,
  Trash2,
  BarChart3,
  Building2,
  GitBranch,
  Scale,
  Boxes,
  PackagePlus,
  Settings,
  Tags,
  Printer
} from 'lucide-react';

export const StockModule: React.FC = () => {
  const {
    inventory,
    warehouses,
    stockEntries,
    stockReconciliations,
    priceLists,
    addWarehouse,
    updateWarehouse,
    deleteWarehouse,
    addStockEntry,
    updateStockEntry,
    deleteStockEntry,
    formatCurrency,
    settings,
    activeCompany,
    allowedCompanies,
    switchCompany,
    branches,
    getCompanyBranches,
    currentUser,
    stockSubTab,
    setStockSubTab,
    hasPermission,
    language
  } = useErp();

  const isAr = language === 'ar';

  const activeSubTab = stockSubTab;
  const setActiveSubTab = setStockSubTab;
  const canViewStockReports = hasPermission('stock', 'reports');
  const canAccessStockSettings = hasPermission('stock', 'settings');

  useEffect(() => {
    if (activeSubTab === 'reports' && !canViewStockReports) {
      setActiveSubTab('catalog');
    } else if (activeSubTab === 'settings' && !canAccessStockSettings) {
      setActiveSubTab('catalog');
    }
  }, [activeSubTab, canViewStockReports, canAccessStockSettings, setActiveSubTab]);

  const [reconciliationOpenSignal, setReconciliationOpenSignal] = useState(0);
  const [reconciliationInitialPurpose, setReconciliationInitialPurpose] =
    useState<StockReconciliationPurpose>('stock_reconciliation');

  // Warehouses View & Search
  const [whSearch, setWhSearch] = useState('');
  const [whViewMode, setWhViewMode] = useState<'cards' | 'table'>('cards');
  const [selectedWhIds, setSelectedWhIds] = useState<Set<string>>(new Set());

  // Transfers View & Search
  const [transferSearch, setTransferSearch] = useState('');
  const [entryTypeFilter, setEntryTypeFilter] = useState<'all' | StockMovementType>('all');
  const [transferViewMode, setTransferViewMode] = useState<'table' | 'cards'>('table');
  const [selectedEntryIds, setSelectedEntryIds] = useState<Set<string>>(new Set());

  // Modals
  const [isWarehouseModalOpen, setIsWarehouseModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<Warehouse | null>(null);
  const [editingEntry, setEditingEntry] = useState<StockEntry | null>(null);
  const [printingEntry, setPrintingEntry] = useState<StockEntry | null>(null);
  const [confirmDeleteWh, setConfirmDeleteWh] = useState(false);
  const [confirmDeleteEntry, setConfirmDeleteEntry] = useState(false);
  const [whSaveNotice, setWhSaveNotice] = useState<string | null>(null);
  const [entrySaveNotice, setEntrySaveNotice] = useState<string | null>(null);

  // Warehouse Form
  const [whName, setWhName] = useState('');
  const [whCode, setWhCode] = useState('');
  const [whLocation, setWhLocation] = useState(isAr ? 'القاهرة - المنطقة الصناعية' : 'Cairo - Industrial Zone');
  const [whManager, setWhManager] = useState('');

  const openAddWarehouseModal = () => {
    setEditingWarehouse(null);
    setConfirmDeleteWh(false);
    setWhSaveNotice(null);
    setWhName('');
    setWhCode('WH-' + Math.floor(100 + Math.random() * 900));
    setWhLocation(isAr ? 'القاهرة - المنطقة الصناعية' : 'Cairo - Industrial Zone');
    setWhManager('');
    setIsWarehouseModalOpen(true);
  };

  const openEditWarehouseModal = (wh: Warehouse) => {
    setEditingWarehouse(wh);
    setConfirmDeleteWh(false);
    setWhSaveNotice(null);
    setWhName(wh.name);
    setWhCode(wh.code);
    setWhLocation(wh.location);
    setWhManager(wh.managerName || '');
    setIsWarehouseModalOpen(true);
  };

  const handleSaveWarehouse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!whName || !whCode) return;

    const payload = {
      name: whName,
      code: whCode,
      location: whLocation,
      managerName: whManager,
      isDefault: editingWarehouse ? editingWarehouse.isDefault : warehouses.length === 0
    };

    if (editingWarehouse) {
      updateWarehouse(editingWarehouse.id, payload);
      setEditingWarehouse(prev => (prev ? { ...prev, ...payload } : null));
      setWhSaveNotice(isAr ? 'تم حفظ تعديلات المستودع بنجاح' : 'Warehouse changes saved');
    } else {
      const created = addWarehouse(payload);
      setEditingWarehouse(created);
      setWhCode(created.code);
      setWhSaveNotice(isAr ? 'تم حفظ المستودع بنجاح' : 'Warehouse created successfully');
    }
  };

  // Stock Entry Form (3 types: receipt, issue, transfer + multi-item lines)
  const defaultWhId = warehouses.find(w => w.isDefault)?.id || warehouses[0]?.id || '';
  const secondWhId = warehouses.find(w => w.id !== defaultWhId)?.id || defaultWhId;

  const createEmptyEntryLine = (): StockEntryItemLine => ({
    id: `stl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    itemId: '',
    itemName: '',
    sku: '',
    unit: '',
    quantity: 1,
    unitCost: 0,
    totalCost: 0
  });

  const [entryType, setEntryType] = useState<StockMovementType>('receipt');
  const [entryDate, setEntryDate] = useState(new Date().toISOString().split('T')[0]);
  const [entrySourceWh, setEntrySourceWh] = useState(defaultWhId);
  const [entryTargetWh, setEntryTargetWh] = useState(defaultWhId);
  const [entryItems, setEntryItems] = useState<StockEntryItemLine[]>([createEmptyEntryLine()]);
  const [entryReference, setEntryReference] = useState('');
  const [entryBranchId, setEntryBranchId] = useState('');
  const [entryNotes, setEntryNotes] = useState('');
  const [entryAttachments, setEntryAttachments] = useState<AttachmentItem[]>([]);
  const [entryError, setEntryError] = useState<string | null>(null);

  // Hydrate line details immediately if a brand-new item was created via SelectOrAdd quick-add
  useEffect(() => {
    if (!isTransferModalOpen) return;
    setEntryItems(prev => {
      let changed = false;
      const next = prev.map(line => {
        if (line.itemId && !line.itemName) {
          const found = inventory.find(i => i.id === line.itemId);
          if (found) {
            changed = true;
            const qty = Number(line.quantity) || 1;
            const cost = Number(found.costPrice) || 0;
            return {
              ...line,
              itemName: found.name,
              sku: found.sku,
              unit: found.unit,
              unitCost: cost,
              totalCost: qty * cost
            };
          }
        }
        return line;
      });
      return changed ? next : prev;
    });
  }, [inventory, isTransferModalOpen]);

  const openNewEntryModal = (initialType: StockMovementType = 'receipt') => {
    const defBranch = branches.find(b => b.isActive && b.isDefault) || branches.find(b => b.isActive);
    setEditingEntry(null);
    setConfirmDeleteEntry(false);
    setEntrySaveNotice(null);
    setEntryType(initialType);
    setEntryDate(new Date().toISOString().split('T')[0]);
    setEntryBranchId(defBranch?.id || '');
    setEntrySourceWh(defBranch?.warehouseId || defaultWhId);
    setEntryTargetWh(initialType === 'transfer' ? secondWhId : defBranch?.warehouseId || defaultWhId);
    setEntryItems([createEmptyEntryLine()]);
    setEntryReference('');
    setEntryNotes('');
    setEntryAttachments([]);
    setEntryError(null);
    setIsTransferModalOpen(true);
  };

  const openEditEntryModal = (entry: StockEntry) => {
    setEditingEntry(entry);
    setConfirmDeleteEntry(false);
    setEntrySaveNotice(null);
    setEntryType(entry.type);
    setEntryDate(entry.date);
    setEntryBranchId(entry.branchId || '');
    setEntrySourceWh(entry.sourceWarehouseId || defaultWhId);
    setEntryTargetWh(entry.targetWarehouseId || (entry.type === 'transfer' ? secondWhId : defaultWhId));
    const lines = getStockEntryLines(entry).map(line => {
      const invItem = inventory.find(i => i.id === line.itemId);
      return {
        ...line,
        sku: line.sku || invItem?.sku || '',
        unit: line.unit || invItem?.unit || ''
      };
    });
    setEntryItems(lines.length > 0 ? lines : [createEmptyEntryLine()]);
    setEntryReference(entry.referenceDoc || '');
    setEntryNotes(entry.notes || '');
    setEntryAttachments(entry.attachments || []);
    setEntryError(null);
    setIsTransferModalOpen(true);
  };

  const handleAddEntryLine = () => {
    setEntryItems(prev => [...prev, createEmptyEntryLine()]);
  };

  const handleRemoveEntryLine = (lineId: string) => {
    if (entryItems.length <= 1) return;
    setEntryItems(prev => prev.filter(l => l.id !== lineId));
    setEntryError(null);
  };

  const handleEntryLineItemChange = (lineId: string, newItemId: string) => {
    setEntryError(null);
    const found = inventory.find(i => i.id === newItemId);
    setEntryItems(prev =>
      prev.map(line => {
        if (line.id !== lineId) return line;
        if (!newItemId) {
          return { ...line, itemId: '', itemName: '', sku: '', unit: '', unitCost: 0, totalCost: 0 };
        }
        if (!found) {
          return { ...line, itemId: newItemId };
        }
        const qty = Number(line.quantity) || 1;
        const cost = Number(found.costPrice) || 0;
        return {
          ...line,
          itemId: found.id,
          itemName: found.name,
          sku: found.sku,
          unit: found.unit,
          unitCost: cost,
          totalCost: qty * cost
        };
      })
    );
  };

  const handleEntryLineFieldChange = (lineId: string, field: 'quantity' | 'unitCost', rawValue: string) => {
    setEntryError(null);
    const numVal = Math.max(0, parseFloat(rawValue) || 0);
    setEntryItems(prev =>
      prev.map(line => {
        if (line.id !== lineId) return line;
        const nextQty = field === 'quantity' ? numVal : line.quantity;
        const nextCost = field === 'unitCost' ? numVal : line.unitCost;
        return {
          ...line,
          quantity: nextQty,
          unitCost: nextCost,
          totalCost: nextQty * nextCost
        };
      })
    );
  };

  const handleSaveStockEntry = (e: React.FormEvent) => {
    e.preventDefault();
    setEntryError(null);
    setEntrySaveNotice(null);

    if (entryItems.length === 0) {
      setEntryError(isAr ? 'يرجى إضافة صنف واحد على الأقل.' : 'Please add at least one item.');
      return;
    }

    const resolvedLines: StockEntryItemLine[] = [];
    for (let idx = 0; idx < entryItems.length; idx++) {
      const line = entryItems[idx];
      const item = inventory.find(i => i.id === line.itemId);
      if (!item) {
        setEntryError(
          isAr
            ? `يرجى اختيار الصنف المخزني في السطر رقم ${idx + 1}.`
            : `Please select an inventory item on row #${idx + 1}.`
        );
        return;
      }
      const qty = Number(line.quantity) || 0;
      if (qty <= 0) {
        setEntryError(
          isAr
            ? `يجب أن تكون الكمية أكبر من صفر للصنف "${item.name}".`
            : `Quantity must be greater than zero for "${item.name}".`
        );
        return;
      }
      const unitCost = Number(line.unitCost) >= 0 ? Number(line.unitCost) : item.costPrice;
      resolvedLines.push({
        id: line.id,
        itemId: item.id,
        itemName: item.name,
        sku: item.sku,
        unit: item.unit,
        quantity: qty,
        unitCost,
        totalCost: qty * unitCost
      });
    }

    if (entryType === 'receipt' && !entryTargetWh) {
      setEntryError(isAr ? 'يرجى تحديد المستودع الموجه إليه (مستودع الاستلام).' : 'Please select target warehouse.');
      return;
    }

    if (entryType === 'issue' || entryType === 'transfer') {
      if (!entrySourceWh) {
        setEntryError(isAr ? 'يرجى تحديد مستودع المصدر.' : 'Please select source warehouse.');
        return;
      }
      if (entryType === 'transfer') {
        if (!entryTargetWh) {
          setEntryError(isAr ? 'يرجى تحديد المستودع الوجهة الثانية.' : 'Please select target warehouse.');
          return;
        }
        if (entrySourceWh === entryTargetWh) {
          setEntryError(isAr ? 'يجب اختيار مستودعين مختلفين للنقل بينهما.' : 'Source and target warehouses must be different.');
          return;
        }
      }

      // Aggregate requested quantity per item across all rows
      const requestedByItem: Record<string, number> = {};
      resolvedLines.forEach(l => {
        requestedByItem[l.itemId] = (requestedByItem[l.itemId] || 0) + l.quantity;
      });

      const priorByItem: Record<string, number> = {};
      if (
        editingEntry &&
        (editingEntry.type === 'issue' || editingEntry.type === 'transfer') &&
        editingEntry.sourceWarehouseId === entrySourceWh
      ) {
        getStockEntryLines(editingEntry).forEach(pl => {
          priorByItem[pl.itemId] = (priorByItem[pl.itemId] || 0) + (Number(pl.quantity) || 0);
        });
      }

      for (const [itemId, reqQty] of Object.entries(requestedByItem)) {
        const item = inventory.find(i => i.id === itemId);
        if (!item) continue;
        const availableInSource =
          getItemWarehouseQuantity(item, entrySourceWh, warehouses) + (priorByItem[itemId] || 0);
        if (reqQty > availableInSource) {
          setEntryError(
            isAr
              ? `الرصيد المتاح للصنف "${item.name}" في مستودع المصدر (${availableInSource}) أقل من الكمية المطلوبة (${reqQty}).`
              : `Available stock for "${item.name}" in source warehouse (${availableInSource}) is less than requested (${reqQty}).`
          );
          return;
        }
      }
    }

    const srcWh = warehouses.find(w => w.id === entrySourceWh);
    const tgtWh = warehouses.find(w => w.id === entryTargetWh);
    const totalQty = resolvedLines.reduce((s, l) => s + l.quantity, 0);
    const totalCost = resolvedLines.reduce((s, l) => s + l.totalCost, 0);
    const summaryItemName =
      resolvedLines.length === 1
        ? resolvedLines[0].itemName
        : isAr
        ? `${resolvedLines[0].itemName} (+${resolvedLines.length - 1} أصناف أخرى)`
        : `${resolvedLines[0].itemName} (+${resolvedLines.length - 1} more)`;

    const autoNote =
      entryNotes.trim() ||
      (entryType === 'receipt'
        ? `استلام مواد (${resolvedLines.length} أصناف) إلى ${tgtWh?.name || 'المستودع'}`
        : entryType === 'issue'
        ? `صرف مواد (${resolvedLines.length} أصناف) من ${srcWh?.name || 'المستودع'}`
        : `نقل مواد (${resolvedLines.length} أصناف) من ${srcWh?.name || 'المستودع'} إلى ${tgtWh?.name || 'المستودع'}`);

    const selectedEntryBranch = branches.find(b => b.id === entryBranchId);
    const payload = {
      companyId: activeCompany.id,
      branchId: entryBranchId || undefined,
      branchName: selectedEntryBranch
        ? isAr
          ? selectedEntryBranch.nameAr
          : selectedEntryBranch.nameEn || selectedEntryBranch.nameAr
        : undefined,
      type: entryType,
      date: entryDate,
      sourceWarehouseId: entryType === 'receipt' ? undefined : entrySourceWh,
      targetWarehouseId: entryType === 'issue' ? undefined : entryTargetWh,
      itemId: resolvedLines[0].itemId,
      itemName: summaryItemName,
      quantity: totalQty,
      unitCost: totalQty > 0 ? totalCost / totalQty : resolvedLines[0].unitCost,
      totalCost,
      items: resolvedLines,
      referenceDoc: entryReference.trim() || undefined,
      notes: autoNote,
      attachments: entryAttachments
    };

    if (editingEntry) {
      updateStockEntry(editingEntry.id, payload);
      setEditingEntry(prev => (prev ? { ...prev, ...payload } : null));
      setEntrySaveNotice(isAr ? 'تم حفظ تعديلات القيد المخزني بنجاح' : 'Stock entry updated successfully');
    } else {
      const created = addStockEntry(payload);
      setEditingEntry(created);
      setEntrySaveNotice(isAr ? 'تم اعتماد وحفظ القيد المخزني بنجاح' : 'Stock entry saved successfully');
    }
  };

  // KPI Calculations
  const totalStockValuation = inventory.reduce((sum, item) => sum + item.costPrice * item.stockQuantity, 0);
  const totalPhysicalUnits = inventory.reduce((sum, item) => item.type !== 'service' ? sum + item.stockQuantity : sum, 0);
  const lowStockCount = inventory.filter(i => i.type !== 'service' && i.stockQuantity <= (i.minStockAlert || 5)).length;

  const filteredWarehouses = warehouses.filter(
    w =>
      w.name.toLowerCase().includes(whSearch.toLowerCase()) ||
      w.code.toLowerCase().includes(whSearch.toLowerCase()) ||
      w.location.toLowerCase().includes(whSearch.toLowerCase()) ||
      (w.managerName && w.managerName.toLowerCase().includes(whSearch.toLowerCase()))
  );

  const filteredTransfers = stockEntries.filter(e => {
    const q = transferSearch.toLowerCase();
    const lines = getStockEntryLines(e);
    const matchesSearch =
      e.entryNumber.toLowerCase().includes(q) ||
      e.itemName.toLowerCase().includes(q) ||
      lines.some(l => l.itemName.toLowerCase().includes(q) || (l.sku && l.sku.toLowerCase().includes(q))) ||
      (e.referenceDoc && e.referenceDoc.toLowerCase().includes(q));
    const matchesType = entryTypeFilter === 'all' || e.type === entryTypeFilter;
    return matchesSearch && matchesType;
  });

  // Warehouses selection & export
  const toggleWhSelect = (id: string) => {
    setSelectedWhIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const visibleSelectedWhCount = filteredWarehouses.filter(w => selectedWhIds.has(w.id)).length;
  const allVisibleWhSelected = filteredWarehouses.length > 0 && visibleSelectedWhCount === filteredWarehouses.length;
  const handleToggleSelectAllWh = () => {
    if (allVisibleWhSelected) {
      setSelectedWhIds(prev => {
        const next = new Set(prev);
        filteredWarehouses.forEach(w => next.delete(w.id));
        return next;
      });
    } else {
      setSelectedWhIds(prev => {
        const next = new Set(prev);
        filteredWarehouses.forEach(w => next.add(w.id));
        return next;
      });
    }
  };
  const buildWhExport = () => {
    const records = getExportRecords(filteredWarehouses, selectedWhIds);
    const title = isAr ? 'قائمة المستودعات' : 'Warehouses Directory';
    const columns = [
      { header: isAr ? 'الكود' : 'Code', key: 'code' },
      { header: isAr ? 'اسم المستودع' : 'Warehouse Name', key: 'name' },
      { header: isAr ? 'الموقع' : 'Location', key: 'location' },
      { header: isAr ? 'أمين المستودع' : 'Manager', key: 'managerName' },
      { header: isAr ? 'الوحدات' : 'Total Units', key: 'totalUnits' },
      { header: isAr ? 'قيمة المخزون' : 'Valuation', key: 'totalValuation' },
      { header: isAr ? 'النوع' : 'Type', key: 'typeLabel' }
    ];
    const rows = records.map(wh => {
      const { totalUnits, totalValuation } = calculateWarehouseInventorySummary(inventory, wh.id, warehouses);
      return {
        code: wh.code,
        name: wh.name,
        location: wh.location,
        managerName: wh.managerName || '-',
        totalUnits,
        totalValuation,
        typeLabel: wh.isDefault ? (isAr ? 'رئيسي' : 'Default') : (isAr ? 'فرعي' : 'Secondary')
      };
    });
    return { title, columns, rows };
  };

  // Transfers selection & export
  const toggleEntrySelect = (id: string) => {
    setSelectedEntryIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const visibleSelectedEntriesCount = filteredTransfers.filter(e => selectedEntryIds.has(e.id)).length;
  const allVisibleEntriesSelected = filteredTransfers.length > 0 && visibleSelectedEntriesCount === filteredTransfers.length;
  const handleToggleSelectAllEntries = () => {
    if (allVisibleEntriesSelected) {
      setSelectedEntryIds(prev => {
        const next = new Set(prev);
        filteredTransfers.forEach(e => next.delete(e.id));
        return next;
      });
    } else {
      setSelectedEntryIds(prev => {
        const next = new Set(prev);
        filteredTransfers.forEach(e => next.add(e.id));
        return next;
      });
    }
  };
  const buildEntriesExport = () => {
    const records = getExportRecords(filteredTransfers, selectedEntryIds);
    const title = isAr ? 'قيود وحركات المخزون' : 'Stock Entries & Movements';
    const columns = [
      { header: isAr ? 'رقم القيد' : 'Entry #', key: 'entryNumber' },
      { header: isAr ? 'نوع القيد' : 'Type', key: 'typeLabel' },
      { header: isAr ? 'التاريخ' : 'Date', key: 'date' },
      { header: isAr ? 'الصنف' : 'Item', key: 'itemName' },
      { header: isAr ? 'من مستودع' : 'From', key: 'sourceWh' },
      { header: isAr ? 'إلى مستودع' : 'To', key: 'targetWh' },
      { header: isAr ? 'الكمية' : 'Qty', key: 'quantity' },
      { header: isAr ? 'القيمة الإجمالية' : 'Total Cost', key: 'totalCost' }
    ];
    const rows = records.map(entry => {
      const srcWh = warehouses.find(w => w.id === entry.sourceWarehouseId);
      const tgtWh = warehouses.find(w => w.id === entry.targetWarehouseId);
      const lines = getStockEntryLines(entry);
      const itemsText = lines.map(l => `${l.itemName} (×${l.quantity})`).join(' | ') || entry.itemName;
      const typeLabel =
        entry.type === 'transfer'
          ? isAr ? 'نقل مواد' : 'Material Transfer'
          : entry.type === 'receipt'
          ? isAr ? 'استلام مواد' : 'Material Receipt'
          : isAr ? 'صرف مواد' : 'Material Issue';
      return {
        entryNumber: entry.entryNumber,
        typeLabel,
        date: entry.date,
        itemName: itemsText,
        sourceWh: srcWh ? srcWh.name : entry.sourceWarehouseId || '-',
        targetWh: tgtWh ? tgtWh.name : entry.targetWarehouseId || '-',
        quantity: entry.quantity,
        totalCost: entry.totalCost
      };
    });
    return { title, columns, rows };
  };

  return (
    <div className="space-y-6">
      {/* 1. TOP MODULE KPIS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'تقييم المخزون بالتكلفة' : 'Inventory Valuation'}</span>
            <Coins className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white font-mono truncate">
            {formatCurrency(totalStockValuation)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {totalPhysicalUnits} {isAr ? 'قطعة ووحدة في المخازن' : 'physical units'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'أصناف الكتالوج' : 'Catalog Items'}</span>
            <Package className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
            {inventory.length}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
            {inventory.filter(i => i.type === 'product').length} {isAr ? 'منتجات' : 'products'} • {inventory.filter(i => i.type === 'raw_material').length} {isAr ? 'خامات' : 'raw'} • {inventory.filter(i => i.type === 'service').length} {isAr ? 'خدمات' : 'services'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'تنبيهات نقص المخزون' : 'Low Stock Alerts'}</span>
            <AlertTriangle className={`w-4 h-4 ${lowStockCount > 0 ? 'text-amber-500' : 'text-slate-400'}`} />
          </div>
          <div className={`text-2xl font-bold font-mono ${lowStockCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'}`}>
            {lowStockCount}
          </div>
          <div className={`text-[11px] mt-1 ${lowStockCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'}`}>
            {lowStockCount > 0 ? (isAr ? 'أصناف دون حد الطلب الأدنى' : 'items below reorder level') : (isAr ? 'المخزون مستقر' : 'stock levels healthy')}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'المستودعات والفروع' : 'Warehouses'}</span>
            <WarehouseIcon className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
            {warehouses.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {stockEntries.length} {isAr ? 'حركة وسند مناقلة' : 'movements recorded'}
          </div>
        </div>
      </div>

      {/* 2. SUB-TABS NAVIGATION & ACTIONS BAR */}
      <ModuleSubTabsBar
        activeId={activeSubTab}
        onSelect={setActiveSubTab}
        items={[
          { id: 'catalog' as const, label: isAr ? 'الأصناف' : 'Items', icon: Package, count: inventory.length },
          { id: 'warehouses' as const, label: isAr ? 'المستودعات' : 'Warehouses', icon: WarehouseIcon, count: warehouses.length },
          { id: 'transfers' as const, label: isAr ? 'قيود وحركات المخزون' : 'Stock Entries', icon: ArrowRightLeft, count: stockEntries.length },
          { id: 'reconciliation' as const, label: isAr ? 'جرد المخزن' : 'Stock Reconciliation', icon: Scale, count: stockReconciliations.length },
          { id: 'balance' as const, label: isAr ? 'رصيد المخزون' : 'Stock Balance', icon: Boxes },
          { id: 'price_lists' as const, label: isAr ? 'قوائم الأسعار' : 'Price Lists', icon: Tags, count: priceLists.length },
          ...(canViewStockReports
            ? [{ id: 'reports' as const, label: isAr ? 'تقارير المخزون' : 'Stock Reports', icon: BarChart3 }]
            : []),
          ...(canAccessStockSettings
            ? [{ id: 'settings' as const, label: isAr ? 'إعدادات المخزون' : 'Stock Settings', icon: Settings }]
            : [])
        ]}
        actions={
          (activeSubTab === 'warehouses' || activeSubTab === 'transfers' || activeSubTab === 'reconciliation') ? (
            <>
              {activeSubTab === 'warehouses' && (
                <button
                  onClick={openAddWarehouseModal}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isAr ? 'إضافة مستودع' : 'Add Warehouse'}</span>
                </button>
              )}

              {activeSubTab === 'transfers' && (
                <button
                  onClick={() => openNewEntryModal('receipt')}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isAr ? 'قيد مخزون جديد' : 'New Stock Entry'}</span>
                </button>
              )}

              {activeSubTab === 'reconciliation' && (
                <>
                  <button
                    onClick={() => {
                      setReconciliationInitialPurpose('opening_stock');
                      setReconciliationOpenSignal(prev => prev + 1);
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <PackagePlus className="w-4 h-4" />
                    <span>{isAr ? 'مخزون أول المدة' : 'Opening Stock'}</span>
                  </button>
                  <button
                    onClick={() => {
                      setReconciliationInitialPurpose('stock_reconciliation');
                      setReconciliationOpenSignal(prev => prev + 1);
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isAr ? 'جرد مخزن جديد' : 'New Reconciliation'}</span>
                  </button>
                </>
              )}
            </>
          ) : undefined
        }
      />

      {/* SUB-TAB 1: CATALOG */}
      {activeSubTab === 'catalog' && <InventoryList />}

      {/* SUB-TAB 2: WAREHOUSES */}
      {activeSubTab === 'warehouses' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div className="relative flex-1 max-w-md">
              <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
              <input
                type="text"
                value={whSearch}
                onChange={e => setWhSearch(e.target.value)}
                placeholder={isAr ? 'بحث باسم المستودع أو الكود أو الموقع...' : 'Search warehouse name or location...'}
                className={`w-full py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:border-indigo-500 ${
                  isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
                }`}
              />
            </div>

            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
              <button
                onClick={() => setWhViewMode('table')}
                title={isAr ? 'عرض الجدول' : 'Table View'}
                className={`p-1.5 rounded-md transition-colors ${
                  whViewMode === 'table'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
              <button
                onClick={() => setWhViewMode('cards')}
                title={isAr ? 'عرض الكروت' : 'Cards View'}
                className={`p-1.5 rounded-md transition-colors ${
                  whViewMode === 'cards'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>

          <SelectionExportBar
            totalCount={filteredWarehouses.length}
            selectedCount={visibleSelectedWhCount}
            onToggleSelectAll={handleToggleSelectAllWh}
            onClearSelection={() => setSelectedWhIds(new Set())}
            onExportExcel={() => {
              const { title, columns, rows } = buildWhExport();
              exportToExcel({
                fileName: `warehouses-${new Date().toISOString().split('T')[0]}`,
                sheetName: title,
                columns,
                rows,
                isAr
              });
            }}
            onExportPdf={() => {
              const { title, columns, rows } = buildWhExport();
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
              const idsToDelete = filteredWarehouses.filter(wh => selectedWhIds.has(wh.id)).map(wh => wh.id);
              if (idsToDelete.length === 0) return;
              idsToDelete.forEach(id => deleteWarehouse(id));
              setSelectedWhIds(prev => {
                const next = new Set(prev);
                idsToDelete.forEach(id => next.delete(id));
                return next;
              });
            }}
            isAr={isAr}
          />

          {filteredWarehouses.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-400">
              {isAr ? 'لا توجد مستودعات مطابقة للبحث' : 'No warehouses match your search'}
            </div>
          ) : whViewMode === 'table' ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={allVisibleWhSelected}
                          onChange={handleToggleSelectAllWh}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'كود المستودع' : 'Code'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'اسم المستودع' : 'Warehouse Name'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الموقع والعنوان' : 'Location'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'أمين المستودع' : 'Manager'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'إجمالي الوحدات' : 'Total Units'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'قيمة المخزون' : 'Valuation'}</th>
                      <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'النوع' : 'Type'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {filteredWarehouses.map(wh => {
                      const { totalUnits, totalValuation } = calculateWarehouseInventorySummary(inventory, wh.id, warehouses);
                      const isSelected = selectedWhIds.has(wh.id);
                      return (
                        <tr
                          key={wh.id}
                          onClick={() => openEditWarehouseModal(wh)}
                          className={`transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-50/40 dark:bg-indigo-950/20'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleWhSelect(wh.id)}
                              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-3 font-mono font-medium text-slate-700 dark:text-slate-300">
                            {wh.code}
                          </td>
                          <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                            {wh.name}
                          </td>
                          <td className="py-3 px-3 text-slate-600 dark:text-slate-400">
                            {wh.location}
                          </td>
                          <td className="py-3 px-3 text-slate-600 dark:text-slate-400">
                            {wh.managerName || '—'}
                          </td>
                          <td className="py-3 px-3 text-end font-mono font-medium text-slate-900 dark:text-white tabular-nums">
                            {totalUnits} {isAr ? 'قطعة' : 'units'}
                          </td>
                          <td className="py-3 px-3 text-end font-mono font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                            {formatCurrency(totalValuation)}
                          </td>
                          <td className="py-3 px-3 text-center">
                            {wh.isDefault ? (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400">
                                {isAr ? 'رئيسي' : 'Default'}
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400">
                                {isAr ? 'فرعي' : 'Secondary'}
                              </span>
                            )}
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
              {filteredWarehouses.map(wh => {
                const { totalUnits, totalValuation } = calculateWarehouseInventorySummary(inventory, wh.id, warehouses);
                const isSelected = selectedWhIds.has(wh.id);

                return (
                  <div
                    key={wh.id}
                    onClick={() => openEditWarehouseModal(wh)}
                    className={`p-5 bg-white dark:bg-slate-900 border rounded-xl space-y-4 transition-colors shadow-xs cursor-pointer ${
                      isSelected
                        ? 'border-indigo-500 ring-1 ring-indigo-500/30 bg-indigo-50/20 dark:bg-indigo-950/10'
                        : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onClick={e => e.stopPropagation()}
                          onChange={() => toggleWhSelect(wh.id)}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                        />
                        <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                          <WarehouseIcon className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <span>{wh.name}</span>
                            {wh.isDefault && (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400">
                                {isAr ? 'رئيسي' : 'Default'}
                              </span>
                            )}
                          </h4>
                          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">{wh.code}</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{wh.location}</span>
                      </div>
                      {wh.managerName && (
                        <div className="flex items-center gap-2">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <span>{isAr ? 'أمين المستودع:' : 'Manager:'} {wh.managerName}</span>
                        </div>
                      )}
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg grid grid-cols-2 gap-2 text-xs font-medium">
                      <div>
                        <span className="text-slate-500">{isAr ? 'إجمالي الوحدات:' : 'Total Units:'}</span>
                        <div className="font-bold text-slate-900 dark:text-white tabular-nums">
                          {totalUnits} {isAr ? 'قطعة' : 'units'}
                        </div>
                      </div>
                      <div className="text-end">
                        <span className="text-slate-500">{isAr ? 'قيمة المخزون:' : 'Valuation:'}</span>
                        <div className="font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                          {formatCurrency(totalValuation)}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: STOCK MOVEMENTS & TRANSFERS */}
      {activeSubTab === 'transfers' && (
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
                <input
                  type="text"
                  value={transferSearch}
                  onChange={e => setTransferSearch(e.target.value)}
                  placeholder={isAr ? 'بحث برقم القيد أو الصنف أو المرجع...' : 'Search entry #, item, ref...'}
                  className={`w-full py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:border-indigo-500 ${
                    isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
                  }`}
                />
              </div>

              <div className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg text-[11px]">
                {(
                  [
                    { id: 'all', ar: 'الكل', en: 'All' },
                    { id: 'receipt', ar: 'استلام مواد', en: 'Receipt' },
                    { id: 'issue', ar: 'صرف مواد', en: 'Issue' },
                    { id: 'transfer', ar: 'نقل مواد', en: 'Transfer' }
                  ] as const
                ).map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setEntryTypeFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      entryTypeFilter === tab.id
                        ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 font-semibold shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    {isAr ? tab.ar : tab.en}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 self-end lg:self-auto">
              <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                <button
                  onClick={() => setTransferViewMode('table')}
                  title={isAr ? 'عرض الجدول' : 'Table View'}
                  className={`p-1.5 rounded-md transition-colors ${
                    transferViewMode === 'table'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setTransferViewMode('cards')}
                  title={isAr ? 'عرض الكروت' : 'Cards View'}
                  className={`p-1.5 rounded-md transition-colors ${
                    transferViewMode === 'cards'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <SelectionExportBar
            totalCount={filteredTransfers.length}
            selectedCount={visibleSelectedEntriesCount}
            onToggleSelectAll={handleToggleSelectAllEntries}
            onClearSelection={() => setSelectedEntryIds(new Set())}
            onExportExcel={() => {
              const { title, columns, rows } = buildEntriesExport();
              exportToExcel({
                fileName: `stock-movements-${new Date().toISOString().split('T')[0]}`,
                sheetName: title,
                columns,
                rows,
                isAr
              });
            }}
            onExportPdf={() => {
              const { title, columns, rows } = buildEntriesExport();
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
              const idsToDelete = filteredTransfers.filter(e => selectedEntryIds.has(e.id)).map(e => e.id);
              if (idsToDelete.length === 0) return;
              idsToDelete.forEach(id => deleteStockEntry(id));
              setSelectedEntryIds(prev => {
                const next = new Set(prev);
                idsToDelete.forEach(id => next.delete(id));
                return next;
              });
            }}
            isAr={isAr}
          />

          {filteredTransfers.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-400">
              {isAr ? 'لا توجد حركات مخزنية مسجلة' : 'No stock movements recorded'}
            </div>
          ) : transferViewMode === 'table' ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={allVisibleEntriesSelected}
                          onChange={handleToggleSelectAllEntries}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'رقم السند' : 'Entry #'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'نوع الحركة' : 'Movement Type'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'التاريخ' : 'Date'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الصنف' : 'Item'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'من مستودع' : 'From Warehouse'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'إلى مستودع' : 'To Warehouse'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الكمية' : 'Qty'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'القيمة الإجمالية' : 'Total Cost'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {filteredTransfers.map(entry => {
                      const srcWh = warehouses.find(w => w.id === entry.sourceWarehouseId);
                      const tgtWh = warehouses.find(w => w.id === entry.targetWarehouseId);
                      const isSelected = selectedEntryIds.has(entry.id);

                      return (
                        <tr
                          key={entry.id}
                          onClick={() => openEditEntryModal(entry)}
                          className={`transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-50/40 dark:bg-indigo-950/20'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleEntrySelect(entry.id)}
                              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-3 font-mono font-medium text-slate-900 dark:text-white">
                            <div>{entry.entryNumber}</div>
                            {entry.referenceDoc && (
                              <div className="text-[10px] text-slate-400">{entry.referenceDoc}</div>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            {entry.type === 'transfer' && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded">
                                <ArrowRightLeft className="w-3 h-3" />
                                <span>{isAr ? 'نقل مواد' : 'Transfer'}</span>
                              </span>
                            )}
                            {entry.type === 'receipt' && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
                                <ArrowDownToLine className="w-3 h-3" />
                                <span>{isAr ? 'استلام مواد' : 'Receipt'}</span>
                              </span>
                            )}
                            {entry.type === 'issue' && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded">
                                <ArrowUpFromLine className="w-3 h-3" />
                                <span>{isAr ? 'صرف مواد' : 'Issue'}</span>
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-slate-600 dark:text-slate-300 tabular-nums">
                            {entry.date}
                          </td>
                          <td className="py-3 px-3 font-medium text-slate-900 dark:text-white">
                            {(() => {
                              const lines = getStockEntryLines(entry);
                              if (lines.length <= 1) {
                                return <span>{entry.itemName}</span>;
                              }
                              return (
                                <div className="space-y-0.5">
                                  <div className="font-semibold">{formatStockEntryItemsSummary(entry, isAr)}</div>
                                  <div className="text-[10px] text-slate-400">
                                    {lines.map(l => `${l.itemName} (${l.quantity})`).join(' • ')}
                                  </div>
                                </div>
                              );
                            })()}
                          </td>
                          <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                            {srcWh ? srcWh.name : entry.sourceWarehouseId || '—'}
                          </td>
                          <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                            {tgtWh ? tgtWh.name : entry.targetWarehouseId || '—'}
                          </td>
                          <td className="py-3 px-3 text-end font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                            {entry.quantity}
                          </td>
                          <td className="py-3 px-3 text-end font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                            {formatCurrency(entry.totalCost)}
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
              {filteredTransfers.map(entry => {
                const srcWh = warehouses.find(w => w.id === entry.sourceWarehouseId);
                const tgtWh = warehouses.find(w => w.id === entry.targetWarehouseId);
                const isSelected = selectedEntryIds.has(entry.id);

                return (
                  <div
                    key={entry.id}
                    onClick={() => openEditEntryModal(entry)}
                    className={`p-5 bg-white dark:bg-slate-900 border rounded-xl space-y-3 transition-colors shadow-xs cursor-pointer ${
                      isSelected
                        ? 'border-indigo-500 ring-1 ring-indigo-500/30 bg-indigo-50/20 dark:bg-indigo-950/10'
                        : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onClick={e => e.stopPropagation()}
                          onChange={() => toggleEntrySelect(entry.id)}
                          className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <div>
                          <span className="font-mono font-bold text-xs text-slate-900 dark:text-white">{entry.entryNumber}</span>
                          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                            {formatStockEntryItemsSummary(entry, isAr)}
                          </div>
                          {getStockEntryLines(entry).length > 1 && (
                            <div className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">
                              {getStockEntryLines(entry).map(l => `${l.itemName} × ${l.quantity}`).join(' • ')}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {entry.type === 'transfer' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded">
                            <ArrowRightLeft className="w-3 h-3" />
                            <span>{isAr ? 'نقل مواد' : 'Transfer'}</span>
                          </span>
                        )}
                        {entry.type === 'receipt' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
                            <ArrowDownToLine className="w-3 h-3" />
                            <span>{isAr ? 'استلام مواد' : 'Receipt'}</span>
                          </span>
                        )}
                        {entry.type === 'issue' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded">
                            <ArrowUpFromLine className="w-3 h-3" />
                            <span>{isAr ? 'صرف مواد' : 'Issue'}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-xs text-slate-500 space-y-1">
                      <div className="flex justify-between">
                        <span>{isAr ? 'من:' : 'From:'} {srcWh ? srcWh.name : entry.sourceWarehouseId || '—'}</span>
                        <span>{isAr ? 'إلى:' : 'To:'} {tgtWh ? tgtWh.name : entry.targetWarehouseId || '—'}</span>
                      </div>
                      <div className="text-[11px] text-slate-400">{entry.date}</div>
                    </div>

                    <div className="p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-lg flex items-center justify-between text-xs font-medium pt-2">
                      <div>
                        <span className="text-slate-500">{isAr ? 'الكمية:' : 'Qty:'}</span>
                        <div className="font-bold text-slate-900 dark:text-white font-mono">{entry.quantity}</div>
                      </div>
                      <div className="text-end">
                        <span className="text-slate-500">{isAr ? 'القيمة:' : 'Cost:'}</span>
                        <div className="font-bold text-slate-900 dark:text-white font-mono">{formatCurrency(entry.totalCost)}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 4: STOCK RECONCILIATION */}
      {activeSubTab === 'reconciliation' && (
        <StockReconciliationTab
          externalOpenSignal={reconciliationOpenSignal}
          externalInitialPurpose={reconciliationInitialPurpose}
        />
      )}

      {/* SUB-TAB 5: STOCK BALANCE */}
      {activeSubTab === 'balance' && <StockBalanceTab />}

      {/* SUB-TAB 6: PRICE LISTS */}
      {activeSubTab === 'price_lists' && <PriceListsManager mode="both" />}

      {/* SUB-TAB 7: STOCK REPORTS */}
      {activeSubTab === 'reports' && canViewStockReports && <StockReportsTab />}

      {/* SUB-TAB 8: STOCK SETTINGS */}
      {activeSubTab === 'settings' && canAccessStockSettings && <StockSettingsTab />}

      {/* MODALS */}
      {/* 1. Add / Edit Warehouse */}
      {isWarehouseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingWarehouse
                  ? (isAr ? 'تعديل بيانات المستودع' : 'Edit Warehouse')
                  : (isAr ? 'إضافة مستودع' : 'Add Warehouse')}
              </h3>
              <div className="flex items-center gap-1.5 shrink-0">
                {editingWarehouse && (
                  confirmDeleteWh ? (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800">
                      <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                        {isAr ? 'تأكيد الحذف؟' : 'Confirm?'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          deleteWarehouse(editingWarehouse.id);
                          setConfirmDeleteWh(false);
                          setIsWarehouseModalOpen(false);
                          setEditingWarehouse(null);
                        }}
                        className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold"
                      >
                        {isAr ? 'نعم' : 'Yes'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteWh(false)}
                        className="px-2 py-0.5 rounded text-slate-600 dark:text-slate-300 text-[11px]"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteWh(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button
                  onClick={() => {
                    setIsWarehouseModalOpen(false);
                    setEditingWarehouse(null);
                  }}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveWarehouse} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'اسم المستودع' : 'Warehouse Name'}
                </label>
                <input
                  type="text"
                  required
                  value={whName}
                  onChange={e => setWhName(e.target.value)}
                  placeholder="e.g. مستودع فرع القاهرة"
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="hidden">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'كود المستودع' : 'Warehouse Code'}
                </label>
                <input
                  type="text"
                  required
                  readOnly
                  disabled
                  value={whCode}
                  title={isAr ? 'كود المستودع ثابت ولا يمكن تعديله' : 'Warehouse code is fixed and cannot be modified'}
                  placeholder="e.g. WH-CAI"
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'الموقع الجغرافي / العنوان' : 'Location'}
                </label>
                <input
                  type="text"
                  value={whLocation}
                  onChange={e => setWhLocation(e.target.value)}
                  placeholder="e.g. مدينة نصر - المنطقة الصناعية"
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'أمين المستودع' : 'Manager Name'}
                </label>
                <input
                  type="text"
                  value={whManager}
                  onChange={e => setWhManager(e.target.value)}
                  placeholder="e.g. م. أحمد صبري"
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              {whSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{whSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsWarehouseModalOpen(false);
                    setEditingWarehouse(null);
                  }}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs"
                >
                  {isAr ? 'حفظ' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Add / Edit Multi-Item Stock Entry Modal (Receipt / Issue / Transfer) */}
      {isTransferModalOpen && (() => {
        const totalEntryUnits = entryItems.reduce((s, l) => s + (Number(l.quantity) || 0), 0);
        const totalEntryValue = entryItems.reduce((s, l) => s + (Number(l.totalCost) || 0), 0);
        const srcSummary = entrySourceWh
          ? calculateWarehouseInventorySummary(inventory, entrySourceWh, warehouses)
          : null;
        const tgtSummary = entryTargetWh
          ? calculateWarehouseInventorySummary(inventory, entryTargetWh, warehouses)
          : null;
        const productOptions = inventory
          .filter(i => i.type !== 'service')
          .map(item => ({
            value: item.id,
            label: `[${item.sku}] ${item.name}`
          }));
        const warehouseOptions = warehouses.map(w => ({
          value: w.id,
          label: `${w.code} - ${w.name}`
        }));

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
            <div className="w-full max-w-3xl max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 shrink-0 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {editingEntry
                        ? (isAr ? `تعديل قيد مخزون (${editingEntry.entryNumber})` : `Edit Stock Entry (${editingEntry.entryNumber})`)
                        : (isAr ? 'قيد مخزون جديد' : 'New Stock Entry')}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {editingEntry && (
                      <button
                        type="button"
                        onClick={() => setPrintingEntry(editingEntry)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 rounded-lg transition-colors"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{isAr ? 'طباعة' : 'Print'}</span>
                      </button>
                    )}
                    {editingEntry && (
                      confirmDeleteEntry ? (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800">
                          <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                            {isAr ? 'تأكيد حذف القيد؟' : 'Confirm?'}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              deleteStockEntry(editingEntry.id);
                              setConfirmDeleteEntry(false);
                              setIsTransferModalOpen(false);
                              setEditingEntry(null);
                            }}
                            className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold"
                          >
                            {isAr ? 'نعم' : 'Yes'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteEntry(false)}
                            className="px-2 py-0.5 rounded text-slate-600 dark:text-slate-300 text-[11px]"
                          >
                            {isAr ? 'إلغاء' : 'Cancel'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteEntry(true)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{isAr ? 'حذف القيد' : 'Delete'}</span>
                        </button>
                      )
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setIsTransferModalOpen(false);
                        setEditingEntry(null);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors shrink-0"
                      aria-label={isAr ? 'إغلاق' : 'Close'}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span>{isAr ? 'الشركة:' : 'Company:'}</span>
                      <select
                        value={activeCompany.id}
                        onChange={e => {
                          const nextId = e.target.value;
                          const nextBranches = getCompanyBranches(nextId).filter(
                            b => b.isActive && (!currentUser?.allowedBranchIds || currentUser.allowedBranchIds.includes(b.id))
                          );
                          const nextDef = nextBranches.find(b => b.isDefault) || nextBranches[0];
                          switchCompany(nextId, { preserveModal: true });
                          setEntryBranchId(nextDef?.id || '');
                          setEntrySourceWh(nextDef?.warehouseId || '');
                          setEntryTargetWh(nextDef?.warehouseId || '');
                        }}
                        aria-label={isAr ? 'تغيير الشركة' : 'Change Company'}
                        className="px-2 py-0.5 text-[11px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-indigo-500"
                      >
                        {allowedCompanies.map(c => (
                          <option key={c.id} value={c.id}>
                            {isAr ? c.settings.name : c.settings.nameEn || c.settings.name} ({c.settings.currency})
                          </option>
                        ))}
                      </select>
                    </div>

                    {(branches.length > 0 || entryBranchId) && (
                      <div className="flex items-center gap-1.5 min-w-[200px]">
                        <GitBranch className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                        <span>{isAr ? 'الفرع:' : 'Branch:'}</span>
                        <div className="flex-1 min-w-[165px]">
                          <SelectOrAdd
                            entityType="branch"
                            compact
                            value={entryBranchId}
                            placeholder={isAr ? '-- بدون فرع --' : '-- No Branch --'}
                            onChange={val => {
                              const chosen = branches.find(b => b.id === val);
                              setEntryBranchId(val);
                              if (chosen?.warehouseId) {
                                if (entryType === 'receipt') setEntryTargetWh(chosen.warehouseId);
                                else setEntrySourceWh(chosen.warehouseId);
                              }
                            }}
                            onCreated={chosen => {
                              if (chosen?.warehouseId) {
                                if (entryType === 'receipt') setEntryTargetWh(chosen.warehouseId);
                                else setEntrySourceWh(chosen.warehouseId);
                              }
                            }}
                            options={branches
                              .filter(b => b.isActive || b.id === entryBranchId)
                              .map(b => ({
                                value: b.id,
                                label: `${isAr ? b.nameAr : b.nameEn || b.nameAr} (${b.code})`
                              }))}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isAr
                      ? 'استلام مواد إلى مستودع، أو صرف مواد من مستودع، أو نقل أصناف متعددة بين مستودعين'
                      : 'Multi-item Material Receipt, Material Issue, or Transfer between warehouses'}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveStockEntry} className="flex-1 overflow-y-auto p-6 space-y-4">
                {entryError && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{entryError}</span>
                  </div>
                )}

                {/* Entry Type Selector (3 States) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {isAr ? 'نوع القيد المخزني' : 'Stock Entry Type'}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEntryType('receipt');
                        setEntryError(null);
                      }}
                      className={`flex flex-col items-center gap-1 p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                        entryType === 'receipt'
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/30'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                      }`}
                    >
                      <ArrowDownToLine className="w-4 h-4" />
                      <span>{isAr ? 'استلام مواد' : 'Material Receipt'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEntryType('issue');
                        setEntryError(null);
                      }}
                      className={`flex flex-col items-center gap-1 p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                        entryType === 'issue'
                          ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-700 dark:text-rose-300 ring-1 ring-rose-500/30'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                      }`}
                    >
                      <ArrowUpFromLine className="w-4 h-4" />
                      <span>{isAr ? 'صرف مواد' : 'Material Issue'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEntryType('transfer');
                        setEntryError(null);
                        if (entryTargetWh === entrySourceWh && warehouses.length > 1) {
                          const alt = warehouses.find(w => w.id !== entrySourceWh);
                          if (alt) setEntryTargetWh(alt.id);
                        }
                      }}
                      className={`flex flex-col items-center gap-1 p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                        entryType === 'transfer'
                          ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-500 text-indigo-700 dark:text-indigo-300 ring-1 ring-indigo-500/30'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                      }`}
                    >
                      <ArrowRightLeft className="w-4 h-4" />
                      <span>{isAr ? 'نقل مواد' : 'Material Transfer'}</span>
                    </button>
                  </div>
                </div>

                {/* Date & Reference */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'تاريخ القيد' : 'Entry Date'}
                    </label>
                    <input
                      type="date"
                      required
                      value={entryDate}
                      onChange={e => setEntryDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'رقم المرجع (اختياري)' : 'Reference Doc (Optional)'}
                    </label>
                    <input
                      type="text"
                      value={entryReference}
                      onChange={e => setEntryReference(e.target.value)}
                      placeholder="e.g. PO-104 / REQ-12"
                      className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                {/* Conditional Warehouses with Search + Quick-Add (SelectOrAdd) */}
                <div className={`grid gap-3 ${entryType === 'transfer' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                  {(entryType === 'issue' || entryType === 'transfer') && (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {entryType === 'issue'
                          ? (isAr ? 'مستودع المصدر (الصرف منه)' : 'Source Warehouse (Issue From)')
                          : (isAr ? 'من المستودع المصدر' : 'Source Warehouse (From)')}{' '}
                        <span className="text-rose-500">*</span>
                      </label>
                      <SelectOrAdd
                        entityType="warehouse"
                        value={entrySourceWh}
                        onChange={val => {
                          setEntrySourceWh(val);
                          setEntryError(null);
                        }}
                        placeholder={isAr ? 'ابحث عن المستودع أو أضف جديد...' : 'Search or add warehouse...'}
                        options={warehouseOptions}
                      />
                      {srcSummary && (
                        <div className="text-[11px] text-slate-500 flex items-center justify-between pt-0.5">
                          <span>{isAr ? 'إجمالي الرصيد المتاح بالمستودع:' : 'Total warehouse units:'}</span>
                          <span className="font-mono font-bold text-slate-900 dark:text-white">
                            {srcSummary.totalUnits} {isAr ? 'وحدة' : 'units'}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {(entryType === 'receipt' || entryType === 'transfer') && (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {entryType === 'receipt'
                          ? (isAr ? 'المستودع الموجه إليه (الاستلام فيه)' : 'Target Warehouse (Receive Into)')
                          : (isAr ? 'إلى المستودع الوجهة الثانية' : 'Target Warehouse (To)')}{' '}
                        <span className="text-rose-500">*</span>
                      </label>
                      <SelectOrAdd
                        entityType="warehouse"
                        value={entryTargetWh}
                        onChange={val => {
                          setEntryTargetWh(val);
                          setEntryError(null);
                        }}
                        placeholder={isAr ? 'ابحث عن المستودع أو أضف جديد...' : 'Search or add warehouse...'}
                        options={warehouseOptions}
                      />
                      {tgtSummary && (
                        <div className="text-[11px] text-slate-500 flex items-center justify-between pt-0.5">
                          <span>{isAr ? 'إجمالي الرصيد الحالي بالمستودع:' : 'Current warehouse units:'}</span>
                          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            {tgtSummary.totalUnits} {isAr ? 'وحدة' : 'units'}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Multi-Item Lines Table (Like Invoice Items) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                        {isAr ? 'أصناف القيد المخزني' : 'Stock Entry Items'}
                      </h4>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        {entryItems.length} {isAr ? 'سطر' : 'lines'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddEntryLine}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-950/70 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isAr ? 'إضافة صنف آخر' : 'Add Another Item'}</span>
                    </button>
                  </div>

                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                    <table className="w-full text-xs text-start">
                      <thead>
                        <tr className="bg-slate-100/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 font-semibold">
                          <th className="py-2 px-2.5 text-center w-9">#</th>
                          <th className="py-2 px-2.5 text-start min-w-[230px]">
                            {isAr ? 'الصنف المخزني (اختر أو أضف)' : 'Inventory Item (Select or Add)'}
                          </th>
                          <th className="py-2 px-2.5 text-center w-24">
                            {isAr ? 'الرصيد الحالي' : 'Wh Stock'}
                          </th>
                          <th className="py-2 px-2.5 text-center w-24">
                            {isAr ? 'الكمية' : 'Qty'}
                          </th>
                          <th className="py-2 px-2.5 text-end w-28">
                            {isAr ? 'تكلفة الوحدة' : 'Unit Cost'}
                          </th>
                          <th className="py-2 px-2.5 text-end w-28">
                            {isAr ? 'الإجمالي' : 'Total'}
                          </th>
                          <th className="py-2 px-2 w-10"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {entryItems.map((line, idx) => {
                          const rowItem = inventory.find(i => i.id === line.itemId);
                          const activeWhId = entryType === 'receipt' ? entryTargetWh : entrySourceWh;
                          const priorForItem =
                            editingEntry &&
                            (editingEntry.type === 'issue' || editingEntry.type === 'transfer') &&
                            editingEntry.sourceWarehouseId === activeWhId
                              ? getStockEntryLines(editingEntry)
                                  .filter(pl => pl.itemId === line.itemId)
                                  .reduce((s, pl) => s + (Number(pl.quantity) || 0), 0)
                              : 0;
                          const whBalance =
                            rowItem && activeWhId
                              ? getItemWarehouseQuantity(rowItem, activeWhId, warehouses) + priorForItem
                              : 0;
                          const totalRequestedForItem = line.itemId
                            ? entryItems
                                .filter(l => l.itemId === line.itemId)
                                .reduce((s, l) => s + (Number(l.quantity) || 0), 0)
                            : 0;
                          const isInsufficient =
                            (entryType === 'issue' || entryType === 'transfer') &&
                            Boolean(rowItem) &&
                            totalRequestedForItem > whBalance;

                          return (
                            <tr key={line.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                              <td className="p-2 text-center font-mono text-slate-400">{idx + 1}</td>
                              <td className="p-2">
                                <SelectOrAdd
                                  entityType="inventory_item"
                                  compact
                                  value={line.itemId}
                                  onChange={val => handleEntryLineItemChange(line.id, val)}
                                  placeholder={isAr ? 'ابحث عن الصنف أو أضف جديد...' : 'Search or add item...'}
                                  options={productOptions}
                                />
                              </td>
                              <td className="p-2 text-center">
                                {rowItem ? (
                                  <span
                                    className={`inline-block px-2 py-0.5 rounded font-mono font-bold text-[11px] tabular-nums ${
                                      isInsufficient
                                        ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                    }`}
                                  >
                                    {whBalance} {rowItem.unit}
                                  </span>
                                ) : (
                                  <span className="text-slate-400">—</span>
                                )}
                              </td>
                              <td className="p-2">
                                <NumericInput
                                  min={1}
                                  required
                                  value={line.quantity}
                                  onChange={val => handleEntryLineFieldChange(line.id, 'quantity', String(val))}
                                  className="w-full px-2 py-1.5 text-xs text-center font-mono font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white tabular-nums"
                                />
                              </td>
                              <td className="p-2">
                                <NumericInput
                                  min={0}
                                  value={line.unitCost}
                                  onChange={val => handleEntryLineFieldChange(line.id, 'unitCost', String(val))}
                                  className="w-full px-2 py-1.5 text-xs text-end font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white tabular-nums"
                                />
                              </td>
                              <td className="p-2 text-end font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                                {formatCurrency(line.totalCost)}
                              </td>
                              <td className="p-2 text-center">
                                <button
                                  type="button"
                                  disabled={entryItems.length <= 1}
                                  onClick={() => handleRemoveEntryLine(line.id)}
                                  title={isAr ? 'حذف السطر' : 'Remove line'}
                                  className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30 disabled:cursor-not-allowed rounded transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Entry Totals Summary Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/50 text-xs">
                    <div className="flex items-center gap-4">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">{isAr ? 'عدد الأصناف:' : 'Items Count:'} </span>
                        <span className="font-bold text-slate-900 dark:text-white font-mono">
                          {entryItems.filter(l => l.itemId).length}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">{isAr ? 'إجمالي الكميات:' : 'Total Units:'} </span>
                        <span className="font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                          {totalEntryUnits}
                        </span>
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">{isAr ? 'إجمالي قيمة القيد:' : 'Entry Total Value:'} </span>
                      <span className="text-sm font-black font-mono text-indigo-700 dark:text-indigo-300 tabular-nums">
                        {formatCurrency(totalEntryValue)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'ملاحظات القيد' : 'Movement Notes'}
                  </label>
                  <input
                    type="text"
                    value={entryNotes}
                    onChange={e => setEntryNotes(e.target.value)}
                    placeholder={isAr ? 'بيان الحركة المخزنية...' : 'Movement notes...'}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>

                <AttachmentsField
                  attachments={entryAttachments}
                  onChange={setEntryAttachments}
                  compact
                />

                {entrySaveNotice && (
                  <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{entrySaveNotice}</span>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setIsTransferModalOpen(false);
                      setEditingEntry(null);
                    }}
                    className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                  >
                    {isAr ? 'إغلاق' : 'Close'}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs"
                  >
                    {editingEntry ? (isAr ? 'حفظ التعديلات' : 'Update Entry') : (isAr ? 'اعتماد القيد' : 'Save Entry')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}
      {printingEntry && (
        <DocumentPrintModal
          doc={mapStockEntryToPrintable(printingEntry, warehouses, isAr)}
          onClose={() => setPrintingEntry(null)}
          titleAr={`معاينة حركة مخزنية: ${printingEntry.entryNumber}`}
          titleEn={`Stock Entry Preview: ${printingEntry.entryNumber}`}
          elementId="printable-document"
        />
      )}
    </div>
  );
};
