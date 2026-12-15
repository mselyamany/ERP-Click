import React, { useEffect, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { ClientGroup } from '../../types/erp';
import { InvoiceList } from '../../components/Invoices/InvoiceList';
import { ClientList } from '../../components/Clients/ClientList';
import { SellingReportsTab } from './SellingReportsTab';
import { PriceListsManager } from '../../components/Common/PriceListsManager';
import { ModuleSettingsPanel } from '../../components/Common/ModuleSettingsPanel';
import { ModuleSubTabsBar } from '../../components/Common/ModuleSubTabsBar';
import {
  FileText,
  FileCheck2,
  ClipboardList,
  Users,
  CheckCircle2,
  Clock,
  Coins,
  BarChart3,
  FolderKanban,
  Plus,
  Edit3,
  Trash2,
  X,
  Tags,
  Settings
} from 'lucide-react';

export const SellingModule: React.FC = () => {
  const {
    invoices,
    clients,
    clientGroups,
    sellingPriceLists,
    addClientGroup,
    updateClientGroup,
    deleteClientGroup,
    formatCurrency,
    sellingSubTab,
    setSellingSubTab,
    hasPermission,
    language
  } = useErp();

  const isAr = language === 'ar';
  const activeSubTab = sellingSubTab;
  const setActiveSubTab = setSellingSubTab;
  const canViewSellingReports = hasPermission('selling', 'reports');
  const canAccessSellingSettings = hasPermission('selling', 'settings');

  useEffect(() => {
    if (
      (activeSubTab === 'reports' && !canViewSellingReports) ||
      (activeSubTab === 'settings' && !canAccessSellingSettings)
    ) {
      setActiveSubTab('invoices');
    }
  }, [activeSubTab, canViewSellingReports, canAccessSellingSettings, setActiveSubTab]);

  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<ClientGroup | null>(null);
  const [groupCode, setGroupCode] = useState('');
  const [groupNameAr, setGroupNameAr] = useState('');
  const [groupNameEn, setGroupNameEn] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [confirmDeleteGroupId, setConfirmDeleteGroupId] = useState<string | null>(null);

  const [groupSaveNotice, setGroupSaveNotice] = useState('');

  const openAddGroup = () => {
    setEditingGroup(null);
    setGroupSaveNotice('');
    setGroupCode(`CG-${String(clientGroups.length + 1).padStart(2, '0')}`);
    setGroupNameAr('');
    setGroupNameEn('');
    setGroupDesc('');
    setGroupModalOpen(true);
  };

  const openEditGroup = (group: ClientGroup) => {
    setEditingGroup(group);
    setGroupSaveNotice('');
    setGroupCode(group.code);
    setGroupNameAr(group.nameAr);
    setGroupNameEn(group.nameEn || '');
    setGroupDesc(group.description || '');
    setGroupModalOpen(true);
  };

  const handleSaveGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupNameAr.trim()) return;
    const payload = {
      code: groupCode.trim() || `CG-${String(clientGroups.length + 1).padStart(2, '0')}`,
      nameAr: groupNameAr.trim(),
      nameEn: groupNameEn.trim() || groupNameAr.trim(),
      description: groupDesc.trim() || undefined,
      isActive: true
    };
    if (editingGroup) {
      updateClientGroup(editingGroup.id, payload);
      setEditingGroup({ ...editingGroup, ...payload });
    } else {
      const created = addClientGroup(payload);
      setEditingGroup(created);
    }
    setGroupSaveNotice(isAr ? 'تم الحفظ بنجاح.' : 'Saved successfully.');
    setTimeout(() => setGroupSaveNotice(''), 3000);
  };

  // Counts & KPI Calculations
  const quotes = invoices.filter(i => i.type === 'quote');
  const salesOrders = invoices.filter(i => i.type === 'sales_order');
  const validInvoices = invoices.filter(i => i.type === 'invoice');
  const totalBilled = validInvoices.reduce((sum, i) => sum + i.grandTotal, 0);
  const totalPaid = validInvoices.reduce((sum, i) => sum + i.amountPaid, 0);
  const totalDue = totalBilled - totalPaid;
  const overdueCount = validInvoices.filter(i => i.status === 'overdue').length;

  return (
    <div className="space-y-6">
      {/* 1. TOP MODULE KPIS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'إجمالي المبيعات' : 'Total Sales'}</span>
            <Coins className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white font-mono truncate">
            {formatCurrency(totalBilled)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {validInvoices.length} {isAr ? 'فاتورة معتمدة' : 'approved invoices'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'المبالغ المحصلة' : 'Total Collected'}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono truncate">
            {formatCurrency(totalPaid)}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
            {totalBilled !== 0 ? Math.round((totalPaid / totalBilled) * 100) : 0}% {isAr ? 'نسبة التحصيل' : 'collection rate'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'مستحقات معلقة' : 'Outstanding Due'}</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-lg sm:text-xl font-bold text-amber-600 dark:text-amber-400 font-mono truncate">
            {formatCurrency(totalDue)}
          </div>
          <div className="text-[11px] text-rose-500 mt-1">
            {overdueCount} {isAr ? 'فواتير متأخرة' : 'overdue invoices'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'العملاء والشركاء' : 'Total Clients'}</span>
            <Users className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
            {clients.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {clients.filter(c => c.balanceDue > 0).length} {isAr ? 'عملاء لديهم رصيد مستحق' : 'with balance due'}
          </div>
        </div>
      </div>

      {/* 2. SUB-TABS NAVIGATION BAR */}
      <ModuleSubTabsBar
        activeId={activeSubTab}
        onSelect={setActiveSubTab}
        items={[
          { id: 'quotes' as const, label: isAr ? 'عروض الأسعار' : 'Quotations', icon: FileCheck2, count: quotes.length },
          { id: 'orders' as const, label: isAr ? 'طلبات المبيعات' : 'Sales Orders', icon: ClipboardList, count: salesOrders.length },
          { id: 'invoices' as const, label: isAr ? 'فواتير المبيعات' : 'Sales Invoices', icon: FileText, count: validInvoices.length },
          { id: 'clients' as const, label: isAr ? 'العملاء' : 'Clients', icon: Users, count: clients.length },
          { id: 'client_groups' as const, label: isAr ? 'مجموعات العملاء' : 'Client Groups', icon: FolderKanban, count: clientGroups.length },
          { id: 'price_lists' as const, label: isAr ? 'قوائم أسعار البيع' : 'Selling Price Lists', icon: Tags, count: sellingPriceLists.length },
          ...(canViewSellingReports
            ? [{ id: 'reports' as const, label: isAr ? 'تقارير المبيعات' : 'Sales Reports', icon: BarChart3 }]
            : []),
          ...(canAccessSellingSettings
            ? [{ id: 'settings' as const, label: isAr ? 'الإعدادات' : 'Settings', icon: Settings }]
            : [])
        ]}
      />

      {/* 3. SUB-TAB VIEWPORT */}
      {activeSubTab === 'quotes' && <InvoiceList docType="quote" />}
      {activeSubTab === 'orders' && <InvoiceList docType="sales_order" />}
      {activeSubTab === 'invoices' && <InvoiceList docType="invoice" />}
      {activeSubTab === 'clients' && <ClientList />}
      {activeSubTab === 'client_groups' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'مجموعات وتصنيفات العملاء' : 'Client Groups'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr
                  ? 'أنشئ مجموعات العملاء واختر منها مباشرة عند إضافة أو تعديل أي عميل'
                  : 'Organize clients into custom groups selectable when adding or editing clients'}
              </p>
            </div>
            <button
              onClick={openAddGroup}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'إضافة مجموعة عملاء' : 'Add Client Group'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {clientGroups.map(grp => {
              const memberCount = clients.filter(
                c => c.groupId === grp.id || (grp.nameAr && c.groupName === grp.nameAr)
              ).length;
              return (
                <div
                  key={grp.id}
                  className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 rounded">
                        {grp.code}
                      </span>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {isAr ? grp.nameAr : grp.nameEn || grp.nameAr}
                      </h4>
                    </div>
                    {grp.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">{grp.description}</p>
                    )}
                    <p className="text-[11px] text-slate-400 pt-1">
                      {memberCount} {isAr ? 'عميل مرتبط بهذه المجموعة' : 'linked clients'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => openEditGroup(grp)}
                      className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                      title={isAr ? 'تعديل' : 'Edit'}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteGroupId === grp.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            deleteClientGroup(grp.id);
                            setConfirmDeleteGroupId(null);
                          }}
                          className="px-2 py-0.5 text-[10px] font-semibold bg-rose-600 text-white rounded"
                        >
                          {isAr ? 'حذف' : 'Yes'}
                        </button>
                        <button
                          onClick={() => setConfirmDeleteGroupId(null)}
                          className="px-1.5 py-0.5 text-[10px] text-slate-500"
                        >
                          {isAr ? 'إلغاء' : 'No'}
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmDeleteGroupId(grp.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        title={isAr ? 'حذف' : 'Delete'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {activeSubTab === 'price_lists' && <PriceListsManager mode="selling" />}
      {activeSubTab === 'reports' && canViewSellingReports && <SellingReportsTab />}
      {activeSubTab === 'settings' && canAccessSellingSettings && (
        <ModuleSettingsPanel moduleKey="selling" />
      )}

      {groupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingGroup
                  ? isAr ? 'تعديل مجموعة عملاء' : 'Edit Client Group'
                  : isAr ? 'إضافة مجموعة عملاء جديدة' : 'New Client Group'}
              </h3>
              <button
                onClick={() => setGroupModalOpen(false)}
                className="p-1 rounded text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveGroup} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-3">
                <div className="hidden">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الكود' : 'Code'}
                  </label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={groupCode}
                    title={isAr ? 'كود المجموعة ثابت ولا يمكن تعديله' : 'Group code is fixed and cannot be modified'}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'اسم المجموعة *' : 'Group Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={groupNameAr}
                    onChange={e => setGroupNameAr(e.target.value)}
                    placeholder={isAr ? 'مثال: عملاء جملة، عملاء VIP...' : 'e.g. Wholesale'}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'الاسم بالإنجليزية (اختياري)' : 'English Name'}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={groupNameEn}
                  onChange={e => setGroupNameEn(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'وصف المجموعة (اختياري)' : 'Description'}
                </label>
                <input
                  type="text"
                  value={groupDesc}
                  onChange={e => setGroupDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
              {groupSaveNotice && (
                <div className="flex items-center gap-2 p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{groupSaveNotice}</span>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setGroupModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                >
                  {isAr ? 'حفظ' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

