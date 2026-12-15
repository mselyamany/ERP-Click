import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useErp } from '../../context/ErpContext';
import { Supplier, PurchaseInvoice, PurchaseDocumentType } from './types';
import { InvoiceItem, TaxDiscountLevel, TaxMode, InvoiceDiscountType, AttachmentItem } from '../../types/erp';
import { calculateDocumentTotals } from '../../utils/invoiceMath';
import { PartySearchSelect } from '../../components/Common/PartySearchSelect';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { NumericInput } from '../../components/Common/NumericInput';
import { BuyingReportsTab } from './BuyingReportsTab';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { AttachmentsField } from '../../components/Common/AttachmentsField';
import { RecordPaymentModal } from '../../components/Common/RecordPaymentModal';
import { PaymentVoucherOverlayModal } from '../../components/Common/PaymentVoucherOverlayModal';
import {
  CustomFieldsSection,
  buildCustomFieldInitialValues,
  validateRequiredCustomFields
} from '../../components/Common/CustomFieldsSection';
import { DocumentPrintModal } from '../../components/Common/DocumentPrintModal';
import { SendActionMenu } from '../../components/Common/SendActionMenu';
import { mapPurchaseBillToPrintable } from '../../utils/printableDocMappers';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';
import {
  ShoppingBag,
  ClipboardList,
  Users,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Trash2,
  Building,
  Phone,
  Mail,
  Warehouse as WarehouseIcon,
  X,
  LayoutGrid,
  List,
  Coins,
  Printer,
  BarChart3,
  ArrowRightLeft,
  AlertCircle,
  Building2,
  GitBranch,
  ScanBarcode,
  RotateCcw,
  FolderKanban,
  Edit3,
  Info,
  Link2,
  Receipt,
  Ban,
  ExternalLink,
  Tags,
  Settings,
  Copy
} from 'lucide-react';
import { SupplierGroup, BuildDocTypeKey } from '../../types/erp';
import { PriceListsManager } from '../../components/Common/PriceListsManager';
import { ModuleSettingsPanel } from '../../components/Common/ModuleSettingsPanel';
import { ModuleSubTabsBar } from '../../components/Common/ModuleSubTabsBar';
import {
  ErpDocLockBanner,
  ErpDocSidebar,
  ErpDocToolbar,
  ErpDropdownItem,
  ErpSidebarLinkChip
} from '../../components/Common/ErpDocChrome';

export const BuyingModule: React.FC = () => {
  const {
    suppliers,
    supplierGroups,
    purchaseInvoices,
    warehouses,
    inventory,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    addSupplierGroup,
    updateSupplierGroup,
    deleteSupplierGroup,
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
    buyingSubTab,
    setBuyingSubTab,
    buyingPriceLists,
    getItemPriceForList,
    setActiveTab,
    getDocTypeConfig,
    evaluateBuildRules,
    hasPermission,
    language
  } = useErp();

  const isAr = language === 'ar';

  const activeSubTab = buyingSubTab;
  const setActiveSubTab = setBuyingSubTab;
  const canViewBuyingReports = hasPermission('buying', 'reports');
  const canAccessBuyingSettings = hasPermission('buying', 'settings');
  const canPostBuying = hasPermission('buying', 'post');
  const canDeleteBuying = hasPermission('buying', 'delete');

  useEffect(() => {
    if (
      (activeSubTab === 'reports' && !canViewBuyingReports) ||
      (activeSubTab === 'settings' && !canAccessBuyingSettings)
    ) {
      setActiveSubTab('invoices');
    }
  }, [activeSubTab, canViewBuyingReports, canAccessBuyingSettings, setActiveSubTab]);
  const [searchTerm, setSearchTerm] = useState('');
  const [billFilter, setBillFilter] = useState<'all' | 'pending' | 'paid' | 'return'>('all');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | 'submitted' | 'draft'>('all');
  const [supplierFilter, setSupplierFilter] = useState<'all' | 'due' | 'clear'>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('table');
  const [selectedDocIds, setSelectedDocIds] = useState<Set<string>>(new Set());
  const [selectedSupplierIds, setSelectedSupplierIds] = useState<Set<string>>(new Set());
  const [docsDeleteWarning, setDocsDeleteWarning] = useState('');

  // Modals
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [supplierGroupModalOpen, setSupplierGroupModalOpen] = useState(false);
  const [editingSupplierGroup, setEditingSupplierGroup] = useState<SupplierGroup | null>(null);
  const [groupCode, setGroupCode] = useState('');
  const [groupNameAr, setGroupNameAr] = useState('');
  const [groupNameEn, setGroupNameEn] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [confirmDeleteGroupId, setConfirmDeleteGroupId] = useState<string | null>(null);
  const [isBillModalOpen, setIsBillModalOpen] = useState(false);
  const [billDocType, setBillDocType] = useState<PurchaseDocumentType>('purchase_invoice');
  const [editingBill, setEditingBill] = useState<PurchaseInvoice | null>(null);
  const [printingBill, setPrintingBill] = useState<PurchaseInvoice | null>(null);
  const [billFormError, setBillFormError] = useState('');
  const [confirmDeleteSupplier, setConfirmDeleteSupplier] = useState(false);
  const [isBillPayModalOpen, setIsBillPayModalOpen] = useState(false);
  const [showBillDetailsPanel, setShowBillDetailsPanel] = useState(false);
  const [showBillSidebar, setShowBillSidebar] = useState(true);
  const [billDeleteBlockedMsg, setBillDeleteBlockedMsg] = useState('');
  const [billSaveNotice, setBillSaveNotice] = useState('');
  const [overlayBillPaymentId, setOverlayBillPaymentId] = useState<string | null>(null);
  const [supplierCustomFields, setSupplierCustomFields] = useState<Record<string, string | number | boolean>>({});
  const [supplierFormError, setSupplierFormError] = useState('');
  const [supplierSaveNotice, setSupplierSaveNotice] = useState('');
  const [supplierGroupSaveNotice, setSupplierGroupSaveNotice] = useState('');
  const [billCustomFields, setBillCustomFields] = useState<Record<string, string | number | boolean>>({});
  const [billRuleWarnings, setBillRuleWarnings] = useState<string[]>([]);

  // Supplier Form State
  const [supplierForm, setSupplierForm] = useState<{
    name: string;
    supplierType: 'company' | 'individual';
    groupId: string;
    email: string;
    phone: string;
    city: string;
    address: string;
    taxNumber: string;
    notes: string;
  }>({
    name: '',
    supplierType: 'company',
    groupId: '',
    email: '',
    phone: '',
    city: 'الرياض',
    address: '',
    taxNumber: '',
    notes: ''
  });

  // Purchase Order / Invoice Form State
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

  const resolveDefaultBuyingListId = () =>
    buyingPriceLists.find(pl => pl.isDefault && pl.isActive)?.id ||
    buyingPriceLists.find(pl => pl.isActive)?.id ||
    buyingPriceLists[0]?.id ||
    '';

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

  const supDocCfg = getDocTypeConfig('supplier');
  const supStdOv = (key: string) => supDocCfg.standardOverrides?.[key] || {};

  const openAddSupplierModal = () => {
    setEditingSupplier(null);
    setConfirmDeleteSupplier(false);
    setSupplierFormError('');
    setSupplierSaveNotice('');
    setSupplierCustomFields(buildCustomFieldInitialValues(supDocCfg.customFields));
    setSupplierForm({
      name: '',
      supplierType: 'company',
      groupId: supplierGroups[0]?.id || '',
      email: '',
      phone: '',
      city: isAr ? 'القاهرة' : 'Cairo',
      address: '',
      taxNumber: '',
      notes: String(supStdOv('paymentTerms').defaultValue || '')
    });
    setIsSupplierModalOpen(true);
  };

  const openEditSupplierModal = (sup: Supplier) => {
    setEditingSupplier(sup);
    setConfirmDeleteSupplier(false);
    setSupplierFormError('');
    setSupplierSaveNotice('');
    setSupplierCustomFields(buildCustomFieldInitialValues(supDocCfg.customFields, sup.customFields));
    const matchedGroup =
      supplierGroups.find(g => g.id === sup.groupId) ||
      supplierGroups.find(g => g.nameAr === (sup.groupName || sup.category) || g.nameEn === (sup.groupName || sup.category));
    setSupplierForm({
      name: sup.name || sup.companyName,
      supplierType: sup.supplierType || (sup.companyName ? 'company' : 'individual'),
      groupId: matchedGroup?.id || sup.groupId || '',
      email: sup.email || '',
      phone: sup.phone,
      city: sup.city || (isAr ? 'القاهرة' : 'Cairo'),
      address: sup.address || '',
      taxNumber: sup.taxNumber || '',
      notes: sup.notes || ''
    });
    setIsSupplierModalOpen(true);
  };

  const handleSaveSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    setSupplierFormError('');
    setSupplierSaveNotice('');
    const trimmedName = supplierForm.name.trim();
    if (!trimmedName || !supplierForm.phone.trim()) return;
    if (supStdOv('taxNumber').required && !supStdOv('taxNumber').hidden && !supplierForm.taxNumber.trim()) {
      setSupplierFormError(isAr ? 'الرقم الضريبي للمورد إلزامي حسب تخصيص Build.' : 'Supplier VAT number is required per Build customization.');
      return;
    }
    if (supStdOv('address').required && !supStdOv('address').hidden && !supplierForm.address.trim()) {
      setSupplierFormError(isAr ? 'عنوان المورد إلزامي حسب تخصيص Build.' : 'Supplier address is required per Build customization.');
      return;
    }
    const cfError = validateRequiredCustomFields(supDocCfg.customFields, supplierCustomFields, isAr);
    if (cfError) {
      setSupplierFormError(cfError);
      return;
    }

    const pickedGroup = supplierGroups.find(g => g.id === supplierForm.groupId);
    const resolvedGroupName = pickedGroup
      ? isAr
        ? pickedGroup.nameAr
        : pickedGroup.nameEn || pickedGroup.nameAr
      : isAr
      ? 'توريدات عامة'
      : 'General Supplies';

    const ruleRes = evaluateBuildRules('before_save', 'supplier', {
      name: trimmedName,
      phone: supplierForm.phone,
      taxNumber: supplierForm.taxNumber,
      address: supplierForm.address,
      notes: supplierForm.notes,
      customFields: supplierCustomFields
    });
    if (ruleRes.blockedError) {
      setSupplierFormError(ruleRes.blockedError);
      return;
    }
    const patched = ruleRes.patchedFields || {};
    const finalNotesBase = patched.notes !== undefined ? String(patched.notes) : supplierForm.notes;
    const finalNotes = ruleRes.appendedNote ? [finalNotesBase, ruleRes.appendedNote].filter(Boolean).join('\n') : finalNotesBase;
    const standardSupKeys = new Set(['notes', 'taxNumber', 'address']);
    const cfPatches: Record<string, string | number | boolean> = {};
    Object.entries(patched).forEach(([k, v]) => {
      if (!standardSupKeys.has(k)) cfPatches[k] = v;
    });
    const mergedCf = { ...supplierCustomFields, ...cfPatches };

    const payload = {
      name: trimmedName,
      companyName: supplierForm.supplierType === 'company' ? trimmedName : '',
      supplierType: supplierForm.supplierType,
      groupId: pickedGroup?.id || undefined,
      groupName: resolvedGroupName,
      email: supplierForm.email,
      phone: supplierForm.phone,
      city: supplierForm.city,
      address: patched.address !== undefined ? String(patched.address) : supplierForm.address,
      taxNumber: patched.taxNumber !== undefined ? String(patched.taxNumber) : supplierForm.taxNumber,
      category: resolvedGroupName,
      notes: finalNotes,
      customFields: Object.keys(mergedCf).length > 0 ? mergedCf : undefined
    };

    if (editingSupplier) {
      updateSupplier(editingSupplier.id, payload);
      setEditingSupplier({ ...editingSupplier, ...payload });
    } else {
      const created = addSupplier(payload);
      setEditingSupplier(created);
    }

    setSupplierSaveNotice(
      isAr
        ? 'تم حفظ بيانات المورد بنجاح — يمكنك متابعة التعديل أو الإغلاق.'
        : 'Supplier saved successfully — continue editing or close when ready.'
    );
    setTimeout(() => setSupplierSaveNotice(''), 3500);
  };

  const openAddSupplierGroup = () => {
    setEditingSupplierGroup(null);
    setSupplierGroupSaveNotice('');
    setGroupCode(`SG-${String(supplierGroups.length + 1).padStart(2, '0')}`);
    setGroupNameAr('');
    setGroupNameEn('');
    setGroupDesc('');
    setSupplierGroupModalOpen(true);
  };

  const openEditSupplierGroup = (grp: SupplierGroup) => {
    setEditingSupplierGroup(grp);
    setSupplierGroupSaveNotice('');
    setGroupCode(grp.code);
    setGroupNameAr(grp.nameAr);
    setGroupNameEn(grp.nameEn || '');
    setGroupDesc(grp.description || '');
    setSupplierGroupModalOpen(true);
  };

  const handleSaveSupplierGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupNameAr.trim()) return;
    const grpPayload = {
      companyId: activeCompany.id,
      code: groupCode.trim() || `SG-${String(supplierGroups.length + 1).padStart(2, '0')}`,
      nameAr: groupNameAr.trim(),
      nameEn: groupNameEn.trim() || undefined,
      description: groupDesc.trim() || undefined,
      isActive: true
    };
    if (editingSupplierGroup) {
      updateSupplierGroup(editingSupplierGroup.id, grpPayload);
      setEditingSupplierGroup({ ...editingSupplierGroup, ...grpPayload });
    } else {
      const created = addSupplierGroup(grpPayload);
      setEditingSupplierGroup(created);
    }
    setSupplierGroupSaveNotice(isAr ? 'تم الحفظ بنجاح.' : 'Saved successfully.');
    setTimeout(() => setSupplierGroupSaveNotice(''), 3000);
  };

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

  const billDocKey: BuildDocTypeKey = billDocType === 'purchase_order' ? 'purchase_order' : 'purchase_invoice';
  const billDocCfg = getDocTypeConfig(billDocKey);
  const billStdOv = (key: string) => billDocCfg.standardOverrides?.[key] || {};

  const openPurchaseReturnModal = (origBill: PurchaseInvoice) => {
    const retCfg = getDocTypeConfig('purchase_invoice');
    setEditingBill(null);
    setBillDeleteBlockedMsg('');
    setShowBillDetailsPanel(false);
    setIsBillPayModalOpen(false);
    setBillDocType('purchase_invoice');
    setBillIsReturn(true);
    setBillFormError('');
    setBillRuleWarnings([]);
    setBillDate(new Date().toISOString().split('T')[0]);
    setBillDueDate(new Date().toISOString().split('T')[0]);
    setBillSupplierInvoiceNo('');
    setBillAttachments([]);
    setBillCustomFields(buildCustomFieldInitialValues(retCfg.customFields));
    applyOriginalBillForReturn(origBill);
    setIsBillModalOpen(true);
  };

  const openAddBillModal = (type: PurchaseDocumentType, preselectedSupplierId = '', startAsReturn = false) => {
    const targetCfg = getDocTypeConfig(type === 'purchase_order' ? 'purchase_order' : 'purchase_invoice');
    const ov = targetCfg.standardOverrides || {};
    const dueDaysRaw = ov.dueDays?.defaultValue;
    const resolvedDueDays =
      dueDaysRaw !== undefined && dueDaysRaw !== '' && Number.isFinite(Number(dueDaysRaw))
        ? Math.max(0, Number(dueDaysRaw))
        : 30;
    setEditingBill(null);
    setBillDeleteBlockedMsg('');
    setShowBillDetailsPanel(false);
    setIsBillPayModalOpen(false);
    setBillDocType(type);
    setBillIsReturn(type === 'purchase_invoice' && startAsReturn);
    setBillReturnAgainstId('');
    setBillReturnAgainstNo('');
    setBillFormError('');
    setBillRuleWarnings([]);
    setBillSupplierId(preselectedSupplierId);
    setBillDate(new Date().toISOString().split('T')[0]);
    setBillDueDate(new Date(Date.now() + resolvedDueDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
    const defBranch = branches.find(b => b.isActive && b.isDefault) || branches.find(b => b.isActive);
    const defWh =
      String(ov.warehouseId?.defaultValue || '') ||
      defBranch?.warehouseId ||
      warehouses.find(w => w.isDefault)?.id ||
      warehouses[0]?.id ||
      '';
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
    setIsBillModalOpen(true);
  };

  const openEditBillModal = (bill: PurchaseInvoice) => {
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

    setEditingBill(bill);
    setBillDeleteBlockedMsg('');
    setShowBillDetailsPanel(false);
    setIsBillPayModalOpen(false);
    setBillRuleWarnings([]);
    setBillDocType(bill.docType || 'purchase_invoice');
    setBillIsReturn(isRet);
    setBillReturnAgainstId(bill.returnAgainstId || '');
    setBillReturnAgainstNo(bill.returnAgainstNo || '');
    setBillFormError('');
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
    setIsBillModalOpen(true);
  };

  const isBillServiceOnly = computeBillServiceOnly(billItems);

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
    if (editingBill) {
      const liveCurrent = purchaseInvoices.find(b => b.id === editingBill.id) || editingBill;
      if (liveCurrent.status !== 'draft') {
        setBillFormError(
          isAr
            ? 'هذا المستند معتمد أو ملغي ومقفل ولا يمكن تعديله أو إعادة حفظه.'
            : 'This document is locked and cannot be edited or saved.'
        );
        return;
      }
    }
    const check = validateAndEvaluateBill('before_save');
    if (!check.ok) return;

    const { supplier, isReturnActive, fields } = buildBillPayloadFields(check);
    if (!supplier) {
      setBillFormError(isAr ? 'المورد المحدد غير موجود، يرجى إعادة الاختيار' : 'Selected supplier not found');
      return;
    }

    if (editingBill) {
      updatePurchaseInvoice(editingBill.id, fields);
      setEditingBill({ ...editingBill, ...fields });
      setBillSaveNotice(
        isAr
          ? 'تم حفظ المسودة بنجاح — يمكنك متابعة التعديل أو الاعتماد من الشريط العلوي.'
          : 'Draft saved — continue editing or Submit above.'
      );
      setTimeout(() => setBillSaveNotice(''), 3500);
      return;
    } else {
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
      setEditingBill(created);
      setBillSaveNotice(
        isAr
          ? 'تم حفظ المسودة بنجاح — اضغط «اعتماد وترحيل» بالأعلى للتثبيت.'
          : 'Draft saved — click Submit above to lock and post.'
      );
      setTimeout(() => setBillSaveNotice(''), 3500);
      return;
    }
  };

  const handleSubmitAndConfirmBill = () => {
    setBillFormError('');
    setBillSaveNotice('');
    const liveCurrent = editingBill
      ? purchaseInvoices.find(b => b.id === editingBill.id) || editingBill
      : null;
    if (!liveCurrent || liveCurrent.status !== 'draft' || !canPostBuying) return;

    const check = validateAndEvaluateBill('on_submit');
    if (!check.ok) return;
    const { supplier, isReturnActive, fields } = buildBillPayloadFields(check);
    if (!supplier) {
      setBillFormError(isAr ? 'المورد المحدد غير موجود، يرجى إعادة الاختيار' : 'Selected supplier not found');
      return;
    }

    if (liveCurrent) {
      updatePurchaseInvoice(liveCurrent.id, { ...fields, status: 'submitted' });
      setEditingBill({ ...liveCurrent, ...fields, status: 'submitted' });
    } else {
      const prefix = billDocType === 'purchase_order' ? 'PO' : isReturnActive ? 'PRET' : settings.purchasePrefix;
      const count =
        purchaseInvoices.filter(
          b => (b.docType || 'purchase_invoice') === billDocType && Boolean(b.isReturn) === isReturnActive
        ).length + 1;
      const created = addPurchaseInvoice({
        ...fields,
        billNumber: `${prefix}-${String(count).padStart(3, '0')}`,
        amountPaid: 0,
        status: 'submitted'
      });
      setEditingBill(created);
    }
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

  const purchaseOrders = purchaseInvoices.filter(b => b.docType === 'purchase_order');
  const purchaseBills = purchaseInvoices.filter(b => (b.docType || 'purchase_invoice') === 'purchase_invoice');
  const purchaseReturnsCount = purchaseBills.filter(b => Boolean(b.isReturn || b.grandTotal < 0)).length;

  const filteredSuppliers = suppliers.filter(s => {
    const matchesQ =
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.companyName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.groupName || s.category || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.phone || '').includes(searchTerm);
    if (!matchesQ) return false;
    if (supplierFilter === 'due') return s.balanceDue > 0;
    if (supplierFilter === 'clear') return s.balanceDue <= 0;
    return true;
  });

  const activeDocList = activeSubTab === 'orders' ? purchaseOrders : purchaseBills;
  const filteredDocs = activeDocList.filter(b => {
    const matchesQ =
      b.billNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.supplierName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (b.supplierInvoiceNo && b.supplierInvoiceNo.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (b.returnAgainstNo && b.returnAgainstNo.toLowerCase().includes(searchTerm.toLowerCase()));
    if (!matchesQ) return false;
    if (activeSubTab === 'orders') {
      if (orderStatusFilter === 'all') return true;
      return b.status === orderStatusFilter;
    }
    if (activeSubTab !== 'invoices' || billFilter === 'all') return true;
    const isRet = Boolean(b.isReturn || b.grandTotal < 0);
    if (billFilter === 'return') return isRet;
    const isPaid = !isRet && (b.status === 'paid' || b.amountPaid >= b.grandTotal);
    if (billFilter === 'paid') return isPaid;
    return !isRet && !isPaid;
  });

  const totalPurchasesAmount = purchaseBills.reduce((sum, b) => sum + b.grandTotal, 0);
  const totalPurchasesPaid = purchaseBills.reduce((sum, b) => sum + b.amountPaid, 0);
  const totalPurchasesDue = totalPurchasesAmount - totalPurchasesPaid;
  const suppliersWithDue = suppliers.filter(s => s.balanceDue > 0).length;

  const isOrderModal = billDocType === 'purchase_order';

  const toggleDocSelect = (id: string) => {
    setSelectedDocIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const visibleSelectedDocsCount = filteredDocs.filter(d => selectedDocIds.has(d.id)).length;
  const allVisibleDocsSelected = filteredDocs.length > 0 && visibleSelectedDocsCount === filteredDocs.length;
  const handleToggleSelectAllDocs = () => {
    if (allVisibleDocsSelected) {
      setSelectedDocIds(prev => {
        const next = new Set(prev);
        filteredDocs.forEach(d => next.delete(d.id));
        return next;
      });
    } else {
      setSelectedDocIds(prev => {
        const next = new Set(prev);
        filteredDocs.forEach(d => next.add(d.id));
        return next;
      });
    }
  };

  const buildDocsExport = () => {
    const records = getExportRecords(filteredDocs, selectedDocIds);
    const isOrdersTab = activeSubTab === 'orders';
    const title = isOrdersTab
      ? isAr ? 'طلبات الشراء' : 'Purchase Orders'
      : isAr ? 'فواتير الشراء' : 'Purchase Invoices';
    const columns = [
      { header: isOrdersTab ? (isAr ? 'رقم الطلب' : 'PO #') : (isAr ? 'رقم الفاتورة' : 'Bill #'), key: 'billNumber' },
      { header: isAr ? 'المورد' : 'Supplier', key: 'supplierName' },
      { header: isAr ? 'مرجع المورد' : 'Supplier Ref', key: 'supplierInvoiceNo' },
      { header: isAr ? 'المستودع' : 'Warehouse', key: 'warehouseName' },
      { header: isAr ? 'التاريخ' : 'Date', key: 'billDate' },
      { header: isAr ? 'الإجمالي' : 'Grand Total', key: 'grandTotal' },
      ...(!isOrdersTab ? [{ header: isAr ? 'المسدد' : 'Paid', key: 'amountPaid' }] : []),
      { header: isAr ? 'الحالة' : 'Status', key: 'statusLabel' }
    ];
    const rows = records.map(b => {
      const wh = warehouses.find(w => w.id === b.warehouseId);
      const isPO = b.docType === 'purchase_order';
      const isRet = Boolean(b.isReturn || b.grandTotal < 0);
      const isFullyPaid = !isPO && !isRet && (b.status === 'paid' || b.amountPaid >= b.grandTotal);
      const isPartial = !isPO && !isRet && !isFullyPaid && (b.status === 'partial' || Math.abs(b.amountPaid) > 0);
      const statusLabel =
        b.status === 'cancelled'
          ? isAr ? 'ملغاة' : 'Cancelled'
          : isRet
          ? Math.abs(b.amountPaid) >= Math.abs(b.grandTotal)
            ? isAr ? 'مرتجع مسترد' : 'Refunded Return'
            : isAr ? 'إشعار مدين / مرتجع' : 'Debit Note'
          : isFullyPaid
          ? isAr ? 'مسددة بالكامل' : 'Paid'
          : isPartial
          ? isAr ? 'مسددة جزئياً' : 'Partial'
          : b.status === 'draft'
          ? isAr ? 'مسودة' : 'Draft'
          : isPO
          ? isAr ? 'طلب شراء معتمد' : 'Confirmed PO'
          : isAr ? 'مؤكدة / معلقة السداد' : 'Confirmed / Pending';
      return {
        billNumber: b.billNumber,
        supplierName: b.supplierName,
        supplierInvoiceNo: b.supplierInvoiceNo || '-',
        warehouseName: wh ? wh.name : b.warehouseId || (isAr ? 'خدمات (بدون مستودع)' : 'Services (No Warehouse)'),
        billDate: b.billDate,
        grandTotal: b.grandTotal,
        amountPaid: b.amountPaid,
        statusLabel
      };
    });
    return { title, columns, rows };
  };

  const toggleSupplierSelect = (id: string) => {
    setSelectedSupplierIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const visibleSelectedSuppliersCount = filteredSuppliers.filter(s => selectedSupplierIds.has(s.id)).length;
  const allVisibleSuppliersSelected = filteredSuppliers.length > 0 && visibleSelectedSuppliersCount === filteredSuppliers.length;
  const handleToggleSelectAllSuppliers = () => {
    if (allVisibleSuppliersSelected) {
      setSelectedSupplierIds(prev => {
        const next = new Set(prev);
        filteredSuppliers.forEach(s => next.delete(s.id));
        return next;
      });
    } else {
      setSelectedSupplierIds(prev => {
        const next = new Set(prev);
        filteredSuppliers.forEach(s => next.add(s.id));
        return next;
      });
    }
  };

  const buildSuppliersExport = () => {
    const records = getExportRecords(filteredSuppliers, selectedSupplierIds);
    const title = isAr ? 'دليل الموردين' : 'Suppliers Directory';
    const columns = [
      { header: isAr ? 'اسم المورد' : 'Supplier Name', key: 'name' },
      { header: isAr ? 'الشركة / المؤسسة' : 'Company', key: 'companyName' },
      { header: isAr ? 'التصنيف' : 'Category', key: 'category' },
      { header: isAr ? 'الهاتف' : 'Phone', key: 'phone' },
      { header: isAr ? 'الرقم الضريبي' : 'VAT #', key: 'taxNumber' },
      { header: isAr ? 'إجمالي المشتريات' : 'Total Purchased', key: 'totalPurchased' },
      { header: isAr ? 'المستحق له' : 'Balance Due', key: 'balanceDue' }
    ];
    const rows = records.map(s => ({
      name: s.name,
      companyName: s.companyName || '-',
      category: s.category || '-',
      phone: s.phone || '-',
      taxNumber: s.taxNumber || '-',
      totalPurchased: s.totalPurchased,
      balanceDue: s.balanceDue
    }));
    return { title, columns, rows };
  };

  return (
    <div className="space-y-6">
      {/* 1. TOP MODULE KPIS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'إجمالي فواتير الشراء' : 'Total Purchases'}</span>
            <Coins className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white font-mono truncate">
            {formatCurrency(totalPurchasesAmount)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {purchaseBills.length} {isAr ? 'فاتورة شراء' : 'purchase bills'} · {purchaseOrders.length} {isAr ? 'طلب شراء' : 'POs'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'المسدد للموردين' : 'Paid to Suppliers'}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono truncate">
            {formatCurrency(totalPurchasesPaid)}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
            {totalPurchasesAmount > 0 ? Math.round((totalPurchasesPaid / totalPurchasesAmount) * 100) : 0}% {isAr ? 'نسبة السداد' : 'settled rate'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'مستحقات معلقة للموردين' : 'Payables Due'}</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-lg sm:text-xl font-bold text-amber-600 dark:text-amber-400 font-mono truncate">
            {formatCurrency(totalPurchasesDue)}
          </div>
          <div className="text-[11px] text-rose-500 mt-1">
            {suppliersWithDue} {isAr ? 'موردين لديهم مستحقات' : 'vendors with balance due'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'الموردون المعتمدون' : 'Total Suppliers'}</span>
            <Users className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
            {suppliers.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {isAr ? 'شبكة التوريد النشطة' : 'active vendors'}
          </div>
        </div>
      </div>

      {/* 2. SUB-TABS NAVIGATION BAR (Unified with Accounting) */}
      <ModuleSubTabsBar
        activeId={activeSubTab}
        onSelect={setActiveSubTab}
        items={[
          { id: 'orders' as const, label: isAr ? 'طلبات الشراء' : 'Purchase Orders', icon: ClipboardList, count: purchaseOrders.length },
          { id: 'invoices' as const, label: isAr ? 'فواتير الشراء' : 'Purchase Invoices', icon: ShoppingBag, count: purchaseBills.length },
          { id: 'suppliers' as const, label: isAr ? 'الموردين' : 'Suppliers', icon: Users, count: suppliers.length },
          { id: 'supplier_groups' as const, label: isAr ? 'مجموعات الموردين' : 'Supplier Groups', icon: FolderKanban, count: supplierGroups.length },
          { id: 'price_lists' as const, label: isAr ? 'قوائم أسعار الشراء' : 'Buying Price Lists', icon: Tags, count: buyingPriceLists.length },
          ...(canViewBuyingReports
            ? [{ id: 'reports' as const, label: isAr ? 'تقارير المشتريات' : 'Purchase Reports', icon: BarChart3 }]
            : []),
          ...(canAccessBuyingSettings
            ? [{ id: 'settings' as const, label: isAr ? 'الإعدادات' : 'Settings', icon: Settings }]
            : [])
        ]}
      />

      {/* SUB-TAB 1 & 2: PURCHASE ORDERS OR PURCHASE INVOICES */}
      {(activeSubTab === 'orders' || activeSubTab === 'invoices') && (
        <div className="space-y-4">
          {/* Top Filter and Action Bar (Unified with Sales InvoiceList) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute top-2.5 start-3 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={
                  activeSubTab === 'orders'
                    ? isAr ? 'البحث برقم طلب الشراء أو اسم المورد...' : 'Search by PO # or supplier...'
                    : isAr ? 'البحث برقم فاتورة الشراء أو اسم المورد...' : 'Search by bill # or supplier...'
                }
                className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:border-indigo-500"
              />
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
              {activeSubTab === 'invoices' ? (
                <>
                  <button
                    onClick={() => setBillFilter('all')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      billFilter === 'all'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {isAr ? 'الكل' : 'All'}
                  </button>
                  <button
                    onClick={() => setBillFilter('paid')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      billFilter === 'paid'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {isAr ? 'المسددة' : 'Paid'}
                  </button>
                  <button
                    onClick={() => setBillFilter('pending')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      billFilter === 'pending'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {isAr ? 'معلقة' : 'Pending'}
                  </button>
                  <button
                    onClick={() => setBillFilter('return')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      billFilter === 'return'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                    }`}
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{isAr ? 'مرتجعات' : 'Returns'}</span>
                    {purchaseReturnsCount > 0 && (
                      <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${
                        billFilter === 'return'
                          ? 'bg-rose-500 text-white'
                          : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                      }`}>
                        {purchaseReturnsCount}
                      </span>
                    )}
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setOrderStatusFilter('all')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      orderStatusFilter === 'all'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {isAr ? 'الكل' : 'All'}
                  </button>
                  <button
                    onClick={() => setOrderStatusFilter('submitted')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      orderStatusFilter === 'submitted'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {isAr ? 'معتمدة' : 'Confirmed'}
                  </button>
                  <button
                    onClick={() => setOrderStatusFilter('draft')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      orderStatusFilter === 'draft'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {isAr ? 'مسودة' : 'Draft'}
                  </button>
                </>
              )}
            </div>

            {/* View Mode & Single Dedicated Create CTA */}
            <div className="flex items-center gap-2">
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

              {activeSubTab === 'orders' ? (
                <button
                  onClick={() => openAddBillModal('purchase_order')}
                  className="flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isAr ? 'إضافة طلب شراء' : 'New Purchase Order'}</span>
                </button>
              ) : (
                <button
                  onClick={() => openAddBillModal('purchase_invoice')}
                  className="flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isAr ? 'إضافة فاتورة شراء' : 'New Purchase Invoice'}</span>
                </button>
              )}
            </div>
          </div>

          {docsDeleteWarning && (
            <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{docsDeleteWarning}</span>
              </div>
              <button
                type="button"
                onClick={() => setDocsDeleteWarning('')}
                className="p-1 rounded hover:bg-amber-100 dark:hover:bg-amber-900/50"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <SelectionExportBar
            totalCount={filteredDocs.length}
            selectedCount={visibleSelectedDocsCount}
            onToggleSelectAll={handleToggleSelectAllDocs}
            onClearSelection={() => setSelectedDocIds(new Set())}
            onExportExcel={() => {
              const { title, columns, rows } = buildDocsExport();
              exportToExcel({
                fileName: `${activeSubTab === 'orders' ? 'purchase-orders' : 'purchase-invoices'}-${new Date().toISOString().split('T')[0]}`,
                sheetName: title,
                columns,
                rows,
                isAr
              });
            }}
            onExportPdf={() => {
              const { title, columns, rows } = buildDocsExport();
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
              canDeleteBuying
                ? () => {
                    const idsToDelete = filteredDocs.filter(d => selectedDocIds.has(d.id)).map(d => d.id);
                    if (idsToDelete.length === 0) return;
                    setDocsDeleteWarning('');
                    const deletedIds: string[] = [];
                    let blockedCount = 0;
                    let mustCancelCount = 0;
                    let noPermCount = 0;
                    idsToDelete.forEach(id => {
                      const res = deletePurchaseInvoice(id);
                      if (res.ok) deletedIds.push(id);
                      else if (res.reason === 'must_cancel_first') mustCancelCount += 1;
                      else if (res.reason === 'no_permission') noPermCount += 1;
                      else blockedCount += 1;
                    });
                    const warnings: string[] = [];
                    if (noPermCount > 0) {
                      warnings.push(
                        isAr
                          ? 'ليست لديك صلاحية حذف مستندات المشتريات.'
                          : 'You do not have permission to delete buying documents.'
                      );
                    }
                    if (mustCancelCount > 0) {
                      warnings.push(
                        isAr
                          ? `تم تخطي حذف ${mustCancelCount} مستند معتمد — يجب إلغاء المستند أولاً قبل حذفه.`
                          : `Skipped ${mustCancelCount} submitted document(s) — cancel documents before deleting.`
                      );
                    }
                    if (blockedCount > 0) {
                      warnings.push(
                        isAr
                          ? `تم تخطي حذف ${blockedCount} مستند لوجود دفعات مالية مرتبطة به. افتح الفاتورة لإلغائها أو عمل مرتجع.`
                          : `Skipped ${blockedCount} bill(s) with active payments. Open the bill to cancel or create a return.`
                      );
                    }
                    if (warnings.length > 0) {
                      setDocsDeleteWarning(warnings.join(' '));
                    }
                    setSelectedDocIds(prev => {
                      const next = new Set(prev);
                      deletedIds.forEach(id => next.delete(id));
                      return next;
                    });
                  }
                : undefined
            }
            isAr={isAr}
          />

          {filteredDocs.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-400">
              {activeSubTab === 'orders'
                ? isAr ? 'لا توجد طلبات شراء مطابقة للبحث' : 'No purchase orders match your search'
                : isAr ? 'لا توجد فواتير شراء مطابقة للبحث' : 'No purchase bills match your search'}
            </div>
          ) : viewMode === 'table' ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={allVisibleDocsSelected}
                          onChange={handleToggleSelectAllDocs}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </th>
                      <th className="py-2.5 px-3 text-start font-semibold">
                        {activeSubTab === 'orders' ? (isAr ? 'رقم الطلب' : 'PO #') : (isAr ? 'رقم الفاتورة' : 'Bill #')}
                      </th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'المورد' : 'Supplier'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'المستودع المستلم' : 'Destination Warehouse'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'التاريخ' : 'Date'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الإجمالي مع الضريبة' : 'Grand Total'}</th>
                      {activeSubTab === 'invoices' && (
                        <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المسدد' : 'Paid'}</th>
                      )}
                      <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {filteredDocs.map(bill => {
                      const wh = warehouses.find(w => w.id === bill.warehouseId);
                      const isPO = bill.docType === 'purchase_order';
                      const isRet = Boolean(bill.isReturn || bill.grandTotal < 0);
                      const isFullyPaid = !isPO && !isRet && (bill.status === 'paid' || bill.amountPaid >= bill.grandTotal);
                      const isSelected = selectedDocIds.has(bill.id);

                      return (
                        <tr
                          key={bill.id}
                          onClick={() => openEditBillModal(bill)}
                          className={`transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-50/40 dark:bg-indigo-950/20'
                              : isRet
                              ? 'bg-rose-50/30 dark:bg-rose-950/10 hover:bg-rose-50/60 dark:hover:bg-rose-950/20'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleDocSelect(bill.id)}
                              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-3 font-mono font-medium text-slate-900 dark:text-white">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className={isRet ? 'text-rose-600 dark:text-rose-400 font-bold' : ''}>
                                {bill.billNumber}
                              </span>
                              {isRet && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[10px] font-bold">
                                  {isAr ? 'مرتجع' : 'Return'}
                                </span>
                              )}
                            </div>
                            {bill.returnAgainstNo && (
                              <div className="text-[10px] text-rose-500 font-mono">
                                {isAr ? `مقابل: ${bill.returnAgainstNo}` : `Ref: ${bill.returnAgainstNo}`}
                              </div>
                            )}
                            {bill.supplierInvoiceNo && (
                              <div className="text-[10px] text-slate-400 font-mono">مرجع مورد: {bill.supplierInvoiceNo}</div>
                            )}
                          </td>
                          <td className="py-3 px-3 font-medium text-slate-900 dark:text-white">
                            {bill.supplierName}
                          </td>
                          <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                            <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                              <WarehouseIcon className="w-3 h-3 text-slate-400" />
                              <span>{wh ? wh.name : bill.warehouseId || (isAr ? 'خدمات (بدون مستودع)' : 'Services')}</span>
                            </span>
                          </td>
                          <td className="py-3 px-3 text-slate-500 dark:text-slate-400 tabular-nums">
                            {bill.billDate}
                          </td>
                          <td className={`py-3 px-3 text-end font-mono font-bold tabular-nums ${isRet ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>
                            {formatCurrency(bill.grandTotal)}
                          </td>
                          {activeSubTab === 'invoices' && (
                            <td className="py-3 px-3 text-end font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                              {formatCurrency(bill.amountPaid)}
                            </td>
                          )}
                          <td className="py-3 px-3 text-center">
                            {bill.status === 'cancelled' ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded">
                                <Ban className="w-3 h-3" />
                                <span>{isAr ? 'ملغاة' : 'Cancelled'}</span>
                              </span>
                            ) : isRet ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded">
                                <RotateCcw className="w-3 h-3" />
                                <span>{Math.abs(bill.amountPaid) >= Math.abs(bill.grandTotal) ? (isAr ? 'مرتجع مسترد' : 'Refunded Return') : (isAr ? 'إشعار مدين / مرتجع' : 'Debit Note')}</span>
                              </span>
                            ) : isFullyPaid ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>{isAr ? 'مسددة بالكامل' : 'Paid'}</span>
                              </span>
                            ) : (bill.status === 'partial' || Math.abs(bill.amountPaid) > 0) && !isPO ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded">
                                <Clock className="w-3 h-3" />
                                <span>{isAr ? 'مسددة جزئياً' : 'Partial'}</span>
                              </span>
                            ) : bill.status === 'draft' ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                                <Clock className="w-3 h-3" />
                                <span>{isAr ? 'مسودة' : 'Draft'}</span>
                              </span>
                            ) : isPO ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/40 px-2 py-0.5 rounded">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>{isAr ? 'طلب شراء معتمد' : 'Confirmed PO'}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded">
                                <Clock className="w-3 h-3" />
                                <span>{isAr ? 'مؤكدة / معلقة السداد' : 'Confirmed / Pending'}</span>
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
              {filteredDocs.map(bill => {
                const wh = warehouses.find(w => w.id === bill.warehouseId);
                const isPO = bill.docType === 'purchase_order';
                const isRet = Boolean(bill.isReturn || bill.grandTotal < 0);
                const isFullyPaid = !isPO && !isRet && (bill.status === 'paid' || bill.amountPaid >= bill.grandTotal);
                const isSelected = selectedDocIds.has(bill.id);

                return (
                  <div
                    key={bill.id}
                    onClick={() => openEditBillModal(bill)}
                    className={`p-5 bg-white dark:bg-slate-900 border rounded-xl space-y-3.5 transition-colors shadow-xs cursor-pointer ${
                      isSelected
                        ? 'border-indigo-500 ring-1 ring-indigo-500/30 bg-indigo-50/20 dark:bg-indigo-950/10'
                        : isRet
                        ? 'border-rose-200 dark:border-rose-900/60 hover:border-rose-400'
                        : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onClick={e => e.stopPropagation()}
                          onChange={() => toggleDocSelect(bill.id)}
                          className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`font-mono font-bold text-sm ${isRet ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>
                              {bill.billNumber}
                            </span>
                            {isRet && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[10px] font-bold">
                                {isAr ? 'مرتجع' : 'Return'}
                              </span>
                            )}
                          </div>
                          {bill.returnAgainstNo && (
                            <div className="text-[10px] text-rose-500 font-mono">
                              {isAr ? `مقابل: ${bill.returnAgainstNo}` : `Ref: ${bill.returnAgainstNo}`}
                            </div>
                          )}
                          {bill.supplierInvoiceNo && (
                            <div className="text-[10px] text-slate-400 font-mono">مرجع مورد: {bill.supplierInvoiceNo}</div>
                          )}
                          <div className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-1">
                            {bill.supplierName}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {bill.status === 'cancelled' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded">
                            <Ban className="w-3 h-3" />
                            <span>{isAr ? 'ملغاة' : 'Cancelled'}</span>
                          </span>
                        ) : isRet ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded">
                            <RotateCcw className="w-3 h-3" />
                            <span>{isAr ? 'إشعار مدين' : 'Debit Note'}</span>
                          </span>
                        ) : isFullyPaid ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{isAr ? 'مسددة بالكامل' : 'Paid'}</span>
                          </span>
                        ) : (bill.status === 'partial' || Math.abs(bill.amountPaid) > 0) && !isPO ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded">
                            <Clock className="w-3 h-3" />
                            <span>{isAr ? 'مسددة جزئياً' : 'Partial'}</span>
                          </span>
                        ) : bill.status === 'draft' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                            <Clock className="w-3 h-3" />
                            <span>{isAr ? 'مسودة' : 'Draft'}</span>
                          </span>
                        ) : isPO ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/40 px-2 py-0.5 rounded">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{isAr ? 'طلب شراء معتمد' : 'Confirmed PO'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded">
                            <Clock className="w-3 h-3" />
                            <span>{isAr ? 'مؤكدة / معلقة السداد' : 'Pending'}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                        <WarehouseIcon className="w-3 h-3 text-slate-400" />
                        <span>{wh ? wh.name : bill.warehouseId || (isAr ? 'خدمات (بدون مستودع)' : 'Services')}</span>
                      </span>
                      <span>{bill.billDate}</span>
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg flex items-center justify-between text-xs">
                      <div>
                        <span className="text-slate-500">{isAr ? 'الإجمالي:' : 'Grand Total:'}</span>
                        <div className={`font-bold font-mono ${isRet ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>
                          {formatCurrency(bill.grandTotal)}
                        </div>
                      </div>
                      {!isPO && (
                        <div className="text-end">
                          <span className="text-slate-500">{isRet ? (isAr ? 'المسترد:' : 'Refunded:') : (isAr ? 'المسدد:' : 'Paid:')}</span>
                          <div className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                            {formatCurrency(bill.amountPaid)}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: SUPPLIERS DIRECTORY (Unified with ClientList) */}
      {activeSubTab === 'suppliers' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute top-2.5 start-3 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={isAr ? 'البحث باسم المورد أو الشركة أو الهاتف...' : 'Search supplier name or phone...'}
                className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:border-indigo-500"
              />
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
              <button
                onClick={() => setSupplierFilter('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  supplierFilter === 'all'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {isAr ? 'جميع الموردين' : 'All Suppliers'}
              </button>
              <button
                onClick={() => setSupplierFilter('due')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  supplierFilter === 'due'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {isAr ? 'لهم مستحقات' : 'Has Balance'}
              </button>
              <button
                onClick={() => setSupplierFilter('clear')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  supplierFilter === 'clear'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {isAr ? 'مسددين' : 'Settled'}
              </button>
            </div>

            {/* View Mode & Add Supplier CTA */}
            <div className="flex items-center gap-2">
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
                onClick={openAddSupplierModal}
                className="flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>{isAr ? 'إضافة مورد' : 'New Supplier'}</span>
              </button>
            </div>
          </div>

          <SelectionExportBar
            totalCount={filteredSuppliers.length}
            selectedCount={visibleSelectedSuppliersCount}
            onToggleSelectAll={handleToggleSelectAllSuppliers}
            onClearSelection={() => setSelectedSupplierIds(new Set())}
            onExportExcel={() => {
              const { title, columns, rows } = buildSuppliersExport();
              exportToExcel({
                fileName: `suppliers-${new Date().toISOString().split('T')[0]}`,
                sheetName: title,
                columns,
                rows,
                isAr
              });
            }}
            onExportPdf={() => {
              const { title, columns, rows } = buildSuppliersExport();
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
              canDeleteBuying
                ? () => {
                    const idsToDelete = filteredSuppliers.filter(s => selectedSupplierIds.has(s.id)).map(s => s.id);
                    if (idsToDelete.length === 0) return;
                    idsToDelete.forEach(id => deleteSupplier(id));
                    setSelectedSupplierIds(prev => {
                      const next = new Set(prev);
                      idsToDelete.forEach(id => next.delete(id));
                      return next;
                    });
                  }
                : undefined
            }
            isAr={isAr}
          />

          {filteredSuppliers.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-400">
              {isAr ? 'لا يوجد موردون مطابقون للبحث' : 'No suppliers match your search'}
            </div>
          ) : viewMode === 'table' ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={allVisibleSuppliersSelected}
                          onChange={handleToggleSelectAllSuppliers}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'المورد' : 'Supplier'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'النوع' : 'Type'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'مجموعة المورد' : 'Group'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'رقم الهاتف' : 'Phone'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الرقم الضريبي' : 'VAT #'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'إجمالي المشتريات' : 'Total Purchased'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المستحق له' : 'Balance Due'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {filteredSuppliers.map(supplier => {
                      const isSelected = selectedSupplierIds.has(supplier.id);
                      const isCompany = (supplier.supplierType || (supplier.companyName ? 'company' : 'individual')) === 'company';
                      const groupLabel = supplier.groupName || supplier.category;
                      return (
                      <tr
                        key={supplier.id}
                        onClick={() => openEditSupplierModal(supplier)}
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
                            onChange={() => toggleSupplierSelect(supplier.id)}
                            className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                          {supplier.name}
                        </td>
                        <td className="py-3 px-3">
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                            isCompany
                              ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                              : 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                          }`}>
                            {isCompany ? (isAr ? 'شركة' : 'Company') : (isAr ? 'فرد' : 'Individual')}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {groupLabel}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-600 dark:text-slate-300">
                          {supplier.phone}
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-500 dark:text-slate-400">
                          {supplier.taxNumber || '—'}
                        </td>
                        <td className="py-3 px-3 text-end font-mono font-medium text-slate-900 dark:text-white tabular-nums">
                          {formatCurrency(supplier.totalPurchased)}
                        </td>
                        <td className="py-3 px-3 text-end font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                          {formatCurrency(supplier.balanceDue)}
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
              {filteredSuppliers.map(supplier => {
                const isSelected = selectedSupplierIds.has(supplier.id);
                const isCompany = (supplier.supplierType || (supplier.companyName ? 'company' : 'individual')) === 'company';
                const groupLabel = supplier.groupName || supplier.category;
                return (
                <div
                  key={supplier.id}
                  onClick={() => openEditSupplierModal(supplier)}
                  className={`p-5 bg-white dark:bg-slate-900 border rounded-xl space-y-4 transition-colors shadow-xs cursor-pointer ${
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
                        onChange={() => toggleSupplierSelect(supplier.id)}
                        className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {supplier.name}
                        </h4>
                        <span className={`inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded ${
                          isCompany
                            ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                            : 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                        }`}>
                          {isCompany ? (isAr ? 'شركة / مؤسسة' : 'Company') : (isAr ? 'فرد' : 'Individual')}
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {groupLabel}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-mono">{supplier.phone}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>{supplier.email || '—'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Building className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-mono">{supplier.taxNumber ? `ض.ق.م: ${supplier.taxNumber}` : (isAr ? 'غير مسجل ضريبياً' : 'Not Registered')}</span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg flex items-center justify-between text-xs font-medium">
                    <div>
                      <span className="text-slate-500">{isAr ? 'إجمالي المشتريات:' : 'Purchased:'}</span>
                      <div className="font-bold text-slate-900 dark:text-white tabular-nums">
                        {formatCurrency(supplier.totalPurchased)}
                      </div>
                    </div>
                    <div className="text-end">
                      <span className="text-slate-500">{isAr ? 'المستحق له:' : 'Balance Due:'}</span>
                      <div className="font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                        {formatCurrency(supplier.balanceDue)}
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

      {/* SUB-TAB 3.5: SUPPLIER GROUPS */}
      {activeSubTab === 'supplier_groups' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'مجموعات وتصنيفات الموردين' : 'Supplier Groups'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr
                  ? 'أنشئ مجموعات الموردين واختر منها مباشرة عند إضافة أو تعديل أي مورد'
                  : 'Organize suppliers into custom groups selectable when creating suppliers'}
              </p>
            </div>
            <button
              onClick={openAddSupplierGroup}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'إضافة مجموعة موردين' : 'Add Supplier Group'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {supplierGroups.map(grp => {
              const memberCount = suppliers.filter(
                s => s.groupId === grp.id || (grp.nameAr && (s.groupName === grp.nameAr || s.category === grp.nameAr))
              ).length;
              return (
                <div
                  key={grp.id}
                  className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 rounded">
                        {grp.code}
                      </span>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {isAr ? grp.nameAr : grp.nameEn || grp.nameAr}
                      </h4>
                    </div>
                    {grp.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">{grp.description}</p>
                    )}
                    <p className="text-[11px] text-slate-400 pt-1">
                      {memberCount} {isAr ? 'مورد مرتبط بهذه المجموعة' : 'linked suppliers'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => openEditSupplierGroup(grp)}
                      className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                      title={isAr ? 'تعديل' : 'Edit'}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteGroupId === grp.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            deleteSupplierGroup(grp.id);
                            setConfirmDeleteGroupId(null);
                          }}
                          className="px-2 py-0.5 text-[10px] font-semibold bg-rose-600 text-white rounded"
                        >
                          {isAr ? 'حذف' : 'Yes'}
                        </button>
                        <button
                          onClick={() => setConfirmDeleteGroupId(null)}
                          className="px-1.5 py-0.5 text-[10px] text-slate-500"
                        >
                          {isAr ? 'إلغاء' : 'No'}
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmDeleteGroupId(grp.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        title={isAr ? 'حذف' : 'Delete'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: BUYING PRICE LISTS */}
      {activeSubTab === 'price_lists' && <PriceListsManager mode="buying" />}

      {/* SUB-TAB 5: BUYING REPORTS */}
      {activeSubTab === 'reports' && canViewBuyingReports && <BuyingReportsTab />}

      {/* SUB-TAB 6: BUYING SETTINGS */}
      {activeSubTab === 'settings' && canAccessBuyingSettings && (
        <ModuleSettingsPanel moduleKey="buying" />
      )}

      {/* MODALS */}
      {/* 1. New Supplier Modal (Direct Supplier Creation + Supplier Type + SelectOrAdd Supplier Group) */}
      {isSupplierModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingSupplier ? (isAr ? 'تعديل بيانات المورد' : 'Edit Supplier') : (isAr ? 'إضافة مورد جديد' : 'New Supplier')}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5">
                {editingSupplier && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = editingSupplier.id;
                        setIsSupplierModalOpen(false);
                        openAddBillModal('purchase_order', targetId);
                      }}
                      className="px-2.5 py-1.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 rounded-lg transition-colors whitespace-nowrap"
                    >
                      {isAr ? '+ طلب شراء' : '+ PO'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = editingSupplier.id;
                        setIsSupplierModalOpen(false);
                        openAddBillModal('purchase_invoice', targetId);
                      }}
                      className="px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap"
                    >
                      {isAr ? '+ فاتورة شراء' : '+ Bill'}
                    </button>
                    <SendActionMenu
                      docType="supplier"
                      getPayload={() => ({
                        docData: editingSupplier as unknown as Record<string, unknown>,
                        referenceId: editingSupplier.id,
                        referenceName: editingSupplier.name,
                        defaultPhone: supplierForm.phone || editingSupplier.phone || '',
                        defaultEmail: supplierForm.email || editingSupplier.email || '',
                        defaultRecipientName: supplierForm.name || editingSupplier.name
                      })}
                    />
                    {confirmDeleteSupplier ? (
                      <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800">
                        <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                          {isAr ? 'تأكيد الحذف؟' : 'Confirm?'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            deleteSupplier(editingSupplier.id);
                            setConfirmDeleteSupplier(false);
                            setIsSupplierModalOpen(false);
                            setEditingSupplier(null);
                          }}
                          className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold"
                        >
                          {isAr ? 'نعم' : 'Yes'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSupplier(false)}
                          className="px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300 text-[11px]"
                        >
                          {isAr ? 'إلغاء' : 'Cancel'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSupplier(true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'حذف' : 'Delete'}</span>
                      </button>
                    )}
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setIsSupplierModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveSupplier} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {supplierFormError && (
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{supplierFormError}</span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'اسم المورد *' : 'Supplier Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={supplierForm.name}
                    onChange={e => setSupplierForm(p => ({ ...p, name: e.target.value }))}
                    placeholder={isAr ? 'مثال: شركة التقنية للتوريدات أو اسم المورد' : 'e.g. Modern Tech Supplies'}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'نوع المورد' : 'Supplier Type'}
                  </label>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => setSupplierForm(p => ({ ...p, supplierType: 'company' }))}
                      className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                        supplierForm.supplierType === 'company'
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isAr ? 'شركة / مؤسسة' : 'Company'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSupplierForm(p => ({ ...p, supplierType: 'individual' }))}
                      className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                        supplierForm.supplierType === 'individual'
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isAr ? 'فرد' : 'Individual'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'رقم الهاتف *' : 'Phone *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={supplierForm.phone}
                    onChange={e => setSupplierForm(p => ({ ...p, phone: e.target.value }))}
                    placeholder="+966 50 123 4567"
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'البريد الإلكتروني' : 'Email'}
                  </label>
                  <input
                    type="email"
                    value={supplierForm.email}
                    onChange={e => setSupplierForm(p => ({ ...p, email: e.target.value }))}
                    placeholder="supplier@company.com"
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <SelectOrAdd
                    entityType="supplier_group"
                    label={isAr ? 'مجموعة الموردين' : 'Supplier Group'}
                    value={supplierForm.groupId}
                    onChange={val => setSupplierForm(p => ({ ...p, groupId: val }))}
                    onCreated={grp => {
                      if (grp?.id) setSupplierForm(p => ({ ...p, groupId: grp.id }));
                    }}
                    placeholder={isAr ? '— اختر المجموعة أو أضف —' : '— Select or add group —'}
                    options={supplierGroups.map(g => ({
                      value: g.id,
                      label: `${g.code} - ${isAr ? g.nameAr : g.nameEn || g.nameAr}`
                    }))}
                  />
                </div>
                {!supStdOv('taxNumber').hidden && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {(isAr ? supStdOv('taxNumber').labelAr : supStdOv('taxNumber').labelEn) ||
                        (isAr ? 'الرقم الضريبي للمورد' : 'Supplier VAT Number')}
                      {supStdOv('taxNumber').required && <span className="text-rose-500 ms-1">*</span>}
                    </label>
                    <input
                      type="text"
                      required={Boolean(supStdOv('taxNumber').required)}
                      value={supplierForm.taxNumber}
                      onChange={e => setSupplierForm(p => ({ ...p, taxNumber: e.target.value }))}
                      placeholder="300000000000003"
                      className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                )}
              </div>

              {!supStdOv('address').hidden && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {(isAr ? supStdOv('address').labelAr : supStdOv('address').labelEn) ||
                      (isAr ? 'العنوان' : 'Address')}
                    {supStdOv('address').required && <span className="text-rose-500 ms-1">*</span>}
                  </label>
                  <input
                    type="text"
                    required={Boolean(supStdOv('address').required)}
                    value={supplierForm.address}
                    onChange={e => setSupplierForm(p => ({ ...p, address: e.target.value }))}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              )}

              <CustomFieldsSection
                fields={supDocCfg.customFields}
                values={supplierCustomFields}
                onChange={setSupplierCustomFields}
                isAr={isAr}
              />

              {supplierSaveNotice && (
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{supplierSaveNotice}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsSupplierModalOpen(false)}
                    className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs"
                  >
                    {isAr ? 'حفظ' : 'Save'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Purchase Order / Purchase Invoice Modal (Unified with Sales InvoiceModal) */}
      {isBillModalOpen && (() => {
        const liveBill = editingBill
          ? purchaseInvoices.find(b => b.id === editingBill.id) || editingBill
          : null;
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
        const closeBillModal = () => {
          setIsBillModalOpen(false);
          setEditingBill(null);
          setOverlayBillPaymentId(null);
          setShowBillDetailsPanel(false);
          setBillDeleteBlockedMsg('');
          setBillSaveNotice('');
        };
        const currentBillIdx = liveBill ? activeDocList.findIndex(b => b.id === liveBill.id) : -1;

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
          openEditBillModal(amended);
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
          setEditingBill({ ...liveBill, status: 'cancelled', amountPaid: 0 });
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
                      onClick: () => {
                        setActiveSubTab('orders');
                        openEditBillModal(sourcePO);
                      }
                    }
                  ]
                : []),
              ...(returnOriginBill
                ? [
                    {
                      id: 'open-return-orig-bill',
                      label: isAr ? `الفاتورة الأصلية: ${returnOriginBill.billNumber}` : `Original: ${returnOriginBill.billNumber}`,
                      icon: ExternalLink,
                      onClick: () => openEditBillModal(returnOriginBill)
                    }
                  ]
                : []),
              ...convertedBills.map(cb => ({
                id: `cb-${cb.id}`,
                label: isAr ? `فاتورة محولة: ${cb.billNumber}` : `Bill: ${cb.billNumber}`,
                icon: ArrowRightLeft,
                onClick: () => {
                  setActiveSubTab('invoices');
                  openEditBillModal(cb);
                }
              })),
              ...childBillReturns.map(ret => ({
                id: `ret-bill-${ret.id}`,
                label: isAr ? `مرتجع مرتبط: ${ret.billNumber}` : `Return: ${ret.billNumber}`,
                icon: RotateCcw,
                onClick: () => openEditBillModal(ret)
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
                  onClick: () => openPurchaseReturnModal(liveBill)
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
                    setActiveSubTab('invoices');
                    setActiveTab('buying');
                    if (createdBill) openEditBillModal(createdBill);
                    else closeBillModal();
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
                      onClick: () => {
                        setActiveSubTab('orders');
                        openEditBillModal(sourcePO);
                      }
                    }
                  ]
                : []),
              ...(returnOriginBill
                ? [
                    {
                      id: `sb-orig-bill-${returnOriginBill.id}`,
                      label: isAr ? `الأصل: ${returnOriginBill.billNumber}` : `Orig: ${returnOriginBill.billNumber}`,
                      tone: 'slate' as const,
                      onClick: () => openEditBillModal(returnOriginBill)
                    }
                  ]
                : []),
              ...convertedBills.map(cb => ({
                id: `sb-cb-${cb.id}`,
                label: cb.billNumber,
                tone: 'emerald' as const,
                onClick: () => {
                  setActiveSubTab('invoices');
                  openEditBillModal(cb);
                }
              })),
              ...childBillReturns.map(ret => ({
                id: `sb-ret-bill-${ret.id}`,
                label: ret.billNumber,
                tone: 'rose' as const,
                onClick: () => openEditBillModal(ret)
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-6xl max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 my-auto">
            <div className={`px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0 space-y-2 rounded-t-2xl ${
              !isOrderModal && billIsReturn
                ? 'bg-rose-50/70 dark:bg-rose-950/20'
                : 'bg-slate-50/70 dark:bg-slate-800/40'
            }`}>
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
                          onPrev: () => openEditBillModal(activeDocList[currentBillIdx - 1]),
                          onNext: () => openEditBillModal(activeDocList[currentBillIdx + 1]),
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
                            closeBillModal();
                          }
                        }
                      : undefined
                  }
                  sidebarOpen={showBillSidebar}
                  onToggleSidebar={() => setShowBillSidebar(s => !s)}
                  onClose={closeBillModal}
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
                          setEditingBill({ ...liveBill, status: 'cancelled', amountPaid: 0 });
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
                            openPurchaseReturnModal(liveBill);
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
                            onClick={() => {
                              setActiveSubTab('orders');
                              openEditBillModal(sourcePO);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[11px] font-semibold hover:bg-indigo-100"
                          >
                            <Link2 className="w-3 h-3" />
                            <span>{isAr ? `طلب شراء: ${sourcePO.billNumber}` : `PO: ${sourcePO.billNumber}`}</span>
                          </button>
                        )}
                        {returnOriginBill && (
                          <button
                            type="button"
                            onClick={() => openEditBillModal(returnOriginBill)}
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
                            onClick={() => {
                              setActiveSubTab('invoices');
                              openEditBillModal(cb);
                            }}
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
                            onClick={() => openEditBillModal(ret)}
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

              {/* Discount & Tax Scope Controls (Unified with Sales InvoiceModal) */}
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
                          {formatCurrency(billComputedItems[idx]?.total ?? (item.quantity * item.unitPrice))}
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

              {/* Totals & Notes Section (Unified with Sales InvoiceModal) */}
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
                    <span className={`tabular-nums ${
                      !isOrderModal && billIsReturn
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-indigo-600 dark:text-indigo-400'
                    }`}>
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
                  onClick={closeBillModal}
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
        );
      })()}

      {/* 3. Printable Purchase Document Modal */}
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

      {/* 4. Supplier Group Add/Edit Modal */}
      {supplierGroupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingSupplierGroup
                  ? isAr ? 'تعديل مجموعة موردين' : 'Edit Supplier Group'
                  : isAr ? 'إضافة مجموعة موردين جديدة' : 'New Supplier Group'}
              </h3>
              <button
                onClick={() => setSupplierGroupModalOpen(false)}
                className="p-1 rounded text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveSupplierGroup} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-3">
                <div className="hidden">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الكود' : 'Code'}
                  </label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={groupCode}
                    title={isAr ? 'كود المجموعة ثابت ولا يمكن تعديله' : 'Group code is fixed and cannot be modified'}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'اسم المجموعة *' : 'Group Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={groupNameAr}
                    onChange={e => setGroupNameAr(e.target.value)}
                    placeholder={isAr ? 'مثال: موردي خامات، موردي خدمات...' : 'e.g. Raw Materials'}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'الاسم بالإنجليزية (اختياري)' : 'English Name'}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={groupNameEn}
                  onChange={e => setGroupNameEn(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'وصف المجموعة (اختياري)' : 'Description'}
                </label>
                <input
                  type="text"
                  value={groupDesc}
                  onChange={e => setGroupDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
              {supplierGroupSaveNotice && (
                <div className="flex items-center gap-2 p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{supplierGroupSaveNotice}</span>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setSupplierGroupModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                >
                  {isAr ? 'حفظ' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Portal Quick-Add Original Purchase Bill Modal */}
      {isQuickOrigBillOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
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

      {editingBill && (() => {
        const liveBillForPay = purchaseInvoices.find(b => b.id === editingBill.id) || editingBill;
        return (
        <RecordPaymentModal
          isOpen={isBillPayModalOpen}
          onClose={() => setIsBillPayModalOpen(false)}
          direction={liveBillForPay.isReturn || liveBillForPay.grandTotal < 0 ? 'receive' : 'pay'}
          isReturnDoc={Boolean(liveBillForPay.isReturn || liveBillForPay.grandTotal < 0)}
          documentNumber={liveBillForPay.billNumber}
          partyName={liveBillForPay.supplierName}
          totalAmount={Math.abs(liveBillForPay.grandTotal)}
          alreadyPaid={Math.abs(liveBillForPay.amountPaid)}
          onConfirm={payload => {
            markPurchaseInvoicePaid(liveBillForPay.id, payload.amount, payload);
            setIsBillPayModalOpen(false);
          }}
        />
        );
      })()}
    </div>
  );
};
