import { SalarySlipRecord } from '../../types/erp';

export type SalarySlip = SalarySlipRecord;

export interface PayrollSummary {
  month: string;
  monthKey: string;
  year: number;
  totalEmployees: number;
  totalBasic: number;
  totalAllowances: number;
  totalBonusesAndExpenses: number;
  totalGross: number;
  totalDeductions: number;
  totalPenaltiesAndAbsence: number;
  totalNet: number;
  postedCount: number;
  status: 'draft' | 'approved' | 'paid' | 'submitted';
}
