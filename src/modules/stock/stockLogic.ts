import { InventoryItem, StockEntry, StockEntryItemLine, Warehouse } from './types';

export function getStockEntryLines(entry: StockEntry): StockEntryItemLine[] {
  if (entry.items && entry.items.length > 0) {
    return entry.items;
  }
  if (!entry.itemId) return [];
  return [
    {
      id: `${entry.id}-line-0`,
      itemId: entry.itemId,
      itemName: entry.itemName,
      quantity: Number(entry.quantity) || 0,
      unitCost: Number(entry.unitCost) || 0,
      totalCost: Number(entry.totalCost) || 0
    }
  ];
}

export function formatStockEntryItemsSummary(entry: StockEntry, isAr: boolean): string {
  const lines = getStockEntryLines(entry);
  if (lines.length === 0) return entry.itemName || '—';
  if (lines.length === 1) return lines[0].itemName;
  return isAr
    ? `${lines[0].itemName} (+${lines.length - 1} أصناف أخرى)`
    : `${lines[0].itemName} (+${lines.length - 1} more)`;
}

export function calculateStockValuation(items: InventoryItem[]): number {
  return items
    .filter(i => i.type !== 'service')
    .reduce((sum, item) => sum + (item.stockQuantity || 0) * (item.costPrice || 0), 0);
}

export function getLowStockAlertItems(items: InventoryItem[]): InventoryItem[] {
  return items.filter(
    i => i.type !== 'service' && i.stockQuantity <= i.minStockAlert && i.isActive
  );
}

export function getItemWarehouseBalances(
  item: InventoryItem,
  warehouses: Warehouse[]
): Record<string, number> {
  const defaultWhId =
    item.warehouseId && warehouses.some(w => w.id === item.warehouseId)
      ? item.warehouseId
      : warehouses.find(w => w.isDefault)?.id || warehouses[0]?.id || 'wh-main';

  const map: Record<string, number> = {};
  warehouses.forEach(w => {
    map[w.id] = 0;
  });

  if (item.warehouseStocks && Object.keys(item.warehouseStocks).length > 0) {
    Object.entries(item.warehouseStocks).forEach(([whId, qty]) => {
      map[whId] = Number(qty) || 0;
    });
    return map;
  }

  map[defaultWhId] = item.stockQuantity || 0;
  return map;
}

export function getItemWarehouseQuantity(
  item: InventoryItem,
  warehouseId: string,
  warehouses: Warehouse[] = []
): number {
  if (item.warehouseStocks && Object.keys(item.warehouseStocks).length > 0) {
    return Number(item.warehouseStocks[warehouseId] || 0);
  }
  const defaultWhId =
    item.warehouseId ||
    warehouses.find(w => w.isDefault)?.id ||
    warehouses[0]?.id ||
    'wh-main';
  return defaultWhId === warehouseId ? (item.stockQuantity || 0) : 0;
}

export function calculateWarehouseInventorySummary(
  items: InventoryItem[],
  warehouseId: string,
  warehouses: Warehouse[] = []
) {
  const productItems = items.filter(i => i.type !== 'service');
  const whItems = productItems.filter(
    i => getItemWarehouseQuantity(i, warehouseId, warehouses) > 0
  );
  const totalUnits = productItems.reduce(
    (s, it) => s + getItemWarehouseQuantity(it, warehouseId, warehouses),
    0
  );
  const totalValuation = productItems.reduce(
    (s, it) => s + getItemWarehouseQuantity(it, warehouseId, warehouses) * (it.costPrice || 0),
    0
  );

  return { whItems, totalUnits, totalValuation };
}
