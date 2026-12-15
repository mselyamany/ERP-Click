import React, { useEffect, useState, useMemo } from 'react';
import { useErp } from '../../context/ErpContext';
import { ProjectContract, ContractStatus, ContractLegalDocument, ContractClause } from './types';
import { AttachmentItem } from '../../types/erp';
import { ProjectList } from '../../components/Projects/ProjectList';
import { PartySearchSelect } from '../../components/Common/PartySearchSelect';
import { ProjectsReportsTab } from './ProjectsReportsTab';
import { CertificatesTab } from './CertificatesTab';
import { ProjectTasksTab } from './ProjectTasksTab';
import { TaskTypesTab } from './TaskTypesTab';
import { ContractPrintView } from './ContractPrintView';
import {
  createClauseId,
  getClauseOrdinalLabel,
  formatContractDateArabic,
  buildDefaultFirstPartyText,
  buildDefaultSecondPartyText,
  buildDefaultPreambleText,
  DEFAULT_AGREEMENT_INTRO_AR,
  LEGAL_CLAUSE_SUGGESTIONS,
  createInitialLegalDocument,
  resolveContractLegalDocument,
  LegalClauseSuggestion
} from './contractLegalUtils';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { AttachmentsField } from '../../components/Common/AttachmentsField';
import { NumericInput } from '../../components/Common/NumericInput';
import { ModuleSettingsPanel } from '../../components/Common/ModuleSettingsPanel';
import { ModuleSubTabsBar } from '../../components/Common/ModuleSubTabsBar';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';
import {
  FolderKanban,
  FileSignature,
  FileSpreadsheet,
  Search,
  LayoutGrid,
  List,
  Plus,
  Trash2,
  Calendar,
  Building,
  X,
  BarChart3,
  Printer,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Scale,
  Sparkles,
  CheckSquare,
  Tags,
  Settings,
  CheckCircle2
} from 'lucide-react';

export const ProjectsModule: React.FC = () => {
  const {
    projects,
    projectTasks,
    taskTypes,
    contracts,
    certificates,
    addContract,
    updateContract,
    deleteContract,
    clients,
    formatCurrency,
    settings,
    projectsSubTab,
    setProjectsSubTab,
    hasPermission,
    language
  } = useErp();

  const isAr = language === 'ar';
  const activeScreen = projectsSubTab;
  const setActiveScreen = setProjectsSubTab;
  const canViewProjectsReports = hasPermission('projects', 'reports');
  const canAccessProjectsSettings = hasPermission('projects', 'settings');

  useEffect(() => {
    if (
      (activeScreen === 'reports' && !canViewProjectsReports) ||
      (activeScreen === 'settings' && !canAccessProjectsSettings)
    ) {
      setActiveScreen('projects');
    }
  }, [activeScreen, canViewProjectsReports, canAccessProjectsSettings, setActiveScreen]);

  // Contracts view state
  const [contractViewMode, setContractViewMode] = useState<'cards' | 'table'>('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isContractModalOpen, setIsContractModalOpen] = useState(false);
  const [editingContract, setEditingContract] = useState<ProjectContract | null>(null);
  const [confirmDeleteContract, setConfirmDeleteContract] = useState(false);
  const [contractSaveNotice, setContractSaveNotice] = useState('');
  const [selectedContractIds, setSelectedContractIds] = useState<Set<string>>(new Set());
  const [printingContract, setPrintingContract] = useState<{
    contract: ProjectContract;
    legalDoc?: ContractLegalDocument;
  } | null>(null);

  // Contract form state
  const [contractNumber, setContractNumber] = useState('');
  const [contractTitle, setContractTitle] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [selectedClientName, setSelectedClientName] = useState('');
  const [totalAmount, setTotalAmount] = useState<number>(50000);
  const [signedDate, setSignedDate] = useState(new Date().toISOString().split('T')[0]);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0]);
  const [status, setStatus] = useState<ContractStatus>('active');
  const [paymentTerms, setPaymentTerms] = useState('');
  const [scopeOfWork, setScopeOfWork] = useState('');
  const [notes, setNotes] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [preamblePreset, setPreamblePreset] = useState<'software' | 'general'>('software');
  const [showPreambleSection, setShowPreambleSection] = useState(true);
  const [legalDoc, setLegalDoc] = useState<ContractLegalDocument>(() =>
    createInitialLegalDocument({ settings })
  );

  // Top KPIs
  const totalBudget = useMemo(() => projects.reduce((acc, p) => acc + (p.budget || 0), 0), [projects]);
  const activeProjectsCount = useMemo(() => projects.filter(p => p.status === 'in_progress').length, [projects]);
  const totalContractsValue = useMemo(() => contracts.reduce((acc, c) => acc + (c.totalAmount || 0), 0), [contracts]);
  const activeContractsCount = useMemo(() => contracts.filter(c => c.status === 'active').length, [contracts]);

  const filteredContracts = useMemo(() => {
    return contracts.filter(c => {
      const term = searchTerm.toLowerCase();
      const matchSearch =
        c.contractNumber.toLowerCase().includes(term) ||
        c.title.toLowerCase().includes(term) ||
        (c.clientName && c.clientName.toLowerCase().includes(term)) ||
        (c.projectName && c.projectName.toLowerCase().includes(term));

      const matchStatus = statusFilter === 'all' || c.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [contracts, searchTerm, statusFilter]);

  const openAddContractModal = () => {
    const today = new Date().toISOString().split('T')[0];
    setEditingContract(null);
    setConfirmDeleteContract(false);
    setContractSaveNotice('');
    setContractNumber(`CONT-2026-${(contracts.length + 1).toString().padStart(3, '0')}`);
    setContractTitle('');
    setSelectedProjectId(projects[0]?.id || '');
    setSelectedClientId('');
    setSelectedClientName('');
    setTotalAmount(50000);
    setSignedDate(today);
    setStartDate(today);
    setEndDate(new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0]);
    setStatus('active');
    setPaymentTerms(isAr ? 'دفعة مقدمة 50%، 25% عند التطبيق، 25% عند التدريب' : '50% upfront, 25% implementation, 25% training');
    setScopeOfWork('');
    setNotes('');
    setAttachments([]);
    setPreamblePreset('software');
    setShowPreambleSection(true);
    setLegalDoc(createInitialLegalDocument({ settings, signedDate: today, preset: 'software' }));
    setIsContractModalOpen(true);
  };

  const openEditContractModal = (c: ProjectContract) => {
    const client = clients.find(cl => cl.id === c.clientId) || null;
    const resolvedDoc = resolveContractLegalDocument(c, settings, client);
    setEditingContract(c);
    setConfirmDeleteContract(false);
    setContractSaveNotice('');
    setContractNumber(c.contractNumber);
    setContractTitle(c.title);
    setSelectedProjectId(c.projectId || '');
    setSelectedClientId(c.clientId || '');
    setSelectedClientName(c.clientName || '');
    setTotalAmount(c.totalAmount);
    setSignedDate(c.signedDate || c.startDate);
    setStartDate(c.startDate);
    setEndDate(c.endDate);
    setStatus(c.status);
    setPaymentTerms(c.paymentTerms || '');
    setScopeOfWork(c.scopeOfWork || '');
    setNotes(c.notes || '');
    setAttachments(c.attachments || []);
    setShowPreambleSection(true);
    setLegalDoc(resolvedDoc);
    setIsContractModalOpen(true);
  };

  const handleAddClause = (initialTitle = '', initialContent = '') => {
    setLegalDoc(prev => ({
      ...prev,
      clauses: [
        ...prev.clauses,
        { id: createClauseId(), title: initialTitle, content: initialContent }
      ]
    }));
  };

  const handleUpdateClause = (id: string, patch: Partial<ContractClause>) => {
    setLegalDoc(prev => ({
      ...prev,
      clauses: prev.clauses.map(cl => (cl.id === id ? { ...cl, ...patch } : cl))
    }));
  };

  const handleMoveClause = (index: number, direction: -1 | 1) => {
    setLegalDoc(prev => {
      const target = index + direction;
      if (target < 0 || target >= prev.clauses.length) return prev;
      const next = [...prev.clauses];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, clauses: next };
    });
  };

  const handleRemoveClause = (id: string) => {
    setLegalDoc(prev => {
      if (prev.clauses.length <= 1) {
        return {
          ...prev,
          clauses: [{ id: prev.clauses[0]?.id || createClauseId(), title: '', content: '' }]
        };
      }
      return { ...prev, clauses: prev.clauses.filter(cl => cl.id !== id) };
    });
  };

  const handleInsertClauseSuggestion = (suggestion: LegalClauseSuggestion) => {
    setLegalDoc(prev => {
      const onlyFirstEmpty =
        prev.clauses.length === 1 &&
        !prev.clauses[0].title?.trim() &&
        !prev.clauses[0].content.trim();
      if (onlyFirstEmpty) {
        return {
          ...prev,
          clauses: [
            {
              id: prev.clauses[0].id,
              title: suggestion.titleAr,
              content: suggestion.contentAr
            }
          ]
        };
      }
      return {
        ...prev,
        clauses: [
          ...prev.clauses,
          {
            id: createClauseId(),
            title: suggestion.titleAr,
            content: suggestion.contentAr
          }
        ]
      };
    });
  };

  const handleRefreshPartiesFromMaster = () => {
    const client = clients.find(cl => cl.id === selectedClientId) || null;
    setLegalDoc(prev => ({
      ...prev,
      contractDateText: formatContractDateArabic(signedDate),
      firstPartyText: buildDefaultFirstPartyText(
        settings,
        prev.firstPartyRepName,
        prev.firstPartyRepTitle
      ),
      secondPartyText: buildDefaultSecondPartyText(client, selectedClientName),
      secondPartyRepName: prev.secondPartyRepName || client?.name || ''
    }));
  };

  const handlePreviewDraftContract = () => {
    const proj = projects.find(p => p.id === selectedProjectId);
    const client = clients.find(cl => cl.id === selectedClientId);
    const draftContract: ProjectContract = {
      id: editingContract?.id || 'draft-preview',
      contractNumber: contractNumber || 'CONT-DRAFT',
      title: contractTitle || (isAr ? 'عقد اتفاق' : 'Contract Agreement'),
      projectId: selectedProjectId,
      projectName: proj?.title || editingContract?.projectName,
      clientId: selectedClientId,
      clientName: client?.companyName || client?.name || selectedClientName || editingContract?.clientName,
      totalAmount,
      signedDate,
      startDate,
      endDate,
      status,
      paymentTerms,
      scopeOfWork,
      notes,
      legalDocument: legalDoc,
      attachments,
      createdAt: editingContract?.createdAt || new Date().toISOString()
    };
    setPrintingContract({ contract: draftContract, legalDoc });
  };

  const handleSaveContract = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contractTitle.trim() || !contractNumber.trim()) return;

    const proj = projects.find(p => p.id === selectedProjectId);
    const client = clients.find(cl => cl.id === selectedClientId);
    const firstNonEmptyClause = legalDoc.clauses.find(c => c.content.trim());
    const effectiveScope =
      scopeOfWork.trim() || firstNonEmptyClause?.content.trim() || '';

    const payload = {
      contractNumber,
      title: contractTitle,
      projectId: selectedProjectId,
      projectName: proj?.title || editingContract?.projectName || (isAr ? 'مشروع عام' : 'General Project'),
      clientId: selectedClientId,
      clientName: client?.companyName || client?.name || selectedClientName || editingContract?.clientName || (isAr ? 'عميل تعاقدي' : 'Contract Client'),
      totalAmount,
      signedDate,
      startDate,
      endDate,
      status,
      paymentTerms,
      scopeOfWork: effectiveScope,
      notes,
      legalDocument: legalDoc,
      attachments
    };

    if (editingContract) {
      updateContract(editingContract.id, payload);
      setEditingContract({ ...editingContract, ...payload });
    } else {
      const created = addContract(payload);
      setEditingContract(created);
      setContractNumber(created.contractNumber);
    }

    setContractSaveNotice(isAr ? 'تم حفظ العقد بنجاح' : 'Contract saved successfully');
  };

  const handleDeleteSelectedContracts = () => {
    const idsToDelete = filteredContracts.filter(c => selectedContractIds.has(c.id)).map(c => c.id);
    idsToDelete.forEach(id => deleteContract(id));
    setSelectedContractIds(prev => {
      const next = new Set(prev);
      idsToDelete.forEach(id => next.delete(id));
      return next;
    });
  };

  const getContractStatusBadge = (st: ContractStatus) => {
    switch (st) {
      case 'active':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            {isAr ? 'ساري ونشط' : 'Active'}
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
            {isAr ? 'مكتمل ومنتهي' : 'Completed'}
          </span>
        );
      case 'on_hold':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            {isAr ? 'معلق وموقوف' : 'On Hold'}
          </span>
        );
      case 'terminated':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
            {isAr ? 'ملغى / مفسوخ' : 'Terminated'}
          </span>
        );
    }
  };

  const getContractStatusPlainText = (st: ContractStatus) => {
    switch (st) {
      case 'active': return isAr ? 'ساري ونشط' : 'Active';
      case 'completed': return isAr ? 'مكتمل ومنتهي' : 'Completed';
      case 'on_hold': return isAr ? 'معلق وموقوف' : 'On Hold';
      case 'terminated': return isAr ? 'ملغى / مفسوخ' : 'Terminated';
    }
  };

  const toggleContractSelect = (id: string) => {
    setSelectedContractIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const visibleSelectedContractsCount = filteredContracts.filter(c => selectedContractIds.has(c.id)).length;
  const allVisibleContractsSelected = filteredContracts.length > 0 && visibleSelectedContractsCount === filteredContracts.length;
  const handleToggleSelectAllContracts = () => {
    if (allVisibleContractsSelected) {
      setSelectedContractIds(prev => {
        const next = new Set(prev);
        filteredContracts.forEach(c => next.delete(c.id));
        return next;
      });
    } else {
      setSelectedContractIds(prev => {
        const next = new Set(prev);
        filteredContracts.forEach(c => next.add(c.id));
        return next;
      });
    }
  };
  const buildContractsExport = () => {
    const records = getExportRecords(filteredContracts, selectedContractIds);
    const title = isAr ? 'سجل العقود والاتفاقيات' : 'Project Contracts';
    const columns = [
      { header: isAr ? 'رقم العقد' : 'Contract #', key: 'contractNumber' },
      { header: isAr ? 'عنوان العقد' : 'Title', key: 'title' },
      { header: isAr ? 'العميل' : 'Client', key: 'clientName' },
      { header: isAr ? 'المشروع' : 'Project', key: 'projectName' },
      { header: isAr ? 'القيمة' : 'Total Amount', key: 'totalAmount' },
      { header: isAr ? 'تاريخ السريان' : 'Start Date', key: 'startDate' },
      { header: isAr ? 'تاريخ الانتهاء' : 'End Date', key: 'endDate' },
      { header: isAr ? 'الحالة' : 'Status', key: 'statusLabel' }
    ];
    const rows = records.map(c => ({
      contractNumber: c.contractNumber,
      title: c.title,
      clientName: c.clientName || '-',
      projectName: c.projectName || '-',
      totalAmount: c.totalAmount,
      startDate: c.startDate,
      endDate: c.endDate,
      statusLabel: getContractStatusPlainText(c.status)
    }));
    return { title, columns, rows };
  };

  return (
    <div className="space-y-6">
      {/* 1. TOP MODULE KPIS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'إجمالي المشاريع' : 'Total Projects'}</span>
            <FolderKanban className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
            {projects.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {activeProjectsCount} {isAr ? 'مشروع قيد التنفيذ' : 'in progress'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'ميزانية المشاريع' : 'Projects Budget'}</span>
            <span className="text-[11px] font-mono text-emerald-500 font-bold">{settings.currencySymbol}</span>
          </div>
          <div className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white font-mono truncate">
            {formatCurrency(totalBudget)}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
            {isAr ? 'إجمالي المخصصات' : 'Allocated budget'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'العقود والاتفاقيات' : 'Total Contracts'}</span>
            <FileSignature className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
            {contracts.length}
          </div>
          <div className="text-[11px] text-blue-600 dark:text-blue-400 mt-1">
            {activeContractsCount} {isAr ? 'عقد ساري ومفعل' : 'active contracts'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'قيمة العقود الإجمالية' : 'Contracts Value'}</span>
            <span className="text-[11px] font-mono text-purple-500 font-bold">{settings.currencySymbol}</span>
          </div>
          <div className="text-lg sm:text-xl font-bold text-purple-600 dark:text-purple-400 font-mono truncate">
            {formatCurrency(totalContractsValue)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {isAr ? 'إجمالي المبالغ التعاقدية' : 'Total agreed value'}
          </div>
        </div>
      </div>

      {/* 2. SUB-NAVIGATION TABS (Separate Screens) */}
      <ModuleSubTabsBar
        activeId={activeScreen}
        onSelect={setActiveScreen}
        items={[
          { id: 'projects' as const, label: isAr ? 'المشاريع' : 'Projects', icon: FolderKanban },
          { id: 'tasks' as const, label: isAr ? 'المهام' : 'Tasks', icon: CheckSquare, count: projectTasks.length },
          { id: 'task_types' as const, label: isAr ? 'أنواع المهام' : 'Task Types', icon: Tags, count: taskTypes.length },
          { id: 'contracts' as const, label: isAr ? 'العقود' : 'Contracts', icon: FileSignature, count: contracts.length },
          { id: 'certificates' as const, label: isAr ? 'المستخلصات' : 'Certificates', icon: FileSpreadsheet, count: certificates.length },
          ...(canViewProjectsReports
            ? [{ id: 'reports' as const, label: isAr ? 'تقارير المشاريع والعقود' : 'Projects Reports', icon: BarChart3 }]
            : []),
          ...(canAccessProjectsSettings
            ? [{ id: 'settings' as const, label: isAr ? 'الإعدادات' : 'Settings', icon: Settings }]
            : [])
        ]}
        actions={
          activeScreen === 'contracts' ? (
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setContractViewMode('cards')}
                  className={`p-1.5 rounded-md transition-colors ${
                    contractViewMode === 'cards'
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                      : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                  }`}
                  title={isAr ? 'عرض الكروت' : 'Cards view'}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setContractViewMode('table')}
                  className={`p-1.5 rounded-md transition-colors ${
                    contractViewMode === 'table'
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                      : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                  }`}
                  title={isAr ? 'عرض الصفوف' : 'Table view'}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={openAddContractModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>{isAr ? 'إضافة عقد' : 'Add Contract'}</span>
              </button>
            </div>
          ) : undefined
        }
      />

      {/* SCREEN 1: PROJECTS */}
      {activeScreen === 'projects' && <ProjectList />}

      {/* SCREEN 1B: TASKS */}
      {activeScreen === 'tasks' && <ProjectTasksTab />}

      {/* SCREEN 1C: TASK TYPES MASTER DATA */}
      {activeScreen === 'task_types' && <TaskTypesTab />}

      {/* SCREEN 2: CONTRACTS */}
      {activeScreen === 'contracts' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
            <div className="relative flex-1">
              <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={isAr ? 'بحث برقم العقد، اسم العقد، العميل، أو المشروع...' : 'Search contract number, title, client...'}
                className={`w-full py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500 ${
                  isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
                }`}
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="py-1.5 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="all">{isAr ? 'جميع حالات العقود' : 'All Statuses'}</option>
                <option value="active">{isAr ? 'ساري ونشط' : 'Active'}</option>
                <option value="completed">{isAr ? 'مكتمل ومنتهي' : 'Completed'}</option>
                <option value="on_hold">{isAr ? 'معلق وموقوف' : 'On Hold'}</option>
                <option value="terminated">{isAr ? 'ملغى / مفسوخ' : 'Terminated'}</option>
              </select>
            </div>
          </div>

          <SelectionExportBar
            totalCount={filteredContracts.length}
            selectedCount={visibleSelectedContractsCount}
            onToggleSelectAll={handleToggleSelectAllContracts}
            onClearSelection={() => setSelectedContractIds(new Set())}
            onExportExcel={() => {
              const { title, columns, rows } = buildContractsExport();
              exportToExcel({
                fileName: `contracts-${new Date().toISOString().split('T')[0]}`,
                sheetName: title,
                columns,
                rows,
                isAr
              });
            }}
            onExportPdf={() => {
              const { title, columns, rows } = buildContractsExport();
              triggerPdfExport({
                title,
                companyName: settings.name,
                companyNameEn: settings.nameEn,
                taxNumber: settings.taxNumber,
                isAr,
                columns,
                rows
              });
            }}
            onDeleteSelected={handleDeleteSelectedContracts}
            isAr={isAr}
          />

          {/* CARDS VIEW */}
          {contractViewMode === 'cards' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredContracts.map(c => {
                const isSelected = selectedContractIds.has(c.id);
                return (
                <div
                  key={c.id}
                  onClick={() => openEditContractModal(c)}
                  className={`p-4 bg-white dark:bg-slate-900 border rounded-xl transition-all shadow-xs flex flex-col justify-between cursor-pointer ${
                    isSelected
                      ? 'border-indigo-500 ring-1 ring-indigo-500/30 bg-indigo-50/20 dark:bg-indigo-950/10'
                      : 'border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onClick={e => e.stopPropagation()}
                          onChange={() => toggleContractSelect(c.id)}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                          {c.contractNumber}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {getContractStatusBadge(c.status)}
                      </div>
                    </div>

                    <h4 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2 mb-2">
                      {c.title}
                    </h4>

                    <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-2.5">
                      <div className="flex items-center gap-2">
                        <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{c.clientName || 'عميل عام'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <FolderKanban className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{c.projectName || 'مشروع داخلي'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-mono text-[11px]">{c.startDate} — {c.endDate}</span>
                      </div>
                    </div>

                    <div className="mt-3 p-2 bg-slate-50 dark:bg-slate-800/60 rounded-lg flex items-center justify-between">
                      <span className="text-[11px] text-slate-500">{isAr ? 'القيمة الإجمالية:' : 'Total Value:'}</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white text-xs">
                        {formatCurrency(c.totalAmount)}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[10px] font-semibold">
                        <Scale className="w-3 h-3" />
                        {c.legalDocument?.clauses?.filter(cl => cl.content.trim()).length || 0}{' '}
                        {isAr ? 'بنود قانونية' : 'clauses'}
                      </span>
                      {c.paymentTerms && (
                        <p className="text-[11px] text-slate-500 truncate flex-1 text-end">
                          {c.paymentTerms}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )}

          {/* TABLE ROWS VIEW */}
          {contractViewMode === 'table' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-semibold">
                    <tr>
                      <th className="py-3 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={allVisibleContractsSelected}
                          onChange={handleToggleSelectAllContracts}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </th>
                      <th className="py-3 px-4 text-start">{isAr ? 'رقم العقد' : 'Contract #'}</th>
                      <th className="py-3 px-4 text-start">{isAr ? 'عنوان العقد' : 'Title'}</th>
                      <th className="py-3 px-4 text-start">{isAr ? 'الطرف الثاني (العميل)' : 'Client'}</th>
                      <th className="py-3 px-4 text-start">{isAr ? 'المشروع' : 'Project'}</th>
                      <th className="py-3 px-4 text-start">{isAr ? 'القيمة' : 'Amount'}</th>
                      <th className="py-3 px-4 text-start">{isAr ? 'المدة الزمنية' : 'Duration'}</th>
                      <th className="py-3 px-4 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredContracts.map(c => {
                      const isSelected = selectedContractIds.has(c.id);
                      return (
                      <tr
                        key={c.id}
                        onClick={() => openEditContractModal(c)}
                        className={`transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-50/40 dark:bg-indigo-950/20'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleContractSelect(c.id)}
                            className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {c.contractNumber}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900 dark:text-white max-w-[220px] truncate">
                          {c.title}
                        </td>
                        <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                          {c.clientName || '—'}
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                          {c.projectName || '—'}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                          {formatCurrency(c.totalAmount)}
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {c.startDate} — {c.endDate}
                        </td>
                        <td className="py-3 px-4">{getContractStatusBadge(c.status)}</td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {filteredContracts.length === 0 && (
            <div className="p-8 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-500 text-xs">
              {isAr ? 'لم يتم العثور على أي عقود مسجلة.' : 'No contracts found.'}
            </div>
          )}
        </div>
      )}

      {/* SCREEN 3: CONTRACTING CERTIFICATES (المستخلصات) */}
      {activeScreen === 'certificates' && <CertificatesTab />}

      {/* SCREEN 4: PROJECTS & CONTRACTS REPORTS */}
      {activeScreen === 'reports' && canViewProjectsReports && <ProjectsReportsTab />}

      {/* SCREEN 5: PROJECTS & CONTRACTS SETTINGS */}
      {activeScreen === 'settings' && canAccessProjectsSettings && (
        <ModuleSettingsPanel moduleKey="projects" />
      )}

      {/* MODAL: ADD / EDIT CONTRACT WITH LEGAL PREAMBLE & DYNAMIC CLAUSES */}
      {isContractModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-100">
            {/* Modal Header (Row 1: Title + Preview/Print + Pinned Top-Left X) */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 shrink-0">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <FileSignature className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {editingContract
                    ? (isAr ? `تعديل بيانات وصياغة العقد: ${editingContract.contractNumber}` : `Edit Contract: ${editingContract.contractNumber}`)
                    : (isAr ? 'إبرام وصياغة عقد قانوني جديد' : 'New Legal Contract Agreement')}
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handlePreviewDraftContract}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 rounded-lg border border-indigo-200 dark:border-indigo-800 transition-colors whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{isAr ? 'معاينة وطباعة العقد' : 'Preview & Print'}</span>
                </button>
                {editingContract && (
                  !confirmDeleteContract ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteContract(true)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteContract(editingContract.id);
                          setIsContractModalOpen(false);
                          setEditingContract(null);
                          setConfirmDeleteContract(false);
                        }}
                        className="px-2.5 py-1 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteContract(false)}
                        className="px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                      >
                        {isAr ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setIsContractModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors shrink-0"
                  aria-label={isAr ? 'إغلاق' : 'Close'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveContract} className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              {/* 1. CONTRACT METADATA BASICS */}
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="hidden">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'رقم العقد' : 'Contract #'} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      readOnly
                      disabled
                      value={contractNumber}
                      title={isAr ? 'رقم العقد ثابت ولا يمكن تعديله' : 'Contract number is fixed and cannot be modified'}
                      className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 font-mono cursor-not-allowed select-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'حالة العقد' : 'Status'}
                    </label>
                    <select
                      value={status}
                      onChange={e => setStatus(e.target.value as ContractStatus)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    >
                      <option value="active">{isAr ? 'ساري ونشط' : 'Active'}</option>
                      <option value="completed">{isAr ? 'مكتمل ومنتهي' : 'Completed'}</option>
                      <option value="on_hold">{isAr ? 'معلق وموقوف' : 'On Hold'}</option>
                      <option value="terminated">{isAr ? 'ملغى / مفسوخ' : 'Terminated'}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'القيمة الإجمالية' : 'Total Amount'} <span className="text-rose-500">*</span>
                    </label>
                    <NumericInput
                      required
                      min={0}
                      value={totalAmount}
                      onChange={setTotalAmount}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'موضوع / مسمى العقد (العنوان الرئيسي بالطباعة)' : 'Contract Title'} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={contractTitle}
                      onChange={e => setContractTitle(e.target.value)}
                      placeholder={isAr ? 'مثال: عقد ERPNext أو عقد تقديم خدمات تقنية' : 'e.g. ERPNext Implementation Agreement'}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'الطرف الثاني (العميل)' : 'Second Party (Client)'}
                    </label>
                    <PartySearchSelect
                      type="client"
                      selectedId={selectedClientId}
                      selectedName={selectedClientName}
                      onSelect={party => {
                        setSelectedClientId(party.id);
                        setSelectedClientName(party.name);
                        const fullClient = clients.find(cl => cl.id === party.id) || null;
                        setLegalDoc(prev => ({
                          ...prev,
                          secondPartyText: buildDefaultSecondPartyText(fullClient, party.name),
                          secondPartyRepName: fullClient?.name || prev.secondPartyRepName || party.name
                        }));
                      }}
                      placeholder={isAr ? 'اختر عميل لتعبئة بيانات الطرف الثاني تلقائياً...' : 'Select client...'}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'المشروع المرتبط' : 'Linked Project'}
                    </label>
                    <select
                      value={selectedProjectId}
                      onChange={e => setSelectedProjectId(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    >
                      <option value="">{isAr ? '-- مشروع عام --' : '-- General Project --'}</option>
                      {projects.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'تاريخ تحرير العقد' : 'Signed Date'}
                    </label>
                    <input
                      type="date"
                      value={signedDate}
                      onChange={e => {
                        const newDate = e.target.value;
                        setSignedDate(newDate);
                        setLegalDoc(prev => ({
                          ...prev,
                          contractDateText: formatContractDateArabic(newDate)
                        }));
                      }}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'تاريخ السريان' : 'Start Date'}
                    </label>
                    <input
                      type="date"
                      required
                      value={startDate}
                      onChange={e => setStartDate(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'تاريخ الانتهاء' : 'End Date'}
                    </label>
                    <input
                      type="date"
                      required
                      value={endDate}
                      onChange={e => setEndDate(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'ملخص شروط السداد (يظهر في السجل والتقارير)' : 'Payment Terms Summary'}
                  </label>
                  <input
                    type="text"
                    value={paymentTerms}
                    onChange={e => setPaymentTerms(e.target.value)}
                    placeholder={isAr ? 'مثال: 50% عند تحرير العقد، 25% عن التطبيق، 25% عن التدريب' : '50% upfront, 25% implementation, 25% training'}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* 2. READY-MADE LEGAL PREAMBLE SECTION (الديباجة القانونية الجاهزة) */}
              <div className="border border-indigo-200 dark:border-indigo-900/60 rounded-xl overflow-hidden bg-indigo-50/30 dark:bg-indigo-950/10">
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-indigo-50/80 dark:bg-indigo-950/40 border-b border-indigo-100 dark:border-indigo-900/50">
                  <div className="flex items-center gap-2">
                    <Scale className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {isAr ? 'الديباجة القانونية الجاهزة للعقد (الأطراف والتمهيد)' : 'Legal Contract Preamble & Parties'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setPreamblePreset('software');
                        setLegalDoc(prev => ({
                          ...prev,
                          preambleText: buildDefaultPreambleText('software'),
                          agreementIntroText: DEFAULT_AGREEMENT_INTRO_AR
                        }));
                      }}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                        preamblePreset === 'software'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {isAr ? 'ديباجة برمجيات / ERPNext' : 'Software / ERPNext'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPreamblePreset('general');
                        setLegalDoc(prev => ({
                          ...prev,
                          preambleText: buildDefaultPreambleText('general'),
                          agreementIntroText: DEFAULT_AGREEMENT_INTRO_AR
                        }));
                      }}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                        preamblePreset === 'general'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {isAr ? 'ديباجة خدمات عامة' : 'General Services'}
                    </button>
                    <button
                      type="button"
                      onClick={handleRefreshPartiesFromMaster}
                      title={isAr ? 'تحديث نص الطرف الأول والثاني من بيانات الشركة والعميل' : 'Sync from Company & Client'}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-50 dark:hover:bg-indigo-900/40 transition-colors"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>{isAr ? 'تعبئة من الشركة والعميل' : 'Sync Parties'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPreambleSection(prev => !prev)}
                      className="p-1 rounded-md text-slate-500 hover:bg-white dark:hover:bg-slate-800 transition-colors"
                      aria-label={isAr ? 'طي أو إظهار الديباجة' : 'Toggle Preamble'}
                    >
                      {showPreambleSection ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {showPreambleSection && (
                  <div className="p-4 space-y-3.5 bg-white dark:bg-slate-900/80">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'صيغة تاريخ تحرير العقد' : 'Contract Opening Date Line'}
                      </label>
                      <input
                        type="text"
                        value={legalDoc.contractDateText || ''}
                        onChange={e =>
                          setLegalDoc(prev => ({ ...prev, contractDateText: e.target.value }))
                        }
                        placeholder="إنه في يوم الخميس الموافق 20 / 08 / 2026"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold"
                      />
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                      <div className="p-3 rounded-lg bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                            {isAr ? 'أولاً :- بيانات ( الطرف الأول )' : 'First Party Details'}
                          </span>
                        </div>
                        <textarea
                          rows={4}
                          value={legalDoc.firstPartyText}
                          onChange={e =>
                            setLegalDoc(prev => ({ ...prev, firstPartyText: e.target.value }))
                          }
                          className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white leading-relaxed resize-y"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={legalDoc.firstPartyRepName || ''}
                            onChange={e =>
                              setLegalDoc(prev => ({ ...prev, firstPartyRepName: e.target.value }))
                            }
                            placeholder={isAr ? 'اسم الموقع (مثال: م / محمد السيد)' : 'Signer Name'}
                            className="w-full px-2.5 py-1.5 text-[11px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                          />
                          <input
                            type="text"
                            value={legalDoc.firstPartyRepTitle || ''}
                            onChange={e =>
                              setLegalDoc(prev => ({ ...prev, firstPartyRepTitle: e.target.value }))
                            }
                            placeholder={isAr ? 'الصفة (مثال: المدير التنفيذي)' : 'Role / Title'}
                            className="w-full px-2.5 py-1.5 text-[11px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                          />
                        </div>
                      </div>

                      <div className="p-3 rounded-lg bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                            {isAr ? 'ثانياً :- بيانات ( الطرف الثاني )' : 'Second Party Details'}
                          </span>
                        </div>
                        <textarea
                          rows={4}
                          value={legalDoc.secondPartyText}
                          onChange={e =>
                            setLegalDoc(prev => ({ ...prev, secondPartyText: e.target.value }))
                          }
                          className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white leading-relaxed resize-y"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={legalDoc.secondPartyRepName || ''}
                            onChange={e =>
                              setLegalDoc(prev => ({ ...prev, secondPartyRepName: e.target.value }))
                            }
                            placeholder={isAr ? 'اسم الموقع للطرف الثاني' : 'Second Party Signer'}
                            className="w-full px-2.5 py-1.5 text-[11px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                          />
                          <input
                            type="text"
                            value={legalDoc.secondPartyRepTitle || ''}
                            onChange={e =>
                              setLegalDoc(prev => ({ ...prev, secondPartyRepTitle: e.target.value }))
                            }
                            placeholder={isAr ? 'الصفة / اللقب (مثال: الدكتور / ...)' : 'Role / Title'}
                            className="w-full px-2.5 py-1.5 text-[11px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'تمهيد :- (نص الديباجة القانونية)' : 'Preamble Text'}
                      </label>
                      <textarea
                        rows={4}
                        value={legalDoc.preambleText}
                        onChange={e =>
                          setLegalDoc(prev => ({ ...prev, preambleText: e.target.value }))
                        }
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white leading-relaxed resize-y"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'جملة الاتفاق التمهيدية للبنود' : 'Agreement Transition Line'}
                      </label>
                      <input
                        type="text"
                        value={legalDoc.agreementIntroText || ''}
                        onChange={e =>
                          setLegalDoc(prev => ({ ...prev, agreementIntroText: e.target.value }))
                        }
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 3. DYNAMIC LEGAL CLAUSES BUILDER (البند الأول، الثاني، الثالث...) */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      {isAr ? 'بنود العقد القانونية' : 'Contract Clauses'}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isAr
                        ? 'اكتب البند الأول ثم اضغط "إضافة بند" لإضافة البند الثاني والثالث وهكذا — كل بند يقبل نصوصاً قانونية طويلة ومتعددة الفقرات.'
                        : 'Write Clause 1 and click Add Clause to append dynamic multi-paragraph legal clauses.'}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-[11px] tabular-nums">
                    {legalDoc.clauses.length} {isAr ? 'بند' : 'clauses'}
                  </span>
                </div>

                <div className="space-y-3">
                  {legalDoc.clauses.map((clause, idx) => {
                    const ordinal = getClauseOrdinalLabel(idx, isAr);
                    return (
                      <div
                        key={clause.id}
                        className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                            <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold whitespace-nowrap shrink-0">
                              {ordinal} :-
                            </span>
                            <input
                              type="text"
                              value={clause.title || ''}
                              onChange={e => handleUpdateClause(clause.id, { title: e.target.value })}
                              placeholder={
                                isAr
                                  ? 'عنوان جانبي للبند (اختياري، مثال: الموديلات والمواصفات أو أمن وسرية المعلومات)'
                                  : 'Optional clause title (e.g. Confidentiality)'
                              }
                              className="flex-1 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white text-xs font-semibold"
                            />
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveClause(idx, -1)}
                              title={isAr ? 'تحريك لأعلى' : 'Move up'}
                              className="p-1.5 rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-white dark:hover:bg-slate-700 disabled:opacity-30 transition-colors"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === legalDoc.clauses.length - 1}
                              onClick={() => handleMoveClause(idx, 1)}
                              title={isAr ? 'تحريك لأسفل' : 'Move down'}
                              className="p-1.5 rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-white dark:hover:bg-slate-700 disabled:opacity-30 transition-colors"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveClause(clause.id)}
                              title={legalDoc.clauses.length === 1 ? (isAr ? 'مسح نص البند' : 'Clear clause') : (isAr ? 'حذف البند' : 'Remove clause')}
                              className="p-1.5 rounded-md text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <textarea
                          rows={5}
                          value={clause.content}
                          onChange={e => handleUpdateClause(clause.id, { content: e.target.value })}
                          placeholder={
                            isAr
                              ? `اكتب نص ${ordinal} بالكامل هنا (يدعم الفقرات المتعددة والبنود المرقمة 1- 2- 3- والنصوص الطويلة)...`
                              : `Write the full legal text of ${ordinal} here...`
                          }
                          className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white text-xs leading-7 resize-y"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Add Next Clause Button + Optional Quick Legal Clause Presets */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => handleAddClause()}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    <span>
                      {isAr
                        ? `إضافة بند (${getClauseOrdinalLabel(legalDoc.clauses.length, true)})`
                        : `Add Clause (${getClauseOrdinalLabel(legalDoc.clauses.length, false)})`}
                    </span>
                  </button>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <Sparkles className="w-3 h-3 text-amber-500" />
                      {isAr ? 'صياغات استرشادية (اختياري):' : 'Quick templates:'}
                    </span>
                    {LEGAL_CLAUSE_SUGGESTIONS.map(sug => (
                      <button
                        key={sug.key}
                        type="button"
                        onClick={() => handleInsertClauseSuggestion(sug)}
                        className="px-2 py-1 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 text-slate-700 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-indigo-300 border border-slate-200 dark:border-slate-700 transition-colors"
                      >
                        + {sug.labelAr}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 4. ATTACHMENTS */}
              <AttachmentsField
                attachments={attachments}
                onChange={setAttachments}
                compact
              />

              {contractSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{contractSaveNotice}</span>
                </div>
              )}

              {/* MODAL FOOTER */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsContractModalOpen(false)}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs"
                >
                  {isAr ? 'حفظ العقد' : 'Save Contract'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LEGAL CONTRACT PRINT / PDF PREVIEW */}
      {printingContract && (
        <ContractPrintView
          contract={printingContract.contract}
          legalDoc={printingContract.legalDoc}
          settings={settings}
          client={
            clients.find(cl => cl.id === printingContract.contract.clientId) || null
          }
          isAr={isAr}
          onClose={() => setPrintingContract(null)}
        />
      )}
    </div>
  );
};
