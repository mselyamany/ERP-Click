import { AccountNode, JournalEntry, JournalEntryLine, Expense } from './types';

export function isJournalBalanced(lines: { debit: number; credit: number }[]): {
  isBalanced: boolean;
  totalDebit: number;
  totalCredit: number;
  difference: number;
} {
  const totalDebit = lines.reduce((sum, l) => sum + (Number(l.debit) || 0), 0);
  const totalCredit = lines.reduce((sum, l) => sum + (Number(l.credit) || 0), 0);
  const difference = Math.abs(totalDebit - totalCredit);
  const isBalanced = difference < 0.001 && totalDebit > 0;

  return { isBalanced, totalDebit, totalCredit, difference };
}

export function groupAccountsByRootType(accounts: AccountNode[]): Record<string, AccountNode[]> {
  return accounts.reduce((acc, account) => {
    if (!acc[account.rootType]) {
      acc[account.rootType] = [];
    }
    acc[account.rootType].push(account);
    return acc;
  }, {} as Record<string, AccountNode[]>);
}

export function calculateExpensesByCategory(expenses: Expense[]): Record<string, number> {
  return expenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
    return acc;
  }, {} as Record<string, number>);
}

export function getAccountBalanceSum(accounts: AccountNode[], rootType?: string): number {
  return accounts
    .filter(a => !a.isGroup && (!rootType || a.rootType === rootType))
    .reduce((sum, a) => sum + a.balance, 0);
}
