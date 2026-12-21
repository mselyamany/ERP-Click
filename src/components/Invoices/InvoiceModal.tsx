import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useErp } from '../../context/ErpContext';
import {
  InvoiceItem,
  DocumentType,
  InvoiceStatus,
  TaxDiscountLevel,
  TaxMode,
  InvoiceDiscountType,
  AttachmentItem,
  BuildDocTypeKey
} from '../../types/erp';
import { calculateDocumentTotals } from '../../utils/invoiceMath';
import { mapSalesInvoiceToPrintable } from '../../utils/printableDocMappers';
import {
  X,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  ArrowRightLeft,
  ClipboardList,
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
  Clock,
  QrCode
} from 'lucide-react';
import { SendActionMenu } from '../Common/SendActionMenu';
import { PartySearchSelect } from '../Common/PartySearchSelect';
import { SelectOrAdd } from '../Common/SelectOrAdd';
import { NumericInput } from '../Common/NumericInput';
import { AttachmentsField } from '../Common/AttachmentsField';
import { RecordPaymentModal } from '../Common/RecordPaymentModal';
import { PaymentVoucherOverlayModal } from '../Common/PaymentVoucherOverlayModal';
import {
  ErpDocLockBanner,
  ErpDocSidebar,
  ErpDocToolbar,
  ErpDropdownItem,
  ErpSidebarLinkChip
} from '../Common/ErpDocChrome';
import {
  CustomFieldsSection,
  buildCustomFieldInitialValues,
  validateRequiredCustomFields
} from '../Common/CustomFieldsSection';

export const InvoiceModal: React.FC = () => {
  const {
    invoiceModalOpen,
    setInvoiceModalOpen,
    invoiceModalDocType,
    editingInvoice,
    invoiceReturnTarget,
    setInvoiceReturnTarget,
    openInvoiceReturn,
    addInvoice,
    updateInvoice,
    deleteInvoice,
    cancelInvoice,
    markInvoicePaid,
    convertQuoteToInvoice,
    convertQuoteToSalesOrder,
    convertSalesOrderToInvoice,
    setPreviewInvoice,
    inventory,
    warehouses,
    settings,
    activeCompany,
    allowedCompanies,
    switchCompany,
    branches,
    getCompanyBranches,
    currentUser,
    clients,
    invoices,
    costCenters,
    paymentMethods,
    paymentEntries,
    updatePaymentEntry,
    getPaymentMethodLabel,
    chartOfAccounts,
    sellingPriceLists,
    getItemPriceForList,
    setActiveTab,
    setSellingSubTab,
    setZatcaSubTab,
    isModuleEnabledForCompany,
    getZatcaConfigForCompany,
    submitInvoiceToZatca,
    openInvoiceModal,
    getDocTypeConfig,
    evaluateBuildRules,
    hasPermission,
    language,
    formatCurrency
  } = useErp();

  const resolvePaymentMethodId = (val: string) =>
    paymentMethods.find(pm => pm.id === val || pm.code === val)?.id || val;

  const isAr = language === 'ar';

  const [docType, setDocType] = useState<DocumentType>('invoice');
  const [docNumber, setDocNumber] = useState('');
  const [clientId, setClientId] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientTaxNumber, setClientTaxNumber] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState<InvoiceStatus>('draft');
  const [warehouseId, setWarehouseId] = useState('');
  const [priceListId, setPriceListId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [costCenterId, setCostCenterId] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [barcodeError, setBarcodeError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [notes, setNotes] = useState('');
  const [terms, setTerms] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [formError, setFormError] = useState('');

  const [discountLevel, setDiscountLevel] = useState<TaxDiscountLevel>('invoice');
  const [taxLevel, setTaxLevel] = useState<TaxMode>('none');
  const [invoiceDiscountType, setInvoiceDiscountType] = useState<InvoiceDiscountType>('percent');
  const [invoiceDiscountValue, setInvoiceDiscountValue] = useState<number>(0);
  const [invoiceTaxPercent, setInvoiceTaxPercent] = useState<number>(settings.taxRate);
  const [isReturnDoc, setIsReturnDoc] = useState<boolean>(false);
  const [returnAgainstId, setReturnAgainstId] = useState<string>('');
  const [returnAgainstNo, setReturnAgainstNo] = useState<string>('');

  // Quick-Add Original Sales Invoice Modal (inside Return flow)
  const [isQuickOrigInvOpen, setIsQuickOrigInvOpen] = useState(false);
  const [quickOrigInvNum, setQuickOrigInvNum] = useState('');
  const [quickOrigClientId, setQuickOrigClientId] = useState('');
  const [quickOrigClientName, setQuickOrigClientName] = useState('');
  const [quickOrigDate, setQuickOrigDate] = useState('');
  const [quickOrigItemId, setQuickOrigItemId] = useState('');
  const [quickOrigDesc, setQuickOrigDesc] = useState('');
  const [quickOrigQty, setQuickOrigQty] = useState<number>(1);
  const [quickOrigPrice, setQuickOrigPrice] = useState<number>(0);
  const [quickOrigError, setQuickOrigError] = useState('');
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [showDetailsPanel, setShowDetailsPanel] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);
  const [deleteBlockedMsg, setDeleteBlockedMsg] = useState('');
  const [saveNotice, setSaveNotice] = useState('');
  const [overlayPaymentId, setOverlayPaymentId] = useState<string | null>(null);
  const [customFields, setCustomFields] = useState<Record<string, string | number | boolean>>({});
  const [ruleWarnings, setRuleWarnings] = useState<string[]>([]);

  const [items, setItems] = useState<InvoiceItem[]>([
    {
      id: 'item-1',
      description: '',
      quantity: 1,
      unitPrice: 0,
      discountPercent: 0,
      taxPercent: settings.taxRate,
      total: 0
    }
  ]);

  const computeIsServiceOnly = (lines: InvoiceItem[]) => {
    const linked = lines
      .map(it => (it.productId ? inventory.find(p => p.id === it.productId) : undefined))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
    return linked.length > 0 && linked.every(p => p.type === 'service');
  };

  const resolveDefaultWarehouseId = (preferredBranchId = branchId) => {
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

  const syncWarehouseForLines = (nextLines: InvoiceItem[]) => {
    if (computeIsServiceOnly(nextLines)) {
      setWarehouseId('');
    } else if (!warehouseId) {
      setWarehouseId(resolveDefaultWarehouseId());
    }
  };

  const closeModal = () => {
    setIsPayModalOpen(false);
    setOverlayPaymentId(null);
    setShowDetailsPanel(false);
    setDeleteBlockedMsg('');
    setSaveNotice('');
    setInvoiceReturnTarget(null);
    setInvoiceModalOpen(false);
  };

  const applyOriginalInvoiceForReturn = (orig: typeof invoices[number]) => {
    setClientId(orig.clientId);
    setClientName(orig.clientName);
    setClientTaxNumber(orig.clientTaxNumber || '');
    setClientPhone(orig.clientPhone || '');
    setClientEmail(orig.clientEmail || '');
    setWarehouseId(orig.warehouseId || warehouseId);
    setBranchId(orig.branchId || branchId);
    setCostCenterId(orig.costCenterId || costCenterId);
    setPaymentMethod(resolvePaymentMethodId(orig.paymentMethod || ''));
    setReturnAgainstId(orig.id);
    setReturnAgainstNo(orig.number);
    const inferredDiscountLevel: TaxDiscountLevel =
      orig.discountLevel ||
      (orig.items.some(it => (it.discountPercent || 0) > 0) ? 'item' : 'invoice');
    const inferredTaxLevel: TaxMode =
      orig.taxLevel ||
      (orig.totalTax === 0 && orig.subtotal > 0 ? 'none' : 'invoice');
    const derivedTaxPct =
      orig.invoiceTaxPercent ??
      (Math.abs(orig.subtotal) > 0
        ? Math.round((Math.abs(orig.totalTax) / Math.abs(orig.subtotal)) * 10000) / 100
        : settings.taxRate);
    setDiscountLevel(inferredDiscountLevel);
    setTaxLevel(inferredTaxLevel);
    setInvoiceDiscountType(orig.invoiceDiscountType || 'percent');
    setInvoiceDiscountValue(Math.abs(orig.invoiceDiscountValue ?? 0));
    setInvoiceTaxPercent(derivedTaxPct);
    setNotes(isAr ? `مرتجع مبيعات مقابل الفاتورة ${orig.number}` : `Sales return against invoice ${orig.number}`);
    setItems(
      orig.items.map((it, idx) => ({
        ...it,
        id: `ret-item-${Date.now()}-${idx}`,
        quantity: Math.abs(it.quantity),
        discountPercent: Math.abs(it.discountPercent ?? 0),
        taxPercent: it.taxPercent ?? derivedTaxPct,
        total: Math.abs(it.total)
      }))
    );
  };

  const resolveDefaultSellingListId = () =>
    sellingPriceLists.find(pl => pl.isDefault && pl.isActive)?.id ||
    sellingPriceLists.find(pl => pl.isActive)?.id ||
    sellingPriceLists[0]?.id ||
    '';

  useEffect(() => {
    if (invoiceModalOpen && !priceListId && sellingPriceLists.length > 0) {
      setPriceListId(resolveDefaultSellingListId());
    }
  }, [invoiceModalOpen, priceListId, sellingPriceLists]);

  useEffect(() => {
    if (!invoiceModalOpen) return;
    setFormError('');
    setDeleteBlockedMsg('');
    setShowDetailsPanel(false);
    setIsPayModalOpen(false);
    setRuleWarnings([]);

    if (editingInvoice) {
      const editBuildKey: BuildDocTypeKey =
        editingInvoice.type === 'quote'
          ? 'quotation'
          : editingInvoice.type === 'sales_order'
          ? 'sales_order'
          : 'sales_invoice';
      const editDocCfg = getDocTypeConfig(editBuildKey);
      const isRet = Boolean(editingInvoice.isReturn || editingInvoice.grandTotal < 0);
      setIsReturnDoc(isRet);
      setReturnAgainstId(editingInvoice.returnAgainstId || '');
      setReturnAgainstNo(editingInvoice.returnAgainstNo || '');
      setDocType(editingInvoice.type);
      setDocNumber(editingInvoice.number);
      setClientId(editingInvoice.clientId);
      setClientName(editingInvoice.clientName);
      setClientTaxNumber(editingInvoice.clientTaxNumber || '');
      setClientPhone(editingInvoice.clientPhone || '');
      setClientEmail(editingInvoice.clientEmail || '');
      setIssueDate(editingInvoice.issueDate);
      setDueDate(editingInvoice.dueDate);
      setStatus(editingInvoice.status);
      setWarehouseId(editingInvoice.warehouseId || '');
      setPriceListId(editingInvoice.priceListId || resolveDefaultSellingListId());
      setBranchId(editingInvoice.branchId || '');
      setCostCenterId(editingInvoice.costCenterId || '');
      setPaymentMethod(resolvePaymentMethodId(editingInvoice.paymentMethod || ''));
      setNotes(editingInvoice.notes || '');
      setTerms(editingInvoice.terms || '');
      setAttachments(editingInvoice.attachments || []);
      setCustomFields(buildCustomFieldInitialValues(editDocCfg.customFields, editingInvoice.customFields));
      const absSub = Math.abs(editingInvoice.subtotal);
      const absTax = Math.abs(editingInvoice.totalTax);
      const inferredDiscountLevel: TaxDiscountLevel =
        editingInvoice.discountLevel ||
        (editingInvoice.items.some(it => (it.discountPercent || 0) > 0) ? 'item' : 'invoice');
      const inferredTaxLevel: TaxMode =
        editingInvoice.taxLevel ||
        (absTax === 0 && absSub > 0
          ? 'none'
          : editingInvoice.items.length > 1 &&
            new Set(editingInvoice.items.map(it => it.taxPercent ?? settings.taxRate)).size > 1
          ? 'item'
          : 'invoice');
      const derivedTaxPct =
        editingInvoice.invoiceTaxPercent ??
        (absSub > 0
          ? Math.round((absTax / absSub) * 10000) / 100
          : settings.taxRate);
      setDiscountLevel(inferredDiscountLevel);
      setTaxLevel(inferredTaxLevel);
      setInvoiceDiscountType(editingInvoice.invoiceDiscountType || 'percent');
      setInvoiceDiscountValue(Math.abs(editingInvoice.invoiceDiscountValue ?? 0));
      setInvoiceTaxPercent(derivedTaxPct);
      setItems(
        editingInvoice.items.map(it => ({
          ...it,
          quantity: Math.abs(it.quantity),
          discountPercent: Math.abs(it.discountPercent ?? 0),
          taxPercent: it.taxPercent ?? derivedTaxPct,
          total: Math.abs(it.total)
        }))
      );
    } else if (invoiceReturnTarget) {
      const retDocCfg = getDocTypeConfig('sales_invoice');
      const today = new Date().toISOString().split('T')[0];
      const nextRetNum =
        'SRET-' +
        String(invoices.filter(i => i.type === 'invoice' && i.isReturn).length + 1).padStart(3, '0');
      setDocType('invoice');
      setIsReturnDoc(true);
      setDocNumber(nextRetNum);
      setIssueDate(today);
      setDueDate(today);
      setStatus('draft');
      setAttachments([]);
      setCustomFields(buildCustomFieldInitialValues(retDocCfg.customFields));
      setTerms(
        isAr
          ? `إشعار دائن / مرتجع مبيعات ضريبي (${settings.taxRate}%)`
          : `Credit Note / Sales Return (${settings.taxRate}% VAT)`
      );
      setPriceListId(invoiceReturnTarget.priceListId || resolveDefaultSellingListId());
      applyOriginalInvoiceForReturn(invoiceReturnTarget);
    } else {
      const targetType = invoiceModalDocType || 'invoice';
      const newBuildKey: BuildDocTypeKey =
        targetType === 'quote'
          ? 'quotation'
          : targetType === 'sales_order'
          ? 'sales_order'
          : 'sales_invoice';
      const newDocCfg = getDocTypeConfig(newBuildKey);
      const ov = newDocCfg.standardOverrides || {};
      const dueDaysRaw = ov.dueDays?.defaultValue;
      const resolvedDueDays =
        dueDaysRaw !== undefined && dueDaysRaw !== '' && Number.isFinite(Number(dueDaysRaw))
          ? Math.max(0, Number(dueDaysRaw))
          : 15;
      const today = new Date().toISOString().split('T')[0];
      const due = new Date(Date.now() + resolvedDueDays * 86400000).toISOString().split('T')[0];
      const prefix =
        targetType === 'quote'
          ? settings.quotePrefix
          : targetType === 'sales_order'
          ? 'SO-'
          : settings.invoicePrefix;
      const nextNum =
        prefix + String(invoices.filter(i => i.type === targetType && !i.isReturn).length + 1).padStart(3, '0');

      setIsReturnDoc(false);
      setReturnAgainstId('');
      setReturnAgainstNo('');
      setDocType(targetType);
      setDocNumber(nextNum);
      setClientId('');
      setClientName('');
      setClientTaxNumber('');
      setClientPhone('');
      setClientEmail('');
      setIssueDate(today);
      setDueDate(due);
      setStatus('draft');
      setAttachments([]);
      const defBranch = branches.find(b => b.isActive && b.isDefault) || branches.find(b => b.isActive);
      const defWh =
        String(ov.warehouseId?.defaultValue || '') ||
        defBranch?.warehouseId ||
        warehouses.find(w => w.isDefault)?.id ||
        warehouses[0]?.id ||
        '';
      setWarehouseId(defWh);
      setPriceListId(resolveDefaultSellingListId());
      setBranchId(defBranch?.id || '');
      setCostCenterId(String(ov.costCenterId?.defaultValue || '') || defBranch?.costCenterId || '');
      setPaymentMethod(resolvePaymentMethodId(String(ov.paymentMethod?.defaultValue || '')));
      setNotes(
        String(ov.notes?.defaultValue || '') ||
          (isAr ? 'شكراً لتعاملكم معنا' : 'Thank you for your business')
      );
      const ovTaxVal = String(ov.taxLevel?.defaultValue || '');
      const initialTaxLevel: TaxMode =
        ovTaxVal === 'invoice' || ovTaxVal === 'item' || ovTaxVal === 'none' ? ovTaxVal : 'none';
      const ovDiscVal = String(ov.discountLevel?.defaultValue || '');
      const initialDiscLevel: TaxDiscountLevel =
        ovDiscVal === 'invoice' || ovDiscVal === 'item' ? ovDiscVal : 'invoice';

      setTerms(
        targetType === 'invoice'
          ? initialTaxLevel === 'none'
            ? isAr
              ? 'الأسعار لا تشمل ضريبة القيمة المضافة'
              : 'Prices do not include VAT'
            : isAr
            ? `الأسعار شاملة ضريبة القيمة المضافة بنسبة ${settings.taxRate}%`
            : `Prices inclusive of ${settings.taxRate}% VAT`
          : isAr
          ? `يسري العرض لمدة ${resolvedDueDays} يوماً من تاريخه`
          : `Valid for ${resolvedDueDays} days from issue date`
      );
      setDiscountLevel(initialDiscLevel);
      setTaxLevel(initialTaxLevel);
      setInvoiceDiscountType('percent');
      setInvoiceDiscountValue(0);
      setInvoiceTaxPercent(settings.taxRate);
      setCustomFields(buildCustomFieldInitialValues(newDocCfg.customFields));
      setItems([
        {
          id: 'item-' + Date.now(),
          description: '',
          quantity: 1,
          unitPrice: 0,
          discountPercent: 0,
          taxPercent: settings.taxRate,
          total: 0
        }
      ]);
    }
  }, [invoiceModalOpen, editingInvoice, invoiceModalDocType, invoiceReturnTarget]);

  const handlePriceListChange = (nextPlId: string) => {
    setPriceListId(nextPlId);
    setItems(prev =>
      prev.map(it => {
        if (!it.productId) return it;
        const prod = inventory.find(p => p.id === it.productId);
        const listRate = getItemPriceForList(it.productId, 'selling', nextPlId || undefined);
        const resolved = listRate ?? prod?.salePrice;
        return resolved !== undefined ? { ...it, unitPrice: resolved } : it;
      })
    );
  };

  const handleItemProductSelect = (index: number, productId: string) => {
    if (!productId) {
      const next = [...items];
      next[index] = { ...next[index], productId: undefined };
      setItems(next);
      syncWarehouseForLines(next);
      return;
    }
    const product = inventory.find(p => p.id === productId);
    if (!product) return;
    const resolvedPrice =
      getItemPriceForList(product.id, 'selling', priceListId || undefined) ?? product.salePrice;
    const next = [...items];
    next[index] = {
      ...next[index],
      productId: product.id,
      description: product.name,
      unitPrice: resolvedPrice,
      taxPercent: next[index].taxPercent ?? settings.taxRate
    };
    setItems(next);
    syncWarehouseForLines(next);
  };

  const handleItemChange = <K extends keyof InvoiceItem>(index: number, field: K, value: InvoiceItem[K]) => {
    const next = [...items];
    next[index] = { ...next[index], [field]: value };
    setItems(next);
  };

  const handleAddItem = () => {
    setItems(prev => [
      ...prev,
      {
        id: 'item-' + Date.now(),
        description: '',
        quantity: 1,
        unitPrice: 0,
        discountPercent: 0,
        taxPercent: settings.taxRate,
        total: 0
      }
    ]);
  };

  const handleBarcodeInsert = (rawCode?: string) => {
    const q = (rawCode ?? barcodeInput).trim().toLowerCase();
    if (!q) return;
    setBarcodeError('');
    const found = inventory.find(
      p => p.isActive !== false && ((p.barcode || '').toLowerCase() === q || p.sku.toLowerCase() === q)
    );
    if (!found) {
      setBarcodeError(isAr ? `لم يتم العثور على صنف بالباركود أو الكود "${q}"` : `No item found for barcode "${q}"`);
      return;
    }
    const resolvedPrice =
      getItemPriceForList(found.id, 'selling', priceListId || undefined) ?? found.salePrice;
    const existingIdx = items.findIndex(it => it.productId === found.id);
    let nextItems: InvoiceItem[];
    if (existingIdx >= 0) {
      nextItems = [...items];
      nextItems[existingIdx] = {
        ...nextItems[existingIdx],
        quantity: (Number(nextItems[existingIdx].quantity) || 0) + 1
      };
    } else {
      const isPlaceholderOnly =
        items.length === 1 && !items[0].productId && !items[0].description.trim();
      const newRow: InvoiceItem = {
        id: 'item-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        productId: found.id,
        description: found.name,
        quantity: 1,
        unitPrice: resolvedPrice,
        discountPercent: 0,
        taxPercent: taxLevel === 'none' ? 0 : settings.taxRate,
        total: resolvedPrice
      };
      nextItems = isPlaceholderOnly ? [newRow] : [...items, newRow];
    }
    setItems(nextItems);
    syncWarehouseForLines(nextItems);
    setBarcodeInput('');
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    const next = items.filter((_, i) => i !== index);
    setItems(next);
    syncWarehouseForLines(next);
  };

  const {
    grossSubtotal,
    totalDiscount,
    subtotal,
    totalTax,
    grandTotal,
    computedItems
  } = calculateDocumentTotals(items, {
    discountLevel,
    taxLevel,
    invoiceDiscountType,
    invoiceDiscountValue,
    invoiceTaxPercent
  });

  const isServiceOnlyDoc = computeIsServiceOnly(items);

  const buildDocKey: BuildDocTypeKey =
    docType === 'quote' ? 'quotation' : docType === 'sales_order' ? 'sales_order' : 'sales_invoice';
  const docConfig = getDocTypeConfig(buildDocKey);
  const stdOv = (key: string) => docConfig.standardOverrides?.[key] || {};

  const buildPayload = (
    overrideStatus?: InvoiceStatus,
    rulePatches?: { patchedFields?: Record<string, string | number | boolean>; appendedNote?: string }
  ) => {
    const isReturnActive = docType === 'invoice' && isReturnDoc;
    const sign = isReturnActive ? -1 : 1;
    const patched = rulePatches?.patchedFields || {};
    const mergedNotesBase = patched.notes !== undefined ? String(patched.notes) : notes;
    const finalNotes = rulePatches?.appendedNote
      ? [mergedNotesBase, rulePatches.appendedNote].filter(Boolean).join('\n')
      : mergedNotesBase;
    const finalCostCenterId = patched.costCenterId !== undefined ? String(patched.costCenterId) : costCenterId;
    const finalPaymentMethod = patched.paymentMethod !== undefined ? String(patched.paymentMethod) : paymentMethod;
    const finalWarehouseIdRaw = patched.warehouseId !== undefined ? String(patched.warehouseId) : warehouseId;
    const standardKeys = new Set(['notes', 'costCenterId', 'paymentMethod', 'warehouseId', 'terms']);
    const customFieldPatches: Record<string, string | number | boolean> = {};
    Object.entries(patched).forEach(([k, v]) => {
      if (!standardKeys.has(k)) customFieldPatches[k] = v;
    });
    const mergedCustomFields = { ...customFields, ...customFieldPatches };

    const selectedCC = costCenters.find(cc => cc.id === finalCostCenterId);
    const selectedBranch = branches.find(b => b.id === branchId);
    const selectedPriceList = sellingPriceLists.find(pl => pl.id === priceListId);
    const effectiveWarehouseId = isServiceOnlyDoc ? undefined : (finalWarehouseIdRaw || undefined);
    const signedItems = computedItems.map(it => ({
      ...it,
      quantity: sign * Math.abs(it.quantity),
      total: sign * Math.abs(it.total),
      warehouseId: effectiveWarehouseId
    }));
    const finalStatus = overrideStatus ?? status;
    return {
      companyId: activeCompany.id,
      number: docNumber,
      type: docType,
      isReturn: isReturnActive || undefined,
      returnAgainstId: isReturnActive ? (returnAgainstId || undefined) : undefined,
      returnAgainstNo: isReturnActive ? (returnAgainstNo || undefined) : undefined,
      clientId: clientId || 'c-walkin',
      clientName,
      clientTaxNumber,
      clientPhone,
      clientEmail,
      issueDate,
      dueDate,
      items: signedItems,
      subtotal: sign * Math.abs(subtotal),
      totalDiscount: sign * Math.abs(totalDiscount),
      totalTax: sign * Math.abs(totalTax),
      grandTotal: sign * Math.abs(grandTotal),
      discountLevel,
      taxLevel,
      invoiceDiscountType,
      invoiceDiscountValue,
      invoiceTaxPercent,
      amountPaid: editingInvoice ? editingInvoice.amountPaid : 0,
      status: finalStatus,
      warehouseId: effectiveWarehouseId,
      priceListId: priceListId || undefined,
      priceListName: selectedPriceList?.name,
      branchId: branchId || undefined,
      branchName: selectedBranch
        ? isAr
          ? selectedBranch.nameAr
          : selectedBranch.nameEn || selectedBranch.nameAr
        : undefined,
      costCenterId: finalCostCenterId || undefined,
      costCenterName: selectedCC
        ? `${selectedCC.code} - ${isAr ? selectedCC.nameAr : selectedCC.nameEn || selectedCC.nameAr}`
        : undefined,
      paymentMethod: finalPaymentMethod || undefined,
      notes: finalNotes,
      terms: patched.terms !== undefined ? String(patched.terms) : terms,
      attachments,
      customFields: Object.keys(mergedCustomFields).length > 0 ? mergedCustomFields : undefined
    };
  };

  const validateAndEvaluate = (
    trigger: 'before_save' | 'on_submit'
  ): { ok: boolean; patchedFields?: Record<string, string | number | boolean>; appendedNote?: string } => {
    setRuleWarnings([]);
    if (!clientName.trim() || !docNumber.trim() || items.length === 0) {
      setFormError(isAr ? 'يرجى اختيار العميل وإكمال رقم المستند والبنود' : 'Please select a client and complete document details');
      return { ok: false };
    }
    const whRequired = (docType === 'invoice' && !isServiceOnlyDoc) || (!isServiceOnlyDoc && Boolean(stdOv('warehouseId').required));
    if (whRequired && !stdOv('warehouseId').hidden && !warehouseId) {
      setFormError(
        isAr
          ? 'يرجى اختيار المستودع (المستودع إلزامي لفواتير المنتجات، ويُعفى فقط في حالة الخدمات)'
          : 'Warehouse is required for product invoices (only optional for service-only invoices)'
      );
      return { ok: false };
    }
    if (stdOv('costCenterId').required && !stdOv('costCenterId').hidden && !costCenterId) {
      setFormError(isAr ? 'مركز التكلفة إلزامي حسب تخصيص Build.' : 'Cost Center is required per Build customization.');
      return { ok: false };
    }
    if (stdOv('notes').required && !stdOv('notes').hidden && !notes.trim()) {
      setFormError(isAr ? 'حقل الملاحظات إلزامي حسب تخصيص Build.' : 'Notes field is required per Build customization.');
      return { ok: false };
    }
    const cfError = validateRequiredCustomFields(docConfig.customFields, customFields, isAr);
    if (cfError) {
      setFormError(cfError);
      return { ok: false };
    }

    const enrichedItems = computedItems.map(it => ({
      ...it,
      costPrice: it.productId ? inventory.find(p => p.id === it.productId)?.costPrice : undefined
    }));
    const docSnapshot = {
      number: docNumber,
      type: docType,
      clientId,
      clientName,
      warehouseId: isServiceOnlyDoc ? '' : warehouseId,
      costCenterId,
      paymentMethod,
      notes,
      terms,
      subtotal,
      totalDiscount,
      totalTax,
      grandTotal,
      items: enrichedItems,
      customFields
    };
    const evalRes = evaluateBuildRules(trigger, buildDocKey, docSnapshot);
    if (evalRes.blockedError) {
      setFormError(evalRes.blockedError);
      return { ok: false };
    }
    if (evalRes.warnings.length > 0) {
      setRuleWarnings(evalRes.warnings);
    }
    return { ok: true, patchedFields: evalRes.patchedFields, appendedNote: evalRes.appendedNote };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingInvoice && editingInvoice.status !== 'draft') {
      return;
    }
    setFormError('');
    setSaveNotice('');
    const check = validateAndEvaluate('before_save');
    if (!check.ok) return;

    const payload = buildPayload('draft', check);

    if (editingInvoice) {
      updateInvoice(editingInvoice.id, payload);
      openInvoiceModal(docType, { ...editingInvoice, ...payload });
      setSaveNotice(
        isAr
          ? 'تم حفظ المسودة بنجاح — يمكنك متابعة التعديل أو الضغط على «اعتماد وترحيل» للاعتماد.'
          : 'Draft saved — continue editing or click Submit to finalize.'
      );
      setTimeout(() => setSaveNotice(''), 3500);
      return;
    } else {
      const created = addInvoice(payload);
      openInvoiceModal(docType, created);
      setSaveNotice(
        isAr
          ? 'تم حفظ المسودة بنجاح — يمكنك الآن الاعتماد أو متابعة التعديل.'
          : 'Draft saved — you can now submit or continue editing.'
      );
      setTimeout(() => setSaveNotice(''), 3500);
      return;
    }
  };

  const handleSubmitAndConfirm = () => {
    if (!editingInvoice || editingInvoice.status !== 'draft' || !hasPermission('selling', 'post')) return;
    setFormError('');
    setSaveNotice('');
    const check = validateAndEvaluate('on_submit');
    if (!check.ok) return;

    const nextStatus: InvoiceStatus = docType === 'invoice' ? 'sent' : 'submitted';
    const payload = buildPayload(nextStatus, check);
    setStatus(nextStatus);

    if (editingInvoice) {
      updateInvoice(editingInvoice.id, payload);
      openInvoiceModal(docType, { ...editingInvoice, ...payload, status: nextStatus });
      if (docType === 'invoice' && isModuleEnabledForCompany('zatca')) {
        const compId = editingInvoice.companyId || activeCompany.id || 'comp-1';
        const cfg = getZatcaConfigForCompany(compId);
        if (cfg.autoSubmitOnInvoicePost) {
          void submitInvoiceToZatca('sales_invoice', editingInvoice.id, {
            simulateOffline: !cfg.hasProductionCsid && !cfg.hasComplianceCsid
          });
        }
      }
    } else {
      const created = addInvoice(payload);
      openInvoiceModal(docType, created);
      if (docType === 'invoice' && isModuleEnabledForCompany('zatca')) {
        const compId = created.companyId || activeCompany.id || 'comp-1';
        const cfg = getZatcaConfigForCompany(compId);
        if (cfg.autoSubmitOnInvoicePost) {
          void submitInvoiceToZatca('sales_invoice', created.id, {
            simulateOffline: !cfg.hasProductionCsid && !cfg.hasComplianceCsid
          });
        }
      }
    }
    setSaveNotice(
      isAr
        ? 'تم اعتماد المستند وترحيله بنجاح وتم إقفاله من التعديل.'
        : 'Document submitted and locked against edits.'
    );
    setTimeout(() => setSaveNotice(''), 3500);
  };

  if (!invoiceModalOpen) return null;

  const returnableInvoices = invoices.filter(
    i =>
      i.type === 'invoice' &&
      !i.isReturn &&
      i.grandTotal > 0 &&
      i.status !== 'draft' &&
      i.status !== 'cancelled' &&
      (!clientId || i.clientId === clientId)
  );

  const modalTitle = editingInvoice
    ? docType === 'quote'
      ? isAr ? `تعديل عرض السعر: ${editingInvoice.number}` : `Edit Quotation: ${editingInvoice.number}`
      : docType === 'sales_order'
      ? isAr ? `تعديل طلب المبيعات: ${editingInvoice.number}` : `Edit Sales Order: ${editingInvoice.number}`
      : isReturnDoc
      ? isAr ? `تعديل مرتجع المبيعات: ${editingInvoice.number}` : `Edit Sales Return: ${editingInvoice.number}`
      : isAr ? `تعديل فاتورة المبيعات: ${editingInvoice.number}` : `Edit Invoice: ${editingInvoice.number}`
    : docType === 'quote'
    ? isAr ? 'إنشاء عرض سعر جديد' : 'New Quotation'
    : docType === 'sales_order'
    ? isAr ? 'إنشاء طلب مبيعات جديد' : 'New Sales Order'
    : isReturnDoc
    ? isAr ? 'إنشاء فاتورة مرتجع مبيعات (إشعار دائن)' : 'New Sales Return (Credit Note)'
    : isAr ? 'إنشاء فاتورة مبيعات جديدة' : 'New Sales Invoice';

  const defaultVatTerms = isAr
    ? `الأسعار شاملة ضريبة القيمة المضافة بنسبة ${settings.taxRate}%`
    : `Prices inclusive of ${settings.taxRate}% VAT`;
  const defaultNonTaxTerms = isAr
    ? 'الأسعار لا تشمل ضريبة القيمة المضافة'
    : 'Prices do not include VAT';

  const handleTaxLevelChange = (nextMode: TaxMode) => {
    setTaxLevel(nextMode);
    if (nextMode === 'invoice' && !invoiceTaxPercent) {
      setInvoiceTaxPercent(settings.taxRate);
    }
    if (nextMode === 'item') {
      setItems(prev => prev.map(it => ({ ...it, taxPercent: it.taxPercent || settings.taxRate })));
    }
    if (nextMode === 'none' && terms.trim() === defaultVatTerms) {
      setTerms(defaultNonTaxTerms);
    } else if (nextMode !== 'none' && terms.trim() === defaultNonTaxTerms) {
      setTerms(defaultVatTerms);
    }
  };

  const handleSaveQuickOrigInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setQuickOrigError('');
    if (!quickOrigInvNum.trim() || !quickOrigClientName.trim() || !quickOrigDesc.trim()) {
      setQuickOrigError(isAr ? 'يرجى إدخال رقم الفاتورة والعميل والبيان.' : 'Please enter invoice #, client, and item description.');
      return;
    }
    const q = Math.max(1, Number(quickOrigQty) || 1);
    const p = Math.max(0, Number(quickOrigPrice) || 0);
    const total = Math.round(q * p * 100) / 100;
    const invDate = quickOrigDate || new Date().toISOString().split('T')[0];
    const defBranch = branches.find(b => b.id === branchId) || branches.find(b => b.isDefault) || branches[0];
    const created = addInvoice({
      companyId: activeCompany.id,
      number: quickOrigInvNum.trim(),
      type: 'invoice',
      clientId: quickOrigClientId || 'c-walkin',
      clientName: quickOrigClientName.trim(),
      issueDate: invDate,
      dueDate: invDate,
      items: [
        {
          id: `orig-item-${Date.now()}`,
          productId: quickOrigItemId || undefined,
          description: quickOrigDesc.trim(),
          quantity: q,
          unitPrice: p,
          discountPercent: 0,
          taxPercent: 0,
          total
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
      status: 'sent',
      warehouseId: warehouseId || defBranch?.warehouseId || warehouses[0]?.id || undefined,
      branchId: branchId || defBranch?.id || undefined,
      costCenterId: costCenterId || defBranch?.costCenterId || undefined,
      notes: '',
      terms: defaultNonTaxTerms
    });
    setIsQuickOrigInvOpen(false);
    applyOriginalInvoiceForReturn(created);
  };

  const typeBadge =
    docType === 'quote'
      ? isAr ? 'عرض سعر' : 'Quotation'
      : docType === 'sales_order'
      ? isAr ? 'طلب مبيعات' : 'Sales Order'
      : isReturnDoc
      ? isAr ? 'مرتجع مبيعات / إشعار دائن' : 'Credit Note / Return'
      : isAr ? 'فاتورة مبيعات' : 'Sales Invoice';

  const liveEditingInvoice = editingInvoice
    ? invoices.find(i => i.id === editingInvoice.id) || editingInvoice
    : null;
  const isLocked = Boolean(liveEditingInvoice && liveEditingInvoice.status !== 'draft');

  const sourceQuote = liveEditingInvoice?.sourceQuoteId
    ? invoices.find(i => i.id === liveEditingInvoice.sourceQuoteId)
    : undefined;
  const sourceOrder = liveEditingInvoice?.sourceOrderId
    ? invoices.find(i => i.id === liveEditingInvoice.sourceOrderId)
    : undefined;
  const convertedChildren = liveEditingInvoice
    ? invoices.filter(
        i =>
          i.id !== liveEditingInvoice.id &&
          (i.sourceQuoteId === liveEditingInvoice.id || i.sourceOrderId === liveEditingInvoice.id)
      )
    : [];
  const returnOriginDoc = liveEditingInvoice?.returnAgainstId
    ? invoices.find(i => i.id === liveEditingInvoice.returnAgainstId)
    : undefined;
  const childReturns = liveEditingInvoice
    ? invoices.filter(i => i.id !== liveEditingInvoice.id && i.returnAgainstId === liveEditingInvoice.id)
    : [];
  const linkedPayments = liveEditingInvoice
    ? paymentEntries.filter(p => {
        if ((p.companyId || 'comp-1') !== (liveEditingInvoice.companyId || 'comp-1')) return false;
        if (p.linkedInvoiceId) return p.linkedInvoiceId === liveEditingInvoice.id;
        if (p.linkedInvoiceNumber && p.linkedInvoiceNumber === liveEditingInvoice.number) return true;
        return (
          p.partyType === 'client' &&
          p.partyId === liveEditingInvoice.clientId &&
          Boolean(liveEditingInvoice.number) &&
          (p.remarks || '').includes(liveEditingInvoice.number)
        );
      })
    : [];
  const activeLinkedPayments = linkedPayments.filter(p => p.status !== 'cancelled');
  const hasBlockingPayments =
    Boolean(liveEditingInvoice && liveEditingInvoice.type === 'invoice' && liveEditingInvoice.status !== 'cancelled') &&
    (activeLinkedPayments.length > 0 || Math.abs(liveEditingInvoice?.amountPaid || 0) > 0.01);
  const totalRelationsCount =
    (sourceQuote || liveEditingInvoice?.sourceQuoteNumber ? 1 : 0) +
    (sourceOrder || liveEditingInvoice?.sourceOrderNumber ? 1 : 0) +
    convertedChildren.length +
    (returnOriginDoc || liveEditingInvoice?.returnAgainstNo ? 1 : 0) +
    childReturns.length +
    linkedPayments.length;

  const sameTypeDocs = invoices.filter(i => i.type === docType);
  const currentDocIdx = liveEditingInvoice ? sameTypeDocs.findIndex(i => i.id === liveEditingInvoice.id) : -1;

  const handleTriggerCancel = () => {
    if (!liveEditingInvoice) return;
    if (hasBlockingPayments) {
      setDeleteBlockedMsg(
        isAr
          ? 'تحتوي هذه الفاتورة على دفعات مالية مرتبطة. اختر إلغاء الفاتورة مع دفعاتها أو إنشاء مرتجع / إشعار استرداد.'
          : 'This invoice has linked active payments. Choose to cancel the invoice & its payments or create a return/refund.'
      );
      return;
    }
    cancelInvoice(liveEditingInvoice.id, { cancelPayments: true });
    setStatus('cancelled');
  };

  const handleAmendCancelled = () => {
    if (!liveEditingInvoice || liveEditingInvoice.status !== 'cancelled') return;
    const retFlag = Boolean(liveEditingInvoice.isReturn || liveEditingInvoice.grandTotal < 0);
    const seqCount =
      invoices.filter(i => i.type === liveEditingInvoice.type && Boolean(i.isReturn) === retFlag).length + 1;
    const prefix = retFlag
      ? 'SRET-'
      : liveEditingInvoice.type === 'quote'
      ? settings.quotePrefix
      : liveEditingInvoice.type === 'sales_order'
      ? 'SO-'
      : settings.invoicePrefix;
    const nextNumber = prefix + String(seqCount).padStart(3, '0');
    const createdDraft = addInvoice({
      companyId: liveEditingInvoice.companyId || activeCompany.id,
      number: nextNumber,
      type: liveEditingInvoice.type,
      isReturn: retFlag || undefined,
      returnAgainstId: liveEditingInvoice.returnAgainstId,
      returnAgainstNo: liveEditingInvoice.returnAgainstNo,
      clientId: liveEditingInvoice.clientId,
      clientName: liveEditingInvoice.clientName,
      clientTaxNumber: liveEditingInvoice.clientTaxNumber,
      clientPhone: liveEditingInvoice.clientPhone,
      clientEmail: liveEditingInvoice.clientEmail,
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: liveEditingInvoice.dueDate,
      items: liveEditingInvoice.items.map((it, idx) => ({
        ...it,
        id: `amd-item-${Date.now()}-${idx}`
      })),
      subtotal: liveEditingInvoice.subtotal,
      totalDiscount: liveEditingInvoice.totalDiscount,
      totalTax: liveEditingInvoice.totalTax,
      grandTotal: liveEditingInvoice.grandTotal,
      discountLevel: liveEditingInvoice.discountLevel,
      taxLevel: liveEditingInvoice.taxLevel,
      invoiceDiscountType: liveEditingInvoice.invoiceDiscountType,
      invoiceDiscountValue: liveEditingInvoice.invoiceDiscountValue,
      invoiceTaxPercent: liveEditingInvoice.invoiceTaxPercent,
      amountPaid: 0,
      status: 'draft',
      warehouseId: liveEditingInvoice.warehouseId,
      priceListId: liveEditingInvoice.priceListId,
      priceListName: liveEditingInvoice.priceListName,
      branchId: liveEditingInvoice.branchId,
      branchName: liveEditingInvoice.branchName,
      costCenterId: liveEditingInvoice.costCenterId,
      costCenterName: liveEditingInvoice.costCenterName,
      paymentMethod: liveEditingInvoice.paymentMethod,
      notes: [
        liveEditingInvoice.notes,
        isAr ? `نسخة معدلة من ${liveEditingInvoice.number}` : `Amended from ${liveEditingInvoice.number}`
      ]
        .filter(Boolean)
        .join('\n'),
      terms: liveEditingInvoice.terms,
      attachments: liveEditingInvoice.attachments,
      customFields: liveEditingInvoice.customFields
    });
    openInvoiceModal(liveEditingInvoice.type, createdDraft);
    setSaveNotice(
      isAr
        ? `تم إنشاء نسخة مسودة معدلة برقم ${createdDraft.number}`
        : `Created amended draft ${createdDraft.number}`
    );
    setTimeout(() => setSaveNotice(''), 3500);
  };

  const statusBadgeNode = liveEditingInvoice ? (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md border ${
        liveEditingInvoice.status === 'draft'
          ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
          : liveEditingInvoice.status === 'cancelled' || liveEditingInvoice.status === 'overdue'
          ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
          : liveEditingInvoice.status === 'partial'
          ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
          : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
      }`}
    >
      {liveEditingInvoice.status === 'draft' ? (
        <Clock className="w-3 h-3" />
      ) : liveEditingInvoice.status === 'cancelled' ? (
        <Ban className="w-3 h-3" />
      ) : liveEditingInvoice.status === 'overdue' ? (
        <AlertCircle className="w-3 h-3" />
      ) : (
        <CheckCircle2 className="w-3 h-3" />
      )}
      <span>
        {liveEditingInvoice.status === 'draft'
          ? isAr ? 'مسودة (قابل للتعديل)' : 'Draft'
          : liveEditingInvoice.status === 'cancelled'
          ? isAr ? 'ملغي' : 'Cancelled'
          : liveEditingInvoice.status === 'paid'
          ? isAr ? 'مسددة كلياً' : 'Paid in Full'
          : liveEditingInvoice.status === 'overdue'
          ? isAr ? 'متأخرة السداد' : 'Overdue'
          : liveEditingInvoice.status === 'partial'
          ? isAr ? 'مسددة جزئياً' : 'Partially Paid'
          : docType === 'invoice'
          ? isAr ? 'معتمد / غير مدفوعة' : 'Submitted / Unpaid'
          : isAr ? 'مؤكد / معتمد' : 'Confirmed'}
      </span>
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md border bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800">
      <Clock className="w-3 h-3" />
      <span>{isAr ? 'مسودة جديدة' : 'New Draft'}</span>
    </span>
  );

  const viewMenuItems: ErpDropdownItem[] = liveEditingInvoice
    ? [
        {
          id: 'toggle-details',
          label: showDetailsPanel
            ? isAr ? 'إخفاء تفاصيل الربط وسجل الدفع' : 'Hide Details & Payment Log'
            : isAr ? 'تفاصيل الربط وسجل الدفعات' : 'Details & Payment Log',
          icon: Info,
          badge: totalRelationsCount > 0 ? totalRelationsCount : undefined,
          onClick: () => setShowDetailsPanel(prev => !prev)
        },
        ...(sourceQuote
          ? [
              {
                id: 'open-source-quote',
                label: isAr ? `فتح عرض السعر: ${sourceQuote.number}` : `Open Quote: ${sourceQuote.number}`,
                icon: ClipboardList,
                dividerBefore: true,
                onClick: () => {
                  setSellingSubTab('quotes');
                  setActiveTab('selling');
                  openInvoiceModal('quote', sourceQuote);
                }
              }
            ]
          : []),
        ...(sourceOrder
          ? [
              {
                id: 'open-source-order',
                label: isAr ? `فتح طلب المبيعات: ${sourceOrder.number}` : `Open Order: ${sourceOrder.number}`,
                icon: ClipboardList,
                onClick: () => {
                  setSellingSubTab('orders');
                  setActiveTab('selling');
                  openInvoiceModal('sales_order', sourceOrder);
                }
              }
            ]
          : []),
        ...(returnOriginDoc
          ? [
              {
                id: 'open-return-orig',
                label: isAr ? `الفاتورة الأصلية: ${returnOriginDoc.number}` : `Original: ${returnOriginDoc.number}`,
                icon: ExternalLink,
                onClick: () => openInvoiceModal(returnOriginDoc.type, returnOriginDoc)
              }
            ]
          : []),
        ...convertedChildren.map(child => ({
          id: `child-${child.id}`,
          label:
            child.type === 'sales_order'
              ? isAr ? `طلب محول: ${child.number}` : `Order: ${child.number}`
              : isAr ? `فاتورة محولة: ${child.number}` : `Invoice: ${child.number}`,
          icon: ArrowRightLeft,
          onClick: () => {
            setSellingSubTab(child.type === 'sales_order' ? 'orders' : 'invoices');
            setActiveTab('selling');
            openInvoiceModal(child.type, child);
          }
        })),
        ...childReturns.map(ret => ({
          id: `ret-${ret.id}`,
          label: isAr ? `مرتجع مرتبط: ${ret.number}` : `Return: ${ret.number}`,
          icon: RotateCcw,
          onClick: () => openInvoiceModal(ret.type, ret)
        }))
      ]
    : [];

  const createMenuItems: ErpDropdownItem[] = [
    ...(liveEditingInvoice &&
    docType === 'invoice' &&
    liveEditingInvoice.status !== 'draft' &&
    liveEditingInvoice.status !== 'cancelled' &&
    liveEditingInvoice.status !== 'paid' &&
    Math.abs(liveEditingInvoice.amountPaid) < Math.abs(liveEditingInvoice.grandTotal)
      ? [
          {
            id: 'record-payment',
            label:
              liveEditingInvoice.isReturn || liveEditingInvoice.grandTotal < 0
                ? isAr ? 'صرف المسترد للعميل' : 'Refund Client'
                : isAr ? 'تسجيل سداد (سند قبض)' : 'Record Payment',
            icon: Receipt,
            onClick: () => setIsPayModalOpen(true)
          }
        ]
      : []),
    ...(liveEditingInvoice &&
    docType === 'invoice' &&
    !liveEditingInvoice.isReturn &&
    liveEditingInvoice.grandTotal > 0 &&
    liveEditingInvoice.status !== 'draft' &&
    liveEditingInvoice.status !== 'cancelled'
      ? [
          {
            id: 'create-return',
            label: isAr ? 'إنشاء فاتورة مرتجع (إشعار دائن)' : 'Create Sales Return',
            icon: RotateCcw,
            onClick: () => openInvoiceReturn(liveEditingInvoice)
          }
        ]
      : []),
    ...(liveEditingInvoice && docType === 'quote' && liveEditingInvoice.status !== 'draft' && liveEditingInvoice.status !== 'cancelled'
      ? [
          {
            id: 'quote-to-order',
            label: isAr ? 'تحويل إلى طلب مبيعات' : 'Convert to Sales Order',
            icon: ClipboardList,
            onClick: () => {
              const created = convertQuoteToSalesOrder(liveEditingInvoice.id);
              setSellingSubTab('orders');
              setActiveTab('selling');
              if (created) openInvoiceModal('sales_order', created);
              else closeModal();
            }
          },
          {
            id: 'quote-to-invoice',
            label: isAr ? 'تحويل إلى فاتورة مبيعات' : 'Convert to Sales Invoice',
            icon: ArrowRightLeft,
            onClick: () => {
              const created = convertQuoteToInvoice(liveEditingInvoice.id);
              setSellingSubTab('invoices');
              setActiveTab('selling');
              if (created) openInvoiceModal('invoice', created);
              else closeModal();
            }
          }
        ]
      : []),
    ...(liveEditingInvoice && docType === 'sales_order' && liveEditingInvoice.status !== 'draft' && liveEditingInvoice.status !== 'cancelled'
      ? [
          {
            id: 'order-to-invoice',
            label: isAr ? 'تحويل إلى فاتورة مبيعات' : 'Convert to Sales Invoice',
            icon: ArrowRightLeft,
            onClick: () => {
              const created = convertSalesOrderToInvoice(liveEditingInvoice.id);
              setSellingSubTab('invoices');
              setActiveTab('selling');
              if (created) openInvoiceModal('invoice', created);
              else closeModal();
            }
          }
        ]
      : [])
  ];

  const canPostSales = hasPermission('selling', 'post');
  const canDeleteSales = hasPermission('selling', 'delete');
  const isSavedSalesDraft = Boolean(liveEditingInvoice && liveEditingInvoice.status === 'draft');
  const canDeleteSalesDoc = Boolean(
    liveEditingInvoice &&
      canDeleteSales &&
      (liveEditingInvoice.status === 'draft' || liveEditingInvoice.status === 'cancelled')
  );

  const actionMenuItems: ErpDropdownItem[] = [
    ...(!liveEditingInvoice && docType === 'invoice'
      ? [
          {
            id: 'toggle-return-mode',
            label: isReturnDoc
              ? isAr ? 'الرجوع لفاتورة مبيعات عادية' : 'Switch to Normal Invoice'
              : isAr ? 'تبديل إلى فاتورة مرتجع (إشعار دائن)' : 'Switch to Sales Return',
            icon: RotateCcw,
            onClick: () => {
              const nextVal = !isReturnDoc;
              setIsReturnDoc(nextVal);
              if (nextVal) {
                const nextRetNum =
                  'SRET-' +
                  String(invoices.filter(i => i.type === 'invoice' && i.isReturn).length + 1).padStart(3, '0');
                setDocNumber(nextRetNum);
              } else {
                setReturnAgainstId('');
                setReturnAgainstNo('');
                const nextNum =
                  settings.invoicePrefix +
                  String(invoices.filter(i => i.type === 'invoice' && !i.isReturn).length + 1).padStart(3, '0');
                setDocNumber(nextNum);
              }
            }
          }
        ]
      : []),
    ...(isSavedSalesDraft && canPostSales
      ? [
          {
            id: 'submit-doc',
            label: isAr ? 'اعتماد وترحيل المستند' : 'Submit & Lock Document',
            icon: CheckCircle2,
            onClick: handleSubmitAndConfirm
          }
        ]
      : []),
    ...(liveEditingInvoice && liveEditingInvoice.status !== 'draft' && liveEditingInvoice.status !== 'cancelled' && canPostSales
      ? [
          {
            id: 'cancel-doc',
            label: docType === 'invoice' ? (isAr ? 'إلغاء الفاتورة' : 'Cancel Invoice') : (isAr ? 'إلغاء المستند' : 'Cancel Document'),
            icon: Ban,
            danger: true,
            confirmText: hasBlockingPayments
              ? undefined
              : docType === 'invoice'
              ? isAr
                ? 'تأكيد إلغاء الفاتورة وعكس أثرها؟'
                : 'Confirm cancel invoice?'
              : isAr
              ? 'تأكيد إلغاء المستند؟'
              : 'Confirm cancel document?',
            confirmYesLabel: isAr ? 'نعم، إلغاء' : 'Yes, Cancel',
            onClick: handleTriggerCancel
          }
        ]
      : []),
    ...(liveEditingInvoice && liveEditingInvoice.status === 'cancelled'
      ? [
          {
            id: 'amend-doc',
            label: isAr ? 'إنشاء نسخة معدلة (مسودة)' : 'Amend as New Draft',
            icon: Copy,
            onClick: handleAmendCancelled
          }
        ]
      : []),
    ...(liveEditingInvoice &&
      docType === 'invoice' &&
      liveEditingInvoice.status !== 'draft' &&
      liveEditingInvoice.status !== 'cancelled' &&
      isModuleEnabledForCompany('zatca') &&
      hasPermission('zatca', 'view')
      ? [
          ...(hasPermission('zatca', 'post') &&
          liveEditingInvoice.zatcaStatus !== 'CLEARED' &&
          liveEditingInvoice.zatcaStatus !== 'REPORTED'
            ? [
                {
                  id: 'submit-zatca',
                  label: isAr ? 'إرسال إلى فاتورة (ZATCA)' : 'Submit to ZATCA',
                  icon: QrCode,
                  onClick: async () => {
                    const res = await submitInvoiceToZatca('sales_invoice', liveEditingInvoice.id);
                    if (res.ok) {
                      setSaveNotice(
                        isAr
                          ? 'تم إرسال واعتماد الفاتورة في منصة فاتورة (ZATCA) بنجاح.'
                          : 'Invoice submitted to ZATCA successfully.'
                      );
                    } else {
                      setFormError(res.error || (isAr ? 'تعذر إرسال الفاتورة إلى ZATCA.' : 'ZATCA submission failed.'));
                    }
                  }
                }
              ]
            : []),
          {
            id: 'open-zatca',
            label: isAr ? 'فتح في الفوترة الإلكترونية (ZATCA)' : 'Open in ZATCA',
            icon: ExternalLink,
            onClick: () => {
              setZatcaSubTab('invoices');
              setActiveTab('zatca');
              closeModal();
            }
          }
        ]
      : [])
  ];

  const sidebarLinkedChips: ErpSidebarLinkChip[] = liveEditingInvoice
    ? [
        ...(sourceQuote
          ? [
              {
                id: `sq-${sourceQuote.id}`,
                label: isAr ? `عرض: ${sourceQuote.number}` : `Quote: ${sourceQuote.number}`,
                tone: 'sky' as const,
                onClick: () => {
                  setSellingSubTab('quotes');
                  setActiveTab('selling');
                  openInvoiceModal('quote', sourceQuote);
                }
              }
            ]
          : []),
        ...(sourceOrder
          ? [
              {
                id: `so-${sourceOrder.id}`,
                label: isAr ? `طلب: ${sourceOrder.number}` : `Order: ${sourceOrder.number}`,
                tone: 'indigo' as const,
                onClick: () => {
                  setSellingSubTab('orders');
                  setActiveTab('selling');
                  openInvoiceModal('sales_order', sourceOrder);
                }
              }
            ]
          : []),
        ...(returnOriginDoc
          ? [
              {
                id: `orig-${returnOriginDoc.id}`,
                label: isAr ? `الأصل: ${returnOriginDoc.number}` : `Orig: ${returnOriginDoc.number}`,
                tone: 'slate' as const,
                onClick: () => openInvoiceModal(returnOriginDoc.type, returnOriginDoc)
              }
            ]
          : []),
        ...convertedChildren.map(child => ({
          id: `sb-child-${child.id}`,
          label: child.number,
          tone: 'emerald' as const,
          onClick: () => {
            setSellingSubTab(child.type === 'sales_order' ? 'orders' : 'invoices');
            setActiveTab('selling');
            openInvoiceModal(child.type, child);
          }
        })),
        ...childReturns.map(ret => ({
          id: `sb-ret-${ret.id}`,
          label: ret.number,
          tone: 'rose' as const,
          onClick: () => openInvoiceModal(ret.type, ret)
        })),
        ...linkedPayments.map(p => ({
          id: `sb-pay-${p.id}`,
          label: `${p.paymentNumber} (${formatCurrency(p.amount)})`,
          tone: (p.status === 'cancelled' ? 'slate' : 'emerald') as ErpSidebarLinkChip['tone'],
          onClick: () => setOverlayPaymentId(p.id)
        }))
      ]
    : [];

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-6xl max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 my-auto">
        {/* Header */}
        <div className={`px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0 space-y-2 rounded-t-2xl ${
          isReturnDoc && docType === 'invoice'
            ? 'bg-rose-50/70 dark:bg-rose-950/20'
            : 'bg-slate-50/70 dark:bg-slate-800/40'
        }`}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">{modalTitle}</h2>
              <span
                className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-md border ${
                  isReturnDoc && docType === 'invoice'
                    ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800'
                    : 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                }`}
              >
                {typeBadge}
              </span>
              {statusBadgeNode}
              {liveEditingInvoice &&
                docType === 'invoice' &&
                liveEditingInvoice.status !== 'draft' &&
                liveEditingInvoice.status !== 'cancelled' &&
                isModuleEnabledForCompany('zatca') &&
                hasPermission('zatca', 'view') && (
                  <button
                    type="button"
                    onClick={() => {
                      setZatcaSubTab('invoices');
                      setActiveTab('zatca');
                      closeModal();
                    }}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md border transition-colors ${
                      liveEditingInvoice.zatcaStatus === 'CLEARED' ||
                      liveEditingInvoice.zatcaStatus === 'REPORTED' ||
                      liveEditingInvoice.zatcaStatus === 'SIMULATED'
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100'
                        : liveEditingInvoice.zatcaStatus === 'FAILED'
                        ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800 hover:bg-rose-100'
                        : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:bg-amber-100'
                    }`}
                    title={isAr ? 'فتح في وحدة ZATCA' : 'Open in ZATCA Module'}
                  >
                    <QrCode className="w-3 h-3" />
                    <span>
                      {liveEditingInvoice.zatcaStatus === 'CLEARED'
                        ? isAr ? 'ZATCA: معتمدة' : 'ZATCA: Cleared'
                        : liveEditingInvoice.zatcaStatus === 'REPORTED'
                        ? isAr ? 'ZATCA: مبلّغة' : 'ZATCA: Reported'
                        : liveEditingInvoice.zatcaStatus === 'SIMULATED'
                        ? isAr ? 'ZATCA: محاكاة' : 'ZATCA: Simulated'
                        : liveEditingInvoice.zatcaStatus === 'FAILED'
                        ? isAr ? 'ZATCA: مرفوضة' : 'ZATCA: Failed'
                        : isAr ? 'ZATCA: قيد الإرسال' : 'ZATCA: Pending'}
                    </span>
                  </button>
                )}
              {isReturnDoc && returnAgainstNo && (
                <span className="px-2 py-0.5 text-[11px] font-mono font-semibold rounded bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400">
                  {isAr ? `مرتبطة بـ ${returnAgainstNo}` : `Against ${returnAgainstNo}`}
                </span>
              )}
            </div>

            <ErpDocToolbar
              isAr={isAr}
              viewItems={viewMenuItems}
              createItems={createMenuItems}
              actionItems={actionMenuItems}
              primaryAction={
                isSavedSalesDraft && canPostSales
                  ? {
                      label: isAr ? 'اعتماد وترحيل' : 'Submit',
                      icon: CheckCircle2,
                      tone: 'indigo',
                      onClick: handleSubmitAndConfirm
                    }
                  : undefined
              }
              onPrint={liveEditingInvoice ? () => setPreviewInvoice(liveEditingInvoice) : undefined}
              sendMenuNode={
                liveEditingInvoice ? (
                  <SendActionMenu
                    variant="outline"
                    compact
                    docType={
                      liveEditingInvoice.type === 'quote'
                        ? 'quotation'
                        : liveEditingInvoice.type === 'sales_order'
                        ? 'sales_order'
                        : 'sales_invoice'
                    }
                    getPayload={() => {
                      const liveInvoice = {
                        ...liveEditingInvoice,
                        ...buildPayload()
                      };
                      const printableDoc = mapSalesInvoiceToPrintable(
                        liveInvoice,
                        warehouses,
                        getPaymentMethodLabel,
                        clients
                      );
                      return {
                        docData: liveInvoice as unknown as Record<string, unknown>,
                        printableDoc,
                        printFormatId: liveEditingInvoice.printFormatId,
                        customFieldDefs: docConfig.customFields,
                        referenceId: liveEditingInvoice.id,
                        referenceName: docNumber || liveEditingInvoice.number,
                        defaultPhone: clientPhone || liveEditingInvoice.clientPhone || '',
                        defaultEmail: clientEmail || liveEditingInvoice.clientEmail || '',
                        defaultRecipientName: clientName || liveEditingInvoice.clientName || ''
                      };
                    }}
                  />
                ) : undefined
              }
              prevNext={
                liveEditingInvoice && sameTypeDocs.length > 1 && currentDocIdx >= 0
                  ? {
                      hasPrev: currentDocIdx > 0,
                      hasNext: currentDocIdx < sameTypeDocs.length - 1,
                      onPrev: () => openInvoiceModal(docType, sameTypeDocs[currentDocIdx - 1]),
                      onNext: () => openInvoiceModal(docType, sameTypeDocs[currentDocIdx + 1]),
                      counterText: `${currentDocIdx + 1} / ${sameTypeDocs.length}`
                    }
                  : undefined
              }
              deleteConfig={
                canDeleteSalesDoc && liveEditingInvoice
                  ? {
                      label: isAr ? 'حذف المستند' : 'Delete',
                      onDelete: () => {
                        if (hasBlockingPayments) {
                          setDeleteBlockedMsg(
                            isAr
                              ? 'لا يمكن حذف هذه الفاتورة لوجود دفعات مالية مرتبطة بها. يجب إما إلغاء الفاتورة مع دفعاتها أو إنشاء مرتجع / قيد استرداد.'
                              : 'Cannot delete an invoice with active payments. Please cancel the invoice and its payments or create a return/refund.'
                          );
                          return;
                        }
                        const res = deleteInvoice(liveEditingInvoice.id);
                        if (!res.ok) {
                          setDeleteBlockedMsg(
                            res.reason === 'no_permission'
                              ? isAr
                                ? 'ليست لديك صلاحية لحذف مستندات المبيعات.'
                                : 'You do not have permission to delete sales documents.'
                              : res.reason === 'must_cancel_first'
                              ? isAr
                                ? 'لا يمكن حذف المستند قبل إلغائه أولاً. استخدم «إلغاء» من قائمة الإجراءات ثم احذف المستند.'
                                : 'Document must be cancelled before deletion. Cancel it first from Actions.'
                              : isAr
                              ? 'لا يمكن حذف هذه الفاتورة لوجود دفعات مالية مرتبطة بها.'
                              : 'Cannot delete invoice with active payments.'
                          );
                          return;
                        }
                        closeModal();
                      }
                    }
                  : undefined
              }
              sidebarOpen={showSidebar}
              onToggleSidebar={() => setShowSidebar(s => !s)}
              onClose={closeModal}
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              <span>{isAr ? 'الشركة:' : 'Company:'}</span>
              <select
                disabled={isLocked}
                value={activeCompany.id}
                onChange={e => {
                  const nextId = e.target.value;
                  const targetComp = allowedCompanies.find(c => c.id === nextId);
                  const nextBranches = getCompanyBranches(nextId).filter(
                    b => b.isActive && (!currentUser?.allowedBranchIds || currentUser.allowedBranchIds.includes(b.id))
                  );
                  const nextDefBranch = nextBranches.find(b => b.isDefault) || nextBranches[0];
                  switchCompany(nextId, { preserveModal: true });
                  setClientId('');
                  setClientName('');
                  setBranchId(nextDefBranch?.id || '');
                  setWarehouseId(nextDefBranch?.warehouseId || '');
                  setCostCenterId(nextDefBranch?.costCenterId || '');
                  setPaymentMethod('');
                  if (targetComp && !liveEditingInvoice) {
                    setInvoiceTaxPercent(targetComp.settings.taxRate);
                    const nextPrefix =
                      docType === 'quote'
                        ? targetComp.settings.quotePrefix
                        : docType === 'sales_order'
                        ? 'SO-'
                        : targetComp.settings.invoicePrefix;
                    setDocNumber(prev => {
                      const suffix = prev.split('-').pop() || '001';
                      return `${nextPrefix}${suffix}`;
                    });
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

            {(branches.length > 0 || branchId) && (
              <div className="flex items-center gap-1.5 min-w-[200px]">
                <GitBranch className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                <span>{isAr ? 'الفرع:' : 'Branch:'}</span>
                <div className="flex-1 min-w-[165px]">
                  <SelectOrAdd
                    entityType="branch"
                    compact
                    disabled={isLocked}
                    value={branchId}
                    placeholder={isAr ? '-- بدون فرع --' : '-- No Branch --'}
                    onChange={val => {
                      const chosen = branches.find(b => b.id === val);
                      setBranchId(val);
                      if (chosen?.warehouseId) setWarehouseId(chosen.warehouseId);
                      if (chosen?.costCenterId) setCostCenterId(chosen.costCenterId);
                    }}
                    onCreated={chosen => {
                      if (chosen?.warehouseId) setWarehouseId(chosen.warehouseId);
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

          {deleteBlockedMsg && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 font-bold">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>{deleteBlockedMsg}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteBlockedMsg('')}
                  className="p-0.5 rounded text-amber-700 dark:text-amber-300 hover:bg-amber-200/60 dark:hover:bg-amber-900/60 shrink-0"
                  aria-label={isAr ? 'إغلاق التنبيه' : 'Dismiss'}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {liveEditingInvoice && (
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      cancelInvoice(liveEditingInvoice.id, { cancelPayments: true });
                      setStatus('cancelled');
                      setDeleteBlockedMsg('');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إلغاء الفاتورة وإلغاء الدفعات المرتبطة' : 'Cancel Invoice & Linked Payments'}</span>
                  </button>
                  {!liveEditingInvoice.isReturn && liveEditingInvoice.grandTotal > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteBlockedMsg('');
                        openInvoiceReturn(liveEditingInvoice);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 text-[11px] font-semibold"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{isAr ? 'إنشاء مرتجع / إشعار استرداد' : 'Create Return / Refund Note'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowDetailsPanel(true);
                      setDeleteBlockedMsg('');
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

        {/* Two-Column Body: ERPNext Metadata Sidebar + Scrollable Form */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          <ErpDocSidebar
            open={showSidebar}
            title={clientName || liveEditingInvoice?.clientName || typeBadge}
            docNumber={docNumber || liveEditingInvoice?.number}
            statusBadge={statusBadgeNode}
            isLocked={isLocked}
            onPrint={liveEditingInvoice ? () => setPreviewInvoice(liveEditingInvoice) : undefined}
            attachmentsCount={attachments.length}
            linkedChips={sidebarLinkedChips}
            createdByName={currentUser?.name}
            createdAt={liveEditingInvoice?.createdAt}
            docDate={issueDate}
            isAr={isAr}
          />

          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
            {liveEditingInvoice && (
              <ErpDocLockBanner
                status={liveEditingInvoice.status}
                isAr={isAr}
                onAmend={handleAmendCancelled}
              />
            )}
          {liveEditingInvoice && showDetailsPanel && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-indigo-200 dark:border-indigo-900/70 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                  <Info className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>{isAr ? 'تفاصيل المستند والربط وسجل الدفعات' : 'Document Details, Links & Payment History'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDetailsPanel(false)}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  {isAr ? 'إخفاء' : 'Hide'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
                  <span className="text-[11px] text-slate-400 block">{isAr ? 'تاريخ الإنشاء والحالة' : 'Created & Status'}</span>
                  <div className="font-mono font-semibold text-slate-800 dark:text-slate-100">
                    {liveEditingInvoice.createdAt ? liveEditingInvoice.createdAt.split('T')[0] : liveEditingInvoice.issueDate}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {sourceQuote || liveEditingInvoice.sourceQuoteNumber
                      ? isAr
                        ? `أُنشئت من عرض السعر ${sourceQuote?.number || liveEditingInvoice.sourceQuoteNumber}`
                        : `Created from Quote ${sourceQuote?.number || liveEditingInvoice.sourceQuoteNumber}`
                      : sourceOrder || liveEditingInvoice.sourceOrderNumber
                      ? isAr
                        ? `أُنشئت من طلب المبيعات ${sourceOrder?.number || liveEditingInvoice.sourceOrderNumber}`
                        : `Created from Order ${sourceOrder?.number || liveEditingInvoice.sourceOrderNumber}`
                      : isAr
                      ? 'إنشاء مباشر'
                      : 'Direct Entry'}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <span className="text-[11px] text-slate-400 block">{isAr ? 'المستندات المرتبطة' : 'Linked Documents'}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {sourceQuote && (
                      <button
                        type="button"
                        onClick={() => {
                          setSellingSubTab('quotes');
                          setActiveTab('selling');
                          openInvoiceModal('quote', sourceQuote);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-[11px] font-semibold hover:bg-sky-100"
                      >
                        <Link2 className="w-3 h-3" />
                        <span>{isAr ? `عرض سعر: ${sourceQuote.number}` : `Quote: ${sourceQuote.number}`}</span>
                      </button>
                    )}
                    {sourceOrder && (
                      <button
                        type="button"
                        onClick={() => {
                          setSellingSubTab('orders');
                          setActiveTab('selling');
                          openInvoiceModal('sales_order', sourceOrder);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[11px] font-semibold hover:bg-indigo-100"
                      >
                        <Link2 className="w-3 h-3" />
                        <span>{isAr ? `طلب: ${sourceOrder.number}` : `Order: ${sourceOrder.number}`}</span>
                      </button>
                    )}
                    {returnOriginDoc && (
                      <button
                        type="button"
                        onClick={() => openInvoiceModal(returnOriginDoc.type, returnOriginDoc)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-200"
                      >
                        <Link2 className="w-3 h-3" />
                        <span>{isAr ? `الأصل: ${returnOriginDoc.number}` : `Original: ${returnOriginDoc.number}`}</span>
                      </button>
                    )}
                    {convertedChildren.map(child => (
                      <button
                        key={child.id}
                        type="button"
                        onClick={() => {
                          setSellingSubTab(child.type === 'sales_order' ? 'orders' : 'invoices');
                          setActiveTab('selling');
                          openInvoiceModal(child.type, child);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold hover:bg-emerald-100"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>
                          {child.type === 'sales_order'
                            ? isAr ? `طلب محول: ${child.number}` : `Order: ${child.number}`
                            : isAr ? `فاتورة محولة: ${child.number}` : `Invoice: ${child.number}`}
                        </span>
                      </button>
                    ))}
                    {childReturns.map(ret => (
                      <button
                        key={ret.id}
                        type="button"
                        onClick={() => openInvoiceModal(ret.type, ret)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-[11px] font-semibold hover:bg-rose-100"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>{isAr ? `مرتجع: ${ret.number}` : `Return: ${ret.number}`}</span>
                      </button>
                    ))}
                    {!sourceQuote && !sourceOrder && !returnOriginDoc && convertedChildren.length === 0 && childReturns.length === 0 && (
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
                    <span className="font-mono font-bold text-slate-900 dark:text-white">{activeLinkedPayments.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">{isAr ? 'إجمالي المسدد:' : 'Total Paid:'}</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(Math.abs(liveEditingInvoice.amountPaid))}
                    </span>
                  </div>
                </div>
              </div>

              {/* Payment Log Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Receipt className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{isAr ? 'سجل الدفعات والسندات المرتبطة' : 'Linked Payments Log'}</span>
                  </h4>
                </div>
                {linkedPayments.length === 0 ? (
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
                        {linkedPayments.map(p => {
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
                                    onClick={() => setOverlayPaymentId(p.id)}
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

          {formError && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {saveNotice && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{saveNotice}</span>
            </div>
          )}

          {ruleWarnings.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 space-y-1">
              {ruleWarnings.map((w, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {isReturnDoc && docType === 'invoice' && !liveEditingInvoice && (
            <div className="p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex items-center gap-2 text-xs font-bold text-rose-700 dark:text-rose-300 shrink-0">
                <RotateCcw className="w-4 h-4" />
                <span>{isAr ? 'إرجاع من فاتورة سابقة (اختياري):' : 'Return Against Invoice (Optional):'}</span>
              </div>
              <div className="flex-1 min-w-[240px]">
                <SelectOrAdd
                  entityType="searchable"
                  compact
                  value={returnAgainstId}
                  onChange={chosenId => {
                    if (!chosenId) {
                      setReturnAgainstId('');
                      setReturnAgainstNo('');
                      return;
                    }
                    const foundOrig = invoices.find(i => i.id === chosenId);
                    if (foundOrig) applyOriginalInvoiceForReturn(foundOrig);
                  }}
                  allowAllOption={{
                    value: '',
                    label: isAr ? '— مرتجع مستقل بدون ربط بفاتورة محددة —' : '— Standalone Return (no reference invoice) —'
                  }}
                  placeholder={isAr ? 'ابحث عن فاتورة مبيعات أو أضف جديدة...' : 'Search sales invoice or add new...'}
                  options={returnableInvoices.map(orig => ({
                    value: orig.id,
                    label: `${orig.number} — ${orig.clientName} (${orig.issueDate}) · ${formatCurrency(orig.grandTotal)}`
                  }))}
                  onAddNew={term => {
                    const nextNum =
                      settings.invoicePrefix +
                      String(invoices.filter(i => i.type === 'invoice' && !i.isReturn).length + 1).padStart(3, '0');
                    setQuickOrigInvNum(term || nextNum);
                    setQuickOrigClientId(clientId);
                    setQuickOrigClientName(clientName);
                    setQuickOrigDate(new Date().toISOString().split('T')[0]);
                    const firstProd = inventory[0];
                    setQuickOrigItemId(firstProd?.id || '');
                    setQuickOrigDesc(firstProd?.name || (isAr ? 'مبيعات بضائع' : 'Sales Item'));
                    setQuickOrigQty(1);
                    setQuickOrigPrice(firstProd?.salePrice || 0);
                    setQuickOrigError('');
                    setIsQuickOrigInvOpen(true);
                  }}
                  onAddNewLabel={isAr ? '+ إضافة فاتورة مبيعات جديدة' : '+ Add New Sales Invoice'}
                />
              </div>
            </div>
          )}

          <fieldset disabled={isLocked} className="space-y-5 disabled:opacity-90">
          {/* General Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="hidden">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'رقم المستند' : 'Document #'}
              </label>
              <input
                type="text"
                required
                readOnly
                disabled
                value={docNumber}
                title={isAr ? 'رقم المستند ثابت ولا يمكن تعديله' : 'Document number is fixed and cannot be modified'}
                className="w-full px-3 py-2 text-xs bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 font-mono cursor-not-allowed select-all"
              />
            </div>

            <div>
              <PartySearchSelect
                type="client"
                disabled={isLocked}
                label={isAr ? 'العميل (اختر أو إضافة جديدة)' : 'Client (Select / Add)'}
                selectedId={clientId}
                selectedName={clientName}
                placeholder={isAr ? '— اختر العميل أو أضف جديد —' : '— Select or add client —'}
                required
                onSelect={party => {
                  setClientId(party.id);
                  setClientName(party.name);
                  if (party.phone) setClientPhone(party.phone);
                  if (party.taxNumber) setClientTaxNumber(party.taxNumber);
                  if (party.email) setClientEmail(party.email);
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'تاريخ الإصدار' : 'Issue Date'}
              </label>
              <input
                type="date"
                required
                value={issueDate}
                onChange={e => setIssueDate(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:border-indigo-500 tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {docType === 'quote'
                  ? isAr ? 'صالح حتى تاريخ' : 'Valid Until'
                  : isAr ? 'تاريخ الاستحقاق' : 'Due Date'}
              </label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:border-indigo-500 tabular-nums"
              />
            </div>
          </div>

          {/* Client details, Warehouse, Price List & Cost Center Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'اسم العميل / المنشأة' : 'Client / Company Name'}
              </label>
              <input
                type="text"
                required
                value={clientName}
                onChange={e => setClientName(e.target.value)}
                placeholder={isAr ? 'مثال: شركة الرواد' : 'e.g. Al-Rowad Co.'}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'الرقم الضريبي للعميل' : 'Client Tax Number'}
              </label>
              <input
                type="text"
                value={clientTaxNumber}
                onChange={e => setClientTaxNumber(e.target.value)}
                placeholder="300XXXXXXXXXXX"
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
              />
            </div>
            {!stdOv('warehouseId').hidden && (
              <div>
                <SelectOrAdd
                  entityType="warehouse"
                  required={(docType === 'invoice' && !isServiceOnlyDoc) || (!isServiceOnlyDoc && Boolean(stdOv('warehouseId').required))}
                  disabled={isLocked || isServiceOnlyDoc}
                  label={
                    isServiceOnlyDoc
                      ? isAr ? 'المستودع (غير مطلوب للخدمات)' : 'Warehouse (N/A for Services)'
                      : (isAr ? stdOv('warehouseId').labelAr : stdOv('warehouseId').labelEn) ||
                        (docType === 'invoice'
                          ? isAr ? 'المستودع *' : 'Warehouse *'
                          : isAr ? 'المستودع' : 'Warehouse')
                  }
                  value={isServiceOnlyDoc ? '' : warehouseId}
                  onChange={setWarehouseId}
                  placeholder={
                    isServiceOnlyDoc
                      ? isAr ? 'بنود خدمة — بدون مستودع' : 'Service only — no warehouse'
                      : isAr ? 'اختر المستودع أو أضف جديد...' : 'Select or add warehouse...'
                  }
                  options={warehouses.map(w => ({ value: w.id, label: `${w.code} - ${w.name}` }))}
                />
              </div>
            )}
            <div>
              <SelectOrAdd
                entityType="price_list"
                defaultPriceListType="selling"
                disabled={isLocked}
                label={isAr ? 'قائمة أسعار البيع' : 'Selling Price List'}
                value={priceListId}
                onChange={handlePriceListChange}
                placeholder={isAr ? 'اختر قائمة الأسعار أو أضف...' : 'Select or add price list...'}
                options={sellingPriceLists
                  .filter(pl => pl.isActive !== false || pl.id === priceListId)
                  .map(pl => ({
                    value: pl.id,
                    label: isAr ? pl.name : pl.nameEn || pl.name
                  }))}
              />
            </div>
            {!stdOv('costCenterId').hidden && (
              <div>
                <SelectOrAdd
                  entityType="cost_center"
                  required={Boolean(stdOv('costCenterId').required)}
                  disabled={isLocked}
                  label={
                    (isAr ? stdOv('costCenterId').labelAr : stdOv('costCenterId').labelEn) ||
                    (isAr ? 'مركز التكلفة' : 'Cost Center')
                  }
                  value={costCenterId}
                  onChange={setCostCenterId}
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

          {/* Line Items Table */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  {isAr ? 'بنود المستند والخدمات' : 'Line Items'}
                </h3>

                {/* Discount Scope Toggle */}
                <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {isAr ? 'الخصم:' : 'Discount:'}
                  </span>
                  <div className="inline-flex rounded-md bg-white dark:bg-slate-900 p-0.5 border border-slate-200 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => setDiscountLevel('invoice')}
                      className={`px-2 py-0.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                        discountLevel === 'invoice'
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isAr ? 'على الفاتورة' : 'Invoice'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiscountLevel('item')}
                      className={`px-2 py-0.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                        discountLevel === 'item'
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isAr ? 'على البند' : 'Per Item'}
                    </button>
                  </div>
                </div>

                {/* Tax Scope Toggle */}
                <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {isAr ? 'الضريبة:' : 'Tax:'}
                  </span>
                  <div className="inline-flex rounded-md bg-white dark:bg-slate-900 p-0.5 border border-slate-200 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => handleTaxLevelChange('invoice')}
                      className={`px-2 py-0.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                        taxLevel === 'invoice'
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isAr ? 'على الفاتورة' : 'Invoice'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTaxLevelChange('item')}
                      className={`px-2 py-0.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                        taxLevel === 'item'
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isAr ? 'على البند' : 'Per Item'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTaxLevelChange('none')}
                      className={`px-2 py-0.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                        taxLevel === 'none'
                          ? 'bg-slate-700 dark:bg-slate-600 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isAr ? 'بدون ضريبة (0)' : 'No Tax (0)'}
                    </button>
                  </div>
                </div>
              </div>

              {!isLocked && (
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إضافة بند آخر' : 'Add Item'}</span>
                </button>
              )}
            </div>

            {/* Barcode Quick Insert Bar */}
            {!isLocked && (
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 p-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl">
                <div className="relative flex-1">
                  <ScanBarcode className="w-4 h-4 text-indigo-500 absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    type="text"
                    dir="ltr"
                    value={barcodeInput}
                    onChange={e => {
                      setBarcodeInput(e.target.value);
                      if (barcodeError) setBarcodeError('');
                    }}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        e.stopPropagation();
                        handleBarcodeInsert();
                      }
                    }}
                    placeholder={isAr ? 'امسح أو أدخل الباركود / SKU ثم اضغط Enter لإدراج الصنف...' : 'Scan or enter barcode / SKU and press Enter...'}
                    className="w-full ps-9 pe-3 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleBarcodeInsert()}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  {isAr ? 'إدراج بالباركود' : 'Add by Barcode'}
                </button>
                {barcodeError && (
                  <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                    {barcodeError}
                  </span>
                )}
              </div>
            )}

            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="bg-slate-100/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 font-semibold">
                    <th className="py-2.5 px-3 text-start min-w-[230px]">{isAr ? 'الصنف / البند والوصف (اختر أو أضف)' : 'Item / Description'}</th>
                    <th className="py-2.5 px-3 text-center w-20">{isAr ? 'الكمية' : 'Qty'}</th>
                    <th className="py-2.5 px-3 text-end w-28">{isAr ? 'السعر' : 'Unit Price'}</th>
                    {discountLevel === 'item' && (
                      <th className="py-2.5 px-3 text-center w-20">{isAr ? 'خصم %' : 'Disc %'}</th>
                    )}
                    {taxLevel === 'item' && (
                      <th className="py-2.5 px-3 text-center w-20">{isAr ? 'ضريبة %' : 'Tax %'}</th>
                    )}
                    <th className="py-2.5 px-3 text-end w-28">{isAr ? 'المجموع' : 'Total'}</th>
                    <th className="py-2.5 px-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {items.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 align-top">
                      <td className="p-2">
                        <div className="space-y-1.5">
                          <SelectOrAdd
                            entityType="inventory_item"
                            compact
                            disabled={isLocked}
                            value={item.productId || ''}
                            onChange={val => handleItemProductSelect(idx, val)}
                            placeholder={isAr ? 'اختر الصنف أو أضف جديد...' : 'Select or add item...'}
                            options={inventory.map(p => ({
                              value: p.id,
                              label: `${p.name} (${p.sku}${p.barcode ? ` · ${p.barcode}` : ''})`
                            }))}
                          />
                          <input
                            type="text"
                            required
                            value={item.description}
                            onChange={e => handleItemChange(idx, 'description', e.target.value)}
                            placeholder={isAr ? 'وصف البند / الخدمة...' : 'Item description...'}
                            className="w-full px-2.5 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                          />
                        </div>
                      </td>
                      <td className="p-2">
                        <NumericInput
                          min={1}
                          value={item.quantity}
                          onChange={val => handleItemChange(idx, 'quantity', val)}
                          className="w-full px-2 py-1.5 text-xs text-center font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded tabular-nums"
                        />
                      </td>
                      <td className="p-2">
                        <NumericInput
                          min={0}
                          value={item.unitPrice}
                          onChange={val => handleItemChange(idx, 'unitPrice', val)}
                          className="w-full px-2 py-1.5 text-xs text-end font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded tabular-nums"
                        />
                      </td>
                      {discountLevel === 'item' && (
                        <td className="p-2">
                          <NumericInput
                            min={0}
                            max={100}
                            value={item.discountPercent}
                            onChange={val => handleItemChange(idx, 'discountPercent', val)}
                            className="w-full px-2 py-1.5 text-xs text-center font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded tabular-nums"
                          />
                        </td>
                      )}
                      {taxLevel === 'item' && (
                        <td className="p-2">
                          <NumericInput
                            min={0}
                            max={100}
                            value={item.taxPercent}
                            onChange={val => handleItemChange(idx, 'taxPercent', val)}
                            className="w-full px-2 py-1.5 text-xs text-center font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded tabular-nums"
                          />
                        </td>
                      )}
                      <td className="p-2 text-end font-semibold text-slate-900 dark:text-white tabular-nums">
                        {formatCurrency(computedItems[idx]?.total ?? item.total)}
                      </td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          disabled={items.length <= 1}
                          className="text-slate-400 hover:text-rose-500 disabled:opacity-30 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals & Notes Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div className="space-y-3">
              {!stdOv('notes').hidden && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {(isAr ? stdOv('notes').labelAr : stdOv('notes').labelEn) ||
                      (isAr ? 'ملاحظات وتوجيهات الدفع' : 'Notes & Payment Instructions')}
                    {stdOv('notes').required && <span className="text-rose-500 ms-1">*</span>}
                  </label>
                  <textarea
                    rows={2}
                    required={Boolean(stdOv('notes').required)}
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    className="w-full p-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'الشروط والأحكام' : 'Terms & Conditions'}
                </label>
                <input
                  type="text"
                  value={terms}
                  onChange={e => setTerms(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Calculations Box */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
              {(totalDiscount > 0 || discountLevel === 'invoice') && (
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>{isAr ? 'المجموع قبل الخصم:' : 'Gross Subtotal:'}</span>
                  <span className="font-semibold tabular-nums">{formatCurrency(grossSubtotal)}</span>
                </div>
              )}

              {discountLevel === 'invoice' ? (
                <div className="flex items-center justify-between gap-2 text-rose-600 dark:text-rose-400">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold whitespace-nowrap">{isAr ? 'خصم الفاتورة:' : 'Discount:'}</span>
                    <div className="inline-flex rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-0.5">
                      <button
                        type="button"
                        onClick={() => setInvoiceDiscountType('percent')}
                        className={`px-1.5 py-0.5 text-[10px] font-bold rounded ${
                          invoiceDiscountType === 'percent'
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        %
                      </button>
                      <button
                        type="button"
                        onClick={() => setInvoiceDiscountType('amount')}
                        className={`px-1.5 py-0.5 text-[10px] font-bold rounded ${
                          invoiceDiscountType === 'amount'
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {settings.currencySymbol}
                      </button>
                    </div>
                    <NumericInput
                      min={0}
                      max={invoiceDiscountType === 'percent' ? 100 : undefined}
                      value={invoiceDiscountValue}
                      onChange={setInvoiceDiscountValue}
                      className="w-16 px-1.5 py-0.5 text-xs text-center font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                  <span className="font-semibold tabular-nums">-{formatCurrency(totalDiscount)}</span>
                </div>
              ) : (
                totalDiscount > 0 && (
                  <div className="flex justify-between text-rose-600 dark:text-rose-400">
                    <span>{isAr ? 'إجمالي خصم البنود:' : 'Item Discounts:'}</span>
                    <span className="font-semibold tabular-nums">-{formatCurrency(totalDiscount)}</span>
                  </div>
                )
              )}

              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>
                  {totalDiscount > 0 || discountLevel === 'invoice'
                    ? isAr
                      ? taxLevel === 'none' ? 'الصافي:' : 'الصافي قبل الضريبة:'
                      : taxLevel === 'none' ? 'Net Subtotal:' : 'Net Subtotal (Excl. VAT):'
                    : isAr
                    ? taxLevel === 'none' ? 'المجموع الفرعي:' : 'المجموع قبل الضريبة:'
                    : 'Subtotal:'}
                </span>
                <span className="font-semibold tabular-nums">{formatCurrency(subtotal)}</span>
              </div>

              {taxLevel === 'invoice' ? (
                <div className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <span>{isAr ? 'ضريبة القيمة المضافة:' : 'Invoice VAT:'}</span>
                    <NumericInput
                      min={0}
                      max={100}
                      value={invoiceTaxPercent}
                      onChange={setInvoiceTaxPercent}
                      className="w-14 px-1.5 py-0.5 text-xs text-center font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-white tabular-nums"
                    />
                    <span className="text-[11px] font-semibold">%</span>
                  </div>
                  <span className="font-semibold tabular-nums">{formatCurrency(totalTax)}</span>
                </div>
              ) : taxLevel === 'item' ? (
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>{isAr ? 'ضريبة القيمة المضافة (على البنود):' : 'VAT (Per Item):'}</span>
                  <span className="font-semibold tabular-nums">{formatCurrency(totalTax)}</span>
                </div>
              ) : (
                <div className="flex justify-between text-slate-500 dark:text-slate-400">
                  <span>{isAr ? 'الضريبة:' : 'Tax:'}</span>
                  <span className="font-semibold font-mono tabular-nums">{formatCurrency(0)}</span>
                </div>
              )}

              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between text-sm font-bold text-slate-900 dark:text-white">
                <span>
                  {isReturnDoc && docType === 'invoice'
                    ? isAr ? 'إجمالي المرتجع (إشعار دائن):' : 'Credit Note Total:'
                    : isAr ? 'المبلغ الإجمالي:' : 'Grand Total:'}
                </span>
                <span className={`tabular-nums ${
                  isReturnDoc && docType === 'invoice'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-indigo-600 dark:text-indigo-400'
                }`}>
                  {isReturnDoc && docType === 'invoice' ? `-${formatCurrency(grandTotal)}` : formatCurrency(grandTotal)}
                </span>
              </div>
              {liveEditingInvoice && liveEditingInvoice.type === 'invoice' && Math.abs(liveEditingInvoice.amountPaid) > 0 && (
                <>
                  <div className="flex justify-between text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                    <span>
                      {liveEditingInvoice.isReturn || liveEditingInvoice.grandTotal < 0
                        ? isAr ? 'المسترد حتى الآن:' : 'Refunded So Far:'
                        : isAr ? 'المدفوع حتى الآن:' : 'Paid So Far:'}
                    </span>
                    <span className="tabular-nums font-mono">{formatCurrency(Math.abs(liveEditingInvoice.amountPaid))}</span>
                  </div>
                  <div className="flex justify-between text-xs text-amber-700 dark:text-amber-400 font-bold">
                    <span>
                      {liveEditingInvoice.isReturn || liveEditingInvoice.grandTotal < 0
                        ? isAr ? 'المتبقي للاسترداد:' : 'Remaining Refund:'
                        : isAr ? 'المتبقي للسداد:' : 'Remaining Balance:'}
                    </span>
                    <span className="tabular-nums font-mono">
                      {formatCurrency(Math.max(0, Math.abs(liveEditingInvoice.grandTotal) - Math.abs(liveEditingInvoice.amountPaid)))}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          <CustomFieldsSection
            fields={docConfig.customFields}
            values={customFields}
            onChange={setCustomFields}
            isAr={isAr}
            disabled={isLocked}
            titleAr={docConfig.customSectionTitleAr}
            titleEn={docConfig.customSectionTitleEn}
          />
          </fieldset>

          <AttachmentsField
            attachments={attachments}
            title={
              isLocked
                ? isAr
                  ? 'المرفقات والمستندات المؤيدة (متاحة للإرفاق رغم قفل المستند)'
                  : 'Attachments (Can still attach while locked)'
                : undefined
            }
            onChange={next => {
              setAttachments(next);
              if (isLocked && liveEditingInvoice) {
                updateInvoice(liveEditingInvoice.id, { attachments: next });
                setSaveNotice(isAr ? 'تم حفظ المرفقات بنجاح.' : 'Attachments saved.');
                setTimeout(() => setSaveNotice(''), 2500);
              }
            }}
            compact
          />

          {saveNotice && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{saveNotice}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              {isAr ? 'إغلاق' : 'Close'}
            </button>
            {!isLocked && (
              <button
                type="submit"
                className={`px-5 py-2 text-xs font-semibold text-white rounded-lg shadow-xs transition-colors ${
                  isReturnDoc && docType === 'invoice'
                    ? 'bg-rose-600 hover:bg-rose-700 active:bg-rose-800'
                    : 'bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800'
                }`}
              >
                {isReturnDoc && docType === 'invoice'
                  ? isAr ? 'حفظ فاتورة المرتجع' : 'Save Return'
                  : isAr ? 'حفظ' : 'Save'}
              </button>
            )}
          </div>
          </form>
        </div>
      </div>

      {/* Portal Quick-Add Original Sales Invoice Modal */}
      {isQuickOrigInvOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setIsQuickOrigInvOpen(false)}
          >
            <div
              className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Plus className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                    {isAr ? 'إضافة فاتورة مبيعات جديدة للربط بالمرتجع' : 'Quick Add Sales Invoice'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsQuickOrigInvOpen(false)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleSaveQuickOrigInvoice} className="p-5 space-y-3.5 text-xs">
                {quickOrigError && (
                  <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-semibold">
                    {quickOrigError}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'رقم الفاتورة *' : 'Invoice # *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={quickOrigInvNum}
                      onChange={e => setQuickOrigInvNum(e.target.value)}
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
                    type="client"
                    label={isAr ? 'العميل *' : 'Client *'}
                    selectedId={quickOrigClientId}
                    selectedName={quickOrigClientName}
                    onSelect={p => {
                      setQuickOrigClientId(p.id);
                      setQuickOrigClientName(p.name);
                    }}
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
                        setQuickOrigPrice(found.salePrice);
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
                      {isAr ? 'سعر الوحدة *' : 'Unit Price *'}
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
                    onClick={() => setIsQuickOrigInvOpen(false)}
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

      {liveEditingInvoice && (
        <RecordPaymentModal
          isOpen={isPayModalOpen}
          onClose={() => setIsPayModalOpen(false)}
          direction={liveEditingInvoice.isReturn || liveEditingInvoice.grandTotal < 0 ? 'pay' : 'receive'}
          isReturnDoc={Boolean(liveEditingInvoice.isReturn || liveEditingInvoice.grandTotal < 0)}
          documentNumber={liveEditingInvoice.number}
          partyName={liveEditingInvoice.clientName}
          totalAmount={Math.abs(liveEditingInvoice.grandTotal)}
          alreadyPaid={Math.abs(liveEditingInvoice.amountPaid)}
          defaultPaymentMethod={liveEditingInvoice.paymentMethod}
          onConfirm={payload => {
            markInvoicePaid(liveEditingInvoice.id, payload.amount, payload);
            setIsPayModalOpen(false);
          }}
        />
      )}

      <PaymentVoucherOverlayModal
        paymentId={overlayPaymentId}
        onClose={() => setOverlayPaymentId(null)}
        onOpenPayment={id => setOverlayPaymentId(id)}
      />
    </div>
  );
};
