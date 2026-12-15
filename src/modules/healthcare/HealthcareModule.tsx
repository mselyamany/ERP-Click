import React, { useEffect, useMemo } from 'react';
import {
  CalendarCheck,
  Users,
  Stethoscope,
  Sliders,
  BarChart3,
  Settings,
  Banknote,
  AlertCircle
} from 'lucide-react';
import { HealthcareSubTab, useErp } from '../../context/ErpContext';
import { ReceptionBookingTab } from './ReceptionBookingTab';
import { PatientsTab } from './PatientsTab';
import { PractitionersTab } from './PractitionersTab';
import { ServicesSetupTab } from './ServicesSetupTab';
import { HealthcareReportsTab } from './HealthcareReportsTab';
import { HealthcareSettingsTab } from './HealthcareSettingsTab';
import { resolveUserAllowedUnitIds } from './healthcareLogic';
import { ModuleSubTabsBar } from '../../components/Common/ModuleSubTabsBar';

import { UserPermission } from '../../types/erp';

const SUB_TABS: {
  id: HealthcareSubTab;
  label: string;
  permKey: string;
  permAction: keyof UserPermission;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'reception', label: 'حجوزات الاستقبال', permKey: 'healthcare', permAction: 'view', icon: CalendarCheck },
  { id: 'patients', label: 'المرضى', permKey: 'healthcare', permAction: 'view', icon: Users },
  { id: 'practitioners', label: 'الأطباء', permKey: 'healthcare', permAction: 'view', icon: Stethoscope },
  { id: 'services_setup', label: 'الخدمات والوحدات', permKey: 'healthcare', permAction: 'view', icon: Sliders },
  { id: 'reports', label: 'تقارير الرعاية الصحية', permKey: 'healthcare', permAction: 'reports', icon: BarChart3 },
  { id: 'settings', label: 'إعدادات الاستقبال', permKey: 'healthcare', permAction: 'settings', icon: Settings }
];

export const HealthcareModule: React.FC = () => {
  const {
    healthcareSubTab,
    setHealthcareSubTab,
    receptionBookings,
    patients,
    healthcarePractitioners,
    currentUser,
    getUserReceptionConfig,
    formatCurrency,
    hasPermission
  } = useErp();

  const visibleSubTabs = useMemo(
    () => SUB_TABS.filter(t => hasPermission(t.permKey, t.permAction)),
    [hasPermission]
  );

  useEffect(() => {
    if (visibleSubTabs.length > 0 && !visibleSubTabs.some(t => t.id === healthcareSubTab)) {
      setHealthcareSubTab(visibleSubTabs[0].id);
    }
  }, [visibleSubTabs, healthcareSubTab, setHealthcareSubTab]);

  const userConfig = getUserReceptionConfig(currentUser?.id);
  const allowedUnitIds = resolveUserAllowedUnitIds(userConfig, currentUser?.role);

  const stats = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const active = receptionBookings.filter(
      b =>
        b.status !== 'Cancelled' &&
        (!allowedUnitIds || (b.serviceUnitId ? allowedUnitIds.includes(b.serviceUnitId) : false))
    );
    const todayCount = active.filter(b => b.bookingDate === today).length;
    const totalCollected = active.reduce((s, b) => s + (b.paidAmount || 0), 0);
    const totalOutstanding = active.reduce((s, b) => s + (b.outstandingAmount || 0), 0);
    return {
      todayCount,
      totalCollected,
      totalOutstanding,
      patientsCount: patients.length,
      practitionersCount: healthcarePractitioners.filter(p => p.status === 'Active').length
    };
  }, [receptionBookings, patients, healthcarePractitioners, allowedUnitIds]);

  return (
    <div className="space-y-5" dir="rtl">
      {/* Header & Top KPIs */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            الرعاية الصحية والاستقبال
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            إدارة حجوزات العيادات، أرقام الدور، خصومات العاملين، الفوترة والتحصيل الفوري، وتقارير العيادة
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 flex items-center gap-2.5">
            <CalendarCheck className="w-5 h-5 text-indigo-600 shrink-0" />
            <div>
              <div className="text-[11px] text-slate-500">حجوزات اليوم</div>
              <div className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                {stats.todayCount}
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 flex items-center gap-2.5">
            <Banknote className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <div className="text-[11px] text-slate-500">إجمالي المحصل</div>
              <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {formatCurrency(stats.totalCollected)}
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <div className="text-[11px] text-slate-500">مديونية المرضى</div>
              <div className="text-sm font-extrabold text-rose-600 dark:text-rose-400 tabular-nums">
                {formatCurrency(stats.totalOutstanding)}
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 flex items-center gap-2.5">
            <Users className="w-5 h-5 text-indigo-600 shrink-0" />
            <div>
              <div className="text-[11px] text-slate-500">المرضى / الأطباء</div>
              <div className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                {stats.patientsCount} / {stats.practitionersCount}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Shortcut Tiles */}
      <ModuleSubTabsBar
        activeId={healthcareSubTab}
        onSelect={setHealthcareSubTab}
        items={visibleSubTabs.map(tab => ({
          id: tab.id,
          label: tab.label,
          icon: tab.icon,
          count:
            tab.id === 'reception'
              ? receptionBookings.length
              : tab.id === 'patients'
              ? patients.length
              : tab.id === 'practitioners'
              ? healthcarePractitioners.length
              : undefined
        }))}
      />

      {/* Active Sub-tab Content */}
      {healthcareSubTab === 'reception' && hasPermission('healthcare', 'view') && <ReceptionBookingTab />}
      {healthcareSubTab === 'patients' && hasPermission('healthcare', 'view') && <PatientsTab />}
      {healthcareSubTab === 'practitioners' && hasPermission('healthcare', 'view') && <PractitionersTab />}
      {healthcareSubTab === 'services_setup' && hasPermission('healthcare', 'view') && <ServicesSetupTab />}
      {healthcareSubTab === 'reports' && hasPermission('healthcare', 'reports') && <HealthcareReportsTab />}
      {healthcareSubTab === 'settings' && hasPermission('healthcare', 'settings') && <HealthcareSettingsTab />}
    </div>
  );
};
