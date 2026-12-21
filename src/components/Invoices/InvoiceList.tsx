import React, { useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { Invoice, InvoiceStatus, DocumentType } from '../../types/erp';
import {
  Plus,
  Search,
  FileText,
  LayoutGrid,
  List,
  RotateCcw,
  AlertCircle,
  X
} from 'lucide-react';
import { SelectionExportBar } from '../Common/SelectionExportBar';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';

interface InvoiceListProps {
  docType?: DocumentType;
}

export const InvoiceList: React.FC<InvoiceListProps> = ({ docType = 'invoice' }) => {
  const {
    invoices,
    deleteInvoice,
    openInvoiceModal,
    formatCurrency,
    settings,
    systemSettings,
    hasPermission,
    language
  } = useErp();

  const canDeleteSales = hasPermission('selling', 'delete');

  const isAr = language === 'ar';
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | InvoiceStatus | 'return'>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>(
    systemSettings?.defaultListView === 'cards' ? 'cards' : 'table'
  );
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleteWarning, setDeleteWarning] = useState('');

  const docScoped = invoices.filter(inv => inv.type === docType);
  const returnsCount = docScoped.filter(inv => Boolean(inv.isReturn || inv.grandTotal < 0)).length;

  const filteredInvoices = docScoped.filter(inv => {
    const matchesSearch =
      inv.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (inv.returnAgainstNo || '').toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;
    if (statusFilter === 'all') return true;
    if (statusFilter === 'return') return Boolean(inv.isReturn || inv.grandTotal < 0);
    if (statusFilter === 'draft') return inv.status === 'draft';
    if (statusFilter === 'sent') {
      return (inv.status === 'sent' || inv.status === 'submitted' || inv.status === 'partial') && !inv.isReturn;
    }
    return inv.status === statusFilter && !inv.isReturn;
  });

  const handleEdit = (inv: Invoice) => {
    openInvoiceModal(inv.type, inv);
  };

  const handleCreate = () => {
    openInvoiceModal(docType, null);
  };

  const createLabel =
    docType === 'quote'
      ? isAr ? 'إضافة عرض سعر' : 'New Quotation'
      : docType === 'sales_order'
      ? isAr ? 'إضافة طلب مبيعات' : 'New Sales Order'
      : isAr ? 'إضافة فاتورة مبيعات' : 'New Sales Invoice';

  const searchPlaceholder =
    docType === 'quote'
      ? isAr ? 'البحث برقم عرض السعر أو اسم العميل...' : 'Search by quote # or client...'
      : docType === 'sales_order'
      ? isAr ? 'البحث برقم طلب المبيعات أو اسم العميل...' : 'Search by order # or client...'
      : isAr ? 'البحث برقم الفاتورة أو اسم العميل...' : 'Search by invoice # or client...';

  const emptyMessage =
    docType === 'quote'
      ? isAr ? 'لا توجد عروض أسعار مطابقة لبحثك' : 'No quotations matching your criteria'
      : docType === 'sales_order'
      ? isAr ? 'لا توجد طلبات مبيعات مطابقة لبحثك' : 'No sales orders matching your criteria'
      : isAr ? 'لا توجد فواتير مبيعات مطابقة لبحثك' : 'No invoices matching your criteria';

  const getStatusText = (inv: Invoice) => {
    const { status, type } = inv;
    if (type === 'quote') {
      if (status === 'draft') {
        return <span className="text-slate-600 dark:text-slate-400 font-medium">{isAr ? 'مسودة' : 'Draft'}</span>;
      }
      return <span className="text-sky-700 dark:text-sky-400 font-medium">{isAr ? 'عرض سعر معتمد' : 'Active Quote'}</span>;
    }
    if (type === 'sales_order') {
      if (status === 'draft') {
        return <span className="text-slate-600 dark:text-slate-400 font-medium">{isAr ? 'مسودة' : 'Draft'}</span>;
      }
      return <span className="text-indigo-700 dark:text-indigo-400 font-medium">{isAr ? 'قيد التنفيذ' : 'Confirmed Order'}</span>;
    }
    if (inv.isReturn || inv.grandTotal < 0) {
      if (status === 'paid' || Math.abs(inv.amountPaid) >= Math.abs(inv.grandTotal)) {
        return <span className="text-rose-700 dark:text-rose-400 font-semibold">{isAr ? 'تم رد المبلغ' : 'Refunded'}</span>;
      }
      return <span className="text-rose-600 dark:text-rose-400 font-medium">{isAr ? 'إشعار دائن / مرتجع' : 'Credit Note'}</span>;
    }
    switch (status) {
      case 'paid':
        return <span className="text-emerald-700 dark:text-emerald-400 font-medium">{isAr ? 'مسددة كلياً' : 'Paid'}</span>;
      case 'partial':
        return <span className="text-amber-700 dark:text-amber-400 font-medium">{isAr ? 'مسددة جزئياً' : 'Partial'}</span>;
      case 'overdue':
        return <span className="text-rose-700 dark:text-rose-400 font-medium">{isAr ? 'متأخرة' : 'Overdue'}</span>;
      case 'sent':
      case 'submitted':
        return <span className="text-blue-700 dark:text-blue-400 font-medium">{isAr ? 'غير مدفوعة' : 'Unpaid'}</span>;
      case 'cancelled':
        return <span className="text-rose-700 dark:text-rose-400 font-medium">{isAr ? 'ملغاة' : 'Cancelled'}</span>;
      default:
        return <span className="text-slate-600 dark:text-slate-400 font-medium">{isAr ? 'مسودة' : 'Draft'}</span>;
    }
  };

  const getStatusPlainText = (inv: Invoice) => {
    const { status, type } = inv;
    if (status === 'cancelled') return isAr ? 'ملغاة' : 'Cancelled';
    if (type === 'quote') return status === 'draft' ? (isAr ? 'مسودة' : 'Draft') : (isAr ? 'عرض سعر معتمد' : 'Active Quote');
    if (type === 'sales_order') return status === 'draft' ? (isAr ? 'مسودة' : 'Draft') : (isAr ? 'قيد التنفيذ' : 'Confirmed Order');
    if (inv.isReturn || inv.grandTotal < 0) return status === 'paid' ? (isAr ? 'مرتجع (تم رد المبلغ)' : 'Refunded Return') : (isAr ? 'إشعار دائن / مرتجع' : 'Credit Note');
    switch (status) {
      case 'paid': return isAr ? 'مسددة كلياً' : 'Paid';
      case 'partial': return isAr ? 'مسددة جزئياً' : 'Partial';
      case 'overdue': return isAr ? 'متأخرة' : 'Overdue';
      case 'sent':
      case 'submitted': return isAr ? 'غير مدفوعة' : 'Unpaid';
      default: return isAr ? 'مسودة' : 'Draft';
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const visibleSelectedCount = filteredInvoices.filter(inv => selectedIds.has(inv.id)).length;
  const allVisibleSelected = filteredInvoices.length > 0 && visibleSelectedCount === filteredInvoices.length;

  const handleToggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredInvoices.forEach(inv => next.delete(inv.id));
        return next;
      });
    } else {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredInvoices.forEach(inv => next.add(inv.id));
        return next;
      });
    }
  };

  const buildExportData = () => {
    const records = getExportRecords(filteredInvoices, selectedIds);
    const title =
      docType === 'quote'
        ? isAr ? 'عروض الأسعار' : 'Quotations'
        : docType === 'sales_order'
        ? isAr ? 'طلبات المبيعات' : 'Sales Orders'
        : isAr ? 'فواتير المبيعات' : 'Sales Invoices';
    const columns = [
      { header: isAr ? 'رقم المستند' : 'Document #', key: 'number' },
      { header: isAr ? 'العميل' : 'Client', key: 'clientName' },
      { header: isAr ? 'تاريخ الإصدار' : 'Issue Date', key: 'issueDate' },
      { header: isAr ? 'تاريخ الاستحقاق' : 'Due Date', key: 'dueDate' },
      { header: isAr ? 'الصافي' : 'Subtotal', key: 'subtotal' },
      { header: isAr ? 'الضريبة' : 'VAT', key: 'totalTax' },
      { header: isAr ? 'الإجمالي' : 'Grand Total', key: 'grandTotal' },
      ...(docType === 'invoice' ? [{ header: isAr ? 'المسدد' : 'Paid', key: 'amountPaid' }] : []),
      { header: isAr ? 'الحالة' : 'Status', key: 'statusLabel' }
    ];
    const rows = records.map(r => ({
      number: r.number,
      clientName: r.clientName,
      issueDate: r.issueDate,
      dueDate: r.dueDate,
      subtotal: r.subtotal,
      totalTax: r.totalTax,
      grandTotal: r.grandTotal,
      amountPaid: r.amountPaid,
      statusLabel: getStatusPlainText(r)
    }));
    return { title, columns, rows };
  };

  const handleExportExcel = () => {
    const { title, columns, rows } = buildExportData();
    exportToExcel({
      fileName: `${docType}-${new Date().toISOString().split('T')[0]}`,
      sheetName: title,
      columns,
      rows,
      isAr
    });
  };

  const handleExportPdf = () => {
    const { title, columns, rows } = buildExportData();
    triggerPdfExport({
      title,
      companyName: settings.name,
      companyNameEn: settings.nameEn,
      taxNumber: settings.taxNumber,
      isAr,
      columns,
      rows
    });
  };

  const handleDeleteSelected = () => {
    const idsToDelete = filteredInvoices.filter(inv => selectedIds.has(inv.id)).map(inv => inv.id);
    if (idsToDelete.length === 0) return;
    setDeleteWarning('');
    const deletedIds: string[] = [];
    let blockedCount = 0;
    let mustCancelCount = 0;
    let noPermCount = 0;
    idsToDelete.forEach(id => {
      const res = deleteInvoice(id);
      if (res.ok) deletedIds.push(id);
      else if (res.reason === 'must_cancel_first') mustCancelCount += 1;
      else if (res.reason === 'no_permission') noPermCount += 1;
      else blockedCount += 1;
    });
    const warnings: string[] = [];
    if (noPermCount > 0) {
      warnings.push(
        isAr
          ? 'ليست لديك صلاحية حذف مستندات المبيعات.'
          : 'You do not have permission to delete sales documents.'
      );
    }
    if (mustCancelCount > 0) {
      warnings.push(
        isAr
          ? `تم تخطي حذف ${mustCancelCount} مستند معتمد — يجب إلغاء المستند أولاً قبل حذفه.`
          : `Skipped ${mustCancelCount} submitted document(s) — documents must be cancelled before deletion.`
      );
    }
    if (blockedCount > 0) {
      warnings.push(
        isAr
          ? `تم تخطي حذف ${blockedCount} مستند لوجود دفعات مالية مرتبطة به. افتح المستند لإلغائه أو عمل مرتجع.`
          : `Skipped ${blockedCount} document(s) with active payments. Open the invoice to cancel or create a return.`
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
  };

  return (
    <div className="space-y-4">
      {/* Top Filter and Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute top-2.5 start-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:border-indigo-500"
          />
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              statusFilter === 'all'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {isAr ? 'الكل' : 'All'}
          </button>

          {docType === 'invoice' ? (
            <>
              <button
                onClick={() => setStatusFilter('paid')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === 'paid'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isAr ? 'المسددة' : 'Paid'}
              </button>
              <button
                onClick={() => setStatusFilter('sent')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === 'sent'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isAr ? 'معلقة' : 'Pending'}
              </button>
              <button
                onClick={() => setStatusFilter('overdue')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === 'overdue'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isAr ? 'متأخرة' : 'Overdue'}
              </button>
              <button
                onClick={() => setStatusFilter('draft')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === 'draft'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isAr ? 'مسودة' : 'Draft'}
              </button>
              <button
                onClick={() => setStatusFilter('return')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === 'return'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                }`}
              >
                <RotateCcw className="w-3 h-3" />
                <span>{isAr ? 'مرتجعات' : 'Returns'}</span>
                {returnsCount > 0 && (
                  <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${
                    statusFilter === 'return'
                      ? 'bg-rose-500 text-white'
                      : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                  }`}>
                    {returnsCount}
                  </span>
                )}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setStatusFilter('submitted')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === 'submitted'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isAr ? 'معتمدة' : 'Confirmed'}
              </button>
              <button
                onClick={() => setStatusFilter('draft')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === 'draft'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isAr ? 'مسودة' : 'Draft'}
              </button>
            </>
          )}
        </div>

        {/* View Mode & Dedicated Create CTA */}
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
            onClick={handleCreate}
            className="flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{createLabel}</span>
          </button>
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

      <SelectionExportBar
        totalCount={filteredInvoices.length}
        selectedCount={visibleSelectedCount}
        onToggleSelectAll={handleToggleSelectAll}
        onClearSelection={() => setSelectedIds(new Set())}
        onExportExcel={handleExportExcel}
        onExportPdf={handleExportPdf}
        onDeleteSelected={canDeleteSales ? handleDeleteSelected : undefined}
        isAr={isAr}
      />

      {viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredInvoices.length === 0 ? (
            <div className="col-span-full py-12 text-center text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>{emptyMessage}</p>
            </div>
          ) : (
            filteredInvoices.map(inv => {
              const isSelected = selectedIds.has(inv.id);
              const isRet = Boolean(inv.isReturn || inv.grandTotal < 0);
              return (
              <div
                key={inv.id}
                onClick={() => handleEdit(inv)}
                className={`p-4 bg-white dark:bg-slate-900 border rounded-xl space-y-3 transition-colors shadow-xs cursor-pointer ${
                  isSelected
                    ? 'border-indigo-500 ring-1 ring-indigo-500/30 bg-indigo-50/20 dark:bg-indigo-950/10'
                    : isRet
                    ? 'border-rose-200 dark:border-rose-900/60 hover:border-rose-400'
                    : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onClick={e => e.stopPropagation()}
                      onChange={() => toggleSelect(inv.id)}
                      className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`font-mono font-bold text-xs ${isRet ? 'text-rose-600 dark:text-rose-400' : 'text-indigo-600 dark:text-indigo-400'}`}>
                          {inv.number}
                        </span>
                        {isRet && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[10px] font-bold">
                            {isAr ? 'مرتجع' : 'Return'}
                          </span>
                        )}
                      </div>
                      {inv.returnAgainstNo && (
                        <div className="text-[10px] text-rose-500 font-mono mt-0.5">
                          {isAr ? `مقابل: ${inv.returnAgainstNo}` : `Against: ${inv.returnAgainstNo}`}
                        </div>
                      )}
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {isAr ? 'تاريخ الإصدار:' : 'Date:'} {inv.issueDate}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {getStatusText(inv)}
                  </div>
                </div>

                <div>
                  <div className="font-bold text-sm text-slate-900 dark:text-white">
                    {inv.clientName}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {isAr ? 'الاستحقاق / الصلاحية:' : 'Due:'} {inv.dueDate}
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between text-xs">
                  {inv.type === 'invoice' ? (
                    <div>
                      <span className="text-[11px] text-slate-400 block">{isRet ? (isAr ? 'المسترد' : 'Refunded') : (isAr ? 'المسدد' : 'Paid')}</span>
                      <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(inv.amountPaid)}
                      </span>
                    </div>
                  ) : (
                    <div>
                      <span className="text-[11px] text-slate-400 block">{isAr ? 'البنود' : 'Items'}</span>
                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                        {inv.items.length}
                      </span>
                    </div>
                  )}
                  <div className="text-end">
                    <span className="text-[11px] text-slate-400 block">{isAr ? 'الإجمالي' : 'Total'}</span>
                    <span className={`font-mono font-bold text-base ${isRet ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>
                      {formatCurrency(inv.grandTotal)}
                    </span>
                  </div>
                </div>
              </div>
              );
            })
          )}
        </div>
      ) : (
        /* Documents Table */
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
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
                  <th className="py-3 px-4 text-start font-semibold">{isAr ? 'رقم المستند' : 'Document #'}</th>
                  <th className="py-3 px-4 text-start font-semibold">{isAr ? 'العميل' : 'Client'}</th>
                  <th className="py-3 px-4 text-start font-semibold">{isAr ? 'تاريخ الإصدار' : 'Issue Date'}</th>
                  <th className="py-3 px-4 text-start font-semibold">{isAr ? 'الاستحقاق / الصلاحية' : 'Due Date'}</th>
                  <th className="py-3 px-4 text-end font-semibold">{isAr ? 'الإجمالي' : 'Total'}</th>
                  {docType === 'invoice' && (
                    <th className="py-3 px-4 text-end font-semibold">{isAr ? 'المسدد' : 'Paid'}</th>
                  )}
                  <th className="py-3 px-4 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={docType === 'invoice' ? 8 : 7} className="py-12 text-center text-slate-400 dark:text-slate-500">
                      <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p>{emptyMessage}</p>
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map(inv => {
                    const isSelected = selectedIds.has(inv.id);
                    const isRet = Boolean(inv.isReturn || inv.grandTotal < 0);
                    return (
                    <tr
                      key={inv.id}
                      onClick={() => handleEdit(inv)}
                      className={`transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-50/40 dark:bg-indigo-950/20'
                          : isRet
                          ? 'bg-rose-50/30 dark:bg-rose-950/10 hover:bg-rose-50/60 dark:hover:bg-rose-950/20'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                      }`}
                    >
                      <td className="py-3.5 px-3 text-center" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(inv.id)}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`font-mono font-medium ${isRet ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>
                            {inv.number}
                          </span>
                          {isRet && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[10px] font-bold">
                              {isAr ? 'مرتجع' : 'Return'}
                            </span>
                          )}
                        </div>
                        {inv.returnAgainstNo && (
                          <div className="text-[10px] text-rose-500 font-mono mt-0.5">
                            {isAr ? `مقابل: ${inv.returnAgainstNo}` : `Ref: ${inv.returnAgainstNo}`}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-800 dark:text-slate-200">
                        {inv.clientName}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 tabular-nums">
                        {inv.issueDate}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 tabular-nums">
                        {inv.dueDate}
                      </td>
                      <td className={`py-3.5 px-4 text-end font-bold tabular-nums ${isRet ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>
                        {formatCurrency(inv.grandTotal)}
                      </td>
                      {docType === 'invoice' && (
                        <td className="py-3.5 px-4 text-end text-slate-600 dark:text-slate-400 tabular-nums">
                          {formatCurrency(inv.amountPaid)}
                        </td>
                      )}
                      <td className="py-3.5 px-4 text-center">
                        {getStatusText(inv)}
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
    </div>
  );
};
