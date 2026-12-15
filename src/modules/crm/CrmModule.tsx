import React, { useEffect, useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import {
  CrmLead,
  CrmLeadStatus,
  CrmLeadSource,
  CrmOpportunity,
  CrmOpportunityStage,
  CrmActivity,
  CrmActivityType,
  CrmActivityStatus,
  CrmCampaign,
  CampaignAudience,
  MessagingChannel,
  AttachmentItem
} from '../../types/erp';
import { AttachmentsField } from '../../components/Common/AttachmentsField';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { NumericInput } from '../../components/Common/NumericInput';
import { PartySearchSelect } from '../../components/Common/PartySearchSelect';
import { ModuleSettingsPanel } from '../../components/Common/ModuleSettingsPanel';
import { ModuleSubTabsBar } from '../../components/Common/ModuleSubTabsBar';
import { SendActionMenu } from '../../components/Common/SendActionMenu';
import { BulkCampaignModal } from '../../components/Common/BulkCampaignModal';
import {
  ReportDateRangeFilter,
  isDateInRange,
  formatReportPeriodLabel
} from '../../components/Common/ReportDateRangeFilter';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';
import {
  Target,
  Users,
  TrendingUp,
  Award,
  CalendarClock,
  Megaphone,
  BarChart3,
  Plus,
  Search,
  CheckCircle2,
  ArrowRightLeft,
  UserPlus,
  FileCheck2,
  Trash2,
  X,
  Printer,
  LayoutGrid,
  List,
  Phone,
  Mail,
  Building2,
  Settings,
  Send
} from 'lucide-react';

export const CrmModule: React.FC = () => {
  const {
    crmLeads,
    addCrmLead,
    updateCrmLead,
    deleteCrmLead,
    convertLeadToClient,
    crmOpportunities,
    addCrmOpportunity,
    updateCrmOpportunity,
    deleteCrmOpportunity,
    crmActivities,
    addCrmActivity,
    updateCrmActivity,
    deleteCrmActivity,
    crmCampaigns,
    addCrmCampaign,
    updateCrmCampaign,
    deleteCrmCampaign,
    clients,
    employees,
    openInvoiceModal,
    setActiveTab,
    setSellingSubTab,
    crmSubTab,
    setCrmSubTab,
    settings,
    formatCurrency,
    hasPermission,
    language
  } = useErp();

  const isAr = language === 'ar';
  const activeSubTab = crmSubTab;
  const setActiveSubTab = setCrmSubTab;
  const canViewCrmReports = hasPermission('crm', 'reports');
  const canAccessCrmSettings = hasPermission('crm', 'settings');

  useEffect(() => {
    if (
      (activeSubTab === 'reports' && !canViewCrmReports) ||
      (activeSubTab === 'settings' && !canAccessCrmSettings)
    ) {
      setActiveSubTab('leads');
    }
  }, [activeSubTab, canViewCrmReports, canAccessCrmSettings, setActiveSubTab]);

  const [searchTerm, setSearchTerm] = useState('');
  const [leadStatusFilter, setLeadStatusFilter] = useState<'all' | CrmLeadStatus>('all');
  const [oppStageFilter, setOppStageFilter] = useState<'all' | CrmOpportunityStage>('all');
  const [oppViewMode, setOppViewMode] = useState<'table' | 'pipeline'>('table');
  const [actStatusFilter, setActStatusFilter] = useState<'all' | CrmActivityStatus>('all');

  const [selectedLeadIds, setSelectedLeadIds] = useState<Set<string>>(new Set());
  const [selectedOppIds, setSelectedOppIds] = useState<Set<string>>(new Set());
  const [selectedActIds, setSelectedActIds] = useState<Set<string>>(new Set());
  const [selectedCampIds, setSelectedCampIds] = useState<Set<string>>(new Set());

  const [confirmDeleteLead, setConfirmDeleteLead] = useState(false);
  const [confirmDeleteOpp, setConfirmDeleteOpp] = useState(false);
  const [confirmDeleteAct, setConfirmDeleteAct] = useState(false);
  const [confirmDeleteCamp, setConfirmDeleteCamp] = useState(false);

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Notice banner for in-app feedback (no window.alert)
  const [notice, setNotice] = useState<string | null>(null);
  const flashNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  // Lead Modal
  const [isLeadModalOpen, setIsLeadModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<CrmLead | null>(null);
  const [leadSaveNotice, setLeadSaveNotice] = useState<string | null>(null);
  const [leadForm, setLeadForm] = useState({
    leadNo: '',
    leadName: '',
    companyName: '',
    email: '',
    phone: '',
    source: 'website' as CrmLeadSource,
    campaignId: '',
    status: 'lead' as CrmLeadStatus,
    industry: '',
    territory: '',
    estimatedValue: 0,
    assignedToId: '',
    notes: '',
    attachments: [] as AttachmentItem[]
  });

  // Opportunity Modal
  const [isOppModalOpen, setIsOppModalOpen] = useState(false);
  const [editingOpp, setEditingOpp] = useState<CrmOpportunity | null>(null);
  const [oppSaveNotice, setOppSaveNotice] = useState<string | null>(null);
  const [oppForm, setOppForm] = useState({
    opportunityNo: '',
    title: '',
    opportunityFrom: 'lead' as 'lead' | 'client',
    partyId: '',
    partyName: '',
    stage: 'qualification' as CrmOpportunityStage,
    probability: 40,
    opportunityAmount: 0,
    expectedClosingDate: new Date().toISOString().split('T')[0],
    ownerId: '',
    source: 'website' as CrmLeadSource,
    nextStep: '',
    notes: '',
    attachments: [] as AttachmentItem[]
  });

  // Activity Modal
  const [isActModalOpen, setIsActModalOpen] = useState(false);
  const [editingAct, setEditingAct] = useState<CrmActivity | null>(null);
  const [actSaveNotice, setActSaveNotice] = useState<string | null>(null);
  const [actForm, setActForm] = useState({
    subject: '',
    activityType: 'call' as CrmActivityType,
    referenceType: 'lead' as 'lead' | 'opportunity' | 'client',
    referenceId: '',
    referenceName: '',
    scheduledDate: new Date().toISOString().split('T')[0],
    assignedToId: '',
    status: 'scheduled' as CrmActivityStatus,
    summary: ''
  });

  // Campaign Modal
  const [isCampModalOpen, setIsCampModalOpen] = useState(false);
  const [editingCamp, setEditingCamp] = useState<CrmCampaign | null>(null);
  const [campSaveNotice, setCampSaveNotice] = useState<string | null>(null);
  const [campForm, setCampForm] = useState({
    code: '',
    name: '',
    channel: '',
    targetAudience: 'clients' as CampaignAudience,
    messagingChannel: 'whatsapp' as MessagingChannel,
    emailSubject: '',
    messageTemplate: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    budget: 0,
    actualCost: 0,
    expectedRevenue: 0,
    status: 'active' as CrmCampaign['status'],
    notes: ''
  });

  // Bulk Broadcast Campaign Modal State
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [broadcastAudience, setBroadcastAudience] = useState<CampaignAudience>('clients');
  const [broadcastChannel, setBroadcastChannel] = useState<MessagingChannel>('whatsapp');
  const [broadcastCampaign, setBroadcastCampaign] = useState<CrmCampaign | null>(null);
  const [broadcastPreselectedUids, setBroadcastPreselectedUids] = useState<string[] | undefined>(undefined);

  const openBroadcastModal = (opts?: {
    audience?: CampaignAudience;
    channel?: MessagingChannel;
    campaign?: CrmCampaign | null;
    preselectedUids?: string[];
  }) => {
    setBroadcastAudience(opts?.campaign?.targetAudience || opts?.audience || 'clients');
    setBroadcastChannel(opts?.campaign?.messagingChannel || opts?.channel || 'whatsapp');
    setBroadcastCampaign(opts?.campaign || null);
    setBroadcastPreselectedUids(opts?.preselectedUids);
    setBroadcastOpen(true);
  };

  // KPIs
  const kpis = useMemo(() => {
    const activeLeads = crmLeads.filter(l => l.status !== 'do_not_contact');
    const convertedLeads = crmLeads.filter(l => l.status === 'converted').length;
    const openOpps = crmOpportunities.filter(o => o.stage !== 'closed_won' && o.stage !== 'closed_lost');
    const weightedValue = openOpps.reduce(
      (s, o) => s + (o.opportunityAmount * (o.probability || 0)) / 100,
      0
    );
    const closedWonOpps = crmOpportunities.filter(o => o.stage === 'closed_won');
    const closedWonValue = closedWonOpps.reduce((s, o) => s + o.opportunityAmount, 0);
    const totalPipelineValue = openOpps.reduce((s, o) => s + o.opportunityAmount, 0);

    return {
      totalLeads: crmLeads.length,
      activeLeadsCount: activeLeads.length,
      convertedLeads,
      openOppsCount: openOpps.length,
      totalPipelineValue,
      weightedValue,
      closedWonCount: closedWonOpps.length,
      closedWonValue
    };
  }, [crmLeads, crmOpportunities]);

  // Filtered collections
  const filteredLeads = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return crmLeads.filter(l => {
      if (leadStatusFilter !== 'all' && l.status !== leadStatusFilter) return false;
      if (!q) return true;
      return (
        l.leadNo.toLowerCase().includes(q) ||
        l.leadName.toLowerCase().includes(q) ||
        (l.companyName || '').toLowerCase().includes(q) ||
        (l.phone || '').toLowerCase().includes(q) ||
        (l.email || '').toLowerCase().includes(q)
      );
    });
  }, [crmLeads, searchTerm, leadStatusFilter]);

  const filteredOpps = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return crmOpportunities.filter(o => {
      if (oppStageFilter !== 'all' && o.stage !== oppStageFilter) return false;
      if (!q) return true;
      return (
        o.opportunityNo.toLowerCase().includes(q) ||
        o.title.toLowerCase().includes(q) ||
        o.partyName.toLowerCase().includes(q) ||
        (o.ownerName || '').toLowerCase().includes(q)
      );
    });
  }, [crmOpportunities, searchTerm, oppStageFilter]);

  const filteredActivities = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return crmActivities.filter(a => {
      if (actStatusFilter !== 'all' && a.status !== actStatusFilter) return false;
      if (!q) return true;
      return (
        a.subject.toLowerCase().includes(q) ||
        a.referenceName.toLowerCase().includes(q) ||
        (a.assignedToName || '').toLowerCase().includes(q)
      );
    });
  }, [crmActivities, searchTerm, actStatusFilter]);

  const filteredCampaigns = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return crmCampaigns;
    return crmCampaigns.filter(
      c =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.channel.toLowerCase().includes(q)
    );
  }, [crmCampaigns, searchTerm]);

  // Label helpers
  const leadStatusLabel = (s: CrmLeadStatus) => {
    const map: Record<CrmLeadStatus, { ar: string; en: string; cls: string }> = {
      lead: { ar: 'عميل محتمل جديد', en: 'New Lead', cls: 'text-slate-600 dark:text-slate-300' },
      open: { ar: 'قيد المتابعة', en: 'Open', cls: 'text-sky-600 dark:text-sky-400' },
      replied: { ar: 'تم الرد', en: 'Replied', cls: 'text-indigo-600 dark:text-indigo-400' },
      interested: { ar: 'مهتم', en: 'Interested', cls: 'text-amber-600 dark:text-amber-400' },
      converted: { ar: 'تم التحويل', en: 'Converted', cls: 'text-emerald-600 dark:text-emerald-400' },
      do_not_contact: { ar: 'عدم التواصل', en: 'Do Not Contact', cls: 'text-rose-600 dark:text-rose-400' }
    };
    return map[s];
  };

  const leadSourceLabel = (src: CrmLeadSource) => {
    const map: Record<CrmLeadSource, { ar: string; en: string }> = {
      website: { ar: 'الموقع الإلكتروني', en: 'Website' },
      referral: { ar: 'توصية / إحالة', en: 'Referral' },
      social: { ar: 'تواصل اجتماعي', en: 'Social Media' },
      cold_call: { ar: 'اتصال مباشر', en: 'Cold Call' },
      exhibition: { ar: 'معرض / فعالية', en: 'Exhibition' },
      campaign: { ar: 'حملة تسويقية', en: 'Campaign' },
      other: { ar: 'أخرى', en: 'Other' }
    };
    return isAr ? map[src].ar : map[src].en;
  };

  const oppStageMeta = (stage: CrmOpportunityStage) => {
    const map: Record<CrmOpportunityStage, { ar: string; en: string; cls: string; defaultProb: number }> = {
      qualification: { ar: 'تأهيل', en: 'Qualification', cls: 'text-slate-600 dark:text-slate-300', defaultProb: 25 },
      proposal: { ar: 'عرض سعر', en: 'Proposal / Quote', cls: 'text-sky-600 dark:text-sky-400', defaultProb: 50 },
      negotiation: { ar: 'تفاوض', en: 'Negotiation', cls: 'text-amber-600 dark:text-amber-400', defaultProb: 75 },
      closed_won: { ar: 'مغلقة (ربح)', en: 'Closed Won', cls: 'text-emerald-600 dark:text-emerald-400', defaultProb: 100 },
      closed_lost: { ar: 'مغلقة (خسارة)', en: 'Closed Lost', cls: 'text-rose-600 dark:text-rose-400', defaultProb: 0 }
    };
    return map[stage];
  };

  const actTypeLabel = (t: CrmActivityType) => {
    const map: Record<CrmActivityType, { ar: string; en: string }> = {
      call: { ar: 'مكالمة هاتفية', en: 'Phone Call' },
      meeting: { ar: 'اجتماع', en: 'Meeting' },
      email: { ar: 'بريد إلكتروني', en: 'Email' },
      visit: { ar: 'زيارة ميدانية', en: 'Site Visit' },
      demo: { ar: 'عرض تجريبي', en: 'Product Demo' }
    };
    return isAr ? map[t].ar : map[t].en;
  };

  const actStatusMeta = (s: CrmActivityStatus) => {
    const map: Record<CrmActivityStatus, { ar: string; en: string; cls: string }> = {
      scheduled: { ar: 'مجدول', en: 'Scheduled', cls: 'text-amber-600 dark:text-amber-400' },
      completed: { ar: 'مكتمل', en: 'Completed', cls: 'text-emerald-600 dark:text-emerald-400' },
      missed: { ar: 'فائت', en: 'Missed', cls: 'text-rose-600 dark:text-rose-400' }
    };
    return map[s];
  };

  // Modal Openers & Handlers
  const openAddLead = () => {
    setEditingLead(null);
    setConfirmDeleteLead(false);
    setLeadSaveNotice(null);
    setLeadForm({
      leadNo: `LEAD-${String(crmLeads.length + 1).padStart(3, '0')}`,
      leadName: '',
      companyName: '',
      email: '',
      phone: '',
      source: 'website',
      campaignId: '',
      status: 'lead',
      industry: '',
      territory: '',
      estimatedValue: 0,
      assignedToId: employees[0]?.id || '',
      notes: '',
      attachments: []
    });
    setIsLeadModalOpen(true);
  };

  const openEditLead = (lead: CrmLead) => {
    setEditingLead(lead);
    setConfirmDeleteLead(false);
    setLeadSaveNotice(null);
    setLeadForm({
      leadNo: lead.leadNo,
      leadName: lead.leadName,
      companyName: lead.companyName || '',
      email: lead.email || '',
      phone: lead.phone || '',
      source: lead.source,
      campaignId: lead.campaignId || '',
      status: lead.status,
      industry: lead.industry || '',
      territory: lead.territory || '',
      estimatedValue: lead.estimatedValue,
      assignedToId: lead.assignedToId || '',
      notes: lead.notes || '',
      attachments: lead.attachments || []
    });
    setIsLeadModalOpen(true);
  };

  const handleSaveLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadForm.leadName.trim()) return;
    const assignedEmp = employees.find(em => em.id === leadForm.assignedToId);
    const camp = crmCampaigns.find(c => c.id === leadForm.campaignId);
    const payload: Omit<CrmLead, 'id' | 'createdAt'> = {
      leadNo: leadForm.leadNo.trim() || `LEAD-${Date.now()}`,
      leadName: leadForm.leadName.trim(),
      companyName: leadForm.companyName.trim() || undefined,
      email: leadForm.email.trim() || undefined,
      phone: leadForm.phone.trim() || undefined,
      source: leadForm.source,
      campaignId: camp?.id,
      campaignName: camp?.name,
      status: leadForm.status,
      industry: leadForm.industry.trim() || undefined,
      territory: leadForm.territory.trim() || undefined,
      estimatedValue: Number(leadForm.estimatedValue) || 0,
      assignedToId: assignedEmp?.id,
      assignedToName: assignedEmp?.name,
      notes: leadForm.notes.trim() || undefined,
      attachments: leadForm.attachments
    };
    if (editingLead) {
      updateCrmLead(editingLead.id, payload);
      setEditingLead({ ...editingLead, ...payload });
      setLeadSaveNotice(isAr ? 'تم حفظ بيانات العميل المحتمل بنجاح' : 'Lead updated successfully');
      flashNotice(isAr ? 'تم تحديث بيانات العميل المحتمل' : 'Lead updated');
    } else {
      const created = addCrmLead(payload);
      setEditingLead(created);
      setLeadForm(prev => ({ ...prev, leadNo: created.leadNo }));
      setLeadSaveNotice(isAr ? 'تم حفظ العميل المحتمل بنجاح' : 'Lead saved successfully');
      flashNotice(isAr ? 'تمت إضافة العميل المحتمل بنجاح' : 'Lead added successfully');
    }
  };

  const handleConvertLeadToOpp = (lead: CrmLead) => {
    setEditingOpp(null);
    setConfirmDeleteOpp(false);
    setOppSaveNotice(null);
    setOppForm({
      opportunityNo: `OPP-${String(crmOpportunities.length + 1).padStart(3, '0')}`,
      title: isAr ? `فرصة: ${lead.companyName || lead.leadName}` : `Opportunity: ${lead.companyName || lead.leadName}`,
      opportunityFrom: lead.convertedClientId ? 'client' : 'lead',
      partyId: lead.convertedClientId || lead.id,
      partyName: lead.companyName || lead.leadName,
      stage: 'qualification',
      probability: 35,
      opportunityAmount: lead.estimatedValue || 0,
      expectedClosingDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
      ownerId: lead.assignedToId || employees[0]?.id || '',
      source: lead.source,
      nextStep: isAr ? 'عقد اجتماع تأهيل وتحليل المتطلبات' : 'Hold qualification discovery call',
      notes: lead.notes || '',
      attachments: []
    });
    if (lead.status === 'lead' || lead.status === 'open') {
      updateCrmLead(lead.id, { status: 'interested' });
    }
    setActiveSubTab('opportunities');
    setIsOppModalOpen(true);
  };

  const handleConvertLeadToCustomer = (lead: CrmLead) => {
    const client = convertLeadToClient(lead.id);
    if (client) {
      flashNotice(
        isAr
          ? `تم تحويل "${lead.leadName}" إلى عميل معتمد في المبيعات (${client.name})`
          : `Converted "${lead.leadName}" to active Customer (${client.name})`
      );
    }
  };

  const openAddOpp = () => {
    setEditingOpp(null);
    setConfirmDeleteOpp(false);
    setOppSaveNotice(null);
    const defaultParty = crmLeads[0];
    setOppForm({
      opportunityNo: `OPP-${String(crmOpportunities.length + 1).padStart(3, '0')}`,
      title: '',
      opportunityFrom: defaultParty ? 'lead' : 'client',
      partyId: defaultParty?.id || clients[0]?.id || '',
      partyName: defaultParty?.companyName || defaultParty?.leadName || clients[0]?.name || '',
      stage: 'qualification',
      probability: 25,
      opportunityAmount: 0,
      expectedClosingDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
      ownerId: employees[0]?.id || '',
      source: 'website',
      nextStep: '',
      notes: '',
      attachments: []
    });
    setIsOppModalOpen(true);
  };

  const openEditOpp = (opp: CrmOpportunity) => {
    setEditingOpp(opp);
    setConfirmDeleteOpp(false);
    setOppSaveNotice(null);
    setOppForm({
      opportunityNo: opp.opportunityNo,
      title: opp.title,
      opportunityFrom: opp.opportunityFrom,
      partyId: opp.partyId || '',
      partyName: opp.partyName,
      stage: opp.stage,
      probability: opp.probability,
      opportunityAmount: opp.opportunityAmount,
      expectedClosingDate: opp.expectedClosingDate,
      ownerId: opp.ownerId || '',
      source: opp.source || 'website',
      nextStep: opp.nextStep || '',
      notes: opp.notes || '',
      attachments: opp.attachments || []
    });
    setIsOppModalOpen(true);
  };

  const handleSaveOpp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!oppForm.title.trim()) return;
    const owner = employees.find(em => em.id === oppForm.ownerId);
    const payload: Omit<CrmOpportunity, 'id' | 'createdAt'> = {
      opportunityNo: oppForm.opportunityNo.trim() || `OPP-${Date.now()}`,
      title: oppForm.title.trim(),
      opportunityFrom: oppForm.opportunityFrom,
      partyId: oppForm.partyId || undefined,
      partyName: oppForm.partyName.trim() || (isAr ? 'عميل غير محدد' : 'Unnamed Party'),
      stage: oppForm.stage,
      probability: Math.max(0, Math.min(100, Number(oppForm.probability) || 0)),
      opportunityAmount: Number(oppForm.opportunityAmount) || 0,
      expectedClosingDate: oppForm.expectedClosingDate,
      ownerId: owner?.id,
      ownerName: owner?.name,
      source: oppForm.source,
      nextStep: oppForm.nextStep.trim() || undefined,
      notes: oppForm.notes.trim() || undefined,
      attachments: oppForm.attachments
    };
    if (editingOpp) {
      updateCrmOpportunity(editingOpp.id, payload);
      setEditingOpp({ ...editingOpp, ...payload });
      setOppSaveNotice(isAr ? 'تم حفظ الفرصة البيعية بنجاح' : 'Opportunity saved successfully');
      flashNotice(isAr ? 'تم تحديث الفرصة البيعية' : 'Opportunity updated');
    } else {
      const created = addCrmOpportunity(payload);
      setEditingOpp(created);
      setOppForm(prev => ({ ...prev, opportunityNo: created.opportunityNo }));
      setOppSaveNotice(isAr ? 'تم حفظ الفرصة البيعية بنجاح' : 'Opportunity saved successfully');
      flashNotice(isAr ? 'تمت إضافة الفرصة البيعية بنجاح' : 'Opportunity created');
    }
  };

  const openAddActivity = () => {
    setEditingAct(null);
    setConfirmDeleteAct(false);
    setActSaveNotice(null);
    const firstLead = crmLeads[0];
    setActForm({
      subject: '',
      activityType: 'call',
      referenceType: firstLead ? 'lead' : 'client',
      referenceId: firstLead?.id || clients[0]?.id || '',
      referenceName: firstLead?.leadName || clients[0]?.name || '',
      scheduledDate: new Date().toISOString().split('T')[0],
      assignedToId: employees[0]?.id || '',
      status: 'scheduled',
      summary: ''
    });
    setIsActModalOpen(true);
  };

  const openEditActivity = (act: CrmActivity) => {
    setEditingAct(act);
    setConfirmDeleteAct(false);
    setActSaveNotice(null);
    setActForm({
      subject: act.subject,
      activityType: act.activityType,
      referenceType: act.referenceType,
      referenceId: act.referenceId || '',
      referenceName: act.referenceName,
      scheduledDate: act.scheduledDate,
      assignedToId: act.assignedToId || '',
      status: act.status,
      summary: act.summary || ''
    });
    setIsActModalOpen(true);
  };

  const handleSaveActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actForm.subject.trim()) return;
    const emp = employees.find(em => em.id === actForm.assignedToId);
    const payload: Omit<CrmActivity, 'id' | 'createdAt'> = {
      subject: actForm.subject.trim(),
      activityType: actForm.activityType,
      referenceType: actForm.referenceType,
      referenceId: actForm.referenceId || undefined,
      referenceName: actForm.referenceName.trim() || (isAr ? 'متابعة عامة' : 'General'),
      scheduledDate: actForm.scheduledDate,
      assignedToId: emp?.id,
      assignedToName: emp?.name,
      status: actForm.status,
      summary: actForm.summary.trim() || undefined
    };
    if (editingAct) {
      updateCrmActivity(editingAct.id, payload);
      setEditingAct({ ...editingAct, ...payload });
      setActSaveNotice(isAr ? 'تم حفظ نشاط المتابعة بنجاح' : 'Activity saved successfully');
      flashNotice(isAr ? 'تم تحديث نشاط المتابعة' : 'Activity updated');
    } else {
      const created = addCrmActivity(payload);
      setEditingAct(created);
      setActSaveNotice(isAr ? 'تم جدولة وحفظ نشاط المتابعة بنجاح' : 'Activity saved successfully');
      flashNotice(isAr ? 'تم جدولة نشاط المتابعة بنجاح' : 'Activity scheduled');
    }
  };

  const openAddCampaign = () => {
    setEditingCamp(null);
    setConfirmDeleteCamp(false);
    setCampSaveNotice(null);
    setCampForm({
      code: `CMP-${String(crmCampaigns.length + 1).padStart(3, '0')}`,
      name: '',
      channel: isAr ? 'واتساب' : 'WhatsApp',
      targetAudience: 'clients',
      messagingChannel: 'whatsapp',
      emailSubject: '',
      messageTemplate: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
      budget: 0,
      actualCost: 0,
      expectedRevenue: 0,
      status: 'active',
      notes: ''
    });
    setIsCampModalOpen(true);
  };

  const openEditCampaign = (camp: CrmCampaign) => {
    setEditingCamp(camp);
    setConfirmDeleteCamp(false);
    setCampSaveNotice(null);
    setCampForm({
      code: camp.code,
      name: camp.name,
      channel: camp.channel,
      targetAudience: camp.targetAudience || 'clients',
      messagingChannel: camp.messagingChannel || 'whatsapp',
      emailSubject: camp.emailSubject || '',
      messageTemplate: camp.messageTemplate || '',
      startDate: camp.startDate,
      endDate: camp.endDate || '',
      budget: camp.budget,
      actualCost: camp.actualCost,
      expectedRevenue: camp.expectedRevenue,
      status: camp.status,
      notes: camp.notes || ''
    });
    setIsCampModalOpen(true);
  };

  const persistCampaignForm = (): CrmCampaign | null => {
    if (!campForm.name.trim()) return null;
    const chLabel =
      campForm.messagingChannel === 'email'
        ? isAr ? 'بريد إلكتروني' : 'Email'
        : campForm.messagingChannel === 'sms'
        ? 'SMS'
        : isAr ? 'واتساب' : 'WhatsApp';
    const payload: Omit<CrmCampaign, 'id' | 'createdAt'> = {
      code: campForm.code.trim() || `CMP-${Date.now()}`,
      name: campForm.name.trim(),
      channel: campForm.channel.trim() || chLabel,
      targetAudience: campForm.targetAudience,
      messagingChannel: campForm.messagingChannel,
      emailSubject: campForm.emailSubject.trim() || undefined,
      messageTemplate: campForm.messageTemplate.trim() || undefined,
      startDate: campForm.startDate,
      endDate: campForm.endDate || undefined,
      budget: Number(campForm.budget) || 0,
      actualCost: Number(campForm.actualCost) || 0,
      expectedRevenue: Number(campForm.expectedRevenue) || 0,
      status: campForm.status,
      notes: campForm.notes.trim() || undefined
    };
    if (editingCamp) {
      updateCrmCampaign(editingCamp.id, payload);
      const nextCamp = { ...editingCamp, ...payload };
      setEditingCamp(nextCamp);
      flashNotice(isAr ? 'تم تحديث الحملة التسويقية' : 'Campaign updated');
      return nextCamp;
    } else {
      const created = addCrmCampaign(payload);
      setEditingCamp(created);
      setCampForm(prev => ({ ...prev, code: created.code }));
      flashNotice(isAr ? 'تمت إضافة الحملة التسويقية' : 'Campaign created');
      return created;
    }
  };

  const handleSaveCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    const saved = persistCampaignForm();
    if (!saved) return;
    setCampSaveNotice(isAr ? 'تم حفظ الحملة التسويقية بنجاح' : 'Campaign saved successfully');
  };

  // Export helpers
  const leadExportCols = [
    { header: isAr ? 'المرجع' : 'Lead No', key: 'leadNo' },
    { header: isAr ? 'الاسم' : 'Lead Name', key: 'leadName' },
    { header: isAr ? 'الشركة' : 'Organization', key: 'companyName' },
    { header: isAr ? 'الهاتف' : 'Phone', key: 'phone' },
    { header: isAr ? 'البريد' : 'Email', key: 'email' },
    { header: isAr ? 'المصدر' : 'Source', key: 'source' },
    { header: isAr ? 'القيمة المتوقعة' : 'Est. Value', key: 'estimatedValue' },
    { header: isAr ? 'الحالة' : 'Status', key: 'status' }
  ];

  const oppExportCols = [
    { header: isAr ? 'المرجع' : 'Opportunity No', key: 'opportunityNo' },
    { header: isAr ? 'العنوان' : 'Title', key: 'title' },
    { header: isAr ? 'الطرف / العميل' : 'Party', key: 'partyName' },
    { header: isAr ? 'المرحلة' : 'Stage', key: 'stage' },
    { header: isAr ? 'الاحتمالية %' : 'Probability %', key: 'probability' },
    { header: isAr ? 'القيمة' : 'Amount', key: 'opportunityAmount' },
    { header: isAr ? 'تاريخ الإغلاق المتوقع' : 'Expected Closing', key: 'expectedClosingDate' }
  ];

  const handleExportLeads = (format: 'excel' | 'pdf', forceAll?: boolean) => {
    const recs = getExportRecords(filteredLeads, forceAll ? new Set<string>() : selectedLeadIds);
    if (recs.length === 0) return;
    const rows = recs.map(r => ({
      leadNo: r.leadNo,
      leadName: r.leadName,
      companyName: r.companyName || '',
      phone: r.phone || '',
      email: r.email || '',
      source: leadSourceLabel(r.source),
      estimatedValue: format === 'pdf' ? formatCurrency(r.estimatedValue) : r.estimatedValue,
      status: isAr ? leadStatusLabel(r.status).ar : leadStatusLabel(r.status).en
    }));
    if (format === 'excel') {
      exportToExcel({
        fileName: 'CRM_Leads',
        sheetName: isAr ? 'العملاء المحتملون' : 'Leads',
        columns: leadExportCols,
        rows,
        isAr
      });
    } else {
      triggerPdfExport({
        title: isAr ? 'سجل العملاء المحتملين (CRM Leads)' : 'CRM Leads Report',
        subtitle: settings.address,
        columns: leadExportCols,
        rows,
        isAr,
        companyName: isAr ? settings.name : settings.nameEn || settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber
      });
    }
  };

  const handleExportOpps = (format: 'excel' | 'pdf', forceAll?: boolean) => {
    const recs = getExportRecords(filteredOpps, forceAll ? new Set<string>() : selectedOppIds);
    if (recs.length === 0) return;
    const rows = recs.map(r => ({
      opportunityNo: r.opportunityNo,
      title: r.title,
      partyName: r.partyName,
      stage: isAr ? oppStageMeta(r.stage).ar : oppStageMeta(r.stage).en,
      probability: `${r.probability}%`,
      opportunityAmount: format === 'pdf' ? formatCurrency(r.opportunityAmount) : r.opportunityAmount,
      expectedClosingDate: r.expectedClosingDate
    }));
    if (format === 'excel') {
      exportToExcel({
        fileName: 'CRM_Opportunities',
        sheetName: isAr ? 'الفرص البيعية' : 'Opportunities',
        columns: oppExportCols,
        rows,
        isAr
      });
    } else {
      triggerPdfExport({
        title: isAr ? 'خط أنابيب الفرص البيعية (Sales Pipeline)' : 'CRM Sales Opportunities',
        subtitle: settings.address,
        columns: oppExportCols,
        rows,
        isAr,
        companyName: isAr ? settings.name : settings.nameEn || settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber
      });
    }
  };

  const actExportCols = [
    { header: isAr ? 'الموضوع' : 'Subject', key: 'subject' },
    { header: isAr ? 'النوع' : 'Type', key: 'activityType' },
    { header: isAr ? 'الطرف المرتبط' : 'Related To', key: 'referenceName' },
    { header: isAr ? 'الموعد' : 'Scheduled Date', key: 'scheduledDate' },
    { header: isAr ? 'المسؤول' : 'Assigned To', key: 'assignedToName' },
    { header: isAr ? 'الحالة' : 'Status', key: 'status' }
  ];

  const campExportCols = [
    { header: isAr ? 'الكود' : 'Code', key: 'code' },
    { header: isAr ? 'اسم الحملة' : 'Campaign Name', key: 'name' },
    { header: isAr ? 'القناة' : 'Channel', key: 'channel' },
    { header: isAr ? 'تاريخ البداية' : 'Start Date', key: 'startDate' },
    { header: isAr ? 'الميزانية' : 'Budget', key: 'budget' },
    { header: isAr ? 'الإنفاق الفعلي' : 'Actual Cost', key: 'actualCost' },
    { header: isAr ? 'الإيراد المتوقع' : 'Expected Revenue', key: 'expectedRevenue' },
    { header: isAr ? 'الحالة' : 'Status', key: 'status' }
  ];

  const handleExportActivities = (format: 'excel' | 'pdf') => {
    const recs = getExportRecords(filteredActivities, selectedActIds);
    if (recs.length === 0) return;
    const rows = recs.map(r => ({
      subject: r.subject,
      activityType: actTypeLabel(r.activityType),
      referenceName: r.referenceName,
      scheduledDate: r.scheduledDate,
      assignedToName: r.assignedToName || '—',
      status: isAr ? actStatusMeta(r.status).ar : actStatusMeta(r.status).en
    }));
    if (format === 'excel') {
      exportToExcel({
        fileName: 'CRM_Activities',
        sheetName: isAr ? 'أنشطة المتابعة' : 'Activities',
        columns: actExportCols,
        rows,
        isAr
      });
    } else {
      triggerPdfExport({
        title: isAr ? 'سجل أنشطة المتابعة (CRM Activities)' : 'CRM Activities Report',
        subtitle: settings.address,
        columns: actExportCols,
        rows,
        isAr,
        companyName: isAr ? settings.name : settings.nameEn || settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber
      });
    }
  };

  const handleExportCampaigns = (format: 'excel' | 'pdf') => {
    const recs = getExportRecords(filteredCampaigns, selectedCampIds);
    if (recs.length === 0) return;
    const rows = recs.map(r => ({
      code: r.code,
      name: r.name,
      channel: r.channel,
      startDate: r.startDate,
      budget: format === 'pdf' ? formatCurrency(r.budget) : r.budget,
      actualCost: format === 'pdf' ? formatCurrency(r.actualCost) : r.actualCost,
      expectedRevenue: format === 'pdf' ? formatCurrency(r.expectedRevenue) : r.expectedRevenue,
      status:
        r.status === 'active'
          ? isAr ? 'نشطة' : 'Active'
          : r.status === 'completed'
          ? isAr ? 'مكتملة' : 'Completed'
          : r.status === 'planned'
          ? isAr ? 'مخططة' : 'Planned'
          : isAr ? 'ملغاة' : 'Cancelled'
    }));
    if (format === 'excel') {
      exportToExcel({
        fileName: 'CRM_Campaigns',
        sheetName: isAr ? 'الحملات التسويقية' : 'Campaigns',
        columns: campExportCols,
        rows,
        isAr
      });
    } else {
      triggerPdfExport({
        title: isAr ? 'تقرير الحملات التسويقية (CRM Campaigns)' : 'CRM Campaigns Report',
        subtitle: settings.address,
        columns: campExportCols,
        rows,
        isAr,
        companyName: isAr ? settings.name : settings.nameEn || settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber
      });
    }
  };

  // CRM Reports Filtered
  const reportLeads = useMemo(
    () => crmLeads.filter(l => isDateInRange(l.createdAt?.slice(0, 10), dateFrom, dateTo)),
    [crmLeads, dateFrom, dateTo]
  );
  const reportOpps = useMemo(
    () => crmOpportunities.filter(o => isDateInRange(o.expectedClosingDate || o.createdAt?.slice(0, 10), dateFrom, dateTo)),
    [crmOpportunities, dateFrom, dateTo]
  );

  const stagePipelineSummary = useMemo(() => {
    const stages: CrmOpportunityStage[] = ['qualification', 'proposal', 'negotiation', 'closed_won', 'closed_lost'];
    const totalAmt = reportOpps.reduce((s, o) => s + o.opportunityAmount, 0) || 1;
    return stages.map(stage => {
      const list = reportOpps.filter(o => o.stage === stage);
      const amount = list.reduce((s, o) => s + o.opportunityAmount, 0);
      return {
        stage,
        meta: oppStageMeta(stage),
        count: list.length,
        amount,
        share: Math.round((amount / totalAmt) * 100)
      };
    });
  }, [reportOpps, isAr]);

  const sourceBreakdown = useMemo(() => {
    const sources: CrmLeadSource[] = ['website', 'referral', 'social', 'cold_call', 'exhibition', 'campaign', 'other'];
    return sources
      .map(src => {
        const list = reportLeads.filter(l => l.source === src);
        const converted = list.filter(l => l.status === 'converted').length;
        const estVal = list.reduce((s, l) => s + l.estimatedValue, 0);
        return {
          src,
          label: leadSourceLabel(src),
          count: list.length,
          converted,
          estVal
        };
      })
      .filter(r => r.count > 0);
  }, [reportLeads, isAr]);

  return (
    <div className="space-y-6">
      {/* 1. TOP CRM KPI CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'العملاء المحتملون' : 'Total Leads'}</span>
            <Users className="w-4 h-4 text-indigo-500 shrink-0" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
            {kpis.totalLeads}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 tabular-nums">
            {kpis.convertedLeads} {isAr ? 'تم تحويلهم لعملاء' : 'converted'} · {kpis.activeLeadsCount}{' '}
            {isAr ? 'نشط' : 'active'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'الفرص المفتوحة' : 'Open Opportunities'}</span>
            <Target className="w-4 h-4 text-sky-500 shrink-0" />
          </div>
          <div className="text-2xl font-bold text-sky-600 dark:text-sky-400 font-mono tabular-nums">
            {kpis.openOppsCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 font-mono tabular-nums truncate">
            {formatCurrency(kpis.totalPipelineValue)}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'القيمة المرجحة للفرص' : 'Weighted Pipeline'}</span>
            <TrendingUp className="w-4 h-4 text-amber-500 shrink-0" />
          </div>
          <div className="text-lg sm:text-xl font-bold text-amber-600 dark:text-amber-400 font-mono tabular-nums truncate">
            {formatCurrency(kpis.weightedValue)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {isAr ? 'بحسب احتمالية الإغلاق لكل فرصة' : 'Probability-weighted value'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'الصفقات المغلقة بنجاح' : 'Closed Won Deals'}</span>
            <Award className="w-4 h-4 text-emerald-500 shrink-0" />
          </div>
          <div className="text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums truncate">
            {formatCurrency(kpis.closedWonValue)}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            {kpis.closedWonCount} {isAr ? 'فرصة رابحة' : 'won deals'}
          </div>
        </div>
      </div>

      {notice && (
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
          <button type="button" onClick={() => setNotice(null)} className="text-emerald-600 hover:opacity-75">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 2. SUB-TABS BAR */}
      <ModuleSubTabsBar
        activeId={activeSubTab}
        onSelect={setActiveSubTab}
        items={[
          { id: 'leads' as const, label: isAr ? 'العملاء المحتملون' : 'Leads', icon: Users, count: crmLeads.length },
          { id: 'opportunities' as const, label: isAr ? 'الفرص البيعية' : 'Opportunities', icon: Target, count: crmOpportunities.length },
          { id: 'activities' as const, label: isAr ? 'الأنشطة والمتابعات' : 'Activities', icon: CalendarClock, count: crmActivities.length },
          { id: 'campaigns' as const, label: isAr ? 'الحملات التسويقية' : 'Campaigns', icon: Megaphone, count: crmCampaigns.length },
          ...(canViewCrmReports
            ? [{ id: 'reports' as const, label: isAr ? 'تقارير علاقات العملاء' : 'CRM Reports', icon: BarChart3 }]
            : []),
          ...(canAccessCrmSettings
            ? [{ id: 'settings' as const, label: isAr ? 'الإعدادات' : 'Settings', icon: Settings }]
            : [])
        ]}
        actions={
          (activeSubTab === 'leads' || activeSubTab === 'opportunities' || activeSubTab === 'activities' || activeSubTab === 'campaigns') ? (
            <>
              {activeSubTab === 'leads' && (
                <button
                  type="button"
                  onClick={openAddLead}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'عميل محتمل جديد' : 'New Lead'}</span>
                </button>
              )}
              {activeSubTab === 'opportunities' && (
                <button
                  type="button"
                  onClick={openAddOpp}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'فرصة بيعية جديدة' : 'New Opportunity'}</span>
                </button>
              )}
              {activeSubTab === 'activities' && (
                <button
                  type="button"
                  onClick={openAddActivity}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'جدولة نشاط متابعة' : 'Log Activity'}</span>
                </button>
              )}
              {activeSubTab === 'campaigns' && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openBroadcastModal({ audience: 'clients', channel: 'whatsapp' })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isAr ? 'بث رسائل جماعي (واتساب / إيميل / SMS)' : 'Bulk Broadcast'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={openAddCampaign}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAr ? 'حملة تسويقية جديدة' : 'New Campaign'}</span>
                  </button>
                </div>
              )}
            </>
          ) : undefined
        }
      />

      {/* 3. SUB-TAB CONTENT */}
      {activeSubTab === 'leads' && (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="relative flex-1 min-w-[220px]">
              <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={isAr ? 'بحث باسم العميل المحتمل، الشركة، الهاتف...' : 'Search leads by name, organization, phone...'}
                className={`w-full py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500 ${
                  isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
                }`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={leadStatusFilter}
                onChange={e => setLeadStatusFilter(e.target.value as 'all' | CrmLeadStatus)}
                className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
              >
                <option value="all">{isAr ? 'جميع الحالات' : 'All Statuses'}</option>
                <option value="lead">{isAr ? 'جديد' : 'New Lead'}</option>
                <option value="open">{isAr ? 'قيد المتابعة' : 'Open'}</option>
                <option value="replied">{isAr ? 'تم الرد' : 'Replied'}</option>
                <option value="interested">{isAr ? 'مهتم' : 'Interested'}</option>
                <option value="converted">{isAr ? 'تم التحويل' : 'Converted'}</option>
                <option value="do_not_contact">{isAr ? 'عدم التواصل' : 'Do Not Contact'}</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  openBroadcastModal({
                    audience: 'leads',
                    channel: 'whatsapp',
                    preselectedUids:
                      selectedLeadIds.size > 0
                        ? Array.from(selectedLeadIds).map(id => `lead:${id}`)
                        : undefined
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {selectedLeadIds.size > 0
                    ? isAr
                      ? `مراسلة المحددين (${selectedLeadIds.size})`
                      : `Message Selected (${selectedLeadIds.size})`
                    : isAr
                    ? 'حملة رسائل للعملاء المحتملين'
                    : 'Broadcast to Leads'}
                </span>
              </button>
            </div>
          </div>

          <SelectionExportBar
            selectedCount={selectedLeadIds.size}
            totalCount={filteredLeads.length}
            onToggleSelectAll={() =>
              setSelectedLeadIds(
                filteredLeads.length > 0 && selectedLeadIds.size === filteredLeads.length
                  ? new Set()
                  : new Set(filteredLeads.map(l => l.id))
              )
            }
            onClearSelection={() => setSelectedLeadIds(new Set())}
            onExportExcel={() => handleExportLeads('excel')}
            onExportPdf={() => handleExportLeads('pdf')}
            onDeleteSelected={() => {
              selectedLeadIds.forEach(id => deleteCrmLead(id));
              setSelectedLeadIds(new Set());
            }}
            onDeleteAll={() => {
              filteredLeads.forEach(l => deleteCrmLead(l.id));
              setSelectedLeadIds(new Set());
            }}
            isAr={isAr}
          />

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="p-3 w-8">
                      <input
                        type="checkbox"
                        checked={filteredLeads.length > 0 && selectedLeadIds.size === filteredLeads.length}
                        onChange={e =>
                          setSelectedLeadIds(
                            e.target.checked ? new Set(filteredLeads.map(l => l.id)) : new Set()
                          )
                        }
                        className="rounded border-slate-300 dark:border-slate-600"
                      />
                    </th>
                    <th className="p-3 font-semibold">{isAr ? 'العميل المحتمل' : 'Lead'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'التواصل' : 'Contact'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'المصدر والحملة' : 'Source'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'المسؤول' : 'Assigned To'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'القيمة المتوقعة' : 'Est. Value'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredLeads.map(lead => {
                    const st = leadStatusLabel(lead.status);
                    return (
                      <tr
                        key={lead.id}
                        onClick={() => openEditLead(lead)}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 cursor-pointer"
                      >
                        <td className="p-3" onClick={e => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedLeadIds.has(lead.id)}
                            onChange={e => {
                              const next = new Set(selectedLeadIds);
                              if (e.target.checked) next.add(lead.id);
                              else next.delete(lead.id);
                              setSelectedLeadIds(next);
                            }}
                            className="rounded border-slate-300 dark:border-slate-600"
                          />
                        </td>
                        <td className="p-3">
                          <div className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400">
                            {lead.leadNo}
                          </div>
                          <div className="font-bold text-slate-900 dark:text-white">{lead.leadName}</div>
                          {lead.companyName && (
                            <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                              <Building2 className="w-3 h-3 shrink-0" />
                              <span>{lead.companyName}</span>
                            </div>
                          )}
                        </td>
                        <td className="p-3 space-y-0.5">
                          {lead.phone && (
                            <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300 font-mono">
                              <Phone className="w-3 h-3 text-slate-400" />
                              <span>{lead.phone}</span>
                            </div>
                          )}
                          {lead.email && (
                            <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 text-[11px]">
                              <Mail className="w-3 h-3 text-slate-400" />
                              <span>{lead.email}</span>
                            </div>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="text-slate-700 dark:text-slate-200 font-medium">
                            {leadSourceLabel(lead.source)}
                          </div>
                          {lead.campaignName && (
                            <div className="text-[11px] text-slate-400 truncate max-w-[160px]">
                              {lead.campaignName}
                            </div>
                          )}
                        </td>
                        <td className="p-3 text-slate-600 dark:text-slate-300">
                          {lead.assignedToName || '—'}
                        </td>
                        <td className="p-3 font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                          {formatCurrency(lead.estimatedValue)}
                        </td>
                        <td className="p-3">
                          <span className={`font-semibold whitespace-nowrap ${st.cls}`}>
                            {isAr ? st.ar : st.en}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredLeads.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400">
                        {isAr ? 'لا يوجد عملاء محتملون مطابقون للبحث.' : 'No leads match your filters.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'opportunities' && (
        <div className="space-y-4">
          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="relative flex-1 min-w-[220px]">
              <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={isAr ? 'بحث بعنوان الفرصة، العميل، الرقم...' : 'Search opportunities...'}
                className={`w-full py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500 ${
                  isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
                }`}
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={oppStageFilter}
                onChange={e => setOppStageFilter(e.target.value as 'all' | CrmOpportunityStage)}
                className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
              >
                <option value="all">{isAr ? 'جميع المراحل' : 'All Stages'}</option>
                <option value="qualification">{isAr ? 'تأهيل' : 'Qualification'}</option>
                <option value="proposal">{isAr ? 'عرض سعر' : 'Proposal'}</option>
                <option value="negotiation">{isAr ? 'تفاوض' : 'Negotiation'}</option>
                <option value="closed_won">{isAr ? 'مغلقة (ربح)' : 'Closed Won'}</option>
                <option value="closed_lost">{isAr ? 'مغلقة (خسارة)' : 'Closed Lost'}</option>
              </select>

              <div className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setOppViewMode('table')}
                  className={`p-1.5 rounded-md ${
                    oppViewMode === 'table'
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-xs'
                      : 'text-slate-500'
                  }`}
                  title={isAr ? 'عرض جدول' : 'Table View'}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOppViewMode('pipeline')}
                  className={`p-1.5 rounded-md ${
                    oppViewMode === 'pipeline'
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-xs'
                      : 'text-slate-500'
                  }`}
                  title={isAr ? 'عرض مراحل Pipeline' : 'Pipeline Board'}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <SelectionExportBar
            selectedCount={selectedOppIds.size}
            totalCount={filteredOpps.length}
            onToggleSelectAll={() =>
              setSelectedOppIds(
                filteredOpps.length > 0 && selectedOppIds.size === filteredOpps.length
                  ? new Set()
                  : new Set(filteredOpps.map(o => o.id))
              )
            }
            onClearSelection={() => setSelectedOppIds(new Set())}
            onExportExcel={() => handleExportOpps('excel')}
            onExportPdf={() => handleExportOpps('pdf')}
            onDeleteSelected={() => {
              selectedOppIds.forEach(id => deleteCrmOpportunity(id));
              setSelectedOppIds(new Set());
            }}
            onDeleteAll={() => {
              filteredOpps.forEach(o => deleteCrmOpportunity(o.id));
              setSelectedOppIds(new Set());
            }}
            isAr={isAr}
          />

          {oppViewMode === 'table' ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="p-3 w-8">
                        <input
                          type="checkbox"
                          checked={filteredOpps.length > 0 && selectedOppIds.size === filteredOpps.length}
                          onChange={e =>
                            setSelectedOppIds(
                              e.target.checked ? new Set(filteredOpps.map(o => o.id)) : new Set()
                            )
                          }
                          className="rounded border-slate-300 dark:border-slate-600"
                        />
                      </th>
                      <th className="p-3 font-semibold">{isAr ? 'الفرصة البيعية' : 'Opportunity'}</th>
                      <th className="p-3 font-semibold">{isAr ? 'العميل / الطرف' : 'Party'}</th>
                      <th className="p-3 font-semibold">{isAr ? 'المرحلة' : 'Stage'}</th>
                      <th className="p-3 font-semibold">{isAr ? 'الاحتمالية' : 'Prob.'}</th>
                      <th className="p-3 font-semibold">{isAr ? 'القيمة' : 'Value'}</th>
                      <th className="p-3 font-semibold">{isAr ? 'الإغلاق المتوقع' : 'Closing Date'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredOpps.map(opp => {
                      const st = oppStageMeta(opp.stage);
                      return (
                        <tr
                          key={opp.id}
                          onClick={() => openEditOpp(opp)}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 cursor-pointer"
                        >
                          <td className="p-3" onClick={e => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={selectedOppIds.has(opp.id)}
                              onChange={e => {
                                const next = new Set(selectedOppIds);
                                if (e.target.checked) next.add(opp.id);
                                else next.delete(opp.id);
                                setSelectedOppIds(next);
                              }}
                              className="rounded border-slate-300 dark:border-slate-600"
                            />
                          </td>
                          <td className="p-3">
                            <div className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400">
                              {opp.opportunityNo}
                            </div>
                            <div className="font-bold text-slate-900 dark:text-white">{opp.title}</div>
                            {opp.nextStep && (
                              <div className="text-[11px] text-slate-400 truncate max-w-[240px]">
                                {opp.nextStep}
                              </div>
                            )}
                          </td>
                          <td className="p-3">
                            <div className="font-semibold text-slate-800 dark:text-slate-200">{opp.partyName}</div>
                            <div className="text-[10px] text-slate-400">
                              {opp.opportunityFrom === 'client'
                                ? isAr ? 'عميل حالي' : 'Customer'
                                : isAr ? 'عميل محتمل' : 'Lead'}
                              {opp.ownerName ? ` · ${opp.ownerName}` : ''}
                            </div>
                          </td>
                          <td className="p-3">
                            <span className={`font-semibold whitespace-nowrap ${st.cls}`}>
                              {isAr ? st.ar : st.en}
                            </span>
                          </td>
                          <td className="p-3 font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                            {opp.probability}%
                          </td>
                          <td className="p-3 font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                            {formatCurrency(opp.opportunityAmount)}
                          </td>
                          <td className="p-3 font-mono tabular-nums text-slate-500">
                            {opp.expectedClosingDate}
                          </td>
                        </tr>
                      );
                    })}
                    {filteredOpps.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-400">
                          {isAr ? 'لا توجد فرص بيعية حالياً.' : 'No opportunities found.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* ERPNext-style Stage Pipeline Kanban View */
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
              {(['qualification', 'proposal', 'negotiation', 'closed_won', 'closed_lost'] as CrmOpportunityStage[]).map(
                stage => {
                  const meta = oppStageMeta(stage);
                  const colOpps = filteredOpps.filter(o => o.stage === stage);
                  const colTotal = colOpps.reduce((s, o) => s + o.opportunityAmount, 0);
                  return (
                    <div
                      key={stage}
                      className="bg-slate-100/70 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col gap-2.5"
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                        <span className={`text-xs font-bold ${meta.cls}`}>
                          {isAr ? meta.ar : meta.en}
                        </span>
                        <span className="font-mono tabular-nums text-[11px] font-bold text-slate-500">
                          {colOpps.length}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-500">
                        {formatCurrency(colTotal)}
                      </div>

                      <div className="space-y-2 flex-1">
                        {colOpps.map(opp => (
                          <div
                            key={opp.id}
                            onClick={() => openEditOpp(opp)}
                            className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 rounded-lg space-y-1.5 cursor-pointer transition-colors"
                          >
                            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="checkbox"
                                  checked={selectedOppIds.has(opp.id)}
                                  onClick={e => e.stopPropagation()}
                                  onChange={e => {
                                    const next = new Set(selectedOppIds);
                                    if (e.target.checked) next.add(opp.id);
                                    else next.delete(opp.id);
                                    setSelectedOppIds(next);
                                  }}
                                  className="rounded border-slate-300 dark:border-slate-600"
                                />
                                <span>{opp.opportunityNo}</span>
                              </div>
                              <span>{opp.probability}%</span>
                            </div>
                            <div className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2">
                              {opp.title}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">{opp.partyName}</div>
                            <div className="text-xs font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400 pt-1">
                              {formatCurrency(opp.opportunityAmount)}
                            </div>
                            <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800 text-[10px]">
                              <span className="text-slate-400 font-mono">{opp.expectedClosingDate}</span>
                            </div>
                          </div>
                        ))}
                        {colOpps.length === 0 && (
                          <div className="py-6 text-center text-[11px] text-slate-400">
                            {isAr ? 'لا توجد فرص' : 'Empty'}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          )}
        </div>
      )}

      {activeSubTab === 'activities' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="relative flex-1 min-w-[220px]">
              <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={isAr ? 'بحث في موضوع المتابعة أو العميل...' : 'Search activities...'}
                className={`w-full py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500 ${
                  isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
                }`}
              />
            </div>

            <select
              value={actStatusFilter}
              onChange={e => setActStatusFilter(e.target.value as 'all' | CrmActivityStatus)}
              className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
            >
              <option value="all">{isAr ? 'جميع الحالات' : 'All Statuses'}</option>
              <option value="scheduled">{isAr ? 'مجدول' : 'Scheduled'}</option>
              <option value="completed">{isAr ? 'مكتمل' : 'Completed'}</option>
              <option value="missed">{isAr ? 'فائت' : 'Missed'}</option>
            </select>
          </div>

          <SelectionExportBar
            selectedCount={selectedActIds.size}
            totalCount={filteredActivities.length}
            onToggleSelectAll={() =>
              setSelectedActIds(
                filteredActivities.length > 0 && selectedActIds.size === filteredActivities.length
                  ? new Set()
                  : new Set(filteredActivities.map(a => a.id))
              )
            }
            onClearSelection={() => setSelectedActIds(new Set())}
            onExportExcel={() => handleExportActivities('excel')}
            onExportPdf={() => handleExportActivities('pdf')}
            onDeleteSelected={() => {
              selectedActIds.forEach(id => deleteCrmActivity(id));
              setSelectedActIds(new Set());
            }}
            onDeleteAll={() => {
              filteredActivities.forEach(a => deleteCrmActivity(a.id));
              setSelectedActIds(new Set());
            }}
            isAr={isAr}
          />

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="p-3 w-8">
                      <input
                        type="checkbox"
                        checked={filteredActivities.length > 0 && selectedActIds.size === filteredActivities.length}
                        onChange={e =>
                          setSelectedActIds(
                            e.target.checked ? new Set(filteredActivities.map(a => a.id)) : new Set()
                          )
                        }
                        className="rounded border-slate-300 dark:border-slate-600"
                      />
                    </th>
                    <th className="p-3 font-semibold">{isAr ? 'الموضوع' : 'Subject'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'النوع' : 'Type'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'مرتبط بـ' : 'Related To'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'الموعد' : 'Scheduled Date'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'المسؤول' : 'Assigned To'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredActivities.map(act => {
                    const st = actStatusMeta(act.status);
                    return (
                      <tr
                        key={act.id}
                        onClick={() => openEditActivity(act)}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 cursor-pointer"
                      >
                        <td className="p-3" onClick={e => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedActIds.has(act.id)}
                            onChange={e => {
                              const next = new Set(selectedActIds);
                              if (e.target.checked) next.add(act.id);
                              else next.delete(act.id);
                              setSelectedActIds(next);
                            }}
                            className="rounded border-slate-300 dark:border-slate-600"
                          />
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-slate-900 dark:text-white">{act.subject}</div>
                          {act.summary && (
                            <div className="text-[11px] text-slate-500 line-clamp-1">{act.summary}</div>
                          )}
                        </td>
                        <td className="p-3 text-slate-700 dark:text-slate-300">{actTypeLabel(act.activityType)}</td>
                        <td className="p-3">
                          <div className="font-medium text-slate-800 dark:text-slate-200">{act.referenceName}</div>
                          <div className="text-[10px] text-slate-400">
                            {act.referenceType === 'lead'
                              ? isAr ? 'عميل محتمل' : 'Lead'
                              : act.referenceType === 'opportunity'
                              ? isAr ? 'فرصة بيعية' : 'Opportunity'
                              : isAr ? 'عميل' : 'Customer'}
                          </div>
                        </td>
                        <td className="p-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {act.scheduledDate}
                        </td>
                        <td className="p-3 text-slate-600 dark:text-slate-300">{act.assignedToName || '—'}</td>
                        <td className="p-3">
                          <span className={`font-semibold whitespace-nowrap ${st.cls}`}>
                            {isAr ? st.ar : st.en}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredActivities.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400">
                        {isAr ? 'لا توجد أنشطة متابعة مجدولة.' : 'No activities found.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'campaigns' && (
        <div className="space-y-4">
          <SelectionExportBar
            selectedCount={selectedCampIds.size}
            totalCount={filteredCampaigns.length}
            onToggleSelectAll={() =>
              setSelectedCampIds(
                filteredCampaigns.length > 0 && selectedCampIds.size === filteredCampaigns.length
                  ? new Set()
                  : new Set(filteredCampaigns.map(c => c.id))
              )
            }
            onClearSelection={() => setSelectedCampIds(new Set())}
            onExportExcel={() => handleExportCampaigns('excel')}
            onExportPdf={() => handleExportCampaigns('pdf')}
            onDeleteSelected={() => {
              selectedCampIds.forEach(id => deleteCrmCampaign(id));
              setSelectedCampIds(new Set());
            }}
            onDeleteAll={() => {
              filteredCampaigns.forEach(c => deleteCrmCampaign(c.id));
              setSelectedCampIds(new Set());
            }}
            isAr={isAr}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCampaigns.map(camp => {
              const leadsCount = crmLeads.filter(l => l.campaignId === camp.id).length;
              const budgetUsedPct = camp.budget > 0 ? Math.min(100, Math.round((camp.actualCost / camp.budget) * 100)) : 0;
              const roiPct =
                camp.actualCost > 0
                  ? Math.round(((camp.expectedRevenue - camp.actualCost) / camp.actualCost) * 100)
                  : 0;
              return (
                <div
                  key={camp.id}
                  onClick={() => openEditCampaign(camp)}
                  className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 rounded-xl space-y-3 cursor-pointer transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400">{camp.code}</div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">{camp.name}</h4>
                      <div className="text-xs text-slate-500 mt-0.5">{camp.channel}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={selectedCampIds.has(camp.id)}
                      onClick={e => e.stopPropagation()}
                      onChange={e => {
                        const next = new Set(selectedCampIds);
                        if (e.target.checked) next.add(camp.id);
                        else next.delete(camp.id);
                        setSelectedCampIds(next);
                      }}
                      className="rounded border-slate-300 dark:border-slate-600 shrink-0 mt-0.5"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <div className="text-[11px] text-slate-400">{isAr ? 'الميزانية' : 'Budget'}</div>
                      <div className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                        {formatCurrency(camp.budget)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">{isAr ? 'الإنفاق الفعلي' : 'Actual Cost'}</div>
                      <div className="font-mono font-bold tabular-nums text-amber-600 dark:text-amber-400">
                        {formatCurrency(camp.actualCost)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">{isAr ? 'الإيراد المتوقع' : 'Exp. Revenue'}</div>
                      <div className="font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(camp.expectedRevenue)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">{isAr ? 'العملاء المحتملون' : 'Leads'}</div>
                      <div className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                        {leadsCount} · ROI {roiPct}%
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                      <span>{isAr ? 'استهلاك الميزانية' : 'Budget Utilization'}</span>
                      <span>{budgetUsedPct}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full"
                        style={{ width: `${budgetUsedPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono pt-1">
                    <span>
                      {camp.startDate} {camp.endDate ? `→ ${camp.endDate}` : ''}
                    </span>
                    <span
                      className={`font-sans font-semibold ${
                        camp.status === 'active'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : camp.status === 'completed'
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : 'text-slate-500'
                      }`}
                    >
                      {camp.status === 'active'
                        ? isAr ? 'نشطة' : 'Active'
                        : camp.status === 'completed'
                        ? isAr ? 'مكتملة' : 'Completed'
                        : camp.status === 'planned'
                        ? isAr ? 'مخططة' : 'Planned'
                        : isAr ? 'ملغاة' : 'Cancelled'}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                        {camp.targetAudience === 'suppliers'
                          ? isAr ? 'الجمهور: الموردون' : 'Suppliers'
                          : camp.targetAudience === 'employees'
                          ? isAr ? 'الجمهور: الموظفون' : 'Employees'
                          : camp.targetAudience === 'leads'
                          ? isAr ? 'الجمهور: المحتملون' : 'Leads'
                          : camp.targetAudience === 'all'
                          ? isAr ? 'الجمهور: الجميع' : 'All Contacts'
                          : isAr ? 'الجمهور: العملاء' : 'Clients'}
                      </span>
                      {(camp.totalSentCount || 0) > 0 && (
                        <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold font-mono">
                          {isAr ? `أُرسلت: ${camp.totalSentCount}` : `Sent: ${camp.totalSentCount}`}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            {filteredCampaigns.length === 0 && (
              <div className="col-span-full p-8 text-center text-xs text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                {isAr ? 'لا توجد حملات تسويقية مسجلة.' : 'No campaigns found.'}
              </div>
            )}
          </div>
        </div>
      )}

      {activeSubTab === 'reports' && canViewCrmReports && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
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

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleExportOpps('excel', true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold whitespace-nowrap"
              >
                <span>{isAr ? 'تصدير Excel' : 'Export Excel'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{isAr ? 'طباعة التقرير' : 'Print Report'}</span>
              </button>
            </div>
          </div>

          <div id="printable-report" className="space-y-5">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {isAr ? 'قمع مراحل المبيعات وتحليل خط الأنابيب (Sales Funnel)' : 'Sales Pipeline & Funnel Breakdown'}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {formatReportPeriodLabel(dateFrom, dateTo, isAr)}
                  </p>
                </div>
                <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {reportOpps.length} {isAr ? 'فرصة' : 'opportunities'}
                </span>
              </div>

              <div className="space-y-3">
                {stagePipelineSummary.map(row => (
                  <div key={row.stage} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className={`font-semibold ${row.meta.cls}`}>
                        {isAr ? row.meta.ar : row.meta.en} ({row.count})
                      </span>
                      <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                        {formatCurrency(row.amount)} · {row.share}%
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          row.stage === 'closed_won'
                            ? 'bg-emerald-500'
                            : row.stage === 'closed_lost'
                            ? 'bg-rose-500'
                            : row.stage === 'negotiation'
                            ? 'bg-amber-500'
                            : 'bg-indigo-600'
                        }`}
                        style={{ width: `${Math.max(row.share, row.count > 0 ? 4 : 0)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
                {isAr ? 'أداء مصادر العملاء المحتملين ومعدل التحويل' : 'Lead Sources & Conversion Performance'}
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <tr>
                      <th className="p-3 font-semibold">{isAr ? 'المصدر' : 'Lead Source'}</th>
                      <th className="p-3 font-semibold">{isAr ? 'عدد العملاء المحتملين' : 'Leads Count'}</th>
                      <th className="p-3 font-semibold">{isAr ? 'تم تحويلهم لعملاء' : 'Converted'}</th>
                      <th className="p-3 font-semibold">{isAr ? 'نسبة التحويل' : 'Conversion %'}</th>
                      <th className="p-3 font-semibold">{isAr ? 'القيمة التقديرية' : 'Estimated Value'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {sourceBreakdown.map(row => (
                      <tr key={row.src}>
                        <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">{row.label}</td>
                        <td className="p-3 font-mono tabular-nums">{row.count}</td>
                        <td className="p-3 font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                          {row.converted}
                        </td>
                        <td className="p-3 font-mono tabular-nums">
                          {row.count > 0 ? Math.round((row.converted / row.count) * 100) : 0}%
                        </td>
                        <td className="p-3 font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                          {formatCurrency(row.estVal)}
                        </td>
                      </tr>
                    ))}
                    {sourceBreakdown.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-6 text-center text-slate-400">
                          {isAr ? 'لا توجد بيانات مصادر خلال الفترة المحددة.' : 'No source data for selected period.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'settings' && canAccessCrmSettings && (
        <ModuleSettingsPanel moduleKey="crm" />
      )}

      {/* LEAD MODAL */}
      {isLeadModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingLead ? (isAr ? 'تعديل العميل المحتمل' : 'Edit Lead') : isAr ? 'إضافة عميل محتمل جديد' : 'New Lead'}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingLead && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const target = editingLead;
                        setIsLeadModalOpen(false);
                        handleConvertLeadToOpp(target);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 hover:bg-sky-100 text-xs font-semibold"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                      <span>{isAr ? 'تحويل لفرصة' : 'To Opportunity'}</span>
                    </button>
                    {editingLead.status !== 'converted' && (
                      <button
                        type="button"
                        onClick={() => {
                          const target = editingLead;
                          setIsLeadModalOpen(false);
                          handleConvertLeadToCustomer(target);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 text-xs font-semibold"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تحويل لعميل' : 'To Customer'}</span>
                      </button>
                    )}
                  </>
                )}
                {editingLead && (
                  <SendActionMenu
                    docType="crm_lead"
                    getPayload={() => ({
                      docData: editingLead as unknown as Record<string, unknown>,
                      referenceId: editingLead.id,
                      referenceName: editingLead.leadNo || editingLead.leadName,
                      defaultPhone: leadForm.phone || editingLead.phone || '',
                      defaultEmail: leadForm.email || editingLead.email || '',
                      defaultRecipientName: leadForm.leadName || editingLead.leadName
                    })}
                  />
                )}
                {editingLead && (
                  confirmDeleteLead ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteCrmLead(editingLead.id);
                          setIsLeadModalOpen(false);
                          flashNotice(isAr ? 'تم حذف العميل المحتمل' : 'Lead deleted');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteLead(false)}
                        className="px-2 py-1.5 text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg"
                      >
                        {isAr ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteLead(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button type="button" onClick={() => setIsLeadModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveLead} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3">
                <div className="hidden">
                  <label className="block font-semibold mb-1">{isAr ? 'رقم المرجع' : 'Lead No'}</label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={leadForm.leadNo}
                    title={isAr ? 'رقم المرجع ثابت ولا يمكن تعديله' : 'Lead number is fixed and cannot be modified'}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 font-mono cursor-not-allowed select-all"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'اسم العميل المحتمل *' : 'Lead Name *'}</label>
                  <input
                    type="text"
                    required
                    value={leadForm.leadName}
                    onChange={e => setLeadForm({ ...leadForm, leadName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'اسم الشركة / الجهة' : 'Organization'}</label>
                  <input
                    type="text"
                    value={leadForm.companyName}
                    onChange={e => setLeadForm({ ...leadForm, companyName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الهاتف' : 'Phone'}</label>
                  <input
                    type="text"
                    value={leadForm.phone}
                    onChange={e => setLeadForm({ ...leadForm, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'البريد الإلكتروني' : 'Email'}</label>
                  <input
                    type="email"
                    value={leadForm.email}
                    onChange={e => setLeadForm({ ...leadForm, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'القيمة التقديرية' : 'Estimated Value'}</label>
                  <NumericInput
                    min={0}
                    value={leadForm.estimatedValue}
                    onChange={val => setLeadForm({ ...leadForm, estimatedValue: val })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'المصدر' : 'Source'}</label>
                  <select
                    value={leadForm.source}
                    onChange={e => setLeadForm({ ...leadForm, source: e.target.value as CrmLeadSource })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="website">{isAr ? 'الموقع الإلكتروني' : 'Website'}</option>
                    <option value="referral">{isAr ? 'توصية / إحالة' : 'Referral'}</option>
                    <option value="social">{isAr ? 'تواصل اجتماعي' : 'Social Media'}</option>
                    <option value="cold_call">{isAr ? 'اتصال مباشر' : 'Cold Call'}</option>
                    <option value="exhibition">{isAr ? 'معرض / فعالية' : 'Exhibition'}</option>
                    <option value="campaign">{isAr ? 'حملة تسويقية' : 'Campaign'}</option>
                    <option value="other">{isAr ? 'أخرى' : 'Other'}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الحملة المرتبطة' : 'Campaign'}</label>
                  <SelectOrAdd
                    entityType="crm_campaign"
                    value={leadForm.campaignId}
                    placeholder={isAr ? 'بدون حملة' : 'None'}
                    onChange={val => setLeadForm(prev => ({ ...prev, campaignId: val }))}
                    options={crmCampaigns.map(c => ({ value: c.id, label: c.name, sublabel: c.code }))}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الحالة' : 'Status'}</label>
                  <select
                    value={leadForm.status}
                    onChange={e => setLeadForm({ ...leadForm, status: e.target.value as CrmLeadStatus })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="lead">{isAr ? 'جديد' : 'New Lead'}</option>
                    <option value="open">{isAr ? 'قيد المتابعة' : 'Open'}</option>
                    <option value="replied">{isAr ? 'تم الرد' : 'Replied'}</option>
                    <option value="interested">{isAr ? 'مهتم' : 'Interested'}</option>
                    <option value="converted">{isAr ? 'تم التحويل' : 'Converted'}</option>
                    <option value="do_not_contact">{isAr ? 'عدم التواصل' : 'Do Not Contact'}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الموظف المسؤول' : 'Lead Owner'}</label>
                  <SelectOrAdd
                    entityType="employee"
                    value={leadForm.assignedToId}
                    placeholder={isAr ? 'غير محدد' : 'Unassigned'}
                    onChange={val => setLeadForm(prev => ({ ...prev, assignedToId: val }))}
                    options={employees.map(emp => ({ value: emp.id, label: emp.name }))}
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">{isAr ? 'ملاحظات' : 'Notes'}</label>
                <textarea
                  rows={2}
                  value={leadForm.notes}
                  onChange={e => setLeadForm({ ...leadForm, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <AttachmentsField
                attachments={leadForm.attachments}
                onChange={attachments => setLeadForm({ ...leadForm, attachments })}
              />

              {leadSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{leadSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsLeadModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                >
                  {isAr ? 'حفظ' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OPPORTUNITY MODAL */}
      {isOppModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingOpp ? (isAr ? 'تعديل الفرصة البيعية' : 'Edit Opportunity') : isAr ? 'إنشاء فرصة بيعية جديدة' : 'New Opportunity'}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingOpp && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsOppModalOpen(false);
                      setActiveTab('selling');
                      setSellingSubTab('quotes');
                      openInvoiceModal('quote');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 text-xs font-semibold"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إنشاء عرض سعر' : 'Create Quote'}</span>
                  </button>
                )}
                {editingOpp && (
                  confirmDeleteOpp ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteCrmOpportunity(editingOpp.id);
                          setIsOppModalOpen(false);
                          flashNotice(isAr ? 'تم حذف الفرصة البيعية' : 'Opportunity deleted');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteOpp(false)}
                        className="px-2 py-1.5 text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg"
                      >
                        {isAr ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOpp(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button type="button" onClick={() => setIsOppModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveOpp} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3">
                <div className="hidden">
                  <label className="block font-semibold mb-1">{isAr ? 'رقم الفرصة' : 'Opportunity No'}</label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={oppForm.opportunityNo}
                    title={isAr ? 'رقم الفرصة ثابت ولا يمكن تعديله' : 'Opportunity number is fixed and cannot be modified'}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 font-mono cursor-not-allowed select-all"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'عنوان الفرصة *' : 'Title *'}</label>
                  <input
                    type="text"
                    required
                    value={oppForm.title}
                    onChange={e => setOppForm({ ...oppForm, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'مصدر الطرف' : 'Opportunity From'}</label>
                  <select
                    value={oppForm.opportunityFrom}
                    onChange={e => {
                      const fromType = e.target.value as 'lead' | 'client';
                      const firstLead = crmLeads[0];
                      const firstClient = clients[0];
                      setOppForm({
                        ...oppForm,
                        opportunityFrom: fromType,
                        partyId: fromType === 'lead' ? firstLead?.id || '' : firstClient?.id || '',
                        partyName:
                          fromType === 'lead'
                            ? firstLead?.companyName || firstLead?.leadName || ''
                            : firstClient?.name || ''
                      });
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="lead">{isAr ? 'عميل محتمل (Lead)' : 'Lead'}</option>
                    <option value="client">{isAr ? 'عميل حالي (Customer)' : 'Customer'}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الطرف / العميل' : 'Party'}</label>
                  {oppForm.opportunityFrom === 'lead' ? (
                    <SelectOrAdd
                      entityType="crm_lead"
                      value={oppForm.partyId}
                      placeholder={isAr ? '-- اختر عميل محتمل --' : '-- Select Lead --'}
                      onChange={id => {
                        const l = crmLeads.find(x => x.id === id);
                        setOppForm(prev => ({
                          ...prev,
                          partyId: id,
                          partyName: l?.companyName || l?.leadName || prev.partyName
                        }));
                      }}
                      onCreated={l => {
                        setOppForm(prev => ({
                          ...prev,
                          partyName: l.companyName || l.leadName
                        }));
                      }}
                      options={crmLeads.map(l => ({
                        value: l.id,
                        label: `${l.leadName}${l.companyName ? ` (${l.companyName})` : ''}`
                      }))}
                    />
                  ) : (
                    <PartySearchSelect
                      type="client"
                      selectedId={oppForm.partyId}
                      selectedName={oppForm.partyName}
                      placeholder={isAr ? '-- اختر عميل --' : '-- Select Customer --'}
                      onSelect={party =>
                        setOppForm(prev => ({
                          ...prev,
                          partyId: party.id,
                          partyName: party.name || prev.partyName
                        }))
                      }
                    />
                  )}
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'المرحلة' : 'Sales Stage'}</label>
                  <select
                    value={oppForm.stage}
                    onChange={e => {
                      const nextStage = e.target.value as CrmOpportunityStage;
                      setOppForm({
                        ...oppForm,
                        stage: nextStage,
                        probability: oppStageMeta(nextStage).defaultProb
                      });
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="qualification">{isAr ? 'تأهيل' : 'Qualification'}</option>
                    <option value="proposal">{isAr ? 'عرض سعر' : 'Proposal'}</option>
                    <option value="negotiation">{isAr ? 'تفاوض' : 'Negotiation'}</option>
                    <option value="closed_won">{isAr ? 'مغلقة (ربح)' : 'Closed Won'}</option>
                    <option value="closed_lost">{isAr ? 'مغلقة (خسارة)' : 'Closed Lost'}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'نسبة الاحتمالية %' : 'Probability %'}</label>
                  <NumericInput
                    min={0}
                    max={100}
                    value={oppForm.probability}
                    onChange={val => setOppForm({ ...oppForm, probability: val })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'قيمة الفرصة' : 'Opportunity Amount'}</label>
                  <NumericInput
                    min={0}
                    value={oppForm.opportunityAmount}
                    onChange={val => setOppForm({ ...oppForm, opportunityAmount: val })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'تاريخ الإغلاق المتوقع' : 'Expected Closing Date'}</label>
                  <input
                    type="date"
                    value={oppForm.expectedClosingDate}
                    onChange={e => setOppForm({ ...oppForm, expectedClosingDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'المسؤول عن الفرصة' : 'Owner'}</label>
                  <SelectOrAdd
                    entityType="employee"
                    value={oppForm.ownerId}
                    placeholder={isAr ? 'غير محدد' : 'Unassigned'}
                    onChange={val => setOppForm(prev => ({ ...prev, ownerId: val }))}
                    options={employees.map(emp => ({ value: emp.id, label: emp.name }))}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الخطوة التالية' : 'Next Step'}</label>
                  <input
                    type="text"
                    value={oppForm.nextStep}
                    onChange={e => setOppForm({ ...oppForm, nextStep: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <AttachmentsField
                attachments={oppForm.attachments}
                onChange={attachments => setOppForm({ ...oppForm, attachments })}
              />

              {oppSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{oppSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOppModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                >
                  {isAr ? 'حفظ' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ACTIVITY MODAL */}
      {isActModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingAct ? (isAr ? 'تعديل نشاط المتابعة' : 'Edit Activity') : isAr ? 'جدولة نشاط متابعة' : 'New Activity'}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingAct && actForm.status === 'scheduled' && (
                  <button
                    type="button"
                    onClick={() => {
                      updateCrmActivity(editingAct.id, { status: 'completed' });
                      setActForm(prev => ({ ...prev, status: 'completed' }));
                      setEditingAct({ ...editingAct, status: 'completed' });
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 text-xs font-semibold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إتمام المتابعة' : 'Mark Completed'}</span>
                  </button>
                )}
                {editingAct && (
                  confirmDeleteAct ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteCrmActivity(editingAct.id);
                          setIsActModalOpen(false);
                          flashNotice(isAr ? 'تم حذف نشاط المتابعة' : 'Activity deleted');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteAct(false)}
                        className="px-2 py-1.5 text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg"
                      >
                        {isAr ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteAct(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button type="button" onClick={() => setIsActModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveActivity} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">{isAr ? 'موضوع النشاط *' : 'Subject *'}</label>
                <input
                  type="text"
                  required
                  value={actForm.subject}
                  onChange={e => setActForm({ ...actForm, subject: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'نوع النشاط' : 'Activity Type'}</label>
                  <select
                    value={actForm.activityType}
                    onChange={e => setActForm({ ...actForm, activityType: e.target.value as CrmActivityType })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="call">{isAr ? 'مكالمة' : 'Call'}</option>
                    <option value="meeting">{isAr ? 'اجتماع' : 'Meeting'}</option>
                    <option value="email">{isAr ? 'بريد إلكتروني' : 'Email'}</option>
                    <option value="visit">{isAr ? 'زيارة' : 'Visit'}</option>
                    <option value="demo">{isAr ? 'عرض تجريبي' : 'Demo'}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الموعد' : 'Scheduled Date'}</label>
                  <input
                    type="date"
                    value={actForm.scheduledDate}
                    onChange={e => setActForm({ ...actForm, scheduledDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'نوع السجل المرتبط' : 'Related To'}</label>
                  <select
                    value={actForm.referenceType}
                    onChange={e => setActForm({ ...actForm, referenceType: e.target.value as CrmActivity['referenceType'] })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="lead">{isAr ? 'عميل محتمل' : 'Lead'}</option>
                    <option value="opportunity">{isAr ? 'فرصة بيعية' : 'Opportunity'}</option>
                    <option value="client">{isAr ? 'عميل' : 'Customer'}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الاسم المرتبط' : 'Party Name'}</label>
                  <input
                    type="text"
                    value={actForm.referenceName}
                    onChange={e => setActForm({ ...actForm, referenceName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'المسؤول' : 'Assigned To'}</label>
                  <SelectOrAdd
                    entityType="employee"
                    value={actForm.assignedToId}
                    placeholder={isAr ? 'غير محدد' : 'Unassigned'}
                    onChange={val => setActForm(prev => ({ ...prev, assignedToId: val }))}
                    options={employees.map(emp => ({ value: emp.id, label: emp.name }))}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الحالة' : 'Status'}</label>
                  <select
                    value={actForm.status}
                    onChange={e => setActForm({ ...actForm, status: e.target.value as CrmActivityStatus })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="scheduled">{isAr ? 'مجدول' : 'Scheduled'}</option>
                    <option value="completed">{isAr ? 'مكتمل' : 'Completed'}</option>
                    <option value="missed">{isAr ? 'فائت' : 'Missed'}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">{isAr ? 'ملخص المتابعة' : 'Summary'}</label>
                <textarea
                  rows={2}
                  value={actForm.summary}
                  onChange={e => setActForm({ ...actForm, summary: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              {actSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{actSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsActModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                >
                  {isAr ? 'حفظ' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CAMPAIGN MODAL */}
      {isCampModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4 my-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingCamp ? (isAr ? 'تعديل الحملة التسويقية' : 'Edit Campaign') : isAr ? 'حملة تسويقية جديدة' : 'New Campaign'}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const saved = persistCampaignForm();
                    if (!saved) return;
                    setCampSaveNotice(isAr ? 'تم حفظ الحملة التسويقية بنجاح' : 'Campaign saved successfully');
                    openBroadcastModal({ campaign: saved });
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isAr ? 'حفظ وإرسال الرسائل' : 'Save & Broadcast'}</span>
                </button>
                {editingCamp && (
                  confirmDeleteCamp ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteCrmCampaign(editingCamp.id);
                          setIsCampModalOpen(false);
                          flashNotice(isAr ? 'تم حذف الحملة التسويقية' : 'Campaign deleted');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteCamp(false)}
                        className="px-2 py-1.5 text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg"
                      >
                        {isAr ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteCamp(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button type="button" onClick={() => setIsCampModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveCampaign} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الكود' : 'Code'}</label>
                  <input
                    type="text"
                    value={campForm.code}
                    onChange={e => setCampForm({ ...campForm, code: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'اسم الحملة *' : 'Campaign Name *'}</label>
                  <input
                    type="text"
                    required
                    value={campForm.name}
                    onChange={e => setCampForm({ ...campForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'القناة' : 'Channel'}</label>
                  <input
                    type="text"
                    value={campForm.channel}
                    onChange={e => setCampForm({ ...campForm, channel: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الحالة' : 'Status'}</label>
                  <select
                    value={campForm.status}
                    onChange={e => setCampForm({ ...campForm, status: e.target.value as CrmCampaign['status'] })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="planned">{isAr ? 'مخططة' : 'Planned'}</option>
                    <option value="active">{isAr ? 'نشطة' : 'Active'}</option>
                    <option value="completed">{isAr ? 'مكتملة' : 'Completed'}</option>
                    <option value="cancelled">{isAr ? 'ملغاة' : 'Cancelled'}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الجمهور المستهدف' : 'Target Audience'}</label>
                  <select
                    value={campForm.targetAudience}
                    onChange={e => setCampForm({ ...campForm, targetAudience: e.target.value as CampaignAudience })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="clients">{isAr ? 'العملاء فقط' : 'Clients Only'}</option>
                    <option value="suppliers">{isAr ? 'الموردون فقط' : 'Suppliers Only'}</option>
                    <option value="employees">{isAr ? 'الموظفون فقط' : 'Employees Only'}</option>
                    <option value="leads">{isAr ? 'العملاء المحتملون (CRM)' : 'CRM Leads Only'}</option>
                    <option value="all">{isAr ? 'الجميع (كل جهات الاتصال)' : 'All Contacts'}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'قناة المراسلة' : 'Messaging Channel'}</label>
                  <select
                    value={campForm.messagingChannel}
                    onChange={e => {
                      const ch = e.target.value as MessagingChannel;
                      setCampForm({
                        ...campForm,
                        messagingChannel: ch,
                        channel: ch === 'email' ? (isAr ? 'بريد إلكتروني' : 'Email') : ch === 'sms' ? 'SMS' : (isAr ? 'واتساب' : 'WhatsApp')
                      });
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="whatsapp">{isAr ? 'واتساب (WhatsApp)' : 'WhatsApp'}</option>
                    <option value="email">{isAr ? 'بريد إلكتروني (Email)' : 'Email'}</option>
                    <option value="sms">{isAr ? 'رسالة قصيرة (SMS)' : 'SMS'}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'تاريخ البداية' : 'Start Date'}</label>
                  <input
                    type="date"
                    value={campForm.startDate}
                    onChange={e => setCampForm({ ...campForm, startDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'تاريخ النهاية' : 'End Date'}</label>
                  <input
                    type="date"
                    value={campForm.endDate}
                    onChange={e => setCampForm({ ...campForm, endDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الميزانية' : 'Budget'}</label>
                  <NumericInput
                    min={0}
                    value={campForm.budget}
                    onChange={val => setCampForm({ ...campForm, budget: val })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'التكلفة الفعلية' : 'Actual Cost'}</label>
                  <NumericInput
                    min={0}
                    value={campForm.actualCost}
                    onChange={val => setCampForm({ ...campForm, actualCost: val })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-semibold mb-1">{isAr ? 'الإيراد المتوقع' : 'Expected Revenue'}</label>
                  <NumericInput
                    min={0}
                    value={campForm.expectedRevenue}
                    onChange={val => setCampForm({ ...campForm, expectedRevenue: val })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                {campForm.messagingChannel === 'email' && (
                  <div className="col-span-2">
                    <label className="block font-semibold mb-1">{isAr ? 'عنوان البريد الإلكتروني (Subject)' : 'Email Subject'}</label>
                    <input
                      type="text"
                      value={campForm.emailSubject}
                      onChange={e => setCampForm({ ...campForm, emailSubject: e.target.value })}
                      placeholder={isAr ? 'عنوان رسالة الحملة...' : 'Campaign email subject...'}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                )}
                <div className="col-span-2">
                  <label className="block font-semibold mb-1">
                    {isAr ? 'قالب رسالة الحملة (يدعم {{ name }} و {{ type }})' : 'Campaign Message Template'}
                  </label>
                  <textarea
                    rows={3}
                    value={campForm.messageTemplate}
                    onChange={e => setCampForm({ ...campForm, messageTemplate: e.target.value })}
                    placeholder={isAr ? 'مرحباً {{ name }}، نود إعلامكم بأحدث عروضنا...' : 'Hello {{ name }}, check out our latest offers...'}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              {campSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{campSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCampModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                >
                  {isAr ? 'حفظ' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <BulkCampaignModal
        isOpen={broadcastOpen}
        onClose={() => setBroadcastOpen(false)}
        initialAudience={broadcastAudience}
        initialChannel={broadcastChannel}
        initialCampaign={broadcastCampaign}
        initialPreselectedUids={broadcastPreselectedUids}
        onCampaignCompleted={summary => {
          flashNotice(
            isAr
              ? `تم إرسال ${summary.sentCount} رسالة بنجاح${summary.failedCount > 0 ? ` (${summary.failedCount} فاشلة)` : ''}`
              : `Sent ${summary.sentCount} messages${summary.failedCount > 0 ? ` (${summary.failedCount} failed)` : ''}`
          );
        }}
      />
    </div>
  );
};
