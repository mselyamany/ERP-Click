import React, { useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import {
  calculateAttendanceStats,
  groupEmployeesByDepartment,
  summarizeEmployeeMonthAttendance
} from './hrLogic';
import { Printer } from 'lucide-react';
import {
  ReportDateRangeFilter,
  isDateInRange,
  formatReportPeriodLabel
} from '../../components/Common/ReportDateRangeFilter';

export const HrReportsTab: React.FC = () => {
  const {
    employees,
    attendanceRecords,
    hrPenaltiesRewards,
    employeeExpenseClaims,
    settings,
    formatCurrency,
    language
  } = useErp();

  const isAr = language === 'ar';
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [reportMonth, setReportMonth] = useState(new Date().toISOString().slice(0, 7));
  const periodLabel = formatReportPeriodLabel(dateFrom, dateTo, isAr);

  const filteredEmployees = employees.filter(emp => isDateInRange(emp.joinDate, dateFrom, dateTo));
  const stats = calculateAttendanceStats(filteredEmployees);
  const byDept = groupEmployeesByDepartment(filteredEmployees);

  const deptEntries = Object.entries(byDept).map(([dept, staff]) => {
    const basicTotal = staff.reduce((s, e) => s + (e.basicSalary || 0), 0);
    const grossTotal = staff.reduce(
      (s, e) =>
        s +
        (e.basicSalary || 0) +
        (e.housingAllowance || 0) +
        (e.transportAllowance || 0) +
        (e.otherAllowancesDefault || 0),
      0
    );
    const presentCount = staff.filter(e => e.todayStatus === 'present' || e.todayStatus === 'remote').length;
    return {
      dept,
      count: staff.length,
      presentCount,
      basicTotal,
      grossTotal
    };
  });

  const monthlySummary = useMemo(() => {
    const monthPenalties = hrPenaltiesRewards
      .filter(p => p.month === reportMonth && p.status === 'approved' && p.recordType === 'penalty')
      .reduce((s, p) => s + p.amount, 0);
    const monthBonuses = hrPenaltiesRewards
      .filter(p => p.month === reportMonth && p.status === 'approved' && p.recordType === 'bonus')
      .reduce((s, p) => s + p.amount, 0);
    const monthExpenses = employeeExpenseClaims
      .filter(c => c.month === reportMonth && c.status !== 'rejected')
      .reduce((s, c) => s + c.amount, 0);
    const monthLogs = attendanceRecords.filter(r => r.date.startsWith(reportMonth));
    const totalLateMin = monthLogs.reduce((s, r) => s + (r.lateMinutes || 0), 0);
    const totalAbsentLogs = monthLogs.filter(r => r.status === 'absent').length;

    return {
      monthPenalties,
      monthBonuses,
      monthExpenses,
      totalLateMin,
      totalAbsentLogs,
      logsCount: monthLogs.length
    };
  }, [hrPenaltiesRewards, employeeExpenseClaims, attendanceRecords, reportMonth]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl no-print">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {isAr ? 'تقارير الموارد البشرية والانضباط الشهري' : 'HR, Attendance & Expense Reports'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isAr
              ? 'ملخص الحضور والانصراف، الجزاءات والمكافآت، مصروفات الموظفين، وتكلفة الأقسام'
              : 'Attendance logs, penalties, bonuses, expense claims, and department roster'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-500">{isAr ? 'شهر التقرير:' : 'Month:'}</span>
            <input
              type="month"
              value={reportMonth}
              onChange={e => setReportMonth(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>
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
                  {isAr ? `تقرير الموارد البشرية الشهري (${reportMonth})` : `Monthly HR Report (${reportMonth})`}
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                  {isAr ? settings.name : settings.nameEn}
                </h3>
                <p className="text-xs text-slate-500">
                  {isAr ? `نسبة الالتزام اليومي: %${stats.attendanceRate}` : `Attendance Rate: ${stats.attendanceRate}%`} ·{' '}
                  {periodLabel}
                </p>
              </div>
            </div>
            <div className="text-end font-mono text-xs text-slate-500">
              <div>{new Date().toISOString().split('T')[0]}</div>
              <div className="mt-1 font-semibold text-slate-800 dark:text-slate-200">
                {stats.total} {isAr ? 'موظف نشط' : 'active'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'سجلات الحضور' : 'Attendance Logs'}</span>
              <span className="text-lg font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400 mt-1 block">
                {monthlySummary.logsCount}
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'دقائق التأخير' : 'Late Minutes'}</span>
              <span className="text-lg font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-1 block">
                {monthlySummary.totalLateMin}
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'جزاءات الشهر' : 'Month Penalties'}</span>
              <span className="text-lg font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-1 block">
                {formatCurrency(monthlySummary.monthPenalties)}
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'مكافآت الشهر' : 'Month Bonuses'}</span>
              <span className="text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1 block">
                {formatCurrency(monthlySummary.monthBonuses)}
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-slate-500 block">{isAr ? 'مصروفات الموظفين' : 'Expense Claims'}</span>
              <span className="text-lg font-bold font-mono tabular-nums text-sky-600 dark:text-sky-400 mt-1 block">
                {formatCurrency(monthlySummary.monthExpenses)}
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-3">
              {isAr ? 'توزيع الموظفين والتكلفة الشهرية حسب القسم' : 'Headcount & Compensation by Department'}
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'القسم' : 'Department'}</th>
                    <th className="py-2 px-3 text-center font-semibold">{isAr ? 'عدد الموظفين' : 'Staff'}</th>
                    <th className="py-2 px-3 text-center font-semibold">{isAr ? 'الحضور اليوم' : 'Active Today'}</th>
                    <th className="py-2 px-3 text-end font-semibold">{isAr ? 'إجمالي الأساسي' : 'Basic Total'}</th>
                    <th className="py-2 px-3 text-end font-semibold">{isAr ? 'إجمالي الحزمة الشهرية' : 'Gross Monthly'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {deptEntries.map(d => (
                    <tr key={d.dept}>
                      <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white">{d.dept}</td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums">{d.count}</td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                        {d.presentCount} / {d.count}
                      </td>
                      <td className="py-2.5 px-3 text-end font-mono tabular-nums">{formatCurrency(d.basicTotal)}</td>
                      <td className="py-2.5 px-3 text-end font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                        {formatCurrency(d.grossTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Employee Monthly Performance Sheet */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
            {isAr
              ? `ملخص انضباط ومستحقات الموظفين — ${reportMonth}`
              : `Employee Attendance, Penalties & Expense Sheet — ${reportMonth}`}
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 px-3 text-start font-semibold">{isAr ? 'الموظف' : 'Employee'}</th>
                  <th className="py-2 px-3 text-start font-semibold">{isAr ? 'القسم' : 'Department'}</th>
                  <th className="py-2 px-3 text-center font-semibold">{isAr ? 'أيام الحضور' : 'Present'}</th>
                  <th className="py-2 px-3 text-center font-semibold">{isAr ? 'الغياب' : 'Absent'}</th>
                  <th className="py-2 px-3 text-center font-semibold">{isAr ? 'التأخير (د)' : 'Late (m)'}</th>
                  <th className="py-2 px-3 text-end font-semibold">{isAr ? 'الجزاءات' : 'Penalties'}</th>
                  <th className="py-2 px-3 text-end font-semibold">{isAr ? 'المكافآت' : 'Bonuses'}</th>
                  <th className="py-2 px-3 text-end font-semibold">{isAr ? 'المصروفات' : 'Expenses'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredEmployees.map(emp => {
                  const att = summarizeEmployeeMonthAttendance(attendanceRecords, emp.id, reportMonth);
                  const pen = hrPenaltiesRewards
                    .filter(p => p.employeeId === emp.id && p.month === reportMonth && p.status === 'approved' && p.recordType === 'penalty')
                    .reduce((s, p) => s + p.amount, 0);
                  const bon = hrPenaltiesRewards
                    .filter(p => p.employeeId === emp.id && p.month === reportMonth && p.status === 'approved' && p.recordType === 'bonus')
                    .reduce((s, p) => s + p.amount, 0);
                  const exp = employeeExpenseClaims
                    .filter(c => c.employeeId === emp.id && c.month === reportMonth && c.status !== 'rejected')
                    .reduce((s, c) => s + c.amount, 0);

                  return (
                    <tr key={emp.id}>
                      <td className="py-2 px-3 font-medium text-slate-900 dark:text-white">
                        <div>{emp.name}</div>
                        <div className="text-[10px] text-slate-400">{emp.position}</div>
                      </td>
                      <td className="py-2 px-3 text-slate-500 dark:text-slate-400">{emp.department}</td>
                      <td className="py-2 px-3 text-center font-mono tabular-nums text-emerald-600 font-semibold">
                        {att.effectivePresentDays}
                      </td>
                      <td className="py-2 px-3 text-center font-mono tabular-nums text-rose-600 font-semibold">
                        {att.effectiveAbsentDays}
                      </td>
                      <td className="py-2 px-3 text-center font-mono tabular-nums text-amber-600">
                        {att.lateMinutes}
                      </td>
                      <td className="py-2 px-3 text-end font-mono tabular-nums text-rose-600">
                        {pen > 0 ? formatCurrency(pen) : '—'}
                      </td>
                      <td className="py-2 px-3 text-end font-mono tabular-nums text-emerald-600">
                        {bon > 0 ? formatCurrency(bon) : '—'}
                      </td>
                      <td className="py-2 px-3 text-end font-mono tabular-nums text-sky-600">
                        {exp > 0 ? formatCurrency(exp) : '—'}
                      </td>
                    </tr>
                  );
                })}
                {filteredEmployees.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-slate-400">
                      {isAr ? 'لا يوجد موظفون مسجلون في هذه الفترة' : 'No employees found in selected period'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
