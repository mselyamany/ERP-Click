import React from 'react';
import { useErp } from '../../context/ErpContext';
import { CompanyFormView } from '../Settings/CompanyFormView';
import {
  MousePointerClick,
  Moon,
  Sun,
  Languages,
  LogOut,
  ShieldCheck,
  Building2,
  CheckCircle2,
  ArrowLeft,
  ArrowRight
} from 'lucide-react';

export const InitialCompanySetup: React.FC = () => {
  const {
    currentUser,
    logout,
    language,
    setLanguage,
    darkMode,
    setDarkMode,
    openCompaniesDirectory
  } = useErp();

  const isAr = language === 'ar';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col antialiased">
      {/* Minimal Setup Header */}
      <header className="sticky top-0 z-20 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <MousePointerClick className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                ERP Click
              </span>
              <span className="hidden sm:inline-block mx-2 text-slate-300 dark:text-slate-700">|</span>
              <span className="hidden sm:inline-block text-xs font-medium text-slate-500 dark:text-slate-400">
                {isAr ? 'التهيئة الأولية للنظام' : 'Initial System Setup'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{currentUser.name}</span>
            </div>

            <button
              type="button"
              onClick={() => setDarkMode(prev => !prev)}
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              title={isAr ? (darkMode ? 'الوضع النهاري' : 'الوضع الليلي') : darkMode ? 'Light Mode' : 'Dark Mode'}
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setLanguage(isAr ? 'en' : 'ar')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              <Languages className="w-3.5 h-3.5" />
              <span>{isAr ? 'EN' : 'عربي'}</span>
            </button>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 hover:bg-rose-100 dark:hover:bg-rose-950/70 transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{isAr ? 'خروج' : 'Sign Out'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Setup Step Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Welcome / Step Banner */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h1 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                {isAr
                  ? 'مرحباً بك في نظام جديد كلياً — أنشئ شركتك الأولى للبدء'
                  : 'Welcome to a Fresh System — Create Your First Company'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-2xl">
                {isAr
                  ? `أنت الآن مسجل بحساب (${currentUser.name}) ولا توجد أي بيانات أو شركات مسجلة بعد. أدخل بيانات شركتك الأولى وسيقوم النظام تلقائياً بتجهيز شجرة الحسابات والفرع الرئيسي والمستودع والسنة المالية، ثم يمكنك بعدها إضافة باقي التفاصيل والفروع والمستخدمين.`
                  : `You are signed in as ${currentUser.name} on a clean installation with no pre-filled data. Fill in your first company details below to initialize the Chart of Accounts, main branch, warehouse, and fiscal year—then configure branches, users, and operations.`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white whitespace-nowrap">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isAr ? '1. إنشاء الشركة' : '1. Create Company'}</span>
            </span>
            {isAr ? <ArrowLeft className="w-3.5 h-3.5 text-slate-400" /> : <ArrowRight className="w-3.5 h-3.5 text-slate-400" />}
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 whitespace-nowrap">
              <span>{isAr ? '2. إضافة التفاصيل والعمليات' : '2. Details & Operations'}</span>
            </span>
          </div>
        </div>

        {/* First Company Creation Form */}
        <CompanyFormView
          company={null}
          onSaved={created => {
            openCompaniesDirectory(created.id, 'companies');
          }}
        />
      </main>
    </div>
  );
};
