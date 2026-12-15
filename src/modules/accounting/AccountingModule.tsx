import React, { useState, useEffect, useCallback } from 'react';
import { useErp } from '../../context/ErpContext';
import { AccountNode, JournalEntry, PaymentEntry } from './types';
import { AttachmentItem } from '../../types/erp';
import { isJournalBalanced } from './accountingLogic';
import { PartySearchSelect } from '../../components/Common/PartySearchSelect';
import { AccountingReportsTab } from './AccountingReportsTab';
import { CostCentersTab } from './CostCentersTab';
import { FixedAssetsTab } from './FixedAssetsTab';
import { CompaniesTab } from './CompaniesTab';
import { GeneralLedgerTab } from './GeneralLedgerTab';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { AttachmentsField } from '../../components/Common/AttachmentsField';
import { PaymentMethodsManager } from '../../components/Common/PaymentMethodsManager';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { NumericInput } from '../../components/Common/NumericInput';
import { AccountingOverviewSection } from './AccountingOverviewSection';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';
import { ModuleSettingsPanel } from '../../components/Common/ModuleSettingsPanel';
import { DocumentPrintModal } from '../../components/Common/DocumentPrintModal';
import { SendActionMenu } from '../../components/Common/SendActionMenu';
import { ModuleSubTabsBar } from '../../components/Common/ModuleSubTabsBar';
import { mapJournalEntryToPrintable, mapPaymentVoucherToPrintable } from '../../utils/printableDocMappers';
import {
  ErpDocLockBanner,
  ErpDocSidebar,
  ErpDocToolbar,
  ErpDropdownItem,
  ErpSidebarLinkChip
} from '../../components/Common/ErpDocChrome';
import {
  BookOpen,
  BookText,
  CreditCard,
  Plus,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  TrendingUp,
  TrendingDown,
  ChevronRight,
  ChevronDown,
  Trash2,
  X,
  LayoutGrid,
  List,
  Search,
  BarChart3,
  Target,
  AlertCircle,
  Wallet,
  RotateCcw,
  Landmark,
  Building2,
  GitBranch,
  Settings,
  Ban,
  Copy
} from 'lucide-react';

export const AccountingModule: React.FC = () => {
  const {
    chartOfAccounts,
    journalEntries,
    paymentEntries,
    addAccountNode,
    updateAccountNode,
    deleteAccountNode,
    addJournalEntry,
    updateJournalEntry,
    confirmJournalEntry,
    cancelJournalEntry,
    deleteJournalEntry,
    addPaymentEntry,
    updatePaymentEntry,
    confirmPaymentEntry,
    deletePaymentEntry,
    formatCurrency,
    settings,
    activeCompany,
    allowedCompanies,
    switchCompany,
    branches,
    getCompanyBranches,
    currentUser,
    clients,
    suppliers,
    employees,
    costCenters,
    paymentMethods,
    getPaymentMethodLabel,
    expenseCategoryAccounts,
    getExpenseCategoryLabel,
    fixedAssets,
    accountingSubTab,
    setAccountingSubTab,
    focusedPaymentId,
    setFocusedPaymentId,
    hasPermission,
    language
  } = useErp();

  const canViewAccountingReports = hasPermission('accounting', 'reports');
  const canAccessAccountingSettings = hasPermission('accounting', 'settings');
  const canPostAccounting = hasPermission('accounting', 'post');
  const canDeleteAccounting = hasPermission('accounting', 'delete');

  const resolvePaymentMethodId = (val: string) =>
    paymentMethods.find(pm => pm.id === val || pm.code === val)?.id || val;

  const isAr = language === 'ar';

  const activeSubTab = accountingSubTab;
  const setActiveSubTab = setAccountingSubTab;

  useEffect(() => {
    if (
      (activeSubTab === 'reports' && !canViewAccountingReports) ||
      (activeSubTab === 'settings' && !canAccessAccountingSettings)
    ) {
      setActiveSubTab('coa');
    }
  }, [activeSubTab, canViewAccountingReports, canAccessAccountingSettings, setActiveSubTab]);
  const [journalSearch, setJournalSearch] = useState('');
  const [journalViewMode, setJournalViewMode] = useState<'cards' | 'table'>('table');
  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentTypeFilter, setPaymentTypeFilter] = useState<'all' | 'receive' | 'pay'>('all');
  const [paymentViewMode, setPaymentViewMode] = useState<'cards' | 'table'>('table');

  // Selection states for export
  const [selectedAccountIds, setSelectedAccountIds] = useState<Set<string>>(new Set());
  const [selectedJournalIds, setSelectedJournalIds] = useState<Set<string>>(new Set());
  const [selectedPaymentIds, setSelectedPaymentIds] = useState<Set<string>>(new Set());

  // Modals state
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [isJournalModalOpen, setIsJournalModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [printingPayment, setPrintingPayment] = useState<PaymentEntry | null>(null);
  const [printingJournal, setPrintingJournal] = useState<JournalEntry | null>(null);

  // Account Form state
  const [editingAccount, setEditingAccount] = useState<AccountNode | null>(null);
  const [editingJournal, setEditingJournal] = useState<JournalEntry | null>(null);
  const [editingPayment, setEditingPayment] = useState<PaymentEntry | null>(null);
  const [newAccountCode, setNewAccountCode] = useState('');
  const [newAccountNameAr, setNewAccountNameAr] = useState('');
  const [newAccountNameEn, setNewAccountNameEn] = useState('');
  const [newAccountRootType, setNewAccountRootType] = useState<AccountNode['rootType'] | ''>('');
  const [newAccountParentId, setNewAccountParentId] = useState('');
  const [newAccountIsGroup, setNewAccountIsGroup] = useState(false);
  const [accountFormError, setAccountFormError] = useState<string | null>(null);
  const [coaError, setCoaError] = useState<string | null>(null);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [showJournalSidebar, setShowJournalSidebar] = useState(true);
  const [showPaymentSidebar, setShowPaymentSidebar] = useState(true);
  const [accountSaveNotice, setAccountSaveNotice] = useState<string | null>(null);
  const [journalSaveNotice, setJournalSaveNotice] = useState<string | null>(null);
  const [paymentSaveNotice, setPaymentSaveNotice] = useState<string | null>(null);
  const [journalDeleteWarning, setJournalDeleteWarning] = useState('');
  const [paymentDeleteWarning, setPaymentDeleteWarning] = useState('');

  const openAddAccountModal = (parentId = '', rootType?: AccountNode['rootType'], defaultCode = '') => {
    setEditingAccount(null);
    setNewAccountParentId(parentId);
    setNewAccountRootType(rootType || '');
    setNewAccountCode(defaultCode);
    setNewAccountNameAr('');
    setNewAccountNameEn('');
    setNewAccountIsGroup(false);
    setAccountFormError(null);
    setAccountSaveNotice(null);
    setConfirmDeleteAccount(false);
    setIsAccountModalOpen(true);
  };

  const openEditAccountModal = (node: AccountNode) => {
    setEditingAccount(node);
    setNewAccountParentId(node.parentId || '');
    setNewAccountRootType(node.rootType);
    setNewAccountCode(node.code);
    setNewAccountNameAr(node.nameAr);
    setNewAccountNameEn(node.nameEn);
    setNewAccountIsGroup(node.isGroup);
    setAccountFormError(null);
    setAccountSaveNotice(null);
    setConfirmDeleteAccount(false);
    setIsAccountModalOpen(true);
  };

  const handleDeleteSelectedAccounts = () => {
    setCoaError(null);
    const deletedIds = new Set<string>();
    let hasBlocked = false;
    chartOfAccounts.forEach(acc => {
      if (!selectedAccountIds.has(acc.id)) return;
      const hasChildren = chartOfAccounts.some(child => child.parentId === acc.id);
      if (hasChildren) {
        hasBlocked = true;
        return;
      }
      if (deleteAccountNode(acc.id)) {
        deletedIds.add(acc.id);
      } else {
        hasBlocked = true;
      }
    });
    if (deletedIds.size > 0) {
      setSelectedAccountIds(prev => {
        const next = new Set(prev);
        deletedIds.forEach(id => next.delete(id));
        return next;
      });
    }
    if (hasBlocked) {
      setCoaError(
        isAr
          ? 'تعذر حذف بعض الحسابات المحددة لأنها تحتوي على حسابات فرعية. يرجى حذف الحسابات الفرعية أولاً.'
          : 'Some selected accounts could not be deleted because they contain sub-accounts.'
      );
    }
  };

  const activeCostCenters = costCenters.filter(cc => !cc.isGroup && cc.isActive);

  // New Journal Entry Form
  const [journalDate, setJournalDate] = useState(new Date().toISOString().split('T')[0]);
  const [journalRemarks, setJournalRemarks] = useState('');
  const [journalReference, setJournalReference] = useState('');
  const [journalBranchId, setJournalBranchId] = useState('');
  const [journalAttachments, setJournalAttachments] = useState<AttachmentItem[]>([]);
  const [journalLines, setJournalLines] = useState<
    {
      accountId: string;
      accountCode: string;
      accountName: string;
      debit: number;
      credit: number;
      costCenterId: string;
      costCenterName: string;
      notes: string;
    }[]
  >([
    { accountId: '', accountCode: '', accountName: '', debit: 0, credit: 0, costCenterId: '', costCenterName: '', notes: '' },
    { accountId: '', accountCode: '', accountName: '', debit: 0, credit: 0, costCenterId: '', costCenterName: '', notes: '' }
  ]);

  // New Payment Entry Form
  const [paymentType, setPaymentType] = useState<'receive' | 'pay' | ''>('');
  const [paymentPartyType, setPaymentPartyType] = useState<'client' | 'supplier' | 'employee' | 'other' | ''>('');
  const [paymentPartyId, setPaymentPartyId] = useState('');
  const [paymentPartyName, setPaymentPartyName] = useState('');
  const [paymentCategory, setPaymentCategory] = useState<string>('');
  const [paymentCostCenterId, setPaymentCostCenterId] = useState('');
  const [paymentBranchId, setPaymentBranchId] = useState('');
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMode, setPaymentMode] = useState<string>('');
  const [paymentBankOrCashId, setPaymentBankOrCashId] = useState('');
  const [paymentRef, setPaymentRef] = useState('');
  const [paymentRemarks, setPaymentRemarks] = useState('');
  const [paymentAttachments, setPaymentAttachments] = useState<AttachmentItem[]>([]);
  const [isRemarksManuallyEdited, setIsRemarksManuallyEdited] = useState(false);
  const [journalFormError, setJournalFormError] = useState<string | null>(null);
  const [paymentFormError, setPaymentFormError] = useState<string | null>(null);

  const buildDefaultPaymentRemarks = useCallback(() => {
    if (!paymentType) return '';

    let resolvedPartyName = paymentPartyName.trim();
    if (paymentPartyType === 'client') {
      const c = clients.find(cl => cl.id === paymentPartyId);
      if (c) resolvedPartyName = c.name;
    } else if (paymentPartyType === 'supplier') {
      const s = suppliers.find(sp => sp.id === paymentPartyId);
      if (s) resolvedPartyName = s.name;
    } else if (paymentPartyType === 'employee') {
      const em = employees.find(ep => ep.id === paymentPartyId);
      if (em) resolvedPartyName = em.name;
    }

    const partyRoleAr: Record<string, string> = {
      client: 'العميل',
      supplier: 'المورد',
      employee: 'الموظف',
      other: ''
    };
    const partyRoleEn: Record<string, string> = {
      client: 'Client',
      supplier: 'Supplier',
      employee: 'Employee',
      other: ''
    };

    const parsedAmount = parseFloat(paymentAmount);
    const hasValidAmount = !isNaN(parsedAmount) && parsedAmount > 0;
    const formattedAmountText = hasValidAmount ? formatCurrency(parsedAmount) : '';
    const methodLabel = paymentMode ? getPaymentMethodLabel(paymentMode) : '';
    const categoryLabel =
      paymentType === 'pay' && paymentCategory ? getExpenseCategoryLabel(paymentCategory) : '';

    if (isAr) {
      const partySegment = resolvedPartyName
        ? paymentPartyType && partyRoleAr[paymentPartyType]
          ? `${partyRoleAr[paymentPartyType]} ${resolvedPartyName}`
          : resolvedPartyName
        : '';

      if (paymentType === 'receive') {
        const parts: string[] = ['استلمنا'];
        if (partySegment) parts.push(`من ${partySegment}`);
        if (formattedAmountText) parts.push(`مبلغ ${formattedAmountText}`);
        if (methodLabel) parts.push(`بطريقة سداد ${methodLabel}`);
        return parts.length > 1 ? parts.join(' ') : '';
      } else {
        const parts: string[] = ['سلمنا'];
        if (partySegment) parts.push(partySegment);
        if (formattedAmountText) parts.push(`مبلغ ${formattedAmountText}`);
        if (methodLabel) parts.push(`بطريقة سداد ${methodLabel}`);
        if (categoryLabel) parts.push(`(بند الصرف: ${categoryLabel})`);
        return parts.length > 1 ? parts.join(' ') : '';
      }
    } else {
      const partySegment = resolvedPartyName
        ? paymentPartyType && partyRoleEn[paymentPartyType]
          ? `${partyRoleEn[paymentPartyType]} ${resolvedPartyName}`
          : resolvedPartyName
        : '';

      if (paymentType === 'receive') {
        const parts: string[] = ['Received'];
        if (partySegment) parts.push(`from ${partySegment}`);
        if (formattedAmountText) parts.push(`amount of ${formattedAmountText}`);
        if (methodLabel) parts.push(`via ${methodLabel}`);
        return parts.length > 1 ? parts.join(' ') : '';
      } else {
        const parts: string[] = ['Paid'];
        if (partySegment) parts.push(`to ${partySegment}`);
        if (formattedAmountText) parts.push(`amount of ${formattedAmountText}`);
        if (methodLabel) parts.push(`via ${methodLabel}`);
        if (categoryLabel) parts.push(`(${categoryLabel})`);
        return parts.length > 1 ? parts.join(' ') : '';
      }
    }
  }, [
    paymentType,
    paymentPartyType,
    paymentPartyId,
    paymentPartyName,
    paymentAmount,
    paymentMode,
    paymentCategory,
    clients,
    suppliers,
    employees,
    formatCurrency,
    getPaymentMethodLabel,
    getExpenseCategoryLabel,
    isAr
  ]);

  useEffect(() => {
    if (!isPaymentModalOpen || isRemarksManuallyEdited) return;
    setPaymentRemarks(buildDefaultPaymentRemarks());
  }, [isPaymentModalOpen, isRemarksManuallyEdited, buildDefaultPaymentRemarks]);

  // Expand / Collapse state for COA
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    '1': true,
    '2': true,
    '3': true,
    '4': true,
    '5': true,
    '11': true,
    '21': true,
    '51': true
  });

  const toggleExpand = (id: string) => {
    setExpandedNodes(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    setAccountFormError(null);
    setAccountSaveNotice(null);
    if (!newAccountRootType) {
      setAccountFormError(isAr ? 'يرجى اختيار التصنيف الرئيسي للحساب.' : 'Please select root type.');
      return;
    }
    if (!newAccountCode.trim() || !newAccountNameAr.trim()) {
      setAccountFormError(isAr ? 'يرجى إدخال رمز الحساب واسم الحساب.' : 'Please enter account code and name.');
      return;
    }

    const fields = {
      code: newAccountCode.trim(),
      nameAr: newAccountNameAr.trim(),
      nameEn: newAccountNameEn.trim() || newAccountNameAr.trim(),
      rootType: newAccountRootType,
      parentId: newAccountParentId || undefined,
      isGroup: newAccountIsGroup
    };

    if (editingAccount) {
      updateAccountNode(editingAccount.id, fields);
      setEditingAccount({ ...editingAccount, ...fields });
    } else {
      const created = addAccountNode(fields);
      setEditingAccount(created);
      setNewAccountCode(created.code);
    }
    setAccountSaveNotice(isAr ? 'تم الحفظ بنجاح' : 'Saved successfully');
    setTimeout(() => setAccountSaveNotice(null), 3500);
  };

  const handleLineAccountChange = (index: number, accountId: string) => {
    const acc = chartOfAccounts.find(a => a.id === accountId);

    setJournalLines(prev => {
      const copy = [...prev];
      if (!acc) {
        copy[index] = {
          ...copy[index],
          accountId: '',
          accountCode: '',
          accountName: ''
        };
      } else {
        copy[index] = {
          ...copy[index],
          accountId: acc.id,
          accountCode: acc.code,
          accountName: isAr ? acc.nameAr : acc.nameEn
        };
      }
      return copy;
    });
  };

  const handleLineDebitChange = (index: number, val: number) => {
    setJournalLines(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], debit: Math.max(0, val), credit: 0 };
      return copy;
    });
  };

  const handleLineCreditChange = (index: number, val: number) => {
    setJournalLines(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], credit: Math.max(0, val), debit: 0 };
      return copy;
    });
  };

  const addJournalLine = () => {
    setJournalLines(prev => [
      ...prev,
      { accountId: '', accountCode: '', accountName: '', debit: 0, credit: 0, costCenterId: '', costCenterName: '', notes: '' }
    ]);
  };

  const removeJournalLine = (index: number) => {
    if (journalLines.length <= 2) return;
    setJournalLines(prev => prev.filter((_, i) => i !== index));
  };

  const { isBalanced, totalDebit, totalCredit, difference } = isJournalBalanced(journalLines);

  const openAddJournalModal = () => {
    const defBranch = branches.find(b => b.isActive && b.isDefault) || branches.find(b => b.isActive);
    setEditingJournal(null);
    setJournalDate(new Date().toISOString().split('T')[0]);
    setJournalRemarks('');
    setJournalReference('');
    setJournalBranchId(defBranch?.id || '');
    setJournalAttachments([]);
    setJournalFormError(null);
    setJournalSaveNotice(null);
    setJournalLines([
      { accountId: '', accountCode: '', accountName: '', debit: 0, credit: 0, costCenterId: '', costCenterName: '', notes: '' },
      { accountId: '', accountCode: '', accountName: '', debit: 0, credit: 0, costCenterId: '', costCenterName: '', notes: '' }
    ]);
    setIsJournalModalOpen(true);
  };

  const openEditJournalModal = (entry: JournalEntry) => {
    setEditingJournal(entry);
    setJournalDate(entry.date);
    setJournalRemarks(entry.remarks);
    setJournalReference(entry.reference || '');
    setJournalBranchId(entry.branchId || '');
    setJournalAttachments(entry.attachments || []);
    setJournalFormError(null);
    setJournalSaveNotice(null);
    setJournalLines(
      entry.lines.map(l => ({
        accountId: l.accountId,
        accountCode: l.accountCode,
        accountName: l.accountName,
        debit: l.debit,
        credit: l.credit,
        costCenterId: l.costCenterId || '',
        costCenterName: l.costCenterName || '',
        notes: l.notes || ''
      }))
    );
    setIsJournalModalOpen(true);
  };

  const handleDeleteSelectedJournals = () => {
    const idsToDelete = filteredJournals.filter(j => selectedJournalIds.has(j.id)).map(j => j.id);
    if (idsToDelete.length === 0) return;
    setJournalDeleteWarning('');
    const deletedIds: string[] = [];
    let mustCancelCount = 0;
    let noPermCount = 0;
    idsToDelete.forEach(id => {
      const res = deleteJournalEntry(id);
      if (res.ok) deletedIds.push(id);
      else if (res.reason === 'must_cancel_first') mustCancelCount += 1;
      else if (res.reason === 'no_permission') noPermCount += 1;
    });
    const warnings: string[] = [];
    if (noPermCount > 0) {
      warnings.push(
        isAr ? 'ليست لديك صلاحية حذف قيود اليومية.' : 'You do not have permission to delete journal entries.'
      );
    }
    if (mustCancelCount > 0) {
      warnings.push(
        isAr
          ? `تم تخطي حذف ${mustCancelCount} قيد معتمد — يجب إلغاء القيد أولاً قبل حذفه.`
          : `Skipped ${mustCancelCount} submitted journal(s) — cancel journals before deleting.`
      );
    }
    if (warnings.length > 0) {
      setJournalDeleteWarning(warnings.join(' '));
    }
    setSelectedJournalIds(prev => {
      const next = new Set(prev);
      deletedIds.forEach(id => next.delete(id));
      return next;
    });
  };

  const buildJournalFields = () => {
    const mappedLines = journalLines.map((l, i) => ({
      id: `jl-${Date.now()}-${i}`,
      accountId: l.accountId,
      accountCode: l.accountCode,
      accountName: l.accountName,
      debit: l.debit,
      credit: l.credit,
      costCenterId: l.costCenterId || undefined,
      costCenterName: l.costCenterName || undefined,
      notes: l.notes
    }));
    const selectedJournalBranch = branches.find(b => b.id === journalBranchId);
    const journalBranchFields = {
      branchId: journalBranchId || undefined,
      branchName: selectedJournalBranch
        ? isAr
          ? selectedJournalBranch.nameAr
          : selectedJournalBranch.nameEn || selectedJournalBranch.nameAr
        : undefined
    };
    return {
      companyId: activeCompany.id,
      ...journalBranchFields,
      date: journalDate,
      postingDate: journalDate,
      lines: mappedLines,
      totalDebit,
      totalCredit,
      remarks: journalRemarks || (isAr ? 'قيد محاسبي مسجل' : 'Standard Journal Entry'),
      reference: journalReference,
      attachments: journalAttachments
    };
  };

  const handleSaveJournal = (e: React.FormEvent) => {
    e.preventDefault();
    setJournalFormError(null);
    if (editingJournal) {
      const liveCurrent = journalEntries.find(j => j.id === editingJournal.id) || editingJournal;
      if (liveCurrent.status !== 'draft') {
        setJournalFormError(
          isAr
            ? 'هذا القيد معتمد أو ملغي ومقفل ولا يمكن تعديله أو إعادة حفظه.'
            : 'This journal entry is locked and cannot be edited or saved.'
        );
        return;
      }
    }

    if (journalLines.some(l => !l.accountId)) {
      setJournalFormError(isAr ? 'يرجى اختيار الحساب المحاسبي لجميع أسطر القيد.' : 'Please select a ledger account for all lines.');
      return;
    }

    if (!isBalanced) {
      setJournalFormError(isAr ? 'يجب أن يتطابق إجمالي المدين مع إجمالي الدائن تماماً.' : 'Total Debit must equal Total Credit.');
      return;
    }

    const fields = buildJournalFields();
    if (editingJournal) {
      updateJournalEntry(editingJournal.id, fields);
      setEditingJournal({ ...editingJournal, ...fields });
    } else {
      const created = addJournalEntry({
        ...fields,
        entryNumber: `${settings.journalPrefix}-${Date.now().toString().slice(-4)}`,
        status: 'draft'
      });
      setEditingJournal(created);
    }
    setJournalSaveNotice(isAr ? 'تم حفظ المسودة بنجاح — اضغط «اعتماد وترحيل» بالأعلى للتثبيت.' : 'Draft saved — click Submit above.');
    setTimeout(() => setJournalSaveNotice(null), 3500);
  };

  const handleSubmitAndConfirmJournal = () => {
    setJournalFormError(null);
    const liveCurrent = editingJournal
      ? journalEntries.find(j => j.id === editingJournal.id) || editingJournal
      : null;
    if (!liveCurrent || liveCurrent.status !== 'draft' || !canPostAccounting) return;

    if (journalLines.some(l => !l.accountId)) {
      setJournalFormError(isAr ? 'يرجى اختيار الحساب المحاسبي لجميع أسطر القيد.' : 'Please select a ledger account for all lines.');
      return;
    }
    if (!isBalanced) {
      setJournalFormError(isAr ? 'يجب أن يتطابق إجمالي المدين مع إجمالي الدائن تماماً.' : 'Total Debit must equal Total Credit.');
      return;
    }

    const fields = buildJournalFields();
    if (liveCurrent) {
      updateJournalEntry(liveCurrent.id, fields);
      confirmJournalEntry(liveCurrent.id);
      setEditingJournal({ ...liveCurrent, ...fields, status: 'submitted' });
    } else {
      const created = addJournalEntry({
        ...fields,
        entryNumber: `${settings.journalPrefix}-${Date.now().toString().slice(-4)}`,
        status: 'submitted'
      });
      setEditingJournal(created);
    }
    setJournalSaveNotice(isAr ? 'تم اعتماد القيد وترحيل الأرصدة وقفله من التعديل.' : 'Journal submitted, posted, and locked.');
    setTimeout(() => setJournalSaveNotice(null), 3500);
  };

  const openAddPaymentModal = (defaultType?: 'receive' | 'pay') => {
    const chosenType = defaultType || (paymentTypeFilter !== 'all' ? paymentTypeFilter : '');
    const defBranch = branches.find(b => b.isActive && b.isDefault) || branches.find(b => b.isActive);
    setEditingPayment(null);
    setPaymentType(chosenType);
    setPaymentPartyType('');
    setPaymentPartyId('');
    setPaymentPartyName('');
    setPaymentCategory('');
    setPaymentBranchId(defBranch?.id || '');
    setPaymentCostCenterId(defBranch?.costCenterId || '');
    setPaymentAmount('');
    setPaymentDate(new Date().toISOString().split('T')[0]);
    setPaymentMode('');
    setPaymentBankOrCashId('');
    setPaymentRef('');
    setPaymentRemarks('');
    setPaymentAttachments([]);
    setIsRemarksManuallyEdited(false);
    setPaymentFormError(null);
    setPaymentSaveNotice(null);
    setIsPaymentModalOpen(true);
  };

  const openEditPaymentModal = (payment: PaymentEntry) => {
    setEditingPayment(payment);
    setPaymentType(payment.type);
    setPaymentPartyType(payment.partyType);
    setPaymentPartyId(payment.partyId || '');
    setPaymentPartyName(payment.partyName || '');
    setPaymentCategory(payment.category || '');
    setPaymentBranchId(payment.branchId || '');
    setPaymentCostCenterId(payment.costCenterId || '');
    setPaymentAmount(payment.amount ? String(payment.amount) : '');
    setPaymentDate(payment.date);
    setPaymentMode(resolvePaymentMethodId(payment.modeOfPayment));
    setPaymentBankOrCashId(payment.bankOrCashAccountId || '');
    setPaymentRef(payment.referenceNumber || '');
    setPaymentRemarks(payment.remarks || '');
    setPaymentAttachments(payment.attachments || []);
    setIsRemarksManuallyEdited(Boolean(payment.remarks?.trim()));
    setPaymentFormError(null);
    setPaymentSaveNotice(null);
    setIsPaymentModalOpen(true);
  };

  useEffect(() => {
    if (!focusedPaymentId) return;
    const target = paymentEntries.find(p => p.id === focusedPaymentId);
    if (target) {
      openEditPaymentModal(target);
      setFocusedPaymentId(null);
    }
  }, [focusedPaymentId, paymentEntries]);

  const handleDeleteSelectedPayments = () => {
    const idsToDelete = filteredPayments.filter(p => selectedPaymentIds.has(p.id)).map(p => p.id);
    if (idsToDelete.length === 0) return;
    setPaymentDeleteWarning('');
    const deletedIds: string[] = [];
    let mustCancelCount = 0;
    let noPermCount = 0;
    idsToDelete.forEach(id => {
      const res = deletePaymentEntry(id);
      if (res.ok) deletedIds.push(id);
      else if (res.reason === 'must_cancel_first') mustCancelCount += 1;
      else if (res.reason === 'no_permission') noPermCount += 1;
    });
    const warnings: string[] = [];
    if (noPermCount > 0) {
      warnings.push(
        isAr ? 'ليست لديك صلاحية حذف السندات المالية.' : 'You do not have permission to delete payment vouchers.'
      );
    }
    if (mustCancelCount > 0) {
      warnings.push(
        isAr
          ? `تم تخطي حذف ${mustCancelCount} سند معتمد — يجب إلغاء السند أولاً قبل حذفه.`
          : `Skipped ${mustCancelCount} confirmed voucher(s) — cancel vouchers before deleting.`
      );
    }
    if (warnings.length > 0) {
      setPaymentDeleteWarning(warnings.join(' '));
    }
    setSelectedPaymentIds(prev => {
      const next = new Set(prev);
      deletedIds.forEach(id => next.delete(id));
      return next;
    });
  };

  const buildAndValidatePaymentFields = () => {
    if (!paymentType) {
      setPaymentFormError(isAr ? 'يرجى اختيار نوع السند (سند قبض أو سند صرف).' : 'Please select voucher type.');
      return null;
    }
    if (!paymentPartyType) {
      setPaymentFormError(isAr ? 'يرجى اختيار نوع الطرف.' : 'Please select party type.');
      return null;
    }
    if ((paymentPartyType === 'client' || paymentPartyType === 'supplier' || paymentPartyType === 'employee') && !paymentPartyId) {
      setPaymentFormError(isAr ? 'يرجى اختيار الطرف أو إضافة طرف جديد.' : 'Please select or add a party.');
      return null;
    }
    if (paymentPartyType === 'other' && !paymentPartyName.trim()) {
      setPaymentFormError(isAr ? 'يرجى إدخال اسم الطرف.' : 'Please enter party name.');
      return null;
    }
    const parsedPaymentAmount = parseFloat(paymentAmount);
    if (isNaN(parsedPaymentAmount) || parsedPaymentAmount <= 0) {
      setPaymentFormError(isAr ? 'يرجى إدخال مبلغ صحيح أكبر من صفر.' : 'Please enter a valid amount greater than 0.');
      return null;
    }
    if (!paymentMode) {
      setPaymentFormError(isAr ? 'يرجى اختيار طريقة السداد.' : 'Please select payment mode.');
      return null;
    }
    if (!paymentBankOrCashId) {
      setPaymentFormError(isAr ? 'يرجى اختيار حساب الخزينة أو البنك.' : 'Please select cash or bank account.');
      return null;
    }

    let partyDisplay = paymentPartyName;
    if (paymentPartyType === 'client') {
      const c = clients.find(cl => cl.id === paymentPartyId);
      if (c) partyDisplay = c.name;
    } else if (paymentPartyType === 'supplier') {
      const s = suppliers.find(sp => sp.id === paymentPartyId);
      if (s) partyDisplay = s.name;
    } else if (paymentPartyType === 'employee') {
      const em = employees.find(ep => ep.id === paymentPartyId);
      if (em) partyDisplay = em.name;
    }

    const selectedCC = costCenters.find(cc => cc.id === paymentCostCenterId);
    const ccFields = selectedCC
      ? {
          costCenterId: selectedCC.id,
          costCenterName: isAr ? selectedCC.nameAr : selectedCC.nameEn || selectedCC.nameAr
        }
      : { costCenterId: undefined, costCenterName: undefined };
    const selectedPaymentBranch = branches.find(b => b.id === paymentBranchId);
    const paymentBranchFields = {
      branchId: paymentBranchId || undefined,
      branchName: selectedPaymentBranch
        ? isAr
          ? selectedPaymentBranch.nameAr
          : selectedPaymentBranch.nameEn || selectedPaymentBranch.nameAr
        : undefined
    };

    return {
      companyId: activeCompany.id,
      type: paymentType,
      partyType: paymentPartyType,
      partyId: paymentPartyId || undefined,
      partyName: partyDisplay || (isAr ? 'طرف عام' : 'General Party'),
      category: paymentType === 'pay' ? (paymentCategory || undefined) : undefined,
      ...ccFields,
      ...paymentBranchFields,
      amount: parsedPaymentAmount,
      date: paymentDate,
      modeOfPayment: paymentMode,
      bankOrCashAccountId: paymentBankOrCashId,
      referenceNumber: paymentRef,
      remarks: paymentRemarks,
      attachments: paymentAttachments
    };
  };

  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentFormError(null);
    if (editingPayment) {
      const liveCurrent = paymentEntries.find(p => p.id === editingPayment.id) || editingPayment;
      if (liveCurrent.status !== 'draft') {
        setPaymentFormError(
          isAr
            ? 'هذا السند مؤكد أو ملغي ومقفل ولا يمكن تعديله أو إعادة حفظه.'
            : 'This voucher is locked and cannot be edited or saved.'
        );
        return;
      }
    }

    const fields = buildAndValidatePaymentFields();
    if (!fields) return;

    if (editingPayment) {
      updatePaymentEntry(editingPayment.id, fields);
      setEditingPayment({ ...editingPayment, ...fields });
    } else {
      const prefix = fields.type === 'receive' ? 'REC' : 'PAY';
      const created = addPaymentEntry({
        ...fields,
        paymentNumber: `${prefix}-${Date.now().toString().slice(-4)}`,
        status: 'draft'
      });
      setEditingPayment(created);
    }
    setPaymentSaveNotice(isAr ? 'تم حفظ المسودة بنجاح — اضغط «اعتماد السند» بالأعلى للتثبيت.' : 'Draft saved — click Confirm above.');
    setTimeout(() => setPaymentSaveNotice(null), 3500);
  };

  const handleSubmitAndConfirmPayment = () => {
    setPaymentFormError(null);
    const liveCurrent = editingPayment
      ? paymentEntries.find(p => p.id === editingPayment.id) || editingPayment
      : null;
    if (!liveCurrent || liveCurrent.status !== 'draft' || !canPostAccounting) return;

    const fields = buildAndValidatePaymentFields();
    if (!fields) return;

    if (liveCurrent) {
      updatePaymentEntry(liveCurrent.id, fields);
      confirmPaymentEntry(liveCurrent.id);
      setEditingPayment({ ...liveCurrent, ...fields, status: 'confirmed' });
    } else {
      const prefix = fields.type === 'receive' ? 'REC' : 'PAY';
      const created = addPaymentEntry({
        ...fields,
        paymentNumber: `${prefix}-${Date.now().toString().slice(-4)}`,
        status: 'confirmed'
      });
      setEditingPayment(created);
    }
    setPaymentSaveNotice(isAr ? 'تم اعتماد السند وتأكيد أثره المالي وقفله من التعديل.' : 'Voucher confirmed and locked.');
    setTimeout(() => setPaymentSaveNotice(null), 3500);
  };

  const toggleId = (setter: React.Dispatch<React.SetStateAction<Set<string>>>, id: string) => {
    setter(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllInList = (
    setter: React.Dispatch<React.SetStateAction<Set<string>>>,
    ids: string[],
    currentSet: Set<string>
  ) => {
    const allSelected = ids.length > 0 && ids.every(id => currentSet.has(id));
    if (allSelected) {
      setter(new Set());
    } else {
      setter(new Set(ids));
    }
  };

  const filteredJournals = journalEntries.filter(
    j =>
      j.entryNumber.toLowerCase().includes(journalSearch.toLowerCase()) ||
      j.remarks.toLowerCase().includes(journalSearch.toLowerCase()) ||
      (j.reference && j.reference.toLowerCase().includes(journalSearch.toLowerCase()))
  );

  const filteredPayments = paymentEntries.filter(p => {
    if (paymentTypeFilter !== 'all' && p.type !== paymentTypeFilter) return false;
    const q = paymentSearch.toLowerCase();
    return (
      p.paymentNumber.toLowerCase().includes(q) ||
      p.partyName.toLowerCase().includes(q) ||
      (p.remarks && p.remarks.toLowerCase().includes(q))
    );
  });

  const handleExportAccounts = (format: 'excel' | 'pdf') => {
    const target = getExportRecords(chartOfAccounts, selectedAccountIds);
    const columns = [
      { header: isAr ? 'الكود' : 'Code', key: 'code' },
      { header: isAr ? 'اسم الحساب' : 'Account Name', key: 'name' },
      { header: isAr ? 'التصنيف' : 'Root Type', key: 'rootType' },
      { header: isAr ? 'النوع' : 'Kind', key: 'kind' },
      { header: isAr ? 'الرصيد الدفتري' : 'Balance', key: 'balance' }
    ];
    const rootTypeMap: Record<AccountNode['rootType'], string> = {
      Asset: isAr ? 'أصول' : 'Asset',
      Liability: isAr ? 'التزامات' : 'Liability',
      Equity: isAr ? 'حقوق ملكية' : 'Equity',
      Income: isAr ? 'إيرادات' : 'Income',
      Expense: isAr ? 'مصروفات' : 'Expense'
    };
    const rows = target.map(a => ({
      code: a.code,
      name: isAr ? a.nameAr : a.nameEn || a.nameAr,
      rootType: rootTypeMap[a.rootType],
      kind: a.isGroup ? (isAr ? 'مجموعة' : 'Group') : isAr ? 'حساب فرعي' : 'Ledger',
      balance: format === 'pdf' ? formatCurrency(a.balance) : a.balance
    }));
    if (format === 'excel') {
      exportToExcel({
        fileName: isAr ? 'دليل_الحسابات' : 'chart_of_accounts',
        sheetName: isAr ? 'دليل الحسابات' : 'COA',
        columns,
        rows,
        isAr
      });
    } else {
      triggerPdfExport({
        title: isAr ? 'دليل الحسابات الموحد' : 'Chart of Accounts',
        companyName: isAr ? settings.name : settings.nameEn || settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber,
        isAr,
        columns,
        rows
      });
    }
  };

  const handleExportJournals = (format: 'excel' | 'pdf') => {
    const target = getExportRecords(filteredJournals, selectedJournalIds);
    const columns = [
      { header: isAr ? 'رقم القيد' : 'Entry #', key: 'entryNumber' },
      { header: isAr ? 'التاريخ' : 'Date', key: 'date' },
      { header: isAr ? 'البيان' : 'Remarks', key: 'remarks' },
      { header: isAr ? 'المرجع' : 'Reference', key: 'reference' },
      { header: isAr ? 'الحسابات' : 'Lines', key: 'linesSummary' },
      { header: isAr ? 'المدين' : 'Debit', key: 'debit' },
      { header: isAr ? 'الدائن' : 'Credit', key: 'credit' },
      { header: isAr ? 'الحالة' : 'Status', key: 'status' }
    ];
    const rows = target.map(j => ({
      entryNumber: j.entryNumber,
      date: j.date,
      remarks: j.remarks,
      reference: j.reference || '—',
      linesSummary: j.lines
        .map(l => `${l.accountCode} ${l.accountName} (${l.debit > 0 ? l.debit : l.credit})`)
        .join(' | '),
      debit: format === 'pdf' ? formatCurrency(j.totalDebit) : j.totalDebit,
      credit: format === 'pdf' ? formatCurrency(j.totalCredit) : j.totalCredit,
      status:
        j.status === 'cancelled'
          ? isAr ? 'ملغي' : 'Cancelled'
          : j.status === 'draft'
          ? isAr ? 'مسودة' : 'Draft'
          : isAr ? 'مؤكد' : 'Confirmed'
    }));
    if (format === 'excel') {
      exportToExcel({
        fileName: isAr ? 'قيود_اليومية' : 'journal_entries',
        sheetName: isAr ? 'قيود اليومية' : 'Journals',
        columns,
        rows,
        isAr
      });
    } else {
      triggerPdfExport({
        title: isAr ? 'تقرير قيود اليومية' : 'Journal Entries Report',
        companyName: isAr ? settings.name : settings.nameEn || settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber,
        isAr,
        columns,
        rows
      });
    }
  };

  const handleExportPayments = (format: 'excel' | 'pdf') => {
    const target = getExportRecords(filteredPayments, selectedPaymentIds);
    const columns = [
      { header: isAr ? 'رقم السند' : 'Voucher #', key: 'paymentNumber' },
      { header: isAr ? 'النوع' : 'Type', key: 'type' },
      { header: isAr ? 'التاريخ' : 'Date', key: 'date' },
      { header: isAr ? 'الطرف' : 'Party', key: 'partyName' },
      { header: isAr ? 'البند' : 'Category', key: 'category' },
      { header: isAr ? 'طريقة السداد' : 'Method', key: 'mode' },
      { header: isAr ? 'المبلغ' : 'Amount', key: 'amount' },
      { header: isAr ? 'الحالة' : 'Status', key: 'status' },
      { header: isAr ? 'ملاحظات' : 'Remarks', key: 'remarks' }
    ];
    const rows = target.map(p => ({
      paymentNumber: p.paymentNumber,
      type: p.type === 'receive' ? (isAr ? 'سند قبض' : 'Receipt') : isAr ? 'سند صرف' : 'Payment',
      date: p.date,
      partyName: p.partyName,
      category: p.category ? getExpenseCategoryLabel(p.category) : '—',
      mode: getPaymentMethodLabel(p.modeOfPayment),
      amount: format === 'pdf' ? formatCurrency(p.amount) : p.amount,
      status:
        p.status === 'cancelled'
          ? isAr ? 'ملغي' : 'Cancelled'
          : p.status === 'draft'
          ? isAr ? 'مسودة' : 'Draft'
          : isAr ? 'مؤكد' : 'Confirmed',
      remarks: p.remarks || '—'
    }));
    if (format === 'excel') {
      exportToExcel({
        fileName: isAr ? 'سندات_القبض_والصرف' : 'payment_vouchers',
        sheetName: isAr ? 'السندات' : 'Vouchers',
        columns,
        rows,
        isAr
      });
    } else {
      triggerPdfExport({
        title: isAr ? 'سندات القبض والصرف' : 'Payment & Receipt Vouchers',
        companyName: isAr ? settings.name : settings.nameEn || settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber,
        isAr,
        columns,
        rows
      });
    }
  };

  const renderAccountTree = (parentId?: string, depth = 0) => {
    const children = chartOfAccounts.filter(n => n.parentId === parentId);
    if (children.length === 0) return null;

    return children.map(node => {
      const isExpanded = expandedNodes[node.id] ?? false;
      const hasChildren = chartOfAccounts.some(n => n.parentId === node.id);
      const isSelected = selectedAccountIds.has(node.id);

      return (
        <React.Fragment key={node.id}>
          <tr
            onClick={() => openEditAccountModal(node)}
            className={`cursor-pointer border-b border-slate-100 dark:border-slate-800/80 hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors ${
              isSelected
                ? 'bg-indigo-50/50 dark:bg-indigo-950/25'
                : node.isGroup
                ? 'font-semibold bg-slate-50/30 dark:bg-slate-900/30'
                : ''
            }`}
          >
            <td className="py-3 px-3 w-10 text-center" onClick={e => e.stopPropagation()}>
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => toggleId(setSelectedAccountIds, node.id)}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
            </td>
            <td className="py-3 px-4">
              <div
                className="flex items-center gap-2"
                style={{ [isAr ? 'marginRight' : 'marginLeft']: `${depth * 20}px` }}
              >
                {hasChildren ? (
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      toggleExpand(node.id);
                    }}
                    className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </button>
                ) : (
                  <span className="w-6 inline-block" />
                )}
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {node.code}
                </span>
                <span className="text-xs text-slate-900 dark:text-white">
                  {isAr ? node.nameAr : node.nameEn}
                </span>
                {node.isGroup && (
                  <span className="text-[10px] font-normal px-1.5 py-0.2 rounded bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
                    {isAr ? 'مجموعة رئيسية' : 'Group'}
                  </span>
                )}
              </div>
            </td>
            <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400">
              {node.rootType === 'Asset' && (isAr ? 'أصول' : 'Asset')}
              {node.rootType === 'Liability' && (isAr ? 'التزامات' : 'Liability')}
              {node.rootType === 'Equity' && (isAr ? 'حقوق ملكية' : 'Equity')}
              {node.rootType === 'Income' && (isAr ? 'إيرادات' : 'Income')}
              {node.rootType === 'Expense' && (isAr ? 'مصروفات' : 'Expense')}
            </td>
            <td className="py-3 px-4 text-xs font-mono font-semibold text-end text-slate-900 dark:text-white tabular-nums">
              {formatCurrency(node.balance)}
            </td>
          </tr>
          {isExpanded && renderAccountTree(node.id, depth + 1)}
        </React.Fragment>
      );
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. TOP MODULE KPIS & CHARTS */}
      <AccountingOverviewSection onNavigateSubTab={setActiveSubTab} />

      {/* 2. Accounting Navigation Shortcut Tiles */}
      <ModuleSubTabsBar
        activeId={activeSubTab}
        onSelect={setActiveSubTab}
        items={[
          { id: 'coa' as const, label: isAr ? 'دليل الحسابات' : 'Chart of Accounts', icon: BookOpen, count: chartOfAccounts.length, visible: true },
          { id: 'journals' as const, label: isAr ? 'قيود اليومية' : 'Journal Entries', icon: FileSpreadsheet, count: journalEntries.length, visible: true },
          { id: 'general_ledger' as const, label: isAr ? 'دفتر الأستاذ العام' : 'General Ledger', icon: BookText, visible: true },
          { id: 'payments' as const, label: isAr ? 'السندات' : 'Vouchers', icon: CreditCard, count: paymentEntries.length, visible: true },
          { id: 'payment_methods' as const, label: isAr ? 'طرق السداد' : 'Payment Methods', icon: Wallet, count: paymentMethods.length, visible: true },
          { id: 'assets' as const, label: isAr ? 'الأصول الثابتة' : 'Fixed Assets', icon: Landmark, count: fixedAssets.length, visible: true },
          { id: 'cost_centers' as const, label: isAr ? 'مراكز التكلفة' : 'Cost Centers', icon: Target, count: costCenters.length, visible: true },
          { id: 'companies' as const, label: isAr ? 'الشركات والفروع' : 'Companies & Branches', icon: Building2, count: allowedCompanies.length, visible: true },
          { id: 'reports' as const, label: isAr ? 'تقارير المحاسبة' : 'Accounting Reports', icon: BarChart3, visible: canViewAccountingReports },
          { id: 'settings' as const, label: isAr ? 'الإعدادات' : 'Settings', icon: Settings, visible: canAccessAccountingSettings }
        ].filter(item => item.visible)}
      />

      {/* SUB-TAB 1: CHART OF ACCOUNTS */}
      {activeSubTab === 'coa' && (
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'شجرة دليل الحسابات الموحد' : 'Standard Chart of Accounts'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr
                  ? 'الهيكل المحاسبي المركزي المعتمد للأصول، الالتزامات، حقوق الملكية، الإيرادات والمصروفات'
                  : 'Double-entry general ledger structure across assets, liabilities, equity, revenue, and expenses'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={() =>
                  setExpandedNodes({
                    '1': true,
                    '2': true,
                    '3': true,
                    '4': true,
                    '5': true,
                    '11': true,
                    '12': true,
                    '21': true,
                    '51': true
                  })
                }
                className="px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
              >
                {isAr ? 'توسيع الكل' : 'Expand All'}
              </button>
              <button
                onClick={() => setExpandedNodes({})}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
              >
                {isAr ? 'طي الكل' : 'Collapse All'}
              </button>
              <button
                onClick={() => openAddAccountModal()}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>{isAr ? 'إضافة حساب' : 'Add Account'}</span>
              </button>
            </div>
          </div>

          {coaError && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{coaError}</span>
              </div>
              <button type="button" onClick={() => setCoaError(null)} className="p-0.5 hover:opacity-75">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <SelectionExportBar
            totalCount={chartOfAccounts.length}
            selectedCount={selectedAccountIds.size}
            onToggleSelectAll={() =>
              toggleAllInList(
                setSelectedAccountIds,
                chartOfAccounts.map(a => a.id),
                selectedAccountIds
              )
            }
            onClearSelection={() => setSelectedAccountIds(new Set())}
            onExportExcel={() => handleExportAccounts('excel')}
            onExportPdf={() => handleExportAccounts('pdf')}
            onDeleteSelected={handleDeleteSelectedAccounts}
            isAr={isAr}
          />

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={chartOfAccounts.length > 0 && chartOfAccounts.every(a => selectedAccountIds.has(a.id))}
                      onChange={() =>
                        toggleAllInList(
                          setSelectedAccountIds,
                          chartOfAccounts.map(a => a.id),
                          selectedAccountIds
                        )
                      }
                      className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </th>
                  <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'اسم الحساب / الكود' : 'Account Name & Code'}</th>
                  <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'التصنيف' : 'Classification'}</th>
                  <th className="py-2.5 px-4 text-end font-semibold">{isAr ? 'الرصيد الدفتري' : 'Ledger Balance'}</th>
                </tr>
              </thead>
              <tbody>{renderAccountTree(undefined, 0)}</tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: JOURNAL ENTRIES */}
      {activeSubTab === 'journals' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div className="relative flex-1 max-w-md">
              <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
              <input
                type="text"
                value={journalSearch}
                onChange={e => setJournalSearch(e.target.value)}
                placeholder={isAr ? 'بحث برقم القيد أو البيان أو المرجع...' : 'Search journal entry number or remarks...'}
                className={`w-full py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 ${
                  isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
                }`}
              />
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                <button
                  onClick={() => setJournalViewMode('table')}
                  title={isAr ? 'عرض الجدول' : 'Table View'}
                  className={`p-1.5 rounded-md transition-colors ${
                    journalViewMode === 'table'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setJournalViewMode('cards')}
                  title={isAr ? 'عرض الكروت' : 'Cards View'}
                  className={`p-1.5 rounded-md transition-colors ${
                    journalViewMode === 'cards'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={openAddJournalModal}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>{isAr ? 'إضافة قيد يومية' : 'Add Journal Entry'}</span>
              </button>
            </div>
          </div>

          {journalDeleteWarning && (
            <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{journalDeleteWarning}</span>
              </div>
              <button
                type="button"
                onClick={() => setJournalDeleteWarning('')}
                className="p-1 rounded hover:bg-amber-100 dark:hover:bg-amber-900/50"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <SelectionExportBar
            totalCount={filteredJournals.length}
            selectedCount={selectedJournalIds.size}
            onToggleSelectAll={() =>
              toggleAllInList(
                setSelectedJournalIds,
                filteredJournals.map(j => j.id),
                selectedJournalIds
              )
            }
            onClearSelection={() => setSelectedJournalIds(new Set())}
            onExportExcel={() => handleExportJournals('excel')}
            onExportPdf={() => handleExportJournals('pdf')}
            onDeleteSelected={canDeleteAccounting ? handleDeleteSelectedJournals : undefined}
            isAr={isAr}
          />

          {journalViewMode === 'cards' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredJournals.map(entry => {
                const isSelected = selectedJournalIds.has(entry.id);
                return (
                  <div
                    key={entry.id}
                    onClick={() => openEditJournalModal(entry)}
                    className={`cursor-pointer p-4 bg-white dark:bg-slate-900 border rounded-xl space-y-3 transition-colors shadow-xs ${
                      isSelected
                        ? 'border-indigo-500 ring-1 ring-indigo-500/30 bg-indigo-50/20 dark:bg-indigo-950/20'
                        : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-2">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onClick={e => e.stopPropagation()}
                          onChange={() => toggleId(setSelectedJournalIds, entry.id)}
                          className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <div>
                          <span className="font-mono font-bold text-xs text-indigo-600 dark:text-indigo-400">
                            {entry.entryNumber}
                          </span>
                          <div className="text-[11px] text-slate-400 mt-0.5">{entry.date}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {entry.status === 'cancelled' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded">
                            <Ban className="w-3 h-3" />
                            <span>{isAr ? 'ملغي' : 'Cancelled'}</span>
                          </span>
                        ) : entry.status === 'draft' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded">
                            <Clock className="w-3 h-3" />
                            <span>{isAr ? 'مسودة' : 'Draft'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{isAr ? 'مؤكد' : 'Confirmed'}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {entry.remarks}
                    </div>

                    {entry.reference && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        {isAr ? 'مرجع:' : 'Ref:'} {entry.reference}
                      </div>
                    )}

                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 space-y-1.5 text-[11px]">
                      {entry.lines.slice(0, 3).map((l, i) => (
                        <div key={i} className="flex items-center justify-between">
                          <span className="truncate max-w-[160px] text-slate-600 dark:text-slate-300">
                            {l.accountCode} - {l.accountName}
                          </span>
                          <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                            {l.debit > 0 ? formatCurrency(l.debit) : formatCurrency(l.credit)}
                          </span>
                        </div>
                      ))}
                      {entry.lines.length > 3 && (
                        <div className="text-[10px] text-slate-400 text-center">
                          +{entry.lines.length - 3} {isAr ? 'بنود أخرى' : 'more lines'}
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                      <span className="text-slate-500">{isAr ? 'إجمالي القيد:' : 'Total:'}</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {formatCurrency(entry.totalDebit)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={filteredJournals.length > 0 && filteredJournals.every(j => selectedJournalIds.has(j.id))}
                          onChange={() =>
                            toggleAllInList(
                              setSelectedJournalIds,
                              filteredJournals.map(j => j.id),
                              selectedJournalIds
                            )
                          }
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'رقم القيد' : 'Entry #'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'التاريخ' : 'Date'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'البيان والشرح' : 'Remarks / Reference'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'إجمالي المدين' : 'Debit'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'إجمالي الدائن' : 'Credit'}</th>
                      <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {filteredJournals.map(entry => {
                      const isSelected = selectedJournalIds.has(entry.id);
                      return (
                        <tr
                          key={entry.id}
                          onClick={() => openEditJournalModal(entry)}
                          className={`cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${
                            isSelected ? 'bg-indigo-50/40 dark:bg-indigo-950/25' : ''
                          }`}
                        >
                          <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleId(setSelectedJournalIds, entry.id)}
                              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-3 font-mono font-medium text-slate-900 dark:text-white">
                            {entry.entryNumber}
                          </td>
                          <td className="py-3 px-3 text-slate-600 dark:text-slate-300 tabular-nums">
                            {entry.date}
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-medium text-slate-800 dark:text-slate-200">{entry.remarks}</div>
                            {entry.reference && (
                              <div className="text-[11px] text-slate-400 font-mono">{isAr ? 'مرجع:' : 'Ref:'} {entry.reference}</div>
                            )}
                            <div className="mt-1 space-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                              {entry.lines.map((l, i) => (
                                <div key={i} className="flex items-center gap-2">
                                  <span className="font-mono text-slate-400">{l.accountCode}</span>
                                  <span>{l.accountName}</span>
                                  <span className="tabular-nums font-mono text-slate-700 dark:text-slate-300">
                                    {l.debit > 0 ? `(${isAr ? 'مدين' : 'Dr'}: ${formatCurrency(l.debit)})` : `(${isAr ? 'دائن' : 'Cr'}: ${formatCurrency(l.credit)})`}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-end font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {formatCurrency(entry.totalDebit)}
                          </td>
                          <td className="py-3 px-3 text-end font-mono font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                            {formatCurrency(entry.totalCredit)}
                          </td>
                          <td className="py-3 px-3 text-center">
                            {entry.status === 'cancelled' ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded">
                                <Ban className="w-3 h-3" />
                                <span>{isAr ? 'ملغي' : 'Cancelled'}</span>
                              </span>
                            ) : entry.status === 'draft' ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded">
                                <Clock className="w-3 h-3" />
                                <span>{isAr ? 'مسودة' : 'Draft'}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>{isAr ? 'مؤكد' : 'Confirmed'}</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: PAYMENT ENTRIES (سندات القبض والصرف والمصروفات) */}
      {activeSubTab === 'payments' && (
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
                <input
                  type="text"
                  value={paymentSearch}
                  onChange={e => setPaymentSearch(e.target.value)}
                  placeholder={isAr ? 'بحث برقم السند أو الطرف أو الملاحظات...' : 'Search voucher number or party...'}
                  className={`w-full py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 ${
                    isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
                  }`}
                />
              </div>

              {/* Voucher Type Filter */}
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start sm:self-auto">
                <button
                  onClick={() => setPaymentTypeFilter('all')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    paymentTypeFilter === 'all'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {isAr ? 'الكل' : 'All'}
                </button>
                <button
                  onClick={() => setPaymentTypeFilter('receive')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    paymentTypeFilter === 'receive'
                      ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {isAr ? 'سند قبض' : 'Receipts'}
                </button>
                <button
                  onClick={() => setPaymentTypeFilter('pay')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    paymentTypeFilter === 'pay'
                      ? 'bg-white dark:bg-slate-700 text-rose-700 dark:text-rose-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {isAr ? 'سند صرف' : 'Payments'}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                <button
                  onClick={() => setPaymentViewMode('table')}
                  title={isAr ? 'عرض الجدول' : 'Table View'}
                  className={`p-1.5 rounded-md transition-colors ${
                    paymentViewMode === 'table'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setPaymentViewMode('cards')}
                  title={isAr ? 'عرض الكروت' : 'Cards View'}
                  className={`p-1.5 rounded-md transition-colors ${
                    paymentViewMode === 'cards'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={() => openAddPaymentModal()}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>{isAr ? 'إضافة سند' : 'Add Payment'}</span>
              </button>
            </div>
          </div>

          {paymentDeleteWarning && (
            <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{paymentDeleteWarning}</span>
              </div>
              <button
                type="button"
                onClick={() => setPaymentDeleteWarning('')}
                className="p-1 rounded hover:bg-amber-100 dark:hover:bg-amber-900/50"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <SelectionExportBar
            totalCount={filteredPayments.length}
            selectedCount={selectedPaymentIds.size}
            onToggleSelectAll={() =>
              toggleAllInList(
                setSelectedPaymentIds,
                filteredPayments.map(p => p.id),
                selectedPaymentIds
              )
            }
            onClearSelection={() => setSelectedPaymentIds(new Set())}
            onExportExcel={() => handleExportPayments('excel')}
            onExportPdf={() => handleExportPayments('pdf')}
            onDeleteSelected={canDeleteAccounting ? handleDeleteSelectedPayments : undefined}
            isAr={isAr}
          />

          {paymentViewMode === 'cards' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPayments.map(payment => {
                const isDraft = payment.status === 'draft';
                const isSelected = selectedPaymentIds.has(payment.id);
                return (
                  <div
                    key={payment.id}
                    onClick={() => openEditPaymentModal(payment)}
                    className={`cursor-pointer p-4 bg-white dark:bg-slate-900 border rounded-xl space-y-3 transition-colors shadow-xs ${
                      isSelected
                        ? 'border-indigo-500 ring-1 ring-indigo-500/30 bg-indigo-50/20 dark:bg-indigo-950/20'
                        : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onClick={e => e.stopPropagation()}
                          onChange={() => toggleId(setSelectedPaymentIds, payment.id)}
                          className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-xs text-indigo-600 dark:text-indigo-400">
                              {payment.paymentNumber}
                            </span>
                            {payment.status === 'cancelled' ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-1.5 py-0.5 rounded">
                                <Ban className="w-2.5 h-2.5" />
                                <span>{isAr ? 'ملغي' : 'Cancelled'}</span>
                              </span>
                            ) : isDraft ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.5 rounded">
                                <Clock className="w-2.5 h-2.5" />
                                <span>{isAr ? 'مسودة' : 'Draft'}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded">
                                <CheckCircle2 className="w-2.5 h-2.5" />
                                <span>{isAr ? 'مؤكد' : 'Confirmed'}</span>
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{payment.date}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        {payment.type === 'receive' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
                            <TrendingUp className="w-3 h-3" />
                            <span>{isAr ? 'سند قبض' : 'Receipt'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded">
                            <TrendingDown className="w-3 h-3" />
                            <span>{isAr ? 'سند صرف' : 'Payment'}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="font-bold text-sm text-slate-900 dark:text-white">
                        {payment.partyName}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                        <span>
                          {payment.partyType === 'client' && (isAr ? 'عميل' : 'Client')}
                          {payment.partyType === 'supplier' && (isAr ? 'مورد' : 'Supplier')}
                          {payment.partyType === 'employee' && (isAr ? 'موظف' : 'Employee')}
                          {payment.partyType === 'other' && (isAr ? 'طرف عام' : 'Other')}
                        </span>
                        {payment.category && (
                          <span className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {getExpenseCategoryLabel(payment.category)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <span>{isAr ? 'المبلغ:' : 'Amount:'}</span>
                      <span className="font-mono font-bold text-base text-slate-900 dark:text-white">
                        {formatCurrency(payment.amount)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{isAr ? 'طريقة السداد:' : 'Payment Mode:'}</span>
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {getPaymentMethodLabel(payment.modeOfPayment)}
                      </span>
                    </div>

                    {payment.remarks && (
                      <p className="text-[11px] text-slate-400 truncate">{payment.remarks}</p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={filteredPayments.length > 0 && filteredPayments.every(p => selectedPaymentIds.has(p.id))}
                          onChange={() =>
                            toggleAllInList(
                              setSelectedPaymentIds,
                              filteredPayments.map(p => p.id),
                              selectedPaymentIds
                            )
                          }
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'رقم السند' : 'Voucher #'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'النوع' : 'Type'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'التاريخ' : 'Date'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'الطرف / البند' : 'Party / Category'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'طريقة الدفع' : 'Payment Mode'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'المبلغ' : 'Amount'}</th>
                      <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'ملاحظات' : 'Remarks'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {filteredPayments.map(payment => {
                      const isDraft = payment.status === 'draft';
                      const isSelected = selectedPaymentIds.has(payment.id);
                      return (
                        <tr
                          key={payment.id}
                          onClick={() => openEditPaymentModal(payment)}
                          className={`cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${
                            isSelected ? 'bg-indigo-50/40 dark:bg-indigo-950/25' : ''
                          }`}
                        >
                          <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleId(setSelectedPaymentIds, payment.id)}
                              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-3 font-mono font-medium text-slate-900 dark:text-white">
                            {payment.paymentNumber}
                          </td>
                          <td className="py-3 px-3">
                            {payment.type === 'receive' ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
                                <TrendingUp className="w-3 h-3" />
                                <span>{isAr ? 'سند قبض' : 'Receipt'}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded">
                                <TrendingDown className="w-3 h-3" />
                                <span>{isAr ? 'سند صرف' : 'Payment'}</span>
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-slate-600 dark:text-slate-300 tabular-nums">
                            {payment.date}
                          </td>
                          <td className="py-3 px-3 font-medium text-slate-900 dark:text-white">
                            <div>{payment.partyName}</div>
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5">
                              <span>
                                {payment.partyType === 'client' && (isAr ? 'عميل' : 'Client')}
                                {payment.partyType === 'supplier' && (isAr ? 'مورد' : 'Supplier')}
                                {payment.partyType === 'employee' && (isAr ? 'موظف' : 'Employee')}
                                {payment.partyType === 'other' && (isAr ? 'طرف عام' : 'Other')}
                              </span>
                              {payment.category && (
                                <span className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                  {getExpenseCategoryLabel(payment.category)}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                            {getPaymentMethodLabel(payment.modeOfPayment)}
                            {payment.referenceNumber && (
                              <div className="text-[10px] text-slate-400 font-mono">{isAr ? 'مرجع:' : 'Ref:'} {payment.referenceNumber}</div>
                            )}
                          </td>
                          <td className="py-3 px-3 text-end font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                            {formatCurrency(payment.amount)}
                          </td>
                          <td className="py-3 px-3 text-center">
                            {payment.status === 'cancelled' ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded">
                                <Ban className="w-3 h-3" />
                                <span>{isAr ? 'ملغي' : 'Cancelled'}</span>
                              </span>
                            ) : isDraft ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded">
                                <Clock className="w-3 h-3" />
                                <span>{isAr ? 'مسودة' : 'Draft'}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>{isAr ? 'مؤكد' : 'Confirmed'}</span>
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-slate-500 dark:text-slate-400 text-[11px] max-w-[180px] truncate">
                            {payment.remarks || '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2.5: GENERAL LEDGER */}
      {activeSubTab === 'general_ledger' && <GeneralLedgerTab />}

      {/* SUB-TAB 3.5: PAYMENT METHODS */}
      {activeSubTab === 'payment_methods' && <PaymentMethodsManager />}

      {/* SUB-TAB 3.6: FIXED ASSETS */}
      {activeSubTab === 'assets' && <FixedAssetsTab />}

      {/* SUB-TAB 4: COST CENTERS */}
      {activeSubTab === 'cost_centers' && <CostCentersTab />}

      {/* SUB-TAB 4.5: COMPANIES & BRANCHES */}
      {activeSubTab === 'companies' && <CompaniesTab />}

      {/* SUB-TAB 5: ACCOUNTING REPORTS */}
      {activeSubTab === 'reports' && canViewAccountingReports && <AccountingReportsTab />}

      {/* SUB-TAB 6: ACCOUNTING SETTINGS */}
      {activeSubTab === 'settings' && canAccessAccountingSettings && (
        <ModuleSettingsPanel moduleKey="accounting" />
      )}

      {/* MODALS */}
      {/* 1. Account Modal */}
      {isAccountModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white min-w-0 flex-1">
                {editingAccount
                  ? (isAr ? `تعديل الحساب: ${editingAccount.code} - ${editingAccount.nameAr}` : `Edit Account: ${editingAccount.code}`)
                  : (isAr ? 'إضافة حساب جديد إلى دليل الحسابات' : 'Create New Account')}
              </h3>
              <div className="flex items-center gap-1.5 shrink-0">
                {editingAccount && editingAccount.isGroup && (
                  <button
                    type="button"
                    onClick={() =>
                      openAddAccountModal(editingAccount.id, editingAccount.rootType, `${editingAccount.code}0`)
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إضافة حساب فرعي' : 'Add Sub-Account'}</span>
                  </button>
                )}
                {editingAccount && (
                  !confirmDeleteAccount ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteAccount(true)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const hasChildren = chartOfAccounts.some(a => a.parentId === editingAccount.id);
                          if (hasChildren) {
                            setAccountFormError(
                              isAr
                                ? 'لا يمكن حذف هذا الحساب لأنه يحتوي على حسابات فرعية تحته.'
                                : 'Cannot delete this account because it has sub-accounts.'
                            );
                            setConfirmDeleteAccount(false);
                            return;
                          }
                          deleteAccountNode(editingAccount.id);
                          setIsAccountModalOpen(false);
                          setEditingAccount(null);
                          setConfirmDeleteAccount(false);
                        }}
                        className="px-2.5 py-1 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors whitespace-nowrap"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteAccount(false)}
                        className="px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                      >
                        {isAr ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  )
                )}
                <button
                  type="button"
                  onClick={() => {
                    setIsAccountModalOpen(false);
                    setEditingAccount(null);
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleCreateAccount} className="p-5 space-y-4">
              {accountFormError && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{accountFormError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'التصنيف الرئيسي' : 'Root Type'}
                </label>
                <select
                  required
                  value={newAccountRootType}
                  onChange={e => setNewAccountRootType(e.target.value as AccountNode['rootType'] | '')}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  <option value="">{isAr ? '— اختر التصنيف الرئيسي —' : '— Select Root Type —'}</option>
                  <option value="Asset">{isAr ? 'الأصول' : 'Asset'}</option>
                  <option value="Liability">{isAr ? 'الالتزامات' : 'Liability'}</option>
                  <option value="Equity">{isAr ? 'حقوق الملكية' : 'Equity'}</option>
                  <option value="Income">{isAr ? 'الإيرادات' : 'Income'}</option>
                  <option value="Expense">{isAr ? 'المصروفات' : 'Expense'}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'الحساب الأب' : 'Parent Account'}
                </label>
                <select
                  value={newAccountParentId}
                  onChange={e => setNewAccountParentId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  <option value="">{isAr ? '— اختر الحساب الأب (أو جذر) —' : '— Select Parent Account (or Root) —'}</option>
                  {chartOfAccounts
                    .filter(a => a.isGroup)
                    .map(a => (
                      <option key={a.id} value={a.id}>
                        {a.code} - {isAr ? a.nameAr : a.nameEn}
                      </option>
                    ))}
                </select>
              </div>

              <div className={`grid ${editingAccount ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
                <div className={editingAccount ? 'hidden' : ''}>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'رمز الحساب' : 'Account Code'}
                  </label>
                  <input
                    type="text"
                    required
                    readOnly={Boolean(editingAccount)}
                    disabled={Boolean(editingAccount)}
                    value={newAccountCode}
                    onChange={e => setNewAccountCode(e.target.value)}
                    title={editingAccount ? (isAr ? 'رمز الحساب ثابت ولا يمكن تعديله بعد الإنشاء' : 'Account code is fixed after creation') : undefined}
                    placeholder="e.g. 1115"
                    className={`w-full px-3 py-2 text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-lg ${
                      editingAccount
                        ? 'bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 cursor-not-allowed select-all'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white'
                    }`}
                  />
                </div>
                <div className={`flex items-center ${editingAccount ? 'pt-1' : 'pt-5'}`}>
                  <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={newAccountIsGroup}
                      onChange={e => setNewAccountIsGroup(e.target.checked)}
                      className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>{isAr ? 'حساب مجموعة (له فروع)' : 'Group (has children)'}</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'اسم الحساب (عربي)' : 'Account Name (Arabic)'}
                </label>
                <input
                  type="text"
                  required
                  value={newAccountNameAr}
                  onChange={e => setNewAccountNameAr(e.target.value)}
                  placeholder="e.g. بنك الراجحي حساب جاري"
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'اسم الحساب (إنجليزي)' : 'Account Name (English)'}
                </label>
                <input
                  type="text"
                  value={newAccountNameEn}
                  onChange={e => setNewAccountNameEn(e.target.value)}
                  placeholder="e.g. Al Rajhi Bank Current Account"
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              {accountSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{accountSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsAccountModalOpen(false);
                    setEditingAccount(null);
                  }}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs"
                >
                  {isAr ? 'حفظ' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Journal Modal */}
      {isJournalModalOpen && (() => {
        const liveJournal = editingJournal
          ? journalEntries.find(j => j.id === editingJournal.id) || editingJournal
          : null;
        const isJournalLocked = Boolean(liveJournal && liveJournal.status !== 'draft');
        const currentJournalIdx = liveJournal
          ? filteredJournals.findIndex(j => j.id === liveJournal.id)
          : -1;

        const closeJournalModal = () => {
          setIsJournalModalOpen(false);
          setEditingJournal(null);
          setJournalSaveNotice(null);
        };

        const handleTriggerCancelJournal = () => {
          if (!liveJournal || liveJournal.status !== 'submitted') return;
          cancelJournalEntry(liveJournal.id);
          setEditingJournal({ ...liveJournal, status: 'cancelled' });
          setJournalSaveNotice(isAr ? 'تم إلغاء القيد وعكس أثره المحاسبي بنجاح.' : 'Journal entry cancelled and reversed.');
          setTimeout(() => setJournalSaveNotice(null), 3500);
        };

        const handleAmendCancelledJournal = () => {
          if (!liveJournal || liveJournal.status !== 'cancelled') return;
          const amended = addJournalEntry({
            companyId: liveJournal.companyId || activeCompany.id,
            branchId: liveJournal.branchId,
            branchName: liveJournal.branchName,
            entryNumber: `${settings.journalPrefix}-${Date.now().toString().slice(-4)}`,
            date: new Date().toISOString().split('T')[0],
            postingDate: new Date().toISOString().split('T')[0],
            lines: liveJournal.lines.map((l, idx) => ({ ...l, id: `jl-amend-${Date.now()}-${idx}` })),
            totalDebit: liveJournal.totalDebit,
            totalCredit: liveJournal.totalCredit,
            status: 'draft',
            remarks: liveJournal.remarks,
            reference: liveJournal.reference,
            attachments: liveJournal.attachments
          });
          openEditJournalModal(amended);
          setJournalSaveNotice(isAr ? 'تم إنشاء نسخة معدلة كمسودة قابلة للتحرير.' : 'Created amended draft copy.');
          setTimeout(() => setJournalSaveNotice(null), 3500);
        };

        const journalStatusBadge = liveJournal ? (
          liveJournal.status === 'cancelled' ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-2 py-0.5 rounded">
              <Ban className="w-3 h-3" />
              <span>{isAr ? 'ملغي' : 'Cancelled'}</span>
            </span>
          ) : liveJournal.status === 'draft' ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded">
              <Clock className="w-3 h-3" />
              <span>{isAr ? 'مسودة' : 'Draft'}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded">
              <CheckCircle2 className="w-3 h-3" />
              <span>{isAr ? 'مؤكد' : 'Confirmed'}</span>
            </span>
          )
        ) : (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded">
            <Clock className="w-3 h-3" />
            <span>{isAr ? 'مسودة جديدة' : 'New Draft'}</span>
          </span>
        );

        const journalActionItems: ErpDropdownItem[] = [
          ...(liveJournal && liveJournal.status === 'draft' && canPostAccounting
            ? [
                {
                  id: 'submit-journal',
                  label: isAr ? 'اعتماد وترحيل القيد' : 'Submit & Post Journal',
                  icon: CheckCircle2,
                  disabled: !isBalanced,
                  onClick: handleSubmitAndConfirmJournal
                }
              ]
            : []),
          ...(liveJournal && liveJournal.status === 'submitted' && canPostAccounting
            ? [
                {
                  id: 'cancel-journal',
                  label: isAr ? 'إلغاء القيد وعكس الأرصدة' : 'Cancel & Reverse Journal',
                  icon: Ban,
                  danger: true,
                  confirmText: isAr ? 'تأكيد إلغاء القيد وعكس أرصدة الحسابات؟' : 'Cancel journal & reverse balances?',
                  confirmYesLabel: isAr ? 'نعم، إلغاء' : 'Yes, Cancel',
                  onClick: handleTriggerCancelJournal
                }
              ]
            : []),
          ...(liveJournal && liveJournal.status === 'cancelled'
            ? [
                {
                  id: 'amend-journal',
                  label: isAr ? 'إنشاء نسخة معدلة (مسودة)' : 'Amend as New Draft',
                  icon: Copy,
                  onClick: handleAmendCancelledJournal
                }
              ]
            : [])
        ];

        const journalSidebarChips: ErpSidebarLinkChip[] = liveJournal?.reference
          ? [
              {
                id: 'jv-ref',
                label: `${isAr ? 'مرجع' : 'Ref'}: ${liveJournal.reference}`,
                tone: 'slate'
              }
            ]
          : [];

        return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-6xl max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 shrink-0 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1 flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {liveJournal
                      ? isAr ? `قيد يومية: ${liveJournal.entryNumber}` : `Journal: ${liveJournal.entryNumber}`
                      : isAr ? 'إضافة قيد يومية' : 'Add Journal Entry'}
                  </h3>
                  {journalStatusBadge}
                </div>

                <ErpDocToolbar
                  isAr={isAr}
                  actionItems={journalActionItems}
                  primaryAction={
                    liveJournal && liveJournal.status === 'draft' && canPostAccounting
                      ? {
                          label: isAr ? 'اعتماد وترحيل' : 'Submit',
                          icon: CheckCircle2,
                          tone: 'indigo',
                          disabled: !isBalanced,
                          onClick: handleSubmitAndConfirmJournal
                        }
                      : undefined
                  }
                  onPrint={liveJournal ? () => setPrintingJournal(liveJournal) : undefined}
                  prevNext={
                    liveJournal && filteredJournals.length > 1 && currentJournalIdx >= 0
                      ? {
                          hasPrev: currentJournalIdx > 0,
                          hasNext: currentJournalIdx < filteredJournals.length - 1,
                          onPrev: () => openEditJournalModal(filteredJournals[currentJournalIdx - 1]),
                          onNext: () => openEditJournalModal(filteredJournals[currentJournalIdx + 1]),
                          counterText: `${currentJournalIdx + 1} / ${filteredJournals.length}`
                        }
                      : undefined
                  }
                  deleteConfig={
                    liveJournal && canDeleteAccounting && (liveJournal.status === 'draft' || liveJournal.status === 'cancelled')
                      ? {
                          label: isAr ? 'حذف القيد' : 'Delete',
                          onDelete: () => {
                            const res = deleteJournalEntry(liveJournal.id);
                            if (!res.ok) {
                              setJournalFormError(
                                res.reason === 'no_permission'
                                  ? isAr
                                    ? 'ليست لديك صلاحية حذف قيود اليومية.'
                                    : 'You do not have permission to delete journals.'
                                  : isAr
                                  ? 'يجب إلغاء القيد أولاً قبل حذفه.'
                                  : 'Journal must be cancelled before deletion.'
                              );
                              return;
                            }
                            closeJournalModal();
                          }
                        }
                      : undefined
                  }
                  sidebarOpen={showJournalSidebar}
                  onToggleSidebar={() => setShowJournalSidebar(s => !s)}
                  onClose={closeJournalModal}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    <span>{isAr ? 'الشركة:' : 'Company:'}</span>
                    <select
                      disabled={isJournalLocked}
                      value={activeCompany.id}
                      onChange={e => {
                        const nextId = e.target.value;
                        const nextBranches = getCompanyBranches(nextId).filter(
                          b => b.isActive && (!currentUser?.allowedBranchIds || currentUser.allowedBranchIds.includes(b.id))
                        );
                        const nextDef = nextBranches.find(b => b.isDefault) || nextBranches[0];
                        switchCompany(nextId, { preserveModal: true });
                        setJournalBranchId(nextDef?.id || '');
                        setJournalLines(prev =>
                          prev.map(line => ({
                            ...line,
                            accountId: '',
                            accountCode: '',
                            accountName: '',
                            costCenterId: '',
                            costCenterName: ''
                          }))
                        );
                      }}
                      aria-label={isAr ? 'تغيير الشركة' : 'Change Company'}
                      className="px-2 py-0.5 text-[11px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-indigo-500 disabled:opacity-60"
                    >
                      {allowedCompanies.map(c => (
                        <option key={c.id} value={c.id}>
                          {isAr ? c.settings.name : c.settings.nameEn || c.settings.name} ({c.settings.currency})
                        </option>
                      ))}
                    </select>
                  </div>

                  {(branches.length > 0 || journalBranchId) && (
                    <div className="flex items-center gap-1.5 min-w-[200px]">
                      <GitBranch className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                      <span>{isAr ? 'الفرع:' : 'Branch:'}</span>
                      <div className="flex-1 min-w-[165px]">
                        <SelectOrAdd
                          entityType="branch"
                          compact
                          disabled={isJournalLocked}
                          value={journalBranchId}
                          placeholder={isAr ? '-- بدون فرع --' : '-- No Branch --'}
                          onChange={setJournalBranchId}
                          options={branches
                            .filter(b => b.isActive || b.id === journalBranchId)
                            .map(b => ({
                              value: b.id,
                              label: `${isAr ? b.nameAr : b.nameEn || b.nameAr} (${b.code})`
                            }))}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {!isJournalLocked && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isAr ? 'تأكد من توازن إجمالي المدين والدائن قبل الاعتماد' : 'Double-entry rule: Debit must equal Credit'}
                  </p>
                )}
              </div>
            </div>

            <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
              <ErpDocSidebar
                open={showJournalSidebar}
                title={journalRemarks || liveJournal?.remarks || (isAr ? 'قيد يومية' : 'Journal Entry')}
                docNumber={liveJournal?.entryNumber}
                statusBadge={journalStatusBadge}
                isLocked={isJournalLocked}
                onPrint={liveJournal ? () => setPrintingJournal(liveJournal) : undefined}
                attachmentsCount={journalAttachments.length}
                linkedChips={journalSidebarChips}
                createdByName={currentUser?.name}
                docDate={journalDate}
                isAr={isAr}
              />

              <form onSubmit={handleSaveJournal} className="flex-1 overflow-y-auto p-6 space-y-4">
                {liveJournal && (
                  <ErpDocLockBanner
                    status={liveJournal.status}
                    isAr={isAr}
                    onAmend={handleAmendCancelledJournal}
                  />
                )}

                <fieldset disabled={isJournalLocked} className="space-y-4 disabled:opacity-90">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'تاريخ القيد' : 'Posting Date'}
                  </label>
                  <input
                    type="date"
                    required
                    value={journalDate}
                    onChange={e => setJournalDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'المرجع / المستند' : 'Reference Doc #'}
                  </label>
                  <input
                    type="text"
                    value={journalReference}
                    onChange={e => setJournalReference(e.target.value)}
                    placeholder="e.g. DOC-908"
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'البيان العام' : 'General Remarks'}
                  </label>
                  <input
                    type="text"
                    required
                    value={journalRemarks}
                    onChange={e => setJournalRemarks(e.target.value)}
                    placeholder={isAr ? 'شرح سبب القيد...' : 'Purpose of entry...'}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Journal Lines Table */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                      <th className="py-2.5 px-3 text-start font-semibold min-w-[210px]">{isAr ? 'الحساب المحاسبي' : 'Ledger Account'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold min-w-[175px]">{isAr ? 'مركز التكلفة' : 'Cost Center'}</th>
                      <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'ملاحظة البند' : 'Line Notes'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold w-28">{isAr ? 'مدين' : 'Debit'}</th>
                      <th className="py-2.5 px-3 text-end font-semibold w-28">{isAr ? 'دائن' : 'Credit'}</th>
                      <th className="py-2.5 px-2 text-center w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {journalLines.map((line, idx) => (
                      <tr key={idx}>
                        <td className="py-2 px-3">
                          <SelectOrAdd
                            entityType="account"
                            compact
                            required
                            disabled={isJournalLocked}
                            value={line.accountId}
                            onChange={val => handleLineAccountChange(idx, val)}
                            placeholder={isAr ? 'اختر الحساب أو أضف جديد...' : 'Select or add account...'}
                            options={chartOfAccounts
                              .filter(a => !a.isGroup)
                              .map(a => ({
                                value: a.id,
                                label: `${a.code} - ${isAr ? a.nameAr : a.nameEn}`
                              }))}
                          />
                        </td>
                        <td className="py-2 px-3">
                          <SelectOrAdd
                            entityType="cost_center"
                            compact
                            disabled={isJournalLocked}
                            value={line.costCenterId}
                            onChange={ccId => {
                              const cc = costCenters.find(c => c.id === ccId);
                              setJournalLines(prev => {
                                const copy = [...prev];
                                copy[idx] = {
                                  ...copy[idx],
                                  costCenterId: ccId,
                                  costCenterName: cc ? (isAr ? cc.nameAr : cc.nameEn || cc.nameAr) : ''
                                };
                                return copy;
                              });
                            }}
                            placeholder={isAr ? 'اختر مركز التكلفة أو أضف جديد...' : 'Select or add cost center...'}
                            options={activeCostCenters.map(cc => ({
                              value: cc.id,
                              label: `${cc.code} - ${isAr ? cc.nameAr : cc.nameEn || cc.nameAr}`
                            }))}
                          />
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={line.notes}
                            onChange={e => {
                              const v = e.target.value;
                              setJournalLines(prev => {
                                const copy = [...prev];
                                copy[idx].notes = v;
                                return copy;
                              });
                            }}
                            placeholder={isAr ? 'بيان خاص بالسطر' : 'Line note'}
                            className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          />
                        </td>
                        <td className="py-2 px-3 text-end">
                          <NumericInput
                            min={0}
                            allowBlank
                            value={line.debit || ''}
                            onChange={val => handleLineDebitChange(idx, val)}
                            className="w-full px-2 py-1.5 text-xs font-mono font-bold text-end bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white tabular-nums"
                            placeholder="0.00"
                          />
                        </td>
                        <td className="py-2 px-3 text-end">
                          <NumericInput
                            min={0}
                            allowBlank
                            value={line.credit || ''}
                            onChange={val => handleLineCreditChange(idx, val)}
                            className="w-full px-2 py-1.5 text-xs font-mono font-bold text-end bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white tabular-nums"
                            placeholder="0.00"
                          />
                        </td>
                        <td className="py-2 px-2 text-center">
                          {!isJournalLocked && journalLines.length > 2 && (
                            <button
                              type="button"
                              onClick={() => removeJournalLine(idx)}
                              className="text-slate-400 hover:text-rose-500 p-1"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100/70 dark:bg-slate-800/80 font-mono font-bold border-t border-slate-200 dark:border-slate-800">
                      <td colSpan={3} className="py-2.5 px-3 text-slate-700 dark:text-slate-200">
                        <div className="flex items-center justify-between">
                          {!isJournalLocked ? (
                            <button
                              type="button"
                              onClick={addJournalLine}
                              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 font-sans"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>{isAr ? '+ إضافة سطر محاسبي' : '+ Add Line'}</span>
                            </button>
                          ) : <span />}
                          <span>{isAr ? 'المجموع الإجمالي:' : 'Total:'}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-end text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {formatCurrency(totalDebit)}
                      </td>
                      <td className="py-2.5 px-3 text-end text-indigo-600 dark:text-indigo-400 tabular-nums">
                        {formatCurrency(totalCredit)}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Balance status banner */}
              <div
                className={`flex items-center justify-between p-3 rounded-xl text-xs font-medium ${
                  isBalanced
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                    : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                }`}
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {isBalanced
                      ? isAr
                        ? 'القيد متوازن تماماً وجاهز للترحيل'
                        : 'Voucher is perfectly balanced'
                      : isAr
                      ? `فارق عدم التوازن: ${formatCurrency(difference)}`
                      : `Difference: ${formatCurrency(difference)}`}
                  </span>
                </div>
                <div className="tabular-nums font-mono font-bold">
                  {isAr ? 'المدين = الدائن' : 'Debit = Credit'}
                </div>
              </div>

                </fieldset>

              <AttachmentsField
                attachments={journalAttachments}
                title={
                  isJournalLocked
                    ? isAr
                      ? 'المرفقات والمستندات المؤيدة (متاحة للإرفاق رغم قفل القيد)'
                      : 'Attachments (Can still attach while locked)'
                    : undefined
                }
                onChange={next => {
                  setJournalAttachments(next);
                  if (isJournalLocked && liveJournal) {
                    updateJournalEntry(liveJournal.id, { attachments: next });
                    setJournalSaveNotice(isAr ? 'تم حفظ المرفقات بنجاح.' : 'Attachments saved.');
                    setTimeout(() => setJournalSaveNotice(null), 2500);
                  }
                }}
                compact
              />

              {journalFormError && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{journalFormError}</span>
                </div>
              )}

              {journalSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{journalSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={closeJournalModal}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                {!isJournalLocked && (
                  <button
                    type="submit"
                    disabled={!isBalanced}
                    className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors shadow-xs"
                  >
                    {isAr ? 'حفظ' : 'Save'}
                  </button>
                )}
              </div>
              </form>
            </div>
          </div>
        </div>
        );
      })()}

      {/* 3. Payment Modal */}
      {isPaymentModalOpen && (() => {
        const livePayment = editingPayment
          ? paymentEntries.find(p => p.id === editingPayment.id) || editingPayment
          : null;
        const isPaymentLocked = Boolean(livePayment && livePayment.status !== 'draft');
        const currentPaymentIdx = livePayment
          ? filteredPayments.findIndex(p => p.id === livePayment.id)
          : -1;

        const closePaymentModal = () => {
          setIsPaymentModalOpen(false);
          setEditingPayment(null);
          setPaymentSaveNotice(null);
        };

        const handleTriggerCancelPayment = () => {
          const effStatus = livePayment ? livePayment.status || 'confirmed' : null;
          if (!livePayment || effStatus !== 'confirmed' || !canPostAccounting) return;
          updatePaymentEntry(livePayment.id, { status: 'cancelled' });
          setEditingPayment({ ...livePayment, status: 'cancelled' });
          setPaymentSaveNotice(isAr ? 'تم إلغاء السند وتحديث الأرصدة المرتبطة.' : 'Voucher cancelled.');
          setTimeout(() => setPaymentSaveNotice(null), 3500);
        };

        const handleAmendCancelledPayment = () => {
          if (!livePayment || livePayment.status !== 'cancelled') return;
          const prefix = livePayment.type === 'receive' ? 'REC' : 'PAY';
          const amended = addPaymentEntry({
            companyId: livePayment.companyId || activeCompany.id,
            paymentNumber: `${prefix}-${Date.now().toString().slice(-4)}`,
            type: livePayment.type,
            partyType: livePayment.partyType,
            partyId: livePayment.partyId,
            partyName: livePayment.partyName,
            category: livePayment.category,
            costCenterId: livePayment.costCenterId,
            costCenterName: livePayment.costCenterName,
            branchId: livePayment.branchId,
            branchName: livePayment.branchName,
            amount: livePayment.amount,
            date: new Date().toISOString().split('T')[0],
            modeOfPayment: livePayment.modeOfPayment,
            bankOrCashAccountId: livePayment.bankOrCashAccountId,
            referenceNumber: livePayment.referenceNumber,
            remarks: livePayment.remarks,
            status: 'draft',
            attachments: livePayment.attachments
          });
          openEditPaymentModal(amended);
          setPaymentSaveNotice(isAr ? 'تم إنشاء نسخة معدلة كمسودة قابلة للتحرير.' : 'Created amended draft copy.');
          setTimeout(() => setPaymentSaveNotice(null), 3500);
        };

        const paymentStatusBadge = livePayment ? (
          livePayment.status === 'cancelled' ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-2 py-0.5 rounded">
              <Ban className="w-3 h-3" />
              <span>{isAr ? 'ملغي' : 'Cancelled'}</span>
            </span>
          ) : livePayment.status === 'draft' ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded">
              <Clock className="w-3 h-3" />
              <span>{isAr ? 'مسودة' : 'Draft'}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded">
              <CheckCircle2 className="w-3 h-3" />
              <span>{isAr ? 'مؤكد' : 'Confirmed'}</span>
            </span>
          )
        ) : (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded">
            <Clock className="w-3 h-3" />
            <span>{isAr ? 'مسودة جديدة' : 'New Draft'}</span>
          </span>
        );

        const effectivePayStatus = livePayment ? livePayment.status || 'confirmed' : null;

        const paymentActionItems: ErpDropdownItem[] = [
          ...(livePayment && livePayment.status === 'draft' && canPostAccounting
            ? [
                {
                  id: 'submit-payment',
                  label: isAr ? 'اعتماد وتأكيد السند' : 'Submit & Confirm Voucher',
                  icon: CheckCircle2,
                  onClick: handleSubmitAndConfirmPayment
                }
              ]
            : []),
          ...(livePayment && effectivePayStatus === 'confirmed' && canPostAccounting
            ? [
                {
                  id: 'cancel-payment',
                  label: isAr ? 'إلغاء السند' : 'Cancel Voucher',
                  icon: Ban,
                  danger: true,
                  confirmText: isAr ? 'تأكيد إلغاء السند؟' : 'Confirm cancel voucher?',
                  confirmYesLabel: isAr ? 'نعم، إلغاء' : 'Yes, Cancel',
                  onClick: handleTriggerCancelPayment
                }
              ]
            : []),
          ...(livePayment && livePayment.status === 'cancelled'
            ? [
                {
                  id: 'amend-payment',
                  label: isAr ? 'إنشاء نسخة معدلة (مسودة)' : 'Amend as New Draft',
                  icon: Copy,
                  onClick: handleAmendCancelledPayment
                }
              ]
            : [])
        ];

        const paymentSidebarChips: ErpSidebarLinkChip[] = livePayment?.linkedInvoiceNumber
          ? [
              {
                id: 'pay-linked-inv',
                label: livePayment.linkedInvoiceNumber,
                tone: 'indigo'
              }
            ]
          : [];

        return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 shrink-0 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1 flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {livePayment
                      ? isAr ? `سند: ${livePayment.paymentNumber}` : `Voucher: ${livePayment.paymentNumber}`
                      : isAr ? 'إضافة سند قبض / صرف' : 'New Payment / Receipt Voucher'}
                  </h3>
                  {paymentStatusBadge}
                </div>

                <ErpDocToolbar
                  isAr={isAr}
                  actionItems={paymentActionItems}
                  primaryAction={
                    livePayment && livePayment.status === 'draft' && canPostAccounting
                      ? {
                          label: isAr ? 'اعتماد السند' : 'Confirm',
                          icon: CheckCircle2,
                          tone: 'emerald',
                          onClick: handleSubmitAndConfirmPayment
                        }
                      : undefined
                  }
                  onPrint={livePayment ? () => setPrintingPayment(livePayment) : undefined}
                  sendMenuNode={
                    livePayment ? (
                      <SendActionMenu
                        docType="payment_entry"
                        variant="outline"
                        compact
                        getPayload={() => {
                          const printableDoc = mapPaymentVoucherToPrintable(
                            livePayment,
                            getPaymentMethodLabel,
                            getExpenseCategoryLabel,
                            isAr
                          );
                          const matchedClient =
                            livePayment.partyType === 'client'
                              ? clients.find(c => c.id === livePayment.partyId)
                              : undefined;
                          const matchedSup =
                            livePayment.partyType === 'supplier'
                              ? suppliers.find(s => s.id === livePayment.partyId)
                              : undefined;
                          const matchedEmp =
                            livePayment.partyType === 'employee'
                              ? employees.find(em => em.id === livePayment.partyId)
                              : undefined;
                          return {
                            docData: livePayment as unknown as Record<string, unknown>,
                            printableDoc,
                            referenceId: livePayment.id,
                            referenceName: livePayment.paymentNumber,
                            defaultPhone:
                              matchedClient?.phone || matchedSup?.phone || matchedEmp?.phone || '',
                            defaultEmail:
                              matchedClient?.email || matchedSup?.email || matchedEmp?.email || '',
                            defaultRecipientName: livePayment.partyName || ''
                          };
                        }}
                      />
                    ) : undefined
                  }
                  prevNext={
                    livePayment && filteredPayments.length > 1 && currentPaymentIdx >= 0
                      ? {
                          hasPrev: currentPaymentIdx > 0,
                          hasNext: currentPaymentIdx < filteredPayments.length - 1,
                          onPrev: () => openEditPaymentModal(filteredPayments[currentPaymentIdx - 1]),
                          onNext: () => openEditPaymentModal(filteredPayments[currentPaymentIdx + 1]),
                          counterText: `${currentPaymentIdx + 1} / ${filteredPayments.length}`
                        }
                      : undefined
                  }
                  deleteConfig={
                    livePayment &&
                    canDeleteAccounting &&
                    (livePayment.status === 'draft' || livePayment.status === 'cancelled')
                      ? {
                          label: isAr ? 'حذف السند' : 'Delete',
                          onDelete: () => {
                            const res = deletePaymentEntry(livePayment.id);
                            if (!res.ok) {
                              setPaymentFormError(
                                res.reason === 'no_permission'
                                  ? isAr
                                    ? 'ليست لديك صلاحية حذف السندات المالية.'
                                    : 'You do not have permission to delete vouchers.'
                                  : isAr
                                  ? 'يجب إلغاء السند أولاً قبل حذفه.'
                                  : 'Voucher must be cancelled before deletion.'
                              );
                              return;
                            }
                            closePaymentModal();
                          }
                        }
                      : undefined
                  }
                  sidebarOpen={showPaymentSidebar}
                  onToggleSidebar={() => setShowPaymentSidebar(s => !s)}
                  onClose={closePaymentModal}
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span>{isAr ? 'الشركة:' : 'Company:'}</span>
                  <select
                    disabled={isPaymentLocked}
                    value={activeCompany.id}
                    onChange={e => {
                      const nextId = e.target.value;
                      const nextBranches = getCompanyBranches(nextId).filter(
                        b => b.isActive && (!currentUser?.allowedBranchIds || currentUser.allowedBranchIds.includes(b.id))
                      );
                      const nextDef = nextBranches.find(b => b.isDefault) || nextBranches[0];
                      switchCompany(nextId, { preserveModal: true });
                      setPaymentPartyId('');
                      setPaymentPartyName('');
                      setPaymentBranchId(nextDef?.id || '');
                      setPaymentCostCenterId(nextDef?.costCenterId || '');
                      setPaymentBankOrCashId('');
                      setPaymentMode('');
                    }}
                    aria-label={isAr ? 'تغيير الشركة' : 'Change Company'}
                    className="px-2 py-0.5 text-[11px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-indigo-500 disabled:opacity-60"
                  >
                    {allowedCompanies.map(c => (
                      <option key={c.id} value={c.id}>
                        {isAr ? c.settings.name : c.settings.nameEn || c.settings.name} ({c.settings.currency})
                      </option>
                    ))}
                  </select>
                </div>

                {(branches.length > 0 || paymentBranchId) && (
                  <div className="flex items-center gap-1.5 min-w-[200px]">
                    <GitBranch className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                    <span>{isAr ? 'الفرع:' : 'Branch:'}</span>
                    <div className="flex-1 min-w-[165px]">
                      <SelectOrAdd
                        entityType="branch"
                        compact
                        disabled={isPaymentLocked}
                        value={paymentBranchId}
                        placeholder={isAr ? '-- بدون فرع --' : '-- No Branch --'}
                        onChange={val => {
                          const chosen = branches.find(b => b.id === val);
                          setPaymentBranchId(val);
                          if (chosen?.costCenterId) setPaymentCostCenterId(chosen.costCenterId);
                        }}
                        onCreated={chosen => {
                          if (chosen?.costCenterId) setPaymentCostCenterId(chosen.costCenterId);
                        }}
                        options={branches
                          .filter(b => b.isActive || b.id === paymentBranchId)
                          .map(b => ({
                            value: b.id,
                            label: `${isAr ? b.nameAr : b.nameEn || b.nameAr} (${b.code})`
                          }))}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
              <ErpDocSidebar
                open={showPaymentSidebar}
                title={paymentPartyName || livePayment?.partyName || (isAr ? 'سند مالي' : 'Payment Voucher')}
                docNumber={livePayment?.paymentNumber}
                statusBadge={paymentStatusBadge}
                isLocked={isPaymentLocked}
                onPrint={livePayment ? () => setPrintingPayment(livePayment) : undefined}
                attachmentsCount={paymentAttachments.length}
                linkedChips={paymentSidebarChips}
                createdByName={currentUser?.name}
                docDate={paymentDate}
                isAr={isAr}
              />

              <form onSubmit={handleSavePayment} className="flex-1 overflow-y-auto p-6 space-y-4">
                {livePayment && (
                  <ErpDocLockBanner
                    status={livePayment.status}
                    isAr={isAr}
                    onAmend={handleAmendCancelledPayment}
                  />
                )}
              {paymentFormError && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{paymentFormError}</span>
                </div>
              )}

              <fieldset disabled={isPaymentLocked} className="space-y-4 disabled:opacity-90">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'نوع السند' : 'Voucher Type'} <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={paymentType}
                    onChange={e => setPaymentType(e.target.value as 'receive' | 'pay' | '')}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold"
                  >
                    <option value="">{isAr ? '— اختر نوع السند —' : '— Select Voucher Type —'}</option>
                    <option value="receive">{isAr ? 'سند قبض' : 'Receipt'}</option>
                    <option value="pay">{isAr ? 'سند صرف' : 'Payment'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'التاريخ' : 'Date'}
                  </label>
                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={e => setPaymentDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'نوع الطرف' : 'Party Type'} <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={paymentPartyType}
                    onChange={e => {
                      setPaymentPartyType(e.target.value as 'client' | 'supplier' | 'employee' | 'other' | '');
                      setPaymentPartyId('');
                      setPaymentPartyName('');
                    }}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="">{isAr ? '— اختر نوع الطرف —' : '— Select Party Type —'}</option>
                    <option value="client">{isAr ? 'عميل' : 'Client'}</option>
                    <option value="supplier">{isAr ? 'مورد' : 'Supplier'}</option>
                    <option value="employee">{isAr ? 'موظف' : 'Employee'}</option>
                    <option value="other">{isAr ? 'طرف عام / آخر' : 'Other'}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'اسم الطرف' : 'Party Name'} <span className="text-rose-500">*</span>
                  </label>
                  {paymentPartyType === '' ? (
                    <select
                      disabled
                      value=""
                      className="w-full px-3 py-2 text-xs bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-400"
                    >
                      <option value="">{isAr ? '— اختر نوع الطرف أولاً —' : '— Select Party Type First —'}</option>
                    </select>
                  ) : paymentPartyType === 'client' ? (
                    <PartySearchSelect
                      type="client"
                      disabled={isPaymentLocked}
                      selectedId={paymentPartyId}
                      selectedName={paymentPartyName}
                      onSelect={party => {
                        setPaymentPartyId(party.id);
                        setPaymentPartyName(party.name);
                      }}
                      placeholder={isAr ? 'اختر العميل أو أضف جديد...' : 'Select or add client...'}
                    />
                  ) : paymentPartyType === 'supplier' ? (
                    <PartySearchSelect
                      type="supplier"
                      disabled={isPaymentLocked}
                      selectedId={paymentPartyId}
                      selectedName={paymentPartyName}
                      onSelect={party => {
                        setPaymentPartyId(party.id);
                        setPaymentPartyName(party.name);
                      }}
                      placeholder={isAr ? 'اختر المورد أو أضف جديد...' : 'Select or add supplier...'}
                    />
                  ) : paymentPartyType === 'employee' ? (
                    <SelectOrAdd
                      entityType="employee"
                      required
                      disabled={isPaymentLocked}
                      value={paymentPartyId}
                      onChange={setPaymentPartyId}
                      placeholder={isAr ? 'اختر الموظف أو أضف جديد...' : 'Select or add employee...'}
                      options={employees.map(em => ({
                        value: em.id,
                        label: `${em.name} - ${em.position}`
                      }))}
                    />
                  ) : (
                    <input
                      type="text"
                      required
                      value={paymentPartyName}
                      onChange={e => setPaymentPartyName(e.target.value)}
                      placeholder={isAr ? 'الاسم أو الجهة' : 'Name'}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'المبلغ المطلوب' : 'Amount'} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    required
                    value={paymentAmount}
                    onChange={e => {
                      const normalized = e.target.value
                        .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
                        .replace(/[^\d.]/g, '');
                      const parts = normalized.split('.');
                      const cleaned = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : normalized;
                      setPaymentAmount(cleaned);
                    }}
                    placeholder="0.00"
                    className={`w-full px-3 py-2 text-xs font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white tabular-nums ${
                      isAr ? 'text-right' : 'text-left'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'طريقة السداد' : 'Payment Mode'} <span className="text-rose-500">*</span>
                  </label>
                  <SelectOrAdd
                    entityType="payment_method"
                    required
                    disabled={isPaymentLocked}
                    value={resolvePaymentMethodId(paymentMode)}
                    onChange={val => {
                      setPaymentMode(val);
                      const pm = paymentMethods.find(p => p.id === val || p.code === val);
                      if (pm?.defaultAccountId && !paymentBankOrCashId) {
                        setPaymentBankOrCashId(pm.defaultAccountId);
                      }
                    }}
                    placeholder={isAr ? 'اختر طريقة السداد أو أنشئ جديدة...' : 'Select or add payment method...'}
                    options={paymentMethods
                      .filter(pm => pm.isActive || pm.id === paymentMode || pm.code === paymentMode)
                      .map(pm => ({
                        value: pm.id,
                        label: isAr ? pm.nameAr : pm.nameEn || pm.nameAr
                      }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'حساب الخزينة / البنك' : 'Cash / Bank Account'} <span className="text-rose-500">*</span>
                  </label>
                  <SelectOrAdd
                    entityType="account"
                    defaultAccountRootType="Asset"
                    required
                    disabled={isPaymentLocked}
                    value={paymentBankOrCashId}
                    onChange={setPaymentBankOrCashId}
                    placeholder={isAr ? 'اختر الخزينة / البنك أو أضف جديد...' : 'Select or add cash / bank...'}
                    options={chartOfAccounts
                      .filter(a => !a.isGroup && a.rootType === 'Asset')
                      .map(a => ({
                        value: a.id,
                        label: `${a.code} - ${isAr ? a.nameAr : a.nameEn}`
                      }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'مركز التكلفة' : 'Cost Center'}
                  </label>
                  <SelectOrAdd
                    entityType="cost_center"
                    disabled={isPaymentLocked}
                    value={paymentCostCenterId}
                    onChange={setPaymentCostCenterId}
                    placeholder={isAr ? 'اختر مركز التكلفة أو أضف جديد...' : 'Select or add cost center...'}
                    options={activeCostCenters.map(cc => ({
                      value: cc.id,
                      label: `${cc.code} - ${isAr ? cc.nameAr : cc.nameEn || cc.nameAr}`
                    }))}
                  />
                </div>
              </div>

              {paymentType === 'pay' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'بند الصرف (من حسابات المصروفات 5000)' : 'Expense Category (Accounts Under 5000)'}
                  </label>
                  <SelectOrAdd
                    entityType="expense_category"
                    disabled={isPaymentLocked}
                    value={paymentCategory}
                    onChange={setPaymentCategory}
                    fallbackDisplay={paymentCategory ? getExpenseCategoryLabel(paymentCategory) : ''}
                    placeholder={
                      isAr
                        ? 'اختر بند الصرف من المصروفات (5000) أو أنشئ بنداً جديداً...'
                        : 'Select or add expense item under 5000...'
                    }
                    options={expenseCategoryAccounts.map(acc => ({
                      value: acc.id,
                      label: `${acc.code} - ${isAr ? acc.nameAr : acc.nameEn || acc.nameAr}`
                    }))}
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'رقم الإيصال / الحوالة' : 'Reference / Check #'}
                </label>
                <input
                  type="text"
                  value={paymentRef}
                  onChange={e => setPaymentRef(e.target.value)}
                  placeholder="e.g. TR-89104"
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {isAr ? 'البيان والملاحظات' : 'Remarks'}
                  </label>
                  {!isPaymentLocked && isRemarksManuallyEdited && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsRemarksManuallyEdited(false);
                        setPaymentRemarks(buildDefaultPaymentRemarks());
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{isAr ? 'توليد تلقائي' : 'Auto-fill'}</span>
                    </button>
                  )}
                </div>
                <textarea
                  rows={2}
                  value={paymentRemarks}
                  onChange={e => {
                    const val = e.target.value;
                    setPaymentRemarks(val);
                    setIsRemarksManuallyEdited(val.trim().length > 0);
                  }}
                  placeholder={
                    isAr
                      ? 'يتكوّن البيان تلقائياً عند اختيار الطرف والمبلغ وطريقة السداد...'
                      : 'Auto-generated from voucher details...'
                  }
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              </fieldset>

              <AttachmentsField
                attachments={paymentAttachments}
                title={
                  isPaymentLocked
                    ? isAr
                      ? 'المرفقات والمستندات المؤيدة (متاحة للإرفاق رغم قفل السند)'
                      : 'Attachments (Can still attach while locked)'
                    : undefined
                }
                onChange={next => {
                  setPaymentAttachments(next);
                  if (isPaymentLocked && livePayment) {
                    updatePaymentEntry(livePayment.id, { attachments: next });
                    setPaymentSaveNotice(isAr ? 'تم حفظ المرفقات بنجاح.' : 'Attachments saved.');
                    setTimeout(() => setPaymentSaveNotice(null), 2500);
                  }
                }}
                compact
              />

              {paymentSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{paymentSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={closePaymentModal}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                {!isPaymentLocked && (
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs"
                  >
                    {isAr ? 'حفظ' : 'Save'}
                  </button>
                )}
              </div>
              </form>
            </div>
          </div>
        </div>
        );
      })()}

      {/* 4. Printable Payment Voucher Modal */}
      {printingPayment && (
        <DocumentPrintModal
          doc={mapPaymentVoucherToPrintable(
            printingPayment,
            getPaymentMethodLabel,
            getExpenseCategoryLabel,
            isAr
          )}
          onClose={() => setPrintingPayment(null)}
          titleAr={
            printingPayment.type === 'receive'
              ? `معاينة سند قبض: ${printingPayment.paymentNumber}`
              : `معاينة سند صرف: ${printingPayment.paymentNumber}`
          }
          titleEn={
            printingPayment.type === 'receive'
              ? `Receipt Voucher: ${printingPayment.paymentNumber}`
              : `Payment Voucher: ${printingPayment.paymentNumber}`
          }
          elementId="printable-document"
        />
      )}

      {/* 5. Printable Journal Entry Modal */}
      {printingJournal && (
        <DocumentPrintModal
          doc={mapJournalEntryToPrintable(printingJournal, isAr)}
          onClose={() => setPrintingJournal(null)}
          titleAr={`معاينة قيد يومية: ${printingJournal.entryNumber}`}
          titleEn={`Journal Entry Preview: ${printingJournal.entryNumber}`}
          elementId="printable-document"
        />
      )}
    </div>
  );
};
