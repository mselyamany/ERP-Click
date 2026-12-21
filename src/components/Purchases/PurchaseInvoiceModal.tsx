import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useErp } from '../../context/ErpContext';
import {
  PurchaseInvoice,
  PurchaseDocumentType,
  InvoiceItem,
  TaxDiscountLevel,
  TaxMode,
  InvoiceDiscountType,
  AttachmentItem,
  BuildDocTypeKey
} from '../../types/erp';
import { calculateDocumentTotals } from '../../utils/invoiceMath';
import { mapPurchaseBillToPrintable } from '../../utils/printableDocMappers';
import { PartySearchSelect } from '../Common/PartySearchSelect';
import { SelectOrAdd } from '../Common/SelectOrAdd';
import { NumericInput } from '../Common/NumericInput';
import { AttachmentsField } from '../Common/AttachmentsField';
import { RecordPaymentModal } from '../Common/RecordPaymentModal';
import { PaymentVoucherOverlayModal } from '../Common/PaymentVoucherOverlayModal';
import {
  CustomFieldsSection,
  buildCustomFieldInitialValues,
  validateRequiredCustomFields
} from '../Common/CustomFieldsSection';
import { DocumentPrintModal } from '../Common/DocumentPrintModal';
import { SendActionMenu } from '../Common/SendActionMenu';
import {
  ErpDocLockBanner,
  ErpDocSidebar,
  ErpDocToolbar,
  ErpDropdownItem,
  ErpSidebarLinkChip
} from '../Common/ErpDocChrome';
import {
  Plus,
  CheckCircle2,
  Clock,
  Trash2,
  X,
  AlertCircle,
  Building2,
  GitBranch,
  ScanBarcode,
  RotateCcw,
  Info,
  Link2,
  Receipt,
  Ban,
  ExternalLink,
  Copy,
  ClipboardList,
  ArrowRightLeft
} from 'lucide-react';

export const PurchaseInvoiceModal: React.FC = () => {
  const {
    purchaseInvoiceModalOpen,
    purchaseInvoiceModalDocType,
    purchaseInvoicePreselectedSupplierId,
    purchaseInvoiceStartAsReturn,
    purchaseInvoiceReturnTarget,
    editingPurchaseInvoice,
    openPurchaseInvoiceModal,
    closePurchaseInvoiceModal,
    suppliers,
    purchaseInvoices,
    warehouses,
    inventory,
    addPurchaseInvoice,
    updatePurchaseInvoice,
    deletePurchaseInvoice,
    cancelPurchaseInvoice,
    markPurchaseInvoicePaid,
    convertPurchaseOrderToInvoice,
    formatCurrency,
    settings,
    activeCompany,
    allowedCompanies,
    switchCompany,
    branches,
    getCompanyBranches,
    currentUser,
    costCenters,
    paymentEntries,
    updatePaymentEntry,
    getPaymentMethodLabel,
    chartOfAccounts,
    buyingPriceLists,
    getItemPriceForList,
    getDocTypeConfig,
    evaluateBuildRules,
    hasPermission,
    language
  } = useErp();

  const isAr = language === 'ar';
  const canPostBuying = hasPermission('buying', 'post');
  const canDeleteBuying = hasPermission('buying', 'delete');

  const [billDocType, setBillDocType] = useState<PurchaseDocumentType>('purchase_invoice');
  const [printingBill, setPrintingBill] = useState<PurchaseInvoice | null>(null);
  const [billFormError, setBillFormError] = useState('');
  const [isBillPayModalOpen, setIsBillPayModalOpen] = useState(false);
  const [showBillDetailsPanel, setShowBillDetailsPanel] = useState(false);
  const [showBillSidebar, setShowBillSidebar] = useState(true);
  const [billDeleteBlockedMsg, setBillDeleteBlockedMsg] = useState('');
  const [billSaveNotice, setBillSaveNotice] = useState('');
  const skipNextNoticeClearRef = useRef(false);
  const [overlayBillPaymentId, setOverlayBillPaymentId] = useState<string | null>(null);
  const [billCustomFields, setBillCustomFields] = useState<Record<string, string | number | boolean>>({});
  const [billRuleWarnings, setBillRuleWarnings] = useState<string[]>([]);

  // Form fields
  const [billSupplierId, setBillSupplierId] = useState('');
  const [billDate, setBillDate] = useState(new Date().toISOString().split('T')[0]);
  const [billDueDate, setBillDueDate] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [billSupplierInvoiceNo, setBillSupplierInvoiceNo] = useState('');
  const [billWarehouseId, setBillWarehouseId] = useState('');
  const [billPriceListId, setBillPriceListId] = useState('');
  const [billBranchId, setBillBranchId] = useState('');
  const [billCostCenterId, setBillCostCenterId] = useState('');
  const [billNotes, setBillNotes] = useState('');
  const [billAttachments, setBillAttachments] = useState<AttachmentItem[]>([]);
  const [billDiscountLevel, setBillDiscountLevel] = useState<TaxDiscountLevel>('invoice');
  const [billTaxLevel, setBillTaxLevel] = useState<TaxMode>('none');
  const [billInvoiceDiscountType, setBillInvoiceDiscountType] = useState<InvoiceDiscountType>('percent');
  const [billInvoiceDiscountValue, setBillInvoiceDiscountValue] = useState<number>(0);
  const [billInvoiceTaxPercent, setBillInvoiceTaxPercent] = useState<number>(settings.taxRate);
  const [billIsReturn, setBillIsReturn] = useState<boolean>(false);
  const [billReturnAgainstId, setBillReturnAgainstId] = useState<string>('');
  const [billReturnAgainstNo, setBillReturnAgainstNo] = useState<string>('');

  // Quick-Add Original Purchase Bill Modal (inside Return flow)
  const [isQuickOrigBillOpen, setIsQuickOrigBillOpen] = useState(false);
  const [quickOrigBillNum, setQuickOrigBillNum] = useState('');
  const [quickOrigSupplierId, setQuickOrigSupplierId] = useState('');
  const [quickOrigDate, setQuickOrigDate] = useState('');
  const [quickOrigItemId, setQuickOrigItemId] = useState('');
  const [quickOrigDesc, setQuickOrigDesc] = useState('');
  const [quickOrigQty, setQuickOrigQty] = useState<number>(1);
  const [quickOrigPrice, setQuickOrigPrice] = useState<number>(0);
  const [quickOrigBillError, setQuickOrigBillError] = useState('');

  const [billItems, setBillItems] = useState<
    { productId: string; description: string; quantity: number; unitPrice: number; discountPercent: number; taxPercent: number }[]
  >([{ productId: '', description: '', quantity: 1, unitPrice: 0, discountPercent: 0, taxPercent: settings.taxRate }]);
  const [billBarcodeInput, setBillBarcodeInput] = useState('');
  const [billBarcodeError, setBillBarcodeError] = useState('');

  const resolveDefaultBuyingListId = () =>
    buyingPriceLists.find(pl => pl.isDefault && pl.isActive)?.id ||
    buyingPriceLists.find(pl => pl.isActive)?.id ||
    buyingPriceLists[0]?.id ||
    '';

  const applyOriginalBillForReturn = (orig: PurchaseInvoice) => {
    setBillSupplierId(orig.supplierId);
    setBillWarehouseId(orig.warehouseId || billWarehouseId);
    setBillPriceListId(orig.priceListId || billPriceListId || resolveDefaultBuyingListId());
    setBillBranchId(orig.branchId || billBranchId);
    setBillCostCenterId(orig.costCenterId || billCostCenterId);
    setBillReturnAgainstId(orig.id);
    setBillReturnAgainstNo(orig.billNumber);
    const inferredDiscountLevel: TaxDiscountLevel =
      orig.discountLevel || (orig.items.some(it => (it.discountPercent || 0) > 0) ? 'item' : 'invoice');
    const inferredTaxLevel: TaxMode =
      orig.taxLevel || (orig.totalTax === 0 && Math.abs(orig.subtotal) > 0 ? 'none' : 'invoice');
    const derivedTaxPct =
      orig.invoiceTaxPercent ??
      (Math.abs(orig.subtotal) > 0
        ? Math.round((Math.abs(orig.totalTax) / Math.abs(orig.subtotal)) * 10000) / 100
        : settings.taxRate);
    setBillDiscountLevel(inferredDiscountLevel);
    setBillTaxLevel(inferredTaxLevel);
    setBillInvoiceDiscountType(orig.invoiceDiscountType || 'percent');
    setBillInvoiceDiscountValue(Math.abs(orig.invoiceDiscountValue ?? 0));
    setBillInvoiceTaxPercent(derivedTaxPct);
    setBillNotes(
      isAr
        ? `مرتجع مشتريات مقابل الفاتورة ${orig.billNumber}`
        : `Purchase return against bill ${orig.billNumber}`
    );
    setBillItems(
      orig.items.map(it => ({
        productId: it.productId || '',
        description: it.description,
        quantity: Math.abs(it.quantity),
        unitPrice: it.unitPrice,
        discountPercent: Math.abs(it.discountPercent ?? 0),
        taxPercent: it.taxPercent ?? derivedTaxPct
      }))
    );
  };

  useEffect(() => {
    if (!purchaseInvoiceModalOpen) return;
    setBillDeleteBlockedMsg('');
    setShowBillDetailsPanel(false);
    setIsBillPayModalOpen(false);
    setBillFormError('');
    if (skipNextNoticeClearRef.current) {
      skipNextNoticeClearRef.current = false;
    } else {
      setBillSaveNotice('');
    }
    setBillRuleWarnings([]);
    setOverlayBillPaymentId(null);
    setIsQuickOrigBillOpen(false);
    setBillBarcodeInput('');
    setBillBarcodeError('');

    if (editingPurchaseInvoice) {
      const bill = purchaseInvoices.find(b => b.id === editingPurchaseInvoice.id) || editingPurchaseInvoice;
      const targetCfg = getDocTypeConfig(bill.docType === 'purchase_order' ? 'purchase_order' : 'purchase_invoice');
      const isRet = Boolean(bill.isReturn || bill.grandTotal < 0);
      const absSub = Math.abs(bill.subtotal);
      const absTax = Math.abs(bill.totalTax);
      const inferredDiscountLevel: TaxDiscountLevel =
        bill.discountLevel || (bill.items.some(it => (it.discountPercent || 0) > 0) ? 'item' : 'invoice');
      const inferredTaxLevel: TaxMode =
        bill.taxLevel || (absTax === 0 && absSub > 0 ? 'none' : 'invoice');
      const derivedTaxPct =
        bill.invoiceTaxPercent ??
        (absSub > 0 ? Math.round((absTax / absSub) * 10000) / 100 : settings.taxRate);

      setBillDocType(bill.docType || 'purchase_invoice');
      setBillIsReturn(isRet);
      setBillReturnAgainstId(bill.returnAgainstId || '');
      setBillReturnAgainstNo(bill.returnAgainstNo || '');
      setBillSupplierId(bill.supplierId);
      setBillDate(bill.billDate);
      setBillDueDate(bill.dueDate);
      setBillSupplierInvoiceNo(bill.supplierInvoiceNo || '');
      setBillBranchId(bill.branchId || '');
      setBillWarehouseId(bill.warehouseId || '');
      setBillPriceListId(bill.priceListId || resolveDefaultBuyingListId());
      setBillCostCenterId(bill.costCenterId || '');
      setBillNotes(bill.notes || '');
      setBillAttachments(bill.attachments || []);
      setBillCustomFields(buildCustomFieldInitialValues(targetCfg.customFields, bill.customFields));
      setBillDiscountLevel(inferredDiscountLevel);
      setBillTaxLevel(inferredTaxLevel);
      setBillInvoiceDiscountType(bill.invoiceDiscountType || 'percent');
      setBillInvoiceDiscountValue(Math.abs(bill.invoiceDiscountValue ?? 0));
      setBillInvoiceTaxPercent(derivedTaxPct);
      setBillItems(
        bill.items.length > 0
          ? bill.items.map(it => ({
              productId: it.productId || '',
              description: it.description,
              quantity: Math.abs(it.quantity),
              unitPrice: it.unitPrice,
              discountPercent: Math.abs(it.discountPercent ?? 0),
              taxPercent: it.taxPercent ?? derivedTaxPct
            }))
          : [{ productId: '', description: '', quantity: 1, unitPrice: 0, discountPercent: 0, taxPercent: settings.taxRate }]
      );
      return;
    }

    if (purchaseInvoiceReturnTarget) {
      const retCfg = getDocTypeConfig('purchase_invoice');
      setBillDocType('purchase_invoice');
      setBillIsReturn(true);
      setBillDate(new Date().toISOString().split('T')[0]);
      setBillDueDate(new Date().toISOString().split('T')[0]);
      setBillSupplierInvoiceNo('');
      setBillAttachments([]);
      setBillCustomFields(buildCustomFieldInitialValues(retCfg.customFields));
      applyOriginalBillForReturn(purchaseInvoiceReturnTarget);
      return;
    }

    const type = purchaseInvoiceModalDocType || 'purchase_invoice';
    const targetCfg = getDocTypeConfig(type === 'purchase_order' ? 'purchase_order' : 'purchase_invoice');
    const ov = targetCfg.standardOverrides || {};
    const dueDaysRaw = ov.dueDays?.defaultValue;
    const resolvedDueDays =
      dueDaysRaw !== undefined && dueDaysRaw !== '' && Number.isFinite(Number(dueDaysRaw))
        ? Math.max(0, Number(dueDaysRaw))
        : 30;
    const defBranch = branches.find(b => b.isActive && b.isDefault) || branches.find(b => b.isActive);
    const defWh =
      String(ov.warehouseId?.defaultValue || '') ||
      defBranch?.warehouseId ||
      warehouses.find(w => w.isDefault)?.id ||
      warehouses[0]?.id ||
      '';

    setBillDocType(type);
    setBillIsReturn(type === 'purchase_invoice' && purchaseInvoiceStartAsReturn);
    setBillReturnAgainstId('');
    setBillReturnAgainstNo('');
    setBillSupplierId(purchaseInvoicePreselectedSupplierId || '');
    setBillDate(new Date().toISOString().split('T')[0]);
    setBillDueDate(new Date(Date.now() + resolvedDueDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
    setBillSupplierInvoiceNo('');
    setBillBranchId(defBranch?.id || '');
    setBillWarehouseId(defWh);
    setBillPriceListId(resolveDefaultBuyingListId());
    setBillCostCenterId(String(ov.costCenterId?.defaultValue || '') || defBranch?.costCenterId || '');
    setBillNotes(String(ov.notes?.defaultValue || ''));
    setBillAttachments([]);
    setBillCustomFields(buildCustomFieldInitialValues(targetCfg.customFields));
    setBillDiscountLevel('invoice');
    setBillTaxLevel('none');
    setBillInvoiceDiscountType('percent');
    setBillInvoiceDiscountValue(0);
    setBillInvoiceTaxPercent(settings.taxRate);
    setBillItems([{ productId: '', description: '', quantity: 1, unitPrice: 0, discountPercent: 0, taxPercent: settings.taxRate }]);
  }, [
    purchaseInvoiceModalOpen,
    editingPurchaseInvoice?.id,
    purchaseInvoiceReturnTarget?.id,
    purchaseInvoiceModalDocType,
    purchaseInvoicePreselectedSupplierId,
    purchaseInvoiceStartAsReturn
  ]);

  if (!purchaseInvoiceModalOpen) return null;

  const liveBill = editingPurchaseInvoice
    ? purchaseInvoices.find(b => b.id === editingPurchaseInvoice.id) || editingPurchaseInvoice
    : null;

  const computeBillServiceOnly = (lines: { productId: string }[]) => {
    const linked = lines
      .map(it => (it.productId ? inventory.find(p => p.id === it.productId) : undefined))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
    return linked.length > 0 && linked.every(p => p.type === 'service');
  };

  const resolveDefaultBillWarehouseId = (preferredBranchId = billBranchId) => {
    const chosenBranch = branches.find(b => b.id === preferredBranchId);
    const activeDefBranch =
      branches.find(b => b.isActive && b.isDefault) || branches.find(b => b.isActive);
    return (
      chosenBranch?.warehouseId ||
      activeDefBranch?.warehouseId ||
      warehouses.find(w => w.isDefault)?.id ||
      warehouses[0]?.id ||
      ''
    );
  };

  const syncBillWarehouseForLines = (nextLines: { productId: string }[]) => {
    if (computeBillServiceOnly(nextLines)) {
      setBillWarehouseId('');
    } else if (!billWarehouseId) {
      setBillWarehouseId(resolveDefaultBillWarehouseId());
    }
  };

  const handleBillPriceListChange = (nextPlId: string) => {
    setBillPriceListId(nextPlId);
    setBillItems(prev =>
      prev.map(it => {
        if (!it.productId) return it;
        const prod = inventory.find(i => i.id === it.productId);
        const listRate = getItemPriceForList(it.productId, 'buying', nextPlId || undefined);
        const resolved = listRate ?? prod?.costPrice;
        return resolved !== undefined ? { ...it, unitPrice: resolved } : it;
      })
    );
  };

  const handleBillBarcodeInsert = (rawCode?: string) => {
    const q = (rawCode ?? billBarcodeInput).trim().toLowerCase();
    if (!q) return;
    setBillBarcodeError('');
    const found = inventory.find(
      inv => inv.isActive !== false && ((inv.barcode || '').toLowerCase() === q || inv.sku.toLowerCase() === q)
    );
    if (!found) {
      setBillBarcodeError(isAr ? `لم يتم العثور على صنف بالباركود أو الكود "${q}"` : `No item found for barcode "${q}"`);
      return;
    }
    const resolvedCostPrice =
      getItemPriceForList(found.id, 'buying', billPriceListId || undefined) ?? found.costPrice;
    const existingIdx = billItems.findIndex(it => it.productId === found.id);
    let nextItems: typeof billItems;
    if (existingIdx >= 0) {
      nextItems = [...billItems];
      nextItems[existingIdx] = {
        ...nextItems[existingIdx],
        quantity: (Number(nextItems[existingIdx].quantity) || 0) + 1
      };
    } else {
      const isPlaceholderOnly =
        billItems.length === 1 && !billItems[0].productId && !billItems[0].description.trim();
      const newRow = {
        productId: found.id,
        description: found.name,
        quantity: 1,
        unitPrice: resolvedCostPrice,
        discountPercent: 0,
        taxPercent: settings.taxRate
      };
      nextItems = isPlaceholderOnly ? [newRow] : [...billItems, newRow];
    }
    setBillItems(nextItems);
    syncBillWarehouseForLines(nextItems);
    setBillBarcodeInput('');
  };

  const handleAddBillLine = () => {
    setBillItems(prev => [
      ...prev,
      { productId: '', description: '', quantity: 1, unitPrice: 0, discountPercent: 0, taxPercent: settings.taxRate }
    ]);
  };

  const handleRemoveBillLine = (idx: number) => {
    if (billItems.length <= 1) return;
    const next = billItems.filter((_, i) => i !== idx);
    setBillItems(next);
    syncBillWarehouseForLines(next);
  };

  const handleBillProductSelect = (idx: number, productId: string) => {
    if (!productId) {
      const copy = [...billItems];
      copy[idx] = { ...copy[idx], productId: '' };
      setBillItems(copy);
      syncBillWarehouseForLines(copy);
      return;
    }
    const prod = inventory.find(i => i.id === productId);
    const resolvedCostPrice = prod
      ? getItemPriceForList(prod.id, 'buying', billPriceListId || undefined) ?? prod.costPrice
      : undefined;
    const copy = [...billItems];
    copy[idx] = {
      ...copy[idx],
      productId,
      description: prod ? prod.name : copy[idx].description,
      unitPrice: resolvedCostPrice !== undefined ? resolvedCostPrice : copy[idx].unitPrice,
      taxPercent: copy[idx].taxPercent ?? settings.taxRate
    };
    setBillItems(copy);
    syncBillWarehouseForLines(copy);
  };

  const {
    grossSubtotal: billGrossSubtotal,
    totalDiscount: billTotalDiscount,
    subtotal: billSubtotal,
    totalTax: billTax,
    grandTotal: billGrandTotal,
    computedItems: billComputedItems
  } = calculateDocumentTotals(
    billItems.map((it, idx) => ({
      id: `pi-preview-${idx}`,
      description: it.description,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      discountPercent: it.discountPercent,
      taxPercent: it.taxPercent,
      total: 0,
      productId: it.productId || undefined,
      warehouseId: billWarehouseId || undefined
    })),
    {
      discountLevel: billDiscountLevel,
      taxLevel: billTaxLevel,
      invoiceDiscountType: billInvoiceDiscountType,
      invoiceDiscountValue: billInvoiceDiscountValue,
      invoiceTaxPercent: billInvoiceTaxPercent
    }
  );

  const billDocKey: BuildDocTypeKey = billDocType === 'purchase_order' ? 'purchase_order' : 'purchase_invoice';
  const billDocCfg = getDocTypeConfig(billDocKey);
  const billStdOv = (key: string) => billDocCfg.standardOverrides?.[key] || {};
  const isBillServiceOnly = computeBillServiceOnly(billItems);
  const isOrderModal = billDocType === 'purchase_order';
  const purchaseBills = purchaseInvoices.filter(b => (b.docType || 'purchase_invoice') === 'purchase_invoice');
  const purchaseOrders = purchaseInvoices.filter(b => b.docType === 'purchase_order');
  const activeDocList = isOrderModal ? purchaseOrders : purchaseBills;

  const validateAndEvaluateBill = (
    trigger: 'before_save' | 'on_submit'
  ): { ok: boolean; patchedFields?: Record<string, string | number | boolean>; appendedNote?: string } => {
    setBillRuleWarnings([]);
    if (!billSupplierId) {
      setBillFormError(isAr ? 'يرجى اختيار المورد أولاً أو إضافة مورد جديد' : 'Please select or add a supplier');
      return { ok: false };
    }
    const whReq =
      (billDocType === 'purchase_invoice' && !isBillServiceOnly) ||
      (!isBillServiceOnly && Boolean(billStdOv('warehouseId').required));
    if (whReq && !billStdOv('warehouseId').hidden && !billWarehouseId) {
      setBillFormError(
        isAr
          ? 'يرجى اختيار مستودع الاستلام (المستودع إلزامي لفواتير المنتجات، ويُعفى فقط في حالة الخدمات)'
          : 'Warehouse is required for product purchase bills (optional only for services)'
      );
      return { ok: false };
    }
    if (billStdOv('costCenterId').required && !billStdOv('costCenterId').hidden && !billCostCenterId) {
      setBillFormError(isAr ? 'مركز التكلفة إلزامي حسب تخصيص Build.' : 'Cost Center is required per Build customization.');
      return { ok: false };
    }
    if (billStdOv('notes').required && !billStdOv('notes').hidden && !billNotes.trim()) {
      setBillFormError(isAr ? 'حقل الملاحظات إلزامي حسب تخصيص Build.' : 'Notes field is required per Build customization.');
      return { ok: false };
    }
    if (billItems.length === 0) return { ok: false };
    const cfError = validateRequiredCustomFields(billDocCfg.customFields, billCustomFields, isAr);
    if (cfError) {
      setBillFormError(cfError);
      return { ok: false };
    }
    const enrichedItems = billComputedItems.map(it => ({
      ...it,
      costPrice: it.productId ? inventory.find(p => p.id === it.productId)?.costPrice : undefined
    }));
    const evalRes = evaluateBuildRules(trigger, billDocKey, {
      docType: billDocType,
      supplierId: billSupplierId,
      supplierName: suppliers.find(s => s.id === billSupplierId)?.name || '',
      warehouseId: isBillServiceOnly ? '' : billWarehouseId,
      costCenterId: billCostCenterId,
      notes: billNotes,
      subtotal: billSubtotal,
      totalDiscount: billTotalDiscount,
      totalTax: billTax,
      grandTotal: billGrandTotal,
      items: enrichedItems,
      customFields: billCustomFields
    });
    if (evalRes.blockedError) {
      setBillFormError(evalRes.blockedError);
      return { ok: false };
    }
    if (evalRes.warnings.length > 0) {
      setBillRuleWarnings(evalRes.warnings);
    }
    return { ok: true, patchedFields: evalRes.patchedFields, appendedNote: evalRes.appendedNote };
  };

  const buildBillPayloadFields = (
    rulePatches?: { patchedFields?: Record<string, string | number | boolean>; appendedNote?: string }
  ) => {
    const supplier = suppliers.find(s => s.id === billSupplierId);
    const isReturnActive = billDocType === 'purchase_invoice' && billIsReturn;
    const sign = isReturnActive ? -1 : 1;
    const patched = rulePatches?.patchedFields || {};
    const finalWarehouseIdRaw = patched.warehouseId !== undefined ? String(patched.warehouseId) : billWarehouseId;
    const finalCostCenterId = patched.costCenterId !== undefined ? String(patched.costCenterId) : billCostCenterId;
    const notesBase = patched.notes !== undefined ? String(patched.notes) : billNotes;
    const finalNotes = rulePatches?.appendedNote
      ? [notesBase, rulePatches.appendedNote].filter(Boolean).join('\n')
      : notesBase;
    const standardBillKeys = new Set(['notes', 'costCenterId', 'warehouseId']);
    const cfPatches: Record<string, string | number | boolean> = {};
    Object.entries(patched).forEach(([k, v]) => {
      if (!standardBillKeys.has(k)) cfPatches[k] = v;
    });
    const mergedCf = { ...billCustomFields, ...cfPatches };
    const effectiveWarehouseId = isBillServiceOnly ? undefined : (finalWarehouseIdRaw || undefined);

    const formattedItems: InvoiceItem[] = billComputedItems.map((it, idx) => ({
      ...it,
      quantity: sign * Math.abs(it.quantity),
      total: sign * Math.abs(it.total),
      id: `pi-item-${Date.now()}-${idx}`,
      warehouseId: effectiveWarehouseId
    }));

    const selectedCC = costCenters.find(cc => cc.id === finalCostCenterId);
    const costCenterName = selectedCC
      ? `${selectedCC.code} - ${isAr ? selectedCC.nameAr : selectedCC.nameEn || selectedCC.nameAr}`
      : undefined;
    const selectedBillBranch = branches.find(b => b.id === billBranchId);
    const selectedBillPriceList = buyingPriceLists.find(pl => pl.id === billPriceListId);
    const branchFields = {
      branchId: billBranchId || undefined,
      branchName: selectedBillBranch
        ? isAr
          ? selectedBillBranch.nameAr
          : selectedBillBranch.nameEn || selectedBillBranch.nameAr
        : undefined
    };
    return {
      supplier,
      isReturnActive,
      sign,
      fields: {
        companyId: activeCompany.id,
        docType: billDocType,
        isReturn: isReturnActive || undefined,
        returnAgainstId: isReturnActive ? (billReturnAgainstId || undefined) : undefined,
        returnAgainstNo: isReturnActive ? (billReturnAgainstNo || undefined) : undefined,
        supplierInvoiceNo: billSupplierInvoiceNo,
        supplierId: supplier?.id || billSupplierId,
        supplierName: supplier?.name || '',
        billDate,
        dueDate: billDueDate,
        items: formattedItems,
        subtotal: sign * Math.abs(billSubtotal),
        totalDiscount: sign * Math.abs(billTotalDiscount),
        totalTax: sign * Math.abs(billTax),
        grandTotal: sign * Math.abs(billGrandTotal),
        discountLevel: billDiscountLevel,
        taxLevel: billTaxLevel,
        invoiceDiscountType: billInvoiceDiscountType,
        invoiceDiscountValue: billInvoiceDiscountValue,
        invoiceTaxPercent: billInvoiceTaxPercent,
        warehouseId: effectiveWarehouseId,
        priceListId: billPriceListId || undefined,
        priceListName: selectedBillPriceList?.name,
        ...branchFields,
        costCenterId: finalCostCenterId || undefined,
        costCenterName,
        notes: finalNotes,
        attachments: billAttachments,
        customFields: Object.keys(mergedCf).length > 0 ? mergedCf : undefined
      }
    };
  };

  const handleSaveBill = (e: React.FormEvent) => {
    e.preventDefault();
    setBillFormError('');
    setBillSaveNotice('');
    if (liveBill && liveBill.status !== 'draft') {
      setBillFormError(
        isAr
          ? 'هذا المستند معتمد أو ملغي ومقفل ولا يمكن تعديله أو إعادة حفظه.'
          : 'This document is locked and cannot be edited or saved.'
      );
      return;
    }
    const check = validateAndEvaluateBill('before_save');
    if (!check.ok) return;

    const { supplier, isReturnActive, fields } = buildBillPayloadFields(check);
    if (!supplier) {
      setBillFormError(isAr ? 'المورد المحدد غير موجود، يرجى إعادة الاختيار' : 'Selected supplier not found');
      return;
    }

    if (liveBill) {
      updatePurchaseInvoice(liveBill.id, fields);
      setBillSaveNotice(
        isAr
          ? 'تم حفظ المسودة بنجاح — يمكنك متابعة التعديل أو الاعتماد من الشريط العلوي.'
          : 'Draft saved — continue editing or Submit above.'
      );
      setTimeout(() => setBillSaveNotice(''), 3500);
      return;
    }

    const prefix = billDocType === 'purchase_order' ? 'PO' : isReturnActive ? 'PRET' : settings.purchasePrefix;
    const count =
      purchaseInvoices.filter(
        b => (b.docType || 'purchase_invoice') === billDocType && Boolean(b.isReturn) === isReturnActive
      ).length + 1;
    const created = addPurchaseInvoice({
      ...fields,
      billNumber: `${prefix}-${String(count).padStart(3, '0')}`,
      amountPaid: 0,
      status: 'draft'
    });
    skipNextNoticeClearRef.current = true;
    openPurchaseInvoiceModal(created);
    setBillSaveNotice(
      isAr
        ? 'تم حفظ المسودة بنجاح — اضغط «اعتماد وترحيل» بالأعلى للتثبيت.'
        : 'Draft saved — click Submit above to lock and post.'
    );
    setTimeout(() => setBillSaveNotice(''), 3500);
  };

  const handleSubmitAndConfirmBill = () => {
    setBillFormError('');
    setBillSaveNotice('');
    if (!liveBill || liveBill.status !== 'draft' || !canPostBuying) return;

    const check = validateAndEvaluateBill('on_submit');
    if (!check.ok) return;
    const { supplier, fields } = buildBillPayloadFields(check);
    if (!supplier) {
      setBillFormError(isAr ? 'المورد المحدد غير موجود، يرجى إعادة الاختيار' : 'Selected supplier not found');
      return;
    }

    updatePurchaseInvoice(liveBill.id, { ...fields, status: 'submitted' });
    setBillSaveNotice(
      isAr ? 'تم اعتماد المستند وترحيله وقفله من التعديل بنجاح.' : 'Document submitted and locked.'
    );
    setTimeout(() => setBillSaveNotice(''), 3500);
  };

  const handleBillTaxLevelChange = (nextMode: TaxMode) => {
    setBillTaxLevel(nextMode);
    if (nextMode === 'invoice' && !billInvoiceTaxPercent) {
      setBillInvoiceTaxPercent(settings.taxRate);
    }
    if (nextMode === 'item') {
      setBillItems(prev => prev.map(it => ({ ...it, taxPercent: it.taxPercent || settings.taxRate })));
    }
  };

  const handleSaveQuickOrigBill = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setQuickOrigBillError('');
    const chosenSup = suppliers.find(s => s.id === quickOrigSupplierId);
    if (!quickOrigBillNum.trim() || !chosenSup || !quickOrigDesc.trim()) {
      setQuickOrigBillError(isAr ? 'يرجى إدخال رقم الفاتورة والمورد والبيان.' : 'Please enter bill #, supplier, and description.');
      return;
    }
    const q = Math.max(1, Number(quickOrigQty) || 1);
    const p = Math.max(0, Number(quickOrigPrice) || 0);
    const total = Math.round(q * p * 100) / 100;
    const bDate = quickOrigDate || new Date().toISOString().split('T')[0];
    const targetWhId = billWarehouseId || warehouses[0]?.id || '';
    const created = addPurchaseInvoice({
      companyId: activeCompany.id,
      docType: 'purchase_invoice',
      billNumber: quickOrigBillNum.trim(),
      supplierId: chosenSup.id,
      supplierName: chosenSup.name,
      billDate: bDate,
      dueDate: bDate,
      items: [
        {
          id: `orig-pi-${Date.now()}`,
          productId: quickOrigItemId || undefined,
          description: quickOrigDesc.trim(),
          quantity: q,
          unitPrice: p,
          discountPercent: 0,
          taxPercent: 0,
          total,
          warehouseId: targetWhId
        }
      ],
      subtotal: total,
      totalDiscount: 0,
      totalTax: 0,
      grandTotal: total,
      discountLevel: 'invoice',
      taxLevel: 'none',
      invoiceDiscountType: 'percent',
      invoiceDiscountValue: 0,
      invoiceTaxPercent: settings.taxRate,
      amountPaid: 0,
      status: 'submitted',
      warehouseId: targetWhId,
      branchId: billBranchId || undefined,
      costCenterId: billCostCenterId || undefined,
      notes: ''
    });
    setIsQuickOrigBillOpen(false);
    applyOriginalBillForReturn(created);
  };

  const sourcePO = liveBill?.sourceOrderId
    ? purchaseInvoices.find(b => b.id === liveBill.sourceOrderId)
    : undefined;
  const convertedBills = liveBill
    ? purchaseInvoices.filter(b => b.id !== liveBill.id && b.sourceOrderId === liveBill.id)
    : [];
  const returnOriginBill = liveBill?.returnAgainstId
    ? purchaseInvoices.find(b => b.id === liveBill.returnAgainstId)
    : undefined;
  const childBillReturns = liveBill
    ? purchaseInvoices.filter(b => b.id !== liveBill.id && b.returnAgainstId === liveBill.id)
    : [];
  const linkedBillPayments = liveBill
    ? paymentEntries.filter(p => {
        if ((p.companyId || 'comp-1') !== (liveBill.companyId || 'comp-1')) return false;
        if (p.linkedInvoiceId) return p.linkedInvoiceId === liveBill.id;
        if (p.linkedInvoiceNumber && p.linkedInvoiceNumber === liveBill.billNumber) return true;
        return (
          p.partyType === 'supplier' &&
          p.partyId === liveBill.supplierId &&
          Boolean(liveBill.billNumber) &&
          (p.remarks || '').includes(liveBill.billNumber)
        );
      })
    : [];
  const activeBillPayments = linkedBillPayments.filter(p => p.status !== 'cancelled');
  const hasBlockingBillPayments =
    Boolean(
      liveBill &&
        (liveBill.docType || 'purchase_invoice') === 'purchase_invoice' &&
        liveBill.status !== 'cancelled'
    ) &&
    (activeBillPayments.length > 0 || Math.abs(liveBill?.amountPaid || 0) > 0.01);
  const totalBillRelationsCount =
    (sourcePO || liveBill?.sourceOrderNumber ? 1 : 0) +
    convertedBills.length +
    (returnOriginBill || liveBill?.returnAgainstNo ? 1 : 0) +
    childBillReturns.length +
    linkedBillPayments.length;

  const isBillLocked = Boolean(liveBill && liveBill.status !== 'draft');
  const currentBillIdx = liveBill ? activeDocList.findIndex(b => b.id === liveBill.id) : -1;

  const handleCloseModal = () => {
    setPrintingBill(null);
    setOverlayBillPaymentId(null);
    setShowBillDetailsPanel(false);
    setBillDeleteBlockedMsg('');
    setBillSaveNotice('');
    closePurchaseInvoiceModal();
  };

  const handleAmendCancelledBill = () => {
    if (!liveBill || liveBill.status !== 'cancelled') return;
    const isRet = Boolean(liveBill.isReturn || liveBill.grandTotal < 0);
    const docKind = liveBill.docType || 'purchase_invoice';
    const prefix = docKind === 'purchase_order' ? 'PO' : isRet ? 'PRET' : settings.purchasePrefix;
    const count =
      purchaseInvoices.filter(
        b => (b.docType || 'purchase_invoice') === docKind && Boolean(b.isReturn) === isRet
      ).length + 1;
    const amended = addPurchaseInvoice({
      companyId: liveBill.companyId || activeCompany.id,
      docType: docKind,
      billNumber: `${prefix}-${String(count).padStart(3, '0')}`,
      isReturn: liveBill.isReturn,
      returnAgainstId: liveBill.returnAgainstId,
      returnAgainstNo: liveBill.returnAgainstNo,
      supplierInvoiceNo: liveBill.supplierInvoiceNo,
      supplierId: liveBill.supplierId,
      supplierName: liveBill.supplierName,
      billDate: new Date().toISOString().split('T')[0],
      dueDate: liveBill.dueDate,
      items: liveBill.items.map((it, idx) => ({ ...it, id: `pi-amend-${Date.now()}-${idx}` })),
      subtotal: liveBill.subtotal,
      totalDiscount: liveBill.totalDiscount,
      totalTax: liveBill.totalTax,
      grandTotal: liveBill.grandTotal,
      discountLevel: liveBill.discountLevel,
      taxLevel: liveBill.taxLevel,
      invoiceDiscountType: liveBill.invoiceDiscountType,
      invoiceDiscountValue: liveBill.invoiceDiscountValue,
      invoiceTaxPercent: liveBill.invoiceTaxPercent,
      warehouseId: liveBill.warehouseId,
      priceListId: liveBill.priceListId,
      priceListName: liveBill.priceListName,
      branchId: liveBill.branchId,
      branchName: liveBill.branchName,
      costCenterId: liveBill.costCenterId,
      costCenterName: liveBill.costCenterName,
      notes: liveBill.notes,
      attachments: liveBill.attachments,
      customFields: liveBill.customFields,
      amountPaid: 0,
      status: 'draft'
    });
    skipNextNoticeClearRef.current = true;
    openPurchaseInvoiceModal(amended);
    setBillSaveNotice(isAr ? 'تم إنشاء نسخة معدلة كمسودة قابلة للتحرير.' : 'Created amended draft copy.');
    setTimeout(() => setBillSaveNotice(''), 3500);
  };

  const handleTriggerCancelBill = () => {
    if (!liveBill || liveBill.status === 'cancelled' || liveBill.status === 'draft') return;
    if (hasBlockingBillPayments) {
      setBillDeleteBlockedMsg(
        isAr
          ? 'تحتوي فاتورة الشراء على دفعات مالية مرتبطة. اختر إلغاء الفاتورة مع دفعاتها أو إنشاء مرتجع / قيد استرداد.'
          : 'This bill has linked active payments. Choose to cancel the bill & its payments or create a return/refund.'
      );
      return;
    }
    cancelPurchaseInvoice(liveBill.id, { cancelPayments: true });
    setBillSaveNotice(isAr ? 'تم إلغاء المستند وعكس أثره بنجاح.' : 'Document cancelled and reversed.');
    setTimeout(() => setBillSaveNotice(''), 3500);
  };

  const billStatusBadgeNode = liveBill ? (
    liveBill.status === 'cancelled' ? (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-2 py-0.5 rounded">
        <Ban className="w-3 h-3" />
        <span>{isAr ? 'ملغاة' : 'Cancelled'}</span>
      </span>
    ) : liveBill.status === 'draft' ? (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded">
        <Clock className="w-3 h-3" />
        <span>{isAr ? 'مسودة' : 'Draft'}</span>
      </span>
    ) : liveBill.status === 'paid' ? (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded">
        <CheckCircle2 className="w-3 h-3" />
        <span>{isAr ? 'مسددة بالكامل' : 'Paid'}</span>
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded">
        <CheckCircle2 className="w-3 h-3" />
        <span>{isAr ? 'مؤكد' : 'Confirmed'}</span>
      </span>
    )
  ) : (
    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded">
      <Clock className="w-3 h-3" />
      <span>{isAr ? 'مسودة جديدة' : 'New Draft'}</span>
    </span>
  );

  const billViewMenuItems: ErpDropdownItem[] = liveBill
    ? [
        {
          id: 'toggle-details',
          label: showBillDetailsPanel
            ? isAr ? 'إخفاء تفاصيل الربط وسجل الدفع' : 'Hide Details & Payment Log'
            : isAr ? 'تفاصيل الربط وسجل الدفعات' : 'Details & Payment Log',
          icon: Info,
          badge: totalBillRelationsCount > 0 ? totalBillRelationsCount : undefined,
          onClick: () => setShowBillDetailsPanel(prev => !prev)
        },
        ...(sourcePO
          ? [
              {
                id: 'open-source-po',
                label: isAr ? `فتح طلب الشراء: ${sourcePO.billNumber}` : `Open PO: ${sourcePO.billNumber}`,
                icon: ClipboardList,
                dividerBefore: true,
                onClick: () => openPurchaseInvoiceModal(sourcePO)
              }
            ]
          : []),
        ...(returnOriginBill
          ? [
              {
                id: 'open-return-orig-bill',
                label: isAr ? `الفاتورة الأصلية: ${returnOriginBill.billNumber}` : `Original: ${returnOriginBill.billNumber}`,
                icon: ExternalLink,
                onClick: () => openPurchaseInvoiceModal(returnOriginBill)
              }
            ]
          : []),
        ...convertedBills.map(cb => ({
          id: `cb-${cb.id}`,
          label: isAr ? `فاتورة محولة: ${cb.billNumber}` : `Bill: ${cb.billNumber}`,
          icon: ArrowRightLeft,
          onClick: () => openPurchaseInvoiceModal(cb)
        })),
        ...childBillReturns.map(ret => ({
          id: `ret-bill-${ret.id}`,
          label: isAr ? `مرتجع مرتبط: ${ret.billNumber}` : `Return: ${ret.billNumber}`,
          icon: RotateCcw,
          onClick: () => openPurchaseInvoiceModal(ret)
        }))
      ]
    : [];

  const billCreateMenuItems: ErpDropdownItem[] = [
    ...(liveBill &&
    (liveBill.docType || 'purchase_invoice') !== 'purchase_order' &&
    liveBill.status !== 'draft' &&
    liveBill.status !== 'cancelled' &&
    liveBill.status !== 'paid' &&
    Math.abs(liveBill.amountPaid) < Math.abs(liveBill.grandTotal)
      ? [
          {
            id: 'bill-record-payment',
            label:
              liveBill.isReturn || liveBill.grandTotal < 0
                ? isAr ? 'تحصيل المسترد من المورد' : 'Collect Refund'
                : isAr ? 'تسجيل السداد (سند صرف)' : 'Record Payment',
            icon: Receipt,
            onClick: () => setIsBillPayModalOpen(true)
          }
        ]
      : []),
    ...(liveBill &&
    !isOrderModal &&
    !liveBill.isReturn &&
    liveBill.grandTotal > 0 &&
    liveBill.status !== 'draft' &&
    liveBill.status !== 'cancelled'
      ? [
          {
            id: 'create-bill-return',
            label: isAr ? 'إنشاء فاتورة مرتجع مشتريات' : 'Create Purchase Return',
            icon: RotateCcw,
            onClick: () =>
              openPurchaseInvoiceModal(null, { docType: 'purchase_invoice', returnAgainst: liveBill })
          }
        ]
      : []),
    ...(liveBill && liveBill.docType === 'purchase_order' && liveBill.status !== 'draft' && liveBill.status !== 'cancelled'
      ? [
          {
            id: 'po-to-bill',
            label: isAr ? 'تحويل إلى فاتورة شراء' : 'Convert to Purchase Invoice',
            icon: ArrowRightLeft,
            onClick: () => {
              const createdBill = convertPurchaseOrderToInvoice(liveBill.id);
              if (createdBill) openPurchaseInvoiceModal(createdBill);
              else handleCloseModal();
            }
          }
        ]
      : [])
  ];

  const billActionMenuItems: ErpDropdownItem[] = [
    ...(!liveBill && !isOrderModal
      ? [
          {
            id: 'toggle-bill-return',
            label: billIsReturn
              ? isAr ? 'الرجوع لفاتورة شراء عادية' : 'Switch to Standard Bill'
              : isAr ? 'تبديل إلى مرتجع مشتريات (إشعار مدين)' : 'Switch to Purchase Return',
            icon: RotateCcw,
            onClick: () => {
              const nextRet = !billIsReturn;
              setBillIsReturn(nextRet);
              if (!nextRet) {
                setBillReturnAgainstId('');
                setBillReturnAgainstNo('');
              }
            }
          }
        ]
      : []),
    ...(liveBill && liveBill.status === 'draft' && canPostBuying
      ? [
          {
            id: 'submit-bill',
            label: isAr ? 'اعتماد وترحيل المستند' : 'Submit & Lock Document',
            icon: CheckCircle2,
            onClick: handleSubmitAndConfirmBill
          }
        ]
      : []),
    ...(liveBill && liveBill.status !== 'draft' && liveBill.status !== 'cancelled' && canPostBuying
      ? [
          {
            id: 'cancel-bill',
            label: !isOrderModal ? (isAr ? 'إلغاء الفاتورة' : 'Cancel Bill') : (isAr ? 'إلغاء الطلب' : 'Cancel Order'),
            icon: Ban,
            danger: true,
            confirmText: hasBlockingBillPayments
              ? undefined
              : !isOrderModal
              ? isAr
                ? 'تأكيد إلغاء فاتورة الشراء وعكس أثرها؟'
                : 'Confirm cancel purchase bill?'
              : isAr
              ? 'تأكيد إلغاء طلب الشراء؟'
              : 'Confirm cancel purchase order?',
            confirmYesLabel: isAr ? 'نعم، إلغاء' : 'Yes, Cancel',
            onClick: handleTriggerCancelBill
          }
        ]
      : []),
    ...(liveBill && liveBill.status === 'cancelled'
      ? [
          {
            id: 'amend-bill',
            label: isAr ? 'إنشاء نسخة معدلة (مسودة)' : 'Amend as New Draft',
            icon: Copy,
            onClick: handleAmendCancelledBill
          }
        ]
      : [])
  ];

  const billSidebarChips: ErpSidebarLinkChip[] = liveBill
    ? [
        ...(sourcePO
          ? [
              {
                id: `sb-po-${sourcePO.id}`,
                label: isAr ? `طلب: ${sourcePO.billNumber}` : `PO: ${sourcePO.billNumber}`,
                tone: 'indigo' as const,
                onClick: () => openPurchaseInvoiceModal(sourcePO)
              }
            ]
          : []),
        ...(returnOriginBill
          ? [
              {
                id: `sb-orig-bill-${returnOriginBill.id}`,
                label: isAr ? `الأصل: ${returnOriginBill.billNumber}` : `Orig: ${returnOriginBill.billNumber}`,
                tone: 'slate' as const,
                onClick: () => openPurchaseInvoiceModal(returnOriginBill)
              }
            ]
          : []),
        ...convertedBills.map(cb => ({
          id: `sb-cb-${cb.id}`,
          label: cb.billNumber,
          tone: 'emerald' as const,
          onClick: () => openPurchaseInvoiceModal(cb)
        })),
        ...childBillReturns.map(ret => ({
          id: `sb-ret-bill-${ret.id}`,
          label: ret.billNumber,
          tone: 'rose' as const,
          onClick: () => openPurchaseInvoiceModal(ret)
        })),
        ...linkedBillPayments.map(p => ({
          id: `sb-bill-pay-${p.id}`,
          label: `${p.paymentNumber} (${formatCurrency(p.amount)})`,
          tone: (p.status === 'cancelled' ? 'slate' : 'emerald') as ErpSidebarLinkChip['tone'],
          onClick: () => setOverlayBillPaymentId(p.id)
        }))
      ]
    : [];

  const selectedSupplierName = suppliers.find(s => s.id === billSupplierId)?.name || '';

  return (
    <>
      <div className="fixed inset-0 z-[65] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
        <div className="relative w-full max-w-6xl max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 my-auto">
          <div
            className={`px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0 space-y-2 rounded-t-2xl ${
              !isOrderModal && billIsReturn
                ? 'bg-rose-50/70 dark:bg-rose-950/20'
                : 'bg-slate-50/70 dark:bg-slate-800/40'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1 flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {liveBill
                    ? isOrderModal
                      ? isAr ? `طلب شراء: ${liveBill.billNumber}` : `Purchase Order: ${liveBill.billNumber}`
                      : billIsReturn
                      ? isAr ? `مرتجع مشتريات: ${liveBill.billNumber}` : `Purchase Return: ${liveBill.billNumber}`
                      : isAr ? `فاتورة شراء: ${liveBill.billNumber}` : `Purchase Invoice: ${liveBill.billNumber}`
                    : isOrderModal
                    ? isAr ? 'إنشاء طلب شراء جديد' : 'New Purchase Order'
                    : billIsReturn
                    ? isAr ? 'إنشاء فاتورة مرتجع مشتريات (إشعار مدين)' : 'New Purchase Return (Debit Note)'
                    : isAr ? 'إنشاء فاتورة شراء جديدة' : 'New Purchase Invoice'}
                </h2>
                <span
                  className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-md border ${
                    !isOrderModal && billIsReturn
                      ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800'
                      : !isOrderModal && billTaxLevel === 'none'
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                      : 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                  }`}
                >
                  {isOrderModal
                    ? isAr ? 'طلب شراء' : 'Purchase Order'
                    : billIsReturn
                    ? isAr ? 'مرتجع مشتريات / إشعار مدين' : 'Debit Note / Return'
                    : isAr ? 'فاتورة مشتريات' : 'Purchase Invoice'}
                </span>
                {billStatusBadgeNode}
                {!isOrderModal && billIsReturn && billReturnAgainstNo && (
                  <span className="px-2 py-0.5 text-[11px] font-mono font-semibold rounded bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400">
                    {isAr ? `مرتبطة بـ ${billReturnAgainstNo}` : `Against ${billReturnAgainstNo}`}
                  </span>
                )}
              </div>

              <ErpDocToolbar
                isAr={isAr}
                viewItems={billViewMenuItems}
                createItems={billCreateMenuItems}
                actionItems={billActionMenuItems}
                primaryAction={
                  liveBill && liveBill.status === 'draft' && canPostBuying
                    ? {
                        label: isAr ? 'اعتماد وترحيل' : 'Submit',
                        icon: CheckCircle2,
                        tone: 'indigo',
                        onClick: handleSubmitAndConfirmBill
                      }
                    : undefined
                }
                onPrint={liveBill ? () => setPrintingBill(liveBill) : undefined}
                sendMenuNode={
                  liveBill ? (
                    <SendActionMenu
                      variant="outline"
                      compact
                      docType={(liveBill.docType || 'purchase_invoice') === 'purchase_order' ? 'purchase_order' : 'purchase_invoice'}
                      getPayload={() => {
                        const matchedSup = suppliers.find(s => s.id === liveBill.supplierId);
                        const printableDoc = mapPurchaseBillToPrintable(liveBill, warehouses, suppliers);
                        return {
                          docData: liveBill as unknown as Record<string, unknown>,
                          printableDoc,
                          printFormatId: liveBill.printFormatId,
                          referenceId: liveBill.id,
                          referenceName: liveBill.billNumber,
                          defaultPhone: matchedSup?.phone || '',
                          defaultEmail: matchedSup?.email || '',
                          defaultRecipientName: liveBill.supplierName || matchedSup?.name || ''
                        };
                      }}
                    />
                  ) : undefined
                }
                prevNext={
                  liveBill && activeDocList.length > 1 && currentBillIdx >= 0
                    ? {
                        hasPrev: currentBillIdx > 0,
                        hasNext: currentBillIdx < activeDocList.length - 1,
                        onPrev: () => openPurchaseInvoiceModal(activeDocList[currentBillIdx - 1]),
                        onNext: () => openPurchaseInvoiceModal(activeDocList[currentBillIdx + 1]),
                        counterText: `${currentBillIdx + 1} / ${activeDocList.length}`
                      }
                    : undefined
                }
                deleteConfig={
                  liveBill && canDeleteBuying && (liveBill.status === 'draft' || liveBill.status === 'cancelled')
                    ? {
                        label: isAr ? 'حذف المستند' : 'Delete',
                        onDelete: () => {
                          if (hasBlockingBillPayments) {
                            setBillDeleteBlockedMsg(
                              isAr
                                ? 'لا يمكن حذف فاتورة الشراء لوجود دفعات مالية مرتبطة بها. يجب إما إلغاء الفاتورة مع دفعاتها أو إنشاء مرتجع / قيد استرداد.'
                                : 'Cannot delete bill with active payments. Cancel the bill and its payments or create a return/refund instead.'
                            );
                            return;
                          }
                          const res = deletePurchaseInvoice(liveBill.id);
                          if (!res.ok) {
                            setBillDeleteBlockedMsg(
                              res.reason === 'no_permission'
                                ? isAr
                                  ? 'ليست لديك صلاحية لحذف مستندات المشتريات.'
                                  : 'You do not have permission to delete buying documents.'
                                : res.reason === 'must_cancel_first'
                                ? isAr
                                  ? 'لا يمكن حذف المستند قبل إلغائه أولاً. استخدم «إلغاء» من قائمة الإجراءات ثم احذف المستند.'
                                  : 'Document must be cancelled before deletion.'
                                : isAr
                                ? 'لا يمكن حذف فاتورة الشراء لوجود دفعات مالية مرتبطة بها.'
                                : 'Cannot delete bill with active payments.'
                            );
                            return;
                          }
                          handleCloseModal();
                        }
                      }
                    : undefined
                }
                sidebarOpen={showBillSidebar}
                onToggleSidebar={() => setShowBillSidebar(s => !s)}
                onClose={handleCloseModal}
              />
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span>{isAr ? 'الشركة:' : 'Company:'}</span>
                <select
                  disabled={isBillLocked}
                  value={activeCompany.id}
                  onChange={e => {
                    const nextId = e.target.value;
                    const targetComp = allowedCompanies.find(c => c.id === nextId);
                    const nextBranches = getCompanyBranches(nextId).filter(
                      b => b.isActive && (!currentUser?.allowedBranchIds || currentUser.allowedBranchIds.includes(b.id))
                    );
                    const nextDef = nextBranches.find(b => b.isDefault) || nextBranches[0];
                    switchCompany(nextId, { preserveModal: true });
                    setBillSupplierId('');
                    setBillBranchId(nextDef?.id || '');
                    setBillWarehouseId(nextDef?.warehouseId || '');
                    setBillCostCenterId(nextDef?.costCenterId || '');
                    if (targetComp && !liveBill) {
                      setBillInvoiceTaxPercent(targetComp.settings.taxRate);
                    }
                  }}
                  aria-label={isAr ? 'تغيير الشركة' : 'Change Company'}
                  className="px-2 py-0.5 text-[11px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-indigo-500 disabled:opacity-60"
                >
                  {allowedCompanies.map(c => (
                    <option key={c.id} value={c.id}>
                      {isAr ? c.settings.name : c.settings.nameEn || c.settings.name} ({c.settings.currency})
                    </option>
                  ))}
                </select>
              </div>

              {(branches.length > 0 || billBranchId) && (
                <div className="flex items-center gap-1.5 min-w-[200px]">
                  <GitBranch className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                  <span>{isAr ? 'الفرع:' : 'Branch:'}</span>
                  <div className="flex-1 min-w-[165px]">
                    <SelectOrAdd
                      entityType="branch"
                      compact
                      disabled={isBillLocked}
                      value={billBranchId}
                      placeholder={isAr ? '-- بدون فرع --' : '-- No Branch --'}
                      onChange={val => {
                        const chosen = branches.find(b => b.id === val);
                        setBillBranchId(val);
                        if (chosen?.warehouseId && !isBillServiceOnly) setBillWarehouseId(chosen.warehouseId);
                        if (chosen?.costCenterId) setBillCostCenterId(chosen.costCenterId);
                      }}
                      onCreated={chosen => {
                        if (chosen?.warehouseId && !isBillServiceOnly) setBillWarehouseId(chosen.warehouseId);
                        if (chosen?.costCenterId) setBillCostCenterId(chosen.costCenterId);
                      }}
                      options={branches
                        .filter(b => b.isActive || b.id === billBranchId)
                        .map(b => ({
                          value: b.id,
                          label: `${isAr ? b.nameAr : b.nameEn || b.nameAr} (${b.code})`
                        }))}
                    />
                  </div>
                </div>
              )}
            </div>

            {billDeleteBlockedMsg && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>{billDeleteBlockedMsg}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBillDeleteBlockedMsg('')}
                    className="p-0.5 rounded text-amber-700 dark:text-amber-300 hover:bg-amber-200/60 dark:hover:bg-amber-900/60 shrink-0"
                    aria-label={isAr ? 'إغلاق التنبيه' : 'Dismiss'}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                {liveBill && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        cancelPurchaseInvoice(liveBill.id, { cancelPayments: true });
                        setBillDeleteBlockedMsg('');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>{isAr ? 'إلغاء الفاتورة وإلغاء الدفعات المرتبطة' : 'Cancel Bill & Linked Payments'}</span>
                    </button>
                    {!liveBill.isReturn && liveBill.grandTotal > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setBillDeleteBlockedMsg('');
                          openPurchaseInvoiceModal(null, { docType: 'purchase_invoice', returnAgainst: liveBill });
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 text-[11px] font-semibold"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{isAr ? 'إنشاء مرتجع / قيد استرداد' : 'Create Return / Refund Note'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setShowBillDetailsPanel(true);
                        setBillDeleteBlockedMsg('');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 text-[11px] font-semibold"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      <span>{isAr ? 'عرض سجل الدفعات' : 'View Payment Log'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
            <ErpDocSidebar
              open={showBillSidebar}
              title={
                selectedSupplierName ||
                liveBill?.supplierName ||
                (isOrderModal ? (isAr ? 'طلب شراء' : 'Purchase Order') : (isAr ? 'فاتورة مشتريات' : 'Purchase Invoice'))
              }
              docNumber={liveBill?.billNumber}
              statusBadge={billStatusBadgeNode}
              isLocked={isBillLocked}
              onPrint={liveBill ? () => setPrintingBill(liveBill) : undefined}
              attachmentsCount={billAttachments.length}
              linkedChips={billSidebarChips}
              createdByName={currentUser?.name}
              createdAt={liveBill?.createdAt}
              docDate={billDate}
              isAr={isAr}
            />

            <form onSubmit={handleSaveBill} className="flex-1 overflow-y-auto p-6 space-y-4">
              {liveBill && (
                <ErpDocLockBanner
                  status={liveBill.status}
                  isAr={isAr}
                  onAmend={handleAmendCancelledBill}
                />
              )}

              {liveBill && showBillDetailsPanel && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-indigo-200 dark:border-indigo-900/70 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                      <Info className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      <span>{isAr ? 'تفاصيل الفاتورة والربط وسجل الدفعات' : 'Bill Details, Links & Payment History'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowBillDetailsPanel(false)}
                      className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                    >
                      {isAr ? 'إخفاء' : 'Hide'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
                      <span className="text-[11px] text-slate-400 block">{isAr ? 'تاريخ الإنشاء والمصدر' : 'Created & Origin'}</span>
                      <div className="font-mono font-semibold text-slate-800 dark:text-slate-100">
                        {liveBill.createdAt ? liveBill.createdAt.split('T')[0] : liveBill.billDate}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {sourcePO || liveBill.sourceOrderNumber
                          ? isAr
                            ? `أُنشئت من طلب الشراء ${sourcePO?.billNumber || liveBill.sourceOrderNumber}`
                            : `Created from PO ${sourcePO?.billNumber || liveBill.sourceOrderNumber}`
                          : isAr
                          ? 'إنشاء مباشر'
                          : 'Direct Entry'}
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1.5">
                      <span className="text-[11px] text-slate-400 block">{isAr ? 'المستندات المرتبطة' : 'Linked Documents'}</span>
                      <div className="flex flex-wrap gap-1.5">
                        {sourcePO && (
                          <button
                            type="button"
                            onClick={() => openPurchaseInvoiceModal(sourcePO)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[11px] font-semibold hover:bg-indigo-100"
                          >
                            <Link2 className="w-3 h-3" />
                            <span>{isAr ? `طلب شراء: ${sourcePO.billNumber}` : `PO: ${sourcePO.billNumber}`}</span>
                          </button>
                        )}
                        {returnOriginBill && (
                          <button
                            type="button"
                            onClick={() => openPurchaseInvoiceModal(returnOriginBill)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-200"
                          >
                            <Link2 className="w-3 h-3" />
                            <span>{isAr ? `الأصل: ${returnOriginBill.billNumber}` : `Original: ${returnOriginBill.billNumber}`}</span>
                          </button>
                        )}
                        {convertedBills.map(cb => (
                          <button
                            key={cb.id}
                            type="button"
                            onClick={() => openPurchaseInvoiceModal(cb)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold hover:bg-emerald-100"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>{isAr ? `فاتورة محولة: ${cb.billNumber}` : `Bill: ${cb.billNumber}`}</span>
                          </button>
                        ))}
                        {childBillReturns.map(ret => (
                          <button
                            key={ret.id}
                            type="button"
                            onClick={() => openPurchaseInvoiceModal(ret)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-[11px] font-semibold hover:bg-rose-100"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>{isAr ? `مرتجع: ${ret.billNumber}` : `Return: ${ret.billNumber}`}</span>
                          </button>
                        ))}
                        {!sourcePO && !returnOriginBill && convertedBills.length === 0 && childBillReturns.length === 0 && (
                          <span className="text-[11px] text-slate-400">
                            {isAr ? 'لا توجد مستندات أخرى مرتبطة' : 'No other linked documents'}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
                      <span className="text-[11px] text-slate-400 block">{isAr ? 'ملخص الدفعات' : 'Payments Summary'}</span>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">{isAr ? 'عدد الدفعات النشطة:' : 'Active Payments:'}</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">{activeBillPayments.length}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">{isAr ? 'إجمالي المسدد:' : 'Total Paid:'}</span>
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(Math.abs(liveBill.amountPaid))}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <Receipt className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{isAr ? 'سجل الدفعات والسندات المرتبطة' : 'Linked Payments Log'}</span>
                    </h4>
                    {linkedBillPayments.length === 0 ? (
                      <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-700 text-center text-[11px] text-slate-400">
                        {isAr ? 'لا توجد دفعات مسجلة على هذا المستند بعد' : 'No payments recorded for this document yet'}
                      </div>
                    ) : (
                      <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-x-auto bg-white dark:bg-slate-900">
                        <table className="w-full text-[11px] text-start">
                          <thead>
                            <tr className="bg-slate-100/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                              <th className="py-2 px-3 text-start font-semibold">{isAr ? 'رقم السند' : 'Voucher #'}</th>
                              <th className="py-2 px-3 text-start font-semibold">{isAr ? 'التاريخ' : 'Date'}</th>
                              <th className="py-2 px-3 text-start font-semibold">{isAr ? 'طريقة الدفع / الحساب' : 'Method / Account'}</th>
                              <th className="py-2 px-3 text-end font-semibold">{isAr ? 'المبلغ' : 'Amount'}</th>
                              <th className="py-2 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                              <th className="py-2 px-3 text-end font-semibold">{isAr ? 'إجراء' : 'Action'}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {linkedBillPayments.map(p => {
                              const acc = chartOfAccounts.find(a => a.id === p.bankOrCashAccountId);
                              const isPayCancelled = p.status === 'cancelled';
                              return (
                                <tr key={p.id} className={isPayCancelled ? 'opacity-60 bg-slate-50/50 dark:bg-slate-900/50' : ''}>
                                  <td className="py-2 px-3 font-mono font-semibold text-slate-900 dark:text-white">
                                    {p.paymentNumber}
                                  </td>
                                  <td className="py-2 px-3 font-mono text-slate-500 dark:text-slate-400">{p.date}</td>
                                  <td className="py-2 px-3 text-slate-700 dark:text-slate-300">
                                    {getPaymentMethodLabel(p.modeOfPayment) || p.modeOfPayment}
                                    {acc ? ` · ${isAr ? acc.nameAr : acc.nameEn || acc.nameAr}` : ''}
                                  </td>
                                  <td className="py-2 px-3 text-end font-mono font-bold text-emerald-700 dark:text-emerald-400">
                                    {formatCurrency(p.amount)}
                                  </td>
                                  <td className="py-2 px-3 text-center">
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                        isPayCancelled
                                          ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                                          : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                                      }`}
                                    >
                                      {isPayCancelled ? (isAr ? 'ملغي' : 'Cancelled') : (isAr ? 'مؤكد' : 'Confirmed')}
                                    </span>
                                  </td>
                                  <td className="py-2 px-3 text-end">
                                    <div className="inline-flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => setOverlayBillPaymentId(p.id)}
                                        className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 font-semibold"
                                      >
                                        {isAr ? 'فتح السند' : 'Open'}
                                      </button>
                                      {!isPayCancelled && (
                                        <button
                                          type="button"
                                          onClick={() => updatePaymentEntry(p.id, { status: 'cancelled' })}
                                          className="px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 font-semibold"
                                        >
                                          {isAr ? 'إلغاء الدفع' : 'Cancel'}
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {billFormError && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{billFormError}</span>
                </div>
              )}

              {billSaveNotice && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{billSaveNotice}</span>
                </div>
              )}

              {billRuleWarnings.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 space-y-1">
                  {billRuleWarnings.map((w, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}

              <fieldset disabled={isBillLocked} className="space-y-4 disabled:opacity-90">
                {!liveBill && !isOrderModal && billIsReturn && (
                  <div className="p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900 flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-rose-700 dark:text-rose-300 shrink-0">
                      <RotateCcw className="w-4 h-4" />
                      <span>{isAr ? 'إرجاع من فاتورة شراء سابقة (اختياري):' : 'Return Against Bill (Optional):'}</span>
                    </div>
                    <div className="flex-1 min-w-[240px]">
                      <SelectOrAdd
                        entityType="searchable"
                        compact
                        disabled={isBillLocked}
                        value={billReturnAgainstId}
                        onChange={chosenId => {
                          if (!chosenId) {
                            setBillReturnAgainstId('');
                            setBillReturnAgainstNo('');
                            return;
                          }
                          const foundOrig = purchaseBills.find(b => b.id === chosenId);
                          if (foundOrig) applyOriginalBillForReturn(foundOrig);
                        }}
                        allowAllOption={{
                          value: '',
                          label: isAr ? '— مرتجع مستقل بدون ربط بفاتورة محددة —' : '— Standalone Purchase Return —'
                        }}
                        placeholder={isAr ? 'ابحث عن فاتورة مشتريات أو أضف جديدة...' : 'Search purchase bill or add new...'}
                        options={purchaseBills
                          .filter(
                            b =>
                              !b.isReturn &&
                              b.grandTotal > 0 &&
                              b.status !== 'draft' &&
                              (!billSupplierId || b.supplierId === billSupplierId)
                          )
                          .map(orig => ({
                            value: orig.id,
                            label: `${orig.billNumber} — ${orig.supplierName} (${orig.billDate}) · ${formatCurrency(orig.grandTotal)}`
                          }))}
                        onAddNew={term => {
                          const count = purchaseBills.filter(b => !b.isReturn).length + 1;
                          setQuickOrigBillNum(term || `${settings.purchasePrefix}-${String(count).padStart(3, '0')}`);
                          setQuickOrigSupplierId(billSupplierId || suppliers[0]?.id || '');
                          setQuickOrigDate(new Date().toISOString().split('T')[0]);
                          const firstProd = inventory[0];
                          setQuickOrigItemId(firstProd?.id || '');
                          setQuickOrigDesc(firstProd?.name || (isAr ? 'مشتريات بضائع' : 'Purchase Item'));
                          setQuickOrigQty(1);
                          setQuickOrigPrice(firstProd?.costPrice || 0);
                          setQuickOrigBillError('');
                          setIsQuickOrigBillOpen(true);
                        }}
                        onAddNewLabel={isAr ? '+ إضافة فاتورة مشتريات جديدة' : '+ Add New Purchase Bill'}
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <PartySearchSelect
                      type="supplier"
                      disabled={isBillLocked}
                      label={isAr ? 'المورد (اختر أو إضافة جديدة)' : 'Supplier (Select / Add)'}
                      selectedId={billSupplierId}
                      selectedName={suppliers.find(s => s.id === billSupplierId)?.name}
                      placeholder={isAr ? '— اختر المورد أو أضف جديد —' : '— Select or add supplier —'}
                      onSelect={party => {
                        setBillSupplierId(party.id);
                      }}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isOrderModal
                        ? isAr ? 'رقم عرض / مرجع المورد' : 'Supplier Reference #'
                        : isAr ? 'رقم فاتورة المورد الورقية' : 'Supplier Invoice #'}
                    </label>
                    <input
                      type="text"
                      value={billSupplierInvoiceNo}
                      onChange={e => setBillSupplierInvoiceNo(e.target.value)}
                      placeholder="e.g. SINV-8821"
                      className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>

                  {!billStdOv('warehouseId').hidden && (
                    <div>
                      <SelectOrAdd
                        entityType="warehouse"
                        required={
                          (billDocType === 'purchase_invoice' && !isBillServiceOnly) ||
                          (!isBillServiceOnly && Boolean(billStdOv('warehouseId').required))
                        }
                        disabled={isBillLocked || isBillServiceOnly}
                        label={
                          isBillServiceOnly
                            ? isAr ? 'المستودع (غير مطلوب للخدمات)' : 'Warehouse (N/A for Services)'
                            : (isAr ? billStdOv('warehouseId').labelAr : billStdOv('warehouseId').labelEn) ||
                              (billDocType === 'purchase_invoice'
                                ? isAr ? 'مستودع الاستلام *' : 'Destination Warehouse *'
                                : isAr ? 'مستودع الاستلام' : 'Destination Warehouse')
                        }
                        value={isBillServiceOnly ? '' : billWarehouseId}
                        onChange={setBillWarehouseId}
                        placeholder={
                          isBillServiceOnly
                            ? isAr ? 'بنود خدمة — بدون مستودع' : 'Service only — no warehouse'
                            : isAr ? 'اختر المستودع أو أضف جديد...' : 'Select or add warehouse...'
                        }
                        options={warehouses.map(w => ({ value: w.id, label: `${w.code} - ${w.name}` }))}
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isOrderModal ? (isAr ? 'تاريخ الطلب' : 'Order Date') : (isAr ? 'تاريخ الفاتورة' : 'Bill Date')}
                    </label>
                    <input
                      type="date"
                      required
                      value={billDate}
                      onChange={e => setBillDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isOrderModal ? (isAr ? 'تاريخ التوريد المتوقع' : 'Expected Date') : (isAr ? 'تاريخ الاستحقاق' : 'Due Date')}
                    </label>
                    <input
                      type="date"
                      required
                      value={billDueDate}
                      onChange={e => setBillDueDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <SelectOrAdd
                      entityType="price_list"
                      defaultPriceListType="buying"
                      disabled={isBillLocked}
                      label={isAr ? 'قائمة أسعار الشراء' : 'Buying Price List'}
                      value={billPriceListId}
                      onChange={handleBillPriceListChange}
                      placeholder={isAr ? 'اختر قائمة الأسعار أو أضف...' : 'Select or add price list...'}
                      options={buyingPriceLists
                        .filter(pl => pl.isActive !== false || pl.id === billPriceListId)
                        .map(pl => ({
                          value: pl.id,
                          label: isAr ? pl.name : pl.nameEn || pl.name
                        }))}
                    />
                  </div>
                  {!billStdOv('costCenterId').hidden && (
                    <div>
                      <SelectOrAdd
                        entityType="cost_center"
                        required={Boolean(billStdOv('costCenterId').required)}
                        disabled={isBillLocked}
                        label={
                          (isAr ? billStdOv('costCenterId').labelAr : billStdOv('costCenterId').labelEn) ||
                          (isAr ? 'مركز التكلفة' : 'Cost Center')
                        }
                        value={billCostCenterId}
                        onChange={setBillCostCenterId}
                        placeholder={isAr ? 'اختر مركز التكلفة أو أضف جديد...' : 'Select or add cost center...'}
                        options={costCenters
                          .filter(cc => !cc.isGroup && cc.isActive)
                          .map(cc => ({
                            value: cc.id,
                            label: `${cc.code} - ${isAr ? cc.nameAr : cc.nameEn || cc.nameAr}`
                          }))}
                      />
                    </div>
                  )}
                </div>

                {/* Discount & Tax Scope Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                      {isAr ? 'بنود المستند والمنتجات' : 'Line Items'}
                    </h3>

                    <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {isAr ? 'الخصم:' : 'Discount:'}
                      </span>
                      <div className="inline-flex rounded-md bg-white dark:bg-slate-900 p-0.5 border border-slate-200 dark:border-slate-700">
                        <button
                          type="button"
                          onClick={() => setBillDiscountLevel('invoice')}
                          className={`px-2 py-0.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                            billDiscountLevel === 'invoice'
                              ? 'bg-indigo-600 text-white'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {isAr ? 'على الفاتورة' : 'Invoice'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setBillDiscountLevel('item')}
                          className={`px-2 py-0.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                            billDiscountLevel === 'item'
                              ? 'bg-indigo-600 text-white'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {isAr ? 'على البند' : 'Per Item'}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {isAr ? 'الضريبة:' : 'Tax:'}
                      </span>
                      <div className="inline-flex rounded-md bg-white dark:bg-slate-900 p-0.5 border border-slate-200 dark:border-slate-700">
                        <button
                          type="button"
                          onClick={() => handleBillTaxLevelChange('invoice')}
                          className={`px-2 py-0.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                            billTaxLevel === 'invoice'
                              ? 'bg-indigo-600 text-white'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {isAr ? 'على الفاتورة' : 'Invoice'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleBillTaxLevelChange('item')}
                          className={`px-2 py-0.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                            billTaxLevel === 'item'
                              ? 'bg-indigo-600 text-white'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {isAr ? 'على البند' : 'Per Item'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleBillTaxLevelChange('none')}
                          className={`px-2 py-0.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                            billTaxLevel === 'none'
                              ? 'bg-slate-700 dark:bg-slate-600 text-white'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {isAr ? 'بدون ضريبة (0)' : 'No Tax (0)'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {!isBillLocked && (
                    <button
                      type="button"
                      onClick={handleAddBillLine}
                      className="flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isAr ? 'إضافة بند آخر' : 'Add Item'}</span>
                    </button>
                  )}
                </div>

                {/* Barcode Quick Insert Bar */}
                {!isBillLocked && (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 p-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl">
                    <div className="relative flex-1">
                      <ScanBarcode className="w-4 h-4 text-indigo-500 absolute top-1/2 -translate-y-1/2 start-3" />
                      <input
                        type="text"
                        dir="ltr"
                        value={billBarcodeInput}
                        onChange={e => {
                          setBillBarcodeInput(e.target.value);
                          if (billBarcodeError) setBillBarcodeError('');
                        }}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            e.stopPropagation();
                            handleBillBarcodeInsert();
                          }
                        }}
                        placeholder={isAr ? 'امسح أو أدخل الباركود / SKU ثم اضغط Enter لإدراج الصنف...' : 'Scan or enter barcode / SKU and press Enter...'}
                        className="w-full ps-9 pe-3 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleBillBarcodeInsert()}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      {isAr ? 'إدراج بالباركود' : 'Add by Barcode'}
                    </button>
                    {billBarcodeError && (
                      <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                        {billBarcodeError}
                      </span>
                    )}
                  </div>
                )}

                {/* Bill Line Items Table */}
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                  <table className="w-full text-xs text-start">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                        <th className="py-2.5 px-3 text-start font-semibold min-w-[210px]">{isAr ? 'الصنف / الوصف (اختر أو أضف)' : 'Item / Description'}</th>
                        <th className="py-2.5 px-3 text-end font-semibold w-20">{isAr ? 'الكمية' : 'Qty'}</th>
                        <th className="py-2.5 px-3 text-end font-semibold w-24">{isAr ? 'سعر التكلفة' : 'Unit Cost'}</th>
                        {billDiscountLevel === 'item' && (
                          <th className="py-2.5 px-3 text-center font-semibold w-20">{isAr ? 'خصم %' : 'Disc %'}</th>
                        )}
                        {billTaxLevel === 'item' && (
                          <th className="py-2.5 px-3 text-center font-semibold w-20">{isAr ? 'ضريبة %' : 'Tax %'}</th>
                        )}
                        <th className="py-2.5 px-3 text-end font-semibold w-28">{isAr ? 'الإجمالي' : 'Total'}</th>
                        <th className="py-2.5 px-2 text-center w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                      {billItems.map((item, idx) => (
                        <tr key={idx} className="align-top">
                          <td className="py-2 px-3">
                            <div className="space-y-1.5">
                              <SelectOrAdd
                                entityType="inventory_item"
                                compact
                                disabled={isBillLocked}
                                value={item.productId}
                                onChange={val => handleBillProductSelect(idx, val)}
                                placeholder={isAr ? 'اختر الصنف أو أضف جديد...' : 'Select or add item...'}
                                options={inventory.map(inv => ({
                                  value: inv.id,
                                  label: `${inv.name} (SKU: ${inv.sku}${inv.barcode ? ` · ${inv.barcode}` : ''})`
                                }))}
                              />
                              <input
                                type="text"
                                required
                                value={item.description}
                                onChange={e => {
                                  const v = e.target.value;
                                  setBillItems(p => {
                                    const c = [...p];
                                    c[idx].description = v;
                                    return c;
                                  });
                                }}
                                placeholder={isAr ? 'وصف الصنف / البند' : 'Description'}
                                className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                              />
                            </div>
                          </td>
                          <td className="py-2 px-3 text-end">
                            <NumericInput
                              min={1}
                              required
                              value={item.quantity}
                              onChange={q => {
                                setBillItems(p => {
                                  const c = [...p];
                                  c[idx].quantity = q;
                                  return c;
                                });
                              }}
                              className="w-full px-2 py-1 text-xs font-mono font-bold text-end bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-white tabular-nums"
                            />
                          </td>
                          <td className="py-2 px-3 text-end">
                            <NumericInput
                              min={0}
                              required
                              value={item.unitPrice}
                              onChange={pr => {
                                setBillItems(p => {
                                  const c = [...p];
                                  c[idx].unitPrice = pr;
                                  return c;
                                });
                              }}
                              className="w-full px-2 py-1 text-xs font-mono font-bold text-end bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-white tabular-nums"
                            />
                          </td>
                          {billDiscountLevel === 'item' && (
                            <td className="py-2 px-2 text-center">
                              <NumericInput
                                min={0}
                                max={100}
                                value={item.discountPercent}
                                onChange={d => {
                                  setBillItems(p => {
                                    const c = [...p];
                                    c[idx].discountPercent = d;
                                    return c;
                                  });
                                }}
                                className="w-full px-2 py-1 text-xs font-mono text-center bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-white tabular-nums"
                              />
                            </td>
                          )}
                          {billTaxLevel === 'item' && (
                            <td className="py-2 px-2 text-center">
                              <NumericInput
                                min={0}
                                max={100}
                                value={item.taxPercent}
                                onChange={t => {
                                  setBillItems(p => {
                                    const c = [...p];
                                    c[idx].taxPercent = t;
                                    return c;
                                  });
                                }}
                                className="w-full px-2 py-1 text-xs font-mono text-center bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-white tabular-nums"
                              />
                            </td>
                          )}
                          <td className="py-2 px-3 text-end font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                            {formatCurrency(billComputedItems[idx]?.total ?? item.quantity * item.unitPrice)}
                          </td>
                          <td className="py-2 px-2 text-center">
                            {billItems.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveBillLine(idx)}
                                className="text-slate-400 hover:text-rose-500 p-1"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Totals & Notes Section */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                  {!billStdOv('notes').hidden ? (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {(isAr ? billStdOv('notes').labelAr : billStdOv('notes').labelEn) ||
                          (isAr ? 'ملاحظات وتوجيهات الدفع' : 'Notes & Payment Instructions')}
                        {billStdOv('notes').required && <span className="text-rose-500 ms-1">*</span>}
                      </label>
                      <textarea
                        rows={4}
                        required={Boolean(billStdOv('notes').required)}
                        value={billNotes}
                        onChange={e => setBillNotes(e.target.value)}
                        placeholder={isAr ? 'ملاحظات...' : 'Notes...'}
                        className="w-full p-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  ) : (
                    <div />
                  )}

                  {/* Totals Summary */}
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
                    {(billTotalDiscount > 0 || billDiscountLevel === 'invoice') && (
                      <div className="flex justify-between text-slate-600 dark:text-slate-400">
                        <span>{isAr ? 'المجموع قبل الخصم:' : 'Gross Subtotal:'}</span>
                        <span className="font-semibold tabular-nums">{formatCurrency(billGrossSubtotal)}</span>
                      </div>
                    )}

                    {billDiscountLevel === 'invoice' ? (
                      <div className="flex items-center justify-between gap-2 text-rose-600 dark:text-rose-400">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold whitespace-nowrap">{isAr ? 'خصم الفاتورة:' : 'Discount:'}</span>
                          <div className="inline-flex rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-0.5">
                            <button
                              type="button"
                              onClick={() => setBillInvoiceDiscountType('percent')}
                              className={`px-1.5 py-0.5 text-[10px] font-bold rounded ${
                                billInvoiceDiscountType === 'percent'
                                  ? 'bg-indigo-600 text-white'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              %
                            </button>
                            <button
                              type="button"
                              onClick={() => setBillInvoiceDiscountType('amount')}
                              className={`px-1.5 py-0.5 text-[10px] font-bold rounded ${
                                billInvoiceDiscountType === 'amount'
                                  ? 'bg-indigo-600 text-white'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {settings.currencySymbol}
                            </button>
                          </div>
                          <NumericInput
                            min={0}
                            max={billInvoiceDiscountType === 'percent' ? 100 : undefined}
                            value={billInvoiceDiscountValue}
                            onChange={setBillInvoiceDiscountValue}
                            className="w-16 px-1.5 py-0.5 text-xs text-center font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-white tabular-nums"
                          />
                        </div>
                        <span className="font-semibold tabular-nums">-{formatCurrency(billTotalDiscount)}</span>
                      </div>
                    ) : (
                      billTotalDiscount > 0 && (
                        <div className="flex justify-between text-rose-600 dark:text-rose-400">
                          <span>{isAr ? 'إجمالي خصم البنود:' : 'Item Discounts:'}</span>
                          <span className="font-semibold tabular-nums">-{formatCurrency(billTotalDiscount)}</span>
                        </div>
                      )
                    )}

                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>
                        {billTotalDiscount > 0 || billDiscountLevel === 'invoice'
                          ? isAr
                            ? billTaxLevel === 'none' ? 'الصافي:' : 'الصافي قبل الضريبة:'
                            : billTaxLevel === 'none' ? 'Net Subtotal:' : 'Net Subtotal (Excl. VAT):'
                          : isAr
                          ? billTaxLevel === 'none' ? 'المجموع الفرعي:' : 'المجموع قبل الضريبة:'
                          : 'Subtotal:'}
                      </span>
                      <span className="font-semibold tabular-nums">{formatCurrency(billSubtotal)}</span>
                    </div>

                    {billTaxLevel === 'invoice' ? (
                      <div className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-400">
                        <div className="flex items-center gap-1.5">
                          <span>{isAr ? 'ضريبة القيمة المضافة:' : 'Invoice VAT:'}</span>
                          <NumericInput
                            min={0}
                            max={100}
                            value={billInvoiceTaxPercent}
                            onChange={setBillInvoiceTaxPercent}
                            className="w-14 px-1.5 py-0.5 text-xs text-center font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-white tabular-nums"
                          />
                          <span className="text-[11px] font-semibold">%</span>
                        </div>
                        <span className="font-semibold tabular-nums">{formatCurrency(billTax)}</span>
                      </div>
                    ) : billTaxLevel === 'item' ? (
                      <div className="flex justify-between text-slate-600 dark:text-slate-400">
                        <span>{isAr ? 'ضريبة القيمة المضافة (على البنود):' : 'VAT (Per Item):'}</span>
                        <span className="font-semibold tabular-nums">{formatCurrency(billTax)}</span>
                      </div>
                    ) : (
                      <div className="flex justify-between text-slate-500 dark:text-slate-400">
                        <span>{isAr ? 'الضريبة:' : 'Tax:'}</span>
                        <span className="font-semibold font-mono tabular-nums">{formatCurrency(0)}</span>
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between text-sm font-bold text-slate-900 dark:text-white">
                      <span>
                        {!isOrderModal && billIsReturn
                          ? isAr ? 'إجمالي مرتجع المشتريات (إشعار مدين):' : 'Debit Note Total:'
                          : isAr ? 'المبلغ الإجمالي:' : 'Grand Total:'}
                      </span>
                      <span
                        className={`tabular-nums ${
                          !isOrderModal && billIsReturn
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-indigo-600 dark:text-indigo-400'
                        }`}
                      >
                        {!isOrderModal && billIsReturn ? `-${formatCurrency(billGrandTotal)}` : formatCurrency(billGrandTotal)}
                      </span>
                    </div>
                    {liveBill && (liveBill.docType || 'purchase_invoice') !== 'purchase_order' && Math.abs(liveBill.amountPaid) > 0 && (
                      <>
                        <div className="flex justify-between text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                          <span>
                            {liveBill.isReturn || liveBill.grandTotal < 0
                              ? isAr ? 'المسترد حتى الآن:' : 'Refunded So Far:'
                              : isAr ? 'المدفوع حتى الآن:' : 'Paid So Far:'}
                          </span>
                          <span className="tabular-nums font-mono">{formatCurrency(Math.abs(liveBill.amountPaid))}</span>
                        </div>
                        <div className="flex justify-between text-xs text-amber-700 dark:text-amber-400 font-bold">
                          <span>
                            {liveBill.isReturn || liveBill.grandTotal < 0
                              ? isAr ? 'المتبقي للاسترداد:' : 'Remaining Refund:'
                              : isAr ? 'المتبقي للسداد:' : 'Remaining Balance:'}
                          </span>
                          <span className="tabular-nums font-mono">
                            {formatCurrency(Math.max(0, Math.abs(liveBill.grandTotal) - Math.abs(liveBill.amountPaid)))}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <CustomFieldsSection
                  fields={billDocCfg.customFields}
                  values={billCustomFields}
                  onChange={setBillCustomFields}
                  isAr={isAr}
                  disabled={isBillLocked}
                  titleAr={billDocCfg.customSectionTitleAr}
                  titleEn={billDocCfg.customSectionTitleEn}
                />
              </fieldset>

              <AttachmentsField
                attachments={billAttachments}
                title={
                  isBillLocked
                    ? isAr
                      ? 'المرفقات والمستندات المؤيدة (متاحة للإرفاق رغم قفل المستند)'
                      : 'Attachments (Can still attach while locked)'
                    : undefined
                }
                onChange={next => {
                  setBillAttachments(next);
                  if (isBillLocked && liveBill) {
                    updatePurchaseInvoice(liveBill.id, { attachments: next });
                    setBillSaveNotice(isAr ? 'تم حفظ المرفقات بنجاح.' : 'Attachments saved.');
                    setTimeout(() => setBillSaveNotice(''), 2500);
                  }
                }}
                compact
              />

              {billSaveNotice && (
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{billSaveNotice}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                {!isBillLocked && (
                  <button
                    type="submit"
                    className={`px-5 py-2 text-xs font-semibold text-white rounded-lg transition-colors shadow-xs ${
                      !isOrderModal && billIsReturn
                        ? 'bg-rose-600 hover:bg-rose-700'
                        : 'bg-indigo-600 hover:bg-indigo-700'
                    }`}
                  >
                    {!isOrderModal && billIsReturn
                      ? isAr ? 'حفظ مرتجع المشتريات' : 'Save Return'
                      : isAr ? 'حفظ' : 'Save'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
        <PaymentVoucherOverlayModal
          paymentId={overlayBillPaymentId}
          onClose={() => setOverlayBillPaymentId(null)}
          onOpenPayment={id => setOverlayBillPaymentId(id)}
        />
      </div>

      {/* Printable Purchase Document Modal */}
      {printingBill && (() => {
        const pDocData = mapPurchaseBillToPrintable(printingBill, warehouses, suppliers);
        const pDocType = pDocData.docType;
        const pCustomFieldDefs = getDocTypeConfig(
          pDocType === 'purchase_order' ? 'purchase_order' : 'purchase_invoice'
        ).customFields;

        const titleAr =
          printingBill.docType === 'purchase_order'
            ? `معاينة طلب شراء: ${printingBill.billNumber}`
            : printingBill.isReturn || printingBill.grandTotal < 0
            ? `معاينة مرتجع مشتريات: ${printingBill.billNumber}`
            : `معاينة فاتورة مشتريات: ${printingBill.billNumber}`;

        const titleEn =
          printingBill.docType === 'purchase_order'
            ? `Purchase Order: ${printingBill.billNumber}`
            : printingBill.isReturn || printingBill.grandTotal < 0
            ? `Debit Note: ${printingBill.billNumber}`
            : `Purchase Invoice: ${printingBill.billNumber}`;

        return (
          <DocumentPrintModal
            doc={pDocData}
            onClose={() => setPrintingBill(null)}
            titleAr={titleAr}
            titleEn={titleEn}
            initialFormatId={printingBill.printFormatId}
            customFieldDefs={pCustomFieldDefs}
            elementId="printable-document"
          />
        );
      })()}

      {/* Portal Quick-Add Original Purchase Bill Modal */}
      {isQuickOrigBillOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setIsQuickOrigBillOpen(false)}
          >
            <div
              className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Plus className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                    {isAr ? 'إضافة فاتورة مشتريات جديدة للربط بالمرتجع' : 'Quick Add Purchase Bill'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsQuickOrigBillOpen(false)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleSaveQuickOrigBill} className="p-5 space-y-3.5 text-xs">
                {quickOrigBillError && (
                  <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-semibold">
                    {quickOrigBillError}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'رقم الفاتورة *' : 'Bill # *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={quickOrigBillNum}
                      onChange={e => setQuickOrigBillNum(e.target.value)}
                      className="w-full px-3 py-2 font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'تاريخ الفاتورة *' : 'Date *'}
                    </label>
                    <input
                      type="date"
                      required
                      value={quickOrigDate}
                      onChange={e => setQuickOrigDate(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
                <div>
                  <PartySearchSelect
                    type="supplier"
                    label={isAr ? 'المورد *' : 'Supplier *'}
                    selectedId={quickOrigSupplierId}
                    selectedName={suppliers.find(s => s.id === quickOrigSupplierId)?.name}
                    onSelect={p => setQuickOrigSupplierId(p.id)}
                    required
                  />
                </div>
                <div>
                  <SelectOrAdd
                    entityType="inventory_item"
                    label={isAr ? 'الصنف (اختياري)' : 'Item (Optional)'}
                    value={quickOrigItemId}
                    onChange={id => {
                      setQuickOrigItemId(id);
                      const found = inventory.find(it => it.id === id);
                      if (found) {
                        setQuickOrigDesc(found.name);
                        setQuickOrigPrice(found.costPrice);
                      }
                    }}
                    options={inventory.map(p => ({ value: p.id, label: `${p.name} (${p.sku})` }))}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الوصف / البيان *' : 'Description *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={quickOrigDesc}
                    onChange={e => setQuickOrigDesc(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'الكمية *' : 'Quantity *'}
                    </label>
                    <NumericInput
                      min={1}
                      value={quickOrigQty}
                      onChange={setQuickOrigQty}
                      className="w-full px-3 py-2 font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'سعر التكلفة *' : 'Unit Cost *'}
                    </label>
                    <NumericInput
                      min={0}
                      value={quickOrigPrice}
                      onChange={setQuickOrigPrice}
                      className="w-full px-3 py-2 font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsQuickOrigBillOpen(false)}
                    className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                  >
                    {isAr ? 'إنشاء وربط بالمرتجع' : 'Create & Select'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {liveBill && (
        <RecordPaymentModal
          isOpen={isBillPayModalOpen}
          onClose={() => setIsBillPayModalOpen(false)}
          direction={liveBill.isReturn || liveBill.grandTotal < 0 ? 'receive' : 'pay'}
          isReturnDoc={Boolean(liveBill.isReturn || liveBill.grandTotal < 0)}
          documentNumber={liveBill.billNumber}
          partyName={liveBill.supplierName}
          totalAmount={Math.abs(liveBill.grandTotal)}
          alreadyPaid={Math.abs(liveBill.amountPaid)}
          onConfirm={payload => {
            markPurchaseInvoicePaid(liveBill.id, payload.amount, payload);
            setIsBillPayModalOpen(false);
          }}
        />
      )}
    </>
  );
};
