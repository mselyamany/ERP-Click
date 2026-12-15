import { Supplier, PurchaseInvoice } from './types';
import { sampleSuppliers, samplePurchaseInvoices } from '../../data/mockData';

const STORAGE_KEYS = {
  SUPPLIERS: 'erp_click_suppliers',
  PURCHASE_INVOICES: 'erp_click_pinvoices'
};

export const buyingApi = {
  getSuppliers(): Supplier[] {
    const data = localStorage.getItem(STORAGE_KEYS.SUPPLIERS);
    return data ? JSON.parse(data) : sampleSuppliers;
  },

  saveSuppliers(suppliers: Supplier[]): void {
    localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(suppliers));
  },

  getPurchaseInvoices(): PurchaseInvoice[] {
    const data = localStorage.getItem(STORAGE_KEYS.PURCHASE_INVOICES);
    return data ? JSON.parse(data) : samplePurchaseInvoices;
  },

  savePurchaseInvoices(invoices: PurchaseInvoice[]): void {
    localStorage.setItem(STORAGE_KEYS.PURCHASE_INVOICES, JSON.stringify(invoices));
  }
};
