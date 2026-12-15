import { useErp } from '../../../context/ErpContext';
import { calculateSalarySlip, generatePayrollSummary, resolveMonthKey } from '../payrollLogic';
import { SalarySlip } from '../types';

export function usePayroll(selectedMonth = 'مارس', selectedYear = 2026) {
  const {
    employees,
    salarySlips,
    settings,
    formatCurrency,
    addJournalEntry,
    markSalarySlipsPosted,
    language
  } = useErp();

  const monthKey = resolveMonthKey(selectedMonth, selectedYear);
  const activeEmployees = employees.filter(e => e.isActive);
  const persistedSlips = salarySlips.filter(s => s.monthKey === monthKey);
  const slips: SalarySlip[] =
    persistedSlips.length > 0
      ? persistedSlips
      : activeEmployees.map(emp => calculateSalarySlip(emp, selectedMonth, selectedYear));

  const summary = generatePayrollSummary(slips, selectedMonth, selectedYear);

  const postPayrollToAccounts = () => {
    const unposted = slips.filter(s => !s.postedToAccounting && s.netSalary > 0);
    if (unposted.length === 0) return false;
    const totalAmount = unposted.reduce((s, x) => s + x.netSalary, 0);

    const je = addJournalEntry({
      entryNumber: `${settings.journalPrefix}-PR-${Date.now().toString().slice(-4)}`,
      date: new Date().toISOString().split('T')[0],
      postingDate: new Date().toISOString().split('T')[0],
      lines: [
        {
          id: `pr-exp-${Date.now()}`,
          accountId: '5110',
          accountCode: '5110',
          accountName: language === 'ar' ? 'مصروف الرواتب والأجور' : 'Salaries & Wages Expense',
          debit: totalAmount,
          credit: 0,
          notes: `${language === 'ar' ? 'مسير رواتب شهر' : 'Payroll Run'} ${selectedMonth} ${selectedYear}`
        },
        {
          id: `pr-bank-${Date.now()}`,
          accountId: '1110',
          accountCode: '1110',
          accountName: language === 'ar' ? 'البنك التجاري الجاري' : 'Bank Current Account',
          debit: 0,
          credit: totalAmount,
          notes: `${language === 'ar' ? 'صرف رواتب' : 'Net Salary Disbursal'} ${selectedMonth} ${selectedYear}`
        }
      ],
      totalDebit: totalAmount,
      totalCredit: totalAmount,
      status: 'submitted',
      remarks: `${language === 'ar' ? 'اعتماد مسير رواتب موظفي الشركة لشهر' : 'Approved staff payroll for'} ${selectedMonth} ${selectedYear}`,
      reference: `PAYROLL-${selectedMonth}-${selectedYear}`
    });

    markSalarySlipsPosted(
      unposted.map(u => u.id),
      je.id
    );
    return true;
  };

  return {
    slips,
    summary,
    activeEmployees,
    postPayrollToAccounts,
    formatCurrency,
    settings,
    language
  };
}
