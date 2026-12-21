import React, { useMemo } from 'react';
import { useErp, NavTab } from '../context/ErpContext';
import { ModuleIconRenderer, getModuleTileAppearance } from '../utils/moduleIcons';
import {
  LayoutDashboard,
  BookOpen,
  TrendingUp,
  ShoppingBag,
  Package,
  UserCheck,
  CreditCard,
  FolderKanban,
  ShieldCheck,
  Settings,
  Factory,
  Handshake,
  Wrench,
  Store,
  Stethoscope,
  Bot,
  QrCode,
  Hammer
} from 'lucide-react';
import { WhatsAppIcon } from './Common/WhatsAppIcon';

interface AppTile {
  id: NavTab;
  labelAr: string;
  labelEn: string;
  subtitleAr: string;
  subtitleEn: string;
  icon: React.ElementType;
  tileClass: string;
  badge?: number;
}

export const AppsLauncher: React.FC = () => {
  const { setActiveTab, language, stats, hasPermission, isModuleEnabledForCompany, systemSettings } = useErp();
  const isAr = language === 'ar';

  const modules: AppTile[] = useMemo(
    () => [
      {
        id: 'dashboard',
        labelAr: 'لوحة المؤشرات',
        labelEn: 'Dashboard',
        subtitleAr: 'نظرة عامة وتقارير الأداء',
        subtitleEn: 'Overview & KPIs',
        icon: LayoutDashboard,
        tileClass: 'bg-indigo-600 text-white shadow-indigo-500/20'
      },
      {
        id: 'accounting',
        labelAr: 'المحاسبة والمالية',
        labelEn: 'Accounting',
        subtitleAr: 'حسابات مدينة ودائنة، الخزنة، العهد، السندات، القيود والأصول والتقارير',
        subtitleEn: 'Receivables, Payables, Treasury, Custody, Vouchers, Journals & Assets',
        icon: BookOpen,
        tileClass: 'bg-emerald-600 text-white shadow-emerald-500/20'
      },
      {
        id: 'selling',
        labelAr: 'المبيعات',
        labelEn: 'Sales',
        subtitleAr: 'الفواتير والعروض والعملاء',
        subtitleEn: 'Invoices, Quotes & CRM',
        icon: TrendingUp,
        tileClass: 'bg-blue-600 text-white shadow-blue-500/20'
      },
      {
        id: 'pos',
        labelAr: 'نقاط البيع',
        labelEn: 'Point of Sale',
        subtitleAr: 'الكاشير الفوري والورديات والإيصالات',
        subtitleEn: 'Cashier, Shifts & Receipts',
        icon: Store,
        tileClass: 'bg-fuchsia-600 text-white shadow-fuchsia-500/20'
      },
      {
        id: 'buying',
        labelAr: 'المشتريات',
        labelEn: 'Purchases',
        subtitleAr: 'فواتير الشراء والموردين',
        subtitleEn: 'Purchase Bills & Vendors',
        icon: ShoppingBag,
        tileClass: 'bg-amber-600 text-white shadow-amber-500/20'
      },
      {
        id: 'stock',
        labelAr: 'المخزون',
        labelEn: 'Inventory',
        subtitleAr: 'الأصناف والمستودعات والجرد',
        subtitleEn: 'Items & Warehouses',
        icon: Package,
        tileClass: 'bg-teal-600 text-white shadow-teal-500/20',
        badge: stats.lowStockCount > 0 ? stats.lowStockCount : undefined
      },
      {
        id: 'hr',
        labelAr: 'الموارد البشرية',
        labelEn: 'Human Resources',
        subtitleAr: 'ملفات الموظفين والحضور',
        subtitleEn: 'Employees & Attendance',
        icon: UserCheck,
        tileClass: 'bg-cyan-600 text-white shadow-cyan-500/20'
      },
      {
        id: 'payroll',
        labelAr: 'الرواتب والأجور',
        labelEn: 'Payroll',
        subtitleAr: 'مسيرات الرواتب والاستحقاق',
        subtitleEn: 'Monthly Salaries',
        icon: CreditCard,
        tileClass: 'bg-violet-600 text-white shadow-violet-500/20'
      },
      {
        id: 'crm',
        labelAr: 'علاقات العملاء',
        labelEn: 'CRM',
        subtitleAr: 'العملاء المحتملون والفرص البيعية',
        subtitleEn: 'Leads, Pipeline & Campaigns',
        icon: Handshake,
        tileClass: 'bg-rose-600 text-white shadow-rose-500/20'
      },
      {
        id: 'manufacturing',
        labelAr: 'التصنيع',
        labelEn: 'Manufacturing',
        subtitleAr: 'أوامر التصنيع وقوائم المواد',
        subtitleEn: 'Work Orders, BOM & Job Cards',
        icon: Factory,
        tileClass: 'bg-sky-600 text-white shadow-sky-500/20'
      },
      {
        id: 'projects',
        labelAr: 'المشاريع',
        labelEn: 'Projects',
        subtitleAr: 'المشاريع والعقود والمهام',
        subtitleEn: 'Projects & Contracts',
        icon: FolderKanban,
        tileClass: 'bg-orange-600 text-white shadow-orange-500/20',
        badge: stats.activeProjectsCount > 0 ? stats.activeProjectsCount : undefined
      },
      {
        id: 'maintenance',
        labelAr: 'الصيانة',
        labelEn: 'Maintenance',
        subtitleAr: 'جداول الصيانة والزيارات والبلاغات',
        subtitleEn: 'Schedules, Visits & Tickets',
        icon: Wrench,
        tileClass: 'bg-purple-600 text-white shadow-purple-500/20'
      },
      {
        id: 'healthcare',
        labelAr: 'الرعاية الصحية والاستقبال',
        labelEn: 'Healthcare & Reception',
        subtitleAr: 'حجوزات العيادات والمرضى والأطباء',
        subtitleEn: 'Bookings, Patients & Doctors',
        icon: Stethoscope,
        tileClass: 'bg-teal-700 text-white shadow-teal-600/20'
      },
      {
        id: 'wa_pilot',
        labelAr: 'الرسائل والتواصل',
        labelEn: 'Messaging Center',
        subtitleAr: 'إرسال الفواتير والتنبيهات عبر واتساب والإيميل و SMS',
        subtitleEn: 'Send Invoices & Alerts via WhatsApp, Email & SMS',
        icon: WhatsAppIcon,
        tileClass: 'bg-emerald-600 text-white shadow-emerald-500/20'
      },
      {
        id: 'zatca',
        labelAr: 'ZATCA',
        labelEn: 'ZATCA',
        subtitleAr: 'المرحلة الثانية، CSID، UBL XML والاعتماد',
        subtitleEn: 'Phase 2 Fatoora, CSID, XML & Clearance',
        icon: QrCode,
        tileClass: 'bg-emerald-700 text-white shadow-emerald-600/20'
      },
      {
        id: 'ai',
        labelAr: 'الذكاء الاصطناعي',
        labelEn: 'AI Intelligence',
        subtitleAr: 'تحليل شامل للسيستم والفواتير والطلبات والتقارير',
        subtitleEn: 'System-wide Q&A, Data Analysis & Reports',
        icon: Bot,
        tileClass: 'bg-slate-900 dark:bg-indigo-700 text-white shadow-slate-500/20'
      },
      {
        id: 'users',
        labelAr: 'المستخدمين',
        labelEn: 'Users',
        subtitleAr: 'بيانات المستخدمين والصلاحيات',
        subtitleEn: 'Users & Permissions',
        icon: ShieldCheck,
        tileClass: 'bg-slate-700 text-white shadow-slate-500/20'
      },
      {
        id: 'build',
        labelAr: 'البناء والتخصيص',
        labelEn: 'Build Studio',
        subtitleAr: 'التطبيقات، قوالب الطباعة، الحقول، التقارير والمظهر',
        subtitleEn: 'Apps, Print Formats, DocTypes, Reports & Theme',
        icon: Hammer,
        tileClass: 'bg-indigo-700 text-white shadow-indigo-500/20'
      },
      {
        id: 'settings',
        labelAr: 'إعدادات النظام',
        labelEn: 'System Settings',
        subtitleAr: 'اللغة والتنسيق والأمان والنسخ الاحتياطي',
        subtitleEn: 'Formats, Security, Backups & Display',
        icon: Settings,
        tileClass: 'bg-slate-800 dark:bg-slate-700 text-white shadow-slate-500/20'
      }
    ],
    [stats.lowStockCount, stats.activeProjectsCount]
  );

  return (
    <div className="min-h-[calc(100vh-7.5rem)] flex flex-col items-center justify-center py-8 px-4">
      <div className="w-full max-w-4xl mx-auto">
        {/* Odoo-style Centered Application Icons Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5 sm:gap-7">
          {modules
            .filter(
              mod =>
                mod.id === 'dashboard' ||
                (isModuleEnabledForCompany(mod.id) && hasPermission(mod.id, 'view'))
            )
            .map(mod => {
            const tileStyle = getModuleTileAppearance(mod.id, mod.tileClass, systemSettings.customModuleIcons);
            const hasCustomImg = Boolean(systemSettings.customModuleIcons?.[mod.id]?.customImageUrl);
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setActiveTab(mod.id)}
                className="group flex flex-col items-center text-center p-3 rounded-2xl border border-transparent bg-transparent transition-all duration-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <div className="relative mb-3">
                  <div
                    style={hasCustomImg ? undefined : tileStyle.style}
                    className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl ${
                      hasCustomImg
                        ? 'bg-transparent'
                        : tileStyle.className
                    } shadow-md flex items-center justify-center overflow-hidden transition-transform duration-200 group-hover:-translate-y-1`}
                  >
                    <ModuleIconRenderer
                      moduleId={mod.id}
                      fallbackIcon={mod.icon}
                      customModuleIcons={systemSettings.customModuleIcons}
                      className="w-8 h-8 sm:w-9 sm:h-9 stroke-[1.75]"
                      imageClassName="w-full h-full object-contain p-2"
                    />
                  </div>
                  {mod.badge !== undefined && (
                    <span className="absolute -top-1.5 -end-1.5 min-w-[22px] h-[22px] px-1.5 rounded-full bg-rose-600 text-white text-[11px] font-mono font-bold tabular-nums flex items-center justify-center border-2 border-slate-50 dark:border-slate-950">
                      {mod.badge}
                    </span>
                  )}
                </div>
                <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                  {isAr ? mod.labelAr : mod.labelEn}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                  {isAr ? mod.subtitleAr : mod.subtitleEn}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
