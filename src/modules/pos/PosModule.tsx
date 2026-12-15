import React, { useMemo, useState, useEffect } from 'react';
import { useErp } from '../../context/ErpContext';
import {
  InventoryItem,
  PosProfile,
  PosSession,
  PosInvoice,
  PosInvoiceItem,
  PosPaymentSplit
} from '../../types/erp';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { PartySearchSelect } from '../../components/Common/PartySearchSelect';
import { NumericInput } from '../../components/Common/NumericInput';
import {
  ReportDateRangeFilter,
  isDateInRange,
  formatReportPeriodLabel
} from '../../components/Common/ReportDateRangeFilter';
import { PrintableDocumentView } from '../../components/Common/PrintableDocumentView';
import { SendActionMenu } from '../../components/Common/SendActionMenu';
import { ModuleSubTabsBar } from '../../components/Common/ModuleSubTabsBar';
import { mapPosInvoiceToPrintable } from '../../utils/printableDocMappers';
import { exportToExcel, triggerPdfExport, getExportRecords, ExportColumn } from '../../utils/exportUtils';
import {
  ScanBarcode,
  Receipt,
  Clock,
  Sliders,
  BarChart3,
  Plus,
  Minus,
  Trash2,
  Search,
  CheckCircle2,
  X,
  PauseCircle,
  Play,
  Printer,
  RotateCcw,
  CreditCard,
  Banknote,
  Wallet,
  Lock,
  Unlock,
  FileText,
  Package,
  AlertTriangle,
  Store,
  Save,
  QrCode
} from 'lucide-react';

interface CartLine {
  id: string;
  productId: string;
  sku?: string;
  barcode?: string;
  imageUrl?: string;
  name: string;
  unit?: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  availableStock: number;
  itemType: InventoryItem['type'];
}

export const PosModule: React.FC = () => {
  const {
    posSubTab,
    setPosSubTab,
    allPosProfiles,
    posProfiles,
    addPosProfile,
    updatePosProfile,
    deletePosProfile,
    posSessions,
    openPosSession,
    closePosSession,
    deletePosSession,
    posInvoices,
    submitPosSale,
    updatePosInvoice,
    createPosReturn,
    deletePosInvoice,
    inventory,
    warehouses,
    branches,
    costCenters,
    clients,
    paymentMethods,
    invoices: erpInvoices,
    setPreviewInvoice,
    settings,
    activeCompany,
    formatCurrency,
    currentUser,
    hasPermission,
    getItemPriceForList,
    printFormats,
    getDefaultPrintFormat,
    setActiveTab,
    setZatcaSubTab,
    isModuleEnabledForCompany,
    getZatcaConfigForCompany,
    submitInvoiceToZatca,
    language
  } = useErp();

  const isAr = language === 'ar';
  const activeSubTab = posSubTab;
  const setActiveSubTab = setPosSubTab;
  const canViewPosReports = hasPermission('pos', 'reports');
  const canAccessPosSettings = hasPermission('pos', 'settings');

  useEffect(() => {
    if (activeSubTab === 'reports' && !canViewPosReports) {
      setActiveSubTab('terminal');
    } else if (activeSubTab === 'profiles' && !canAccessPosSettings) {
      setActiveSubTab('terminal');
    }
  }, [activeSubTab, canViewPosReports, canAccessPosSettings, setActiveSubTab]);

  // ---------------------------------------------------
  // TERMINAL STATE
  // ---------------------------------------------------
  const activeProfiles = useMemo(() => posProfiles.filter(p => p.isActive), [posProfiles]);
  const [selectedProfileId, setSelectedProfileId] = useState<string>(() => activeProfiles[0]?.id || posProfiles[0]?.id || '');

  useEffect(() => {
    if (!posProfiles.some(p => p.id === selectedProfileId)) {
      setSelectedProfileId(activeProfiles[0]?.id || posProfiles[0]?.id || '');
    }
  }, [posProfiles, activeProfiles, selectedProfileId]);

  const currentProfile = useMemo(
    () => posProfiles.find(p => p.id === selectedProfileId) || posProfiles[0],
    [posProfiles, selectedProfileId]
  );

  const activeSession = useMemo(
    () =>
      posSessions.find(s => s.status === 'open' && (!currentProfile || s.posProfileId === currentProfile.id)) ||
      posSessions.find(s => s.status === 'open'),
    [posSessions, currentProfile]
  );

  const [itemSearch, setItemSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [resumingHeldId, setResumingHeldId] = useState<string | undefined>(undefined);
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [discountType, setDiscountType] = useState<'percent' | 'amount'>('percent');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [applyTax, setApplyTax] = useState<boolean>(false);
  const [cartNote, setCartNote] = useState('');
  const [terminalAlert, setTerminalAlert] = useState<string | null>(null);

  useEffect(() => {
    if (currentProfile) {
      setSelectedClientId(currentProfile.defaultClientId || '');
      setApplyTax(Boolean(currentProfile.applyTax));
    }
  }, [currentProfile?.id]);

  // Cashier Return Mode
  const [isReturnMode, setIsReturnMode] = useState(false);
  const [returnAgainstInvoice, setReturnAgainstInvoice] = useState<PosInvoice | null>(null);
  const [showReturnInvoicePicker, setShowReturnInvoicePicker] = useState(false);
  const [returnPickerSearch, setReturnPickerSearch] = useState('');

  // Held Orders Drawer
  const [isHeldDrawerOpen, setIsHeldDrawerOpen] = useState(false);

  // Payment Checkout Modal
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [paymentAllocations, setPaymentAllocations] = useState<Record<string, number>>({});
  const [paymentReferences, setPaymentReferences] = useState<Record<string, string>>({});
  const [checkoutNotes, setCheckoutNotes] = useState('');

  // Thermal Receipt / Action Modal
  const [receiptInvoice, setReceiptInvoice] = useState<PosInvoice | null>(null);
  const [confirmDeleteReceiptInv, setConfirmDeleteReceiptInv] = useState(false);
  const [receiptNotesInput, setReceiptNotesInput] = useState('');
  const [receiptSavedNotice, setReceiptSavedNotice] = useState(false);
  const [isModalReturnOpen, setIsModalReturnOpen] = useState(false);
  const [modalReturnQtys, setModalReturnQtys] = useState<Record<string, number>>({});
  const [modalReturnReason, setModalReturnReason] = useState('');
  const [modalReturnPmId, setModalReturnPmId] = useState('');

  // ---------------------------------------------------
  // INVOICES TAB STATE
  // ---------------------------------------------------
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState<'all' | 'paid' | 'held' | 'return'>('all');
  const [selectedInvoiceIds, setSelectedInvoiceIds] = useState<Set<string>>(new Set());

  // ---------------------------------------------------
  // SESSIONS TAB STATE
  // ---------------------------------------------------
  const [isOpenShiftModal, setIsOpenShiftModal] = useState(false);
  const [shiftProfileId, setShiftProfileId] = useState('');
  const [shiftOpeningCash, setShiftOpeningCash] = useState(1000);
  const [shiftOpeningNotes, setShiftOpeningNotes] = useState('');
  const [selectedSessionIds, setSelectedSessionIds] = useState<Set<string>>(new Set());

  const [closingSession, setClosingSession] = useState<PosSession | null>(null);
  const [countedCashInput, setCountedCashInput] = useState(0);
  const [closingNotesInput, setClosingNotesInput] = useState('');
  const [zReportSession, setZReportSession] = useState<PosSession | null>(null);
  const [confirmDeleteSession, setConfirmDeleteSession] = useState(false);

  // ---------------------------------------------------
  // PROFILES TAB STATE
  // ---------------------------------------------------
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<PosProfile | null>(null);
  const [confirmDeleteProfile, setConfirmDeleteProfile] = useState(false);
  const [profileSaveNotice, setProfileSaveNotice] = useState<string | null>(null);
  const [selectedProfileIds, setSelectedProfileIds] = useState<Set<string>>(new Set());
  const [profCode, setProfCode] = useState('');
  const [profNameAr, setProfNameAr] = useState('');
  const [profNameEn, setProfNameEn] = useState('');
  const [profBranchId, setProfBranchId] = useState('');
  const [profWarehouseId, setProfWarehouseId] = useState('');
  const [profCostCenterId, setProfCostCenterId] = useState('');
  const [profDefaultClientId, setProfDefaultClientId] = useState('');
  const [profAllowedPmIds, setProfAllowedPmIds] = useState<string[]>([]);
  const [profApplyTax, setProfApplyTax] = useState(true);
  const [profAllowDiscount, setProfAllowDiscount] = useState(true);
  const [profMaxDiscount, setProfMaxDiscount] = useState(25);
  const [profAllowNegStock, setProfAllowNegStock] = useState(false);
  const [profAutoPrint, setProfAutoPrint] = useState(true);
  const [profDefaultOpeningFloat, setProfDefaultOpeningFloat] = useState(500);
  const [profReceiptFooterNote, setProfReceiptFooterNote] = useState('');
  const [profIsActive, setProfIsActive] = useState(true);
  const [profNotes, setProfNotes] = useState('');

  // ---------------------------------------------------
  // REPORTS TAB STATE
  // ---------------------------------------------------
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // ---------------------------------------------------
  // COMPUTED DATA
  // ---------------------------------------------------
  const categories = useMemo(() => {
    const set = new Set<string>();
    inventory.forEach(item => {
      if (item.isActive !== false && item.category) set.add(item.category);
    });
    return Array.from(set);
  }, [inventory]);

  const getItemStockInProfile = (item: InventoryItem): number => {
    if (item.type === 'service') return 9999;
    const whId = currentProfile?.warehouseId;
    if (whId && item.warehouseStocks && whId in item.warehouseStocks) {
      return Number(item.warehouseStocks[whId]) || 0;
    }
    return item.stockQuantity || 0;
  };

  const filteredProducts = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return inventory.filter(item => {
      if (item.isActive === false) return false;
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        (item.barcode || '').toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [inventory, itemSearch, selectedCategory]);

  const heldOrders = useMemo(
    () => posInvoices.filter(i => i.status === 'held'),
    [posInvoices]
  );

  const allowedPaymentMethods = useMemo(() => {
    const active = paymentMethods.filter(m => m.isActive !== false);
    if (!currentProfile || !currentProfile.allowedPaymentMethodIds.length) return active;
    const allowedSet = new Set(currentProfile.allowedPaymentMethodIds);
    const filtered = active.filter(m => allowedSet.has(m.id));
    return filtered.length > 0 ? filtered : active;
  }, [paymentMethods, currentProfile]);

  const cartSummary = useMemo(() => {
    let grossSubtotal = 0;
    let itemDiscountTotal = 0;
    cart.forEach(line => {
      const lineGross = line.quantity * line.unitPrice;
      const lineDisc = lineGross * ((line.discountPercent || 0) / 100);
      grossSubtotal += lineGross;
      itemDiscountTotal += lineDisc;
    });
    const afterItemDiscount = Math.max(0, grossSubtotal - itemDiscountTotal);
    let invoiceDisc = 0;
    if (discountType === 'percent') {
      const maxPct = currentProfile?.allowDiscount === false ? 0 : currentProfile?.maxDiscountPercent ?? 100;
      const clampedPct = Math.min(Math.max(0, discountValue || 0), maxPct);
      invoiceDisc = afterItemDiscount * (clampedPct / 100);
    } else {
      invoiceDisc = Math.min(Math.max(0, discountValue || 0), afterItemDiscount);
    }
    const netSubtotal = Math.max(0, afterItemDiscount - invoiceDisc);
    const totalDiscount = Math.round((itemDiscountTotal + invoiceDisc) * 100) / 100;
    const taxRate = applyTax ? settings.taxRate || 0 : 0;
    const totalTax = Math.round(netSubtotal * (taxRate / 100) * 100) / 100;
    const grandTotal = Math.round((netSubtotal + totalTax) * 100) / 100;

    return {
      grossSubtotal: Math.round(grossSubtotal * 100) / 100,
      netSubtotal: Math.round(netSubtotal * 100) / 100,
      totalDiscount,
      taxRate,
      totalTax,
      grandTotal,
      itemsCount: cart.reduce((s, l) => s + l.quantity, 0)
    };
  }, [cart, discountType, discountValue, applyTax, settings.taxRate, currentProfile]);

  const checkoutTotals = useMemo(() => {
    const totalTendered = Object.values(paymentAllocations).reduce((s, v) => s + (Number(v) || 0), 0);
    const roundedTendered = Math.round(totalTendered * 100) / 100;
    const remaining = Math.max(0, Math.round((cartSummary.grandTotal - roundedTendered) * 100) / 100);
    const changeDue = Math.max(0, Math.round((roundedTendered - cartSummary.grandTotal) * 100) / 100);
    return { totalTendered: roundedTendered, remaining, changeDue };
  }, [paymentAllocations, cartSummary.grandTotal]);

  // ---------------------------------------------------
  // TERMINAL HANDLERS
  // ---------------------------------------------------
  const showTempAlert = (msg: string) => {
    setTerminalAlert(msg);
    setTimeout(() => setTerminalAlert(prev => (prev === msg ? null : prev)), 3200);
  };

  const getReturnedQtyForInvoice = useMemo(() => {
    const map: Record<string, Record<string, number>> = {};
    posInvoices
      .filter(r => r.status === 'return' && r.returnAgainstId)
      .forEach(ret => {
        const origId = ret.returnAgainstId!;
        if (!map[origId]) map[origId] = {};
        ret.items.forEach(it => {
          map[origId][it.productId] = (map[origId][it.productId] || 0) + Math.abs(it.quantity);
        });
      });
    return map;
  }, [posInvoices]);

  const paidInvoicesForReturn = useMemo(() => {
    const q = returnPickerSearch.trim().toLowerCase();
    return posInvoices
      .filter(inv => inv.status === 'paid' && !inv.isReturn)
      .filter(inv => {
        const retMap = getReturnedQtyForInvoice[inv.id] || {};
        return inv.items.some(it => it.quantity - (retMap[it.productId] || 0) > 0);
      })
      .filter(inv => {
        if (!q) return true;
        return (
          inv.posInvoiceNo.toLowerCase().includes(q) ||
          inv.clientName.toLowerCase().includes(q)
        );
      });
  }, [posInvoices, getReturnedQtyForInvoice, returnPickerSearch]);

  const openReceiptActionModal = (inv: PosInvoice) => {
    setConfirmDeleteReceiptInv(false);
    setReceiptNotesInput(inv.notes || '');
    setReceiptSavedNotice(false);
    setIsModalReturnOpen(false);
    setModalReturnReason('');
    const defaultPm = inv.payments[0]?.paymentMethodId || allowedPaymentMethods[0]?.id || '';
    setModalReturnPmId(defaultPm);
    const retMap = getReturnedQtyForInvoice[inv.id] || {};
    const initQtys: Record<string, number> = {};
    inv.items.forEach(it => {
      const rem = Math.max(0, it.quantity - (retMap[it.productId] || 0));
      initQtys[it.id] = rem;
    });
    setModalReturnQtys(initQtys);
    setReceiptInvoice(inv);
  };

  const addToCart = (item: InventoryItem) => {
    const stock = getItemStockInProfile(item);
    const allowNeg = currentProfile?.allowNegativeStock ?? settings.allowNegativeStock ?? false;

    setCart(prev => {
      const existing = prev.find(l => l.productId === item.id);
      const nextQty = (existing?.quantity || 0) + 1;
      if (!isReturnMode && item.type !== 'service' && !allowNeg && nextQty > stock) {
        showTempAlert(
          isAr
            ? `الرصيد المتاح للصنف "${item.name}" هو ${stock} فقط.`
            : `Only ${stock} unit(s) available for "${item.name}".`
        );
        return prev;
      }
      if (existing) {
        return prev.map(l =>
          l.productId === item.id
            ? { ...l, quantity: nextQty, availableStock: stock, imageUrl: item.imageUrl }
            : l
        );
      }
      const resolvedPrice = getItemPriceForList(item.id, 'selling') ?? item.salePrice;
      return [
        ...prev,
        {
          id: 'cl-' + Date.now().toString().slice(-6) + '-' + Math.random().toString(36).slice(2, 4),
          productId: item.id,
          sku: item.sku,
          barcode: item.barcode,
          imageUrl: item.imageUrl,
          name: item.name,
          unit: item.unit,
          quantity: 1,
          unitPrice: resolvedPrice,
          discountPercent: 0,
          availableStock: stock,
          itemType: item.type
        }
      ];
    });
  };

  const handleBarcodeEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const q = itemSearch.trim().toLowerCase();
    if (!q) return;
    const exactMatch =
      inventory.find(i => i.isActive !== false && ((i.barcode || '').toLowerCase() === q || i.sku.toLowerCase() === q)) ||
      (filteredProducts.length === 1 ? filteredProducts[0] : undefined);

    if (exactMatch) {
      addToCart(exactMatch);
      setItemSearch('');
    } else {
      showTempAlert(isAr ? 'لم يتم العثور على صنف مطابق للباركود' : 'No matching product found for scan');
    }
  };

  const updateCartQty = (lineId: string, delta: number) => {
    const allowNeg = currentProfile?.allowNegativeStock ?? settings.allowNegativeStock ?? false;
    setCart(prev =>
      prev
        .map(line => {
          if (line.id !== lineId) return line;
          const nextQty = line.quantity + delta;
          if (nextQty <= 0) return null;
          if (!isReturnMode && line.itemType !== 'service' && !allowNeg && nextQty > line.availableStock) {
            showTempAlert(
              isAr ? `الحد الأقصى المتاح: ${line.availableStock}` : `Maximum available: ${line.availableStock}`
            );
            return line;
          }
          return { ...line, quantity: nextQty };
        })
        .filter((l): l is CartLine => l !== null)
    );
  };

  const updateCartLineDiscount = (lineId: string, pct: number) => {
    const maxPct = currentProfile?.allowDiscount === false ? 0 : currentProfile?.maxDiscountPercent ?? 100;
    const clamped = Math.min(Math.max(0, Number(pct) || 0), maxPct);
    setCart(prev => prev.map(l => (l.id === lineId ? { ...l, discountPercent: clamped } : l)));
  };

  const resetCart = () => {
    setCart([]);
    setDiscountType('percent');
    setDiscountValue(0);
    setApplyTax(Boolean(currentProfile?.applyTax));
    setCartNote('');
    setResumingHeldId(undefined);
    setReturnAgainstInvoice(null);
    setSelectedClientId(currentProfile?.defaultClientId || '');
  };

  const loadReturnInvoiceIntoCart = (orig: PosInvoice) => {
    const retMap = getReturnedQtyForInvoice[orig.id] || {};
    const returnLines: CartLine[] = [];
    orig.items.forEach(it => {
      const remQty = Math.max(0, it.quantity - (retMap[it.productId] || 0));
      if (remQty <= 0) return;
      const invItem = inventory.find(p => p.id === it.productId);
      returnLines.push({
        id: 'ret-' + Date.now().toString().slice(-5) + '-' + Math.random().toString(36).slice(2, 4),
        productId: it.productId,
        sku: it.sku,
        barcode: it.barcode,
        imageUrl: invItem?.imageUrl,
        name: it.name,
        unit: it.unit,
        quantity: remQty,
        unitPrice: it.unitPrice,
        discountPercent: it.discountPercent || 0,
        availableStock: invItem ? getItemStockInProfile(invItem) : 999,
        itemType: invItem?.type || 'product'
      });
    });
    setIsReturnMode(true);
    setReturnAgainstInvoice(orig);
    setCart(returnLines);
    setSelectedClientId(orig.clientId || '');
    setDiscountType(orig.discountType || 'percent');
    setDiscountValue(orig.discountValue || 0);
    setApplyTax((orig.taxPercent || 0) > 0);
    setCartNote(isAr ? `مرتجع للفاتورة ${orig.posInvoiceNo}` : `Return against ${orig.posInvoiceNo}`);
    setShowReturnInvoicePicker(false);
  };

  const buildPosItemsPayload = (): PosInvoiceItem[] => {
    return cart.map(line => {
      const lineGross = line.quantity * line.unitPrice;
      const lineDisc = Math.round(lineGross * ((line.discountPercent || 0) / 100) * 100) / 100;
      const lineNet = Math.max(0, lineGross - lineDisc);
      const lineTax = Math.round(lineNet * (cartSummary.taxRate / 100) * 100) / 100;
      return {
        id: line.id,
        productId: line.productId,
        sku: line.sku,
        barcode: line.barcode,
        name: line.name,
        unit: line.unit,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        discountPercent: line.discountPercent,
        discountAmount: lineDisc,
        taxPercent: cartSummary.taxRate,
        taxAmount: lineTax,
        lineTotal: Math.round((lineNet + lineTax) * 100) / 100
      };
    });
  };

  const resolveCustomerInfo = () => {
    const found = clients.find(c => c.id === selectedClientId);
    if (found) {
      return {
        clientId: found.id,
        clientName: found.companyName || found.name,
        clientPhone: found.phone
      };
    }
    return {
      clientId: undefined,
      clientName: currentProfile?.defaultClientName || (isAr ? 'عميل نقدي مباشر' : 'Walk-In Customer'),
      clientPhone: undefined
    };
  };

  const handleHoldOrder = () => {
    if (cart.length === 0 || !currentProfile) return;
    const now = new Date();
    const cust = resolveCustomerInfo();
    submitPosSale(
      {
        posProfileId: currentProfile.id,
        posProfileName: isAr ? currentProfile.nameAr : currentProfile.nameEn || currentProfile.nameAr,
        sessionId: activeSession?.id,
        sessionNo: activeSession?.sessionNo,
        warehouseId: currentProfile.warehouseId,
        warehouseName: currentProfile.warehouseName,
        branchId: currentProfile.branchId,
        branchName: currentProfile.branchName,
        cashierId: currentUser?.id,
        cashierName: currentUser?.name || 'Cashier',
        clientId: cust.clientId,
        clientName: cust.clientName,
        clientPhone: cust.clientPhone,
        postingDate: now.toISOString().split('T')[0],
        postingTime: now.toTimeString().slice(0, 5),
        items: buildPosItemsPayload(),
        subtotal: cartSummary.netSubtotal,
        discountType,
        discountValue,
        totalDiscount: cartSummary.totalDiscount,
        taxPercent: cartSummary.taxRate,
        totalTax: cartSummary.totalTax,
        grandTotal: cartSummary.grandTotal,
        payments: [],
        paidAmount: 0,
        changeDue: 0,
        status: 'held',
        notes: cartNote || undefined
      },
      { replaceHeldId: resumingHeldId }
    );
    resetCart();
    showTempAlert(isAr ? 'تم تعليق الفاتورة في قائمة الانتظار' : 'Order parked to held invoices');
  };

  const handleResumeHeld = (held: PosInvoice) => {
    const loadedCart: CartLine[] = held.items.map(it => {
      const inv = inventory.find(p => p.id === it.productId);
      const stock = inv ? getItemStockInProfile(inv) : 999;
      return {
        id: it.id,
        productId: it.productId,
        sku: it.sku,
        barcode: it.barcode,
        name: it.name,
        unit: it.unit,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        discountPercent: it.discountPercent,
        availableStock: stock,
        itemType: inv?.type || 'product'
      };
    });
    setCart(loadedCart);
    setSelectedClientId(held.clientId || '');
    setDiscountType(held.discountType || 'percent');
    setDiscountValue(held.discountValue || 0);
    setApplyTax((held.taxPercent || 0) > 0);
    setCartNote(held.notes || '');
    setResumingHeldId(held.id);
    setIsHeldDrawerOpen(false);
    setActiveSubTab('terminal');
  };

  const openCheckoutModal = () => {
    if (cart.length === 0) return;
    if (!activeSession) {
      setShiftProfileId(currentProfile?.id || '');
      setShiftOpeningCash(currentProfile?.defaultOpeningFloat ?? 500);
      setIsOpenShiftModal(true);
      showTempAlert(isAr ? 'يرجى فتح وردية كاشير أولاً لإتمام البيع' : 'Please open a POS session first');
      return;
    }
    const primaryPm = allowedPaymentMethods.find(m => m.type === 'cash') || allowedPaymentMethods[0];
    const initial: Record<string, number> = {};
    if (primaryPm) {
      initial[primaryPm.id] = cartSummary.grandTotal;
    }
    setPaymentAllocations(initial);
    setPaymentReferences({});
    setCheckoutNotes(cartNote);
    setIsCheckoutOpen(true);
  };

  const handleConfirmCheckout = () => {
    if (!currentProfile || cart.length === 0 || checkoutTotals.remaining > 0.01) return;
    const now = new Date();
    const cust = resolveCustomerInfo();

    const paymentsPayload: PosPaymentSplit[] = allowedPaymentMethods
      .filter(pm => (paymentAllocations[pm.id] || 0) > 0)
      .map(pm => ({
        paymentMethodId: pm.id,
        paymentMethodName: isAr ? pm.nameAr : pm.nameEn || pm.nameAr,
        modeCode: pm.code,
        amount: Math.round((paymentAllocations[pm.id] || 0) * 100) / 100,
        reference: paymentReferences[pm.id] || undefined
      }));

    const created = submitPosSale(
      {
        posProfileId: currentProfile.id,
        posProfileName: isAr ? currentProfile.nameAr : currentProfile.nameEn || currentProfile.nameAr,
        sessionId: activeSession?.id,
        sessionNo: activeSession?.sessionNo,
        warehouseId: currentProfile.warehouseId,
        warehouseName: currentProfile.warehouseName,
        branchId: currentProfile.branchId,
        branchName: currentProfile.branchName,
        cashierId: currentUser?.id,
        cashierName: currentUser?.name || 'Cashier',
        clientId: cust.clientId,
        clientName: cust.clientName,
        clientPhone: cust.clientPhone,
        postingDate: now.toISOString().split('T')[0],
        postingTime: now.toTimeString().slice(0, 5),
        items: buildPosItemsPayload(),
        subtotal: cartSummary.netSubtotal,
        discountType,
        discountValue,
        totalDiscount: cartSummary.totalDiscount,
        taxPercent: cartSummary.taxRate,
        totalTax: cartSummary.totalTax,
        grandTotal: cartSummary.grandTotal,
        payments: paymentsPayload,
        paidAmount: checkoutTotals.totalTendered,
        changeDue: isReturnMode ? 0 : checkoutTotals.changeDue,
        status: isReturnMode ? 'return' : 'paid',
        isReturn: isReturnMode || undefined,
        returnAgainstId: isReturnMode ? returnAgainstInvoice?.id : undefined,
        returnAgainstNo: isReturnMode ? returnAgainstInvoice?.posInvoiceNo : undefined,
        notes:
          checkoutNotes ||
          (isReturnMode
            ? isAr
              ? 'مرتجع كاشير مباشر'
              : 'Cashier POS Return'
            : undefined)
      },
      { replaceHeldId: resumingHeldId }
    );

    const wasReturn = isReturnMode;
    setIsCheckoutOpen(false);
    setIsReturnMode(false);
    resetCart();
    if (isModuleEnabledForCompany('zatca')) {
      const compId = created.companyId || activeCompany.id || 'comp-1';
      const cfg = getZatcaConfigForCompany(compId);
      if (cfg.autoSubmitOnInvoicePost) {
        void submitInvoiceToZatca('pos_invoice', created.id, {
          simulateOffline: !cfg.hasProductionCsid && !cfg.hasComplianceCsid
        });
      }
    }
    if (currentProfile.autoPrintReceipt || wasReturn) {
      openReceiptActionModal(created);
    } else {
      showTempAlert(
        isAr ? `تم إصدار الفاتورة ${created.posInvoiceNo} بنجاح` : `Invoice ${created.posInvoiceNo} completed`
      );
    }
  };

  // ---------------------------------------------------
  // INVOICES TAB FILTERING & EXPORT
  // ---------------------------------------------------
  const filteredPosInvoices = useMemo(() => {
    const q = invoiceSearch.trim().toLowerCase();
    return posInvoices.filter(inv => {
      if (invoiceStatusFilter !== 'all' && inv.status !== invoiceStatusFilter) return false;
      if (!q) return true;
      return (
        inv.posInvoiceNo.toLowerCase().includes(q) ||
        inv.clientName.toLowerCase().includes(q) ||
        inv.cashierName.toLowerCase().includes(q) ||
        inv.posProfileName.toLowerCase().includes(q)
      );
    });
  }, [posInvoices, invoiceSearch, invoiceStatusFilter]);

  const invoiceExportCols: ExportColumn[] = [
    { header: isAr ? 'رقم الفاتورة' : 'POS Invoice #', key: 'posInvoiceNo' },
    { header: isAr ? 'التاريخ' : 'Date', key: 'postingDate' },
    { header: isAr ? 'نقطة البيع' : 'POS Profile', key: 'posProfileName' },
    { header: isAr ? 'الكاشير' : 'Cashier', key: 'cashierName' },
    { header: isAr ? 'العميل' : 'Customer', key: 'clientName' },
    { header: isAr ? 'الإجمالي' : 'Grand Total', key: 'grandTotal' },
    { header: isAr ? 'الحالة' : 'Status', key: 'statusLabel' }
  ];

  const getStatusLabel = (s: PosInvoice['status']) => {
    if (s === 'paid') return isAr ? 'مدفوعة' : 'Paid';
    if (s === 'held') return isAr ? 'معلقة' : 'Held';
    if (s === 'return') return isAr ? 'مرتجع' : 'Return';
    return isAr ? 'ملغاة' : 'Voided';
  };

  const handleExportInvoicesExcel = () => {
    const recs = getExportRecords(filteredPosInvoices, selectedInvoiceIds);
    exportToExcel({
      fileName: `POS-Invoices-${new Date().toISOString().split('T')[0]}`,
      sheetName: 'POS Invoices',
      columns: invoiceExportCols,
      rows: recs.map(r => ({ ...r, statusLabel: getStatusLabel(r.status) })),
      isAr
    });
  };

  const handleExportInvoicesPdf = () => {
    const recs = getExportRecords(filteredPosInvoices, selectedInvoiceIds);
    triggerPdfExport({
      title: isAr ? 'سجل فواتير نقاط البيع' : 'POS Invoices Register',
      subtitle: `${recs.length} ${isAr ? 'سجل' : 'records'}`,
      companyName: settings.name,
      companyNameEn: settings.nameEn,
      taxNumber: settings.taxNumber,
      isAr,
      columns: invoiceExportCols,
      rows: recs.map(r => ({
        ...r,
        grandTotal: formatCurrency(r.grandTotal),
        statusLabel: getStatusLabel(r.status)
      }))
    });
  };

  const sessionExportCols: ExportColumn[] = [
    { header: isAr ? 'رقم الوردية' : 'Shift #', key: 'sessionNo' },
    { header: isAr ? 'نقطة البيع' : 'POS Profile', key: 'posProfileName' },
    { header: isAr ? 'الكاشير' : 'Cashier', key: 'cashierName' },
    { header: isAr ? 'الافتتاح' : 'Opened', key: 'openingDate' },
    { header: isAr ? 'عهدة البداية' : 'Opening Float', key: 'openingCash' },
    { header: isAr ? 'صافي المبيعات' : 'Net Sales', key: 'netSales' },
    { header: isAr ? 'النقد المتوقع' : 'Expected Cash', key: 'expectedCash' },
    { header: isAr ? 'الحالة' : 'Status', key: 'statusLabel' }
  ];

  const handleExportSessionsExcel = () => {
    const recs = getExportRecords(posSessions, selectedSessionIds);
    exportToExcel({
      fileName: `POS-Shifts-${new Date().toISOString().split('T')[0]}`,
      sheetName: 'POS Shifts',
      columns: sessionExportCols,
      rows: recs.map(s => ({
        ...s,
        statusLabel: s.status === 'open' ? (isAr ? 'مفتوحة' : 'Open') : isAr ? 'مغلقة' : 'Closed'
      })),
      isAr
    });
  };

  const handleExportSessionsPdf = () => {
    const recs = getExportRecords(posSessions, selectedSessionIds);
    triggerPdfExport({
      title: isAr ? 'سجل ورديات نقاط البيع' : 'POS Shifts Register',
      subtitle: `${recs.length} ${isAr ? 'وردية' : 'shifts'}`,
      companyName: settings.name,
      companyNameEn: settings.nameEn,
      taxNumber: settings.taxNumber,
      isAr,
      columns: sessionExportCols,
      rows: recs.map(s => ({
        ...s,
        openingCash: formatCurrency(s.openingCash),
        netSales: formatCurrency(s.netSales),
        expectedCash: formatCurrency(s.expectedCash),
        statusLabel: s.status === 'open' ? (isAr ? 'مفتوحة' : 'Open') : isAr ? 'مغلقة' : 'Closed'
      }))
    });
  };

  const profileExportCols: ExportColumn[] = [
    { header: isAr ? 'الكود' : 'Code', key: 'code' },
    { header: isAr ? 'اسم نقطة البيع' : 'Profile Name', key: 'profileName' },
    { header: isAr ? 'المستودع' : 'Warehouse', key: 'warehouseName' },
    { header: isAr ? 'مركز التكلفة' : 'Cost Center', key: 'costCenterName' },
    { header: isAr ? 'الحالة' : 'Status', key: 'statusLabel' }
  ];

  const handleExportProfilesExcel = () => {
    const recs = getExportRecords(posProfiles, selectedProfileIds);
    exportToExcel({
      fileName: `POS-Profiles-${new Date().toISOString().split('T')[0]}`,
      sheetName: 'POS Profiles',
      columns: profileExportCols,
      rows: recs.map(p => ({
        code: p.code,
        profileName: isAr ? p.nameAr : p.nameEn || p.nameAr,
        warehouseName: p.warehouseName,
        costCenterName: p.costCenterName || '—',
        statusLabel: p.isActive ? (isAr ? 'نشط' : 'Active') : isAr ? 'معطل' : 'Inactive'
      })),
      isAr
    });
  };

  const handleExportProfilesPdf = () => {
    const recs = getExportRecords(posProfiles, selectedProfileIds);
    triggerPdfExport({
      title: isAr ? 'ملفات نقاط البيع' : 'POS Profiles Setup',
      subtitle: `${recs.length} ${isAr ? 'ملف' : 'profiles'}`,
      companyName: settings.name,
      companyNameEn: settings.nameEn,
      taxNumber: settings.taxNumber,
      isAr,
      columns: profileExportCols,
      rows: recs.map(p => ({
        code: p.code,
        profileName: isAr ? p.nameAr : p.nameEn || p.nameAr,
        warehouseName: p.warehouseName,
        costCenterName: p.costCenterName || '—',
        statusLabel: p.isActive ? (isAr ? 'نشط' : 'Active') : isAr ? 'معطل' : 'Inactive'
      }))
    });
  };

  // ---------------------------------------------------
  // PROFILE MODAL HANDLERS
  // ---------------------------------------------------
  const openNewProfileModal = () => {
    setEditingProfile(null);
    setConfirmDeleteProfile(false);
    setProfileSaveNotice(null);
    setProfCode(`POS-${String(posProfiles.length + 1).padStart(2, '0')}`);
    setProfNameAr('');
    setProfNameEn('');
    setProfBranchId(branches[0]?.id || '');
    setProfWarehouseId(warehouses.find(w => w.isDefault)?.id || warehouses[0]?.id || '');
    setProfCostCenterId(costCenters.find(cc => !cc.isGroup)?.id || '');
    setProfDefaultClientId('');
    setProfAllowedPmIds(paymentMethods.filter(m => m.isActive).map(m => m.id));
    setProfApplyTax(false);
    setProfAllowDiscount(true);
    setProfMaxDiscount(20);
    setProfAllowNegStock(false);
    setProfAutoPrint(true);
    setProfDefaultOpeningFloat(500);
    setProfReceiptFooterNote('');
    setProfIsActive(true);
    setProfNotes('');
    setIsProfileModalOpen(true);
  };

  const openEditProfileModal = (prof: PosProfile) => {
    setEditingProfile(prof);
    setConfirmDeleteProfile(false);
    setProfileSaveNotice(null);
    setProfCode(prof.code);
    setProfNameAr(prof.nameAr);
    setProfNameEn(prof.nameEn || '');
    setProfBranchId(prof.branchId || '');
    setProfWarehouseId(prof.warehouseId);
    setProfCostCenterId(prof.costCenterId || '');
    setProfDefaultClientId(prof.defaultClientId || '');
    setProfAllowedPmIds(prof.allowedPaymentMethodIds || []);
    setProfApplyTax(prof.applyTax);
    setProfAllowDiscount(prof.allowDiscount);
    setProfMaxDiscount(prof.maxDiscountPercent);
    setProfAllowNegStock(prof.allowNegativeStock);
    setProfAutoPrint(prof.autoPrintReceipt);
    setProfDefaultOpeningFloat(prof.defaultOpeningFloat ?? 500);
    setProfReceiptFooterNote(prof.receiptFooterNote || '');
    setProfIsActive(prof.isActive);
    setProfNotes(prof.notes || '');
    setIsProfileModalOpen(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profNameAr.trim() || !profWarehouseId) return;
    const whObj = warehouses.find(w => w.id === profWarehouseId);
    const brObj = branches.find(b => b.id === profBranchId);
    const ccObj = costCenters.find(c => c.id === profCostCenterId);
    const clObj = clients.find(c => c.id === profDefaultClientId);

    const payload: Omit<PosProfile, 'id' | 'createdAt'> = {
      code: profCode.trim() || `POS-${Date.now().toString().slice(-3)}`,
      nameAr: profNameAr.trim(),
      nameEn: profNameEn.trim() || undefined,
      branchId: brObj?.id,
      branchName: brObj ? (isAr ? brObj.nameAr : brObj.nameEn) : undefined,
      warehouseId: profWarehouseId,
      warehouseName: whObj?.name || '',
      costCenterId: ccObj?.id,
      costCenterName: ccObj ? (isAr ? ccObj.nameAr : ccObj.nameEn) : undefined,
      defaultClientId: clObj?.id,
      defaultClientName: clObj ? clObj.companyName || clObj.name : isAr ? 'عميل نقدي مباشر' : 'Walk-In Customer',
      allowedPaymentMethodIds: profAllowedPmIds,
      applyTax: profApplyTax,
      allowDiscount: profAllowDiscount,
      maxDiscountPercent: Math.min(100, Math.max(0, Number(profMaxDiscount) || 0)),
      allowNegativeStock: profAllowNegStock,
      autoPrintReceipt: profAutoPrint,
      defaultOpeningFloat: Math.max(0, Number(profDefaultOpeningFloat) || 0),
      receiptFooterNote: profReceiptFooterNote.trim() || undefined,
      isActive: profIsActive,
      notes: profNotes.trim() || undefined
    };

    if (editingProfile) {
      updatePosProfile(editingProfile.id, payload);
      setEditingProfile({ ...editingProfile, ...payload });
      setProfileSaveNotice(isAr ? 'تم حفظ تعديلات ملف نقطة البيع بنجاح' : 'POS profile saved successfully');
    } else {
      const created = addPosProfile(payload);
      setEditingProfile(created);
      setProfCode(created.code);
      setSelectedProfileId(created.id);
      setProfileSaveNotice(isAr ? 'تم إنشاء وحفظ ملف نقطة البيع بنجاح' : 'POS profile created successfully');
    }
  };

  // ---------------------------------------------------
  // REPORTS COMPUTED DATA
  // ---------------------------------------------------
  const reportsData = useMemo(() => {
    const valid = posInvoices.filter(
      inv => inv.status !== 'held' && inv.status !== 'voided' && isDateInRange(inv.postingDate, dateFrom, dateTo)
    );
    const salesInvoices = valid.filter(i => i.status === 'paid');
    const returnInvoices = valid.filter(i => i.status === 'return');

    const grossSales = salesInvoices.reduce((s, i) => s + i.grandTotal, 0);
    const totalReturns = returnInvoices.reduce((s, i) => s + Math.abs(i.grandTotal), 0);
    const netSales = grossSales - totalReturns;
    const totalTax = valid.reduce((s, i) => s + i.totalTax, 0);
    const avgBasket = salesInvoices.length > 0 ? grossSales / salesInvoices.length : 0;

    // By Payment Method
    const byPayment: Record<string, { name: string; count: number; amount: number }> = {};
    salesInvoices.forEach(inv => {
      inv.payments.forEach(pm => {
        const key = pm.paymentMethodId;
        const isCash = pm.modeCode === 'cash';
        const netAmt = isCash ? Math.max(0, pm.amount - (inv.changeDue || 0)) : pm.amount;
        if (!byPayment[key]) {
          byPayment[key] = { name: pm.paymentMethodName, count: 0, amount: 0 };
        }
        byPayment[key].count += 1;
        byPayment[key].amount += netAmt;
      });
    });

    // Top Items
    const byItem: Record<string, { sku: string; name: string; qty: number; revenue: number }> = {};
    salesInvoices.forEach(inv => {
      inv.items.forEach(line => {
        if (!byItem[line.productId]) {
          byItem[line.productId] = { sku: line.sku || '-', name: line.name, qty: 0, revenue: 0 };
        }
        byItem[line.productId].qty += line.quantity;
        byItem[line.productId].revenue += line.lineTotal;
      });
    });

    // By Profile
    const byProfile: Record<string, { name: string; count: number; net: number }> = {};
    valid.forEach(inv => {
      if (!byProfile[inv.posProfileId]) {
        byProfile[inv.posProfileId] = { name: inv.posProfileName, count: 0, net: 0 };
      }
      if (inv.status === 'paid') byProfile[inv.posProfileId].count += 1;
      byProfile[inv.posProfileId].net += inv.grandTotal;
    });

    return {
      salesCount: salesInvoices.length,
      returnsCount: returnInvoices.length,
      grossSales,
      totalReturns,
      netSales,
      totalTax,
      avgBasket,
      paymentRows: Object.values(byPayment).sort((a, b) => b.amount - a.amount),
      topItems: Object.values(byItem).sort((a, b) => b.revenue - a.revenue).slice(0, 10),
      profileRows: Object.values(byProfile).sort((a, b) => b.net - a.net)
    };
  }, [posInvoices, dateFrom, dateTo]);

  const tabs: { id: typeof activeSubTab; labelAr: string; labelEn: string; icon: React.ElementType }[] = [
    { id: 'terminal', labelAr: 'نقطة البيع (الكاشير)', labelEn: 'POS Terminal', icon: ScanBarcode },
    { id: 'invoices', labelAr: 'الفواتير والمرتجعات', labelEn: 'POS Invoices & Returns', icon: Receipt },
    { id: 'sessions', labelAr: 'الورديات والإغلاق', labelEn: 'Shifts & Closing', icon: Clock },
    ...(canAccessPosSettings ? [{ id: 'profiles' as const, labelAr: 'ملفات نقاط البيع', labelEn: 'POS Profiles', icon: Sliders }] : []),
    ...(canViewPosReports ? [{ id: 'reports' as const, labelAr: 'تقارير نقاط البيع', labelEn: 'POS Reports', icon: BarChart3 }] : [])
  ];

  return (
    <div className="space-y-4">
      {/* Header & Sub-Tabs Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <Store className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
              {isAr ? 'نقاط البيع الفورية' : 'Point of Sale (POS)'}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {isAr
                ? 'كاشير متعدد طرق الدفع · ربط آلي بالمخزون والمبيعات والخزينة · إدارة الورديات'
                : 'Multi-payment cashier · Live stock & accounting sync · Shift management'}
            </p>
          </div>
        </div>
      </div>

      <ModuleSubTabsBar
        activeId={activeSubTab}
        onSelect={setActiveSubTab}
        items={tabs.map(t => ({
          id: t.id,
          label: isAr ? t.labelAr : t.labelEn,
          icon: t.icon
        }))}
      />

      {/* ================================================================ */}
      {/* TAB 1: POS TERMINAL (شاشة الكاشير)                              */}
      {/* ================================================================ */}
      {activeSubTab === 'terminal' && posProfiles.length === 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-3 no-print">
          <Store className="w-9 h-9 mx-auto text-slate-300 dark:text-slate-600" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {allPosProfiles.some(p => (p.companyId || 'comp-1') === activeCompany.id)
                ? isAr
                  ? 'لا توجد نقاط بيع مصرح بها لحسابك في هذه الشركة'
                  : 'No Authorized POS Profiles in this Company'
                : isAr
                ? 'لا توجد نقاط بيع مسجلة لهذه الشركة'
                : 'No POS Profiles Registered for this Company'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {allPosProfiles.some(p => (p.companyId || 'comp-1') === activeCompany.id)
                ? isAr
                  ? 'يرجى التواصل مع مدير النظام لمنحك صلاحية نقطة بيع أو فرع في هذه الشركة من شاشة المستخدمين.'
                  : 'Please contact an administrator to assign you an authorized POS profile or branch.'
                : isAr
                ? 'يمكنك إضافة ملف نقطة بيع جديد من تبويب إعدادات نقاط البيع إذا كانت هذه الشركة تعمل بنظام نقاط البيع.'
                : 'Create a POS Profile from the POS Profiles tab if this company uses POS.'}
            </p>
          </div>
          {!allPosProfiles.some(p => (p.companyId || 'comp-1') === activeCompany.id) &&
            canAccessPosSettings && (
              <button
                type="button"
                onClick={() => setActiveSubTab('profiles')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAr ? 'إعداد نقطة بيع للشركة' : 'Create POS Profile'}</span>
              </button>
            )}
        </div>
      )}

      {activeSubTab === 'terminal' && posProfiles.length > 0 && (
        <div className="space-y-3 no-print">
          {/* Operational Session Strip */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {/* Profile Selector */}
              <div className="flex items-center gap-2 min-w-[230px]">
                <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {isAr ? 'نقطة البيع:' : 'POS Profile:'}
                </label>
                <div className="flex-1 min-w-[185px]">
                  <SelectOrAdd
                    entityType="pos_profile"
                    compact
                    required
                    value={selectedProfileId}
                    onChange={setSelectedProfileId}
                    options={posProfiles.map(prof => ({
                      value: prof.id,
                      label: isAr ? prof.nameAr : prof.nameEn || prof.nameAr,
                      sublabel: prof.code
                    }))}
                  />
                </div>
              </div>

              {/* Warehouse & Cashier Info (unboxed metadata) */}
              {currentProfile && (
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{currentProfile.warehouseName}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isAr ? 'الكاشير:' : 'Cashier:'}{' '}
                    <strong className="text-slate-700 dark:text-slate-200">{currentUser?.name}</strong>
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeSession ? (
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums whitespace-nowrap">
                    <Unlock className="w-3.5 h-3.5" />
                    <span>
                      {isAr ? `وردية مفتوحة: ${activeSession.sessionNo}` : `Open Shift: ${activeSession.sessionNo}`}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setClosingSession(activeSession);
                      setCountedCashInput(activeSession.expectedCash);
                      setClosingNotesInput('');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-slate-700 dark:text-slate-200 hover:text-rose-700 dark:hover:text-rose-300 border border-slate-200 dark:border-slate-700 text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إغلاق الوردية' : 'Close Shift'}</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setShiftProfileId(currentProfile?.id || '');
                    setShiftOpeningCash(currentProfile?.defaultOpeningFloat ?? 500);
                    setIsOpenShiftModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>{isAr ? 'فتح وردية كاشير' : 'Open POS Shift'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setIsReturnMode(prev => !prev);
                  resetCart();
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap border ${
                  isReturnMode
                    ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                    : 'bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isReturnMode ? (isAr ? 'إلغاء المرتجع' : 'Exit Return') : isAr ? 'مرتجع' : 'Return'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsHeldDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums"
              >
                <PauseCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>
                  {isAr ? `الفواتير المعلقة (${heldOrders.length})` : `Held Orders (${heldOrders.length})`}
                </span>
              </button>
            </div>
          </div>

          {isReturnMode && (
            <div className="px-4 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 font-semibold shrink-0">
                <RotateCcw className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>
                  {isAr ? 'مرتجع كاشير — ربط بفاتورة (اختياري):' : 'POS Return — Link Invoice (Optional):'}
                </span>
              </div>
              <div className="flex-1 min-w-[240px] max-w-md">
                <SelectOrAdd
                  entityType="searchable"
                  compact
                  value={returnAgainstInvoice?.id || ''}
                  onChange={chosenId => {
                    if (!chosenId) {
                      setReturnAgainstInvoice(null);
                      return;
                    }
                    const found = posInvoices.find(i => i.id === chosenId);
                    if (found) loadReturnInvoiceIntoCart(found);
                  }}
                  allowAllOption={{
                    value: '',
                    label: isAr ? '— مرتجع مستقل بدون ربط بفاتورة محددة —' : '— Standalone Return (No Reference Invoice) —'
                  }}
                  placeholder={isAr ? 'ابحث برقم الفاتورة أو العميل...' : 'Search receipt # or customer...'}
                  options={paidInvoicesForReturn.map(orig => ({
                    value: orig.id,
                    label: `${orig.posInvoiceNo} — ${orig.clientName} (${orig.postingDate}) · ${formatCurrency(orig.grandTotal)}`
                  }))}
                />
              </div>
            </div>
          )}

          {terminalAlert && (
            <div className="px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs font-semibold flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{terminalAlert}</span>
              </div>
              <button type="button" onClick={() => setTerminalAlert(null)} className="p-0.5 hover:opacity-70">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Split Cashier Grid: Catalog (7 cols) + Cart & Payment (5 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* LEFT/START: Products Catalog */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
              {/* Search & Barcode Scanner */}
              <div className="relative">
                <ScanBarcode
                  className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-indigo-500 ${
                    isAr ? 'right-3' : 'left-3'
                  }`}
                />
                <input
                  type="text"
                  value={itemSearch}
                  onChange={e => setItemSearch(e.target.value)}
                  onKeyDown={handleBarcodeEnter}
                  placeholder={
                    isAr
                      ? 'امسح الباركود أو ابحث باسم الصنف أو الكود ثم اضغط Enter للإضافة...'
                      : 'Scan barcode or search item name / SKU and press Enter...'
                  }
                  className={`w-full py-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-indigo-500 rounded-xl text-slate-900 dark:text-white focus:outline-hidden ${
                    isAr ? 'pr-9 pl-8' : 'pl-9 pr-8'
                  }`}
                />
                {itemSearch && (
                  <button
                    type="button"
                    onClick={() => setItemSearch('')}
                    className={`absolute top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 ${
                      isAr ? 'left-2.5' : 'right-2.5'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Category Filter Strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    selectedCategory === 'all'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {isAr ? 'جميع الأصناف' : 'All Items'}
                </button>
                {categories.map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      selectedCategory === cat
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Items Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[540px] overflow-y-auto pe-0.5">
                {filteredProducts.map(item => {
                  const stock = getItemStockInProfile(item);
                  const inCart = cart.find(l => l.productId === item.id);
                  const allowNeg = currentProfile?.allowNegativeStock ?? settings.allowNegativeStock ?? false;
                  const outOfStock = !isReturnMode && item.type !== 'service' && stock <= 0 && !allowNeg;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={outOfStock}
                      onClick={() => addToCart(item)}
                      className={`group text-start p-3 rounded-xl border transition-all flex flex-col justify-between gap-2 ${
                        inCart
                          ? isReturnMode
                            ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-400 dark:border-rose-700'
                            : 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-400 dark:border-indigo-700'
                          : outOfStock
                          ? 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 opacity-50 cursor-not-allowed'
                          : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-indigo-400 hover:bg-white dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="space-y-1.5">
                        {item.imageUrl && (
                          <div className="w-full h-20 rounded-lg overflow-hidden bg-white border border-slate-200/80 dark:border-slate-700">
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="flex items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="font-mono truncate">{item.sku}</span>
                          {inCart && (
                            <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 tabular-nums shrink-0">
                              ×{inCart.quantity}
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                          {item.name}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between gap-1">
                        <span className="text-xs font-black text-indigo-600 dark:text-indigo-400 font-mono tabular-nums">
                          {formatCurrency(item.salePrice)}
                        </span>
                        <span
                          className={`text-[11px] font-semibold tabular-nums ${
                            item.type === 'service'
                              ? 'text-slate-500 dark:text-slate-400'
                              : stock <= 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : stock <= item.minStockAlert
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {item.type === 'service'
                            ? isAr ? 'خدمة' : 'Service'
                            : isAr ? `متوفر ${stock}` : `${stock} in stock`}
                        </span>
                      </div>
                    </button>
                  );
                })}

                {filteredProducts.length === 0 && (
                  <div className="col-span-full py-12 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
                    <Package className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-700" />
                    <p>{isAr ? 'لا توجد أصناف مطابقة لبحثك' : 'No matching items found'}</p>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT/END: Cart & Billing Panel */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col gap-3">
              {/* Customer Row */}
              <div>
                <PartySearchSelect
                  type="client"
                  compact
                  className="w-full"
                  selectedId={selectedClientId}
                  onSelect={party => setSelectedClientId(party.id)}
                  placeholder={currentProfile?.defaultClientName || (isAr ? 'عميل نقدي مباشر (Walk-In)' : 'Walk-In Customer')}
                />
              </div>

              {resumingHeldId && (
                <div className="px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] font-semibold text-amber-700 dark:text-amber-300 flex items-center justify-between">
                  <span>{isAr ? 'استكمال فاتورة معلقة' : 'Resuming Held Order'}</span>
                  <button type="button" onClick={resetCart} className="underline">
                    {isAr ? 'إلغاء' : 'Reset'}
                  </button>
                </div>
              )}

              {/* Cart Items List */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 max-h-[290px] overflow-y-auto">
                {cart.length === 0 ? (
                  <div className="py-12 px-4 text-center text-xs text-slate-400 space-y-1.5">
                    <ScanBarcode className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-700" />
                    <p className="font-semibold text-slate-500 dark:text-slate-400">
                      {isAr ? 'السلة فارغة حالياً' : 'Cart is empty'}
                    </p>
                    <p className="text-[11px]">
                      {isAr ? 'اضغط على أي صنف أو امسح الباركود لبدء الفاتورة' : 'Click any item or scan a barcode to start billing'}
                    </p>
                  </div>
                ) : (
                  cart.map(line => {
                    const lineGross = line.quantity * line.unitPrice;
                    const lineNet = lineGross * (1 - (line.discountPercent || 0) / 100);
                    return (
                      <div key={line.id} className="p-2.5 space-y-2 hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {line.imageUrl && (
                              <img
                                src={line.imageUrl}
                                alt={line.name}
                                className="w-8 h-8 rounded-md object-cover border border-slate-200 dark:border-slate-700 bg-white shrink-0"
                              />
                            )}
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{line.name}</div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                                {formatCurrency(line.unitPrice)} / {line.unit || (isAr ? 'وحدة' : 'Unit')}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setCart(prev => prev.filter(l => l.id !== line.id))}
                            className="p-1 text-slate-400 hover:text-rose-600 transition-colors shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <div className="inline-flex items-center border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
                            <button
                              type="button"
                              onClick={() => updateCartQty(line.id, -1)}
                              className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-s-lg"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                              {line.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(line.id, 1)}
                              className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-e-lg"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          {currentProfile?.allowDiscount !== false && (
                            <div className="flex items-center gap-1">
                              <span className="text-[10px] text-slate-400">{isAr ? 'خصم%' : 'Disc%'}</span>
                              <NumericInput
                                min={0}
                                max={currentProfile?.maxDiscountPercent ?? 100}
                                allowBlank
                                value={line.discountPercent || ''}
                                onChange={val => updateCartLineDiscount(line.id, val)}
                                placeholder="0"
                                className="w-12 px-1.5 py-1 text-[11px] font-mono tabular-nums text-center bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
                              />
                            </div>
                          )}

                          <span className="text-xs font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                            {formatCurrency(lineNet)}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Invoice Discount & Tax Controls */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                {currentProfile?.allowDiscount !== false && (
                  <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-lg px-2 py-1">
                    <div className="inline-flex rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setDiscountType('percent')}
                        className={`px-2 py-1 text-[11px] font-bold rounded transition-colors whitespace-nowrap ${
                          discountType === 'percent'
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        %
                      </button>
                      <button
                        type="button"
                        onClick={() => setDiscountType('amount')}
                        className={`px-2 py-1 text-[11px] font-bold rounded transition-colors whitespace-nowrap ${
                          discountType === 'amount'
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {settings.currencySymbol}
                      </button>
                    </div>
                    <NumericInput
                      min={0}
                      max={discountType === 'percent' ? (currentProfile?.maxDiscountPercent ?? 100) : undefined}
                      allowBlank
                      value={discountValue || ''}
                      onChange={setDiscountValue}
                      placeholder={isAr ? 'الخصم' : 'Disc'}
                      className="w-full min-w-[44px] text-end font-mono tabular-nums text-xs bg-transparent text-slate-900 dark:text-white focus:outline-hidden"
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setApplyTax(prev => !prev)}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                    applyTax
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {applyTax
                    ? isAr
                      ? `الضريبة مفعلة (${settings.taxRate}%)`
                      : `VAT Included (${settings.taxRate}%)`
                    : isAr
                    ? 'بدون ضريبة (0%)'
                    : 'Tax Exempt (0%)'}
                </button>
              </div>

              {/* Financial Summary */}
              <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-500 dark:text-slate-400">
                  <span>{isAr ? `الإجمالي الفرعي (${cartSummary.itemsCount} قطعة)` : `Subtotal (${cartSummary.itemsCount} items)`}</span>
                  <span className="font-mono tabular-nums">{formatCurrency(cartSummary.netSubtotal)}</span>
                </div>
                {cartSummary.totalDiscount > 0 && (
                  <div className="flex justify-between text-amber-600 dark:text-amber-400">
                    <span>{isAr ? 'إجمالي الخصم' : 'Total Discount'}</span>
                    <span className="font-mono tabular-nums">-{formatCurrency(cartSummary.totalDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-500 dark:text-slate-400">
                  <span>{isAr ? `ضريبة القيمة المضافة (${cartSummary.taxRate}%)` : `VAT (${cartSummary.taxRate}%)`}</span>
                  <span className="font-mono tabular-nums">{formatCurrency(cartSummary.totalTax)}</span>
                </div>
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center text-sm font-black text-slate-900 dark:text-white">
                  <span>{isReturnMode ? (isAr ? 'قيمة المرتجع للعميل' : 'Refund Due to Customer') : isAr ? 'المبلغ المستحق للدفع' : 'Grand Total'}</span>
                  <span className={`font-mono tabular-nums text-base ${isReturnMode ? 'text-rose-600 dark:text-rose-400' : 'text-indigo-600 dark:text-indigo-400'}`}>
                    {isReturnMode ? `-${formatCurrency(cartSummary.grandTotal)}` : formatCurrency(cartSummary.grandTotal)}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-12 gap-2">
                {!isReturnMode && (
                  <button
                    type="button"
                    disabled={cart.length === 0}
                    onClick={handleHoldOrder}
                    className="col-span-4 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-bold disabled:opacity-40 transition-colors whitespace-nowrap"
                  >
                    <PauseCircle className="w-4 h-4 shrink-0" />
                    <span>{isAr ? 'تعليق' : 'Hold'}</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={cart.length === 0}
                  onClick={resetCart}
                  className={`${isReturnMode ? 'col-span-4' : 'col-span-3'} inline-flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-600 dark:text-slate-300 hover:text-rose-600 text-xs font-semibold disabled:opacity-40 transition-colors whitespace-nowrap`}
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{isAr ? 'مسح' : 'Clear'}</span>
                </button>
                <button
                  type="button"
                  disabled={cart.length === 0}
                  onClick={openCheckoutModal}
                  className={`${isReturnMode ? 'col-span-8 bg-rose-600 hover:bg-rose-700' : 'col-span-5 bg-indigo-600 hover:bg-indigo-700'} inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-white text-xs font-bold disabled:opacity-40 transition-colors shadow-xs whitespace-nowrap`}
                >
                  {isReturnMode ? <RotateCcw className="w-4 h-4 shrink-0" /> : <CreditCard className="w-4 h-4 shrink-0" />}
                  <span>
                    {isReturnMode
                      ? isAr
                        ? 'صرف المرتجع للعميل'
                        : 'Refund & Complete'
                      : isAr
                      ? 'الدفع والإتمام'
                      : 'Pay & Checkout'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 2: POS INVOICES & RETURNS (الفواتير والمرتجعات)              */}
      {/* ================================================================ */}
      {activeSubTab === 'invoices' && (
        <div className="space-y-3 no-print">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search
                className={`w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 text-slate-400 ${
                  isAr ? 'right-3' : 'left-3'
                }`}
              />
              <input
                type="text"
                value={invoiceSearch}
                onChange={e => setInvoiceSearch(e.target.value)}
                placeholder={isAr ? 'بحث برقم الفاتورة أو العميل أو الكاشير...' : 'Search by POS #, customer or cashier...'}
                className={`w-full py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white ${
                  isAr ? 'pr-8 pl-3' : 'pl-8 pr-3'
                }`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
              {(
                [
                  { id: 'all', labelAr: 'الكل', labelEn: 'All' },
                  { id: 'paid', labelAr: 'مدفوعة', labelEn: 'Paid' },
                  { id: 'held', labelAr: 'معلقة', labelEn: 'Held' },
                  { id: 'return', labelAr: 'مرتجعات', labelEn: 'Returns' }
                ] as const
              ).map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setInvoiceStatusFilter(f.id)}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    invoiceStatusFilter === f.id
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {isAr ? f.labelAr : f.labelEn}
                </button>
              ))}
            </div>
          </div>

          <SelectionExportBar
            totalCount={filteredPosInvoices.length}
            selectedCount={selectedInvoiceIds.size}
            onToggleSelectAll={() => {
              if (selectedInvoiceIds.size >= filteredPosInvoices.length) {
                setSelectedInvoiceIds(new Set());
              } else {
                setSelectedInvoiceIds(new Set(filteredPosInvoices.map(i => i.id)));
              }
            }}
            onClearSelection={() => setSelectedInvoiceIds(new Set())}
            onExportExcel={handleExportInvoicesExcel}
            onExportPdf={handleExportInvoicesPdf}
            onDeleteSelected={() => {
              selectedInvoiceIds.forEach(id => deletePosInvoice(id));
              setSelectedInvoiceIds(new Set());
            }}
            onDeleteAll={() => {
              filteredPosInvoices.forEach(inv => deletePosInvoice(inv.id));
              setSelectedInvoiceIds(new Set());
            }}
            isAr={isAr}
          />

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3 w-8">
                      <input
                        type="checkbox"
                        checked={filteredPosInvoices.length > 0 && selectedInvoiceIds.size === filteredPosInvoices.length}
                        onChange={() => {
                          if (selectedInvoiceIds.size === filteredPosInvoices.length) {
                            setSelectedInvoiceIds(new Set());
                          } else {
                            setSelectedInvoiceIds(new Set(filteredPosInvoices.map(i => i.id)));
                          }
                        }}
                      />
                    </th>
                    <th className="p-3 font-semibold text-start">{isAr ? 'رقم الفاتورة' : 'POS Invoice #'}</th>
                    <th className="p-3 font-semibold text-start">{isAr ? 'التاريخ والوقت' : 'Date & Time'}</th>
                    <th className="p-3 font-semibold text-start">{isAr ? 'العميل' : 'Customer'}</th>
                    <th className="p-3 font-semibold text-start">{isAr ? 'نقطة البيع / الكاشير' : 'Profile / Cashier'}</th>
                    <th className="p-3 font-semibold text-start">{isAr ? 'طرق السداد' : 'Payments'}</th>
                    <th className="p-3 font-semibold text-end">{isAr ? 'الإجمالي' : 'Grand Total'}</th>
                    <th className="p-3 font-semibold text-center">{isAr ? 'الحالة' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredPosInvoices.map(inv => {
                    const checked = selectedInvoiceIds.has(inv.id);

                    return (
                      <tr
                        key={inv.id}
                        onClick={() => openReceiptActionModal(inv)}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                      >
                        <td className="p-3" onClick={e => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              const next = new Set(selectedInvoiceIds);
                              if (next.has(inv.id)) next.delete(inv.id);
                              else next.add(inv.id);
                              setSelectedInvoiceIds(next);
                            }}
                          />
                        </td>
                        <td className="p-3">
                          <div className="font-mono font-bold text-slate-900 dark:text-white">{inv.posInvoiceNo}</div>
                          {inv.returnAgainstNo && (
                            <div className="text-[10px] text-rose-600 dark:text-rose-400 font-mono">
                              {isAr ? `مقابل ${inv.returnAgainstNo}` : `Against ${inv.returnAgainstNo}`}
                            </div>
                          )}
                        </td>
                        <td className="p-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          <div>{inv.postingDate}</div>
                          <div className="text-[10px] text-slate-400">{inv.postingTime}</div>
                        </td>
                        <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">{inv.clientName}</td>
                        <td className="p-3">
                          <div className="text-slate-800 dark:text-slate-200 font-medium">{inv.posProfileName}</div>
                          <div className="text-[11px] text-slate-400">{inv.cashierName}</div>
                        </td>
                        <td className="p-3">
                          {inv.payments.length > 0 ? (
                            <div className="space-y-0.5 text-[11px]">
                              {inv.payments.map((pm, idx) => (
                                <div key={idx} className="text-slate-600 dark:text-slate-300 tabular-nums">
                                  {pm.paymentMethodName}: <span className="font-mono font-semibold">{formatCurrency(pm.amount)}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className={`p-3 text-end font-mono font-bold tabular-nums ${
                          inv.status === 'return' ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'
                        }`}>
                          {formatCurrency(inv.grandTotal)}
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={`text-[11px] font-bold ${
                              inv.status === 'paid'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : inv.status === 'held'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {getStatusLabel(inv.status)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredPosInvoices.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-10 text-center text-xs text-slate-400">
                        {isAr ? 'لا توجد فواتير نقاط بيع مطابقة' : 'No POS invoices found'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 3: POS SESSIONS / SHIFTS (الورديات والإغلاق)                  */}
      {/* ================================================================ */}
      {activeSubTab === 'sessions' && (
        <div className="space-y-4 no-print">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'سجل ورديات الكاشير وقيود الفتح والإغلاق (POS Shifts)' : 'POS Opening & Closing Shifts'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr
                  ? 'متابعة الرصيد الافتتاحي، المقبوضات النقدية والبطاقات، وجرد العهدة عند الإغلاق (Z-Report)'
                  : 'Track opening cash float, payment collections, cash variance, and Z-Report summaries'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const defaultProf = currentProfile || posProfiles[0];
                setShiftProfileId(defaultProf?.id || '');
                setShiftOpeningCash(defaultProf?.defaultOpeningFloat ?? 500);
                setShiftOpeningNotes('');
                setIsOpenShiftModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'فتح وردية جديدة' : 'Open New Shift'}</span>
            </button>
          </div>

          <SelectionExportBar
            totalCount={posSessions.length}
            selectedCount={selectedSessionIds.size}
            onToggleSelectAll={() =>
              setSelectedSessionIds(
                posSessions.length > 0 && selectedSessionIds.size === posSessions.length
                  ? new Set()
                  : new Set(posSessions.map(s => s.id))
              )
            }
            onClearSelection={() => setSelectedSessionIds(new Set())}
            onExportExcel={handleExportSessionsExcel}
            onExportPdf={handleExportSessionsPdf}
            onDeleteSelected={() => {
              selectedSessionIds.forEach(id => deletePosSession(id));
              setSelectedSessionIds(new Set());
            }}
            onDeleteAll={() => {
              posSessions.forEach(s => deletePosSession(s.id));
              setSelectedSessionIds(new Set());
            }}
            isAr={isAr}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {posSessions.map(ses => (
              <div
                key={ses.id}
                onClick={() => {
                  setConfirmDeleteSession(false);
                  setZReportSession(ses);
                }}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 rounded-xl p-4 space-y-3 cursor-pointer transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedSessionIds.has(ses.id)}
                        onClick={e => e.stopPropagation()}
                        onChange={e => {
                          const next = new Set(selectedSessionIds);
                          if (e.target.checked) next.add(ses.id);
                          else next.delete(ses.id);
                          setSelectedSessionIds(next);
                        }}
                        className="rounded border-slate-300 dark:border-slate-600"
                      />
                      <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                        {ses.sessionNo}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                      <span
                        className={`text-xs font-bold ${
                          ses.status === 'open'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {ses.status === 'open' ? (isAr ? 'مفتوحة الآن' : 'Open') : isAr ? 'مغلقة' : 'Closed'}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{ses.posProfileName}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {ses.cashierName} · {ses.openingDate} ({ses.openingTime})
                      {ses.closingDate ? ` → ${ses.closingDate} (${ses.closingTime})` : ''}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{isAr ? 'عهدة البداية' : 'Opening Float'}</div>
                    <div className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(ses.openingCash)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{isAr ? 'صافي المبيعات' : 'Net Sales'}</div>
                    <div className="font-mono font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                      {formatCurrency(ses.netSales)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{isAr ? 'النقد المتوقع' : 'Expected Cash'}</div>
                    <div className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(ses.expectedCash)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{isAr ? 'عدد الفواتير' : 'Invoices'}</div>
                    <div className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                      {ses.invoicesCount}
                    </div>
                  </div>
                </div>

                {ses.status === 'closed' && ses.countedCash !== undefined && (
                  <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800">
                    <span className="text-slate-600 dark:text-slate-300">
                      {isAr ? 'النقد الفعلي عند الجرد:' : 'Counted Cash:'}{' '}
                      <strong className="font-mono tabular-nums">{formatCurrency(ses.countedCash)}</strong>
                    </span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        (ses.cashDifference || 0) === 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : (ses.cashDifference || 0) > 0
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {isAr ? 'الفرق:' : 'Diff:'} {formatCurrency(ses.cashDifference || 0)}
                    </span>
                  </div>
                )}

                <div
                  className="flex items-center justify-end gap-2 pt-1"
                  onClick={e => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteSession(false);
                      setZReportSession(ses);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تقرير Z-Report' : 'Z-Report'}</span>
                  </button>
                  {ses.status === 'open' && (
                    <button
                      type="button"
                      onClick={() => {
                        setClosingSession(ses);
                        setCountedCashInput(ses.expectedCash);
                        setClosingNotesInput('');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>{isAr ? 'إغلاق وجرد الوردية' : 'Close & Reconcile'}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 4: POS PROFILES (ملفات نقاط البيع)                           */}
      {/* ================================================================ */}
      {activeSubTab === 'profiles' && canAccessPosSettings && (
        <div className="space-y-4 no-print">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'ملفات نقاط البيع' : 'POS Profiles'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr
                  ? 'ربط كل كاشير بالمستودع، الفرع، طرق الدفع، العهدة الافتتاحية، تذييل الإيصال، وسقف الخصم والضريبة'
                  : 'Configure warehouse, branch, payment methods, default float, receipt footer, tax, and discount rules per profile'}
              </p>
            </div>
            <button
              type="button"
              onClick={openNewProfileModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'إضافة ملف نقطة بيع' : 'Add POS Profile'}</span>
            </button>
          </div>

          <SelectionExportBar
            totalCount={posProfiles.length}
            selectedCount={selectedProfileIds.size}
            onToggleSelectAll={() =>
              setSelectedProfileIds(
                posProfiles.length > 0 && selectedProfileIds.size === posProfiles.length
                  ? new Set()
                  : new Set(posProfiles.map(p => p.id))
              )
            }
            onClearSelection={() => setSelectedProfileIds(new Set())}
            onExportExcel={handleExportProfilesExcel}
            onExportPdf={handleExportProfilesPdf}
            onDeleteSelected={() => {
              selectedProfileIds.forEach(id => deletePosProfile(id));
              setSelectedProfileIds(new Set());
            }}
            onDeleteAll={() => {
              posProfiles.forEach(p => deletePosProfile(p.id));
              setSelectedProfileIds(new Set());
            }}
            isAr={isAr}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {posProfiles.map(prof => (
              <div
                key={prof.id}
                onClick={() => openEditProfileModal(prof)}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 rounded-xl p-4 space-y-3 flex flex-col justify-between cursor-pointer transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedProfileIds.has(prof.id)}
                        onClick={e => e.stopPropagation()}
                        onChange={e => {
                          const next = new Set(selectedProfileIds);
                          if (e.target.checked) next.add(prof.id);
                          else next.delete(prof.id);
                          setSelectedProfileIds(next);
                        }}
                        className="rounded border-slate-300 dark:border-slate-600"
                      />
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{prof.code}</span>
                    </div>
                    <span
                      className={`text-[11px] font-bold ${
                        prof.isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                      }`}
                    >
                      {prof.isActive ? (isAr ? 'نشط' : 'Active') : isAr ? 'معطل' : 'Inactive'}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    {isAr ? prof.nameAr : prof.nameEn || prof.nameAr}
                  </h4>
                  <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                    <div>
                      {isAr ? 'المستودع:' : 'Warehouse:'}{' '}
                      <strong className="text-slate-700 dark:text-slate-200">{prof.warehouseName}</strong>
                    </div>
                    {prof.costCenterName && (
                      <div>
                        {isAr ? 'مركز التكلفة:' : 'Cost Center:'}{' '}
                        <span className="text-slate-700 dark:text-slate-200">{prof.costCenterName}</span>
                      </div>
                    )}
                    <div>
                      {isAr ? 'الحد الأقصى للخصم:' : 'Max Discount:'}{' '}
                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                        {prof.allowDiscount ? `${prof.maxDiscountPercent}%` : isAr ? 'ممنوع' : 'Disabled'}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>{prof.applyTax ? (isAr ? 'شامل الضريبة' : 'Tax On') : isAr ? 'بدون ضريبة' : 'Tax Off'}</span>
                    </div>
                    <div>
                      {isAr ? 'العهدة الافتراضية:' : 'Opening Float:'}{' '}
                      <span className="font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                        {formatCurrency(prof.defaultOpeningFloat ?? 500)}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>
                        {prof.autoPrintReceipt
                          ? isAr ? 'طباعة تلقائية' : 'Auto Print'
                          : isAr ? 'طباعة يدوية' : 'Manual Print'}
                      </span>
                    </div>
                    {prof.receiptFooterNote && (
                      <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                        {prof.receiptFooterNote}
                      </div>
                    )}
                  </div>
                </div>

                <div
                  className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2"
                  onClick={e => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProfileId(prof.id);
                      setActiveSubTab('terminal');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 text-xs font-semibold transition-colors"
                  >
                    <ScanBarcode className="w-3.5 h-3.5" />
                    <span>{isAr ? 'فتح الكاشير' : 'Launch Terminal'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 5: POS REPORTS (تقارير نقاط البيع)                           */}
      {/* ================================================================ */}
      {activeSubTab === 'reports' && canViewPosReports && (
        <div id="printable-pos-report" className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'تقارير مبيعات وتحليلات نقاط البيع' : 'POS Sales & Cashier Analytics'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {formatReportPeriodLabel(dateFrom, dateTo, isAr)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 no-print">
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
                onClick={() =>
                  exportToExcel({
                    fileName: `POS-Sales-Summary-${new Date().toISOString().split('T')[0]}`,
                    sheetName: 'POS Summary',
                    columns: [
                      { header: isAr ? 'طريقة الدفع' : 'Payment Method', key: 'name' },
                      { header: isAr ? 'عدد العمليات' : 'Transactions', key: 'count' },
                      { header: isAr ? 'إجمالي المبلغ' : 'Amount', key: 'amount' }
                    ],
                    rows: reportsData.paymentRows,
                    isAr
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Excel</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerPdfExport({
                    title: isAr ? 'تقرير أداء نقاط البيع وطرق الدفع' : 'POS Sales & Payment Methods Report',
                    subtitle: formatReportPeriodLabel(dateFrom, dateTo, isAr),
                    companyName: settings.name,
                    companyNameEn: settings.nameEn,
                    taxNumber: settings.taxNumber,
                    isAr,
                    columns: [
                      { header: isAr ? 'طريقة الدفع' : 'Payment Method', key: 'name' },
                      { header: isAr ? 'عدد العمليات' : 'Transactions', key: 'count' },
                      { header: isAr ? 'إجمالي المبلغ' : 'Amount', key: 'amountFormatted' }
                    ],
                    rows: reportsData.paymentRows.map(r => ({
                      ...r,
                      amountFormatted: formatCurrency(r.amount)
                    }))
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>PDF</span>
              </button>
            </div>
          </div>

          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'صافي مبيعات نقاط البيع' : 'Net POS Sales'}</div>
              <div className="text-lg font-black text-indigo-600 dark:text-indigo-400 font-mono tabular-nums mt-1">
                {formatCurrency(reportsData.netSales)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1 tabular-nums">
                {isAr ? `${reportsData.salesCount} فاتورة مبيعات` : `${reportsData.salesCount} sales invoices`}
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'إجمالي المرتجعات' : 'Total Returns'}</div>
              <div className="text-lg font-black text-rose-600 dark:text-rose-400 font-mono tabular-nums mt-1">
                {formatCurrency(reportsData.totalReturns)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1 tabular-nums">
                {isAr ? `${reportsData.returnsCount} إشعار مرتجع` : `${reportsData.returnsCount} return docs`}
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'متوسط قيمة الفاتورة' : 'Avg Basket Size'}</div>
              <div className="text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono tabular-nums mt-1">
                {formatCurrency(reportsData.avgBasket)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1 tabular-nums">
                {isAr ? 'متوسط التحصيل للطلب' : 'Average order value'}
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'ضريبة القيمة المضافة المحصلة' : 'Collected VAT'}</div>
              <div className="text-lg font-black text-slate-900 dark:text-white font-mono tabular-nums mt-1">
                {formatCurrency(reportsData.totalTax)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {isAr ? `بنسبة ${settings.taxRate}% قياسية` : `At ${settings.taxRate}% standard rate`}
              </div>
            </div>
          </div>

          {/* Analytics Tables Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                {isAr ? 'التحصيل حسب طريقة الدفع' : 'Collections by Payment Method'}
              </h4>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {reportsData.paymentRows.map((row, idx) => (
                  <div key={idx} className="py-2 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{row.name}</div>
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        {isAr ? `${row.count} عملية دفع` : `${row.count} payments`}
                      </div>
                    </div>
                    <span className="font-mono font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                      {formatCurrency(row.amount)}
                    </span>
                  </div>
                ))}
                {reportsData.paymentRows.length === 0 && (
                  <div className="py-6 text-center text-slate-400">{isAr ? 'لا توجد بيانات' : 'No data'}</div>
                )}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                {isAr ? 'أكثر الأصناف مبيعاً عبر نقاط البيع' : 'Top Selling Items (POS)'}
              </h4>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {reportsData.topItems.map((item, idx) => (
                  <div key={idx} className="py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">{item.name}</div>
                      <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                        {item.sku} · {isAr ? `الكمية: ${item.qty}` : `Qty: ${item.qty}`}
                      </div>
                    </div>
                    <span className="font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400 shrink-0">
                      {formatCurrency(item.revenue)}
                    </span>
                  </div>
                ))}
                {reportsData.topItems.length === 0 && (
                  <div className="py-6 text-center text-slate-400">{isAr ? 'لا توجد بيانات' : 'No data'}</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: MULTI-PAYMENT CHECKOUT                                    */}
      {/* ================================================================ */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs no-print">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isReturnMode
                    ? isAr
                      ? 'صرف وإتمام مرتجع نقطة البيع'
                      : 'POS Return & Customer Refund'
                    : isAr
                    ? 'تحصيل وإتمام فاتورة نقطة البيع'
                    : 'POS Checkout & Split Payment'}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {resolveCustomerInfo().clientName} · {cartSummary.itemsCount} {isAr ? 'قطعة' : 'items'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCheckoutOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Grand Total Banner */}
              <div className="grid grid-cols-3 gap-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-center">
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{isAr ? 'المطلوب دفعه' : 'Amount Due'}</div>
                  <div className="text-sm font-black font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                    {formatCurrency(cartSummary.grandTotal)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{isAr ? 'المدفوع' : 'Tendered'}</div>
                  <div className="text-sm font-black font-mono tabular-nums text-indigo-600 dark:text-indigo-400 mt-0.5">
                    {formatCurrency(checkoutTotals.totalTendered)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {checkoutTotals.changeDue > 0 ? (isAr ? 'الباقي للعميل' : 'Change Due') : isAr ? 'المتبقي' : 'Remaining'}
                  </div>
                  <div
                    className={`text-sm font-black font-mono tabular-nums mt-0.5 ${
                      checkoutTotals.remaining > 0.01
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {checkoutTotals.changeDue > 0
                      ? formatCurrency(checkoutTotals.changeDue)
                      : formatCurrency(checkoutTotals.remaining)}
                  </div>
                </div>
              </div>

              {/* Quick Cash Denominations */}
              {(() => {
                const cashPm = allowedPaymentMethods.find(m => m.type === 'cash') || allowedPaymentMethods[0];
                if (!cashPm) return null;
                return (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 me-1">
                      {isAr ? 'فئات سريعة:' : 'Quick Tender:'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPaymentAllocations({ [cashPm.id]: cartSummary.grandTotal })}
                      className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[11px] font-semibold"
                    >
                      {isAr ? 'المبلغ المضبوط' : 'Exact'}
                    </button>
                    {[50, 100, 200, 500, 1000].map(val => (
                      <button
                        key={val}
                        type="button"
                        onClick={() =>
                          setPaymentAllocations(prev => ({
                            ...prev,
                            [cashPm.id]: val
                          }))
                        }
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-mono font-semibold tabular-nums"
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                );
              })()}

              {/* Payment Method Split Inputs */}
              <div className="space-y-2">
                {allowedPaymentMethods.map(pm => {
                  const Icon = pm.type === 'cash' ? Banknote : pm.type === 'card' ? CreditCard : Wallet;
                  const val = paymentAllocations[pm.id] ?? 0;
                  return (
                    <div
                      key={pm.id}
                      className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800"
                    >
                      <div className="flex items-center gap-2 min-w-[160px] flex-1">
                        <Icon className="w-4 h-4 text-indigo-500 shrink-0" />
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {isAr ? pm.nameAr : pm.nameEn || pm.nameAr}
                        </span>
                      </div>
                      {pm.type !== 'cash' && (
                        <input
                          type="text"
                          value={paymentReferences[pm.id] || ''}
                          onChange={e =>
                            setPaymentReferences(prev => ({ ...prev, [pm.id]: e.target.value }))
                          }
                          placeholder={isAr ? 'رقم التفويض / المرجع' : 'Auth / Ref #'}
                          className="w-32 px-2 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                        />
                      )}
                      <NumericInput
                        min={0}
                        allowBlank
                        value={val || ''}
                        onChange={v =>
                          setPaymentAllocations(prev => ({
                            ...prev,
                            [pm.id]: Math.max(0, v)
                          }))
                        }
                        placeholder="0.00"
                        className="w-32 px-2.5 py-1.5 text-xs font-mono font-bold tabular-nums text-end bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                      />
                    </div>
                  );
                })}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  {isAr ? 'ملاحظات الفاتورة' : 'Invoice Notes'}
                </label>
                <input
                  type="text"
                  value={checkoutNotes}
                  onChange={e => setCheckoutNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50/70 dark:bg-slate-800/40">
              <button
                type="button"
                onClick={() => setIsCheckoutOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={checkoutTotals.remaining > 0.01}
                onClick={handleConfirmCheckout}
                className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-white text-xs font-bold disabled:opacity-40 transition-colors ${
                  isReturnMode ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {isReturnMode ? <RotateCcw className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>
                  {isReturnMode
                    ? isAr
                      ? 'تأكيد وصرف المرتجع'
                      : 'Complete Refund'
                    : isAr
                    ? 'تأكيد وإصدار الفاتورة'
                    : 'Complete Sale'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: HELD ORDERS DRAWER                                        */}
      {/* ================================================================ */}
      {isHeldDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs no-print">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? `الفواتير المعلقة (${heldOrders.length})` : `Held Orders (${heldOrders.length})`}
              </h3>
              <button type="button" onClick={() => setIsHeldDrawerOpen(false)} className="p-1 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {heldOrders.map(h => (
                <div key={h.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white font-mono">{h.posInvoiceNo}</div>
                    <div className="text-xs text-slate-600 dark:text-slate-300">
                      {h.clientName} · {h.items.length} {isAr ? 'أصناف' : 'items'}
                    </div>
                    <div className="text-[11px] font-mono font-bold text-indigo-600 dark:text-indigo-400 mt-0.5 tabular-nums">
                      {formatCurrency(h.grandTotal)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleResumeHeld(h)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{isAr ? 'استكمال' : 'Resume'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePosInvoice(h.id)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              {heldOrders.length === 0 && (
                <div className="py-10 text-center text-xs text-slate-400">
                  {isAr ? 'لا توجد فواتير معلقة حالياً' : 'No held orders'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: PICK PAID POS INVOICE FOR RETURN                           */}
      {/* ================================================================ */}
      {showReturnInvoicePicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs no-print">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'اختر فاتورة مدفوعة لعمل مرتجع عليها' : 'Select Paid POS Invoice to Return'}
              </h3>
              <button type="button" onClick={() => setShowReturnInvoicePicker(false)} className="p-1 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 start-3 text-slate-400" />
                <input
                  type="text"
                  value={returnPickerSearch}
                  onChange={e => setReturnPickerSearch(e.target.value)}
                  placeholder={isAr ? 'بحث برقم الفاتورة أو اسم العميل...' : 'Search by receipt # or customer...'}
                  className="w-full ps-8 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {paidInvoicesForReturn.map(inv => (
                  <div key={inv.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white font-mono">{inv.posInvoiceNo}</div>
                      <div className="text-xs text-slate-600 dark:text-slate-300">
                        {inv.clientName} · {inv.postingDate}
                      </div>
                      <div className="text-[11px] font-mono font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                        {formatCurrency(inv.grandTotal)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => loadReturnInvoiceIntoCart(inv)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{isAr ? 'إرجاع' : 'Load'}</span>
                    </button>
                  </div>
                ))}
                {paidInvoicesForReturn.length === 0 && (
                  <div className="py-10 text-center text-xs text-slate-400">
                    {isAr ? 'لا توجد فواتير مدفوعة قابلة للإرجاع' : 'No returnable POS invoices found'}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: OPEN POS SHIFT                                            */}
      {/* ================================================================ */}
      {isOpenShiftModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs no-print">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'قيد فتح وردية نقطة بيع (POS Opening)' : 'POS Opening Entry'}
              </h3>
              <button type="button" onClick={() => setIsOpenShiftModal(false)} className="p-1 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'ملف نقطة البيع' : 'POS Profile'}
                </label>
                <SelectOrAdd
                  entityType="pos_profile"
                  required
                  value={shiftProfileId}
                  onChange={val => {
                    setShiftProfileId(val);
                    const prof = posProfiles.find(p => p.id === val);
                    if (prof?.defaultOpeningFloat !== undefined) {
                      setShiftOpeningCash(prof.defaultOpeningFloat);
                    }
                  }}
                  options={posProfiles.map(p => ({
                    value: p.id,
                    label: isAr ? p.nameAr : p.nameEn || p.nameAr,
                    sublabel: p.code
                  }))}
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'الرصيد النقدي الافتتاحي بالدرج (العهدة)' : 'Opening Cash Float'}
                </label>
                <NumericInput
                  min={0}
                  value={shiftOpeningCash}
                  onChange={setShiftOpeningCash}
                  className="w-full px-3 py-2 font-mono tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'ملاحظات الافتتاح' : 'Opening Notes'}
                </label>
                <input
                  type="text"
                  value={shiftOpeningNotes}
                  onChange={e => setShiftOpeningNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsOpenShiftModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={!shiftProfileId}
                onClick={() => {
                  openPosSession({
                    posProfileId: shiftProfileId,
                    openingCash: shiftOpeningCash,
                    notes: shiftOpeningNotes || undefined
                  });
                  setSelectedProfileId(shiftProfileId);
                  setIsOpenShiftModal(false);
                }}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                {isAr ? 'اعتماد فتح الوردية' : 'Open Shift'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: CLOSE POS SHIFT & RECONCILE                               */}
      {/* ================================================================ */}
      {closingSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs no-print">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr ? `إغلاق وجرد الوردية: ${closingSession.sessionNo}` : `POS Closing Entry: ${closingSession.sessionNo}`}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{closingSession.posProfileName}</p>
              </div>
              <button type="button" onClick={() => setClosingSession(null)} className="p-1 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-2.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
                <div>
                  <div className="text-[11px] text-slate-500">{isAr ? 'الافتتاحي' : 'Opening'}</div>
                  <div className="font-mono font-bold tabular-nums mt-0.5">{formatCurrency(closingSession.openingCash)}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">{isAr ? 'صافي المبيعات' : 'Net Sales'}</div>
                  <div className="font-mono font-bold tabular-nums text-indigo-600 dark:text-indigo-400 mt-0.5">
                    {formatCurrency(closingSession.netSales)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">{isAr ? 'النقد المتوقع بالدرج' : 'Expected Cash'}</div>
                  <div className="font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {formatCurrency(closingSession.expectedCash)}
                  </div>
                </div>
              </div>

              {closingSession.paymentBalances.length > 0 && (
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-1.5">
                  <div className="font-bold text-slate-700 dark:text-slate-200">
                    {isAr ? 'تفصيل التحصيل حسب وسيلة الدفع' : 'Payment Breakdown'}
                  </div>
                  {closingSession.paymentBalances.map((pb, idx) => (
                    <div key={idx} className="flex justify-between text-slate-600 dark:text-slate-300">
                      <span>{pb.paymentMethodName}</span>
                      <span className="font-mono font-semibold tabular-nums">{formatCurrency(pb.amount)}</span>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'النقد الفعلي المعدود في الدرج *' : 'Actual Counted Cash *'}
                </label>
                <NumericInput
                  min={0}
                  value={countedCashInput}
                  onChange={setCountedCashInput}
                  className="w-full px-3 py-2 text-sm font-mono font-bold tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
                <div className="mt-1.5 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">{isAr ? 'الفرق (الزيادة / العجز):' : 'Cash Variance (Over/Short):'}</span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      countedCashInput - closingSession.expectedCash === 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatCurrency(countedCashInput - closingSession.expectedCash)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'ملاحظات الإغلاق' : 'Closing Notes'}
                </label>
                <input
                  type="text"
                  value={closingNotesInput}
                  onChange={e => setClosingNotesInput(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setClosingSession(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  closePosSession(closingSession.id, countedCashInput, closingNotesInput || undefined);
                  setClosingSession(null);
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                {isAr ? 'اعتماد وإغلاق الوردية' : 'Close & Post Shift'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: PROFILE ADD / EDIT                                        */}
      {/* ================================================================ */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs no-print">
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingProfile
                  ? isAr ? `تعديل ملف نقطة البيع: ${editingProfile.nameAr}` : `Edit POS Profile: ${editingProfile.nameAr}`
                  : isAr ? 'إنشاء ملف نقطة بيع جديد' : 'New POS Profile'}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingProfile && (
                  confirmDeleteProfile ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deletePosProfile(editingProfile.id);
                          setIsProfileModalOpen(false);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteProfile(false)}
                        className="px-2 py-1.5 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteProfile(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button type="button" onClick={() => setIsProfileModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs max-h-[72vh] overflow-y-auto">
              <div className="hidden">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'الكود *' : 'Code *'}
                </label>
                <input
                  type="text"
                  required
                  readOnly
                  disabled
                  value={profCode}
                  title={isAr ? 'الكود ثابت ولا يمكن تعديله' : 'Code is fixed and cannot be modified'}
                  className="w-full px-3 py-2 font-mono bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'الاسم بالعربية *' : 'Arabic Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={profNameAr}
                  onChange={e => setProfNameAr(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'الاسم بالإنجليزية' : 'English Name'}
                </label>
                <input
                  type="text"
                  value={profNameEn}
                  onChange={e => setProfNameEn(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'مستودع الصرف *' : 'Source Warehouse *'}
                </label>
                <SelectOrAdd
                  entityType="warehouse"
                  required
                  value={profWarehouseId}
                  onChange={setProfWarehouseId}
                  options={warehouses.map(w => ({ value: w.id, label: w.name, sublabel: w.code }))}
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'الفرع' : 'Branch'}
                </label>
                <SelectOrAdd
                  entityType="branch"
                  value={profBranchId}
                  onChange={setProfBranchId}
                  placeholder={isAr ? '— عام —' : '— General —'}
                  options={branches.map(b => ({
                    value: b.id,
                    label: isAr ? b.nameAr : b.nameEn || b.nameAr,
                    sublabel: b.code
                  }))}
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'مركز التكلفة' : 'Cost Center'}
                </label>
                <SelectOrAdd
                  entityType="cost_center"
                  value={profCostCenterId}
                  onChange={setProfCostCenterId}
                  placeholder={isAr ? '— بدون —' : '— None —'}
                  options={costCenters
                    .filter(cc => !cc.isGroup)
                    .map(cc => ({
                      value: cc.id,
                      label: `${cc.code} - ${isAr ? cc.nameAr : cc.nameEn || cc.nameAr}`
                    }))}
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'العميل الافتراضي' : 'Default Customer'}
                </label>
                <PartySearchSelect
                  type="client"
                  selectedId={profDefaultClientId}
                  onSelect={party => setProfDefaultClientId(party.id)}
                  placeholder={isAr ? 'عميل نقدي مباشر (Walk-In)' : 'Walk-In Customer'}
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'سقف الخصم المسموح (%)' : 'Max Discount (%)'}
                </label>
                <NumericInput
                  min={0}
                  max={100}
                  value={profMaxDiscount}
                  onChange={setProfMaxDiscount}
                  className="w-full px-3 py-2 font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'العهدة النقدية الافتراضية لفتح الوردية' : 'Default Shift Opening Float'}
                </label>
                <NumericInput
                  min={0}
                  value={profDefaultOpeningFloat}
                  onChange={setProfDefaultOpeningFloat}
                  className="w-full px-3 py-2 font-mono tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'ملاحظة تذييل إيصال الكاشير' : 'Receipt Footer Note'}
                </label>
                <input
                  type="text"
                  value={profReceiptFooterNote}
                  onChange={e => setProfReceiptFooterNote(e.target.value)}
                  placeholder={isAr ? 'شكراً لتعاملكم معنا' : 'Thank you for your business'}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAr ? 'طرق الدفع المفعلة في نقطة البيع' : 'Allowed Payment Methods'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {paymentMethods.map(pm => {
                    const selected = profAllowedPmIds.includes(pm.id);
                    return (
                      <label
                        key={pm.id}
                        className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() =>
                            setProfAllowedPmIds(prev =>
                              prev.includes(pm.id) ? prev.filter(id => id !== pm.id) : [...prev, pm.id]
                            )
                          }
                        />
                        <span className="truncate">{isAr ? pm.nameAr : pm.nameEn || pm.nameAr}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-2 flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={profApplyTax} onChange={e => setProfApplyTax(e.target.checked)} />
                  <span>{isAr ? 'تطبيق الضريبة تلقائياً' : 'Apply Tax'}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={profAllowDiscount} onChange={e => setProfAllowDiscount(e.target.checked)} />
                  <span>{isAr ? 'السماح بالخصم' : 'Allow Discount'}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={profAllowNegStock} onChange={e => setProfAllowNegStock(e.target.checked)} />
                  <span>{isAr ? 'السماح بالبيع بالسالب' : 'Allow Negative Stock'}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={profAutoPrint} onChange={e => setProfAutoPrint(e.target.checked)} />
                  <span>{isAr ? 'فتح الإيصال الحراري تلقائياً' : 'Auto Print Receipt'}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={profIsActive} onChange={e => setProfIsActive(e.target.checked)} />
                  <span>{isAr ? 'نشط' : 'Active'}</span>
                </label>
              </div>
            </div>

            {profileSaveNotice && (
              <div className="mx-5 mb-2 flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{profileSaveNotice}</span>
              </div>
            )}

            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsProfileModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                {isAr ? 'حفظ الملف' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: 80mm THERMAL RECEIPT & INVOICE ACTIONS MODAL              */}
      {/* ================================================================ */}
      {receiptInvoice && (() => {
        const linkedErpInv = receiptInvoice.linkedInvoiceId
          ? erpInvoices.find(e => e.id === receiptInvoice.linkedInvoiceId)
          : undefined;
        const retMap = getReturnedQtyForInvoice[receiptInvoice.id] || {};
        const returnableItems = receiptInvoice.items.map(it => ({
          ...it,
          remainingQty: Math.max(0, it.quantity - (retMap[it.productId] || 0))
        }));
        const hasReturnableQty = receiptInvoice.status === 'paid' && !receiptInvoice.isReturn && returnableItems.some(i => i.remainingQty > 0);
        const totalSelectedReturnQty = returnableItems.reduce((s, it) => s + (modalReturnQtys[it.id] || 0), 0);

        const posFormats = printFormats.filter(pf => pf.docType === 'pos_receipt');
        const activePosFormat =
          getDefaultPrintFormat('pos_receipt') ||
          posFormats[0] || {
            id: 'fallback-pos',
            docType: 'pos_receipt' as const,
            nameAr: 'إيصال حراري 80mm',
            nameEn: 'Thermal POS Receipt',
            isDefault: true,
            layoutPreset: 'thermal' as const,
            paperSize: 'A5' as const,
            accentColor: 'slate' as const,
            fontScale: 'sm' as const,
            headerStyle: 'centered' as const,
            showLogo: true,
            showCompanyDetails: true,
            showVatCr: true,
            showQrCode: isModuleEnabledForCompany('zatca'),
            showClientDetails: true,
            showCostCenter: false,
            showWarehouse: true,
            showPaymentMethod: true,
            showItemCode: false,
            showDiscountColumn: true,
            showTaxColumn: false,
            showBankDetails: false,
            showNotes: true,
            showTerms: false,
            showCustomFields: false,
            showSignature: false,
            createdAt: ''
          };
        const isPosThermal = activePosFormat.layoutPreset === 'thermal';
        const posPrintableDoc = mapPosInvoiceToPrintable(receiptInvoice, isAr);
        const profileFooterNote = posProfiles.find(p => p.id === receiptInvoice.posProfileId)?.receiptFooterNote;
        const posFormatWithProfileFooter =
          profileFooterNote && !activePosFormat.footerNoteAr
            ? { ...activePosFormat, footerNoteAr: profileFooterNote, footerNoteEn: profileFooterNote }
            : activePosFormat;

        return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white">
          <div className={`w-full ${isPosThermal ? 'max-w-lg' : 'max-w-3xl'} bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden print:shadow-none print:border-none print:max-w-none my-auto max-h-[95vh] flex flex-col print:max-h-none`}>
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-800 text-white no-print shrink-0">
              <span className="text-xs font-bold">
                {isAr ? `إيصال وإجراءات الفاتورة — ${receiptInvoice.posInvoiceNo}` : `Receipt & Actions — ${receiptInvoice.posInvoiceNo}`}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {receiptInvoice.status === 'held' && (
                  <button
                    type="button"
                    onClick={() => {
                      handleResumeHeld(receiptInvoice);
                      setReceiptInvoice(null);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-600 hover:bg-amber-700 rounded-md text-[11px] font-semibold"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{isAr ? 'استكمال' : 'Resume'}</span>
                  </button>
                )}
                {hasReturnableQty && (
                  <button
                    type="button"
                    onClick={() => setIsModalReturnOpen(prev => !prev)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                      isModalReturnOpen ? 'bg-rose-700' : 'bg-rose-600 hover:bg-rose-700'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isAr ? 'مرتجع' : 'Return'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 rounded-md text-[11px] font-semibold"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{isAr ? 'طباعة' : 'Print'}</span>
                </button>
                <SendActionMenu
                  docType="pos_invoice"
                  variant="dark"
                  compact
                  getPayload={() => {
                    const posClient = receiptInvoice.clientId
                      ? clients.find(c => c.id === receiptInvoice.clientId)
                      : clients.find(c => c.name === receiptInvoice.clientName);
                    return {
                      docData: receiptInvoice as unknown as Record<string, unknown>,
                      printableDoc: posPrintableDoc,
                      printFormatId: activePosFormat.id,
                      printableElementId: 'printable-pos-receipt',
                      referenceId: receiptInvoice.id,
                      referenceName: receiptInvoice.posInvoiceNo,
                      defaultPhone: receiptInvoice.clientPhone || posClient?.phone || '',
                      defaultEmail: posClient?.email || '',
                      defaultRecipientName: receiptInvoice.clientName || posClient?.name || '',
                      defaultMessage: isAr
                        ? `مرحباً ${receiptInvoice.clientName || ''}، مرفق لكم فاتورة نقطة البيع رقم ${receiptInvoice.posInvoiceNo} بمبلغ ${formatCurrency(receiptInvoice.grandTotal)} من ${settings.name}.`
                        : `Hello ${receiptInvoice.clientName || ''}, please find attached POS Invoice ${receiptInvoice.posInvoiceNo} (${formatCurrency(receiptInvoice.grandTotal)}) from ${settings.name}.`
                    };
                  }}
                />
                {receiptInvoice.status !== 'held' &&
                  isModuleEnabledForCompany('zatca') &&
                  hasPermission('zatca', 'view') && (
                    <button
                      type="button"
                      onClick={async () => {
                        const alreadyDone =
                          receiptInvoice.zatcaStatus === 'CLEARED' ||
                          receiptInvoice.zatcaStatus === 'REPORTED' ||
                          receiptInvoice.zatcaStatus === 'SIMULATED';
                        if (!alreadyDone && hasPermission('zatca', 'post')) {
                          const res = await submitInvoiceToZatca('pos_invoice', receiptInvoice.id);
                          if (res.ok && res.record) {
                            setReceiptInvoice(prev =>
                              prev
                                ? {
                                    ...prev,
                                    zatcaStatus: res.record!.status,
                                    zatcaUuid: res.record!.uuid,
                                    zatcaQrBase64: res.record!.qrBase64
                                  }
                                : null
                            );
                            return;
                          }
                        }
                        setReceiptInvoice(null);
                        setZatcaSubTab('invoices');
                        setActiveTab('zatca');
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                        receiptInvoice.zatcaStatus === 'CLEARED' ||
                        receiptInvoice.zatcaStatus === 'REPORTED' ||
                        receiptInvoice.zatcaStatus === 'SIMULATED'
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-teal-600 hover:bg-teal-700 text-white'
                      }`}
                      title={isAr ? 'الفوترة الإلكترونية ZATCA' : 'ZATCA E-Invoicing'}
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>
                        {receiptInvoice.zatcaStatus === 'CLEARED' ||
                        receiptInvoice.zatcaStatus === 'REPORTED' ||
                        receiptInvoice.zatcaStatus === 'SIMULATED'
                          ? 'ZATCA ✓'
                          : hasPermission('zatca', 'post')
                          ? isAr ? 'إرسال ZATCA' : 'Send ZATCA'
                          : 'ZATCA'}
                      </span>
                    </button>
                  )}
                {linkedErpInv && (
                  <button
                    type="button"
                    onClick={() => {
                      setReceiptInvoice(null);
                      setPreviewInvoice(linkedErpInv);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-700 hover:bg-slate-600 rounded-md text-[11px] font-semibold"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>A4</span>
                  </button>
                )}
                {confirmDeleteReceiptInv ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        deletePosInvoice(receiptInvoice.id);
                        setConfirmDeleteReceiptInv(false);
                        setReceiptInvoice(null);
                      }}
                      className="px-2 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-[11px] font-semibold"
                    >
                      {isAr ? 'تأكيد الحذف' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteReceiptInv(false)}
                      className="px-2 py-1 rounded-md bg-slate-700 text-[11px]"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteReceiptInv(true)}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-rose-600/80 hover:bg-rose-600 rounded-md text-[11px] font-semibold"
                    title={isAr ? 'حذف الفاتورة' : 'Delete Invoice'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteReceiptInv(false);
                    setReceiptInvoice(null);
                  }}
                  className="p-1 rounded hover:bg-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Save / Notes Action Bar */}
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2 no-print">
              <input
                type="text"
                value={receiptNotesInput}
                onChange={e => {
                  setReceiptNotesInput(e.target.value);
                  setReceiptSavedNotice(false);
                }}
                placeholder={isAr ? 'ملاحظات الفاتورة...' : 'Invoice notes...'}
                className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900"
              />
              <button
                type="button"
                onClick={() => {
                  const trimmed = receiptNotesInput.trim() || undefined;
                  updatePosInvoice(receiptInvoice.id, { notes: trimmed });
                  setReceiptInvoice(prev => (prev ? { ...prev, notes: trimmed } : null));
                  setReceiptSavedNotice(true);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shrink-0"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{receiptSavedNotice ? (isAr ? 'تم الحفظ' : 'Saved') : isAr ? 'حفظ' : 'Save'}</span>
              </button>
            </div>

            {/* Expandable Inside-Modal Return Builder */}
            {isModalReturnOpen && hasReturnableQty && (
              <div className="p-4 bg-rose-50 border-b border-rose-200 space-y-3 text-xs no-print">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-rose-800 flex items-center gap-1.5">
                    <RotateCcw className="w-4 h-4" />
                    {isAr ? 'إصدار مرتجع من الفاتورة' : 'Issue Partial / Full Return'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsModalReturnOpen(false)}
                    className="text-rose-600 hover:underline text-[11px]"
                  >
                    {isAr ? 'إغلاق' : 'Close'}
                  </button>
                </div>

                <div className="bg-white rounded-xl border border-rose-200 divide-y divide-rose-100 max-h-44 overflow-y-auto">
                  {returnableItems.map(it => (
                    <div key={it.id} className="p-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">{it.name}</div>
                        <div className="text-[10px] text-slate-500">
                          {isAr ? `متاح للإرجاع: ${it.remainingQty}` : `Returnable: ${it.remainingQty}`}
                        </div>
                      </div>
                      <NumericInput
                        min={0}
                        max={it.remainingQty}
                        value={modalReturnQtys[it.id] ?? 0}
                        onChange={val =>
                          setModalReturnQtys(prev => ({
                            ...prev,
                            [it.id]: Math.min(it.remainingQty, Math.max(0, Math.round(val)))
                          }))
                        }
                        className="w-20 px-2 py-1 text-center font-mono text-xs bg-slate-50 border border-slate-300 rounded-md"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={modalReturnReason}
                    onChange={e => setModalReturnReason(e.target.value)}
                    placeholder={isAr ? 'سبب المرتجع (اختياري)' : 'Return reason'}
                    className="px-2.5 py-1.5 bg-white border border-rose-200 rounded-lg text-xs"
                  />
                  <select
                    value={modalReturnPmId}
                    onChange={e => setModalReturnPmId(e.target.value)}
                    className="px-2.5 py-1.5 bg-white border border-rose-200 rounded-lg text-xs"
                  >
                    {allowedPaymentMethods.map(pm => (
                      <option key={pm.id} value={pm.id}>
                        {isAr ? pm.nameAr : pm.nameEn || pm.nameAr}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={totalSelectedReturnQty <= 0}
                    onClick={() => {
                      const retItems = returnableItems
                        .filter(it => (modalReturnQtys[it.id] || 0) > 0)
                        .map(it => ({
                          id: it.id,
                          productId: it.productId,
                          quantity: modalReturnQtys[it.id] || 0
                        }));
                      if (retItems.length === 0) return;
                      const createdRet = createPosReturn(receiptInvoice.id, {
                        items: retItems,
                        reason: modalReturnReason.trim() || undefined,
                        paymentMethodId: modalReturnPmId || undefined
                      });
                      if (createdRet) {
                        openReceiptActionModal(createdRet);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-40"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تأكيد وإصدار المرتجع' : 'Confirm POS Return'}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto bg-slate-100/70 p-4 print:p-0 print:bg-white">
              <PrintableDocumentView
                doc={posPrintableDoc}
                format={posFormatWithProfileFooter}
                settings={settings}
                isAr={isAr}
                formatCurrency={formatCurrency}
                elementId="printable-pos-receipt"
                zatcaEnabled={isModuleEnabledForCompany('zatca')}
              />
            </div>
          </div>
        </div>
        );
      })()}

      {/* ================================================================ */}
      {/* MODAL: Z-REPORT PRINT SUMMARY FOR SHIFT                          */}
      {/* ================================================================ */}
      {zReportSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white">
          <div className="w-full max-w-md bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden print:shadow-none print:border-none">
            <div className="flex items-center justify-between px-4 py-2.5 bg-slate-800 text-white no-print">
              <span className="text-xs font-bold">
                {isAr ? `تقرير إغلاق وردية (Z-Report) — ${zReportSession.sessionNo}` : `Shift Z-Report — ${zReportSession.sessionNo}`}
              </span>
              <div className="flex items-center gap-1.5">
                {confirmDeleteSession ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        deletePosSession(zReportSession.id);
                        setConfirmDeleteSession(false);
                        setZReportSession(null);
                      }}
                      className="px-2 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-[11px] font-semibold"
                    >
                      {isAr ? 'تأكيد الحذف' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSession(false)}
                      className="px-2 py-1 rounded-md bg-slate-700 text-[11px]"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteSession(true)}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-rose-600/80 hover:bg-rose-600 rounded-md text-[11px] font-semibold"
                    title={isAr ? 'حذف الوردية' : 'Delete Shift'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'حذف' : 'Delete'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-600 rounded-md text-[11px] font-semibold"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{isAr ? 'طباعة' : 'Print'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteSession(false);
                    setZReportSession(null);
                  }}
                  className="p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-6 text-xs space-y-3">
              <div className="text-center border-b border-dashed border-slate-300 pb-3">
                <h3 className="text-sm font-black">{settings.name}</h3>
                <div className="font-bold mt-1">{isAr ? 'ملخص إغلاق وردية نقطة البيع (Z-Report)' : 'POS Shift Summary (Z-Report)'}</div>
                <div className="text-[11px] font-mono text-slate-500">{zReportSession.sessionNo}</div>
              </div>
              <div className="space-y-1 border-b border-dashed border-slate-300 pb-2.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-500">{isAr ? 'نقطة البيع:' : 'Terminal:'}</span>
                  <span className="font-semibold">{zReportSession.posProfileName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{isAr ? 'الكاشير:' : 'Cashier:'}</span>
                  <span>{zReportSession.cashierName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{isAr ? 'بداية الوردية:' : 'Opened:'}</span>
                  <span className="font-mono">{zReportSession.openingDate} {zReportSession.openingTime}</span>
                </div>
                {zReportSession.closingDate && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">{isAr ? 'نهاية الوردية:' : 'Closed:'}</span>
                    <span className="font-mono">{zReportSession.closingDate} {zReportSession.closingTime}</span>
                  </div>
                )}
              </div>
              <div className="space-y-1.5 border-b border-dashed border-slate-300 pb-2.5">
                <div className="flex justify-between">
                  <span>{isAr ? 'عدد الفواتير:' : 'Total Invoices:'}</span>
                  <span className="font-mono font-bold">{zReportSession.invoicesCount}</span>
                </div>
                <div className="flex justify-between">
                  <span>{isAr ? 'إجمالي المبيعات:' : 'Gross Sales:'}</span>
                  <span className="font-mono font-bold tabular-nums">{formatCurrency(zReportSession.totalSales)}</span>
                </div>
                <div className="flex justify-between text-rose-600">
                  <span>{isAr ? 'إجمالي المرتجعات:' : 'Returns:'}</span>
                  <span className="font-mono font-bold tabular-nums">-{formatCurrency(zReportSession.totalReturns)}</span>
                </div>
                <div className="flex justify-between text-sm font-black pt-1 border-t border-slate-200">
                  <span>{isAr ? 'صافي المبيعات:' : 'Net Sales:'}</span>
                  <span className="font-mono tabular-nums">{formatCurrency(zReportSession.netSales)}</span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="font-bold text-slate-700">{isAr ? 'تسوية الصندوق وطرق السداد' : 'Drawer & Payment Reconciliation'}</div>
                <div className="flex justify-between">
                  <span>{isAr ? 'عهدة البداية:' : 'Opening Float:'}</span>
                  <span className="font-mono tabular-nums">{formatCurrency(zReportSession.openingCash)}</span>
                </div>
                {zReportSession.paymentBalances.map((pb, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>{pb.paymentMethodName}:</span>
                    <span className="font-mono tabular-nums">{formatCurrency(pb.amount)}</span>
                  </div>
                ))}
                <div className="flex justify-between font-bold pt-1 border-t border-slate-200">
                  <span>{isAr ? 'النقد المتوقع بالدرج:' : 'Expected Cash:'}</span>
                  <span className="font-mono tabular-nums">{formatCurrency(zReportSession.expectedCash)}</span>
                </div>
                {zReportSession.countedCash !== undefined && (
                  <>
                    <div className="flex justify-between font-bold">
                      <span>{isAr ? 'النقد الفعلي المعدود:' : 'Actual Counted Cash:'}</span>
                      <span className="font-mono tabular-nums">{formatCurrency(zReportSession.countedCash)}</span>
                    </div>
                    <div className="flex justify-between font-bold">
                      <span>{isAr ? 'العجز / الزيادة:' : 'Cash Difference:'}</span>
                      <span className="font-mono tabular-nums">{formatCurrency(zReportSession.cashDifference || 0)}</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
