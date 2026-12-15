import { InventoryItem, Warehouse, StockEntry } from './types';
import { sampleInventory, sampleWarehouses } from '../../data/mockData';

const STORAGE_KEYS = {
  INVENTORY: 'erp_click_inventory',
  WAREHOUSES: 'erp_click_warehouses',
  STOCK_ENTRIES: 'erp_click_stock_entries'
};

export const stockApi = {
  getInventory(): InventoryItem[] {
    const data = localStorage.getItem(STORAGE_KEYS.INVENTORY);
    return data ? JSON.parse(data) : sampleInventory;
  },

  saveInventory(items: InventoryItem[]): void {
    localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(items));
  },

  getWarehouses(): Warehouse[] {
    const data = localStorage.getItem(STORAGE_KEYS.WAREHOUSES);
    return data ? JSON.parse(data) : sampleWarehouses;
  },

  saveWarehouses(warehouses: Warehouse[]): void {
    localStorage.setItem(STORAGE_KEYS.WAREHOUSES, JSON.stringify(warehouses));
  },

  getStockEntries(): StockEntry[] {
    const data = localStorage.getItem(STORAGE_KEYS.STOCK_ENTRIES);
    return data ? JSON.parse(data) : [];
  },

  saveStockEntries(entries: StockEntry[]): void {
    localStorage.setItem(STORAGE_KEYS.STOCK_ENTRIES, JSON.stringify(entries));
  }
};
