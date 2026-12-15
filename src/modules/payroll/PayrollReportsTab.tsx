import React, { useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { SalarySlip, PayrollSummary } from './types';
import { Printer } from 'lucide-react';
import {
  ReportDateRangeFilter,
  isDateInRange,
  formatReportPeriodLabel
} from '../../components/Common/ReportDateRangeFilter';

interface PayrollReportsTabProps {
  slips: SalarySlip[];
  summary: PayrollSummary;
  selectedMonth: string;
  selectedYear: number;
}

export const PayrollReportsTab: React.FC<PayrollReportsTabProps> = ({
  slips,
  summary,
  selectedMonth,
  selectedYear
}) => {
  const { employees, settings, formatCurrency, language } = useErp();
  const isAr = language === 'ar';
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const hasDateFilter = Boolean(dateFrom || dateTo);
  const periodLabel = formatReportPeriodLabel(dateFrom, dateTo, isAr);

  const filteredSlips = hasDateFilter
    ? slips.filter(s => {
        const emp = employees.find(e => e.id === s.employeeId || e.name === s.employeeName);
        const dateRef = s.paymentDate || emp?.joinDate;
        return isDateInRange(dateRef, dateFrom, dateTo);
      })
    : slips;

  const activeSummary: PayrollSummary = hasDateFilter
    ? {
        ...summary,
        totalEmployees: filteredSlips.length,
        totalBasic: filteredSlips.reduce((acc, s) => acc + (s.basicSalary || 0), 0),
        totalAllowances: filteredSlips.reduce(
          (acc, s) => acc + (s.housingAllowance || 0) + (s.transportAllowance || 0) + (s.otherAllowances || 0),
          0
        ),
        totalBonusesAndExpenses: filteredSlips.reduce(
          (acc, s) => acc + (s.overtimeAmount || 0) + (s.bonusesAmount || 0) + (s.expenseReimbursement || 0),
          0
        ),
        totalGross: filteredSlips.reduce((acc, s) => acc + (s.grossSalary || 0), 0),
        totalDeductions: filteredSlips.reduce((acc, s) => acc + (s.totalDeductions || 0), 0),
        totalPenaltiesAndAbsence: filteredSlips.reduce(
          (acc, s) => acc + (s.absenceDeduction || 0) + (s.lateDeduction || 0) + (s.penaltiesDeduction || 0),
          0
        ),
        totalNet: filteredSlips.reduce((acc, s) => acc + (s.netSalary || 0), 0),
        postedCount: filteredSlips.filter(s => s.postedToAccounting).length
      }
    : summary;

  const deptMap: Record<
    string,
    { count: number; basic: number; allowances: number; extras: number; gross: number; deductions: number; net: number }
  > = {};

  filteredSlips.forEach(s => {
    const deptKey = s.department || '—';
    if (!deptMap[deptKey]) {
      deptMap[deptKey] = { count: 0, basic: 0, allowances: 0, extras: 0, gross: 0, deductions: 0, net: 0 };
    }
    deptMap[deptKey].count += 1;
    deptMap[deptKey].basic += s.basicSalary || 0;
    deptMap[deptKey].allowances += (s.housingAllowance || 0) + (s.transportAllowance || 0) + (s.otherAllowances || 0);
    deptMap[deptKey].extras += (s.overtimeAmount || 0) + (s.bonusesAmount || 0) + (s.expenseReimbursement || 0);
    deptMap[deptKey].gross += s.grossSalary || 0;
    deptMap[deptKey].deductions += s.totalDeductions || 0;
    deptMap[deptKey].net += s.netSalary || 0;
  });

  const deptRows = Object.entries(deptMap).sort((a, b) => b[1].net - a[1].net);
  const basicRatio = activeSummary.totalGross > 0 ? Math.round((activeSummary.totalBasic / activeSummary.totalGross) * 100) : 0;
  const allowanceRatio =
    activeSummary.totalGross > 0 ? Math.round((activeSummary.totalAllowances / activeSummary.totalGross) * 100) : 0;
  const dedRatio =
    activeSummary.totalGross > 0 ? Math.round((activeSummary.totalDeductions / activeSummary.totalGross) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl no-print">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {isAr ? `تقارير الرواتب والأجور — ${selectedMonth} ${selectedYear}` : `Payroll Reports — ${selectedMonth} ${selectedYear}`}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isAr
              ? 'تحليل تكلفة الرواتب والبدلات والمكافآت والخصومات والجزاءات حسب الأقسام'
              : 'Department payroll cost distribution, allowances, bonuses, and deductions'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ReportDateRangeFilter
            dateFrom={dateFrom}
            dateTo={dateTo}
            onChangeFrom={setDateFrom}
            onChangeTo={setDateTo}
            onReset={() => {
              setDateFrom('');
              setDateTo('');
            }}
          />
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 py-1.5 px-3.5 rounded-lg text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isAr ? 'طباعة التقرير' : 'Print Report'}</span>
          </button>
        </div>
      </div>

      <div id="printable-report" className="space-y-5">
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-5">
          <div className="flex justify-between items-start pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-start gap-3">
              {settings.logoUrl && (
                <img
                  src={settings.logoUrl}
                  alt={settings.name}
                  className="w-12 h-12 rounded-xl object-contain border border-slate-200 bg-white p-1"
                />
              )}
              <div>
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 block">
                  {isAr ? 'تقرير تحليل مسير الرواتب الشهري' : 'Monthly Payroll Analysis Report'}
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                  {isAr ? settings.name : settings.nameEn}
                </h3>
                <p className="text-xs text-slate-500">
                  {isAr
                    ? `مسير: ${selectedMonth} ${selectedYear} · ${activeSummary.totalEmployees} موظف`
                    : `Cycle: ${selectedMonth} ${selectedYear} · ${activeSummary.totalEmployees} staff`}{' '}
                  · {periodLabel}
                </p>
              </div>
            </div>
            <div className="text-end font-mono text-xs text-slate-500">
              <div>{new Date().toISOString().split('T')[0]}</div>
              <div className="mt-1 font-semibold text-slate-800 dark:text-slate-200">{settings.currency}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'الرواتب الأساسية' : 'Basic Salaries'}</span>
              <span className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1 block">
                {formatCurrency(activeSummary.totalBasic)} ({basicRatio}%)
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'البدلات والمكافآت' : 'Allowances & Extras'}</span>
              <span className="text-base font-bold font-mono tabular-nums text-sky-600 dark:text-sky-400 mt-1 block">
                {formatCurrency(activeSummary.totalAllowances + activeSummary.totalBonusesAndExpenses)} ({allowanceRatio}%)
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'الاستقطاعات والجزاءات' : 'Deductions'}</span>
              <span className="text-base font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-1 block">
                -{formatCurrency(activeSummary.totalDeductions)} ({dedRatio}%)
              </span>
            </div>
            <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50 rounded-lg">
              <span className="text-indigo-900 dark:text-indigo-200 font-semibold block">
                {isAr ? 'صافي المستحق للصرف' : 'Net Payable'}
              </span>
              <span className="text-base font-black font-mono tabular-nums text-indigo-700 dark:text-indigo-300 mt-1 block">
                {formatCurrency(activeSummary.totalNet)}
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-3">
              {isAr ? 'توزيع تكلفة الرواتب حسب الأقسام' : 'Payroll Cost by Department'}
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'القسم' : 'Department'}</th>
                    <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الموظفون' : 'Staff'}</th>
                    <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الأساسي' : 'Basic'}</th>
                    <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'البدلات والمكافآت' : 'Allow. & Extras'}</th>
                    <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الإجمالي' : 'Gross'}</th>
                    <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الاستقطاعات' : 'Deductions'}</th>
                    <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الصافي' : 'Net'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {deptRows.map(([dept, data]) => (
                    <tr key={dept}>
                      <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white">{dept}</td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums">{data.count}</td>
                      <td className="py-2.5 px-3 text-end font-mono tabular-nums">{formatCurrency(data.basic)}</td>
                      <td className="py-2.5 px-3 text-end font-mono tabular-nums">{formatCurrency(data.allowances + data.extras)}</td>
                      <td className="py-2.5 px-3 text-end font-mono tabular-nums">{formatCurrency(data.gross)}</td>
                      <td className="py-2.5 px-3 text-end font-mono tabular-nums text-rose-600 dark:text-rose-400">
                        -{formatCurrency(data.deductions)}
                      </td>
                      <td className="py-2.5 px-3 text-end font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(data.net)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-bold">
                    <td className="py-3 px-3 text-slate-900 dark:text-white">{isAr ? 'الإجمالي العام' : 'Total'}</td>
                    <td className="py-3 px-3 text-center font-mono tabular-nums">{activeSummary.totalEmployees}</td>
                    <td className="py-3 px-3 text-end font-mono tabular-nums">{formatCurrency(activeSummary.totalBasic)}</td>
                    <td className="py-3 px-3 text-end font-mono tabular-nums">
                      {formatCurrency(activeSummary.totalAllowances + activeSummary.totalBonusesAndExpenses)}
                    </td>
                    <td className="py-3 px-3 text-end font-mono tabular-nums">{formatCurrency(activeSummary.totalGross)}</td>
                    <td className="py-3 px-3 text-end font-mono tabular-nums text-rose-600 dark:text-rose-400">
                      -{formatCurrency(activeSummary.totalDeductions)}
                    </td>
                    <td className="py-3 px-3 text-end font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                      {formatCurrency(activeSummary.totalNet)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
