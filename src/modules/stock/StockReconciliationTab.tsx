import React, { useEffect, useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import {
  AttachmentItem,
  StockReconciliation,
  StockReconciliationItem,
  StockReconciliationPurpose,
  StockReconciliationStatus
} from '../../types/erp';
import { getItemWarehouseQuantity } from './stockLogic';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { NumericInput } from '../../components/Common/NumericInput';
import { AttachmentsField } from '../../components/Common/AttachmentsField';
import { DocumentPrintModal } from '../../components/Common/DocumentPrintModal';
import { mapStockReconciliationToPrintable } from '../../utils/printableDocMappers';
import { exportToExcel, getExportRecords, triggerPdfExport } from '../../utils/exportUtils';
import {
  Scale,
  PackagePlus,
  Plus,
  Search,
  List,
  LayoutGrid,
  CheckCircle2,
  Clock,
  XCircle,
  X,
  Trash2,
  AlertCircle,
  Download,
  RefreshCw,
  Building2,
  GitBranch,
  FileDown,
  RotateCcw,
  Printer
} from 'lucide-react';

interface StockReconciliationTabProps {
  externalOpenSignal?: number;
  externalInitialPurpose?: StockReconciliationPurpose;
}

export const StockReconciliationTab: React.FC<StockReconciliationTabProps> = ({
  externalOpenSignal = 0,
  externalInitialPurpose = 'stock_reconciliation'
}) => {
  const {
    inventory,
    warehouses,
    stockReconciliations,
    addStockReconciliation,
    updateStockReconciliation,
    cancelStockReconciliation,
    deleteStockReconciliation,
    chartOfAccounts,
    costCenters,
    branches,
    activeCompany,
    allowedCompanies,
    switchCompany,
    getCompanyBranches,
    currentUser,
    settings,
    formatCurrency,
    hasPermission,
    language
  } = useErp();

  const canPostStock = hasPermission('stock', 'post');
  const canDeleteStock = hasPermission('stock', 'delete');
  const isAr = language === 'ar';
  const [printingRec, setPrintingRec] = useState<StockReconciliation | null>(null);
  const productItems = useMemo(() => inventory.filter(i => i.type !== 'service'), [inventory]);
  const defaultWhId = warehouses.find(w => w.isDefault)?.id || warehouses[0]?.id || '';

  // Filters & view state
  const [searchQuery, setSearchQuery] = useState('');
  const [purposeFilter, setPurposeFilter] = useState<'all' | StockReconciliationPurpose>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | StockReconciliationStatus>('all');
  const [whFilter, setWhFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Modal & Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<StockReconciliation | null>(null);
  const [confirmDeleteInModal, setConfirmDeleteInModal] = useState(false);
  const [confirmCancelInModal, setConfirmCancelInModal] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [deleteWarning, setDeleteWarning] = useState('');

  const [purpose, setPurpose] = useState<StockReconciliationPurpose>('stock_reconciliation');
  const [postingDate, setPostingDate] = useState(new Date().toISOString().split('T')[0]);
  const [postingTime, setPostingTime] = useState(new Date().toTimeString().slice(0, 5));
  const [docWarehouseId, setDocWarehouseId] = useState(defaultWhId);
  const [branchId, setBranchId] = useState('');
  const [expenseAccountId, setExpenseAccountId] = useState('');
  const [costCenterId, setCostCenterId] = useState('');
  const [remarks, setRemarks] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [lines, setLines] = useState<StockReconciliationItem[]>([]);

  const resolveDefaultDifferenceAccount = (targetPurpose: StockReconciliationPurpose): string => {
    const leafAccounts = chartOfAccounts.filter(a => !a.isGroup);
    if (targetPurpose === 'opening_stock') {
      const equityMatch =
        leafAccounts.find(
          a =>
            a.rootType === 'Equity' &&
            (a.nameAr.includes('افتتاح') ||
              a.nameAr.includes('رأس') ||
              a.nameEn.toLowerCase().includes('opening'))
        ) ||
        leafAccounts.find(a => a.rootType === 'Equity') ||
        leafAccounts.find(a => a.id === settings.defaultExpenseAccountId);
      return equityMatch?.id || '';
    }
    const expMatch =
      leafAccounts.find(
        a =>
          a.rootType === 'Expense' &&
          (a.nameAr.includes('جرد') ||
            a.nameAr.includes('تسوية') ||
            a.nameEn.toLowerCase().includes('adjustment') ||
            a.nameEn.toLowerCase().includes('stock'))
      ) ||
      leafAccounts.find(a => a.id === settings.defaultExpenseAccountId) ||
      leafAccounts.find(a => a.rootType === 'Expense');
    return expMatch?.id || '';
  };

  const buildEmptyLine = (whIdOverride?: string): StockReconciliationItem => {
    const targetWh = whIdOverride || docWarehouseId || defaultWhId;
    const whObj = warehouses.find(w => w.id === targetWh);
    return {
      id: `srl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      itemId: '',
      itemName: '',
      sku: '',
      unit: '',
      warehouseId: targetWh,
      warehouseName: whObj?.name || '',
      currentQty: 0,
      qty: 0,
      currentValuationRate: 0,
      valuationRate: 0,
      qtyDifference: 0,
      amountDifference: 0
    };
  };

  const recalcLine = (line: StockReconciliationItem): StockReconciliationItem => {
    const qtyDiff = Number(line.qty) - Number(line.currentQty);
    const amountAfter = (Number(line.qty) || 0) * (Number(line.valuationRate) || 0);
    const amountBefore = (Number(line.currentQty) || 0) * (Number(line.currentValuationRate) || 0);
    return {
      ...line,
      qtyDifference: Math.round(qtyDiff * 1000) / 1000,
      amountDifference: Math.round((amountAfter - amountBefore) * 100) / 100
    };
  };

  const openNewModal = (initialPurpose: StockReconciliationPurpose = 'stock_reconciliation') => {
    const defBranch = branches.find(b => b.isActive && b.isDefault) || branches.find(b => b.isActive);
    const initWh = defBranch?.warehouseId || defaultWhId;
    setEditingDoc(null);
    setConfirmDeleteInModal(false);
    setConfirmCancelInModal(false);
    setFormError(null);
    setSaveNotice(null);
    setSaveNotice(null);
    setPurpose(initialPurpose);
    setPostingDate(new Date().toISOString().split('T')[0]);
    setPostingTime(new Date().toTimeString().slice(0, 5));
    setBranchId(defBranch?.id || '');
    setDocWarehouseId(initWh);
    setExpenseAccountId(resolveDefaultDifferenceAccount(initialPurpose));
    setCostCenterId(defBranch?.costCenterId || settings.defaultCostCenterId || '');
    setRemarks('');
    setAttachments([]);
    setLines([buildEmptyLine(initWh)]);
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (externalOpenSignal > 0) {
      openNewModal(externalInitialPurpose);
    }
  }, [externalOpenSignal]);

  const openEditModal = (doc: StockReconciliation) => {
    setEditingDoc(doc);
    setConfirmDeleteInModal(false);
    setConfirmCancelInModal(false);
    setFormError(null);
    setPurpose(doc.purpose);
    setPostingDate(doc.postingDate);
    setPostingTime(doc.postingTime || '12:00');
    setBranchId(doc.branchId || '');
    setDocWarehouseId(doc.warehouseId || defaultWhId);
    setExpenseAccountId(doc.expenseAccountId || '');
    setCostCenterId(doc.costCenterId || '');
    setRemarks(doc.remarks || '');
    setAttachments(doc.attachments || []);
    setLines(doc.items.length > 0 ? doc.items.map(l => ({ ...l })) : [buildEmptyLine(doc.warehouseId)]);
    setIsModalOpen(true);
  };

  // Hydrate newly quick-added items created inline via SelectOrAdd
  useEffect(() => {
    if (!isModalOpen) return;
    setLines(prev => {
      let changed = false;
      const next = prev.map(line => {
        if (line.itemId && !line.itemName) {
          const found = productItems.find(i => i.id === line.itemId);
          if (found) {
            changed = true;
            const whId = line.warehouseId || docWarehouseId || defaultWhId;
            const currQty = getItemWarehouseQuantity(found, whId, warehouses);
            const currRate = Number(found.costPrice) || 0;
            return recalcLine({
              ...line,
              itemName: found.name,
              sku: found.sku,
              unit: found.unit,
              warehouseId: whId,
              warehouseName: warehouses.find(w => w.id === whId)?.name || '',
              currentQty: currQty,
              qty: currQty,
              currentValuationRate: currRate,
              valuationRate: currRate
            });
          }
        }
        return line;
      });
      return changed ? next : prev;
    });
  }, [productItems, isModalOpen]);

  const isReadOnly = Boolean(editingDoc && editingDoc.status !== 'draft');

  const handleFetchItemsFromWarehouse = (onlyStocked: boolean) => {
    if (isReadOnly) return;
    const targetWh = docWarehouseId || defaultWhId;
    if (!targetWh) {
      setFormError(isAr ? 'يرجى تحديد المستودع أولاً لجلب الأصناف.' : 'Please select a warehouse first.');
      return;
    }
    const whObj = warehouses.find(w => w.id === targetWh);
    const matching = productItems.filter(item => {
      if (!item.isActive) return false;
      if (!onlyStocked) return true;
      return getItemWarehouseQuantity(item, targetWh, warehouses) > 0;
    });

    if (matching.length === 0) {
      setFormError(
        isAr
          ? 'لا توجد أصناف مطابقة في المستودع المحدد. يمكنك إضافة الأصناف يدوياً من الجدول.'
          : 'No matching items found in the selected warehouse.'
      );
      return;
    }

    setFormError(null);
    const fetchedLines: StockReconciliationItem[] = matching.map((item, idx) => {
      const currQty = getItemWarehouseQuantity(item, targetWh, warehouses);
      const currRate = Number(item.costPrice) || 0;
      return recalcLine({
        id: `srl-${Date.now()}-${idx}`,
        itemId: item.id,
        itemName: item.name,
        sku: item.sku,
        unit: item.unit,
        warehouseId: targetWh,
        warehouseName: whObj?.name || '',
        currentQty: currQty,
        qty: purpose === 'opening_stock' && currQty === 0 ? 0 : currQty,
        currentValuationRate: currRate,
        valuationRate: currRate,
        qtyDifference: 0,
        amountDifference: 0
      });
    });
    setLines(fetchedLines);
  };

  const handleLineItemChange = (lineId: string, itemId: string) => {
    setFormError(null);
    const found = productItems.find(i => i.id === itemId);
    setLines(prev =>
      prev.map(line => {
        if (line.id !== lineId) return line;
        if (!itemId) {
          return buildEmptyLine(line.warehouseId);
        }
        if (!found) {
          return { ...line, itemId };
        }
        const whId = line.warehouseId || docWarehouseId || defaultWhId;
        const currQty = getItemWarehouseQuantity(found, whId, warehouses);
        const currRate = Number(found.costPrice) || 0;
        return recalcLine({
          ...line,
          itemId: found.id,
          itemName: found.name,
          sku: found.sku,
          unit: found.unit,
          warehouseId: whId,
          warehouseName: warehouses.find(w => w.id === whId)?.name || '',
          currentQty: currQty,
          qty: currQty,
          currentValuationRate: currRate,
          valuationRate: currRate
        });
      })
    );
  };

  const handleLineWarehouseChange = (lineId: string, whId: string) => {
    setFormError(null);
    const whObj = warehouses.find(w => w.id === whId);
    setLines(prev =>
      prev.map(line => {
        if (line.id !== lineId) return line;
        const item = productItems.find(i => i.id === line.itemId);
        const currQty = item ? getItemWarehouseQuantity(item, whId, warehouses) : 0;
        return recalcLine({
          ...line,
          warehouseId: whId,
          warehouseName: whObj?.name || '',
          currentQty: currQty
        });
      })
    );
  };

  const handleLineNumberChange = (lineId: string, field: 'qty' | 'valuationRate', raw: string) => {
    setFormError(null);
    const numVal = Math.max(0, parseFloat(raw) || 0);
    setLines(prev =>
      prev.map(line => {
        if (line.id !== lineId) return line;
        return recalcLine({
          ...line,
          [field]: numVal
        });
      })
    );
  };

  const handleSaveReconciliation = (targetStatus: 'draft' | 'submitted') => {
    setFormError(null);
    setSaveNotice(null);

    if (lines.length === 0) {
      setFormError(isAr ? 'يرجى إضافة صنف واحد على الأقل.' : 'Please add at least one item.');
      return;
    }

    const resolvedLines: StockReconciliationItem[] = [];
    const seenPairs = new Set<string>();

    for (let idx = 0; idx < lines.length; idx++) {
      const l = lines[idx];
      const item = productItems.find(i => i.id === l.itemId);
      if (!item) {
        setFormError(
          isAr
            ? `يرجى اختيار الصنف في السطر رقم ${idx + 1}.`
            : `Please select an item on row #${idx + 1}.`
        );
        return;
      }
      const whId = l.warehouseId || docWarehouseId;
      const whObj = warehouses.find(w => w.id === whId);
      if (!whObj) {
        setFormError(
          isAr
            ? `يرجى تحديد المستودع للصنف "${item.name}".`
            : `Please select warehouse for "${item.name}".`
        );
        return;
      }
      const pairKey = `${item.id}::${whObj.id}`;
      if (seenPairs.has(pairKey)) {
        setFormError(
          isAr
            ? `الصنف "${item.name}" مكرر في نفس المستودع (${whObj.name}). يرجى دمجهما في سطر واحد.`
            : `Duplicate item "${item.name}" in warehouse (${whObj.name}).`
        );
        return;
      }
      seenPairs.add(pairKey);

      const currQty = getItemWarehouseQuantity(item, whObj.id, warehouses);
      const currRate = Number(item.costPrice) || 0;
      const qty = Math.max(0, Number(l.qty) || 0);
      const rate = Math.max(0, Number(l.valuationRate) || 0);
      resolvedLines.push(
        recalcLine({
          ...l,
          itemId: item.id,
          itemName: item.name,
          sku: item.sku,
          unit: item.unit,
          warehouseId: whObj.id,
          warehouseName: whObj.name,
          currentQty: currQty,
          qty,
          currentValuationRate: currRate,
          valuationRate: rate
        })
      );
    }

    const totalDiffQty = resolvedLines.reduce((s, l) => s + l.qtyDifference, 0);
    const totalDiffAmt = resolvedLines.reduce((s, l) => s + l.amountDifference, 0);
    const chosenBranch = branches.find(b => b.id === branchId);
    const chosenAcc = chartOfAccounts.find(a => a.id === expenseAccountId);
    const chosenCC = costCenters.find(cc => cc.id === costCenterId);

    const payload = {
      companyId: activeCompany.id,
      purpose,
      postingDate,
      postingTime,
      warehouseId: docWarehouseId || resolvedLines[0]?.warehouseId,
      branchId: branchId || undefined,
      branchName: chosenBranch
        ? isAr
          ? chosenBranch.nameAr
          : chosenBranch.nameEn || chosenBranch.nameAr
        : undefined,
      expenseAccountId: expenseAccountId || undefined,
      expenseAccountName: chosenAcc
        ? `${chosenAcc.code} - ${isAr ? chosenAcc.nameAr : chosenAcc.nameEn || chosenAcc.nameAr}`
        : undefined,
      costCenterId: costCenterId || undefined,
      costCenterName: chosenCC ? (isAr ? chosenCC.nameAr : chosenCC.nameEn || chosenCC.nameAr) : undefined,
      status: targetStatus,
      items: resolvedLines,
      totalDifferenceQty: Math.round(totalDiffQty * 1000) / 1000,
      totalDifferenceAmount: Math.round(totalDiffAmt * 100) / 100,
      remarks:
        remarks.trim() ||
        (purpose === 'opening_stock'
          ? isAr
            ? `مخزون أول المدة (${resolvedLines.length} أصناف)`
            : `Opening Stock (${resolvedLines.length} items)`
          : isAr
          ? `جرد فعلي للمخزون (${resolvedLines.length} أصناف)`
          : `Stock Reconciliation (${resolvedLines.length} items)`),
      attachments
    };

    if (editingDoc) {
      updateStockReconciliation(editingDoc.id, payload);
      setEditingDoc(prev => (prev ? { ...prev, ...payload } : null));
    } else {
      const created = addStockReconciliation(payload);
      setEditingDoc(created);
    }

    setLines(resolvedLines);
    setSaveNotice(
      targetStatus === 'submitted'
        ? isAr
          ? 'تم اعتماد وترحيل مستند الجرد بنجاح'
          : 'Stock reconciliation submitted successfully'
        : isAr
        ? 'تم حفظ المسودة بنجاح'
        : 'Draft saved successfully'
    );
  };

  // Filtered list
  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stockReconciliations.filter(doc => {
      if (purposeFilter !== 'all' && doc.purpose !== purposeFilter) return false;
      if (statusFilter !== 'all' && doc.status !== statusFilter) return false;
      if (
        whFilter !== 'all' &&
        doc.warehouseId !== whFilter &&
        !doc.items.some(l => l.warehouseId === whFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        doc.reconciliationNumber.toLowerCase().includes(q) ||
        (doc.remarks || '').toLowerCase().includes(q) ||
        doc.items.some(
          l =>
            l.itemName.toLowerCase().includes(q) ||
            (l.sku || '').toLowerCase().includes(q) ||
            (l.warehouseName || '').toLowerCase().includes(q)
        )
      );
    });
  }, [stockReconciliations, searchQuery, purposeFilter, statusFilter, whFilter]);

  // Selection & export
  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const visibleSelectedCount = filteredDocs.filter(d => selectedIds.has(d.id)).length;
  const allVisibleSelected = filteredDocs.length > 0 && visibleSelectedCount === filteredDocs.length;
  const handleToggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredDocs.forEach(d => next.delete(d.id));
        return next;
      });
    } else {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredDocs.forEach(d => next.add(d.id));
        return next;
      });
    }
  };

  const buildListExport = () => {
    const records = getExportRecords(filteredDocs, selectedIds);
    const title = isAr ? 'سجل مستندات جرد المخزن ومخزون أول المدة' : 'Stock Reconciliation Register';
    const columns = [
      { header: isAr ? 'رقم المستند' : 'Doc #', key: 'reconciliationNumber' },
      { header: isAr ? 'الغرض' : 'Purpose', key: 'purposeLabel' },
      { header: isAr ? 'التاريخ' : 'Posting Date', key: 'postingDate' },
      { header: isAr ? 'المستودع' : 'Warehouse', key: 'warehouseName' },
      { header: isAr ? 'عدد الأصناف' : 'Items', key: 'itemsCount' },
      { header: isAr ? 'فرق الكمية' : 'Qty Diff', key: 'totalDifferenceQty' },
      { header: isAr ? 'فرق القيمة' : 'Amount Diff', key: 'totalDifferenceAmount' },
      { header: isAr ? 'الحالة' : 'Status', key: 'statusLabel' }
    ];
    const rows = records.map(doc => {
      const wh = warehouses.find(w => w.id === doc.warehouseId);
      return {
        reconciliationNumber: doc.reconciliationNumber,
        purposeLabel:
          doc.purpose === 'opening_stock'
            ? isAr ? 'مخزون أول المدة' : 'Opening Stock'
            : isAr ? 'جرد المخزن' : 'Stock Reconciliation',
        postingDate: doc.postingDate,
        warehouseName: wh?.name || doc.items[0]?.warehouseName || '—',
        itemsCount: doc.items.length,
        totalDifferenceQty: doc.totalDifferenceQty,
        totalDifferenceAmount: doc.totalDifferenceAmount,
        statusLabel:
          doc.status === 'submitted'
            ? isAr ? 'مرحّل' : 'Submitted'
            : doc.status === 'draft'
            ? isAr ? 'مسودة' : 'Draft'
            : isAr ? 'ملغي' : 'Cancelled'
      };
    });
    return { title, columns, rows };
  };

  const exportSingleDocPdf = (doc: StockReconciliation) => {
    triggerPdfExport({
      title: `${doc.purpose === 'opening_stock' ? (isAr ? 'مخزون أول المدة' : 'Opening Stock') : (isAr ? 'مستند جرد المخزن' : 'Stock Reconciliation')} - ${doc.reconciliationNumber}`,
      subtitle: `${isAr ? 'التاريخ:' : 'Date:'} ${doc.postingDate} | ${doc.remarks || ''}`,
      companyName: settings.name,
      companyNameEn: settings.nameEn,
      taxNumber: settings.taxNumber,
      isAr,
      columns: [
        { header: isAr ? 'الكود' : 'SKU', key: 'sku' },
        { header: isAr ? 'الصنف' : 'Item', key: 'itemName' },
        { header: isAr ? 'المستودع' : 'Warehouse', key: 'warehouseName' },
        { header: isAr ? 'الرصيد الدفتري' : 'Current Qty', key: 'currentQty' },
        { header: isAr ? 'الكمية الفعلية' : 'Counted Qty', key: 'qty' },
        { header: isAr ? 'الفرق' : 'Diff Qty', key: 'qtyDifference' },
        { header: isAr ? 'التكلفة' : 'Valuation Rate', key: 'valuationRate' },
        { header: isAr ? 'فرق القيمة' : 'Diff Amount', key: 'amountDifference' }
      ],
      rows: doc.items.map(l => ({
        sku: l.sku || '-',
        itemName: l.itemName,
        warehouseName: l.warehouseName || '-',
        currentQty: l.currentQty,
        qty: l.qty,
        qtyDifference: l.qtyDifference,
        valuationRate: l.valuationRate,
        amountDifference: l.amountDifference
      }))
    });
  };

  // KPI metrics
  const openingDocsCount = stockReconciliations.filter(r => r.purpose === 'opening_stock').length;
  const recoDocsCount = stockReconciliations.filter(r => r.purpose === 'stock_reconciliation').length;
  const submittedCount = stockReconciliations.filter(r => r.status === 'submitted').length;
  const netVarianceAmount = stockReconciliations
    .filter(r => r.status === 'submitted')
    .reduce((s, r) => s + (Number(r.totalDifferenceAmount) || 0), 0);

  const productOptions = productItems.map(i => ({
    value: i.id,
    label: `[${i.sku}] ${i.name}`
  }));
  const warehouseOptions = warehouses.map(w => ({
    value: w.id,
    label: `${w.code} - ${w.name}`
  }));
  const accountOptions = chartOfAccounts
    .filter(a => !a.isGroup)
    .map(a => ({
      value: a.id,
      label: `${a.code} - ${isAr ? a.nameAr : a.nameEn || a.nameAr}`
    }));
  const costCenterOptions = costCenters
    .filter(cc => !cc.isGroup)
    .map(cc => ({
      value: cc.id,
      label: `${cc.code} - ${isAr ? cc.nameAr : cc.nameEn || cc.nameAr}`
    }));

  const statusBadge = (status: StockReconciliationStatus) => {
    if (status === 'submitted') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="w-3 h-3" />
          <span>{isAr ? 'مرحّل' : 'Submitted'}</span>
        </span>
      );
    }
    if (status === 'draft') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400">
          <Clock className="w-3 h-3" />
          <span>{isAr ? 'مسودة' : 'Draft'}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
        <XCircle className="w-3 h-3" />
        <span>{isAr ? 'ملغي' : 'Cancelled'}</span>
      </span>
    );
  };

  return (
    <div className="space-y-4">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>{isAr ? 'جرد المخزن' : 'Stock Reconciliation'}</span>
            <Scale className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-xl font-bold font-mono text-slate-900 dark:text-white">{recoDocsCount}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {isAr ? `${submittedCount} مستند معتمد ومُرحّل` : `${submittedCount} submitted`}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>{isAr ? 'مخزون أول المدة' : 'Opening Stock'}</span>
            <PackagePlus className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-bold font-mono text-slate-900 dark:text-white">{openingDocsCount}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {isAr ? 'قيود الأرصدة الافتتاحية' : 'Opening balance entries'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>{isAr ? 'صافي فروق التقييم' : 'Net Valuation Variance'}</span>
            <Scale className="w-4 h-4 text-amber-500" />
          </div>
          <div
            className={`text-xl font-bold font-mono tabular-nums ${
              netVarianceAmount > 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : netVarianceAmount < 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            {netVarianceAmount > 0 ? `+${formatCurrency(netVarianceAmount)}` : formatCurrency(netVarianceAmount)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {isAr ? 'أثر التسويات المرحّلة' : 'Submitted stock impact'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col justify-between gap-2">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            {isAr ? 'إجراء سريع' : 'Quick Create'}
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => openNewModal('opening_stock')}
              className="px-2 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold hover:bg-emerald-100 transition-colors"
            >
              {isAr ? '+ أول المدة' : '+ Opening'}
            </button>
            <button
              type="button"
              onClick={() => openNewModal('stock_reconciliation')}
              className="px-2 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[11px] font-semibold hover:bg-indigo-100 transition-colors"
            >
              {isAr ? '+ جرد جديد' : '+ Reconcile'}
            </button>
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={isAr ? 'بحث برقم الجرد أو الصنف أو المستودع...' : 'Search doc #, item, warehouse...'}
              className={`w-full py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white ${
                isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
              }`}
            />
          </div>

          {/* Purpose Filter */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg text-[11px]">
            {(
              [
                { id: 'all', ar: 'كل الأغراض', en: 'All' },
                { id: 'opening_stock', ar: 'مخزون أول المدة', en: 'Opening Stock' },
                { id: 'stock_reconciliation', ar: 'جرد المخزن', en: 'Reconciliation' }
              ] as const
            ).map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPurposeFilter(t.id)}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  purposeFilter === t.id
                    ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 font-semibold shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                {isAr ? t.ar : t.en}
              </button>
            ))}
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as 'all' | StockReconciliationStatus)}
            className="px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
          >
            <option value="all">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
            <option value="submitted">{isAr ? 'مرحّل' : 'Submitted'}</option>
            <option value="draft">{isAr ? 'مسودة' : 'Draft'}</option>
            <option value="cancelled">{isAr ? 'ملغي' : 'Cancelled'}</option>
          </select>

          {/* Warehouse Filter */}
          <select
            value={whFilter}
            onChange={e => setWhFilter(e.target.value)}
            className="px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
          >
            <option value="all">{isAr ? 'كل المستودعات' : 'All Warehouses'}</option>
            {warehouses.map(w => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.code})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 self-end lg:self-auto">
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            <button
              type="button"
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
              type="button"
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
        </div>
      </div>

      {deleteWarning && (
        <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{deleteWarning}</span>
          </div>
          <button
            type="button"
            onClick={() => setDeleteWarning('')}
            className="p-1 rounded hover:bg-amber-100 dark:hover:bg-amber-900/50"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Bulk Selection & Export Bar */}
      <SelectionExportBar
        totalCount={filteredDocs.length}
        selectedCount={visibleSelectedCount}
        onToggleSelectAll={handleToggleSelectAll}
        onClearSelection={() => setSelectedIds(new Set())}
        onExportExcel={() => {
          const { title, columns, rows } = buildListExport();
          exportToExcel({
            fileName: `stock-reconciliation-${new Date().toISOString().split('T')[0]}`,
            sheetName: title,
            columns,
            rows,
            isAr
          });
        }}
        onExportPdf={() => {
          const { title, columns, rows } = buildListExport();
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
        onDeleteSelected={
          canDeleteStock
            ? () => {
                const ids = filteredDocs.filter(d => selectedIds.has(d.id)).map(d => d.id);
                if (ids.length === 0) return;
                setDeleteWarning('');
                const deletedIds: string[] = [];
                let mustCancelCount = 0;
                let noPermCount = 0;
                ids.forEach(id => {
                  const res = deleteStockReconciliation(id);
                  if (res.ok) deletedIds.push(id);
                  else if (res.reason === 'must_cancel_first') mustCancelCount += 1;
                  else if (res.reason === 'no_permission') noPermCount += 1;
                });
                const warnings: string[] = [];
                if (noPermCount > 0) {
                  warnings.push(
                    isAr
                      ? 'ليست لديك صلاحية حذف مستندات الجرد.'
                      : 'You do not have permission to delete stock reconciliations.'
                  );
                }
                if (mustCancelCount > 0) {
                  warnings.push(
                    isAr
                      ? `تم تخطي حذف ${mustCancelCount} مستند معتمد — يجب إلغاء وعكس أثر المستند أولاً قبل حذفه.`
                      : `Skipped ${mustCancelCount} submitted document(s) — cancel & reverse before deleting.`
                  );
                }
                if (warnings.length > 0) {
                  setDeleteWarning(warnings.join(' '));
                }
                setSelectedIds(prev => {
                  const next = new Set(prev);
                  deletedIds.forEach(id => next.delete(id));
                  return next;
                });
              }
            : undefined
        }
        isAr={isAr}
      />

      {/* List Content */}
      {filteredDocs.length === 0 ? (
        <div className="p-10 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
          <Scale className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            {isAr ? 'لا توجد مستندات جرد مخزن أو مخزون أول مدة مسجلة بعد' : 'No Stock Reconciliation documents yet'}
          </div>
          <p className="text-[11px] text-slate-400 max-w-md mx-auto">
            {isAr
              ? 'يمكنك إنشاء قيد "مخزون أول المدة" لإدخال الأرصدة الافتتاحية للأصناف أو "جرد المخزن" لمطابقة الجرد الفعلي بالمستودعات.'
              : 'Create an Opening Stock entry for initial balances or a Stock Reconciliation for physical stocktaking.'}
          </p>
        </div>
      ) : viewMode === 'table' ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={handleToggleSelectAll}
                      className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'رقم المستند' : 'Doc #'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الغرض' : 'Purpose'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'تاريخ الترحيل' : 'Posting Date'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'المستودع' : 'Warehouse'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الأصناف' : 'Items'}</th>
                  <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'فرق الكمية' : 'Qty Diff'}</th>
                  <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'فرق القيمة' : 'Amount Diff'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredDocs.map(doc => {
                  const isSelected = selectedIds.has(doc.id);
                  const wh = warehouses.find(w => w.id === doc.warehouseId);
                  return (
                    <tr
                      key={doc.id}
                      onClick={() => openEditModal(doc)}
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
                          onChange={() => toggleSelect(doc.id)}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-900 dark:text-white">
                        <div>{doc.reconciliationNumber}</div>
                        {doc.branchName && <div className="text-[10px] font-sans text-slate-400">{doc.branchName}</div>}
                      </td>
                      <td className="py-3 px-3">
                        {doc.purpose === 'opening_stock' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                            <PackagePlus className="w-3 h-3" />
                            <span>{isAr ? 'مخزون أول المدة' : 'Opening Stock'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300">
                            <Scale className="w-3 h-3" />
                            <span>{isAr ? 'جرد المخزن' : 'Stock Reconciliation'}</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                        {doc.postingDate}
                      </td>
                      <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                        {wh?.name || doc.items[0]?.warehouseName || '—'}
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-semibold text-slate-800 dark:text-slate-200">
                        {doc.items.length}
                      </td>
                      <td
                        className={`py-3 px-3 text-end font-mono font-bold tabular-nums ${
                          doc.totalDifferenceQty > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : doc.totalDifferenceQty < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {doc.totalDifferenceQty > 0 ? `+${doc.totalDifferenceQty}` : doc.totalDifferenceQty}
                      </td>
                      <td
                        className={`py-3 px-3 text-end font-mono font-bold tabular-nums ${
                          doc.totalDifferenceAmount > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : doc.totalDifferenceAmount < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {doc.totalDifferenceAmount > 0
                          ? `+${formatCurrency(doc.totalDifferenceAmount)}`
                          : formatCurrency(doc.totalDifferenceAmount)}
                      </td>
                      <td className="py-3 px-3 text-center">{statusBadge(doc.status)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDocs.map(doc => {
            const isSelected = selectedIds.has(doc.id);
            const wh = warehouses.find(w => w.id === doc.warehouseId);
            return (
              <div
                key={doc.id}
                onClick={() => openEditModal(doc)}
                className={`p-5 bg-white dark:bg-slate-900 border rounded-xl space-y-3 transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-indigo-500 ring-1 ring-indigo-500/30 bg-indigo-50/20 dark:bg-indigo-950/10'
                    : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onClick={e => e.stopPropagation()}
                      onChange={() => toggleSelect(doc.id)}
                      className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 cursor-pointer"
                    />
                    <div>
                      <div className="font-mono font-bold text-xs text-slate-900 dark:text-white">
                        {doc.reconciliationNumber}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {doc.purpose === 'opening_stock'
                          ? isAr ? 'مخزون أول المدة' : 'Opening Stock'
                          : isAr ? 'جرد المخزن' : 'Stock Reconciliation'}
                      </div>
                    </div>
                  </div>
                  {statusBadge(doc.status)}
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
                  <div className="flex justify-between">
                    <span>{wh?.name || doc.items[0]?.warehouseName || '—'}</span>
                    <span className="font-mono">{doc.postingDate}</span>
                  </div>
                  {doc.remarks && <div className="text-[11px] text-slate-400 truncate">{doc.remarks}</div>}
                </div>

                <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-lg flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-500">{isAr ? 'فرق الكمية:' : 'Qty Diff:'}</span>
                    <div className="font-mono font-bold text-slate-900 dark:text-white">
                      {doc.totalDifferenceQty > 0 ? `+${doc.totalDifferenceQty}` : doc.totalDifferenceQty}
                    </div>
                  </div>
                  <div className="text-end">
                    <span className="text-slate-500">{isAr ? 'فرق القيمة:' : 'Amount Diff:'}</span>
                    <div className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {formatCurrency(doc.totalDifferenceAmount)}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ERPNext Stock Reconciliation Document Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-5xl max-h-[93vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 shrink-0 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0">
                    <Scale className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                      <span className="truncate">
                        {editingDoc
                          ? `${isAr ? 'مستند جرد المخزن' : 'Stock Reconciliation'} (${editingDoc.reconciliationNumber})`
                          : isAr
                          ? 'مستند جرد مخزن / مخزون أول المدة جديد'
                          : 'New Stock Reconciliation'}
                      </span>
                      {editingDoc && statusBadge(editingDoc.status)}
                    </h3>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {editingDoc && (
                    <>
                      <button
                        type="button"
                        onClick={() => setPrintingRec(editingDoc)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 transition-colors"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{isAr ? 'طباعة' : 'Print'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => exportSingleDocPdf(editingDoc)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition-colors"
                      >
                        <FileDown className="w-3.5 h-3.5 text-rose-500" />
                        <span>PDF</span>
                      </button>
                    </>
                  )}

                  {editingDoc?.status === 'submitted' && canPostStock && (
                    confirmCancelInModal ? (
                      <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800">
                        <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                          {isAr ? 'عكس الأثر؟' : 'Reverse?'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            cancelStockReconciliation(editingDoc.id);
                            setConfirmCancelInModal(false);
                            setEditingDoc(prev => (prev ? { ...prev, status: 'cancelled' } : null));
                            setSaveNotice(isAr ? 'تم إلغاء وعكس أثر المستند' : 'Cancelled & reversed');
                          }}
                          className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold"
                        >
                          {isAr ? 'تأكيد' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCancelInModal(false)}
                          className="px-2 py-0.5 rounded text-slate-600 dark:text-slate-300 text-[11px]"
                        >
                          {isAr ? 'إلغاء' : 'No'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmCancelInModal(true);
                          setConfirmDeleteInModal(false);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 rounded-lg transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{isAr ? 'إلغاء وعكس الأثر' : 'Cancel & Reverse'}</span>
                      </button>
                    )
                  )}

                  {editingDoc && canDeleteStock && (editingDoc.status === 'draft' || editingDoc.status === 'cancelled') && (
                    confirmDeleteInModal ? (
                      <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800">
                        <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                          {isAr ? 'تأكيد الحذف؟' : 'Confirm?'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const res = deleteStockReconciliation(editingDoc.id);
                            setConfirmDeleteInModal(false);
                            if (!res.ok) {
                              setFormError(
                                res.reason === 'no_permission'
                                  ? isAr
                                    ? 'ليست لديك صلاحية حذف مستندات الجرد.'
                                    : 'You do not have permission to delete stock reconciliations.'
                                  : isAr
                                  ? 'يجب إلغاء وعكس أثر المستند أولاً قبل حذفه.'
                                  : 'Document must be cancelled before deletion.'
                              );
                              return;
                            }
                            setIsModalOpen(false);
                            setEditingDoc(null);
                          }}
                          className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold"
                        >
                          {isAr ? 'نعم' : 'Yes'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteInModal(false)}
                          className="px-2 py-0.5 rounded text-slate-600 dark:text-slate-300 text-[11px]"
                        >
                          {isAr ? 'إلغاء' : 'Cancel'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteInModal(true);
                          setConfirmCancelInModal(false);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'حذف' : 'Delete'}</span>
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false);
                      setEditingDoc(null);
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span>{isAr ? 'الشركة:' : 'Company:'}</span>
                  <select
                    disabled={isReadOnly}
                    value={activeCompany.id}
                    onChange={e => {
                      const nextId = e.target.value;
                      const nextBranches = getCompanyBranches(nextId).filter(
                        b => b.isActive && (!currentUser?.allowedBranchIds || currentUser.allowedBranchIds.includes(b.id))
                      );
                      const nextDef = nextBranches.find(b => b.isDefault) || nextBranches[0];
                      switchCompany(nextId, { preserveModal: true });
                      setBranchId(nextDef?.id || '');
                      setDocWarehouseId(nextDef?.warehouseId || '');
                    }}
                    className="px-2 py-0.5 text-[11px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-100 disabled:opacity-60"
                  >
                    {allowedCompanies.map(c => (
                      <option key={c.id} value={c.id}>
                        {isAr ? c.settings.name : c.settings.nameEn || c.settings.name} ({c.settings.currency})
                      </option>
                    ))}
                  </select>
                </div>

                {(branches.length > 0 || branchId) && (
                  <div className="flex items-center gap-1.5 min-w-[200px]">
                    <GitBranch className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                    <span>{isAr ? 'الفرع:' : 'Branch:'}</span>
                    <div className="flex-1 min-w-[165px]">
                      <SelectOrAdd
                        entityType="branch"
                        compact
                        disabled={isReadOnly}
                        value={branchId}
                        placeholder={isAr ? '-- بدون فرع --' : '-- No Branch --'}
                        onChange={val => {
                          const chosen = branches.find(b => b.id === val);
                          setBranchId(val);
                          if (chosen?.warehouseId) setDocWarehouseId(chosen.warehouseId);
                          if (chosen?.costCenterId) setCostCenterId(chosen.costCenterId);
                        }}
                        options={branches
                          .filter(b => b.isActive || b.id === branchId)
                          .map(b => ({
                            value: b.id,
                            label: `${isAr ? b.nameAr : b.nameEn || b.nameAr} (${b.code})`
                          }))}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {formError && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Purpose Selector (ERPNext Opening Stock vs Stock Reconciliation) */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAr ? 'الغرض من المستند (Purpose)' : 'Purpose'}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={isReadOnly}
                    onClick={() => {
                      setPurpose('opening_stock');
                      setExpenseAccountId(resolveDefaultDifferenceAccount('opening_stock'));
                      setFormError(null);
                    }}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border text-start transition-all disabled:opacity-75 ${
                      purpose === 'opening_stock'
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 ring-1 ring-emerald-500/30'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <PackagePlus
                      className={`w-5 h-5 shrink-0 mt-0.5 ${
                        purpose === 'opening_stock' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                      }`}
                    />
                    <div>
                      <div
                        className={`text-xs font-bold ${
                          purpose === 'opening_stock'
                            ? 'text-emerald-800 dark:text-emerald-200'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {isAr ? 'مخزون أول المدة (Opening Stock)' : 'Opening Stock'}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {isAr
                          ? 'إدخال الأرصدة الافتتاحية وتكلفة التقييم عند بداية المدة أو تفعيل النظام.'
                          : 'Set initial opening stock quantities and valuation rates.'}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={isReadOnly}
                    onClick={() => {
                      setPurpose('stock_reconciliation');
                      setExpenseAccountId(resolveDefaultDifferenceAccount('stock_reconciliation'));
                      setFormError(null);
                    }}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border text-start transition-all disabled:opacity-75 ${
                      purpose === 'stock_reconciliation'
                        ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 ring-1 ring-indigo-500/30'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <Scale
                      className={`w-5 h-5 shrink-0 mt-0.5 ${
                        purpose === 'stock_reconciliation' ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'
                      }`}
                    />
                    <div>
                      <div
                        className={`text-xs font-bold ${
                          purpose === 'stock_reconciliation'
                            ? 'text-indigo-800 dark:text-indigo-200'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {isAr ? 'جرد المخزن (Stock Reconciliation)' : 'Stock Reconciliation'}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {isAr
                          ? 'مطابقة الجرد الفعلي مع الأرصدة الدفترية وتسوية فروق الكميات والقيمة.'
                          : 'Reconcile physical counted stock against system balances and adjust differences.'}
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Posting Metadata + Default Warehouse & Accounting */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'تاريخ الترحيل' : 'Posting Date'}
                  </label>
                  <input
                    type="date"
                    disabled={isReadOnly}
                    value={postingDate}
                    onChange={e => setPostingDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white disabled:opacity-70"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'وقت الترحيل' : 'Posting Time'}
                  </label>
                  <input
                    type="time"
                    disabled={isReadOnly}
                    value={postingTime}
                    onChange={e => setPostingTime(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white disabled:opacity-70"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'المستودع الافتراضي للجرد' : 'Default Warehouse'}
                  </label>
                  <SelectOrAdd
                    entityType="warehouse"
                    disabled={isReadOnly}
                    value={docWarehouseId}
                    onChange={val => setDocWarehouseId(val)}
                    placeholder={isAr ? 'اختر المستودع...' : 'Select warehouse...'}
                    options={warehouseOptions}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'مركز التكلفة' : 'Cost Center'}
                  </label>
                  <SelectOrAdd
                    entityType="cost_center"
                    disabled={isReadOnly}
                    value={costCenterId}
                    onChange={val => setCostCenterId(val)}
                    placeholder={isAr ? '-- اختياري --' : '-- Optional --'}
                    options={costCenterOptions}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {purpose === 'opening_stock'
                      ? isAr ? 'حساب الأرصدة الافتتاحية (Difference Account)' : 'Opening Equity / Difference Account'
                      : isAr ? 'حساب تسوية فروق الجرد (Difference Account)' : 'Stock Adjustment Account'}
                  </label>
                  <SelectOrAdd
                    entityType="account"
                    disabled={isReadOnly}
                    defaultAccountRootType={purpose === 'opening_stock' ? 'Equity' : 'Expense'}
                    value={expenseAccountId}
                    onChange={val => setExpenseAccountId(val)}
                    placeholder={isAr ? 'اختر الحساب المقابل للتسوية المحاسبية...' : 'Select difference account...'}
                    options={accountOptions}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'ملاحظات / مرجع الجرد' : 'Remarks / Reference'}
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={remarks}
                    onChange={e => setRemarks(e.target.value)}
                    placeholder={
                      purpose === 'opening_stock'
                        ? isAr ? 'مثال: رصيد افتتاحي بداية السنة المالية...' : 'e.g. Opening Stock FY 2026...'
                        : isAr ? 'مثال: جرد ربع سنوي - لجنة الجرد...' : 'e.g. Q4 Physical Count...'
                    }
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white disabled:opacity-70"
                  />
                </div>
              </div>

              {/* Items Section with ERPNext Fetch Items Button */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      {isAr ? 'جدول أصناف الجرد والتسوية' : 'Reconciliation Items'}
                    </h4>
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      {lines.length} {isAr ? 'سطر' : 'items'}
                    </span>
                  </div>

                  {!isReadOnly && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleFetchItemsFromWarehouse(false)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{isAr ? 'جلب كل الأصناف' : 'Fetch All Items'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleFetchItemsFromWarehouse(true)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 hover:bg-sky-100 transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>{isAr ? 'جلب أصناف المستودع الحالية' : 'Fetch Stocked Items'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setLines(prev => [...prev, buildEmptyLine()])}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isAr ? 'إضافة صنف' : 'Add Row'}</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                  <table className="w-full text-xs text-start">
                    <thead>
                      <tr className="bg-slate-100/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 font-semibold">
                        <th className="py-2 px-2 text-center w-8">#</th>
                        <th className="py-2 px-2 text-start min-w-[200px]">{isAr ? 'الصنف' : 'Item'}</th>
                        <th className="py-2 px-2 text-start min-w-[160px]">{isAr ? 'المستودع' : 'Warehouse'}</th>
                        <th className="py-2 px-2 text-center w-24">{isAr ? 'الرصيد الدفتري' : 'Current Qty'}</th>
                        <th className="py-2 px-2 text-center w-28">
                          {purpose === 'opening_stock'
                            ? isAr ? 'الكمية الافتتاحية' : 'Opening Qty'
                            : isAr ? 'الكمية الفعلية' : 'Counted Qty'}
                        </th>
                        <th className="py-2 px-2 text-center w-20">{isAr ? 'فرق الكمية' : 'Qty Diff'}</th>
                        <th className="py-2 px-2 text-end w-28">{isAr ? 'سعر التقييم' : 'Valuation Rate'}</th>
                        <th className="py-2 px-2 text-end w-28">{isAr ? 'فرق القيمة' : 'Amount Diff'}</th>
                        {!isReadOnly && <th className="py-2 px-2 w-9"></th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {lines.map((line, idx) => (
                        <tr key={line.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                          <td className="p-2 text-center font-mono text-slate-400">{idx + 1}</td>
                          <td className="p-2">
                            <SelectOrAdd
                              entityType="inventory_item"
                              compact
                              disabled={isReadOnly}
                              value={line.itemId}
                              onChange={val => handleLineItemChange(line.id, val)}
                              placeholder={isAr ? 'ابحث أو أضف صنف...' : 'Search or add item...'}
                              options={productOptions}
                            />
                          </td>
                          <td className="p-2">
                            <SelectOrAdd
                              entityType="warehouse"
                              compact
                              disabled={isReadOnly}
                              value={line.warehouseId}
                              onChange={val => handleLineWarehouseChange(line.id, val)}
                              placeholder={isAr ? 'المستودع...' : 'Warehouse...'}
                              options={warehouseOptions}
                            />
                          </td>
                          <td className="p-2 text-center font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                            {line.currentQty} {line.unit || ''}
                          </td>
                          <td className="p-2">
                            <NumericInput
                              min={0}
                              disabled={isReadOnly}
                              value={line.qty}
                              onChange={val => handleLineNumberChange(line.id, 'qty', String(val))}
                              className="w-full px-2 py-1.5 text-xs text-center font-mono font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white tabular-nums disabled:opacity-70"
                            />
                          </td>
                          <td
                            className={`p-2 text-center font-mono font-bold tabular-nums ${
                              line.qtyDifference > 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : line.qtyDifference < 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-slate-400'
                            }`}
                          >
                            {line.qtyDifference > 0 ? `+${line.qtyDifference}` : line.qtyDifference}
                          </td>
                          <td className="p-2">
                            <NumericInput
                              min={0}
                              disabled={isReadOnly}
                              value={line.valuationRate}
                              onChange={val => handleLineNumberChange(line.id, 'valuationRate', String(val))}
                              className="w-full px-2 py-1.5 text-xs text-end font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white tabular-nums disabled:opacity-70"
                            />
                          </td>
                          <td
                            className={`p-2 text-end font-mono font-bold tabular-nums ${
                              line.amountDifference > 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : line.amountDifference < 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-slate-500'
                            }`}
                          >
                            {line.amountDifference > 0
                              ? `+${formatCurrency(line.amountDifference)}`
                              : formatCurrency(line.amountDifference)}
                          </td>
                          {!isReadOnly && (
                            <td className="p-2 text-center">
                              <button
                                type="button"
                                disabled={lines.length <= 1}
                                onClick={() => setLines(prev => prev.filter(l => l.id !== line.id))}
                                className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30 rounded transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Live Totals Summary */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
                  <div className="flex flex-wrap items-center gap-4">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">
                        {isAr ? 'إجمالي القيمة بعد الجرد:' : 'Total Reconciled Value:'}{' '}
                      </span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {formatCurrency(lines.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.valuationRate) || 0), 0))}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">{isAr ? 'صافي فرق الكميات:' : 'Total Qty Diff:'} </span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {lines.reduce((s, l) => s + l.qtyDifference, 0)}
                      </span>
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">{isAr ? 'صافي فرق التقييم المالي:' : 'Total Difference Amount:'} </span>
                    <span
                      className={`text-sm font-black font-mono tabular-nums ${
                        lines.reduce((s, l) => s + l.amountDifference, 0) > 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : lines.reduce((s, l) => s + l.amountDifference, 0) < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {formatCurrency(lines.reduce((s, l) => s + l.amountDifference, 0))}
                    </span>
                  </div>
                </div>
              </div>

              <AttachmentsField
                attachments={attachments}
                title={
                  isReadOnly
                    ? isAr
                      ? 'المرفقات والمستندات المؤيدة (متاحة للإرفاق رغم قفل المستند)'
                      : 'Attachments (Can still attach while locked)'
                    : undefined
                }
                onChange={next => {
                  setAttachments(next);
                  if (isReadOnly && editingDoc) {
                    updateStockReconciliation(editingDoc.id, { attachments: next });
                    setSaveNotice(isAr ? 'تم حفظ المرفقات بنجاح.' : 'Attachments saved.');
                    setTimeout(() => setSaveNotice(null), 2500);
                  }
                }}
                compact
              />

              {saveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{saveNotice}</span>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50/40 dark:bg-slate-900 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsModalOpen(false);
                  setEditingDoc(null);
                }}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>

              {!isReadOnly && (
                <>
                  <button
                    type="button"
                    onClick={() => handleSaveReconciliation('draft')}
                    className="px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
                  >
                    {isAr ? 'حفظ كمسودة' : 'Save as Draft'}
                  </button>
                  {editingDoc && editingDoc.status === 'draft' && canPostStock && (
                    <button
                      type="button"
                      onClick={() => handleSaveReconciliation('submitted')}
                      className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs"
                    >
                      {isAr ? 'اعتماد وترحيل الجرد' : 'Submit & Post'}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
      {printingRec && (
        <DocumentPrintModal
          doc={mapStockReconciliationToPrintable(printingRec, warehouses, isAr)}
          onClose={() => setPrintingRec(null)}
          titleAr={`معاينة جرد مخزني: ${printingRec.reconciliationNumber}`}
          titleEn={`Stock Reconciliation: ${printingRec.reconciliationNumber}`}
          elementId="printable-document"
        />
      )}
    </div>
  );
};
