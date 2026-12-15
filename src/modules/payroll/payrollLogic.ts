import {
  AttendanceRecord,
  Employee,
  EmployeeExpenseClaim,
  HrPenaltyReward
} from '../hr/types';
import { SalarySlip, PayrollSummary } from './types';

export const PAYROLL_MONTHS = [
  { key: '01', ar: 'يناير', en: 'January' },
  { key: '02', ar: 'فبراير', en: 'February' },
  { key: '03', ar: 'مارس', en: 'March' },
  { key: '04', ar: 'إبريل', en: 'April' },
  { key: '05', ar: 'مايو', en: 'May' },
  { key: '06', ar: 'يونيو', en: 'June' },
  { key: '07', ar: 'يوليو', en: 'July' },
  { key: '08', ar: 'أغسطس', en: 'August' },
  { key: '09', ar: 'سبتمبر', en: 'September' },
  { key: '10', ar: 'أكتوبر', en: 'October' },
  { key: '11', ar: 'نوفمبر', en: 'November' },
  { key: '12', ar: 'ديسمبر', en: 'December' }
];

export function resolveMonthKey(monthNameOrNum: string, year: number): string {
  const byAr = PAYROLL_MONTHS.find(m => m.ar === monthNameOrNum || m.en === monthNameOrNum || m.key === monthNameOrNum);
  const mm = byAr ? byAr.key : '01';
  return `${year}-${mm}`;
}

export function resolveMonthDisplayName(monthKeyOrName: string, isAr = true): string {
  const mm = monthKeyOrName.includes('-') ? monthKeyOrName.split('-')[1] : monthKeyOrName;
  const found = PAYROLL_MONTHS.find(m => m.key === mm || m.ar === monthKeyOrName || m.en === monthKeyOrName);
  if (!found) return monthKeyOrName;
  return isAr ? found.ar : found.en;
}

export function recomputeSlipTotals(slip: SalarySlip): SalarySlip {
  const grossSalary =
    Math.max(0, Number(slip.basicSalary) || 0) +
    Math.max(0, Number(slip.housingAllowance) || 0) +
    Math.max(0, Number(slip.transportAllowance) || 0) +
    Math.max(0, Number(slip.otherAllowances) || 0) +
    Math.max(0, Number(slip.overtimeAmount) || 0) +
    Math.max(0, Number(slip.bonusesAmount) || 0) +
    Math.max(0, Number(slip.expenseReimbursement) || 0);

  const totalDeductions =
    Math.max(0, Number(slip.absenceDeduction) || 0) +
    Math.max(0, Number(slip.lateDeduction) || 0) +
    Math.max(0, Number(slip.penaltiesDeduction) || 0) +
    Math.max(0, Number(slip.gosiDeduction) || 0) +
    Math.max(0, Number(slip.taxDeduction) || 0) +
    Math.max(0, Number(slip.otherDeductions) || 0);

  const netSalary = Math.max(0, Math.round((grossSalary - totalDeductions) * 100) / 100);

  return {
    ...slip,
    grossSalary: Math.round(grossSalary * 100) / 100,
    totalDeductions: Math.round(totalDeductions * 100) / 100,
    netSalary
  };
}

export function buildSlipFromHrData(params: {
  employee: Employee;
  month: string;
  year: number;
  attendanceRecords?: AttendanceRecord[];
  penaltiesRewards?: HrPenaltyReward[];
  expenseClaims?: EmployeeExpenseClaim[];
  existingSlip?: SalarySlip;
}): SalarySlip {
  const {
    employee,
    month,
    year,
    attendanceRecords = [],
    penaltiesRewards = [],
    expenseClaims = [],
    existingSlip
  } = params;

  const monthKey = resolveMonthKey(month, year);
  const workingDaysInMonth = existingSlip?.workingDaysInMonth || 30;
  const basicSalary = existingSlip ? existingSlip.basicSalary : employee.basicSalary || 0;
  const housingAllowance = existingSlip ? existingSlip.housingAllowance : employee.housingAllowance || 0;
  const transportAllowance = existingSlip ? existingSlip.transportAllowance : employee.transportAllowance || 0;
  const otherAllowances = existingSlip ? existingSlip.otherAllowances : employee.otherAllowancesDefault || 0;

  const monthlySalaryBase = basicSalary + housingAllowance + transportAllowance;
  const dailyRate = workingDaysInMonth > 0 ? monthlySalaryBase / workingDaysInMonth : 0;
  const minuteRate = dailyRate / (8 * 60);

  const empAttendance = attendanceRecords.filter(
    a => a.employeeId === employee.id && a.date.startsWith(monthKey)
  );
  const presentDays =
    empAttendance.filter(a => a.status === 'present' || a.status === 'remote').length +
    empAttendance.filter(a => a.status === 'half_day').length * 0.5;
  const absentDays =
    empAttendance.filter(a => a.status === 'absent').length +
    empAttendance.filter(a => a.status === 'half_day').length * 0.5;
  const leaveDays = empAttendance.filter(a => a.status === 'leave').length;
  const lateMinutes = empAttendance.reduce((sum, a) => sum + (a.lateMinutes || 0), 0);
  const overtimeHours =
    Math.round(
      (empAttendance.reduce((sum, a) => sum + (a.overtimeMinutes || 0), 0) / 60) * 100
    ) / 100;

  const empPenalties = penaltiesRewards.filter(
    p =>
      p.employeeId === employee.id &&
      p.month === monthKey &&
      p.status === 'approved' &&
      p.recordType === 'penalty'
  );
  const empBonuses = penaltiesRewards.filter(
    p =>
      p.employeeId === employee.id &&
      p.month === monthKey &&
      p.status === 'approved' &&
      p.recordType === 'bonus'
  );
  const empExpenses = expenseClaims.filter(
    c =>
      c.employeeId === employee.id &&
      c.month === monthKey &&
      c.reimburseViaPayroll &&
      (c.status === 'approved' || c.status === 'draft')
  );

  const penaltiesDeduction = empPenalties.reduce((s, p) => s + (p.amount || 0), 0);
  const bonusesAmount = empBonuses.reduce((s, b) => s + (b.amount || 0), 0);
  const expenseReimbursement = empExpenses.reduce((s, c) => s + (c.amount || 0), 0);

  // Suggest absence & late deduction only if attendance exists; remain editable manually!
  const absenceDeduction = Math.round(absentDays * dailyRate);
  const lateDeduction = Math.round(lateMinutes * minuteRate);
  const overtimeAmount = Math.round(overtimeHours * (dailyRate / 8) * 1.5);

  const gosiDeduction = existingSlip
    ? existingSlip.gosiDeduction
    : employee.gosiEnabled
    ? Math.round((basicSalary + housingAllowance) * ((employee.gosiRatePercent || 9.75) / 100))
    : 0;

  const baseSlip: SalarySlip = {
    id: existingSlip?.id || `slip-${employee.id}-${monthKey}`,
    companyId: employee.companyId,
    slipNumber:
      existingSlip?.slipNumber ||
      `SAL-${monthKey.replace('-', '')}-${employee.employeeCode || employee.id.slice(-4).toUpperCase()}`,
    employeeId: employee.id,
    employeeName: employee.name,
    employeeCode: employee.employeeCode,
    position: employee.position,
    department: employee.department,
    branchName: employee.branchName,
    costCenterId: employee.costCenterId,
    monthKey,
    month,
    year,
    workingDaysInMonth,
    presentDays: empAttendance.length > 0 ? presentDays : existingSlip?.presentDays ?? workingDaysInMonth,
    absentDays: empAttendance.length > 0 ? absentDays : existingSlip?.absentDays ?? 0,
    leaveDays: empAttendance.length > 0 ? leaveDays : existingSlip?.leaveDays ?? 0,
    lateMinutes: empAttendance.length > 0 ? lateMinutes : existingSlip?.lateMinutes ?? 0,
    overtimeHours: empAttendance.length > 0 ? overtimeHours : existingSlip?.overtimeHours ?? 0,
    basicSalary,
    housingAllowance,
    transportAllowance,
    otherAllowances,
    overtimeAmount: empAttendance.length > 0 ? overtimeAmount : existingSlip?.overtimeAmount ?? 0,
    bonusesAmount,
    expenseReimbursement,
    grossSalary: 0,
    absenceDeduction: empAttendance.length > 0 ? absenceDeduction : existingSlip?.absenceDeduction ?? 0,
    lateDeduction: empAttendance.length > 0 ? lateDeduction : existingSlip?.lateDeduction ?? 0,
    penaltiesDeduction,
    gosiDeduction,
    taxDeduction: existingSlip?.taxDeduction ?? 0,
    otherDeductions: existingSlip?.otherDeductions ?? 0,
    totalDeductions: 0,
    netSalary: 0,
    status: existingSlip?.status || 'draft',
    postedToAccounting: existingSlip?.postedToAccounting || false,
    journalEntryId: existingSlip?.journalEntryId,
    paymentDate: existingSlip?.paymentDate || new Date().toISOString().split('T')[0],
    notes: existingSlip?.notes || ''
  };

  return recomputeSlipTotals(baseSlip);
}

export function calculateSalarySlip(
  employee: Employee,
  month: string,
  year: number,
  otherAllowances = 0,
  otherDeductions = 0
): SalarySlip {
  const slip = buildSlipFromHrData({ employee, month, year });
  return recomputeSlipTotals({
    ...slip,
    otherAllowances,
    otherDeductions
  });
}

export function generatePayrollSummary(
  slips: SalarySlip[],
  month: string,
  year: number
): PayrollSummary {
  const monthKey = resolveMonthKey(month, year);
  const totalEmployees = slips.length;
  const totalBasic = slips.reduce((s, slip) => s + (slip.basicSalary || 0), 0);
  const totalAllowances = slips.reduce(
    (s, slip) =>
      s + (slip.housingAllowance || 0) + (slip.transportAllowance || 0) + (slip.otherAllowances || 0),
    0
  );
  const totalBonusesAndExpenses = slips.reduce(
    (s, slip) =>
      s + (slip.overtimeAmount || 0) + (slip.bonusesAmount || 0) + (slip.expenseReimbursement || 0),
    0
  );
  const totalGross = slips.reduce((s, slip) => s + (slip.grossSalary || 0), 0);
  const totalDeductions = slips.reduce((s, slip) => s + (slip.totalDeductions || 0), 0);
  const totalPenaltiesAndAbsence = slips.reduce(
    (s, slip) =>
      s + (slip.absenceDeduction || 0) + (slip.lateDeduction || 0) + (slip.penaltiesDeduction || 0),
    0
  );
  const totalNet = slips.reduce((s, slip) => s + (slip.netSalary || 0), 0);
  const postedCount = slips.filter(s => s.postedToAccounting).length;

  return {
    month,
    monthKey,
    year,
    totalEmployees,
    totalBasic,
    totalAllowances,
    totalBonusesAndExpenses,
    totalGross,
    totalDeductions,
    totalPenaltiesAndAbsence,
    totalNet,
    postedCount,
    status: postedCount === totalEmployees && totalEmployees > 0 ? 'paid' : 'draft'
  };
}
