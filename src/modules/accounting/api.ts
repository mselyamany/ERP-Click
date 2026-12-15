import { AccountNode, JournalEntry, PaymentEntry, Expense } from './types';
import { sampleChartOfAccounts, sampleJournalEntries, samplePaymentEntries, sampleExpenses } from '../../data/mockData';

const STORAGE_KEYS = {
  COA: 'erp_click_coa',
  JOURNALS: 'erp_click_journals',
  PAYMENTS: 'erp_click_payments',
  EXPENSES: 'erp_click_expenses'
};

export const accountingApi = {
  getChartOfAccounts(): AccountNode[] {
    const data = localStorage.getItem(STORAGE_KEYS.COA);
    return data ? JSON.parse(data) : sampleChartOfAccounts;
  },

  saveChartOfAccounts(accounts: AccountNode[]): void {
    localStorage.setItem(STORAGE_KEYS.COA, JSON.stringify(accounts));
  },

  getJournalEntries(): JournalEntry[] {
    const data = localStorage.getItem(STORAGE_KEYS.JOURNALS);
    return data ? JSON.parse(data) : sampleJournalEntries;
  },

  saveJournalEntries(entries: JournalEntry[]): void {
    localStorage.setItem(STORAGE_KEYS.JOURNALS, JSON.stringify(entries));
  },

  getPaymentEntries(): PaymentEntry[] {
    const data = localStorage.getItem(STORAGE_KEYS.PAYMENTS);
    return data ? JSON.parse(data) : samplePaymentEntries;
  },

  savePaymentEntries(payments: PaymentEntry[]): void {
    localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(payments));
  },

  getExpenses(): Expense[] {
    const data = localStorage.getItem(STORAGE_KEYS.EXPENSES);
    return data ? JSON.parse(data) : sampleExpenses;
  },

  saveExpenses(expenses: Expense[]): void {
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
  }
};
