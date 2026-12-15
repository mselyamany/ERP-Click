import React, { useEffect, useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import {
  BillOfMaterials,
  BomItemLine,
  WorkOrder,
  WorkOrderScrapItem,
  WorkOrderStatus,
  Workstation,
  JobCard,
  JobCardStatus,
  AttachmentItem
} from '../../types/erp';
import { AttachmentsField } from '../../components/Common/AttachmentsField';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { ModuleSettingsPanel } from '../../components/Common/ModuleSettingsPanel';
import { NumericInput } from '../../components/Common/NumericInput';
import { ReportDateRangeFilter, isDateInRange, formatReportPeriodLabel } from '../../components/Common/ReportDateRangeFilter';
import { DocumentPrintModal } from '../../components/Common/DocumentPrintModal';
import { SendActionMenu } from '../../components/Common/SendActionMenu';
import { ModuleSubTabsBar } from '../../components/Common/ModuleSubTabsBar';
import { mapBomToPrintable, mapWorkOrderToPrintable } from '../../utils/printableDocMappers';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';
import {
  Factory,
  Layers,
  Cog,
  ClipboardCheck,
  BarChart3,
  Plus,
  Search,
  CheckCircle2,
  Play,
  Pause,
  Trash2,
  X,
  PackageCheck,
  Printer,
  Clock,
  SlidersHorizontal,
  AlertTriangle,
  Ban
} from 'lucide-react';

export const ManufacturingModule: React.FC = () => {
  const {
    boms,
    addBom,
    updateBom,
    deleteBom,
    workOrders,
    addWorkOrder,
    updateWorkOrder,
    deleteWorkOrder,
    checkWorkOrderMaterials,
    transferWorkOrderMaterials,
    startWorkOrder,
    completeWorkOrder,
    cancelWorkOrder,
    workstations,
    addWorkstation,
    updateWorkstation,
    deleteWorkstation,
    jobCards,
    addJobCard,
    updateJobCard,
    deleteJobCard,
    inventory,
    warehouses,
    employees,
    settings,
    formatCurrency,
    manufacturingSubTab,
    setManufacturingSubTab,
    hasPermission,
    language
  } = useErp();

  const isAr = language === 'ar';
  const activeSubTab = manufacturingSubTab;
  const setActiveSubTab = setManufacturingSubTab;
  const canViewManufacturingReports = hasPermission('manufacturing', 'reports');
  const canManageManufacturingSettings = hasPermission('manufacturing', 'settings');

  useEffect(() => {
    if (
      (activeSubTab === 'reports' && !canViewManufacturingReports) ||
      (activeSubTab === 'settings' && !canManageManufacturingSettings)
    ) {
      setActiveSubTab('work_orders');
    }
  }, [activeSubTab, canViewManufacturingReports, canManageManufacturingSettings, setActiveSubTab]);

  const [searchTerm, setSearchTerm] = useState('');
  const [woStatusFilter, setWoStatusFilter] = useState<'all' | WorkOrderStatus>('all');
  const [selectedWoIds, setSelectedWoIds] = useState<Set<string>>(new Set());
  const [selectedBomIds, setSelectedBomIds] = useState<Set<string>>(new Set());
  const [selectedWsIds, setSelectedWsIds] = useState<Set<string>>(new Set());
  const [selectedJcIds, setSelectedJcIds] = useState<Set<string>>(new Set());

  // Reports date filter
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [printingWo, setPrintingWo] = useState<WorkOrder | null>(null);
  const [printingBom, setPrintingBom] = useState<BillOfMaterials | null>(null);

  // BOM Modal State
  const [isBomModalOpen, setIsBomModalOpen] = useState(false);
  const [editingBom, setEditingBom] = useState<BillOfMaterials | null>(null);
  const [confirmDeleteBom, setConfirmDeleteBom] = useState(false);
  const [bomSaveNotice, setBomSaveNotice] = useState<string | null>(null);
  const [bomNo, setBomNo] = useState('');
  const [bomItemId, setBomItemId] = useState('');
  const [bomItemName, setBomItemName] = useState('');
  const [bomQuantity, setBomQuantity] = useState(1);
  const [bomUom, setBomUom] = useState('وحدة');
  const [bomWarehouseId, setBomWarehouseId] = useState('');
  const [bomOperatingCost, setBomOperatingCost] = useState(0);
  const [bomIsActive, setBomIsActive] = useState(true);
  const [bomIsDefault, setBomIsDefault] = useState(true);
  const [bomDescription, setBomDescription] = useState('');
  const [bomAttachments, setBomAttachments] = useState<AttachmentItem[]>([]);
  const [bomItems, setBomItems] = useState<BomItemLine[]>([]);

  // Raw Material + Storable Inventory Options for BOM lines (raw_material first, then product)
  const rawMaterialOptions = useMemo(() => {
    return inventory
      .filter(it => it.type !== 'service')
      .slice()
      .sort((a, b) => {
        if (a.type === 'raw_material' && b.type !== 'raw_material') return -1;
        if (b.type === 'raw_material' && a.type !== 'raw_material') return 1;
        return a.name.localeCompare(b.name);
      })
      .map(it => {
        const whQty =
          bomWarehouseId && it.warehouseStocks && it.warehouseStocks[bomWarehouseId] !== undefined
            ? Number(it.warehouseStocks[bomWarehouseId]) || 0
            : it.stockQuantity || 0;
        const typeTag = it.type === 'raw_material' ? (isAr ? 'مادة خام' : 'Raw') : (isAr ? 'صنف مخزني' : 'Stock');
        return {
          value: it.id,
          label: `[${typeTag}] ${it.name} (${it.sku}) — ${isAr ? 'المتاح:' : 'Stock:'} ${whQty} ${it.unit}`
        };
      });
  }, [inventory, bomWarehouseId, isAr]);

  // Work Order Modal State
  const [isWoModalOpen, setIsWoModalOpen] = useState(false);
  const [editingWo, setEditingWo] = useState<WorkOrder | null>(null);
  const [confirmDeleteWo, setConfirmDeleteWo] = useState(false);
  const [confirmCancelWoId, setConfirmCancelWoId] = useState<string | null>(null);
  const [woAlert, setWoAlert] = useState<{
    type: 'error' | 'success';
    message: string;
    shortages?: {
      itemName: string;
      requiredQty: number;
      availableQty: number;
      shortageQty: number;
      unit: string;
      missingFromInventory?: boolean;
    }[];
  } | null>(null);
  const [woModalError, setWoModalError] = useState<{
    message: string;
    shortages?: {
      itemName: string;
      requiredQty: number;
      availableQty: number;
      shortageQty: number;
      unit: string;
      missingFromInventory?: boolean;
    }[];
  } | null>(null);
  const [woModalSuccess, setWoModalSuccess] = useState<string | null>(null);
  const [woSaveNotice, setWoSaveNotice] = useState<string | null>(null);
  const [woNo, setWoNo] = useState('');
  const [woBomId, setWoBomId] = useState('');
  const [woProdItemId, setWoProdItemId] = useState('');
  const [woProdItemName, setWoProdItemName] = useState('');
  const [woQty, setWoQty] = useState(1);
  const [woSourceWhId, setWoSourceWhId] = useState('');
  const [woTargetWhId, setWoTargetWhId] = useState('');
  const [woStartDate, setWoStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [woDeliveryDate, setWoDeliveryDate] = useState(new Date().toISOString().split('T')[0]);
  const [woStatus, setWoStatus] = useState<WorkOrderStatus>('not_started');
  const [woEstimatedCost, setWoEstimatedCost] = useState(0);
  const [woScrapItems, setWoScrapItems] = useState<WorkOrderScrapItem[]>([]);
  const [woNotes, setWoNotes] = useState('');
  const [woAttachments, setWoAttachments] = useState<AttachmentItem[]>([]);

  // Workstation Modal State
  const [isWsModalOpen, setIsWsModalOpen] = useState(false);
  const [editingWs, setEditingWs] = useState<Workstation | null>(null);
  const [confirmDeleteWs, setConfirmDeleteWs] = useState(false);
  const [wsSaveNotice, setWsSaveNotice] = useState<string | null>(null);
  const [wsCode, setWsCode] = useState('');
  const [wsNameAr, setWsNameAr] = useState('');
  const [wsNameEn, setWsNameEn] = useState('');
  const [wsType, setWsType] = useState('Assembly');
  const [wsElecRate, setWsElecRate] = useState(20);
  const [wsLaborRate, setWsLaborRate] = useState(80);
  const [wsRentRate, setWsRentRate] = useState(30);
  const [wsHours, setWsHours] = useState(8);
  const [wsCapacity, setWsCapacity] = useState(5);
  const [wsStatus, setWsStatus] = useState<Workstation['status']>('active');
  const [wsDesc, setWsDesc] = useState('');

  // Job Card Modal State
  const [isJcModalOpen, setIsJcModalOpen] = useState(false);
  const [editingJc, setEditingJc] = useState<JobCard | null>(null);
  const [confirmDeleteJc, setConfirmDeleteJc] = useState(false);
  const [jcSaveNotice, setJcSaveNotice] = useState<string | null>(null);
  const [jcNo, setJcNo] = useState('');
  const [jcWorkOrderId, setJcWorkOrderId] = useState('');
  const [jcOperation, setJcOperation] = useState('');
  const [jcWorkstationId, setJcWorkstationId] = useState('');
  const [jcEmployeeId, setJcEmployeeId] = useState('');
  const [jcForQty, setJcForQty] = useState(1);
  const [jcCompletedQty, setJcCompletedQty] = useState(0);
  const [jcMinutes, setJcMinutes] = useState(60);
  const [jcDate, setJcDate] = useState(new Date().toISOString().split('T')[0]);
  const [jcStatus, setJcStatus] = useState<JobCardStatus>('open');
  const [jcNotes, setJcNotes] = useState('');

  // KPIs
  const kpis = useMemo(() => {
    const activeWos = workOrders.filter(w => w.status === 'in_progress' || w.status === 'not_started').length;
    const completedWos = workOrders.filter(w => w.status === 'completed').length;
    const totalPlannedUnits = workOrders
      .filter(w => w.status !== 'cancelled')
      .reduce((s, w) => s + (w.qtyToManufacture || 0), 0);
    const totalProducedUnits = workOrders
      .filter(w => w.status !== 'cancelled')
      .reduce((s, w) => s + (w.producedQty || 0), 0);
    const activeBoms = boms.filter(b => b.isActive).length;
    const activeWs = workstations.filter(w => w.status === 'active').length;
    const totalProductionCost = workOrders
      .filter(w => w.status === 'completed' || w.status === 'in_progress')
      .reduce((s, w) => s + (w.actualCost || w.estimatedCost || 0), 0);

    return {
      activeWos,
      completedWos,
      totalPlannedUnits,
      totalProducedUnits,
      completionPct: totalPlannedUnits > 0 ? Math.round((totalProducedUnits / totalPlannedUnits) * 100) : 0,
      activeBoms,
      activeWs,
      totalProductionCost
    };
  }, [workOrders, boms, workstations]);

  const woStatusMeta: Record<WorkOrderStatus, { ar: string; en: string; cls: string }> = {
    draft: { ar: 'مسودة', en: 'Draft', cls: 'text-slate-600 dark:text-slate-400' },
    not_started: { ar: 'لم يبدأ', en: 'Not Started', cls: 'text-amber-600 dark:text-amber-400' },
    in_progress: { ar: 'قيد التنفيذ', en: 'In Progress', cls: 'text-indigo-600 dark:text-indigo-400' },
    completed: { ar: 'مكتمل', en: 'Completed', cls: 'text-emerald-600 dark:text-emerald-400' },
    stopped: { ar: 'متوقف', en: 'Stopped', cls: 'text-rose-600 dark:text-rose-400' },
    cancelled: { ar: 'ملغى', en: 'Cancelled', cls: 'text-slate-400 line-through' }
  };

  const filteredWorkOrders = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return workOrders.filter(w => {
      if (woStatusFilter !== 'all' && w.status !== woStatusFilter) return false;
      if (!q) return true;
      return (
        w.workOrderNo.toLowerCase().includes(q) ||
        w.productionItemName.toLowerCase().includes(q) ||
        (w.bomNo && w.bomNo.toLowerCase().includes(q))
      );
    });
  }, [workOrders, searchTerm, woStatusFilter]);

  const filteredBoms = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return boms.filter(b => {
      if (!q) return true;
      return b.bomNo.toLowerCase().includes(q) || b.itemName.toLowerCase().includes(q);
    });
  }, [boms, searchTerm]);

  const filteredWorkstations = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return workstations.filter(ws => {
      if (!q) return true;
      return (
        ws.code.toLowerCase().includes(q) ||
        ws.nameAr.toLowerCase().includes(q) ||
        (ws.nameEn && ws.nameEn.toLowerCase().includes(q))
      );
    });
  }, [workstations, searchTerm]);

  const filteredJobCards = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return jobCards.filter(jc => {
      if (!q) return true;
      return (
        jc.jobCardNo.toLowerCase().includes(q) ||
        jc.operationName.toLowerCase().includes(q) ||
        (jc.workOrderNo && jc.workOrderNo.toLowerCase().includes(q)) ||
        (jc.employeeName && jc.employeeName.toLowerCase().includes(q))
      );
    });
  }, [jobCards, searchTerm]);

  // BOM Modal Handlers
  const openAddBom = () => {
    const firstProd = inventory[0];
    const defaultWh = warehouses.find(w => w.isDefault) || warehouses[0];
    setEditingBom(null);
    setConfirmDeleteBom(false);
    setBomSaveNotice(null);
    setBomNo(`BOM-2026-${(boms.length + 1).toString().padStart(3, '0')}`);
    setBomItemId(firstProd?.id || '');
    setBomItemName(firstProd?.name || '');
    setBomQuantity(1);
    setBomUom(firstProd?.unit || (isAr ? 'وحدة' : 'Unit'));
    setBomWarehouseId(defaultWh?.id || '');
    setBomOperatingCost(0);
    setBomIsActive(true);
    setBomIsDefault(true);
    setBomDescription('');
    setBomAttachments([]);
    setBomItems([
      {
        id: 'bomi-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        itemId: '',
        itemCode: '',
        itemName: '',
        qty: 1,
        uom: isAr ? 'قطعة' : 'Pcs',
        rate: 0,
        amount: 0
      }
    ]);
    setIsBomModalOpen(true);
  };

  const openEditBom = (bom: BillOfMaterials) => {
    setEditingBom(bom);
    setConfirmDeleteBom(false);
    setBomSaveNotice(null);
    setBomNo(bom.bomNo);
    setBomItemId(bom.itemId || '');
    setBomItemName(bom.itemName);
    setBomQuantity(bom.quantity);
    setBomUom(bom.uom);
    setBomWarehouseId(bom.warehouseId || '');
    setBomOperatingCost(bom.operatingCost);
    setBomIsActive(bom.isActive);
    setBomIsDefault(bom.isDefault);
    setBomDescription(bom.description || '');
    setBomAttachments(bom.attachments || []);
    setBomItems(bom.items.length > 0 ? bom.items : []);
    setIsBomModalOpen(true);
  };

  const bomRawCost = bomItems.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.rate) || 0), 0);
  const bomTotalCost = bomRawCost + (Number(bomOperatingCost) || 0);
  const bomUnitCost = bomQuantity > 0 ? Math.round((bomTotalCost / bomQuantity) * 100) / 100 : bomTotalCost;

  const handleSaveBom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bomItemName.trim()) return;
    const wh = warehouses.find(w => w.id === bomWarehouseId);
    const cleanedItems = bomItems
      .map(it => {
        const inv = it.itemId ? inventory.find(x => x.id === it.itemId) : undefined;
        const resolvedName = (it.itemName || inv?.name || '').trim();
        const qty = Math.max(0.01, Number(it.qty) || 1);
        const rate = Math.max(0, Number(it.rate) || 0);
        return {
          ...it,
          itemId: inv?.id || it.itemId,
          itemCode: inv?.sku || it.itemCode,
          itemName: resolvedName,
          uom: it.uom || inv?.unit || (isAr ? 'قطعة' : 'Pcs'),
          qty,
          rate,
          amount: Math.round(qty * rate * 100) / 100
        };
      })
      .filter(it => it.itemName.length > 0);

    const payload = {
      bomNo: bomNo.trim() || `BOM-${Date.now().toString().slice(-4)}`,
      itemId: bomItemId || undefined,
      itemName: bomItemName.trim(),
      quantity: Math.max(1, Number(bomQuantity) || 1),
      uom: bomUom || (isAr ? 'وحدة' : 'Unit'),
      warehouseId: wh?.id,
      warehouseName: wh?.name,
      items: cleanedItems,
      rawMaterialCost: bomRawCost,
      operatingCost: Number(bomOperatingCost) || 0,
      totalCost: bomTotalCost,
      unitCost: bomUnitCost,
      isActive: bomIsActive,
      isDefault: bomIsDefault,
      description: bomDescription,
      attachments: bomAttachments
    };

    if (editingBom) {
      updateBom(editingBom.id, payload);
      setEditingBom({ ...editingBom, ...payload });
      setBomSaveNotice(isAr ? 'تم حفظ تعديلات قائمة المواد بنجاح' : 'BOM changes saved successfully');
    } else {
      const created = addBom(payload);
      setEditingBom(created);
      setBomNo(created.bomNo);
      setBomSaveNotice(isAr ? 'تم إنشاء وحفظ قائمة المواد بنجاح' : 'BOM created and saved successfully');
    }
  };

  // Work Order Modal Handlers
  const openAddWo = (presetBom?: BillOfMaterials) => {
    const chosenBom = presetBom || boms.find(b => b.isDefault && b.isActive) || boms[0];
    const defaultWh = warehouses.find(w => w.isDefault) || warehouses[0];
    const today = new Date().toISOString().split('T')[0];
    setEditingWo(null);
    setConfirmDeleteWo(false);
    setConfirmCancelWoId(null);
    setWoModalError(null);
    setWoModalSuccess(null);
    setWoSaveNotice(null);
    setWoSaveNotice(null);
    setWoNo(`MFG-WO-2026-${(workOrders.length + 1).toString().padStart(3, '0')}`);
    setWoBomId(chosenBom?.id || '');
    setWoProdItemId(chosenBom?.itemId || inventory[0]?.id || '');
    setWoProdItemName(chosenBom?.itemName || inventory[0]?.name || '');
    setWoQty(1);
    setWoSourceWhId(chosenBom?.warehouseId || defaultWh?.id || '');
    setWoTargetWhId(chosenBom?.warehouseId || defaultWh?.id || '');
    setWoStartDate(today);
    setWoDeliveryDate(today);
    setWoStatus('not_started');
    setWoEstimatedCost(chosenBom ? chosenBom.unitCost : 0);
    setWoScrapItems([]);
    setWoNotes('');
    setWoAttachments([]);
    setIsWoModalOpen(true);
  };

  const openEditWo = (wo: WorkOrder) => {
    setEditingWo(wo);
    setConfirmDeleteWo(false);
    setConfirmCancelWoId(null);
    setWoModalError(null);
    setWoModalSuccess(null);
    setWoNo(wo.workOrderNo);
    setWoBomId(wo.bomId || '');
    setWoProdItemId(wo.productionItemId || '');
    setWoProdItemName(wo.productionItemName);
    setWoQty(wo.qtyToManufacture);
    setWoSourceWhId(wo.sourceWarehouseId || '');
    setWoTargetWhId(wo.targetWarehouseId || '');
    setWoStartDate(wo.plannedStartDate);
    setWoDeliveryDate(wo.expectedDeliveryDate);
    setWoStatus(wo.status);
    setWoEstimatedCost(wo.estimatedCost);
    setWoScrapItems((wo.scrapItems || []).map(sc => ({ ...sc })));
    setWoNotes(wo.notes || '');
    setWoAttachments(wo.attachments || []);
    setIsWoModalOpen(true);
  };

  const woScrapTotal = useMemo(
    () =>
      Math.round(
        woScrapItems.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.unitCost) || 0), 0) * 100
      ) / 100,
    [woScrapItems]
  );

  const handleAddScrapItem = () => {
    setWoScrapItems(prev => [
      ...prev,
      {
        id: `scrap-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        itemId: '',
        itemName: '',
        sku: '',
        unit: isAr ? 'وحدة' : 'Unit',
        qty: 1,
        unitCost: 0,
        totalCost: 0,
        notes: ''
      }
    ]);
  };

  const handleScrapSelect = (idx: number, itemId: string) => {
    const inv = inventory.find(i => i.id === itemId);
    const bomMatch = boms.find(b => b.id === woBomId)?.items.find(l => l.itemId === itemId);
    setWoScrapItems(prev =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        if (!inv) return { ...row, itemId: '' };
        const rate = Number(bomMatch?.rate) || Number(inv.costPrice) || 0;
        const qty = Number(row.qty) || 1;
        return {
          ...row,
          itemId: inv.id,
          itemName: inv.name,
          sku: inv.sku,
          unit: inv.unit || row.unit,
          unitCost: rate,
          totalCost: Math.round(qty * rate * 100) / 100
        };
      })
    );
  };

  const handleScrapFieldChange = (
    idx: number,
    field: 'itemName' | 'qty' | 'unitCost' | 'notes',
    val: string | number
  ) => {
    setWoScrapItems(prev =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const next = { ...row, [field]: val };
        const q = Math.max(0, Number(next.qty) || 0);
        const c = Math.max(0, Number(next.unitCost) || 0);
        return {
          ...next,
          totalCost: Math.round(q * c * 100) / 100
        };
      })
    );
  };

  const liveEditingWo = useMemo(
    () => (editingWo ? workOrders.find(w => w.id === editingWo.id) || editingWo : null),
    [editingWo, workOrders]
  );

  const handleWoBomChange = (selectedBomId: string) => {
    setWoBomId(selectedBomId);
    setWoModalError(null);
    const matched = boms.find(b => b.id === selectedBomId);
    if (matched) {
      setWoProdItemId(matched.itemId || '');
      setWoProdItemName(matched.itemName);
      if (matched.warehouseId) {
        setWoSourceWhId(matched.warehouseId);
        setWoTargetWhId(matched.warehouseId);
      }
      setWoEstimatedCost(Math.round(matched.unitCost * (woQty || 1) * 100) / 100);
    }
  };

  const woMaterialPreview = useMemo(() => {
    if (!isWoModalOpen || !woBomId) return null;
    return checkWorkOrderMaterials({
      bomId: woBomId,
      qty: Math.max(1, Number(woQty) || 1),
      sourceWarehouseId: woSourceWhId || undefined
    });
  }, [isWoModalOpen, woBomId, woQty, woSourceWhId, checkWorkOrderMaterials]);

  const handleTransferWoAction = (wo: WorkOrder) => {
    setWoModalError(null);
    setWoModalSuccess(null);
    const res = transferWorkOrderMaterials(wo.id);
    if (!res.ok) {
      setWoModalError({
        message:
          (isAr ? res.errorAr : res.errorEn) ||
          (isAr ? 'رصيد الخامات غير كافٍ لإتمام المخزون.' : 'Insufficient raw material stock for transfer.'),
        shortages: res.shortages
      });
      return;
    }
    setWoModalSuccess(
      isAr
        ? `تم إتمام المخزون وصرف الخامات لأمر التشغيل ${wo.workOrderNo} — يمكنك الآن الضغط على «البدء».`
        : `Materials transferred for ${wo.workOrderNo} — you can now click Start.`
    );
  };

  const handleStartWoAction = (wo: WorkOrder) => {
    setWoModalError(null);
    setWoModalSuccess(null);
    const res = startWorkOrder(wo.id);
    if (!res.ok) {
      setWoModalError({
        message:
          (isAr ? res.errorAr : res.errorEn) ||
          (isAr ? 'تعذر بدء أمر التشغيل.' : 'Could not start work order.'),
        shortages: res.shortages
      });
      return;
    }
    setWoStatus('in_progress');
    setWoModalSuccess(
      isAr
        ? `تم بدء أمر التشغيل ${wo.workOrderNo} — عند الانتهاء اضغط على «الإنهاء» لتوريد المنتج النهائي للمخزن.`
        : `Work order ${wo.workOrderNo} started — click Finish when production completes.`
    );
  };

  const buildCleanedScrapPayload = () => {
    const cleaned = woScrapItems
      .map(sc => {
        const inv = sc.itemId ? inventory.find(x => x.id === sc.itemId) : undefined;
        const name = (sc.itemName || inv?.name || '').trim();
        const qty = Math.max(0, Number(sc.qty) || 0);
        const unitCost = Math.max(0, Number(sc.unitCost) || 0);
        return {
          ...sc,
          itemId: inv?.id || sc.itemId || undefined,
          itemName: name,
          sku: inv?.sku || sc.sku,
          unit: sc.unit || inv?.unit || (isAr ? 'وحدة' : 'Unit'),
          qty,
          unitCost,
          totalCost: Math.round(qty * unitCost * 100) / 100
        };
      })
      .filter(sc => sc.itemName.length > 0 && sc.qty > 0);
    const totalScrap = Math.round(cleaned.reduce((s, x) => s + x.totalCost, 0) * 100) / 100;
    return { cleaned, totalScrap };
  };

  const handleCompleteWoAction = (wo: WorkOrder) => {
    setWoModalError(null);
    setWoModalSuccess(null);
    const { cleaned, totalScrap } = buildCleanedScrapPayload();
    const baseEst = Number(woEstimatedCost) || wo.estimatedCost || 0;
    updateWorkOrder(wo.id, {
      estimatedCost: baseEst,
      scrapItems: cleaned,
      scrapCost: totalScrap,
      actualCost:
        totalScrap > 0 || wo.status === 'completed'
          ? Math.round((baseEst + totalScrap) * 100) / 100
          : wo.actualCost
    });
    const res = completeWorkOrder(wo.id);
    if (!res.ok) {
      setWoModalError({
        message:
          (isAr ? res.errorAr : res.errorEn) ||
          (isAr ? 'تعذر إنهاء أمر التشغيل.' : 'Could not finish work order.'),
        shortages: res.shortages
      });
      return;
    }
    setWoStatus('completed');
    setWoModalSuccess(
      isAr
        ? `تم إنهاء أمر التشغيل ${wo.workOrderNo} وتوريد المنتج النهائي إلى المستودع بنجاح.`
        : `Work order ${wo.workOrderNo} finished and finished goods added to stock.`
    );
  };

  const handleCancelWoAction = (wo: WorkOrder) => {
    setWoModalError(null);
    cancelWorkOrder(wo.id);
    setConfirmCancelWoId(null);
    setWoStatus('cancelled');
    const msg = isAr
      ? `تم إلغاء أمر التشغيل ${wo.workOrderNo} وإلغاء قيود الصرف وإعادة الكميات إلى المستودع.`
      : `Work order ${wo.workOrderNo} cancelled and linked stock entries reversed.`;
    setWoModalSuccess(msg);
    setWoAlert({
      type: 'success',
      message: msg
    });
  };

  const handleSaveWo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!woProdItemName.trim()) return;
    setWoModalError(null);
    setWoModalSuccess(null);

    const matchedBom = boms.find(b => b.id === woBomId);
    const srcWh = warehouses.find(w => w.id === woSourceWhId);
    const tgtWh = warehouses.find(w => w.id === woTargetWhId);
    const matchedProdInv =
      (woProdItemId && inventory.find(i => i.id === woProdItemId)) ||
      inventory.find(i => i.name.trim().toLowerCase() === woProdItemName.trim().toLowerCase());
    const qtyVal = Math.max(1, Number(woQty) || 1);
    const baseEstCost = Number(woEstimatedCost) || 0;
    const { cleaned: cleanedScrap, totalScrap } = buildCleanedScrapPayload();
    const computedActualCost =
      liveEditingWo?.status === 'completed' || totalScrap > 0
        ? Math.round((baseEstCost + totalScrap) * 100) / 100
        : liveEditingWo?.actualCost || 0;

    const payload = {
      workOrderNo: woNo.trim() || `MFG-WO-${Date.now().toString().slice(-4)}`,
      productionItemId: matchedProdInv?.id || woProdItemId || undefined,
      productionItemName: woProdItemName.trim(),
      bomId: matchedBom?.id,
      bomNo: matchedBom?.bomNo,
      qtyToManufacture: qtyVal,
      producedQty: liveEditingWo?.producedQty || 0,
      materialTransferredQty: liveEditingWo?.materialTransferredQty || 0,
      sourceWarehouseId: srcWh?.id,
      sourceWarehouseName: srcWh?.name,
      targetWarehouseId: tgtWh?.id,
      targetWarehouseName: tgtWh?.name,
      plannedStartDate: woStartDate,
      expectedDeliveryDate: woDeliveryDate,
      estimatedCost: baseEstCost,
      actualCost: computedActualCost,
      scrapItems: cleanedScrap,
      scrapCost: totalScrap,
      status: liveEditingWo ? liveEditingWo.status : woStatus === 'draft' ? ('draft' as WorkOrderStatus) : ('not_started' as WorkOrderStatus),
      notes: woNotes,
      attachments: woAttachments
    };

    if (!liveEditingWo) {
      const created = addWorkOrder(payload);
      setEditingWo(created);
      setWoNo(created.workOrderNo);
      const msg = isAr
        ? `تم إنشاء أمر التشغيل ${created.workOrderNo} — ابدأ بالضغط على «إتمام المخزون».`
        : `Work order ${created.workOrderNo} created — start with Stock Transfer.`;
      setWoModalSuccess(msg);
      setWoSaveNotice(msg);
      return;
    }

    updateWorkOrder(liveEditingWo.id, payload);
    setWoSaveNotice(isAr ? 'تم حفظ تعديلات أمر التشغيل بنجاح' : 'Work order changes saved successfully');
  };

  // Workstation Modal Handlers
  const openAddWs = () => {
    setEditingWs(null);
    setConfirmDeleteWs(false);
    setWsSaveNotice(null);
    setWsCode(`WS-${(workstations.length + 1).toString().padStart(2, '0')}`);
    setWsNameAr('');
    setWsNameEn('');
    setWsType('Assembly');
    setWsElecRate(20);
    setWsLaborRate(80);
    setWsRentRate(30);
    setWsHours(8);
    setWsCapacity(5);
    setWsStatus('active');
    setWsDesc('');
    setIsWsModalOpen(true);
  };

  const openEditWs = (ws: Workstation) => {
    setEditingWs(ws);
    setConfirmDeleteWs(false);
    setWsSaveNotice(null);
    setWsCode(ws.code);
    setWsNameAr(ws.nameAr);
    setWsNameEn(ws.nameEn || '');
    setWsType(ws.workstationType);
    setWsElecRate(ws.hourRateElectricity);
    setWsLaborRate(ws.hourRateLabor);
    setWsRentRate(ws.hourRateRent);
    setWsHours(ws.workingHoursPerDay);
    setWsCapacity(ws.productionCapacity);
    setWsStatus(ws.status);
    setWsDesc(ws.description || '');
    setIsWsModalOpen(true);
  };

  const handleSaveWs = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsNameAr.trim()) return;
    const totalHourRate = Number(wsElecRate) + Number(wsLaborRate) + Number(wsRentRate);
    const payload = {
      code: wsCode.trim() || `WS-${Date.now().toString().slice(-3)}`,
      nameAr: wsNameAr.trim(),
      nameEn: wsNameEn.trim(),
      workstationType: wsType.trim() || 'Assembly',
      hourRateElectricity: Number(wsElecRate) || 0,
      hourRateLabor: Number(wsLaborRate) || 0,
      hourRateRent: Number(wsRentRate) || 0,
      totalHourRate,
      workingHoursPerDay: Number(wsHours) || 8,
      productionCapacity: Number(wsCapacity) || 1,
      status: wsStatus,
      description: wsDesc
    };
    if (editingWs) {
      updateWorkstation(editingWs.id, payload);
      setEditingWs({ ...editingWs, ...payload });
      setWsSaveNotice(isAr ? 'تم حفظ تعديلات محطة العمل بنجاح' : 'Workstation saved successfully');
    } else {
      const created = addWorkstation(payload);
      setEditingWs(created);
      setWsCode(created.code);
      setWsSaveNotice(isAr ? 'تم إضافة محطة العمل بنجاح' : 'Workstation created successfully');
    }
  };

  // Job Card Modal Handlers
  const openAddJc = () => {
    const firstWo = workOrders.find(w => w.status !== 'cancelled' && w.status !== 'completed') || workOrders[0];
    const firstWs = workstations[0];
    const firstEmp = employees[0];
    setEditingJc(null);
    setConfirmDeleteJc(false);
    setJcSaveNotice(null);
    setJcNo(`JC-2026-${(jobCards.length + 1).toString().padStart(3, '0')}`);
    setJcWorkOrderId(firstWo?.id || '');
    setJcOperation('');
    setJcWorkstationId(firstWs?.id || '');
    setJcEmployeeId(firstEmp?.id || '');
    setJcForQty(firstWo?.qtyToManufacture || 1);
    setJcCompletedQty(0);
    setJcMinutes(120);
    setJcDate(new Date().toISOString().split('T')[0]);
    setJcStatus('open');
    setJcNotes('');
    setIsJcModalOpen(true);
  };

  const openEditJc = (jc: JobCard) => {
    setEditingJc(jc);
    setConfirmDeleteJc(false);
    setJcSaveNotice(null);
    setJcNo(jc.jobCardNo);
    setJcWorkOrderId(jc.workOrderId || '');
    setJcOperation(jc.operationName);
    setJcWorkstationId(jc.workstationId || '');
    setJcEmployeeId(jc.employeeId || '');
    setJcForQty(jc.forQuantity);
    setJcCompletedQty(jc.completedQuantity);
    setJcMinutes(jc.timeSpentMinutes);
    setJcDate(jc.postingDate);
    setJcStatus(jc.status);
    setJcNotes(jc.notes || '');
    setIsJcModalOpen(true);
  };

  const handleSaveJc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jcOperation.trim()) return;
    const wo = workOrders.find(w => w.id === jcWorkOrderId);
    const ws = workstations.find(w => w.id === jcWorkstationId);
    const emp = employees.find(e2 => e2.id === jcEmployeeId);
    const payload = {
      jobCardNo: jcNo.trim() || `JC-${Date.now().toString().slice(-4)}`,
      workOrderId: wo?.id,
      workOrderNo: wo?.workOrderNo,
      operationName: jcOperation.trim(),
      workstationId: ws?.id,
      workstationName: ws ? (isAr ? ws.nameAr : ws.nameEn || ws.nameAr) : undefined,
      employeeId: emp?.id,
      employeeName: emp?.name,
      forQuantity: Math.max(1, Number(jcForQty) || 1),
      completedQuantity: Math.max(0, Number(jcCompletedQty) || 0),
      timeSpentMinutes: Math.max(0, Number(jcMinutes) || 0),
      postingDate: jcDate,
      status: jcStatus,
      notes: jcNotes
    };
    if (editingJc) {
      updateJobCard(editingJc.id, payload);
      setEditingJc({ ...editingJc, ...payload });
      setJcSaveNotice(isAr ? 'تم حفظ تعديلات بطاقة العمل بنجاح' : 'Job card saved successfully');
    } else {
      const created = addJobCard(payload);
      setEditingJc(created);
      setJcNo(created.jobCardNo);
      setJcSaveNotice(isAr ? 'تم إنشاء بطاقة العمل بنجاح' : 'Job card created successfully');
    }
  };

  const handleExportWorkOrders = (format: 'excel' | 'pdf') => {
    const target = getExportRecords(filteredWorkOrders, selectedWoIds);
    const columns = [
      { header: isAr ? 'رقم الأمر' : 'Work Order #', key: 'workOrderNo' },
      { header: isAr ? 'الصنف المصنّع' : 'Production Item', key: 'item' },
      { header: isAr ? 'قائمة المواد' : 'BOM', key: 'bomNo' },
      { header: isAr ? 'المخطط' : 'Planned Qty', key: 'qty' },
      { header: isAr ? 'المنتج' : 'Produced Qty', key: 'produced' },
      { header: isAr ? 'التكلفة التقديرية' : 'Est. Cost', key: 'cost' },
      { header: isAr ? 'الحالة' : 'Status', key: 'status' }
    ];
    const rows = target.map(w => ({
      workOrderNo: w.workOrderNo,
      item: w.productionItemName,
      bomNo: w.bomNo || '—',
      qty: w.qtyToManufacture,
      produced: w.producedQty,
      cost: format === 'pdf' ? formatCurrency(w.estimatedCost) : w.estimatedCost,
      status: isAr ? woStatusMeta[w.status].ar : woStatusMeta[w.status].en
    }));
    if (format === 'excel') {
      exportToExcel({ fileName: 'work_orders', sheetName: 'WorkOrders', columns, rows, isAr });
    } else {
      triggerPdfExport({
        title: isAr ? 'تقرير أوامر التشغيل والتصنيع' : 'Manufacturing Work Orders',
        companyName: isAr ? settings.name : settings.nameEn || settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber,
        isAr,
        columns,
        rows
      });
    }
  };

  const handleExportBoms = (format: 'excel' | 'pdf') => {
    const target = getExportRecords(filteredBoms, selectedBomIds);
    const columns = [
      { header: isAr ? 'رقم القائمة' : 'BOM #', key: 'bomNo' },
      { header: isAr ? 'المنتج النهائي' : 'Item', key: 'itemName' },
      { header: isAr ? 'تكلفة المواد' : 'Raw Material', key: 'raw' },
      { header: isAr ? 'تكلفة التشغيل' : 'Operating', key: 'op' },
      { header: isAr ? 'تكلفة الوحدة' : 'Unit Cost', key: 'unit' }
    ];
    const rows = target.map(b => ({
      bomNo: b.bomNo,
      itemName: b.itemName,
      raw: format === 'pdf' ? formatCurrency(b.rawMaterialCost) : b.rawMaterialCost,
      op: format === 'pdf' ? formatCurrency(b.operatingCost) : b.operatingCost,
      unit: format === 'pdf' ? formatCurrency(b.unitCost) : b.unitCost
    }));
    if (format === 'excel') {
      exportToExcel({ fileName: 'boms', sheetName: 'BOMs', columns, rows, isAr });
    } else {
      triggerPdfExport({
        title: isAr ? 'قوائم المواد' : 'Bills of Materials',
        companyName: isAr ? settings.name : settings.nameEn || settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber,
        isAr,
        columns,
        rows
      });
    }
  };

  const handleExportWorkstations = (format: 'excel' | 'pdf') => {
    const target = getExportRecords(filteredWorkstations, selectedWsIds);
    const columns = [
      { header: isAr ? 'الكود' : 'Code', key: 'code' },
      { header: isAr ? 'محطة العمل' : 'Workstation', key: 'name' },
      { header: isAr ? 'النوع' : 'Type', key: 'type' },
      { header: isAr ? 'تكلفة الساعة' : 'Hourly Rate', key: 'rate' },
      { header: isAr ? 'الطاقة اليومية' : 'Capacity', key: 'capacity' },
      { header: isAr ? 'الحالة' : 'Status', key: 'status' }
    ];
    const rows = target.map(ws => ({
      code: ws.code,
      name: isAr ? ws.nameAr : ws.nameEn || ws.nameAr,
      type: ws.workstationType,
      rate: format === 'pdf' ? formatCurrency(ws.totalHourRate) : ws.totalHourRate,
      capacity: ws.productionCapacity,
      status:
        ws.status === 'active'
          ? isAr ? 'نشطة' : 'Active'
          : ws.status === 'maintenance'
          ? isAr ? 'صيانة' : 'Maintenance'
          : isAr ? 'متوقفة' : 'Off'
    }));
    if (format === 'excel') {
      exportToExcel({ fileName: 'workstations', sheetName: 'Workstations', columns, rows, isAr });
    } else {
      triggerPdfExport({
        title: isAr ? 'محطات العمل وخطوط الإنتاج' : 'Manufacturing Workstations',
        companyName: isAr ? settings.name : settings.nameEn || settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber,
        isAr,
        columns,
        rows
      });
    }
  };

  const handleExportJobCards = (format: 'excel' | 'pdf') => {
    const target = getExportRecords(filteredJobCards, selectedJcIds);
    const columns = [
      { header: isAr ? 'رقم البطاقة' : 'Job Card #', key: 'jobCardNo' },
      { header: isAr ? 'العملية' : 'Operation', key: 'operation' },
      { header: isAr ? 'أمر التصنيع' : 'Work Order', key: 'workOrderNo' },
      { header: isAr ? 'المحطة' : 'Workstation', key: 'workstationName' },
      { header: isAr ? 'المنفذ' : 'Operator', key: 'employeeName' },
      { header: isAr ? 'المنجز' : 'Qty', key: 'qty' },
      { header: isAr ? 'الدقائق' : 'Minutes', key: 'minutes' }
    ];
    const rows = target.map(jc => ({
      jobCardNo: jc.jobCardNo,
      operation: jc.operationName,
      workOrderNo: jc.workOrderNo || '—',
      workstationName: jc.workstationName || '—',
      employeeName: jc.employeeName || '—',
      qty: `${jc.completedQuantity}/${jc.forQuantity}`,
      minutes: jc.timeSpentMinutes
    }));
    if (format === 'excel') {
      exportToExcel({ fileName: 'job_cards', sheetName: 'JobCards', columns, rows, isAr });
    } else {
      triggerPdfExport({
        title: isAr ? 'بطاقات العمل وأداء التشغيل' : 'Manufacturing Job Cards',
        companyName: isAr ? settings.name : settings.nameEn || settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber,
        isAr,
        columns,
        rows
      });
    }
  };

  const periodWos = workOrders.filter(w => isDateInRange(w.plannedStartDate, dateFrom, dateTo));
  const periodLabel = formatReportPeriodLabel(dateFrom, dateTo, isAr);

  return (
    <div className="space-y-6">
      {/* 1. TOP MODULE KPIS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'أوامر التشغيل النشطة' : 'Active Work Orders'}</span>
            <Factory className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
            {kpis.activeWos}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {kpis.completedWos} {isAr ? 'مكتمل' : 'completed'} · {workOrders.length} {isAr ? 'إجمالي' : 'total'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'الإنتاج الفعلي مقابل المخطط' : 'Produced Units'}</span>
            <PackageCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
            {kpis.totalProducedUnits} / {kpis.totalPlannedUnits}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
            {kpis.completionPct}% {isAr ? 'نسبة الإنجاز الإنتاجي' : 'production completion'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'قوائم المواد' : 'Bills of Materials'}</span>
            <Layers className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
            {kpis.activeBoms}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {formatCurrency(kpis.totalProductionCost)} {isAr ? 'تكلفة التصنيع' : 'production cost'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'محطات العمل النشطة' : 'Active Workstations'}</span>
            <Cog className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
            {kpis.activeWs}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {jobCards.length} {isAr ? 'بطاقة عمل مسجلة' : 'job cards logged'}
          </div>
        </div>
      </div>

      {/* 2. SUB-TABS NAVIGATION BAR */}
      <ModuleSubTabsBar
        activeId={activeSubTab}
        onSelect={setActiveSubTab}
        items={[
          { id: 'work_orders' as const, label: isAr ? 'أوامر التشغيل' : 'Work Orders', icon: Factory, count: workOrders.length },
          { id: 'boms' as const, label: isAr ? 'قوائم المواد' : 'Bill of Materials', icon: Layers, count: boms.length },
          { id: 'workstations' as const, label: isAr ? 'محطات العمل' : 'Workstations', icon: Cog, count: workstations.length },
          { id: 'job_cards' as const, label: isAr ? 'بطاقات العمل' : 'Job Cards', icon: ClipboardCheck, count: jobCards.length },
          ...(canViewManufacturingReports
            ? [{ id: 'reports' as const, label: isAr ? 'تقارير التصنيع' : 'Manufacturing Reports', icon: BarChart3 }]
            : []),
          ...(canManageManufacturingSettings
            ? [{ id: 'settings' as const, label: isAr ? 'الإعدادات' : 'Settings', icon: SlidersHorizontal }]
            : [])
        ]}
      />

      {/* 3. SUB-TAB VIEWPORTS */}
      {activeSubTab === 'work_orders' && (
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-64 max-w-full">
                <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder={isAr ? 'بحث برقم الأمر أو الصنف...' : 'Search work order or item...'}
                  className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-hidden focus:border-indigo-500"
                />
              </div>
              <select
                value={woStatusFilter}
                onChange={e => setWoStatusFilter(e.target.value as 'all' | WorkOrderStatus)}
                className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                <option value="all">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
                <option value="not_started">{isAr ? 'لم يبدأ' : 'Not Started'}</option>
                <option value="in_progress">{isAr ? 'قيد التنفيذ' : 'In Progress'}</option>
                <option value="completed">{isAr ? 'مكتمل' : 'Completed'}</option>
                <option value="stopped">{isAr ? 'متوقف' : 'Stopped'}</option>
                <option value="cancelled">{isAr ? 'ملغى' : 'Cancelled'}</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => openAddWo()}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'أمر تصنيع جديد' : 'New Work Order'}</span>
            </button>
          </div>

          {woAlert && (
            <div
              className={`rounded-xl border p-3.5 text-xs ${
                woAlert.type === 'error'
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                  : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  {woAlert.type === 'error' ? (
                    <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1.5">
                    <div className="font-semibold">{woAlert.message}</div>
                    {woAlert.shortages && woAlert.shortages.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {woAlert.shortages.map((sh, idx) => (
                          <div
                            key={`${sh.itemName}-${idx}`}
                            className="px-2.5 py-1 rounded-md bg-white/80 dark:bg-slate-900/80 border border-rose-200 dark:border-rose-800 text-[11px] font-medium"
                          >
                            <span className="font-bold">{sh.itemName}</span>
                            {' · '}
                            {sh.missingFromInventory
                              ? isAr
                                ? `غير موجود بالمخزون (المطلوب: ${sh.requiredQty} ${sh.unit})`
                                : `Not in inventory (Req: ${sh.requiredQty} ${sh.unit})`
                              : isAr
                              ? `المطلوب: ${sh.requiredQty} | المتاح: ${sh.availableQty} | العجز: ${sh.shortageQty} ${sh.unit}`
                              : `Req: ${sh.requiredQty} | Avail: ${sh.availableQty} | Short: ${sh.shortageQty} ${sh.unit}`}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setWoAlert(null)}
                  className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          <SelectionExportBar
            selectedCount={selectedWoIds.size}
            totalCount={filteredWorkOrders.length}
            onToggleSelectAll={() =>
              setSelectedWoIds(
                filteredWorkOrders.length > 0 && filteredWorkOrders.every(w => selectedWoIds.has(w.id))
                  ? new Set()
                  : new Set(filteredWorkOrders.map(w => w.id))
              )
            }
            onClearSelection={() => setSelectedWoIds(new Set())}
            onExportExcel={() => handleExportWorkOrders('excel')}
            onExportPdf={() => handleExportWorkOrders('pdf')}
            onDeleteSelected={() => {
              selectedWoIds.forEach(id => deleteWorkOrder(id));
              setSelectedWoIds(new Set());
            }}
            onDeleteAll={() => {
              filteredWorkOrders.forEach(w => deleteWorkOrder(w.id));
              setSelectedWoIds(new Set());
            }}
            isAr={isAr}
          />

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2.5 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={filteredWorkOrders.length > 0 && filteredWorkOrders.every(w => selectedWoIds.has(w.id))}
                      onChange={() => {
                        if (filteredWorkOrders.every(w => selectedWoIds.has(w.id))) {
                          setSelectedWoIds(new Set());
                        } else {
                          setSelectedWoIds(new Set(filteredWorkOrders.map(w => w.id)));
                        }
                      }}
                      className="w-4 h-4 rounded border-slate-300"
                    />
                  </th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'رقم الأمر' : 'WO #'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'المنتج / الصنف' : 'Production Item'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'قائمة المواد' : 'BOM'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'المنتج / المطلوب' : 'Progress'}</th>
                  <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'التكلفة التقديرية' : 'Est. Cost'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredWorkOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      {isAr ? 'لا توجد أوامر تصنيع مطابقة' : 'No matching work orders'}
                    </td>
                  </tr>
                ) : (
                  filteredWorkOrders.map(wo => {
                    const pct = wo.qtyToManufacture > 0 ? Math.min(100, Math.round((wo.producedQty / wo.qtyToManufacture) * 100)) : 0;
                    const meta = woStatusMeta[wo.status];
                    return (
                      <tr
                        key={wo.id}
                        onClick={() => openEditWo(wo)}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedWoIds.has(wo.id)}
                            onChange={() =>
                              setSelectedWoIds(prev => {
                                const next = new Set(prev);
                                if (next.has(wo.id)) next.delete(wo.id);
                                else next.add(wo.id);
                                return next;
                              })
                            }
                            className="w-4 h-4 rounded border-slate-300"
                          />
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                          {wo.workOrderNo}
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-900 dark:text-white">
                          <div>{wo.productionItemName}</div>
                          <div className="text-[11px] text-slate-400">
                            {wo.targetWarehouseName || '—'} · {wo.expectedDeliveryDate}
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-600 dark:text-slate-400">{wo.bomNo || '—'}</td>
                        <td className="py-3 px-3">
                          <div className="flex flex-col items-center gap-1">
                            <span className="font-mono tabular-nums font-semibold">
                              {wo.producedQty} / {wo.qtyToManufacture} ({pct}%)
                            </span>
                            <div className="w-24 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${wo.status === 'completed' ? 'bg-emerald-500' : 'bg-indigo-600'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-end font-mono tabular-nums font-semibold">
                          <div>{formatCurrency(wo.actualCost > 0 ? wo.actualCost : wo.estimatedCost)}</div>
                          {Number(wo.scrapCost) > 0 && (
                            <div className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                              {isAr ? `شامل هالك: ${formatCurrency(wo.scrapCost || 0)}` : `Incl. scrap: ${formatCurrency(wo.scrapCost || 0)}`}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <div className={`font-semibold ${meta.cls}`}>
                            {isAr ? meta.ar : meta.en}
                          </div>
                          {wo.materialTransferredQty > 0 && wo.status !== 'completed' && wo.status !== 'cancelled' && (
                            <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                              {isAr ? 'تم إتمام المخزون' : 'Materials Transferred'}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeSubTab === 'boms' && (
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-64 max-w-full">
              <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={isAr ? 'بحث في قوائم المواد...' : 'Search BOMs...'}
                className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
            <button
              type="button"
              onClick={openAddBom}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'إنشاء قائمة مواد' : 'New BOM'}</span>
            </button>
          </div>

          <SelectionExportBar
            selectedCount={selectedBomIds.size}
            totalCount={filteredBoms.length}
            onToggleSelectAll={() =>
              setSelectedBomIds(
                filteredBoms.length > 0 && filteredBoms.every(b => selectedBomIds.has(b.id))
                  ? new Set()
                  : new Set(filteredBoms.map(b => b.id))
              )
            }
            onClearSelection={() => setSelectedBomIds(new Set())}
            onExportExcel={() => handleExportBoms('excel')}
            onExportPdf={() => handleExportBoms('pdf')}
            onDeleteSelected={() => {
              selectedBomIds.forEach(id => deleteBom(id));
              setSelectedBomIds(new Set());
            }}
            onDeleteAll={() => {
              filteredBoms.forEach(b => deleteBom(b.id));
              setSelectedBomIds(new Set());
            }}
            isAr={isAr}
          />

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2.5 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={filteredBoms.length > 0 && filteredBoms.every(b => selectedBomIds.has(b.id))}
                      onChange={() => {
                        if (filteredBoms.every(b => selectedBomIds.has(b.id))) setSelectedBomIds(new Set());
                        else setSelectedBomIds(new Set(filteredBoms.map(b => b.id)));
                      }}
                      className="w-4 h-4 rounded border-slate-300"
                    />
                  </th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'رقم القائمة' : 'BOM #'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'المنتج النهائي' : 'Finished Item'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'المكونات' : 'Components'}</th>
                  <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'تكلفة المواد' : 'Raw Material'}</th>
                  <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'التشغيل' : 'Operating'}</th>
                  <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'تكلفة الوحدة' : 'Unit Cost'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredBoms.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      {isAr ? 'لا توجد قوائم مواد مسجلة' : 'No BOMs created yet'}
                    </td>
                  </tr>
                ) : (
                  filteredBoms.map(bom => (
                    <tr
                      key={bom.id}
                      onClick={() => openEditBom(bom)}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                    >
                      <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedBomIds.has(bom.id)}
                          onChange={() =>
                            setSelectedBomIds(prev => {
                              const next = new Set(prev);
                              if (next.has(bom.id)) next.delete(bom.id);
                              else next.add(bom.id);
                              return next;
                            })
                          }
                          className="w-4 h-4 rounded border-slate-300"
                        />
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                        {bom.bomNo}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900 dark:text-white">{bom.itemName}</div>
                        <div className="text-[11px] text-slate-400">
                          {bom.quantity} {bom.uom}
                          {bom.isDefault ? ` · ${isAr ? 'الافتراضية' : 'Default'}` : ''}
                          {!bom.isActive ? ` · ${isAr ? 'معطلة' : 'Inactive'}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums">{bom.items.length}</td>
                      <td className="py-3 px-3 text-end font-mono tabular-nums">{formatCurrency(bom.rawMaterialCost)}</td>
                      <td className="py-3 px-3 text-end font-mono tabular-nums">{formatCurrency(bom.operatingCost)}</td>
                      <td className="py-3 px-3 text-end font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(bom.unitCost)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeSubTab === 'workstations' && (
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-64 max-w-full">
              <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={isAr ? 'بحث في محطات العمل...' : 'Search workstations...'}
                className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
            <button
              type="button"
              onClick={openAddWs}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'إضافة محطة عمل' : 'New Workstation'}</span>
            </button>
          </div>

          <SelectionExportBar
            selectedCount={selectedWsIds.size}
            totalCount={filteredWorkstations.length}
            onToggleSelectAll={() =>
              setSelectedWsIds(
                filteredWorkstations.length > 0 && filteredWorkstations.every(ws => selectedWsIds.has(ws.id))
                  ? new Set()
                  : new Set(filteredWorkstations.map(ws => ws.id))
              )
            }
            onClearSelection={() => setSelectedWsIds(new Set())}
            onExportExcel={() => handleExportWorkstations('excel')}
            onExportPdf={() => handleExportWorkstations('pdf')}
            onDeleteSelected={() => {
              selectedWsIds.forEach(id => deleteWorkstation(id));
              setSelectedWsIds(new Set());
            }}
            onDeleteAll={() => {
              filteredWorkstations.forEach(ws => deleteWorkstation(ws.id));
              setSelectedWsIds(new Set());
            }}
            isAr={isAr}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredWorkstations.map(ws => (
              <div
                key={ws.id}
                onClick={() => openEditWs(ws)}
                className={`p-4 border rounded-xl cursor-pointer transition-colors space-y-2.5 ${
                  selectedWsIds.has(ws.id)
                    ? 'bg-indigo-50/40 dark:bg-indigo-950/20 border-indigo-400 dark:border-indigo-700'
                    : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="pt-0.5 shrink-0" onClick={e => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedWsIds.has(ws.id)}
                        onChange={() =>
                          setSelectedWsIds(prev => {
                            const next = new Set(prev);
                            if (next.has(ws.id)) next.delete(ws.id);
                            else next.add(ws.id);
                            return next;
                          })
                        }
                        className="w-4 h-4 rounded border-slate-300"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                        {ws.code} · {ws.workstationType}
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                        {isAr ? ws.nameAr : ws.nameEn || ws.nameAr}
                      </h4>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-semibold ${
                      ws.status === 'active'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : ws.status === 'maintenance'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {ws.status === 'active'
                      ? isAr
                        ? 'نشطة'
                        : 'Active'
                      : ws.status === 'maintenance'
                      ? isAr
                        ? 'صيانة'
                        : 'Maintenance'
                      : isAr
                      ? 'متوقفة'
                      : 'Off'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-700/60 text-[11px]">
                  <div>
                    <span className="text-slate-400 block">{isAr ? 'تكلفة الساعة' : 'Hourly Rate'}</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatCurrency(ws.totalHourRate)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">{isAr ? 'ساعات/يوم' : 'Hrs/Day'}</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                      {ws.workingHoursPerDay}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">{isAr ? 'الطاقة اليومية' : 'Capacity'}</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                      {ws.productionCapacity}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeSubTab === 'job_cards' && (
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-64 max-w-full">
              <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={isAr ? 'بحث في بطاقات العمل...' : 'Search job cards...'}
                className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
            <button
              type="button"
              onClick={openAddJc}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'بطاقة عمل جديدة' : 'New Job Card'}</span>
            </button>
          </div>

          <SelectionExportBar
            selectedCount={selectedJcIds.size}
            totalCount={filteredJobCards.length}
            onToggleSelectAll={() =>
              setSelectedJcIds(
                filteredJobCards.length > 0 && filteredJobCards.every(j => selectedJcIds.has(j.id))
                  ? new Set()
                  : new Set(filteredJobCards.map(j => j.id))
              )
            }
            onClearSelection={() => setSelectedJcIds(new Set())}
            onExportExcel={() => handleExportJobCards('excel')}
            onExportPdf={() => handleExportJobCards('pdf')}
            onDeleteSelected={() => {
              selectedJcIds.forEach(id => deleteJobCard(id));
              setSelectedJcIds(new Set());
            }}
            onDeleteAll={() => {
              filteredJobCards.forEach(j => deleteJobCard(j.id));
              setSelectedJcIds(new Set());
            }}
            isAr={isAr}
          />

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2.5 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={filteredJobCards.length > 0 && filteredJobCards.every(j => selectedJcIds.has(j.id))}
                      onChange={() => {
                        if (filteredJobCards.every(j => selectedJcIds.has(j.id))) setSelectedJcIds(new Set());
                        else setSelectedJcIds(new Set(filteredJobCards.map(j => j.id)));
                      }}
                      className="w-4 h-4 rounded border-slate-300"
                    />
                  </th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الرقم' : 'Card #'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'العملية التشغيلية' : 'Operation'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'أمر التصنيع / المحطة' : 'WO & Station'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الموظف المنفذ' : 'Operator'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'المنجز' : 'Qty'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الوقت (دقيقة)' : 'Minutes'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredJobCards.map(jc => (
                  <tr
                    key={jc.id}
                    onClick={() => openEditJc(jc)}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                  >
                    <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedJcIds.has(jc.id)}
                        onChange={() =>
                          setSelectedJcIds(prev => {
                            const next = new Set(prev);
                            if (next.has(jc.id)) next.delete(jc.id);
                            else next.add(jc.id);
                            return next;
                          })
                        }
                        className="w-4 h-4 rounded border-slate-300"
                      />
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">{jc.jobCardNo}</td>
                    <td className="py-3 px-3 font-medium text-slate-900 dark:text-white">{jc.operationName}</td>
                    <td className="py-3 px-3 text-slate-500">
                      {jc.workOrderNo || '—'} · {jc.workstationName || '—'}
                    </td>
                    <td className="py-3 px-3">{jc.employeeName || '—'}</td>
                    <td className="py-3 px-3 text-center font-mono tabular-nums">
                      {jc.completedQuantity} / {jc.forQuantity}
                    </td>
                    <td className="py-3 px-3 text-center font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {jc.timeSpentMinutes}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center font-semibold">
                      <span
                        className={
                          jc.status === 'completed'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : jc.status === 'in_progress'
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : jc.status === 'on_hold'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-600 dark:text-slate-400'
                        }
                      >
                        {jc.status === 'completed'
                          ? isAr
                            ? 'مكتمل'
                            : 'Completed'
                          : jc.status === 'in_progress'
                          ? isAr
                            ? 'قيد العمل'
                            : 'In Progress'
                          : jc.status === 'on_hold'
                          ? isAr
                            ? 'معلق'
                            : 'On Hold'
                          : isAr
                          ? 'مفتوح'
                          : 'Open'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeSubTab === 'reports' && canViewManufacturingReports && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl no-print">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'تقارير كفاءة التصنيع وتكلفة الإنتاج' : 'Manufacturing & Production Analytics'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{periodLabel}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <ReportDateRangeFilter
                dateFrom={dateFrom}
                dateTo={dateTo}
                onChangeFrom={setDateFrom}
                onChangeTo={setDateTo}
                onReset={() => {
                  setDateFrom('');
                  setDateTo('');
                }}
              />
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 py-1.5 px-3.5 rounded-lg text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 dark:bg-slate-700"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{isAr ? 'طباعة التقرير' : 'Print Report'}</span>
              </button>
            </div>
          </div>

          <div id="printable-report" className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-5">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              {isAr ? 'ملخص أوامر التشغيل حسب الحالة' : 'Work Orders Performance Summary'}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                {(['not_started', 'in_progress', 'completed', 'stopped'] as WorkOrderStatus[]).map(st => {
                  const list = periodWos.filter(w => w.status === st);
                  const pct = periodWos.length > 0 ? Math.round((list.length / periodWos.length) * 100) : 0;
                  return (
                    <div key={st} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className={`font-semibold ${woStatusMeta[st].cls}`}>
                          {isAr ? woStatusMeta[st].ar : woStatusMeta[st].en}
                        </span>
                        <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {list.length} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                  <span className="text-slate-500">{isAr ? 'إجمالي التكلفة التقديرية' : 'Estimated Production Cost'}</span>
                  <span className="font-mono font-bold tabular-nums">
                    {formatCurrency(periodWos.reduce((s, w) => s + w.estimatedCost, 0))}
                  </span>
                </div>
                <div className="flex justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                  <span className="text-slate-500">{isAr ? 'إجمالي التكلفة الفعلية المسجلة' : 'Actual Production Cost'}</span>
                  <span className="font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(periodWos.reduce((s, w) => s + w.actualCost, 0))}
                  </span>
                </div>
                <div className="flex justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                  <span className="text-slate-500">{isAr ? 'إجمالي ساعات العمل المسجلة' : 'Total Job Card Hours'}</span>
                  <span className="font-mono font-bold tabular-nums">
                    {Math.round((jobCards.reduce((s, j) => s + j.timeSpentMinutes, 0) / 60) * 10) / 10}{' '}
                    {isAr ? 'ساعة' : 'hrs'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'settings' && canManageManufacturingSettings && (
        <ModuleSettingsPanel moduleKey="manufacturing" />
      )}

      {/* BOM MODAL */}
      {isBomModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingBom ? (isAr ? 'تعديل قائمة المواد' : 'Edit BOM') : isAr ? 'قائمة مواد جديدة' : 'New Bill of Materials'}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingBom && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const targetBom = editingBom;
                        setIsBomModalOpen(false);
                        openAddWo(targetBom);
                        setActiveSubTab('work_orders');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 rounded-lg text-xs font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isAr ? 'أمر تصنيع' : 'Work Order'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrintingBom(editingBom)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-xs font-semibold"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{isAr ? 'طباعة' : 'Print'}</span>
                    </button>
                  </>
                )}
                {editingBom && (
                  confirmDeleteBom ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          deleteBom(editingBom.id);
                          setIsBomModalOpen(false);
                        }}
                        className="px-2.5 py-1.5 bg-rose-600 text-white rounded-lg text-xs font-semibold"
                      >
                        {isAr ? 'تأكيد الحذف النهائي' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteBom(false)}
                        className="px-2 py-1.5 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                      >
                        {isAr ? 'تراجع' : 'Back'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteBom(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg text-xs font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setIsBomModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <form onSubmit={handleSaveBom} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3">
                <div className="hidden">
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'رقم القائمة' : 'BOM #'}</label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={bomNo}
                    title={isAr ? 'رقم القائمة ثابت ولا يمكن تعديله' : 'BOM number is fixed and cannot be modified'}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'المنتج النهائي' : 'Finished Product'}</label>
                  <SelectOrAdd
                    entityType="inventory_item"
                    value={bomItemId}
                    placeholder={isAr ? '-- كتابة اسم منتج مخصص --' : '-- Custom Item --'}
                    onChange={val => {
                      const inv = inventory.find(i => i.id === val);
                      setBomItemId(val);
                      if (inv) {
                        setBomItemName(inv.name);
                        setBomUom(inv.unit || 'وحدة');
                      }
                    }}
                    onCreated={inv => {
                      setBomItemName(inv.name);
                      setBomUom(inv.unit || 'وحدة');
                    }}
                    options={inventory.map(it => ({ value: it.id, label: `${it.name} (${it.sku})` }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'اسم الصنف المصنع' : 'Item Name'}</label>
                  <input
                    type="text"
                    value={bomItemName}
                    onChange={e => setBomItemName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'الكمية القياسية' : 'Qty'}</label>
                  <NumericInput
                    min={1}
                    value={bomQuantity}
                    onChange={val => setBomQuantity(val)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'تكلفة التشغيل' : 'Operating Cost'}</label>
                  <NumericInput
                    min={0}
                    value={bomOperatingCost}
                    onChange={val => setBomOperatingCost(val)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                  />
                </div>
              </div>

              {/* Raw Materials Lines */}
              <div className="space-y-2.5 p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-700 dark:text-slate-200 block">
                      {isAr ? 'المواد الخام والمكونات الداخلة (من المخزن)' : 'Raw Materials & Components (From Warehouse)'}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {isAr
                        ? 'اختر المادة الخام من المخزن وسيتم جلب سعر التكلفة والوحدة مع إمكانية تعديل الكمية والتكلفة يدوياً.'
                        : 'Select raw material from stock; cost and unit auto-fill and remain editable.'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setBomItems(prev => [
                        ...prev,
                        {
                          id: 'bomi-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
                          itemId: '',
                          itemCode: '',
                          itemName: '',
                          qty: 1,
                          uom: isAr ? 'قطعة' : 'Pcs',
                          rate: 0,
                          amount: 0
                        }
                      ])
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/50 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إضافة مادة خام' : 'Add Material'}</span>
                  </button>
                </div>

                {bomItems.length > 0 && (
                  <div className="hidden sm:grid grid-cols-12 gap-2 px-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <div className="col-span-6">{isAr ? 'المادة الخام / الصنف المخزني' : 'Raw Material / Stock Item'}</div>
                    <div className="col-span-2">{isAr ? 'الكمية' : 'Qty'}</div>
                    <div className="col-span-2">{isAr ? 'سعر التكلفة' : 'Unit Cost'}</div>
                    <div className="col-span-2 text-center">{isAr ? 'الإجمالي / حذف' : 'Total / Del'}</div>
                  </div>
                )}

                {bomItems.map((line, idx) => (
                  <div key={line.id} className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-12 sm:col-span-6">
                      <SelectOrAdd
                        compact
                        entityType="inventory_item"
                        defaultItemType="raw_material"
                        value={line.itemId || ''}
                        options={rawMaterialOptions}
                        fallbackDisplay={line.itemName}
                        placeholder={isAr ? 'اختر مادة خام من المخزن...' : 'Select raw material from warehouse...'}
                        addNewLabel={isAr ? '+ إضافة مادة خام جديدة للمخزن' : '+ Add New Raw Material'}
                        onChange={val => {
                          const inv = inventory.find(x => x.id === val);
                          setBomItems(prev =>
                            prev.map((it, i) => {
                              if (i !== idx) return it;
                              if (!inv) {
                                return { ...it, itemId: '', itemCode: '' };
                              }
                              const nextRate = Number(inv.costPrice) || 0;
                              const nextQty = Number(it.qty) || 1;
                              return {
                                ...it,
                                itemId: inv.id,
                                itemCode: inv.sku,
                                itemName: inv.name,
                                uom: inv.unit || it.uom,
                                rate: nextRate,
                                amount: Math.round(nextQty * nextRate * 100) / 100
                              };
                            })
                          );
                        }}
                        onCreated={inv => {
                          setBomItems(prev =>
                            prev.map((it, i) => {
                              if (i !== idx) return it;
                              const nextRate = Number(inv.costPrice) || 0;
                              const nextQty = Number(it.qty) || 1;
                              return {
                                ...it,
                                itemId: inv.id,
                                itemCode: inv.sku,
                                itemName: inv.name,
                                uom: inv.unit || it.uom,
                                rate: nextRate,
                                amount: Math.round(nextQty * nextRate * 100) / 100
                              };
                            })
                          );
                        }}
                      />
                    </div>
                    <div className="col-span-4 sm:col-span-2">
                      <NumericInput
                        min={0.01}
                        value={line.qty}
                        onChange={qty => {
                          setBomItems(prev =>
                            prev.map((it, i) =>
                              i === idx ? { ...it, qty, amount: Math.round(qty * (it.rate || 0) * 100) / 100 } : it
                            )
                          );
                        }}
                        placeholder={isAr ? 'الكمية' : 'Qty'}
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                      />
                    </div>
                    <div className="col-span-5 sm:col-span-2">
                      <NumericInput
                        min={0}
                        value={line.rate}
                        onChange={rate => {
                          setBomItems(prev =>
                            prev.map((it, i) =>
                              i === idx ? { ...it, rate, amount: Math.round((it.qty || 0) * rate * 100) / 100 } : it
                            )
                          );
                        }}
                        placeholder={isAr ? 'التكلفة' : 'Cost'}
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-2 flex items-center justify-end gap-1">
                      <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300 truncate">
                        {formatCurrency((line.qty || 0) * (line.rate || 0))}
                      </span>
                      <button
                        type="button"
                        onClick={() => setBomItems(prev => prev.filter((_, i) => i !== idx))}
                        className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg shrink-0"
                        title={isAr ? 'حذف السطر' : 'Remove line'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl font-mono tabular-nums">
                <span>
                  {isAr ? 'تكلفة المواد:' : 'Materials:'} <strong>{formatCurrency(bomRawCost)}</strong>
                </span>
                <span>
                  {isAr ? 'الإجمالي:' : 'Total:'} <strong>{formatCurrency(bomTotalCost)}</strong>
                </span>
                <span className="text-emerald-600 dark:text-emerald-400">
                  {isAr ? 'تكلفة الوحدة:' : 'Unit Cost:'} <strong>{formatCurrency(bomUnitCost)}</strong>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={bomIsActive} onChange={e => setBomIsActive(e.target.checked)} />
                  <span>{isAr ? 'قائمة نشطة' : 'Active'}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={bomIsDefault} onChange={e => setBomIsDefault(e.target.checked)} />
                  <span>{isAr ? 'الافتراضية لهذا الصنف' : 'Default BOM'}</span>
                </label>
              </div>

              <AttachmentsField
                attachments={bomAttachments}
                onChange={setBomAttachments}
                title={isAr ? 'مرفقات ومخططات فنية' : 'BOM Attachments'}
              />

              {bomSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{bomSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsBomModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                >
                  {isAr ? 'حفظ القائمة' : 'Save BOM'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* WORK ORDER MODAL */}
      {isWoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {liveEditingWo
                    ? `${isAr ? 'أمر التشغيل' : 'Work Order'}: ${liveEditingWo.workOrderNo}`
                    : isAr
                    ? 'أمر تصنيع جديد'
                    : 'New Work Order'}
                </h3>
                {liveEditingWo && (
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 ${woStatusMeta[liveEditingWo.status].cls}`}
                  >
                    {isAr ? woStatusMeta[liveEditingWo.status].ar : woStatusMeta[liveEditingWo.status].en}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {liveEditingWo && (
                  confirmDeleteWo ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          deleteWorkOrder(liveEditingWo.id);
                          setIsWoModalOpen(false);
                        }}
                        className="px-2.5 py-1.5 bg-rose-600 text-white rounded-lg text-xs font-semibold"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteWo(false)}
                        className="px-2 py-1.5 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                      >
                        {isAr ? 'تراجع' : 'Back'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteWo(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg text-xs font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )
                )}
                {liveEditingWo && liveEditingWo.status !== 'cancelled' && (
                  confirmCancelWoId === liveEditingWo.id ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCancelWoAction(liveEditingWo)}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                      >
                        {isAr ? 'تأكيد إلغاء أمر التشغيل' : 'Confirm Cancel'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmCancelWoId(null)}
                        className="px-2 py-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs"
                      >
                        {isAr ? 'تراجع' : 'Back'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmCancelWoId(liveEditingWo.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-xs font-semibold"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>{isAr ? 'إلغاء أمر التشغيل' : 'Cancel Work Order'}</span>
                    </button>
                  )
                )}
                {liveEditingWo && (
                  <>
                    <SendActionMenu
                      docType="work_order"
                      variant="outline"
                      getPayload={() => ({
                        docData: liveEditingWo as unknown as Record<string, unknown>,
                        printableDoc: mapWorkOrderToPrintable(
                          liveEditingWo,
                          boms.find(b => b.id === liveEditingWo.bomId),
                          inventory,
                          isAr
                        ),
                        referenceId: liveEditingWo.id,
                        referenceName: liveEditingWo.workOrderNo,
                        defaultRecipientName: liveEditingWo.productionItemName,
                        defaultMessage: isAr
                          ? `أمر التشغيل رقم ${liveEditingWo.workOrderNo} — الصنف: ${liveEditingWo.productionItemName} (الكمية: ${liveEditingWo.qtyToManufacture}) من ${settings.name}.`
                          : `Work Order ${liveEditingWo.workOrderNo} — Item: ${liveEditingWo.productionItemName} (Qty: ${liveEditingWo.qtyToManufacture}) from ${settings.name}.`
                      })}
                    />
                    <button
                      type="button"
                      onClick={() => setPrintingWo(liveEditingWo)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{isAr ? 'طباعة' : 'Print'}</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setIsWoModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* TOP WORKFLOW ACTION BAR INSIDE WORK ORDER (1. إتمام المخزون -> 2. البدء -> 3. الإنهاء) */}
            {liveEditingWo && (() => {
              const linkedBom = liveEditingWo.bomId ? boms.find(b => b.id === liveEditingWo.bomId) : undefined;
              const hasMaterials = Boolean(linkedBom && linkedBom.items && linkedBom.items.some(it => Number(it.qty) > 0));
              const isTransferred = liveEditingWo.materialTransferredQty > 0;
              const isInProgress = liveEditingWo.status === 'in_progress';
              const isCompleted = liveEditingWo.status === 'completed';
              const isCancelled = liveEditingWo.status === 'cancelled';

              const canTransfer = !isCompleted && !isCancelled && !isTransferred && hasMaterials;
              const canStart =
                !isCompleted &&
                !isCancelled &&
                !isInProgress &&
                (isTransferred || !hasMaterials);
              const canFinish = isInProgress;

              return (
                <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={!canTransfer}
                      onClick={() => handleTransferWoAction(liveEditingWo)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        isTransferred || isCompleted
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 cursor-default'
                          : canTransfer
                          ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <PackageCheck className="w-3.5 h-3.5" />
                      <span>
                        {isTransferred || isCompleted
                          ? isAr
                            ? '✓ تم إتمام المخزون'
                            : '✓ Stock Completed'
                          : isAr
                          ? '1. إتمام المخزون'
                          : '1. Complete Stock'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={!canStart}
                      onClick={() => handleStartWoAction(liveEditingWo)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        isInProgress || isCompleted
                          ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 cursor-default'
                          : canStart
                          ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>
                        {isInProgress
                          ? isAr
                            ? '✓ قيد التنفيذ'
                            : '✓ In Progress'
                          : isCompleted
                          ? isAr
                            ? '✓ تم البدء'
                            : '✓ Started'
                          : isAr
                          ? '2. البدء'
                          : '2. Start'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={!canFinish}
                      onClick={() => handleCompleteWoAction(liveEditingWo)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        isCompleted
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 cursor-default'
                          : canFinish
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {isCompleted
                          ? isAr
                            ? '✓ تم الإنهاء والتوريد'
                            : '✓ Finished'
                          : isAr
                          ? '3. الإنهاء (توريد للمخزن)'
                          : '3. Finish (Add to Stock)'}
                      </span>
                    </button>

                    {isInProgress && (
                      <button
                        type="button"
                        onClick={() => {
                          updateWorkOrder(liveEditingWo.id, { status: 'stopped' });
                          setWoStatus('stopped');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-xs font-semibold"
                      >
                        <Pause className="w-3.5 h-3.5" />
                        <span>{isAr ? 'إيقاف مؤقت' : 'Pause'}</span>
                      </button>
                    )}
                  </div>

                  {!hasMaterials && !isCompleted && !isCancelled && (
                    <span className="text-[11px] text-slate-500">
                      {isAr ? 'لا توجد خامات في قائمة المواد — يمكنك البدء مباشرة' : 'No BOM raw materials — ready to start'}
                    </span>
                  )}
                </div>
              );
            })()}

            <form onSubmit={handleSaveWo} className="p-5 space-y-4 text-xs">
              {woModalSuccess && (
                <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-200 flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{woModalSuccess}</span>
                </div>
              )}
              {woModalError && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 space-y-1.5">
                  <div className="flex items-start gap-2 font-semibold">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{woModalError.message}</span>
                  </div>
                  {woModalError.shortages && woModalError.shortages.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {woModalError.shortages.map((sh, i) => (
                        <span
                          key={`${sh.itemName}-${i}`}
                          className="px-2 py-0.5 rounded bg-white/80 dark:bg-slate-900 border border-rose-200 dark:border-rose-800 text-[11px]"
                        >
                          {sh.itemName}: {isAr ? `المطلوب ${sh.requiredQty} / المتاح ${sh.availableQty}` : `Req ${sh.requiredQty} / Avail ${sh.availableQty}`}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
              <div className="grid grid-cols-1 gap-3">
                <div className="hidden">
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'رقم أمر التصنيع' : 'WO #'}</label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={woNo}
                    title={isAr ? 'رقم أمر التصنيع ثابت ولا يمكن تعديله' : 'Work Order number is fixed and cannot be modified'}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'قائمة المواد' : 'Bill of Materials'}</label>
                  <SelectOrAdd
                    entityType="bom"
                    value={woBomId}
                    placeholder={isAr ? '-- بدون قائمة مواد --' : '-- No BOM --'}
                    onChange={handleWoBomChange}
                    onCreated={b => {
                      setWoProdItemId(b.itemId || '');
                      setWoProdItemName(b.itemName);
                      setWoEstimatedCost(Math.round((b.unitCost || 0) * woQty * 100) / 100);
                    }}
                    options={boms.map(b => ({ value: b.id, label: `${b.bomNo} — ${b.itemName}` }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'الصنف المراد تصنيعه (المنتج النهائي)' : 'Finished Item to Manufacture'}</label>
                  <SelectOrAdd
                    entityType="inventory_item"
                    value={woProdItemId}
                    placeholder={woProdItemName || (isAr ? 'اختر الصنف النهائي من المخزون...' : 'Select finished item...')}
                    onChange={val => {
                      setWoProdItemId(val);
                      const inv = inventory.find(i => i.id === val);
                      if (inv) setWoProdItemName(inv.name);
                    }}
                    onCreated={inv => {
                      setWoProdItemId(inv.id);
                      setWoProdItemName(inv.name);
                    }}
                    options={inventory
                      .filter(i => i.type !== 'service')
                      .map(i => ({ value: i.id, label: `${i.name} (${i.sku})` }))}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'الكمية المطلوبة' : 'Qty'}</label>
                  <NumericInput
                    min={1}
                    value={woQty}
                    onChange={val => {
                      const nextQty = Math.max(1, val || 1);
                      setWoQty(nextQty);
                      const matched = boms.find(b => b.id === woBomId);
                      if (matched) setWoEstimatedCost(Math.round(matched.unitCost * nextQty * 100) / 100);
                    }}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'مستودع الخامات (المصدر)' : 'Source Warehouse'}</label>
                  <SelectOrAdd
                    entityType="warehouse"
                    value={woSourceWhId}
                    onChange={setWoSourceWhId}
                    options={warehouses.map(w => ({ value: w.id, label: w.name, sublabel: w.code }))}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'مستودع الإنتاج التام (الهدف)' : 'Target Warehouse'}</label>
                  <SelectOrAdd
                    entityType="warehouse"
                    value={woTargetWhId}
                    onChange={setWoTargetWhId}
                    options={warehouses.map(w => ({ value: w.id, label: w.name, sublabel: w.code }))}
                  />
                </div>
              </div>

              {woMaterialPreview && (liveEditingWo?.status !== 'completed' && liveEditingWo?.status !== 'cancelled' && !(liveEditingWo && liveEditingWo.materialTransferredQty > 0)) && (
                <div
                  className={`p-3 rounded-xl border text-[11px] ${
                    woMaterialPreview.ok
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                      : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                  }`}
                >
                  {woMaterialPreview.ok ? (
                    <div className="flex items-center gap-2 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {isAr
                          ? `جميع خامات قائمة المواد متوفرة في «${woMaterialPreview.sourceWhName}» وجاهزة لإتمام المخزون.`
                          : `All BOM raw materials are available in "${woMaterialPreview.sourceWhName}".`}
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {isAr
                            ? `تنبيه: توجد خامات رصيدها غير كافٍ في «${woMaterialPreview.sourceWhName}»:`
                            : `Warning: Insufficient stock in "${woMaterialPreview.sourceWhName}":`}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {woMaterialPreview.shortages.map((sh, i) => (
                          <span
                            key={`${sh.itemName}-${i}`}
                            className="px-2 py-0.5 rounded bg-white/80 dark:bg-slate-900 border border-amber-300 dark:border-amber-700"
                          >
                            {sh.itemName} ({isAr ? `المطلوب ${sh.requiredQty} / المتاح ${sh.availableQty}` : `Req ${sh.requiredQty} / Avail ${sh.availableQty}`})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'تاريخ البدء' : 'Planned Start'}</label>
                  <input
                    type="date"
                    value={woStartDate}
                    onChange={e => setWoStartDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'تاريخ التسليم' : 'Expected Delivery'}</label>
                  <input
                    type="date"
                    value={woDeliveryDate}
                    onChange={e => setWoDeliveryDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'الحالة' : 'Status'}</label>
                  {liveEditingWo ? (
                    <div className={`px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold ${woStatusMeta[liveEditingWo.status].cls}`}>
                      {isAr ? woStatusMeta[liveEditingWo.status].ar : woStatusMeta[liveEditingWo.status].en}
                    </div>
                  ) : (
                    <select
                      value={woStatus === 'draft' ? 'draft' : 'not_started'}
                      onChange={e => setWoStatus(e.target.value as WorkOrderStatus)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                    >
                      <option value="not_started">{isAr ? 'لم يبدأ' : 'Not Started'}</option>
                      <option value="draft">{isAr ? 'مسودة' : 'Draft'}</option>
                    </select>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'التكلفة التقديرية (الأساسية)' : 'Base Estimated Cost'}</label>
                  <NumericInput
                    min={0}
                    value={woEstimatedCost}
                    onChange={val => setWoEstimatedCost(val)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'ملاحظات' : 'Notes'}</label>
                  <input
                    type="text"
                    value={woNotes}
                    onChange={e => setWoNotes(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              {/* Optional Scrap / Waste Section */}
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-800 dark:text-slate-200">
                      {isAr ? 'بنود الهالك والتلف (اختياري)' : 'Scrap / Waste Items (Optional)'}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {isAr
                        ? 'أضف بنود الهالك فقط عند وجوده لتضاف تلقائياً إلى التكلفة التشغيلية لأمر التشغيل.'
                        : 'Add scrap items only if applicable to add their cost to operating cost.'}
                    </div>
                  </div>
                  {liveEditingWo?.status !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={handleAddScrapItem}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 hover:bg-amber-100 text-[11px] font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isAr ? 'إضافة بند هالك' : 'Add Scrap Item'}</span>
                    </button>
                  )}
                </div>

                {woScrapItems.length === 0 ? (
                  <div className="text-[11px] text-slate-400 py-1">
                    {isAr ? 'لا يوجد هالك مسجل على هذا الأمر.' : 'No scrap recorded for this work order.'}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {woScrapItems.map((sc, idx) => (
                      <div
                        key={sc.id}
                        className="grid grid-cols-12 gap-2 items-center p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                      >
                        <div className="col-span-12 sm:col-span-4 space-y-1">
                          <SelectOrAdd
                            entityType="inventory_item"
                            compact
                            value={sc.itemId || ''}
                            placeholder={sc.itemName || (isAr ? 'اختر الصنف أو الخامة...' : 'Select item...')}
                            onChange={val => handleScrapSelect(idx, val)}
                            onCreated={inv => {
                              setWoScrapItems(prev =>
                                prev.map((row, i) => {
                                  if (i !== idx) return row;
                                  const rate = Number(inv.costPrice) || 0;
                                  const qty = Number(row.qty) || 1;
                                  return {
                                    ...row,
                                    itemId: inv.id,
                                    itemName: inv.name,
                                    sku: inv.sku,
                                    unit: inv.unit || row.unit,
                                    unitCost: rate,
                                    totalCost: Math.round(qty * rate * 100) / 100
                                  };
                                })
                              );
                            }}
                            options={rawMaterialOptions}
                          />
                          {!sc.itemId && (
                            <input
                              type="text"
                              value={sc.itemName}
                              onChange={e => handleScrapFieldChange(idx, 'itemName', e.target.value)}
                              placeholder={isAr ? 'أو اكتب اسم بند الهالك...' : 'Or enter scrap description...'}
                              className="w-full px-2 py-1 text-[11px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                            />
                          )}
                        </div>
                        <div className="col-span-4 sm:col-span-2">
                          <label className="block text-[10px] text-slate-400 mb-0.5">{isAr ? 'الكمية' : 'Qty'}</label>
                          <NumericInput
                            min={0.01}
                            value={sc.qty}
                            onChange={val => handleScrapFieldChange(idx, 'qty', val)}
                            className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-center"
                          />
                        </div>
                        <div className="col-span-4 sm:col-span-2">
                          <label className="block text-[10px] text-slate-400 mb-0.5">{isAr ? 'تكلفة الوحدة' : 'Unit Cost'}</label>
                          <NumericInput
                            min={0}
                            value={sc.unitCost}
                            onChange={val => handleScrapFieldChange(idx, 'unitCost', val)}
                            className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-end"
                          />
                        </div>
                        <div className="col-span-4 sm:col-span-2">
                          <label className="block text-[10px] text-slate-400 mb-0.5">{isAr ? 'ملاحظة' : 'Note'}</label>
                          <input
                            type="text"
                            value={sc.notes || ''}
                            onChange={e => handleScrapFieldChange(idx, 'notes', e.target.value)}
                            placeholder={isAr ? 'سبب التلف...' : 'Reason...'}
                            className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px]"
                          />
                        </div>
                        <div className="col-span-12 sm:col-span-2 flex items-center justify-between sm:justify-end gap-1.5 pt-1 sm:pt-3">
                          <span className="font-mono font-semibold text-amber-700 dark:text-amber-400 text-[11px] tabular-nums">
                            {formatCurrency((Number(sc.qty) || 0) * (Number(sc.unitCost) || 0))}
                          </span>
                          <button
                            type="button"
                            onClick={() => setWoScrapItems(prev => prev.filter((_, i) => i !== idx))}
                            className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded"
                            title={isAr ? 'حذف البند' : 'Remove'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-[11px] font-mono tabular-nums">
                      <span className="text-slate-600 dark:text-slate-300">
                        {isAr ? 'التكلفة الأساسية:' : 'Base Cost:'}{' '}
                        <strong>{formatCurrency(Number(woEstimatedCost) || 0)}</strong>
                      </span>
                      <span className="text-amber-700 dark:text-amber-400">
                        {isAr ? '+ تكلفة الهالك:' : '+ Scrap Cost:'}{' '}
                        <strong>{formatCurrency(woScrapTotal)}</strong>
                      </span>
                      <span className="text-indigo-700 dark:text-indigo-300 font-bold">
                        {isAr ? 'الإجمالي الفعلي للتشغيل:' : 'Total Operating Cost:'}{' '}
                        {formatCurrency((Number(woEstimatedCost) || 0) + woScrapTotal)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <AttachmentsField
                attachments={woAttachments}
                onChange={setWoAttachments}
                title={isAr ? 'مرفقات أمر التصنيع' : 'Work Order Attachments'}
              />

              {woSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{woSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsWoModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold">
                  {liveEditingWo ? (isAr ? 'حفظ التعديلات' : 'Save Changes') : isAr ? 'إنشاء أمر التشغيل' : 'Create Work Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* WORKSTATION MODAL */}
      {isWsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingWs ? (isAr ? 'تعديل محطة العمل' : 'Edit Workstation') : isAr ? 'محطة عمل جديدة' : 'New Workstation'}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingWs && (
                  confirmDeleteWs ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          deleteWorkstation(editingWs.id);
                          setIsWsModalOpen(false);
                        }}
                        className="px-2.5 py-1.5 bg-rose-600 text-white rounded-lg text-xs font-semibold"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteWs(false)}
                        className="px-2 py-1.5 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                      >
                        {isAr ? 'تراجع' : 'Back'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteWs(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg text-xs font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button type="button" onClick={() => setIsWsModalOpen(false)} className="p-1.5 text-slate-400 hover:text-slate-700">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <form onSubmit={handleSaveWs} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-3">
                <div className="hidden">
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'كود المحطة' : 'Code'}</label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={wsCode}
                    title={isAr ? 'كود المحطة ثابت ولا يمكن تعديله' : 'Workstation code is fixed and cannot be modified'}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'الحالة' : 'Status'}</label>
                  <select
                    value={wsStatus}
                    onChange={e => setWsStatus(e.target.value as Workstation['status'])}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="active">{isAr ? 'نشطة' : 'Active'}</option>
                    <option value="maintenance">{isAr ? 'في الصيانة' : 'Maintenance'}</option>
                    <option value="off">{isAr ? 'متوقفة' : 'Off'}</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'الاسم (عربي)' : 'Name (AR)'}</label>
                  <input
                    type="text"
                    value={wsNameAr}
                    onChange={e => setWsNameAr(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'الاسم (إنجليزي)' : 'Name (EN)'}</label>
                  <input
                    type="text"
                    value={wsNameEn}
                    onChange={e => setWsNameEn(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'كهرباء/س' : 'Elec/hr'}</label>
                  <NumericInput
                    min={0}
                    value={wsElecRate}
                    onChange={val => setWsElecRate(val)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'عمالة/س' : 'Labor/hr'}</label>
                  <NumericInput
                    min={0}
                    value={wsLaborRate}
                    onChange={val => setWsLaborRate(val)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'إيجار/س' : 'Rent/hr'}</label>
                  <NumericInput
                    min={0}
                    value={wsRentRate}
                    onChange={val => setWsRentRate(val)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'ساعات العمل/يوم' : 'Hours/Day'}</label>
                  <NumericInput
                    min={1}
                    integerOnly
                    value={wsHours}
                    onChange={val => setWsHours(val)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'الطاقة الإنتاجية' : 'Capacity'}</label>
                  <NumericInput
                    min={1}
                    value={wsCapacity}
                    onChange={val => setWsCapacity(val)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                  />
                </div>
              </div>
              {wsSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{wsSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => setIsWsModalOpen(false)} className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold">
                  {isAr ? 'حفظ' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* JOB CARD MODAL */}
      {isJcModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingJc ? (isAr ? 'تعديل بطاقة العمل' : 'Edit Job Card') : isAr ? 'بطاقة عمل جديدة' : 'New Job Card'}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingJc && (
                  confirmDeleteJc ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          deleteJobCard(editingJc.id);
                          setIsJcModalOpen(false);
                        }}
                        className="px-2.5 py-1.5 bg-rose-600 text-white rounded-lg text-xs font-semibold"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteJc(false)}
                        className="px-2 py-1.5 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                      >
                        {isAr ? 'تراجع' : 'Back'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteJc(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg text-xs font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button type="button" onClick={() => setIsJcModalOpen(false)} className="p-1.5 text-slate-400 hover:text-slate-700">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <form onSubmit={handleSaveJc} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-3">
                <div className="hidden">
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'رقم البطاقة' : 'Job Card #'}</label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={jcNo}
                    title={isAr ? 'رقم البطاقة ثابت ولا يمكن تعديله' : 'Job Card number is fixed and cannot be modified'}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'أمر التصنيع' : 'Work Order'}</label>
                  <SelectOrAdd
                    entityType="work_order"
                    value={jcWorkOrderId}
                    placeholder={isAr ? '-- عام --' : '-- General --'}
                    onChange={setJcWorkOrderId}
                    options={workOrders.map(w => ({ value: w.id, label: `${w.workOrderNo} — ${w.productionItemName}` }))}
                  />
                </div>
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'العملية التشغيلية' : 'Operation'}</label>
                <input
                  type="text"
                  value={jcOperation}
                  onChange={e => setJcOperation(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'محطة العمل' : 'Workstation'}</label>
                  <SelectOrAdd
                    entityType="workstation"
                    value={jcWorkstationId}
                    onChange={setJcWorkstationId}
                    options={workstations.map(ws => ({
                      value: ws.id,
                      label: isAr ? ws.nameAr : ws.nameEn || ws.nameAr,
                      sublabel: ws.code
                    }))}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'الموظف' : 'Operator'}</label>
                  <SelectOrAdd
                    entityType="employee"
                    value={jcEmployeeId}
                    placeholder={isAr ? '-- اختر موظف --' : '-- Select --'}
                    onChange={setJcEmployeeId}
                    options={employees.map(emp => ({ value: emp.id, label: emp.name }))}
                  />
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'المطلوب' : 'Target'}</label>
                  <NumericInput
                    min={1}
                    value={jcForQty}
                    onChange={val => setJcForQty(val)}
                    className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'المنجز' : 'Done'}</label>
                  <NumericInput
                    min={0}
                    value={jcCompletedQty}
                    onChange={val => setJcCompletedQty(val)}
                    className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'الدقائق' : 'Mins'}</label>
                  <NumericInput
                    min={0}
                    value={jcMinutes}
                    onChange={val => setJcMinutes(val)}
                    className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'الحالة' : 'Status'}</label>
                  <select
                    value={jcStatus}
                    onChange={e => setJcStatus(e.target.value as JobCardStatus)}
                    className="w-full px-2 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="open">{isAr ? 'مفتوح' : 'Open'}</option>
                    <option value="in_progress">{isAr ? 'قيد العمل' : 'In Progress'}</option>
                    <option value="completed">{isAr ? 'مكتمل' : 'Completed'}</option>
                    <option value="on_hold">{isAr ? 'معلق' : 'On Hold'}</option>
                  </select>
                </div>
              </div>
              {jcSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{jcSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => setIsJcModalOpen(false)} className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold">
                  {isAr ? 'حفظ' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {printingWo && (
        <DocumentPrintModal
          doc={mapWorkOrderToPrintable(
            printingWo,
            boms.find(b => b.id === printingWo.bomId),
            inventory,
            isAr
          )}
          onClose={() => setPrintingWo(null)}
          titleAr={`معاينة أمر التشغيل: ${printingWo.workOrderNo}`}
          titleEn={`Work Order Preview: ${printingWo.workOrderNo}`}
          elementId="printable-document"
        />
      )}

      {printingBom && (
        <DocumentPrintModal
          doc={mapBomToPrintable(printingBom, inventory)}
          onClose={() => setPrintingBom(null)}
          titleAr={`معاينة قائمة المواد: ${printingBom.bomNo}`}
          titleEn={`BOM Preview: ${printingBom.bomNo}`}
          elementId="printable-document"
        />
      )}
    </div>
  );
};
