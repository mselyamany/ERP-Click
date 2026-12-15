import React, { useState, useMemo } from 'react';
import { useErp } from '../../context/ErpContext';
import {
  ProjectCertificate,
  CertificateItem,
  CertificatePayment,
  CertificateStatus,
  CertificateType,
  CertificatePartyType
} from './types';
import { AttachmentItem } from '../../types/erp';
import { PartySearchSelect } from '../../components/Common/PartySearchSelect';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { NumericInput } from '../../components/Common/NumericInput';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { AttachmentsField } from '../../components/Common/AttachmentsField';
import { DocumentPrintModal } from '../../components/Common/DocumentPrintModal';
import { mapCertificateToPrintable } from '../../utils/printableDocMappers';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';
import {
  FileSpreadsheet,
  Plus,
  Search,
  Printer,
  Trash2,
  Coins,
  CheckCircle2,
  Clock,
  CreditCard,
  X,
  LayoutGrid,
  List,
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet
} from 'lucide-react';

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

const emptyItem = (seq = 1): CertificateItem => ({
  id: 'ci-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
  itemCode: `1.${seq}`,
  description: '',
  unit: 'مقطوعية',
  contractQuantity: 1,
  unitPrice: 0,
  previousQuantity: 0,
  currentQuantity: 0,
  cumulativeQuantity: 0,
  completionPercent: 0,
  previousAmount: 0,
  currentAmount: 0,
  cumulativeAmount: 0
});

const recomputeItem = (itm: CertificateItem): CertificateItem => {
  const contractQty = Math.max(0, Number(itm.contractQuantity) || 0);
  const price = Math.max(0, Number(itm.unitPrice) || 0);
  const prevQty = Math.max(0, Number(itm.previousQuantity) || 0);
  const currQty = Math.max(0, Number(itm.currentQuantity) || 0);
  const cumQty = round2(prevQty + currQty);
  const completionPct = contractQty > 0 ? round2(Math.min(100, (cumQty / contractQty) * 100)) : 0;
  const prevAmt = round2(prevQty * price);
  const currAmt = round2(currQty * price);
  const cumAmt = round2(cumQty * price);
  return {
    ...itm,
    cumulativeQuantity: cumQty,
    completionPercent: completionPct,
    previousAmount: prevAmt,
    currentAmount: currAmt,
    cumulativeAmount: cumAmt
  };
};

export const CertificatesTab: React.FC = () => {
  const {
    projects,
    contracts,
    certificates,
    addCertificate,
    updateCertificate,
    deleteCertificate,
    addCertificatePayment,
    clients,
    suppliers,
    costCenters,
    settings,
    formatCurrency,
    language,
    paymentMethods,
    getPaymentMethodLabel
  } = useErp();

  const resolvePaymentMethodId = (val: string) =>
    paymentMethods.find(pm => pm.id === val || pm.code === val)?.id || val;

  const getDefaultPaymentMethodId = () =>
    paymentMethods.find(pm => pm.isActive && (pm.code === 'bank_transfer' || pm.type === 'bank'))?.id ||
    paymentMethods.find(pm => pm.isActive)?.id ||
    'bank_transfer';

  const isAr = language === 'ar';

  // Filters & View Mode
  const [searchTerm, setSearchTerm] = useState('');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [partyTypeFilter, setPartyTypeFilter] = useState<'all' | CertificatePartyType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | CertificateStatus>('all');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCert, setEditingCert] = useState<ProjectCertificate | null>(null);
  const [printingCert, setPrintingCert] = useState<ProjectCertificate | null>(null);
  const [paymentModalCert, setPaymentModalCert] = useState<ProjectCertificate | null>(null);
  const [confirmDeleteCert, setConfirmDeleteCert] = useState(false);
  const [formError, setFormError] = useState('');
  const [saveNotice, setSaveNotice] = useState('');

  // Quick Payment Modal State
  const [quickPayDate, setQuickPayDate] = useState(new Date().toISOString().split('T')[0]);
  const [quickPayAmount, setQuickPayAmount] = useState<number>(0);
  const [quickPayMethod, setQuickPayMethod] = useState<CertificatePayment['method']>('bank_transfer');
  const [quickPayRef, setQuickPayRef] = useState('');
  const [quickPayNotes, setQuickPayNotes] = useState('');

  // Form State
  const [certificateNumber, setCertificateNumber] = useState('');
  const [sequenceNumber, setSequenceNumber] = useState<number>(1);
  const [certificateType, setCertificateType] = useState<CertificateType>('progress');
  const [partyType, setPartyType] = useState<CertificatePartyType>('client');
  const [projectId, setProjectId] = useState('');
  const [contractId, setContractId] = useState('');
  const [partyId, setPartyId] = useState('');
  const [partyName, setPartyName] = useState('');
  const [costCenterId, setCostCenterId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [periodFrom, setPeriodFrom] = useState(new Date().toISOString().split('T')[0]);
  const [periodTo, setPeriodTo] = useState(new Date().toISOString().split('T')[0]);
  const [status, setStatus] = useState<CertificateStatus>('approved');
  const [items, setItems] = useState<CertificateItem[]>([emptyItem(1)]);
  const [advancePaymentTotal, setAdvancePaymentTotal] = useState<number>(0);
  const [advanceDeductionPercent, setAdvanceDeductionPercent] = useState<number>(0);
  const [advanceDeductionAmount, setAdvanceDeductionAmount] = useState<number>(0);
  const [retentionPercent, setRetentionPercent] = useState<number>(5);
  const [otherDeductions, setOtherDeductions] = useState<number>(0);
  const [taxPercent, setTaxPercent] = useState<number>(0);
  const [payments, setPayments] = useState<CertificatePayment[]>([]);
  const [notes, setNotes] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [carriedNotice, setCarriedNotice] = useState('');

  // Inline payment builder inside certificate modal
  const [inlinePayDate, setInlinePayDate] = useState(new Date().toISOString().split('T')[0]);
  const [inlinePayAmount, setInlinePayAmount] = useState<number>(0);
  const [inlinePayMethod, setInlinePayMethod] = useState<CertificatePayment['method']>('bank_transfer');
  const [inlinePayRef, setInlinePayRef] = useState('');
  const [inlinePayNotes, setInlinePayNotes] = useState('');

  // Filtered list
  const filteredCertificates = useMemo(() => {
    return certificates.filter(c => {
      const q = searchTerm.toLowerCase();
      const matchSearch =
        c.certificateNumber.toLowerCase().includes(q) ||
        (c.projectName && c.projectName.toLowerCase().includes(q)) ||
        c.partyName.toLowerCase().includes(q) ||
        (c.contractNumber && c.contractNumber.toLowerCase().includes(q));
      const matchProject = projectFilter === 'all' || c.projectId === projectFilter;
      const matchParty = partyTypeFilter === 'all' || c.partyType === partyTypeFilter;
      const matchStatus = statusFilter === 'all' || c.status === statusFilter;
      return matchSearch && matchProject && matchParty && matchStatus;
    });
  }, [certificates, searchTerm, projectFilter, partyTypeFilter, statusFilter]);

  // Tab KPIs
  const kpis = useMemo(() => {
    const totalCurrentWorks = certificates.reduce((s, c) => s + (c.currentWorksAmount || 0), 0);
    const totalAdvanceAndRetentions = certificates.reduce(
      (s, c) => s + (c.advanceDeductionAmount || 0) + (c.retentionAmount || 0) + (c.otherDeductions || 0),
      0
    );
    const totalPaid = certificates.reduce((s, c) => s + (c.amountPaid || 0), 0);
    const totalRemaining = certificates.reduce(
      (s, c) => s + Math.max(0, (c.netPayable || 0) - (c.amountPaid || 0)),
      0
    );
    return { totalCurrentWorks, totalAdvanceAndRetentions, totalPaid, totalRemaining };
  }, [certificates]);

  // Project-level prior stats (excluding currently edited certificate)
  const projectHistory = useMemo(() => {
    if (!projectId) {
      return { priorPaid: 0, priorAdvanceDeducted: 0, priorCertsCount: 0 };
    }
    const priorCerts = certificates.filter(
      c => c.projectId === projectId && c.partyType === partyType && c.id !== editingCert?.id
    );
    return {
      priorCertsCount: priorCerts.length,
      priorPaid: round2(priorCerts.reduce((s, c) => s + (c.amountPaid || 0), 0)),
      priorAdvanceDeducted: round2(priorCerts.reduce((s, c) => s + (c.advanceDeductionAmount || 0), 0))
    };
  }, [certificates, projectId, partyType, editingCert]);

  // Live Computed Certificate Totals
  const computedItems = useMemo(() => items.map(recomputeItem), [items]);

  const previousWorksAmount = useMemo(
    () => round2(computedItems.reduce((s, it) => s + it.previousAmount, 0)),
    [computedItems]
  );
  const currentWorksAmount = useMemo(
    () => round2(computedItems.reduce((s, it) => s + it.currentAmount, 0)),
    [computedItems]
  );
  const totalCumulativeWorks = useMemo(
    () => round2(computedItems.reduce((s, it) => s + it.cumulativeAmount, 0)),
    [computedItems]
  );

  const retentionAmount = useMemo(
    () => round2((currentWorksAmount * Math.max(0, Number(retentionPercent) || 0)) / 100),
    [currentWorksAmount, retentionPercent]
  );

  const resolvedAdvanceDeduction = useMemo(
    () => round2(Math.max(0, Number(advanceDeductionAmount) || 0)),
    [advanceDeductionAmount]
  );

  const resolvedOtherDeductions = useMemo(
    () => round2(Math.max(0, Number(otherDeductions) || 0)),
    [otherDeductions]
  );

  const netBeforeTax = useMemo(
    () => round2(Math.max(0, currentWorksAmount - resolvedAdvanceDeduction - retentionAmount - resolvedOtherDeductions)),
    [currentWorksAmount, resolvedAdvanceDeduction, retentionAmount, resolvedOtherDeductions]
  );

  const taxAmount = useMemo(() => {
    const pct = Math.max(0, Number(taxPercent) || 0);
    return round2((currentWorksAmount * pct) / 100);
  }, [currentWorksAmount, taxPercent]);

  const netPayable = useMemo(
    () => round2(Math.max(0, netBeforeTax + taxAmount)),
    [netBeforeTax, taxAmount]
  );

  const amountPaid = useMemo(
    () => round2(payments.reduce((s, p) => s + (Number(p.amount) || 0), 0)),
    [payments]
  );

  const remainingAmount = useMemo(
    () => round2(Math.max(0, netPayable - amountPaid)),
    [netPayable, amountPaid]
  );

  const remainingAdvanceBalance = useMemo(
    () => round2(Math.max(0, (Number(advancePaymentTotal) || 0) - projectHistory.priorAdvanceDeducted - resolvedAdvanceDeduction)),
    [advancePaymentTotal, projectHistory.priorAdvanceDeducted, resolvedAdvanceDeduction]
  );

  // Sync advance deduction amount when advanceDeductionPercent changes or currentWorksAmount changes
  const handleAdvancePercentChange = (pct: number) => {
    const cleanPct = Math.max(0, Math.min(100, pct));
    setAdvanceDeductionPercent(cleanPct);
    setAdvanceDeductionAmount(round2((currentWorksAmount * cleanPct) / 100));
  };

  const handleAdvanceAmountChange = (amt: number) => {
    const cleanAmt = Math.max(0, amt);
    setAdvanceDeductionAmount(cleanAmt);
    if (currentWorksAmount > 0) {
      setAdvanceDeductionPercent(round2((cleanAmt / currentWorksAmount) * 100));
    }
  };

  // Auto-populate project details + carry forward BOQ items from prior certificate
  const applyProjectSelection = (selectedProjId: string, nextPartyType: CertificatePartyType) => {
    setProjectId(selectedProjId);
    setCarriedNotice('');
    if (!selectedProjId) return;

    const proj = projects.find(p => p.id === selectedProjId);
    const linkedContract = contracts.find(c => c.projectId === selectedProjId && c.status === 'active')
      || contracts.find(c => c.projectId === selectedProjId);

    if (linkedContract) {
      setContractId(linkedContract.id);
    } else {
      setContractId('');
    }

    if (proj?.costCenterId) {
      setCostCenterId(proj.costCenterId);
    }

    if (nextPartyType === 'client' && proj?.clientId) {
      setPartyId(proj.clientId);
      const cl = clients.find(c => c.id === proj.clientId);
      setPartyName(cl?.companyName || cl?.name || proj.clientName || '');
    }

    const priorCerts = certificates
      .filter(c => c.projectId === selectedProjId && c.partyType === nextPartyType)
      .sort((a, b) => b.sequenceNumber - a.sequenceNumber);

    if (priorCerts.length > 0) {
      const latest = priorCerts[0];
      setSequenceNumber(latest.sequenceNumber + 1);
      setAdvancePaymentTotal(latest.advancePaymentTotal);
      setAdvanceDeductionPercent(latest.advanceDeductionPercent);
      setAdvanceDeductionAmount(0);
      setRetentionPercent(latest.retentionPercent);
      setTaxPercent(latest.taxPercent);
      if (!partyId && latest.partyId) {
        setPartyId(latest.partyId);
        setPartyName(latest.partyName);
      }
      const carriedItems: CertificateItem[] = latest.items.map((it, idx) =>
        recomputeItem({
          ...it,
          id: `ci-${Date.now()}-${idx}`,
          previousQuantity: it.cumulativeQuantity,
          currentQuantity: 0
        })
      );
      setItems(carriedItems.length > 0 ? carriedItems : [emptyItem(1)]);
      setCarriedNotice(
        isAr
          ? `تم ترحيل ${carriedItems.length} بند من المستخلص السابق رقم (${latest.sequenceNumber}) تلقائياً بالكميات السابقة`
          : `Carried forward ${carriedItems.length} BOQ items from Certificate #${latest.sequenceNumber}`
      );
    } else {
      setSequenceNumber(1);
      setAdvanceDeductionAmount(0);
    }
  };

  const openAddModal = () => {
    setEditingCert(null);
    setConfirmDeleteCert(false);
    setFormError('');
    setSaveNotice('');
    setCarriedNotice('');
    const nextCertNo = `CERT-${new Date().getFullYear()}-${String(certificates.length + 1).padStart(3, '0')}`;
    const today = new Date().toISOString().split('T')[0];

    setCertificateNumber(nextCertNo);
    setSequenceNumber(1);
    setCertificateType('progress');
    setPartyType('client');
    setContractId('');
    setPartyId('');
    setPartyName('');
    setCostCenterId('');
    setDate(today);
    setPeriodFrom(today);
    setPeriodTo(today);
    setStatus('approved');
    setItems([emptyItem(1)]);
    setAdvancePaymentTotal(0);
    setAdvanceDeductionPercent(0);
    setAdvanceDeductionAmount(0);
    setRetentionPercent(5);
    setOtherDeductions(0);
    setTaxPercent(0);
    setPayments([]);
    setNotes('');
    setAttachments([]);
    setInlinePayAmount(0);
    setInlinePayRef('');
    setInlinePayNotes('');

    const defaultProjId = projectFilter !== 'all' ? projectFilter : (projects[0]?.id || '');
    setProjectId(defaultProjId);
    if (defaultProjId) {
      applyProjectSelection(defaultProjId, 'client');
    }
    setIsModalOpen(true);
  };

  const openEditModal = (cert: ProjectCertificate) => {
    setEditingCert(cert);
    setConfirmDeleteCert(false);
    setFormError('');
    setSaveNotice('');
    setCarriedNotice('');
    setCertificateNumber(cert.certificateNumber);
    setSequenceNumber(cert.sequenceNumber);
    setCertificateType(cert.certificateType);
    setPartyType(cert.partyType);
    setProjectId(cert.projectId);
    setContractId(cert.contractId || '');
    setPartyId(cert.partyId);
    setPartyName(cert.partyName);
    setCostCenterId(cert.costCenterId || '');
    setDate(cert.date);
    setPeriodFrom(cert.periodFrom || cert.date);
    setPeriodTo(cert.periodTo || cert.date);
    setStatus(cert.status);
    setItems(cert.items.length > 0 ? cert.items.map(recomputeItem) : [emptyItem(1)]);
    setAdvancePaymentTotal(cert.advancePaymentTotal);
    setAdvanceDeductionPercent(cert.advanceDeductionPercent);
    setAdvanceDeductionAmount(cert.advanceDeductionAmount);
    setRetentionPercent(cert.retentionPercent);
    setOtherDeductions(cert.otherDeductions);
    setTaxPercent(cert.taxPercent);
    setPayments(cert.payments || []);
    setNotes(cert.notes || '');
    setAttachments(cert.attachments || []);
    setInlinePayDate(new Date().toISOString().split('T')[0]);
    setInlinePayAmount(Math.max(0, round2(cert.netPayable - cert.amountPaid)));
    setInlinePayRef('');
    setInlinePayNotes('');
    setIsModalOpen(true);
  };

  const handleItemChange = <K extends keyof CertificateItem>(idx: number, field: K, value: CertificateItem[K]) => {
    setItems(prev => {
      const next = [...prev];
      const updated = recomputeItem({ ...next[idx], [field]: value });
      next[idx] = updated;
      if (advanceDeductionPercent > 0) {
        const nextCurrentWorks = round2(next.reduce((s, it) => s + it.currentAmount, 0));
        setAdvanceDeductionAmount(round2((nextCurrentWorks * advanceDeductionPercent) / 100));
      }
      return next;
    });
  };

  const handleAddItemLine = () => {
    setItems(prev => [...prev, emptyItem(prev.length + 1)]);
  };

  const handleRemoveItemLine = (idx: number) => {
    if (items.length <= 1) return;
    setItems(prev => {
      const next = prev.filter((_, i) => i !== idx);
      if (advanceDeductionPercent > 0) {
        const nextCurrentWorks = round2(next.map(recomputeItem).reduce((s, it) => s + it.currentAmount, 0));
        setAdvanceDeductionAmount(round2((nextCurrentWorks * advanceDeductionPercent) / 100));
      }
      return next;
    });
  };

  const handleAddInlinePayment = () => {
    if (inlinePayAmount <= 0) return;
    const nextPay: CertificatePayment = {
      id: 'cpay-' + Date.now().toString().slice(-6),
      date: inlinePayDate,
      amount: round2(inlinePayAmount),
      method: inlinePayMethod,
      reference: inlinePayRef.trim() || undefined,
      notes: inlinePayNotes.trim() || undefined
    };
    const nextPayments = [...payments, nextPay];
    setPayments(nextPayments);
    const nextPaidTotal = round2(nextPayments.reduce((s, p) => s + p.amount, 0));
    if (netPayable > 0) {
      setStatus(nextPaidTotal >= netPayable ? 'paid' : 'partial');
    }
    setInlinePayAmount(0);
    setInlinePayRef('');
    setInlinePayNotes('');
  };

  const handleRemoveInlinePayment = (payId: string) => {
    const nextPayments = payments.filter(p => p.id !== payId);
    setPayments(nextPayments);
    const nextPaidTotal = round2(nextPayments.reduce((s, p) => s + p.amount, 0));
    if (nextPaidTotal === 0 && (status === 'paid' || status === 'partial')) {
      setStatus('approved');
    } else if (nextPaidTotal > 0 && nextPaidTotal < netPayable) {
      setStatus('partial');
    }
  };

  const handleSaveCertificate = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!projectId) {
      setFormError(isAr ? 'يرجى اختيار المشروع المرتبط بالمستخلص' : 'Please select a project');
      return;
    }
    if (!partyName.trim()) {
      setFormError(
        partyType === 'client'
          ? isAr ? 'يرجى اختيار العميل / المالك' : 'Please select a client'
          : isAr ? 'يرجى اختيار مقاول الباطن / المورد' : 'Please select a subcontractor'
      );
      return;
    }
    const validItems = computedItems.filter(it => it.description.trim() !== '');
    if (validItems.length === 0) {
      setFormError(isAr ? 'يرجى إدخال بند واحد على الأقل في جدول بنود المشروع' : 'Please enter at least one BOQ item');
      return;
    }

    const proj = projects.find(p => p.id === projectId);
    const contract = contracts.find(c => c.id === contractId);
    const cc = costCenters.find(c => c.id === costCenterId);

    const resolvedStatus: CertificateStatus =
      amountPaid >= netPayable && netPayable > 0
        ? 'paid'
        : amountPaid > 0
        ? 'partial'
        : status;

    const payload = {
      certificateNumber: certificateNumber.trim(),
      sequenceNumber: Math.max(1, Number(sequenceNumber) || 1),
      certificateType,
      partyType,
      projectId,
      projectName: proj?.title,
      contractId: contractId || undefined,
      contractNumber: contract?.contractNumber,
      partyId: partyId || 'party-custom',
      partyName: partyName.trim(),
      costCenterId: costCenterId || undefined,
      costCenterName: cc ? `${cc.code} - ${isAr ? cc.nameAr : cc.nameEn || cc.nameAr}` : undefined,
      date,
      periodFrom: periodFrom || undefined,
      periodTo: periodTo || undefined,
      status: resolvedStatus,
      items: validItems,
      previousWorksAmount,
      currentWorksAmount,
      totalCumulativeWorks,
      advancePaymentTotal: round2(Math.max(0, Number(advancePaymentTotal) || 0)),
      advanceDeductionPercent: round2(Math.max(0, Number(advanceDeductionPercent) || 0)),
      advanceDeductionAmount: resolvedAdvanceDeduction,
      retentionPercent: round2(Math.max(0, Number(retentionPercent) || 0)),
      retentionAmount,
      otherDeductions: resolvedOtherDeductions,
      taxPercent: round2(Math.max(0, Number(taxPercent) || 0)),
      taxAmount,
      netPayable,
      payments,
      amountPaid,
      notes: notes.trim() || undefined,
      attachments
    };

    if (editingCert) {
      updateCertificate(editingCert.id, payload);
      setEditingCert({ ...editingCert, ...payload });
    } else {
      const created = addCertificate(payload);
      setEditingCert(created);
      setCertificateNumber(created.certificateNumber);
    }
    setSaveNotice(isAr ? 'تم حفظ المستخلص بنجاح' : 'Certificate saved successfully');
  };

  const openQuickPaymentModal = (cert: ProjectCertificate) => {
    setPaymentModalCert(cert);
    setQuickPayDate(new Date().toISOString().split('T')[0]);
    setQuickPayAmount(Math.max(0, round2(cert.netPayable - cert.amountPaid)));
    setQuickPayMethod(getDefaultPaymentMethodId());
    setQuickPayRef('');
    setQuickPayNotes('');
  };

  const handleConfirmQuickPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalCert || quickPayAmount <= 0) return;
    addCertificatePayment(paymentModalCert.id, {
      date: quickPayDate,
      amount: round2(quickPayAmount),
      method: quickPayMethod,
      reference: quickPayRef.trim() || undefined,
      notes: quickPayNotes.trim() || undefined
    });
    setPaymentModalCert(null);
  };

  const handleDeleteSelectedCerts = () => {
    const idsToDelete = filteredCertificates.filter(c => selectedIds.has(c.id)).map(c => c.id);
    idsToDelete.forEach(id => deleteCertificate(id));
    setSelectedIds(prev => {
      const next = new Set(prev);
      idsToDelete.forEach(id => next.delete(id));
      return next;
    });
  };

  const getStatusBadge = (st: CertificateStatus) => {
    switch (st) {
      case 'paid':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <CheckCircle2 className="w-3 h-3" />
            {isAr ? 'مسدد بالكامل' : 'Paid'}
          </span>
        );
      case 'partial':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            <Clock className="w-3 h-3" />
            {isAr ? 'مسدد جزئياً' : 'Partial'}
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            {isAr ? 'معتمد للصرف' : 'Approved'}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {isAr ? 'مسودة' : 'Draft'}
          </span>
        );
    }
  };

  const methodLabel = (m: CertificatePayment['method']) => getPaymentMethodLabel(m);

  const getStatusPlainText = (st: CertificateStatus) => {
    switch (st) {
      case 'paid': return isAr ? 'مسدد بالكامل' : 'Paid';
      case 'partial': return isAr ? 'مسدد جزئياً' : 'Partial';
      case 'approved': return isAr ? 'معتمد للصرف' : 'Approved';
      default: return isAr ? 'مسودة' : 'Draft';
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const visibleSelectedCount = filteredCertificates.filter(c => selectedIds.has(c.id)).length;
  const allVisibleSelected = filteredCertificates.length > 0 && visibleSelectedCount === filteredCertificates.length;
  const handleToggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredCertificates.forEach(c => next.delete(c.id));
        return next;
      });
    } else {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredCertificates.forEach(c => next.add(c.id));
        return next;
      });
    }
  };
  const buildCertsExport = () => {
    const records = getExportRecords(filteredCertificates, selectedIds);
    const title = isAr ? 'مستخلصات المقاولات والمشاريع' : 'Contracting Certificates';
    const columns = [
      { header: isAr ? 'رقم المستخلص' : 'Certificate #', key: 'certificateNumber' },
      { header: isAr ? 'المشروع' : 'Project', key: 'projectName' },
      { header: isAr ? 'الجهة' : 'Party', key: 'partyName' },
      { header: isAr ? 'الأعمال الحالية' : 'Current Works', key: 'currentWorksAmount' },
      { header: isAr ? 'الاستقطاعات' : 'Deductions', key: 'deductions' },
      { header: isAr ? 'صافي المستحق' : 'Net Payable', key: 'netPayable' },
      { header: isAr ? 'المدفوع' : 'Paid', key: 'amountPaid' },
      { header: isAr ? 'المتبقي' : 'Remaining', key: 'remaining' },
      { header: isAr ? 'الحالة' : 'Status', key: 'statusLabel' }
    ];
    const rows = records.map(cert => {
      const deductionsTotal = (cert.advanceDeductionAmount || 0) + (cert.retentionAmount || 0) + (cert.otherDeductions || 0);
      return {
        certificateNumber: cert.certificateNumber,
        projectName: cert.projectName || '-',
        partyName: cert.partyName,
        currentWorksAmount: cert.currentWorksAmount,
        deductions: deductionsTotal,
        netPayable: cert.netPayable,
        amountPaid: cert.amountPaid,
        remaining: Math.max(0, cert.netPayable - cert.amountPaid),
        statusLabel: getStatusPlainText(cert.status)
      };
    });
    return { title, columns, rows };
  };

  const unitOptions = isAr
    ? ['مقطوعية', 'م³', 'م²', 'م.ط', 'طن', 'كجم', 'وحدة', 'مرحلة', 'عدد', 'نقطة']
    : ['Lump Sum', 'm3', 'm2', 'm', 'Ton', 'Kg', 'Unit', 'Phase', 'Qty', 'Point'];

  return (
    <div className="space-y-4">
      {/* 1. CERTIFICATES KPI SUMMARY */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1.5">
            <span className="text-[11px] font-medium">{isAr ? 'إجمالي الأعمال المعتمدة' : 'Certified Works'}</span>
            <FileSpreadsheet className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-base sm:text-lg font-bold font-mono text-slate-900 dark:text-white truncate tabular-nums">
            {formatCurrency(kpis.totalCurrentWorks)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {certificates.length} {isAr ? 'مستخلص مسجل' : 'certificates'}
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1.5">
            <span className="text-[11px] font-medium">{isAr ? 'المقادم والاستقطاعات' : 'Advances & Retentions'}</span>
            <Wallet className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-base sm:text-lg font-bold font-mono text-amber-600 dark:text-amber-400 truncate tabular-nums">
            {formatCurrency(kpis.totalAdvanceAndRetentions)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {isAr ? 'مقدم مستقطع + تأمين أعمال' : 'Recovered adv. & retention'}
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1.5">
            <span className="text-[11px] font-medium">{isAr ? 'ما تم دفعه (الدفوعات)' : 'Total Paid'}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-base sm:text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400 truncate tabular-nums">
            {formatCurrency(kpis.totalPaid)}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">
            {isAr ? 'إجمالي الدفعات المحصلة/المسددة' : 'Settled payments'}
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1.5">
            <span className="text-[11px] font-medium">{isAr ? 'المتبقي المستحق' : 'Remaining Balance'}</span>
            <Coins className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-base sm:text-lg font-bold font-mono text-rose-600 dark:text-rose-400 truncate tabular-nums">
            {formatCurrency(kpis.totalRemaining)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {isAr ? 'صافي الرصيد تحت التحصيل/الصرف' : 'Open balance due'}
          </div>
        </div>
      </div>

      {/* 2. FILTERS & ACTION BAR */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px]">
            <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder={isAr ? 'بحث برقم المستخلص، المشروع، العميل أو المقاول...' : 'Search certificate #, project, party...'}
              className={`w-full py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500 ${
                isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
              }`}
            />
          </div>

          <select
            value={projectFilter}
            onChange={e => setProjectFilter(e.target.value)}
            className="py-1.5 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
          >
            <option value="all">{isAr ? 'كل المشاريع' : 'All Projects'}</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>

          <select
            value={partyTypeFilter}
            onChange={e => setPartyTypeFilter(e.target.value as 'all' | CertificatePartyType)}
            className="py-1.5 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
          >
            <option value="all">{isAr ? 'عملاء ومقاولين' : 'All Parties'}</option>
            <option value="client">{isAr ? 'مستخلصات العملاء' : 'Client Certificates'}</option>
            <option value="subcontractor">{isAr ? 'مستخلصات مقاولي الباطن' : 'Subcontractor Certificates'}</option>
          </select>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as 'all' | CertificateStatus)}
            className="py-1.5 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
          >
            <option value="all">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
            <option value="draft">{isAr ? 'مسودة' : 'Draft'}</option>
            <option value="approved">{isAr ? 'معتمد للصرف' : 'Approved'}</option>
            <option value="partial">{isAr ? 'مسدد جزئياً' : 'Partial'}</option>
            <option value="paid">{isAr ? 'مسدد بالكامل' : 'Paid'}</option>
          </select>
        </div>

        <div className="flex items-center justify-end gap-2 shrink-0">
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'cards'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
              }`}
              title={isAr ? 'عرض الكروت' : 'Cards'}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
              }`}
              title={isAr ? 'عرض الجدول' : 'Table'}
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'إنشاء مستخلص جديد' : 'New Certificate'}</span>
          </button>
        </div>
      </div>

      <SelectionExportBar
        totalCount={filteredCertificates.length}
        selectedCount={visibleSelectedCount}
        onToggleSelectAll={handleToggleSelectAll}
        onClearSelection={() => setSelectedIds(new Set())}
        onExportExcel={() => {
          const { title, columns, rows } = buildCertsExport();
          exportToExcel({
            fileName: `certificates-${new Date().toISOString().split('T')[0]}`,
            sheetName: title,
            columns,
            rows,
            isAr
          });
        }}
        onExportPdf={() => {
          const { title, columns, rows } = buildCertsExport();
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
        onDeleteSelected={handleDeleteSelectedCerts}
        isAr={isAr}
      />

      {/* 3. TABLE VIEW */}
      {viewMode === 'table' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-semibold">
                <tr>
                  <th className="py-3 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={handleToggleSelectAll}
                      className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-3 text-start">{isAr ? 'المستخلص' : 'Certificate'}</th>
                  <th className="py-3 px-3 text-start">{isAr ? 'المشروع / العقد' : 'Project / Contract'}</th>
                  <th className="py-3 px-3 text-start">{isAr ? 'الجهة (عميل / مقاول)' : 'Party'}</th>
                  <th className="py-3 px-3 text-end">{isAr ? 'الأعمال الحالية' : 'Current Works'}</th>
                  <th className="py-3 px-3 text-end">{isAr ? 'خصم المقدم والضمان' : 'Deductions'}</th>
                  <th className="py-3 px-3 text-end">{isAr ? 'صافي المستخلص' : 'Net Payable'}</th>
                  <th className="py-3 px-3 text-end">{isAr ? 'ما تم دفعه' : 'Paid'}</th>
                  <th className="py-3 px-3 text-end">{isAr ? 'المتبقي' : 'Remaining'}</th>
                  <th className="py-3 px-3 text-center">{isAr ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredCertificates.map(cert => {
                  const deductionsTotal =
                    (cert.advanceDeductionAmount || 0) + (cert.retentionAmount || 0) + (cert.otherDeductions || 0);
                  const rem = Math.max(0, cert.netPayable - cert.amountPaid);
                  const isSelected = selectedIds.has(cert.id);

                  return (
                    <tr
                      key={cert.id}
                      onClick={() => openEditModal(cert)}
                      className={`transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-50/40 dark:bg-indigo-950/20'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(cert.id)}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {cert.certificateNumber}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-slate-500">
                          <span>
                            {cert.certificateType === 'final'
                              ? isAr ? `ختامي (#${cert.sequenceNumber})` : `Final (#${cert.sequenceNumber})`
                              : isAr ? `جاري رقم ${cert.sequenceNumber}` : `Progress #${cert.sequenceNumber}`}
                          </span>
                          <span>·</span>
                          <span className="font-mono">{cert.date}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 max-w-[200px]">
                        <div className="font-medium text-slate-900 dark:text-white truncate">
                          {cert.projectName || '—'}
                        </div>
                        {cert.contractNumber && (
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                            {cert.contractNumber}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          {cert.partyType === 'client' ? (
                            <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          ) : (
                            <ArrowUpRight className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          )}
                          <div>
                            <div className="font-medium text-slate-800 dark:text-slate-200">{cert.partyName}</div>
                            <div className="text-[10px] text-slate-400">
                              {cert.partyType === 'client'
                                ? isAr ? 'عميل / مالك' : 'Client'
                                : isAr ? 'مقاول باطن' : 'Subcontractor'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {formatCurrency(cert.currentWorksAmount)}
                      </td>
                      <td className="py-3 px-3 text-end font-mono tabular-nums text-rose-600 dark:text-rose-400">
                        {deductionsTotal > 0 ? `-${formatCurrency(deductionsTotal)}` : '0'}
                      </td>
                      <td className="py-3 px-3 text-end font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                        {formatCurrency(cert.netPayable)}
                      </td>
                      <td className="py-3 px-3 text-end font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(cert.amountPaid)}
                      </td>
                      <td className="py-3 px-3 text-end font-mono font-bold tabular-nums text-amber-600 dark:text-amber-400">
                        {formatCurrency(rem)}
                      </td>
                      <td className="py-3 px-3 text-center">{getStatusBadge(cert.status)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. CARDS VIEW */}
      {viewMode === 'cards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredCertificates.map(cert => {
            const deductionsTotal =
              (cert.advanceDeductionAmount || 0) + (cert.retentionAmount || 0) + (cert.otherDeductions || 0);
            const rem = Math.max(0, cert.netPayable - cert.amountPaid);
            const isSelected = selectedIds.has(cert.id);

            return (
              <div
                key={cert.id}
                onClick={() => openEditModal(cert)}
                className={`p-4 bg-white dark:bg-slate-900 border rounded-xl transition-all shadow-xs flex flex-col justify-between space-y-3 cursor-pointer ${
                  isSelected
                    ? 'border-indigo-500 ring-1 ring-indigo-500/30 bg-indigo-50/20 dark:bg-indigo-950/10'
                    : 'border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onClick={e => e.stopPropagation()}
                        onChange={() => toggleSelect(cert.id)}
                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                      <div>
                        <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                          {cert.certificateNumber}
                        </span>
                        <span className="mx-1.5 text-slate-300 dark:text-slate-700">|</span>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {cert.certificateType === 'final'
                            ? isAr ? `ختامي #${cert.sequenceNumber}` : `Final #${cert.sequenceNumber}`
                            : isAr ? `جاري رقم ${cert.sequenceNumber}` : `Progress #${cert.sequenceNumber}`}
                        </span>
                      </div>
                    </div>
                    {getStatusBadge(cert.status)}
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                      {cert.projectName || '—'}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {cert.partyType === 'client' ? (isAr ? 'العميل:' : 'Client:') : (isAr ? 'المقاول:' : 'Subcontractor:')}{' '}
                      <span className="font-semibold text-slate-700 dark:text-slate-300">{cert.partyName}</span>
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-[11px]">
                    <div>
                      <span className="text-slate-400 block">{isAr ? 'الأعمال الحالية' : 'Current Works'}</span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                        {formatCurrency(cert.currentWorksAmount)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">{isAr ? 'المقادم والاستقطاعات' : 'Deductions'}</span>
                      <span className="font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                        -{formatCurrency(deductionsTotal)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">{isAr ? 'صافي المستخلص' : 'Net Payable'}</span>
                      <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                        {formatCurrency(cert.netPayable)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">{isAr ? 'ما تم دفعه' : 'Paid'}</span>
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {formatCurrency(cert.amountPaid)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-[11px]">
                    <span className="text-slate-400">{isAr ? 'المتبقي:' : 'Due:'}</span>{' '}
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                      {formatCurrency(rem)}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">{cert.date}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {filteredCertificates.length === 0 && (
        <div className="p-8 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-500 text-xs">
          {isAr ? 'لا توجد مستخلصات مسجلة تطابق معايير البحث.' : 'No contracting certificates found.'}
        </div>
      )}

      {/* 5. ADD / EDIT CONTRACTING CERTIFICATE MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-5xl max-h-[94vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 my-auto">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 shrink-0 rounded-t-2xl">
              <div className="min-w-0 flex-1 flex flex-wrap items-center gap-2.5">
                <FileSpreadsheet className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingCert
                    ? isAr
                      ? `تعديل مستخلص مقاولات: ${editingCert.certificateNumber}`
                      : `Edit Certificate: ${editingCert.certificateNumber}`
                    : isAr
                    ? 'إنشاء مستخلص مقاولات جديد'
                    : 'New Contracting Payment Certificate'}
                </h2>
                <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-md bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                  {certificateType === 'final'
                    ? isAr ? `مستخلص ختامي #${sequenceNumber}` : `Final #${sequenceNumber}`
                    : isAr ? `مستخلص جاري رقم ${sequenceNumber}` : `Progress #${sequenceNumber}`}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingCert && (
                  <>
                    {editingCert.netPayable - editingCert.amountPaid > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const target = editingCert;
                          setIsModalOpen(false);
                          openQuickPaymentModal(target);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>{isAr ? '+ تسجيل دفعة' : '+ Pay'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setPrintingCert(editingCert)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{isAr ? 'طباعة' : 'Print'}</span>
                    </button>
                    {!confirmDeleteCert ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteCert(true)}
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
                            deleteCertificate(editingCert.id);
                            setIsModalOpen(false);
                            setEditingCert(null);
                            setConfirmDeleteCert(false);
                          }}
                          className="px-2.5 py-1 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors"
                        >
                          {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCert(false)}
                          className="px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                        >
                          {isAr ? 'تراجع' : 'Keep'}
                        </button>
                      </div>
                    )}
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors"
                  aria-label={isAr ? 'إغلاق' : 'Close'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveCertificate} className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              {formError && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {carriedNotice && (
                <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300">
                  <span>{carriedNotice}</span>
                  <span className="font-mono font-semibold">
                    {isAr
                      ? `ما تم دفعه سابقاً بالمشروع: ${formatCurrency(projectHistory.priorPaid)}`
                      : `Prior Paid: ${formatCurrency(projectHistory.priorPaid)}`}
                  </span>
                </div>
              )}

              {/* Basic Certificate Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'المشروع' : 'Project'} <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={projectId}
                    onChange={e => applyProjectSelection(e.target.value, partyType)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="">{isAr ? '— اختر المشروع —' : '— Select Project —'}</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'العقد المرتبط' : 'Contract'}
                  </label>
                  <select
                    value={contractId}
                    onChange={e => setContractId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="">{isAr ? '— بدون عقد محدد —' : '— Optional —'}</option>
                    {contracts
                      .filter(c => !projectId || c.projectId === projectId)
                      .map(c => (
                        <option key={c.id} value={c.id}>
                          {c.contractNumber} - {c.title}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'جهة المستخلص' : 'Certificate Party'}
                  </label>
                  <select
                    value={partyType}
                    onChange={e => {
                      const nextPT = e.target.value as CertificatePartyType;
                      setPartyType(nextPT);
                      setPartyId('');
                      setPartyName('');
                      if (projectId && !editingCert) {
                        applyProjectSelection(projectId, nextPT);
                      }
                    }}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="client">{isAr ? 'مستخلص عميل / مالك (مستحق لنا)' : 'Client Progress Claim'}</option>
                    <option value="subcontractor">{isAr ? 'مستخلص مقاول باطن (مستحق علينا)' : 'Subcontractor Claim'}</option>
                  </select>
                </div>

                <div>
                  <PartySearchSelect
                    type={partyType === 'client' ? 'client' : 'supplier'}
                    label={
                      partyType === 'client'
                        ? isAr ? 'العميل / المالك' : 'Client / Owner'
                        : isAr ? 'مقاول الباطن / المورد' : 'Subcontractor'
                    }
                    selectedId={partyId}
                    selectedName={partyName}
                    placeholder={
                      partyType === 'client'
                        ? isAr ? '— اختر العميل أو أضف جديد —' : '— Select client —'
                        : isAr ? '— اختر المقاول أو أضف جديد —' : '— Select subcontractor —'
                    }
                    required
                    onSelect={p => {
                      setPartyId(p.id);
                      setPartyName(p.name);
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="hidden">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'رقم المستخلص' : 'Cert #'}
                  </label>
                  <input
                    type="text"
                    required
                    readOnly
                    disabled
                    value={certificateNumber}
                    title={isAr ? 'رقم المستخلص ثابت ولا يمكن تعديله' : 'Certificate number is fixed and cannot be modified'}
                    className="w-full px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'ترتيب المستخلص' : 'Seq #'}
                  </label>
                  <NumericInput
                    min="1"
                    integerOnly
                    value={sequenceNumber}
                    onChange={val => setSequenceNumber(val || 1)}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-center text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'نوع المستخلص' : 'Type'}
                  </label>
                  <select
                    value={certificateType}
                    onChange={e => setCertificateType(e.target.value as CertificateType)}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="progress">{isAr ? 'مستخلص جاري' : 'Progress'}</option>
                    <option value="final">{isAr ? 'مستخلص ختامي' : 'Final'}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'تاريخ المستخلص' : 'Date'}
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={e => setDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'عن الفترة من' : 'Period From'}
                  </label>
                  <input
                    type="date"
                    value={periodFrom}
                    onChange={e => setPeriodFrom(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'إلى تاريخ' : 'Period To'}
                  </label>
                  <input
                    type="date"
                    value={periodTo}
                    onChange={e => setPeriodTo(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white tabular-nums"
                  />
                </div>
              </div>

              {/* BOQ Project Items Table */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                    {isAr ? 'بنود المشروع وجدول الكميات والأعمال المنفذة (BOQ)' : 'Project BOQ Items & Quantities'}
                  </h3>
                  <button
                    type="button"
                    onClick={handleAddItemLine}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إضافة بند مشروع' : 'Add BOQ Item'}</span>
                  </button>
                </div>

                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                  <table className="w-full text-[11px] text-start">
                    <thead>
                      <tr className="bg-slate-100/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 font-semibold">
                        <th className="py-2 px-2 text-center w-16">{isAr ? 'رقم البند' : 'Code'}</th>
                        <th className="py-2 px-2 text-start min-w-[200px]">{isAr ? 'بيان البند / الأعمال' : 'Item Description'}</th>
                        <th className="py-2 px-2 text-center w-24">{isAr ? 'الوحدة' : 'Unit'}</th>
                        <th className="py-2 px-2 text-center w-20">{isAr ? 'كمية العقد' : 'Contract Qty'}</th>
                        <th className="py-2 px-2 text-end w-24">{isAr ? 'فئة السعر' : 'Unit Price'}</th>
                        <th className="py-2 px-2 text-center w-20 bg-slate-200/40 dark:bg-slate-700/30">{isAr ? 'السابق' : 'Prev Qty'}</th>
                        <th className="py-2 px-2 text-center w-20 bg-indigo-50/70 dark:bg-indigo-950/30">{isAr ? 'الحالي' : 'Curr Qty'}</th>
                        <th className="py-2 px-2 text-center w-20">{isAr ? 'التراكمي' : 'Total Qty'}</th>
                        <th className="py-2 px-2 text-center w-16">{isAr ? 'نسبة %' : '%'}</th>
                        <th className="py-2 px-2 text-end w-24 bg-indigo-50/70 dark:bg-indigo-950/30">{isAr ? 'قيمة الحالي' : 'Curr Amt'}</th>
                        <th className="py-2 px-2 text-end w-24">{isAr ? 'إجمالي البند' : 'Cumul. Amt'}</th>
                        <th className="py-2 px-1.5 w-8"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {computedItems.map((item, idx) => (
                        <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                          <td className="p-1.5">
                            <input
                              type="text"
                              value={item.itemCode}
                              onChange={e => handleItemChange(idx, 'itemCode', e.target.value)}
                              className="w-full px-1.5 py-1 text-center font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded"
                            />
                          </td>
                          <td className="p-1.5">
                            <input
                              type="text"
                              required
                              value={item.description}
                              onChange={e => handleItemChange(idx, 'description', e.target.value)}
                              placeholder={isAr ? 'وصف البند الهندسي أو التنفيذي...' : 'Work item description...'}
                              className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                            />
                          </td>
                          <td className="p-1.5">
                            <select
                              value={item.unit}
                              onChange={e => handleItemChange(idx, 'unit', e.target.value)}
                              className="w-full px-1.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                            >
                              {unitOptions.map(u => (
                                <option key={u} value={u}>
                                  {u}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-1.5">
                            <NumericInput
                              min="0"
                              value={item.contractQuantity}
                              onChange={val => handleItemChange(idx, 'contractQuantity', val)}
                              className="w-full px-1.5 py-1 text-center font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded tabular-nums"
                            />
                          </td>
                          <td className="p-1.5">
                            <NumericInput
                              min="0"
                              value={item.unitPrice}
                              onChange={val => handleItemChange(idx, 'unitPrice', val)}
                              className="w-full px-1.5 py-1 text-end font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded tabular-nums"
                            />
                          </td>
                          <td className="p-1.5 bg-slate-100/40 dark:bg-slate-800/40">
                            <NumericInput
                              min="0"
                              value={item.previousQuantity}
                              onChange={val => handleItemChange(idx, 'previousQuantity', val)}
                              className="w-full px-1.5 py-1 text-center font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded tabular-nums"
                            />
                          </td>
                          <td className="p-1.5 bg-indigo-50/40 dark:bg-indigo-950/20">
                            <NumericInput
                              min="0"
                              value={item.currentQuantity}
                              onChange={val => handleItemChange(idx, 'currentQuantity', val)}
                              className="w-full px-1.5 py-1 text-center font-mono font-bold bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-700 rounded text-indigo-700 dark:text-indigo-300 tabular-nums"
                            />
                          </td>
                          <td className="p-1.5 text-center font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                            {item.cumulativeQuantity}
                          </td>
                          <td className="p-1.5 text-center font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                            {item.completionPercent}%
                          </td>
                          <td className="p-1.5 text-end font-mono font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50/40 dark:bg-indigo-950/20 tabular-nums">
                            {formatCurrency(item.currentAmount)}
                          </td>
                          <td className="p-1.5 text-end font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                            {formatCurrency(item.cumulativeAmount)}
                          </td>
                          <td className="p-1 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveItemLine(idx)}
                              disabled={items.length <= 1}
                              className="text-slate-400 hover:text-rose-500 disabled:opacity-30"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Advances (المقادم), Deductions & Financial Summary Split */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Left: Advance Payment (المقادم), Retentions & Tax */}
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
                    <h4 className="font-bold text-slate-900 dark:text-white">
                      {isAr ? 'المقادم (الدفعة المقدمة) والاستقطاعات والضريبة' : 'Advance Payment, Retentions & Tax'}
                    </h4>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        {isAr ? 'إجمالي المقدم التعاقدي (المقادم)' : 'Total Contract Advance'}
                      </label>
                      <NumericInput
                        min="0"
                        value={advancePaymentTotal}
                        onChange={val => setAdvancePaymentTotal(val)}
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono tabular-nums"
                      />
                      {advancePaymentTotal > 0 && (
                        <p className="text-[10px] text-slate-500 mt-1">
                          {isAr
                            ? `المتبقي من المقدم: ${formatCurrency(remainingAdvanceBalance)}`
                            : `Remaining advance: ${formatCurrency(remainingAdvanceBalance)}`}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        {isAr ? 'استقطاع المقدم (نسبة % / مبلغ)' : 'Advance Deduction (% / Amt)'}
                      </label>
                      <div className="flex items-center gap-1.5">
                        <div className="relative w-20 shrink-0">
                          <NumericInput
                            min="0"
                            max="100"
                            value={advanceDeductionPercent}
                            onChange={val => handleAdvancePercentChange(val)}
                            className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-center tabular-nums"
                          />
                          <span className="absolute top-1/2 -translate-y-1/2 left-1.5 text-[10px] text-slate-400">%</span>
                        </div>
                        <NumericInput
                          min="0"
                          value={advanceDeductionAmount}
                          onChange={val => handleAdvanceAmountChange(val)}
                          className="flex-1 min-w-0 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-end tabular-nums"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        {isAr ? 'تأمين أعمال / ضمان تنفيذ (%)' : 'Retention (%)'}
                      </label>
                      <div className="flex items-center gap-2">
                        <NumericInput
                          min="0"
                          max="100"
                          value={retentionPercent}
                          onChange={val => setRetentionPercent(val)}
                          className="w-20 px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-center tabular-nums"
                        />
                        <span className="text-[11px] font-mono text-rose-600 dark:text-rose-400">
                          (-{formatCurrency(retentionAmount)})
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        {isAr ? 'خصومات / استقطاعات أخرى' : 'Other Deductions'}
                      </label>
                      <NumericInput
                        min="0"
                        value={otherDeductions}
                        onChange={val => setOtherDeductions(val)}
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        {isAr ? 'ضريبة القيمة المضافة (% - 0 لغير الضريبي)' : 'VAT % (0 = Non-Tax)'}
                      </label>
                      <div className="flex items-center gap-2">
                        <NumericInput
                          min="0"
                          max="100"
                          value={taxPercent}
                          onChange={val => setTaxPercent(val)}
                          className="w-20 px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-center tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => setTaxPercent(taxPercent > 0 ? 0 : settings.taxRate)}
                          className="px-2 py-1 text-[10px] font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          {taxPercent > 0
                            ? isAr ? 'جعله غير ضريبي (0%)' : 'Set 0%'
                            : isAr ? `تطبيق ${settings.taxRate}%` : `Apply ${settings.taxRate}%`}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        {isAr ? 'حالة المستخلص' : 'Status'}
                      </label>
                      <select
                        value={status}
                        onChange={e => setStatus(e.target.value as CertificateStatus)}
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      >
                        <option value="draft">{isAr ? 'مسودة' : 'Draft'}</option>
                        <option value="approved">{isAr ? 'معتمد للصرف' : 'Approved'}</option>
                        <option value="partial">{isAr ? 'مسدد جزئياً' : 'Partial'}</option>
                        <option value="paid">{isAr ? 'مسدد بالكامل' : 'Paid'}</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      {isAr ? 'ملاحظات المستخلص والمراجعة الهندسية' : 'Notes & Engineering Remarks'}
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      placeholder={isAr ? 'اعتماد الاستشاري، خصومات ميدانية، تفاصيل المراجعة...' : 'Remarks...'}
                      className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                {/* Right: Certificate Net Summary */}
                <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 flex flex-col justify-between">
                  <div className="space-y-2">
                    <h4 className="font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-700 pb-2">
                      {isAr ? 'الحساب الختامي للمستخلص وما تم دفعه' : 'Certificate Financial Summary'}
                    </h4>

                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>{isAr ? 'إجمالي قيمة الأعمال المنفذة حتى تاريخه (تراكمي):' : 'Total Cumulative Works:'}</span>
                      <span className="font-mono font-semibold tabular-nums">{formatCurrency(totalCumulativeWorks)}</span>
                    </div>

                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>{isAr ? '(-) قيمة الأعمال السابقة (المستخلصات السابقة):' : '(-) Previous Certified Works:'}</span>
                      <span className="font-mono font-semibold tabular-nums">-{formatCurrency(previousWorksAmount)}</span>
                    </div>

                    <div className="flex justify-between font-bold text-slate-900 dark:text-white pt-1 border-t border-slate-200 dark:border-slate-700">
                      <span>{isAr ? '(=) قيمة الأعمال الحالية المستحقة:' : '(=) Current Works Value:'}</span>
                      <span className="font-mono tabular-nums">{formatCurrency(currentWorksAmount)}</span>
                    </div>

                    {resolvedAdvanceDeduction > 0 && (
                      <div className="flex justify-between text-rose-600 dark:text-rose-400">
                        <span>{isAr ? `(-) استقطاع الدفعة المقدمة (${advanceDeductionPercent}%):` : `(-) Advance Recovery:`}</span>
                        <span className="font-mono font-semibold tabular-nums">-{formatCurrency(resolvedAdvanceDeduction)}</span>
                      </div>
                    )}

                    {retentionAmount > 0 && (
                      <div className="flex justify-between text-rose-600 dark:text-rose-400">
                        <span>{isAr ? `(-) تأمين أعمال / ضمان تنفيذ (${retentionPercent}%):` : `(-) Retention (${retentionPercent}%):`}</span>
                        <span className="font-mono font-semibold tabular-nums">-{formatCurrency(retentionAmount)}</span>
                      </div>
                    )}

                    {resolvedOtherDeductions > 0 && (
                      <div className="flex justify-between text-rose-600 dark:text-rose-400">
                        <span>{isAr ? '(-) استقطاعات وخصومات أخرى:' : '(-) Other Deductions:'}</span>
                        <span className="font-mono font-semibold tabular-nums">-{formatCurrency(resolvedOtherDeductions)}</span>
                      </div>
                    )}

                    {taxPercent > 0 && (
                      <div className="flex justify-between text-slate-600 dark:text-slate-400">
                        <span>{isAr ? `(+) ضريبة القيمة المضافة (${taxPercent}%):` : `(+) VAT (${taxPercent}%):`}</span>
                        <span className="font-mono font-semibold tabular-nums">+{formatCurrency(taxAmount)}</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 pt-2 border-t-2 border-slate-300 dark:border-slate-600">
                    <div className="flex justify-between text-sm font-bold text-slate-900 dark:text-white">
                      <span>{isAr ? 'صافي المستخلص المستحق للدفع:' : 'Net Payable Amount:'}</span>
                      <span className="font-mono text-indigo-600 dark:text-indigo-400 tabular-nums">
                        {formatCurrency(netPayable)}
                      </span>
                    </div>

                    <div className="flex justify-between text-slate-500 dark:text-slate-400">
                      <span>{isAr ? 'ما تم دفعه في مستخلصات سابقة بالمشروع:' : 'Prior Certificates Paid:'}</span>
                      <span className="font-mono tabular-nums">{formatCurrency(projectHistory.priorPaid)}</span>
                    </div>

                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                      <span>{isAr ? '(-) ما تم دفعه من هذا المستخلص (الدفوعات):' : '(-) Paid on This Certificate:'}</span>
                      <span className="font-mono tabular-nums">-{formatCurrency(amountPaid)}</span>
                    </div>

                    <div className="flex justify-between text-sm font-bold text-amber-600 dark:text-amber-400 pt-1 border-t border-slate-200 dark:border-slate-700">
                      <span>{isAr ? 'المتبقي للسداد من هذا المستخلص:' : 'Remaining Balance Due:'}</span>
                      <span className="font-mono tabular-nums">{formatCurrency(remainingAmount)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Payments Schedule Section (الدفوعات) */}
              <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white">
                      {isAr ? 'الدفوعات وسجل السداد على المستخلص' : 'Certificate Payments Register'}
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      {isAr
                        ? 'أضف الدفعات المستلمة أو المنصرفة تحت حساب هذا المستخلص ليتم خصمها تلقائياً من الصافي'
                        : 'Add payments settled against this certificate'}
                    </p>
                  </div>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {isAr ? `إجمالي المدفوع: ${formatCurrency(amountPaid)}` : `Total Paid: ${formatCurrency(amountPaid)}`}
                  </span>
                </div>

                {/* Inline Add Payment Bar */}
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
                  <input
                    type="date"
                    value={inlinePayDate}
                    onChange={e => setInlinePayDate(e.target.value)}
                    className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums"
                  />
                  <div className="flex items-center gap-1">
                    <NumericInput
                      min="0"
                      allowBlank
                      value={inlinePayAmount || ''}
                      onChange={val => setInlinePayAmount(val)}
                      placeholder={isAr ? 'مبلغ الدفعة' : 'Amount'}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono tabular-nums"
                    />
                    {remainingAmount > 0 && (
                      <button
                        type="button"
                        onClick={() => setInlinePayAmount(remainingAmount)}
                        className="px-2 py-1.5 text-[10px] font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 rounded-lg hover:bg-indigo-100 whitespace-nowrap"
                        title={isAr ? 'ملء المتبقي بالكامل' : 'Fill remaining'}
                      >
                        {isAr ? 'المتبقي' : 'Full'}
                      </button>
                    )}
                  </div>
                  <SelectOrAdd
                    entityType="payment_method"
                    compact
                    value={resolvePaymentMethodId(inlinePayMethod)}
                    onChange={setInlinePayMethod}
                    options={paymentMethods
                      .filter(pm => pm.isActive || pm.id === inlinePayMethod || pm.code === inlinePayMethod)
                      .map(pm => ({
                        value: pm.id,
                        label: isAr ? pm.nameAr : pm.nameEn || pm.nameAr
                      }))}
                  />
                  <input
                    type="text"
                    value={inlinePayRef}
                    onChange={e => setInlinePayRef(e.target.value)}
                    placeholder={isAr ? 'رقم الحوالة / الشيك / السند' : 'Ref / Cheque #'}
                    className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleAddInlinePayment}
                    disabled={inlinePayAmount <= 0}
                    className="inline-flex items-center justify-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-semibold rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إضافة دفعة' : 'Add Payment'}</span>
                  </button>
                </div>

                {payments.length > 0 ? (
                  <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                    <table className="w-full text-[11px] text-start">
                      <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                        <tr>
                          <th className="py-2 px-3 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                          <th className="py-2 px-3 text-start">{isAr ? 'طريقة السداد' : 'Method'}</th>
                          <th className="py-2 px-3 text-start">{isAr ? 'رقم المرجع' : 'Reference'}</th>
                          <th className="py-2 px-3 text-start">{isAr ? 'ملاحظات' : 'Notes'}</th>
                          <th className="py-2 px-3 text-end">{isAr ? 'المبلغ' : 'Amount'}</th>
                          <th className="py-2 px-2 w-10"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {payments.map(p => (
                          <tr key={p.id}>
                            <td className="py-2 px-3 font-mono">{p.date}</td>
                            <td className="py-2 px-3">{methodLabel(p.method)}</td>
                            <td className="py-2 px-3 font-mono text-slate-500">{p.reference || '—'}</td>
                            <td className="py-2 px-3 text-slate-500">{p.notes || '—'}</td>
                            <td className="py-2 px-3 text-end font-mono font-bold text-emerald-600 dark:text-emerald-400">
                              {formatCurrency(p.amount)}
                            </td>
                            <td className="py-2 px-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleRemoveInlinePayment(p.id)}
                                className="text-slate-400 hover:text-rose-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 text-center py-2">
                    {isAr ? 'لم يتم تسجيل دفعات على هذا المستخلص بعد.' : 'No payments recorded yet.'}
                  </p>
                )}
              </div>

              <AttachmentsField
                attachments={attachments}
                onChange={setAttachments}
                compact
              />

              {saveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{saveNotice}</span>
                </div>
              )}

              {/* Footer Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors"
                >
                  {editingCert ? (isAr ? 'حفظ التعديلات' : 'Save Changes') : (isAr ? 'حفظ المستخلص' : 'Save Certificate')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. QUICK PAYMENT MODAL */}
      {paymentModalCert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex items-start justify-between gap-3 px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <CreditCard className="w-4 h-4 text-emerald-600 shrink-0" />
                <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {isAr
                    ? `تسجيل دفعة للمستخلص: ${paymentModalCert.certificateNumber}`
                    : `Record Payment: ${paymentModalCert.certificateNumber}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPaymentModalCert(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 rounded-lg transition-colors shrink-0"
                aria-label={isAr ? 'إغلاق' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmQuickPayment} className="p-5 space-y-3.5 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-1.5 border border-slate-200 dark:border-slate-700">
                <div className="flex justify-between text-slate-500">
                  <span>{isAr ? 'صافي المستخلص:' : 'Net Payable:'}</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {formatCurrency(paymentModalCert.netPayable)}
                  </span>
                </div>
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>{isAr ? 'ما تم دفعه سابقاً:' : 'Already Paid:'}</span>
                  <span className="font-mono font-semibold">{formatCurrency(paymentModalCert.amountPaid)}</span>
                </div>
                <div className="flex justify-between text-amber-600 dark:text-amber-400 font-bold pt-1 border-t border-slate-200 dark:border-slate-700">
                  <span>{isAr ? 'المتبقي للسداد:' : 'Remaining Due:'}</span>
                  <span className="font-mono">
                    {formatCurrency(Math.max(0, paymentModalCert.netPayable - paymentModalCert.amountPaid))}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'مبلغ الدفعة' : 'Payment Amount'} <span className="text-rose-500">*</span>
                  </label>
                  <NumericInput
                    required
                    min="0.01"
                    value={quickPayAmount}
                    onChange={val => setQuickPayAmount(val)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold text-slate-900 dark:text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'تاريخ الدفعة' : 'Date'}
                  </label>
                  <input
                    type="date"
                    required
                    value={quickPayDate}
                    onChange={e => setQuickPayDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'طريقة الدفع' : 'Method'}
                  </label>
                  <SelectOrAdd
                    entityType="payment_method"
                    required
                    value={resolvePaymentMethodId(quickPayMethod)}
                    onChange={setQuickPayMethod}
                    options={paymentMethods
                      .filter(pm => pm.isActive || pm.id === quickPayMethod || pm.code === quickPayMethod)
                      .map(pm => ({
                        value: pm.id,
                        label: isAr ? pm.nameAr : pm.nameEn || pm.nameAr
                      }))}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'رقم الشيك / الحوالة' : 'Reference #'}
                  </label>
                  <input
                    type="text"
                    value={quickPayRef}
                    onChange={e => setQuickPayRef(e.target.value)}
                    placeholder="TRF / CHK..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'بيان / ملاحظات الدفعة' : 'Payment Notes'}
                </label>
                <input
                  type="text"
                  value={quickPayNotes}
                  onChange={e => setQuickPayNotes(e.target.value)}
                  placeholder={isAr ? 'دفعة تحت حساب المستخلص...' : 'Notes...'}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setPaymentModalCert(null)}
                  className="px-3.5 py-2 font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs"
                >
                  {isAr ? 'تأكيد تسجيل الدفعة' : 'Confirm Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. PRINTABLE CONTRACTING CERTIFICATE SHEET */}
      {printingCert && (
        <DocumentPrintModal
          doc={mapCertificateToPrintable(printingCert, isAr)}
          onClose={() => setPrintingCert(null)}
          titleAr={`معاينة مستخلص المقاولات: ${printingCert.certificateNumber}`}
          titleEn={`Contracting Certificate Preview: ${printingCert.certificateNumber}`}
          elementId="printable-document"
        />
      )}
    </div>
  );
};
