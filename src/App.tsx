import React, { useState } from 'react';
import { ErpProvider, useErp } from './context/ErpContext';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardModule } from './modules/dashboard';
import { AccountingModule } from './modules/accounting';
import { SellingModule } from './modules/selling';
import { PosModule } from './modules/pos';
import { BuyingModule } from './modules/buying';
import { StockModule } from './modules/stock';
import { ManufacturingModule } from './modules/manufacturing';
import { CrmModule } from './modules/crm';
import { MaintenanceModule } from './modules/maintenance';
import { HealthcareModule } from './modules/healthcare';
import { ProjectsModule } from './modules/projects';
import { HrModule } from './modules/hr';
import { PayrollModule } from './modules/payroll';
import { UsersModule } from './modules/users';
import { BuildModule } from './modules/build';
import { SettingsModule } from './modules/settings';
import { WaPilotModule, SendWhatsAppModal } from './modules/wa-pilot';
import { ZatcaModule } from './modules/zatca';
import { AiModule } from './modules/ai';
import { InvoiceModal } from './components/Invoices/InvoiceModal';
import { PurchaseInvoiceModal } from './components/Purchases/PurchaseInvoiceModal';
import { InvoicePrintView } from './components/Invoices/InvoicePrintView';
import { PdfExportPortal } from './components/Common/PdfExportPortal';
import { LiveTranslationApplier } from './components/Common/LiveTranslationApplier';
import { DocTypeFullPageManager } from './components/Common/DocTypeFullPageManager';
import { AppsLauncher } from './components/AppsLauncher';
import { LoginScreen } from './components/Auth/LoginScreen';
import { InitialCompanySetup } from './components/Auth/InitialCompanySetup';
import { GoogleDriveAutoBackupManager } from './components/Settings/GoogleDriveAutoBackupManager';
import { NotificationToasts } from './components/NotificationToasts';
import { ShieldAlert, Home } from 'lucide-react';

const MainLayout: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    layoutMode,
    language,
    isAuthenticated,
    companies,
    hasPermission,
    isModuleEnabledForCompany,
    selectedUserProfileId,
    currentUser,
    systemSettings
  } = useErp();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const isAr = language === 'ar';

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  if (companies.length === 0) {
    return <InitialCompanySetup />;
  }

  const isEnabledForDomain = isModuleEnabledForCompany(activeTab);
  const canViewActiveTab =
    isEnabledForDomain &&
    (activeTab === 'apps' ||
      activeTab === 'dashboard' ||
      (activeTab === 'users' && selectedUserProfileId === currentUser.id) ||
      hasPermission(activeTab, 'view'));

  const bgType = systemSettings.systemBackgroundType || 'default';
  const rootBgStyle: React.CSSProperties =
    bgType === 'color' && systemSettings.systemBackgroundColor
      ? { backgroundColor: systemSettings.systemBackgroundColor }
      : bgType === 'gradient' && systemSettings.systemBackgroundGradient
      ? { backgroundImage: systemSettings.systemBackgroundGradient }
      : bgType === 'image' && systemSettings.systemBackgroundImageUrl
      ? {
          backgroundImage: `url("${systemSettings.systemBackgroundImageUrl}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundAttachment: 'fixed'
        }
      : {};

  const overlayOpacity = Math.max(0, Math.min(85, systemSettings.systemBackgroundOverlayOpacity ?? 35)) / 100;

  return (
    <div
      style={rootBgStyle}
      className={`relative min-h-screen text-slate-900 dark:text-slate-100 flex flex-col antialiased ${
        bgType === 'default' ? 'bg-slate-50 dark:bg-slate-950' : ''
      }`}
    >
      {bgType === 'image' && systemSettings.systemBackgroundImageUrl && overlayOpacity > 0 && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-0 bg-white dark:bg-slate-950"
          style={{ opacity: overlayOpacity }}
        />
      )}

      {/* Sidebar Navigation (only in sidebar mode) */}
      {layoutMode === 'sidebar' && (
        <Sidebar mobileOpen={mobileSidebarOpen} setMobileOpen={setMobileSidebarOpen} />
      )}

      {/* Main Content Area */}
      <div
        className={`relative z-10 flex-1 min-w-0 flex flex-col transition-all duration-200 ${
          layoutMode === 'sidebar' ? (isAr ? 'lg:mr-64' : 'lg:ml-64') : ''
        }`}
      >
        {/* Header Bar */}
        <Header onOpenMobileMenu={() => setMobileSidebarOpen(true)} />

        {/* Viewport Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {!canViewActiveTab ? (
            <div className="max-w-lg mx-auto my-12 p-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {!isEnabledForDomain
                    ? isAr
                      ? 'هذا الموديول غير مفعّل لتخصص الشركة الحالية'
                      : 'Module Not Enabled for Active Company Domain'
                    : isAr
                    ? 'غير مصرح بالوصول لهذه الشاشة'
                    : 'Access Restricted'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {!isEnabledForDomain
                    ? isAr
                      ? 'تخصص (دومين) الشركة النشطة لا يشمل هذا الموديول. يمكنك تعديل تخصص الشركة أو الموديولات المفعّلة من إعدادات الشركة.'
                      : 'The active company domain does not include this module. Update the company domain or enabled modules in Company Settings.'
                    : isAr
                    ? 'حسابك لا يملك صلاحية العرض لهذا القسم. يرجى التواصل مع مدير النظام لمنح الصلاحية المطلوبة.'
                    : 'Your account does not have view permission for this module. Please contact an administrator.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab(layoutMode === 'icons' ? 'apps' : 'dashboard')}
                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
              >
                <Home className="w-4 h-4" />
                <span>{isAr ? 'العودة للرئيسية' : 'Return Home'}</span>
              </button>
            </div>
          ) : (
            <>
              {activeTab === 'apps' && <AppsLauncher />}
              {activeTab === 'dashboard' && <DashboardModule />}
              {activeTab === 'accounting' && <AccountingModule />}
              {activeTab === 'selling' && <SellingModule />}
              {activeTab === 'pos' && <PosModule />}
              {activeTab === 'buying' && <BuyingModule />}
              {activeTab === 'stock' && <StockModule />}
              {activeTab === 'manufacturing' && <ManufacturingModule />}
              {activeTab === 'crm' && <CrmModule />}
              {activeTab === 'maintenance' && <MaintenanceModule />}
              {activeTab === 'healthcare' && <HealthcareModule />}
              {activeTab === 'projects' && <ProjectsModule />}
              {activeTab === 'hr' && <HrModule />}
              {activeTab === 'payroll' && <PayrollModule />}
              {activeTab === 'wa_pilot' && <WaPilotModule />}
              {activeTab === 'zatca' && <ZatcaModule />}
              {activeTab === 'ai' && <AiModule />}
              {activeTab === 'users' && <UsersModule />}
              {activeTab === 'build' && <BuildModule />}
              {activeTab === 'settings' && <SettingsModule />}
            </>
          )}
        </main>
      </div>

      {/* Invoicing & Messaging Modal Dialogs */}
      <InvoiceModal />
      <PurchaseInvoiceModal />
      <InvoicePrintView />
      <SendWhatsAppModal />
      <PdfExportPortal />
      <DocTypeFullPageManager />
      <GoogleDriveAutoBackupManager />
      <NotificationToasts />
    </div>
  );
};

export default function App() {
  return (
    <ErpProvider>
      <LiveTranslationApplier />
      <MainLayout />
    </ErpProvider>
  );
}
