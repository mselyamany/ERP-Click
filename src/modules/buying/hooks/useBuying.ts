import { useErp } from '../../../context/ErpContext';
import { calculatePurchaseBillTotals, calculateTotalPayables } from '../buyingLogic';

export function useBuying() {
  const {
    suppliers,
    purchaseInvoices,
    warehouses,
    inventory,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    addPurchaseInvoice,
    updatePurchaseInvoice,
    deletePurchaseInvoice,
    markPurchaseInvoicePaid,
    formatCurrency,
    settings,
    language
  } = useErp();

  const payablesSummary = calculateTotalPayables(purchaseInvoices);

  return {
    suppliers,
    purchaseInvoices,
    warehouses,
    inventory,
    payablesSummary,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    addPurchaseInvoice,
    updatePurchaseInvoice,
    deletePurchaseInvoice,
    markPurchaseInvoicePaid,
    calculatePurchaseBillTotals,
    formatCurrency,
    settings,
    language
  };
}
