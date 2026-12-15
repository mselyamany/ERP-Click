import { useErp } from '../../../context/ErpContext';
import { isJournalBalanced, groupAccountsByRootType, calculateExpensesByCategory } from '../accountingLogic';

export function useAccounting() {
  const {
    chartOfAccounts,
    journalEntries,
    paymentEntries,
    expenses,
    addAccountNode,
    addJournalEntry,
    addPaymentEntry,
    addExpense,
    updateExpense,
    deleteExpense,
    formatCurrency,
    settings,
    clients,
    suppliers,
    employees,
    language
  } = useErp();

  const groupedAccounts = groupAccountsByRootType(chartOfAccounts);
  const expensesByCategory = calculateExpensesByCategory(expenses);

  const totalExpenseAmount = expenses.reduce((sum, e) => sum + e.amount, 0);

  return {
    chartOfAccounts,
    groupedAccounts,
    journalEntries,
    paymentEntries,
    expenses,
    expensesByCategory,
    totalExpenseAmount,
    addAccountNode,
    addJournalEntry,
    addPaymentEntry,
    addExpense,
    updateExpense,
    deleteExpense,
    isJournalBalanced,
    formatCurrency,
    settings,
    clients,
    suppliers,
    employees,
    language
  };
}
