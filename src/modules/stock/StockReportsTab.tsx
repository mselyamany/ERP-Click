import React, { useState } from 'react';
import { useErp } from '../../context/ErpContext';
import {
  calculateWarehouseInventorySummary,
  getItemWarehouseBalances,
  getItemWarehouseQuantity,
  getStockEntryLines,
  formatStockEntryItemsSummary
} from './stockLogic';
import { Printer, Search, FileSpreadsheet, FileDown } from 'lucide-react';
import {
  ReportDateRangeFilter,
  isDateInRange,
  formatReportPeriodLabel
} from '../../components/Common/ReportDateRangeFilter';
import { CustomReportsSection } from '../../components/Common/CustomReportsSection';
import { exportToExcel, triggerPdfExport } from '../../utils/exportUtils';

export const StockReportsTab: React.FC = () => {
  const { inventory, warehouses, stockEntries, settings, formatCurrency, language } = useErp();
  const isAr = language === 'ar';
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedWarehouseFilter, setSelectedWarehouseFilter] = useState<string>('all');
  const [itemSearch, setItemSearch] = useState('');
  const periodLabel = formatReportPeriodLabel(dateFrom, dateTo, isAr);

  const products = inventory.filter(i => i.type !== 'service');
  const services = inventory.filter(i => i.type === 'service');
  const filteredStockEntries = stockEntries.filter(entry => isDateInRange(entry.date, dateFrom, dateTo));

  const filteredBalanceProducts = products.filter(item => {
    const matchesText =
      item.name.toLowerCase().includes(itemSearch.toLowerCase()) ||
      item.sku.toLowerCase().includes(itemSearch.toLowerCase()) ||
      item.category.toLowerCase().includes(itemSearch.toLowerCase());
    return matchesText;
  });

  const displayedWarehouses =
    selectedWarehouseFilter === 'all'
      ? warehouses
      : warehouses.filter(w => w.id === selectedWarehouseFilter);

  const totalCostValue = products.reduce((s, i) => s + i.costPrice * i.stockQuantity, 0);
  const totalSaleValue = products.reduce((s, i) => s + i.salePrice * i.stockQuantity, 0);
  const potentialProfit = Math.max(0, totalSaleValue - totalCostValue);
  const lowStockItems = products.filter(i => i.stockQuantity <= (i.minStockAlert || 5));

  const buildStockBalanceExport = () => {
    const columns = [
      { header: isAr ? 'كود الصنف' : 'SKU', key: 'sku' },
      { header: isAr ? 'اسم الصنف' : 'Item Name', key: 'name' },
      { header: isAr ? 'الوحدة' : 'Unit', key: 'unit' },
      { header: isAr ? 'تكلفة الوحدة' : 'Unit Cost', key: 'costPrice' },
      ...displayedWarehouses.map(w => ({
        header: `${w.name} (${w.code})`,
        key: `wh_${w.id}`
      })),
      {
        header:
          selectedWarehouseFilter === 'all'
            ? (isAr ? 'إجمالي الرصيد' : 'Total Stock')
            : (isAr ? 'رصيد المستودع' : 'Warehouse Stock'),
        key: 'totalQty'
      },
      {
        header: isAr ? 'القيمة بالتكلفة' : 'Total Cost Value',
        key: 'totalValue'
      }
    ];

    const rows = filteredBalanceProducts.map(item => {
      const balances = getItemWarehouseBalances(item, warehouses);
      const row: Record<string, any> = {
        sku: item.sku,
        name: item.name,
        unit: item.unit,
        costPrice: item.costPrice
      };
      let scopedTotal = 0;
      displayedWarehouses.forEach(w => {
        const q = balances[w.id] || 0;
        row[`wh_${w.id}`] = q;
        scopedTotal += q;
      });
      row.totalQty = scopedTotal;
      row.totalValue = scopedTotal * item.costPrice;
      return row;
    });

    const selectedWh = warehouses.find(w => w.id === selectedWarehouseFilter);
    const title = selectedWh
      ? (isAr ? `أرصدة المخزن - ${selectedWh.name}` : `Warehouse Stock Balance - ${selectedWh.name}`)
      : (isAr ? 'تقرير أرصدة الأصناف في كل المستودعات' : 'Stock Balances Across All Warehouses');

    return { title, columns, rows };
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl no-print">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {isAr ? 'تقارير تقييم وأرصدة المخزون في المستودعات' : 'Inventory Valuation & Warehouse Stock Balances'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isAr
              ? 'رصيد كل صنف في كل مستودع على حدة، الجرد والتقييم بالتكلفة، وسجل حركات المخزون'
              : 'Per-warehouse item balances, cost vs retail valuation, reorder alerts, and movement logs'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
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
            onClick={() => window.print()}
            className="flex items-center gap-1.5 py-1.5 px-3.5 rounded-lg text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isAr ? 'طباعة التقرير' : 'Print Report'}</span>
          </button>
        </div>
      </div>

      <div id="printable-report" className="space-y-5">
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-5">
          <div className="flex justify-between items-start pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 block">
                {isAr ? 'تقرير جرد وتقييم وأرصدة المخزون' : 'Stock Valuation & Warehouse Balance Report'}
              </span>
              <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                {isAr ? settings.name : settings.nameEn}
              </h3>
              <p className="text-xs text-slate-500">
                {isAr
                  ? `${products.length} صنف مخزني · ${services.length} خدمة · ${warehouses.length} مستودع`
                  : `${products.length} products · ${services.length} services · ${warehouses.length} warehouses`}{' '}
                · {periodLabel}
              </p>
            </div>
            <div className="text-end font-mono text-xs text-slate-500">
              <div>{new Date().toISOString().split('T')[0]}</div>
              <div className="mt-1 font-semibold text-slate-800 dark:text-slate-200">{settings.currency}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'القيمة الدفترية بالتكلفة' : 'Total Cost Valuation'}</span>
              <span className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1 block">
                {formatCurrency(totalCostValue)}
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'القيمة البيعية المتوقعة' : 'Expected Retail Value'}</span>
              <span className="text-base font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400 mt-1 block">
                {formatCurrency(totalSaleValue)}
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'هامش الربح المخزني المتوقع' : 'Expected Gross Margin'}</span>
              <span className="text-base font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1 block">
                {formatCurrency(potentialProfit)}
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'أصناف وصلت للحد الأدنى' : 'Low Stock Alerts'}</span>
              <span className="text-base font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-1 block">
                {lowStockItems.length}
              </span>
            </div>
          </div>

          {/* Low Stock Reorder Report */}
          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-3">
              {isAr ? 'تقرير النواقص والحد الأدنى لإعادة الطلب' : 'Low Stock & Reorder Report'}
            </h4>
            {lowStockItems.length === 0 ? (
              <div className="p-4 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-xs text-emerald-700 dark:text-emerald-300">
                {isAr ? 'جميع الأصناف المخزنية متوفرة أعلى من حد الطلب الأدنى.' : 'All stock items are above reorder levels.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-2 px-3 text-start font-semibold">{isAr ? 'كود الصنف' : 'SKU'}</th>
                      <th className="py-2 px-3 text-start font-semibold">{isAr ? 'اسم الصنف' : 'Item'}</th>
                      <th className="py-2 px-3 text-end font-semibold">{isAr ? 'الرصيد الحالي' : 'In Stock'}</th>
                      <th className="py-2 px-3 text-end font-semibold">{isAr ? 'الحد الأدنى' : 'Min Alert'}</th>
                      <th className="py-2 px-3 text-end font-semibold">{isAr ? 'سعر التكلفة' : 'Unit Cost'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {lowStockItems.map(item => (
                      <tr key={item.id}>
                        <td className="py-2.5 px-3 font-mono text-slate-500">{item.sku}</td>
                        <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white">{item.name}</td>
                        <td className="py-2.5 px-3 text-end font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                          {item.stockQuantity}
                        </td>
                        <td className="py-2.5 px-3 text-end font-mono tabular-nums">{item.minStockAlert}</td>
                        <td className="py-2.5 px-3 text-end font-mono tabular-nums">{formatCurrency(item.costPrice)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Item x Warehouse Stock Balances Report */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'رصيد المخزن لكل الأصناف في كل المستودعات' : 'Item Stock Balance by Warehouse'}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr
                  ? 'عرض تفصيلي لكميات وقيم جميع الأصناف داخل كل مستودع على حدة'
                  : 'Detailed breakdown of quantities and valuation per item across every warehouse'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 no-print">
              <div className="relative">
                <Search className={`w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-2.5' : 'left-2.5'}`} />
                <input
                  type="text"
                  value={itemSearch}
                  onChange={e => setItemSearch(e.target.value)}
                  placeholder={isAr ? 'بحث بالصنف أو SKU...' : 'Search item or SKU...'}
                  className={`py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white ${
                    isAr ? 'pr-8 pl-2.5' : 'pl-8 pr-2.5'
                  }`}
                />
              </div>

              <select
                value={selectedWarehouseFilter}
                onChange={e => setSelectedWarehouseFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="all">{isAr ? 'جميع المستودعات' : 'All Warehouses'}</option>
                {warehouses.map(w => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.code})
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  const { title, columns, rows } = buildStockBalanceExport();
                  exportToExcel({
                    fileName: `warehouse-stock-balances-${new Date().toISOString().split('T')[0]}`,
                    sheetName: isAr ? 'أرصدة المستودعات' : 'Warehouse Balances',
                    columns,
                    rows,
                    isAr
                  });
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 rounded-lg transition-colors"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Excel</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const { title, columns, rows } = buildStockBalanceExport();
                  triggerPdfExport({
                    title,
                    subtitle: periodLabel,
                    companyName: settings.name,
                    companyNameEn: settings.nameEn,
                    taxNumber: settings.taxNumber,
                    isAr,
                    columns,
                    rows
                  });
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 rounded-lg transition-colors"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>PDF</span>
              </button>
            </div>
          </div>

          {filteredBalanceProducts.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              {isAr ? 'لا توجد أصناف مخزنية مطابقة للبحث' : 'No stock items match your filter'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400">
                    <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'كود الصنف' : 'SKU'}</th>
                    <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'اسم الصنف' : 'Item Name'}</th>
                    <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الوحدة' : 'Unit'}</th>
                    <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'سعر التكلفة' : 'Unit Cost'}</th>
                    {displayedWarehouses.map(w => (
                      <th key={w.id} className="py-2.5 px-3 text-center font-semibold bg-indigo-50/40 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-300">
                        <div>{w.name}</div>
                        <div className="text-[10px] font-mono font-normal text-slate-400">{w.code}</div>
                      </th>
                    ))}
                    <th className="py-2.5 px-3 text-end font-semibold">
                      {selectedWarehouseFilter === 'all' ? (isAr ? 'إجمالي الرصيد' : 'Total Stock') : (isAr ? 'رصيد المستودع' : 'Wh Stock')}
                    </th>
                    <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'إجمالي القيمة' : 'Total Value'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {filteredBalanceProducts.map(item => {
                    const balances = getItemWarehouseBalances(item, warehouses);
                    const rowTotalQty = displayedWarehouses.reduce((sum, w) => sum + (balances[w.id] || 0), 0);
                    const rowTotalValue = rowTotalQty * item.costPrice;

                    return (
                      <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                        <td className="py-2.5 px-3 font-mono text-slate-500">{item.sku}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">{item.name}</td>
                        <td className="py-2.5 px-3 text-slate-500">{item.unit}</td>
                        <td className="py-2.5 px-3 text-end font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {formatCurrency(item.costPrice)}
                        </td>
                        {displayedWarehouses.map(w => {
                          const qty = balances[w.id] || 0;
                          return (
                            <td key={w.id} className="py-2.5 px-3 text-center font-mono tabular-nums">
                              <span
                                className={`inline-block min-w-[2rem] px-2 py-0.5 rounded font-bold ${
                                  qty > 0
                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                                    : 'text-slate-300 dark:text-slate-600 font-normal'
                                }`}
                              >
                                {qty}
                              </span>
                            </td>
                          );
                        })}
                        <td className="py-2.5 px-3 text-end font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                          {rowTotalQty}
                        </td>
                        <td className="py-2.5 px-3 text-end font-mono font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                          {formatCurrency(rowTotalValue)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-bold text-slate-900 dark:text-white">
                    <td colSpan={4} className="py-2.5 px-3 text-start">
                      {isAr ? 'الإجمالي العام للأرصدة' : 'Grand Totals'}
                    </td>
                    {displayedWarehouses.map(w => {
                      const whTotal = filteredBalanceProducts.reduce(
                        (s, item) => s + getItemWarehouseQuantity(item, w.id, warehouses),
                        0
                      );
                      return (
                        <td key={w.id} className="py-2.5 px-3 text-center font-mono tabular-nums text-indigo-700 dark:text-indigo-300">
                          {whTotal}
                        </td>
                      );
                    })}
                    <td className="py-2.5 px-3 text-end font-mono tabular-nums">
                      {filteredBalanceProducts.reduce(
                        (s, item) =>
                          s +
                          displayedWarehouses.reduce(
                            (ws, w) => ws + getItemWarehouseQuantity(item, w.id, warehouses),
                            0
                          ),
                        0
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-end font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                      {formatCurrency(
                        filteredBalanceProducts.reduce(
                          (s, item) =>
                            s +
                            displayedWarehouses.reduce(
                              (ws, w) => ws + getItemWarehouseQuantity(item, w.id, warehouses),
                              0
                            ) *
                              item.costPrice,
                          0
                        )
                      )}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>

        {/* Warehouse Breakdown Summary */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
            {isAr ? 'ملخص الأرصدة والتقييم حسب كل مستودع' : 'Warehouse Summary & Valuation'}
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 px-3 text-start font-semibold">{isAr ? 'الكود' : 'Code'}</th>
                  <th className="py-2 px-3 text-start font-semibold">{isAr ? 'المستودع' : 'Warehouse'}</th>
                  <th className="py-2 px-3 text-start font-semibold">{isAr ? 'الموقع' : 'Location'}</th>
                  <th className="py-2 px-3 text-end font-semibold">{isAr ? 'الأصناف المتوفرة' : 'Active Items'}</th>
                  <th className="py-2 px-3 text-end font-semibold">{isAr ? 'إجمالي الوحدات' : 'Total Units'}</th>
                  <th className="py-2 px-3 text-end font-semibold">{isAr ? 'قيمة التكلفة' : 'Valuation'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {warehouses.map(wh => {
                  const summary = calculateWarehouseInventorySummary(inventory, wh.id, warehouses);
                  return (
                    <tr key={wh.id}>
                      <td className="py-2.5 px-3 font-mono text-slate-500">{wh.code}</td>
                      <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white">{wh.name}</td>
                      <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400">{wh.location}</td>
                      <td className="py-2.5 px-3 text-end font-mono tabular-nums">{summary.whItems.length}</td>
                      <td className="py-2.5 px-3 text-end font-mono tabular-nums">{summary.totalUnits}</td>
                      <td className="py-2.5 px-3 text-end font-mono font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                        {formatCurrency(summary.totalValuation)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="text-[11px] text-slate-400 pt-1">
            {isAr
              ? `قيود وحركات المخزون خلال الفترة المختارة: ${filteredStockEntries.length} حركة`
              : `Stock entries in selected period: ${filteredStockEntries.length}`}
          </div>
        </div>

        {/* Period Stock Movements Table */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
            {isAr ? 'سجل قيود وحركات المخزون خلال الفترة' : 'Stock Entries & Movements Log'}
          </h4>
          {filteredStockEntries.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              {isAr ? 'لا توجد قيود مخزنية مسجلة في هذه الفترة' : 'No stock entries recorded in this period'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'رقم القيد' : 'Entry #'}</th>
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'التاريخ' : 'Date'}</th>
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'نوع القيد' : 'Type'}</th>
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'الصنف' : 'Item'}</th>
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'من مستودع' : 'From'}</th>
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'إلى مستودع' : 'To'}</th>
                    <th className="py-2 px-3 text-center font-semibold">{isAr ? 'الكمية' : 'Qty'}</th>
                    <th className="py-2 px-3 text-end font-semibold">{isAr ? 'التكلفة الإجمالية' : 'Total Cost'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {filteredStockEntries.map(entry => {
                    const typeLabels: Record<string, { ar: string; en: string }> = {
                      receipt: { ar: 'استلام مواد', en: 'Material Receipt' },
                      issue: { ar: 'صرف مواد', en: 'Material Issue' },
                      transfer: { ar: 'نقل مواد', en: 'Material Transfer' },
                      reconciliation: { ar: 'جرد وتسوية', en: 'Reconciliation' }
                    };
                    const tl = typeLabels[entry.type] || { ar: entry.type, en: entry.type };
                    const srcWh = warehouses.find(w => w.id === entry.sourceWarehouseId);
                    const tgtWh = warehouses.find(w => w.id === entry.targetWarehouseId);
                    return (
                      <tr key={entry.id}>
                        <td className="py-2 px-3 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                          {entry.entryNumber}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-500">{entry.date}</td>
                        <td className="py-2 px-3 text-slate-800 dark:text-slate-200">{isAr ? tl.ar : tl.en}</td>
                        <td className="py-2 px-3 font-medium text-slate-900 dark:text-white">
                          {(() => {
                            const lines = getStockEntryLines(entry);
                            if (lines.length <= 1) return entry.itemName;
                            return (
                              <div>
                                <div className="font-semibold">{formatStockEntryItemsSummary(entry, isAr)}</div>
                                <div className="text-[10px] text-slate-400">
                                  {lines.map(l => `${l.itemName} (×${l.quantity})`).join(' • ')}
                                </div>
                              </div>
                            );
                          })()}
                        </td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-400">
                          {srcWh ? srcWh.name : entry.sourceWarehouseId || '—'}
                        </td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-400">
                          {tgtWh ? tgtWh.name : entry.targetWarehouseId || '—'}
                        </td>
                        <td className="py-2 px-3 text-center font-mono tabular-nums">{entry.quantity}</td>
                        <td className="py-2 px-3 text-end font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                          {formatCurrency(entry.totalCost)}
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
      <CustomReportsSection location="stock" />
    </div>
  );
};
