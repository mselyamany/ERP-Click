import { Invoice, Client } from './types';
import { sampleInvoices, sampleClients } from '../../data/mockData';

const STORAGE_KEYS = {
  INVOICES: 'erp_click_invoices',
  CLIENTS: 'erp_click_clients'
};

export const sellingApi = {
  getInvoices(): Invoice[] {
    const data = localStorage.getItem(STORAGE_KEYS.INVOICES);
    return data ? JSON.parse(data) : sampleInvoices;
  },

  saveInvoices(invoices: Invoice[]): void {
    localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(invoices));
  },

  getClients(): Client[] {
    const data = localStorage.getItem(STORAGE_KEYS.CLIENTS);
    return data ? JSON.parse(data) : sampleClients;
  },

  saveClients(clients: Client[]): void {
    localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(clients));
  }
};
