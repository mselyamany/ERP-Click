import { SalarySlip } from './types';

const STORAGE_KEYS = {
  SALARY_SLIPS: 'erp_click_salary_slips'
};

export const payrollApi = {
  getSalarySlips(): SalarySlip[] {
    const data = localStorage.getItem(STORAGE_KEYS.SALARY_SLIPS);
    return data ? JSON.parse(data) : [];
  },

  saveSalarySlips(slips: SalarySlip[]): void {
    localStorage.setItem(STORAGE_KEYS.SALARY_SLIPS, JSON.stringify(slips));
  }
};
