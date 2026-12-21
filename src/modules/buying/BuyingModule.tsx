import React, { useEffect, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { Supplier, PurchaseInvoice, PurchaseDocumentType } from './types';
import { BuyingReportsTab } from './BuyingReportsTab';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { SupplierRecordModal } from '../../components/Purchases/SupplierRecordModal';
import { PartyStatementModal } from '../../components/Common/PartyStatementModal';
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
  BarChart3,
  AlertCircle,
  RotateCcw,
  FolderKanban,
  Edit3,
  Ban,
  Tags,
  Settings
} from 'lucide-react';
import { SupplierGroup } from '../../types/erp';
import { PriceListsManager } from '../../components/Common/PriceListsManager';
import { ModuleSettingsPanel } from '../../components/Common/ModuleSettingsPanel';
import { ModuleSubTabsBar } from '../../components/Common/ModuleSubTabsBar';

export const BuyingModule: React.FC = () => {
  const {
    suppliers,
    supplierGroups,
    purchaseInvoices,
    warehouses,
    deleteSupplier,
    addSupplierGroup,
    updateSupplierGroup,
    deleteSupplierGroup,
    deletePurchaseInvoice,
    openPurchaseInvoiceModal,
    formatCurrency,
    settings,
    activeCompany,
    buyingSubTab,
    setBuyingSubTab,
    buyingPriceLists,
    focusedBuyingBillId,
    setFocusedBuyingBillId,
    hasPermission,
    language
  } = useErp();

  const isAr = language === 'ar';

  const activeSubTab = buyingSubTab;
  const setActiveSubTab = setBuyingSubTab;
  const canViewBuyingReports = hasPermission('buying', 'reports');
  const canAccessBuyingSettings = hasPermission('buying', 'settings');
  const canDeleteBuying = hasPermission('buying', 'delete');

  useEffect(() => {
    if (
      (activeSubTab === 'reports' && !canViewBuyingReports) ||
      (activeSubTab === 'settings' && !canAccessBuyingSettings)
    ) {
      setActiveSubTab('invoices');
    }
  }, [activeSubTab, canViewBuyingReports, canAccessBuyingSettings, setActiveSubTab]);

  useEffect(() => {
    if (!focusedBuyingBillId) return;
    const target = purchaseInvoices.find(b => b.id === focusedBuyingBillId);
    if (target) {
      openPurchaseInvoiceModal(target);
    }
    setFocusedBuyingBillId(null);
  }, [focusedBuyingBillId, purchaseInvoices, setFocusedBuyingBillId]);
  const [searchTerm, setSearchTerm] = useState('');
  const [billFilter, setBillFilter] = useState<'all' | 'pending' | 'paid' | 'return'>('all');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | 'submitted' | 'draft'>('all');
  const [supplierFilter, setSupplierFilter] = useState<'all' | 'due' | 'clear'>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('table');
  const [selectedDocIds, setSelectedDocIds] = useState<Set<string>>(new Set());
  const [selectedSupplierIds, setSelectedSupplierIds] = useState<Set<string>>(new Set());
  const [docsDeleteWarning, setDocsDeleteWarning] = useState('');
  const [supplierDeleteWarning, setSupplierDeleteWarning] = useState('');

  // Modals
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [statementSupplier, setStatementSupplier] = useState<Supplier | null>(null);
  const [supplierGroupModalOpen, setSupplierGroupModalOpen] = useState(false);
  const [editingSupplierGroup, setEditingSupplierGroup] = useState<SupplierGroup | null>(null);
  const [groupCode, setGroupCode] = useState('');
  const [groupNameAr, setGroupNameAr] = useState('');
  const [groupNameEn, setGroupNameEn] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [confirmDeleteGroupId, setConfirmDeleteGroupId] = useState<string | null>(null);
  const [supplierGroupSaveNotice, setSupplierGroupSaveNotice] = useState('');

  const openAddSupplierModal = () => {
    setEditingSupplier(null);
    setSupplierDeleteWarning('');
    setIsSupplierModalOpen(true);
  };

  const openEditSupplierModal = (sup: Supplier) => {
    setEditingSupplier(sup);
    setSupplierDeleteWarning('');
    setIsSupplierModalOpen(true);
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

  const openAddBillModal = (type: PurchaseDocumentType, preselectedSupplierId = '', startAsReturn = false) => {
    openPurchaseInvoiceModal(null, { docType: type, preselectedSupplierId, startAsReturn });
  };

  const openEditBillModal = (bill: PurchaseInvoice) => {
    openPurchaseInvoiceModal(bill);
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
                    const deletedIds: string[] = [];
                    const blockedMsgs: string[] = [];
                    idsToDelete.forEach(id => {
                      const res = deleteSupplier(id);
                      if (res.ok) deletedIds.push(id);
                      else blockedMsgs.push(isAr ? res.messageAr || '' : res.messageEn || '');
                    });
                    if (deletedIds.length > 0) {
                      setSelectedSupplierIds(prev => {
                        const next = new Set(prev);
                        deletedIds.forEach(id => next.delete(id));
                        return next;
                      });
                    }
                    if (blockedMsgs.length > 0) {
                      setSupplierDeleteWarning(
                        blockedMsgs.filter(Boolean).slice(0, 3).join(' | ') +
                          (blockedMsgs.length > 3
                            ? isAr
                              ? ` ... (+${blockedMsgs.length - 3} آخرين)`
                              : ` ... (+${blockedMsgs.length - 3} more)`
                            : '')
                      );
                    } else {
                      setSupplierDeleteWarning('');
                    }
                  }
                : undefined
            }
            isAr={isAr}
          />

          {supplierDeleteWarning && (
            <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{supplierDeleteWarning}</span>
              </div>
              <button
                type="button"
                onClick={() => setSupplierDeleteWarning('')}
                className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-900/50"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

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
      {/* 1. Supplier Window Modal */}
      <SupplierRecordModal
        isOpen={isSupplierModalOpen}
        supplier={editingSupplier}
        onClose={() => setIsSupplierModalOpen(false)}
        onSaved={saved => setEditingSupplier(saved)}
        onDeleted={deletedId => {
          setSelectedSupplierIds(prev => {
            const next = new Set(prev);
            next.delete(deletedId);
            return next;
          });
          setEditingSupplier(null);
        }}
        onCreateBill={(billType, supId) => openAddBillModal(billType, supId)}
        onOpenStatement={sup => setStatementSupplier(sup)}
      />

      <PartyStatementModal
        isOpen={Boolean(statementSupplier)}
        partyType="supplier"
        partyId={statementSupplier?.id || ''}
        partyName={statementSupplier?.name}
        onClose={() => setStatementSupplier(null)}
      />

      {/* 2. Supplier Group Add/Edit Modal */}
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
    </div>
  );
};
