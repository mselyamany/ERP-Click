import { useErp } from '../../../context/ErpContext';
import { calculateStockValuation, getLowStockAlertItems, calculateWarehouseInventorySummary } from '../stockLogic';

export function useStock() {
  const {
    inventory,
    warehouses,
    stockEntries,
    addInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    adjustStock,
    transferStock,
    addWarehouse,
    formatCurrency,
    settings,
    language
  } = useErp();

  const stockValuation = calculateStockValuation(inventory);
  const lowStockItems = getLowStockAlertItems(inventory);

  return {
    inventory,
    warehouses,
    stockEntries,
    stockValuation,
    lowStockItems,
    addInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    adjustStock,
    transferStock,
    addWarehouse,
    calculateWarehouseInventorySummary,
    formatCurrency,
    settings,
    language
  };
}
