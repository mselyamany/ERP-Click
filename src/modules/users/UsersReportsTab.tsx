import React, { useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { Printer } from 'lucide-react';
import {
  ReportDateRangeFilter,
  isDateInRange,
  formatReportPeriodLabel
} from '../../components/Common/ReportDateRangeFilter';

function resolveActivityLogDate(timestamp: string): string {
  const isoMatch = timestamp.match(/\d{4}-\d{2}-\d{2}/);
  if (isoMatch) return isoMatch[0];
  const now = new Date();
  const normalized = timestamp.trim();
  if (normalized.includes('أمس') || /yesterday/i.test(normalized)) {
    now.setDate(now.getDate() - 1);
  } else if (normalized.includes('يومين') || /2 days/i.test(normalized)) {
    now.setDate(now.getDate() - 2);
  }
  return now.toISOString().slice(0, 10);
}

export const UsersReportsTab: React.FC = () => {
  const { users, roles, activityLogs, settings, language } = useErp();
  const isAr = language === 'ar';
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const periodLabel = formatReportPeriodLabel(dateFrom, dateTo, isAr);

  const filteredUsers = users.filter(u => isDateInRange(u.createdAt, dateFrom, dateTo));
  const filteredLogs = activityLogs.filter(log => isDateInRange(resolveActivityLogDate(log.timestamp), dateFrom, dateTo));

  const activeUsersCount = filteredUsers.filter(u => u.status === 'active').length;
  const inactiveUsersCount = filteredUsers.length - activeUsersCount;

  // Group by role
  const roleDistribution = roles.map(r => {
    const count = filteredUsers.filter(u => u.role === r.role).length;
    const active = filteredUsers.filter(u => u.role === r.role && u.status === 'active').length;
    return {
      role: r.role,
      name: isAr ? r.nameAr : r.nameEn,
      count,
      active
    };
  });

  // Group by branch
  const branchCounts: Record<string, number> = {};
  filteredUsers.forEach(u => {
    const branch = u.branch || (isAr ? 'غير محدد' : 'Unassigned');
    branchCounts[branch] = (branchCounts[branch] || 0) + 1;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl no-print">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {isAr ? 'تقارير المستخدمين وسجل النشاط' : 'Users & System Activity Reports'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'توزيع الحسابات حسب الأدوار والفروع وآخر العمليات المنفذة بالنظام' : 'Account distribution by role & branch and recent audit activity log'}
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
            <div>
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 block">
                {isAr ? 'تقرير المستخدمين والصلاحيات والنشاط' : 'Users & Security Audit Report'}
              </span>
              <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                {isAr ? settings.name : settings.nameEn}
              </h3>
              <p className="text-xs text-slate-500">
                {isAr
                  ? `${filteredUsers.length} حساب مسجل · ${activeUsersCount} نشط · ${inactiveUsersCount} معطل`
                  : `${filteredUsers.length} accounts · ${activeUsersCount} active · ${inactiveUsersCount} inactive`}{' '}
                · {periodLabel}
              </p>
            </div>
            <div className="text-end font-mono text-xs text-slate-500">
              <div>{new Date().toISOString().split('T')[0]}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-3">
                {isAr ? 'توزيع المستخدمين حسب الأدوار الوظيفية' : 'Users by Role'}
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-2 px-2 text-start font-semibold">{isAr ? 'الدور' : 'Role'}</th>
                      <th className="py-2 px-2 text-center font-semibold">{isAr ? 'الإجمالي' : 'Total'}</th>
                      <th className="py-2 px-2 text-center font-semibold">{isAr ? 'النشطون' : 'Active'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {roleDistribution.map(r => (
                      <tr key={r.role}>
                        <td className="py-2 px-2 font-medium text-slate-900 dark:text-white">{r.name}</td>
                        <td className="py-2 px-2 text-center font-mono tabular-nums">{r.count}</td>
                        <td className="py-2 px-2 text-center font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                          {r.active}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-3">
                {isAr ? 'توزيع المستخدمين حسب الفروع' : 'Users by Branch'}
              </h4>
              <div className="space-y-2 text-xs">
                {Object.entries(branchCounts).map(([branch, count]) => (
                  <div key={branch} className="flex justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800">
                    <span className="font-medium text-slate-800 dark:text-slate-200">{branch}</span>
                    <span className="font-mono font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                      {count} {isAr ? 'مستخدم' : 'users'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity Log */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
            {isAr ? 'سجل العمليات والحركات الحديثة بالنظام' : 'Recent System Activity Log'}
          </h4>
          {filteredLogs.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">{isAr ? 'لا توجد حركات مسجلة في هذه الفترة' : 'No activity recorded in selected period'}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'الإجراء' : 'Action'}</th>
                    <th className="py-2 px-3 text-start font-semibold">{isAr ? 'التفاصيل' : 'Details'}</th>
                    <th className="py-2 px-3 text-end font-semibold">{isAr ? 'الوقت' : 'Time'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {filteredLogs.slice(0, 15).map(log => (
                    <tr key={log.id}>
                      <td className="py-2 px-3 font-medium text-slate-900 dark:text-white">{log.action}</td>
                      <td className="py-2 px-3 text-slate-600 dark:text-slate-300">{log.details}</td>
                      <td className="py-2 px-3 text-end text-slate-400 font-mono">{log.timestamp}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
