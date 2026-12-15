import React, { useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { InventoryItem } from '../../types/erp';
import { getItemWarehouseQuantity, getStockEntryLines } from './stockLogic';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { exportToExcel, getExportRecords, triggerPdfExport } from '../../utils/exportUtils';
import {
  Boxes,
  Coins,
  Search,
  RotateCcw,
  FileSpreadsheet,
  FileDown,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  X,
  Warehouse as WarehouseIcon,
  Calendar
} from 'lucide-react';

interface StockBalanceRow {
  rowId: string;
  item: InventoryItem;
  warehouseId: string;
  warehouseName: string;
  warehouseCode: string;
  openingQty: number;
  inQty: number;
  outQty: number;
  balanceQty: number;
  valuationRate: number;
  balanceValue: number;
  saleValue: number;
  status: 'in_stock' | 'low_stock' | 'out_of_stock';
}

export const StockBalanceTab: React.FC = () => {
  const {
    inventory,
    warehouses,
    stockEntries,
    stockReconciliations,
    invoices,
    purchaseInvoices,
    posInvoices,
    settings,
    activeCompany,
    formatCurrency,
    language
  } = useErp();

  const isAr = language === 'ar';
  const defaultWhId = warehouses.find(w => w.isDefault)?.id || warehouses[0]?.id || 'wh-main';

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [stockStatusFilter, setStockStatusFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock' | 'non_zero'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [groupMode, setGroupMode] = useState<'detailed' | 'summary'>('detailed');

  // Selection & Ledger Detail Drawer
  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(new Set());
  const [inspectRow, setInspectRow] = useState<StockBalanceRow | null>(null);

  const productItems = useMemo(() => inventory.filter(i => i.type !== 'service'), [inventory]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    productItems.forEach(i => {
      if (i.category) set.add(i.category);
    });
    return Array.from(set);
  }, [productItems]);

  const scopedWarehouses = useMemo(
    () =>
      warehouseFilter === 'all'
        ? warehouses
        : warehouses.filter(w => w.id === warehouseFilter),
    [warehouses, warehouseFilter]
  );

  // Build normalized movement ledger events per (itemId, warehouseId)
  const movementStatsByPair = useMemo(() => {
    const startBound = dateFrom || '0000-01-01';
    const endBound = dateTo || '9999-12-31';

    type PairStats = {
      inInRange: number;
      outInRange: number;
      afterEndNetDelta: number;
    };

    const map = new Map<string, PairStats>();
    const touch = (itemId: string, whId: string): PairStats => {
      const k = `${itemId}::${whId}`;
      let obj = map.get(k);
      if (!obj) {
        obj = { inInRange: 0, outInRange: 0, afterEndNetDelta: 0 };
        map.set(k, obj);
      }
      return obj;
    };

    const recordMovement = (itemId: string, whId: string, date: string, delta: number) => {
      if (!itemId || !whId || !delta) return;
      const d = (date || '').slice(0, 10);
      const st = touch(itemId, whId);
      if (d > endBound) {
        st.afterEndNetDelta += delta;
      } else if (d >= startBound && d <= endBound) {
        if (delta > 0) st.inInRange += delta;
        else st.outInRange += Math.abs(delta);
      }
    };

    // 1. Stock Entries
    stockEntries.forEach(entry => {
      const lines = getStockEntryLines(entry);
      lines.forEach(l => {
        const qty = Number(l.quantity) || 0;
        if (!qty) return;
        if (entry.type === 'receipt' && entry.targetWarehouseId) {
          recordMovement(l.itemId, entry.targetWarehouseId, entry.date, qty);
        } else if (entry.type === 'issue' && entry.sourceWarehouseId) {
          recordMovement(l.itemId, entry.sourceWarehouseId, entry.date, -qty);
        } else if (entry.type === 'transfer' && entry.sourceWarehouseId && entry.targetWarehouseId) {
          recordMovement(l.itemId, entry.sourceWarehouseId, entry.date, -qty);
          recordMovement(l.itemId, entry.targetWarehouseId, entry.date, qty);
        }
      });
    });

    // 2. Submitted Stock Reconciliations
    stockReconciliations
      .filter(r => r.status === 'submitted')
      .forEach(rec => {
        rec.items.forEach(line => {
          const diff = Number(line.qtyDifference) || (Number(line.qty) - Number(line.currentQty));
          recordMovement(line.itemId, line.warehouseId, rec.postingDate, diff);
        });
      });

    // 3. Sales Invoices (issued invoices reduce default warehouse stock)
    invoices
      .filter(inv => inv.type === 'invoice' && inv.status !== 'draft' && inv.status !== 'cancelled')
      .forEach(inv => {
        inv.items.forEach(line => {
          if (!line.productId) return;
          const itemObj = productItems.find(p => p.id === line.productId);
          const whId = line.warehouseId || inv.warehouseId || itemObj?.warehouseId || defaultWhId;
          recordMovement(line.productId, whId, inv.issueDate, -(Number(line.quantity) || 0));
        });
      });

    // 4. Purchase Invoices (increase default warehouse stock)
    purchaseInvoices
      .filter(
        bill =>
          (bill.docType || 'purchase_invoice') === 'purchase_invoice' &&
          bill.status !== 'draft' &&
          bill.status !== 'cancelled'
      )
      .forEach(bill => {
        bill.items.forEach(line => {
          if (!line.productId) return;
          const itemObj = productItems.find(p => p.id === line.productId);
          const whId = line.warehouseId || bill.warehouseId || itemObj?.warehouseId || defaultWhId;
          recordMovement(line.productId, whId, bill.billDate, Number(line.quantity) || 0);
        });
      });

    // 5. POS Invoices
    posInvoices
      .filter(p => p.status !== 'held')
      .forEach(p => {
        p.items.forEach(line => {
          if (!line.productId) return;
          const itemObj = productItems.find(it => it.id === line.productId);
          const whId = p.warehouseId || itemObj?.warehouseId || defaultWhId;
          recordMovement(line.productId, whId, p.postingDate, -(Number(line.quantity) || 0));
        });
      });

    return map;
  }, [stockEntries, stockReconciliations, invoices, purchaseInvoices, posInvoices, productItems, defaultWhId, dateFrom, dateTo]);

  // Compute Stock Balance rows
  const allBalanceRows = useMemo<StockBalanceRow[]>(() => {
    const rows: StockBalanceRow[] = [];

    if (groupMode === 'detailed') {
      productItems.forEach(item => {
        scopedWarehouses.forEach(wh => {
          const currentWhQty = getItemWarehouseQuantity(item, wh.id, warehouses);
          const stats = movementStatsByPair.get(`${item.id}::${wh.id}`) || {
            inInRange: 0,
            outInRange: 0,
            afterEndNetDelta: 0
          };
          const balanceQty = dateTo
            ? Math.max(0, Math.round((currentWhQty - stats.afterEndNetDelta) * 1000) / 1000)
            : currentWhQty;
          const inQty = Math.round(stats.inInRange * 1000) / 1000;
          const outQty = Math.round(stats.outInRange * 1000) / 1000;
          const openingQty = Math.max(0, Math.round((balanceQty - inQty + outQty) * 1000) / 1000);
          const rate = Number(item.costPrice) || 0;
          const minAlert = Number(item.minStockAlert) || 5;
          const status: StockBalanceRow['status'] =
            balanceQty <= 0 ? 'out_of_stock' : balanceQty <= minAlert ? 'low_stock' : 'in_stock';

          rows.push({
            rowId: `${item.id}::${wh.id}`,
            item,
            warehouseId: wh.id,
            warehouseName: wh.name,
            warehouseCode: wh.code,
            openingQty,
            inQty,
            outQty,
            balanceQty,
            valuationRate: rate,
            balanceValue: Math.round(balanceQty * rate * 100) / 100,
            saleValue: Math.round(balanceQty * (Number(item.salePrice) || 0) * 100) / 100,
            status
          });
        });
      });
    } else {
      productItems.forEach(item => {
        let balanceQty = 0;
        let inQty = 0;
        let outQty = 0;
        scopedWarehouses.forEach(wh => {
          const currentWhQty = getItemWarehouseQuantity(item, wh.id, warehouses);
          const stats = movementStatsByPair.get(`${item.id}::${wh.id}`) || {
            inInRange: 0,
            outInRange: 0,
            afterEndNetDelta: 0
          };
          const whBal = dateTo ? Math.max(0, currentWhQty - stats.afterEndNetDelta) : currentWhQty;
          balanceQty += whBal;
          inQty += stats.inInRange;
          outQty += stats.outInRange;
        });
        balanceQty = Math.round(balanceQty * 1000) / 1000;
        inQty = Math.round(inQty * 1000) / 1000;
        outQty = Math.round(outQty * 1000) / 1000;
        const openingQty = Math.max(0, Math.round((balanceQty - inQty + outQty) * 1000) / 1000);
        const rate = Number(item.costPrice) || 0;
        const minAlert = Number(item.minStockAlert) || 5;
        const status: StockBalanceRow['status'] =
          balanceQty <= 0 ? 'out_of_stock' : balanceQty <= minAlert ? 'low_stock' : 'in_stock';

        rows.push({
          rowId: `${item.id}::summary`,
          item,
          warehouseId: warehouseFilter,
          warehouseName:
            warehouseFilter === 'all'
              ? isAr ? `كل المستودعات (${scopedWarehouses.length})` : `All Warehouses (${scopedWarehouses.length})`
              : scopedWarehouses[0]?.name || '—',
          warehouseCode: warehouseFilter === 'all' ? 'ALL' : scopedWarehouses[0]?.code || '',
          openingQty,
          inQty,
          outQty,
          balanceQty,
          valuationRate: rate,
          balanceValue: Math.round(balanceQty * rate * 100) / 100,
          saleValue: Math.round(balanceQty * (Number(item.salePrice) || 0) * 100) / 100,
          status
        });
      });
    }

    return rows;
  }, [productItems, scopedWarehouses, warehouses, movementStatsByPair, groupMode, warehouseFilter, dateTo, isAr]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allBalanceRows.filter(row => {
      if (categoryFilter !== 'all' && row.item.category !== categoryFilter) return false;
      if (stockStatusFilter === 'non_zero' && row.balanceQty <= 0) return false;
      if (
        stockStatusFilter !== 'all' &&
        stockStatusFilter !== 'non_zero' &&
        row.status !== stockStatusFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        row.item.name.toLowerCase().includes(q) ||
        row.item.sku.toLowerCase().includes(q) ||
        (row.item.barcode || '').toLowerCase().includes(q) ||
        row.item.category.toLowerCase().includes(q) ||
        row.warehouseName.toLowerCase().includes(q)
      );
    });
  }, [allBalanceRows, searchQuery, categoryFilter, stockStatusFilter]);

  // Selection & Export
  const toggleSelect = (rowId: string) => {
    setSelectedRowIds(prev => {
      const next = new Set(prev);
      if (next.has(rowId)) next.delete(rowId);
      else next.add(rowId);
      return next;
    });
  };
  const visibleSelectedCount = filteredRows.filter(r => selectedRowIds.has(r.rowId)).length;
  const allVisibleSelected = filteredRows.length > 0 && visibleSelectedCount === filteredRows.length;
  const handleToggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedRowIds(prev => {
        const next = new Set(prev);
        filteredRows.forEach(r => next.delete(r.rowId));
        return next;
      });
    } else {
      setSelectedRowIds(prev => {
        const next = new Set(prev);
        filteredRows.forEach(r => next.add(r.rowId));
        return next;
      });
    }
  };

  const buildExportPayload = () => {
    const records = getExportRecords(
      filteredRows.map(r => ({ ...r, id: r.rowId })),
      selectedRowIds
    );
    const title = isAr ? 'تقرير رصيد المخزون (Stock Balance)' : 'Stock Balance Report';
    const columns = [
      { header: isAr ? 'كود الصنف' : 'SKU', key: 'sku' },
      { header: isAr ? 'اسم الصنف' : 'Item Name', key: 'itemName' },
      { header: isAr ? 'التصنيف' : 'Category', key: 'category' },
      { header: isAr ? 'المستودع' : 'Warehouse', key: 'warehouseName' },
      { header: isAr ? 'الوحدة' : 'Unit', key: 'unit' },
      { header: isAr ? 'رصيد أول المدة' : 'Opening Qty', key: 'openingQty' },
      { header: isAr ? 'الوارد' : 'In Qty', key: 'inQty' },
      { header: isAr ? 'المنصرف' : 'Out Qty', key: 'outQty' },
      { header: isAr ? 'الرصيد الحالي' : 'Balance Qty', key: 'balanceQty' },
      { header: isAr ? 'تكلفة الوحدة' : 'Valuation Rate', key: 'valuationRate' },
      { header: isAr ? 'قيمة الرصيد بالتكلفة' : 'Balance Value', key: 'balanceValue' },
      { header: isAr ? 'القيمة البيعية' : 'Retail Value', key: 'saleValue' }
    ];
    const rows = records.map(r => ({
      sku: r.item.sku,
      itemName: r.item.name,
      category: r.item.category || '-',
      warehouseName: r.warehouseName,
      unit: r.item.unit,
      openingQty: r.openingQty,
      inQty: r.inQty,
      outQty: r.outQty,
      balanceQty: r.balanceQty,
      valuationRate: r.valuationRate,
      balanceValue: r.balanceValue,
      saleValue: r.saleValue
    }));
    return { title, columns, rows };
  };

  const handleExportExcel = () => {
    const { title, columns, rows } = buildExportPayload();
    exportToExcel({
      fileName: `stock-balance-${activeCompany.abbr || 'erp'}-${new Date().toISOString().split('T')[0]}`,
      sheetName: title,
      columns,
      rows,
      isAr
    });
  };

  const handleExportPdf = () => {
    const { title, columns, rows } = buildExportPayload();
    const whLabel =
      warehouseFilter === 'all'
        ? isAr ? 'كل المستودعات' : 'All Warehouses'
        : warehouses.find(w => w.id === warehouseFilter)?.name || '';
    triggerPdfExport({
      title,
      subtitle: `${whLabel}${dateFrom || dateTo ? ` | ${dateFrom || '...'} → ${dateTo || '...'}` : ''}`,
      companyName: settings.name,
      companyNameEn: settings.nameEn,
      taxNumber: settings.taxNumber,
      isAr,
      columns,
      rows
    });
  };

  const totalBalanceQty = filteredRows.reduce((s, r) => s + r.balanceQty, 0);
  const totalBalanceValue = filteredRows.reduce((s, r) => s + r.balanceValue, 0);
  const totalSaleValue = filteredRows.reduce((s, r) => s + r.saleValue, 0);
  const lowOrOutCount = filteredRows.filter(r => r.status !== 'in_stock').length;

  const resetFilters = () => {
    setSearchQuery('');
    setWarehouseFilter('all');
    setCategoryFilter('all');
    setStockStatusFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>{isAr ? 'إجمالي الكمية المتاحة' : 'Total Balance Qty'}</span>
            <Boxes className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-xl font-bold font-mono text-slate-900 dark:text-white tabular-nums">
            {totalBalanceQty}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {filteredRows.length} {isAr ? 'سجل مطابق للفلاتر' : 'filtered rows'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>{isAr ? 'قيمة الرصيد بالتكلفة' : 'Total Balance Value'}</span>
            <Coins className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums truncate">
            {formatCurrency(totalBalanceValue)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {isAr ? 'وفق تكلفة التقييم الحالية' : 'At current valuation rate'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>{isAr ? 'القيمة البيعية التقديرية' : 'Estimated Retail Value'}</span>
            <Coins className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-xl font-bold font-mono text-slate-900 dark:text-white tabular-nums truncate">
            {formatCurrency(totalSaleValue)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {isAr ? 'بسعر البيع المسجل للأصناف' : 'At catalog sale price'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>{isAr ? 'نواقص وأرصدة منخفضة' : 'Low / Out of Stock'}</span>
            <AlertTriangle className={`w-4 h-4 ${lowOrOutCount > 0 ? 'text-amber-500' : 'text-slate-400'}`} />
          </div>
          <div className={`text-xl font-bold font-mono ${lowOrOutCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'}`}>
            {lowOrOutCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {isAr ? 'أصناف تحتاج إعادة تزويد' : 'Rows below alert level'}
          </div>
        </div>
      </div>

      {/* Comprehensive Filters & Export Bar */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              {isAr ? 'فلاتر أرصدة المخزون واستخراج البيانات' : 'Stock Balance Filters & Data Export'}
            </h3>
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-[11px]">
              <button
                type="button"
                onClick={() => setGroupMode('detailed')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  groupMode === 'detailed'
                    ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 font-semibold shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {isAr ? 'تفصيلي بالمستودع' : 'By Warehouse'}
              </button>
              <button
                type="button"
                onClick={() => setGroupMode('summary')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  groupMode === 'summary'
                    ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 font-semibold shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {isAr ? 'مجمّع بالصنف' : 'Item Summary'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={filteredRows.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 disabled:opacity-40 transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{isAr ? 'استخراج Excel' : 'Export Excel'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={filteredRows.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 disabled:opacity-40 transition-colors"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>{isAr ? 'استخراج PDF' : 'Export PDF'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          {/* Search */}
          <div className="relative lg:col-span-2">
            <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={isAr ? 'ابحث باسم الصنف، SKU، الباركود، المستودع...' : 'Search item, SKU, barcode, warehouse...'}
              className={`w-full py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white ${
                isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
              }`}
            />
          </div>

          {/* Warehouse Filter */}
          <select
            value={warehouseFilter}
            onChange={e => setWarehouseFilter(e.target.value)}
            className="px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
          >
            <option value="all">{isAr ? 'المستودع: الكل' : 'Warehouse: All'}</option>
            {warehouses.map(w => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.code})
              </option>
            ))}
          </select>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
            className="px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
          >
            <option value="all">{isAr ? 'التصنيف: الكل' : 'Category: All'}</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {/* Balance Status Filter */}
          <select
            value={stockStatusFilter}
            onChange={e =>
              setStockStatusFilter(
                e.target.value as 'all' | 'in_stock' | 'low_stock' | 'out_of_stock' | 'non_zero'
              )
            }
            className="px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
          >
            <option value="all">{isAr ? 'الحالة: الكل' : 'Status: All'}</option>
            <option value="non_zero">{isAr ? 'أرصدة أكبر من صفر' : 'Balance > 0 Only'}</option>
            <option value="in_stock">{isAr ? 'متوفر' : 'In Stock'}</option>
            <option value="low_stock">{isAr ? 'رصيد منخفض' : 'Low Stock'}</option>
            <option value="out_of_stock">{isAr ? 'نفد الرصيد (0)' : 'Out of Stock (0)'}</option>
          </select>

          {/* Reset Filters */}
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isAr ? 'إعادة ضبط' : 'Reset'}</span>
          </button>
        </div>

        {/* Date Range Row */}
        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
          <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
            <Calendar className="w-3.5 h-3.5" />
            <span>{isAr ? 'فترة احتساب الحركة:' : 'Movement Period:'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-slate-400">{isAr ? 'من' : 'From'}</span>
            <input
              type="date"
              value={dateFrom}
              onChange={e => setDateFrom(e.target.value)}
              className="px-2.5 py-1 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-slate-400">{isAr ? 'إلى' : 'To'}</span>
            <input
              type="date"
              value={dateTo}
              onChange={e => setDateTo(e.target.value)}
              className="px-2.5 py-1 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Selection Export Bar */}
      <SelectionExportBar
        totalCount={filteredRows.length}
        selectedCount={visibleSelectedCount}
        onToggleSelectAll={handleToggleSelectAll}
        onClearSelection={() => setSelectedRowIds(new Set())}
        onExportExcel={handleExportExcel}
        onExportPdf={handleExportPdf}
        isAr={isAr}
      />

      {/* Stock Balance Table */}
      {filteredRows.length === 0 ? (
        <div className="p-10 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
          <Boxes className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            {isAr ? 'لا توجد أرصدة مخزون مطابقة للفلاتر المحددة' : 'No stock balance records match your filters'}
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={handleToggleSelectAll}
                      className="w-4 h-4 rounded border-slate-300 text-indigo-600 cursor-pointer"
                    />
                  </th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الكود (SKU)' : 'SKU'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'اسم الصنف' : 'Item Name'}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'المستودع' : 'Warehouse'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الوحدة' : 'Unit'}</th>
                  <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'أول المدة' : 'Opening Qty'}</th>
                  <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الوارد' : 'In Qty'}</th>
                  <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المنصرف' : 'Out Qty'}</th>
                  <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الرصيد' : 'Balance Qty'}</th>
                  <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'سعر التقييم' : 'Valuation Rate'}</th>
                  <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'قيمة الرصيد' : 'Balance Value'}</th>
                  <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredRows.map(row => {
                  const isSelected = selectedRowIds.has(row.rowId);
                  return (
                    <tr
                      key={row.rowId}
                      onClick={() => setInspectRow(row)}
                      className={`transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-50/40 dark:bg-indigo-950/20'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-2.5 px-3 text-center" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(row.rowId)}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 cursor-pointer"
                        />
                      </td>
                      <td className="py-2.5 px-3 font-mono font-medium text-slate-600 dark:text-slate-300">
                        {row.item.sku}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900 dark:text-white">{row.item.name}</div>
                        <div className="text-[10px] text-slate-400">{row.item.category || '—'}</div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                        <div>{row.warehouseName}</div>
                        {row.warehouseCode && row.warehouseCode !== 'ALL' && (
                          <div className="text-[10px] font-mono text-slate-400">{row.warehouseCode}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center text-slate-600 dark:text-slate-400">
                        {row.item.unit}
                      </td>
                      <td className="py-2.5 px-3 text-end font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                        {row.openingQty}
                      </td>
                      <td className="py-2.5 px-3 text-end font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {row.inQty > 0 ? `+${row.inQty}` : 0}
                      </td>
                      <td className="py-2.5 px-3 text-end font-mono text-rose-600 dark:text-rose-400 tabular-nums">
                        {row.outQty > 0 ? `-${row.outQty}` : 0}
                      </td>
                      <td className="py-2.5 px-3 text-end font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                        {row.balanceQty}
                      </td>
                      <td className="py-2.5 px-3 text-end font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                        {formatCurrency(row.valuationRate)}
                      </td>
                      <td className="py-2.5 px-3 text-end font-mono font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                        {formatCurrency(row.balanceValue)}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {row.status === 'in_stock' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{isAr ? 'متوفر' : 'In Stock'}</span>
                          </span>
                        )}
                        {row.status === 'low_stock' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400">
                            <AlertTriangle className="w-3 h-3" />
                            <span>{isAr ? 'منخفض' : 'Low'}</span>
                          </span>
                        )}
                        {row.status === 'out_of_stock' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400">
                            <XCircle className="w-3 h-3" />
                            <span>{isAr ? 'نفد' : 'Out'}</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 font-bold text-slate-900 dark:text-white">
                  <td colSpan={5} className="py-3 px-3 text-start">
                    {isAr ? 'الإجمالي الكلي للنتائج المفلترة' : 'Filtered Totals'}
                  </td>
                  <td className="py-3 px-3 text-end font-mono tabular-nums">
                    {Math.round(filteredRows.reduce((s, r) => s + r.openingQty, 0) * 1000) / 1000}
                  </td>
                  <td className="py-3 px-3 text-end font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                    +{Math.round(filteredRows.reduce((s, r) => s + r.inQty, 0) * 1000) / 1000}
                  </td>
                  <td className="py-3 px-3 text-end font-mono text-rose-600 dark:text-rose-400 tabular-nums">
                    -{Math.round(filteredRows.reduce((s, r) => s + r.outQty, 0) * 1000) / 1000}
                  </td>
                  <td className="py-3 px-3 text-end font-mono tabular-nums">
                    {Math.round(totalBalanceQty * 1000) / 1000}
                  </td>
                  <td className="py-3 px-3 text-end">—</td>
                  <td className="py-3 px-3 text-end font-mono text-indigo-600 dark:text-indigo-400 tabular-nums">
                    {formatCurrency(totalBalanceValue)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Quick Item Warehouse Distribution Drawer/Modal on Row Click */}
      {inspectRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">{inspectRow.item.name}</h4>
                <p className="text-[11px] font-mono text-slate-500">
                  {inspectRow.item.sku} • {inspectRow.item.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectRow(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <div className="text-[11px] text-slate-500">{isAr ? 'الرصيد المحدد' : 'Selected Balance'}</div>
                  <div className="text-base font-bold font-mono text-slate-900 dark:text-white mt-0.5">
                    {inspectRow.balanceQty} {inspectRow.item.unit}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <div className="text-[11px] text-slate-500">{isAr ? 'التكلفة' : 'Valuation'}</div>
                  <div className="text-base font-bold font-mono text-indigo-600 dark:text-indigo-400 mt-0.5">
                    {formatCurrency(inspectRow.balanceValue)}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <div className="text-[11px] text-slate-500">{isAr ? 'السعر البيعي' : 'Retail Value'}</div>
                  <div className="text-base font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {formatCurrency(inspectRow.saleValue)}
                  </div>
                </div>
              </div>

              <div>
                <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2 flex items-center gap-1.5">
                  <WarehouseIcon className="w-3.5 h-3.5 text-indigo-500" />
                  <span>{isAr ? 'توزيع الرصيد على كافة المستودعات' : 'Balance Across All Warehouses'}</span>
                </h5>
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
                  {warehouses.map(wh => {
                    const qty = getItemWarehouseQuantity(inspectRow.item, wh.id, warehouses);
                    return (
                      <div key={wh.id} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">{wh.name}</span>
                          <span className="mx-1.5 font-mono text-[10px] text-slate-400">({wh.code})</span>
                        </div>
                        <div className="font-mono font-bold text-slate-900 dark:text-white">
                          {qty} {inspectRow.item.unit}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
