import React, { useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { Client } from '../../types/erp';
import {
  Users,
  Plus,
  Search,
  Phone,
  Mail,
  Building,
  MapPin,
  Trash2,
  Eye,
  FileText,
  Printer,
  X,
  LayoutGrid,
  List,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { SelectionExportBar } from '../Common/SelectionExportBar';
import { SelectOrAdd } from '../Common/SelectOrAdd';
import { SendActionMenu } from '../Common/SendActionMenu';
import {
  CustomFieldsSection,
  buildCustomFieldInitialValues,
  validateRequiredCustomFields
} from '../Common/CustomFieldsSection';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';

export const ClientList: React.FC = () => {
  const {
    clients,
    clientGroups,
    addClient,
    updateClient,
    deleteClient,
    invoices,
    posInvoices,
    paymentEntries,
    journalEntries,
    setPreviewInvoice,
    formatCurrency,
    settings,
    getDocTypeConfig,
    evaluateBuildRules,
    isModuleEnabledForCompany,
    language
  } = useErp();

  const isAr = language === 'ar';
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDue, setFilterDue] = useState<'all' | 'due' | 'clear'>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [selectedClientProfile, setSelectedClientProfile] = useState<Client | null>(null);
  const [confirmDeleteClient, setConfirmDeleteClient] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [clientType, setClientType] = useState<'company' | 'individual'>('company');
  const [groupId, setGroupId] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [taxNumber, setTaxNumber] = useState('');
  const [crn, setCrn] = useState('');
  const [buildingNo, setBuildingNo] = useState('');
  const [streetName, setStreetName] = useState('');
  const [district, setDistrict] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [additionalNo, setAdditionalNo] = useState('');
  const [countryCode, setCountryCode] = useState('SA');
  const [showNationalAddr, setShowNationalAddr] = useState(false);
  const [notes, setNotes] = useState('');
  const [customFields, setCustomFields] = useState<Record<string, string | number | boolean>>({});
  const [formError, setFormError] = useState('');
  const [clientSaveNotice, setClientSaveNotice] = useState('');

  const clientDocCfg = getDocTypeConfig('client');
  const stdOv = (key: string) => clientDocCfg.standardOverrides?.[key] || {};
  const listCustomFields = clientDocCfg.customFields.filter(f => f.showInList);

  const selectedClientStatement = useMemo(() => {
    if (!selectedClientProfile) return null;
    const matchesClient = (id?: string, nameVal?: string) =>
      id === selectedClientProfile.id ||
      (!id &&
        Boolean(nameVal) &&
        (nameVal === selectedClientProfile.name ||
          nameVal === selectedClientProfile.companyName));

    interface ClientStmtRow {
      id: string;
      date: string;
      typeLabelAr: string;
      typeLabelEn: string;
      referenceNo: string;
      description: string;
      debit: number;
      credit: number;
      runningBalance: number;
      status: string;
      invoiceObj?: (typeof invoices)[number];
    }

    const raw: Omit<ClientStmtRow, 'runningBalance'>[] = [];
    const seenInvIds = new Set<string>();
    const seenDocRefs = new Set<string>();

    invoices
      .filter(
        inv =>
          inv.type === 'invoice' &&
          inv.status !== 'draft' &&
          inv.status !== 'cancelled' &&
          matchesClient(inv.clientId, inv.clientName)
      )
      .forEach(inv => {
        seenInvIds.add(inv.id);
        seenDocRefs.add(inv.number);
        const grand = Math.round((Number(inv.grandTotal) || 0) * 100) / 100;
        if (grand === 0) return;
        const isRet = Boolean(inv.isReturn) || grand < 0;
        const absGrand = Math.abs(grand);
        raw.push({
          id: `cstmt-inv-${inv.id}`,
          date: inv.issueDate,
          typeLabelAr: isRet ? 'مرتجع مبيعات' : 'فاتورة مبيعات',
          typeLabelEn: isRet ? 'Sales Return' : 'Sales Invoice',
          referenceNo: inv.number,
          description: isRet
            ? `${isAr ? 'مرتجع مبيعات' : 'Sales Return'}${inv.returnAgainstNo ? ` (${inv.returnAgainstNo})` : ''}`
            : `${isAr ? 'فاتورة مبيعات' : 'Sales Invoice'} (${inv.items.length} ${isAr ? 'بنود' : 'items'})`,
          debit: isRet ? 0 : absGrand,
          credit: isRet ? absGrand : 0,
          status: inv.status,
          invoiceObj: inv
        });
      });

    posInvoices
      .filter(
        p =>
          (p.status === 'paid' || p.status === 'return') &&
          (!p.linkedInvoiceId || !seenInvIds.has(p.linkedInvoiceId)) &&
          matchesClient(p.clientId, p.clientName)
      )
      .forEach(pos => {
        seenDocRefs.add(pos.posInvoiceNo);
        const isRet = pos.status === 'return' || pos.isReturn;
        const absGrand = Math.round(Math.abs(Number(pos.grandTotal) || 0) * 100) / 100;
        if (absGrand === 0) return;
        raw.push({
          id: `cstmt-pos-${pos.id}`,
          date: pos.postingDate,
          typeLabelAr: isRet ? 'مرتجع نقطة بيع' : 'فاتورة نقطة بيع',
          typeLabelEn: isRet ? 'POS Return' : 'POS Invoice',
          referenceNo: pos.posInvoiceNo,
          description: isRet
            ? `${isAr ? 'مرتجع كاشير' : 'POS Return'}`
            : `${isAr ? 'مبيعات نقطة بيع' : 'POS Sale'} (${pos.items.length} ${isAr ? 'أصناف' : 'items'})`,
          debit: isRet ? 0 : absGrand,
          credit: isRet ? absGrand : 0,
          status: pos.status
        });
      });

    const clientPays = paymentEntries.filter(
      p =>
        p.status !== 'draft' &&
        p.status !== 'cancelled' &&
        p.partyType === 'client' &&
        matchesClient(p.partyId, p.partyName)
    );

    clientPays.forEach(pay => {
      seenDocRefs.add(pay.paymentNumber);
      const amt = Math.round((Number(pay.amount) || 0) * 100) / 100;
      if (amt <= 0) return;
      const isReceive = pay.type === 'receive';
      raw.push({
        id: `cstmt-pay-${pay.id}`,
        date: pay.date,
        typeLabelAr: isReceive ? 'سند قبض' : 'سند صرف',
        typeLabelEn: isReceive ? 'Receipt' : 'Refund',
        referenceNo: pay.paymentNumber,
        description:
          pay.remarks ||
          (isReceive
            ? isAr
              ? 'تحصيل دفعة من العميل'
              : 'Payment received from client'
            : isAr
            ? 'رد مبلغ للعميل'
            : 'Refund to client'),
        debit: isReceive ? 0 : amt,
        credit: isReceive ? amt : 0,
        status: pay.status || 'submitted'
      });
    });

    // If invoices have recorded amountPaid without separate PaymentEntry records, include direct invoice collections
    if (clientPays.length === 0) {
      invoices
        .filter(
          inv =>
            inv.type === 'invoice' &&
            inv.status !== 'draft' &&
            inv.status !== 'cancelled' &&
            !inv.isReturn &&
            matchesClient(inv.clientId, inv.clientName) &&
            Number(inv.amountPaid) > 0
        )
        .forEach(inv => {
          const paidAmt = Math.round(Number(inv.amountPaid) * 100) / 100;
          raw.push({
            id: `cstmt-invpaid-${inv.id}`,
            date: inv.issueDate,
            typeLabelAr: 'تحصيل فاتورة',
            typeLabelEn: 'Invoice Payment',
            referenceNo: inv.number,
            description: isAr ? `سداد على الفاتورة ${inv.number}` : `Payment on ${inv.number}`,
            debit: 0,
            credit: paidAmt,
            status: 'paid'
          });
        });
    }

    journalEntries
      .filter(j => j.status === 'submitted' && (!j.reference || !seenDocRefs.has(j.reference)))
      .forEach(je => {
        const needle = (selectedClientProfile.name || '').toLowerCase();
        const jeText = `${je.remarks || ''} ${je.reference || ''}`.toLowerCase();
        const matchesHeader = Boolean(needle && jeText.includes(needle));
        je.lines.forEach((line, idx) => {
          const matchesLine = Boolean(needle && (line.notes || '').toLowerCase().includes(needle));
          const isArAcc =
            line.accountId === settings.defaultReceivableAccountId || line.accountCode === '1130';
          if (!isArAcc || (!matchesHeader && !matchesLine)) return;
          const dr = Math.round((Number(line.debit) || 0) * 100) / 100;
          const cr = Math.round((Number(line.credit) || 0) * 100) / 100;
          if (dr === 0 && cr === 0) return;
          raw.push({
            id: `cstmt-je-${je.id}-${idx}`,
            date: je.postingDate || je.date,
            typeLabelAr: 'قيد محاسبي',
            typeLabelEn: 'Journal Entry',
            referenceNo: je.entryNumber,
            description: line.notes || je.remarks || (isAr ? 'قيد تسوية' : 'Adjustment'),
            debit: dr,
            credit: cr,
            status: 'submitted'
          });
        });
      });

    raw.sort((a, b) => {
      const d = (a.date || '').localeCompare(b.date || '');
      return d !== 0 ? d : a.referenceNo.localeCompare(b.referenceNo);
    });

    let running = 0;
    const rows: ClientStmtRow[] = raw.map(r => {
      running = Math.round((running + r.debit - r.credit) * 100) / 100;
      return { ...r, runningBalance: running };
    });

    const rowTotalDebit = rows.reduce((s, r) => s + r.debit, 0);
    const rowTotalCredit = rows.reduce((s, r) => s + r.credit, 0);
    const totalBilled =
      rows.length > 0 ? rowTotalDebit : Number(selectedClientProfile.totalBilled) || 0;
    const totalPaid =
      rows.length > 0 ? rowTotalCredit : Number(selectedClientProfile.totalPaid) || 0;
    const netBalance =
      rows.length > 0
        ? running
        : Number(selectedClientProfile.balanceDue) || Math.max(0, totalBilled - totalPaid);

    const clientInvs = invoices.filter(
      inv =>
        inv.type === 'invoice' &&
        inv.status !== 'draft' &&
        inv.status !== 'cancelled' &&
        matchesClient(inv.clientId, inv.clientName)
    );

    const recentLinesText = rows
      .slice(-6)
      .map(
        r =>
          `• ${r.date} | ${isAr ? r.typeLabelAr : r.typeLabelEn} #${r.referenceNo}: ${
            r.debit > 0 ? `${isAr ? 'مدين' : 'Dr'} ${formatCurrency(r.debit)}` : `${isAr ? 'دائن' : 'Cr'} ${formatCurrency(r.credit)}`
          }`
      )
      .join('\n');

    const defaultMessage = isAr
      ? [
          `مرحباً ${selectedClientProfile.name}،`,
          `نرفق لكم كشف حسابكم من ${settings.name}:`,
          `• إجمالي الفواتير والحركات (مدين): ${formatCurrency(totalBilled)}`,
          `• إجمالي المدفوعات والمرتجعات (دائن): ${formatCurrency(totalPaid)}`,
          `• الرصيد الصافي الحالي: ${formatCurrency(Math.abs(netBalance))} ${netBalance > 0.005 ? '(مستحق عليكم)' : netBalance < -0.005 ? '(رصيد دائن لكم)' : '(متزن)'}`,
          rows.length > 0 ? `\nأحدث الحركات (${rows.length}):\n${recentLinesText}` : ''
        ]
          .filter(Boolean)
          .join('\n')
      : [
          `Hello ${selectedClientProfile.name},`,
          `Please find your account statement from ${settings.nameEn || settings.name}:`,
          `• Total Billed (Debit): ${formatCurrency(totalBilled)}`,
          `• Total Paid & Credits: ${formatCurrency(totalPaid)}`,
          `• Net Balance: ${formatCurrency(Math.abs(netBalance))} ${netBalance > 0.005 ? '(Receivable)' : netBalance < -0.005 ? '(Advance/Credit)' : '(Settled)'}`,
          rows.length > 0 ? `\nRecent Transactions (${rows.length}):\n${recentLinesText}` : ''
        ]
          .filter(Boolean)
          .join('\n');

    return {
      rows,
      clientInvs,
      totalBilled,
      totalPaid,
      netBalance,
      defaultMessage
    };
  }, [
    selectedClientProfile,
    invoices,
    posInvoices,
    paymentEntries,
    journalEntries,
    settings.defaultReceivableAccountId,
    settings.name,
    settings.nameEn,
    isAr,
    formatCurrency
  ]);

  const openAddModal = () => {
    setEditingClient(null);
    setConfirmDeleteClient(false);
    setFormError('');
    setClientSaveNotice('');
    setName('');
    setClientType('company');
    setGroupId(clientGroups[0]?.id || '');
    setEmail('');
    setPhone('');
    setCity('');
    setAddress('');
    setTaxNumber('');
    setCrn('');
    setBuildingNo('');
    setStreetName('');
    setDistrict('');
    setPostalCode('');
    setAdditionalNo('');
    setCountryCode('SA');
    setShowNationalAddr(false);
    setNotes('');
    setCustomFields(buildCustomFieldInitialValues(clientDocCfg.customFields));
    setIsAddModalOpen(true);
  };

  const openEditModal = (client: Client) => {
    setEditingClient(client);
    setConfirmDeleteClient(false);
    setFormError('');
    setClientSaveNotice('');
    setName(client.name || client.companyName);
    setClientType(client.clientType || (client.companyName ? 'company' : 'individual'));
    setGroupId(client.groupId || '');
    setEmail(client.email);
    setPhone(client.phone);
    setCity(client.city);
    setAddress(client.address);
    setTaxNumber(client.taxNumber);
    setCrn(client.crn || '');
    setBuildingNo(client.buildingNo || '');
    setStreetName(client.streetName || '');
    setDistrict(client.district || '');
    setPostalCode(client.postalCode || '');
    setAdditionalNo(client.additionalNo || '');
    setCountryCode(client.countryCode || 'SA');
    setShowNationalAddr(
      Boolean(client.crn || client.buildingNo || client.streetName || client.district || client.postalCode)
    );
    setNotes(client.notes || '');
    setCustomFields(buildCustomFieldInitialValues(clientDocCfg.customFields, client.customFields));
    setIsAddModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setClientSaveNotice('');
    if (!name.trim()) return;
    if (stdOv('taxNumber').required && !stdOv('taxNumber').hidden && !taxNumber.trim()) {
      setFormError(isAr ? 'الرقم الضريبي للعميل إلزامي حسب تخصيص Build.' : 'Customer VAT number is required per Build customization.');
      return;
    }
    if (stdOv('address').required && !stdOv('address').hidden && !address.trim()) {
      setFormError(isAr ? 'عنوان العميل إلزامي حسب تخصيص Build.' : 'Customer address is required per Build customization.');
      return;
    }
    const cfErr = validateRequiredCustomFields(clientDocCfg.customFields, customFields, isAr);
    if (cfErr) {
      setFormError(cfErr);
      return;
    }

    const defCreditRaw = stdOv('creditLimit').defaultValue;
    const defCreditLimit =
      defCreditRaw !== undefined && defCreditRaw !== '' && Number.isFinite(Number(defCreditRaw))
        ? Math.max(0, Number(defCreditRaw))
        : 50000;
    const defPaymentTerms = String(stdOv('paymentTerms').defaultValue || '') || '30 Days Net';

    const ruleRes = evaluateBuildRules('before_save', 'client', {
      name: name.trim(),
      phone,
      email,
      city,
      address,
      taxNumber,
      notes,
      creditLimit: editingClient ? editingClient.creditLimit : defCreditLimit,
      paymentTerms: editingClient ? editingClient.paymentTerms : defPaymentTerms,
      customFields
    });
    if (ruleRes.blockedError) {
      setFormError(ruleRes.blockedError);
      return;
    }

    const patched = ruleRes.patchedFields || {};
    const finalNotesBase = patched.notes !== undefined ? String(patched.notes) : notes;
    const finalNotes = ruleRes.appendedNote ? [finalNotesBase, ruleRes.appendedNote].filter(Boolean).join('\n') : finalNotesBase;
    const stdKeys = new Set(['notes', 'taxNumber', 'address', 'creditLimit', 'paymentTerms']);
    const cfPatches: Record<string, string | number | boolean> = {};
    Object.entries(patched).forEach(([k, v]) => {
      if (!stdKeys.has(k)) cfPatches[k] = v;
    });
    const mergedCf = { ...customFields, ...cfPatches };

    const pickedGroup = clientGroups.find(g => g.id === groupId);
    const resolvedGroupName = pickedGroup ? (isAr ? pickedGroup.nameAr : pickedGroup.nameEn || pickedGroup.nameAr) : undefined;
    const trimmedName = name.trim();

    const updatedPayload = {
      name: trimmedName,
      companyName: clientType === 'company' ? trimmedName : '',
      clientType,
      groupId: pickedGroup?.id || undefined,
      groupName: resolvedGroupName,
      email,
      phone,
      city,
      address: patched.address !== undefined ? String(patched.address) : address,
      taxNumber: patched.taxNumber !== undefined ? String(patched.taxNumber) : taxNumber,
      crn: crn.trim() || undefined,
      buildingNo: buildingNo.trim() || undefined,
      streetName: streetName.trim() || undefined,
      district: district.trim() || undefined,
      postalCode: postalCode.trim() || undefined,
      additionalNo: additionalNo.trim() || undefined,
      countryCode: (countryCode.trim() || 'SA').toUpperCase(),
      notes: finalNotes,
      customFields: Object.keys(mergedCf).length > 0 ? mergedCf : undefined
    };

    if (editingClient) {
      updateClient(editingClient.id, updatedPayload);
      setEditingClient({ ...editingClient, ...updatedPayload });
    } else {
      const created = addClient({
        ...updatedPayload,
        creditLimit: patched.creditLimit !== undefined ? Number(patched.creditLimit) : defCreditLimit,
        paymentTerms: patched.paymentTerms !== undefined ? String(patched.paymentTerms) : defPaymentTerms
      });
      setEditingClient(created);
    }
    setClientSaveNotice(
      isAr
        ? 'تم حفظ بيانات العميل بنجاح — يمكنك متابعة التعديل أو الإغلاق.'
        : 'Client saved successfully — continue editing or close when ready.'
    );
    setTimeout(() => setClientSaveNotice(''), 3500);
  };

  const filteredClients = clients.filter(c => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone.includes(searchTerm);

    if (!matchesSearch) return false;
    if (filterDue === 'due') return c.balanceDue > 0;
    if (filterDue === 'clear') return c.balanceDue === 0;
    return true;
  });

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const visibleSelectedCount = filteredClients.filter(c => selectedIds.has(c.id)).length;
  const allVisibleSelected = filteredClients.length > 0 && visibleSelectedCount === filteredClients.length;

  const handleToggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredClients.forEach(c => next.delete(c.id));
        return next;
      });
    } else {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredClients.forEach(c => next.add(c.id));
        return next;
      });
    }
  };

  const buildClientsExport = () => {
    const records = getExportRecords(filteredClients, selectedIds);
    const title = isAr ? 'قائمة العملاء' : 'Clients Directory';
    const columns = [
      { header: isAr ? 'اسم العميل' : 'Client Name', key: 'name' },
      { header: isAr ? 'الشركة / المنشأة' : 'Company', key: 'companyName' },
      { header: isAr ? 'الهاتف' : 'Phone', key: 'phone' },
      { header: isAr ? 'البريد الإلكتروني' : 'Email', key: 'email' },
      { header: isAr ? 'المدينة' : 'City', key: 'city' },
      { header: isAr ? 'الرقم الضريبي' : 'VAT #', key: 'taxNumber' },
      { header: isAr ? 'إجمالي الفواتير' : 'Total Billed', key: 'totalBilled' },
      { header: isAr ? 'المبالغ المحصلة' : 'Total Paid', key: 'totalPaid' },
      { header: isAr ? 'الرصيد المتبقي' : 'Balance Due', key: 'balanceDue' }
    ];
    const rows = records.map(c => ({
      name: c.name,
      companyName: c.companyName || '-',
      phone: c.phone || '-',
      email: c.email || '-',
      city: c.city || '-',
      taxNumber: c.taxNumber || '-',
      totalBilled: c.totalBilled,
      totalPaid: c.totalPaid,
      balanceDue: c.balanceDue
    }));
    return { title, columns, rows };
  };

  const handleExportExcel = () => {
    const { title, columns, rows } = buildClientsExport();
    exportToExcel({
      fileName: `clients-${new Date().toISOString().split('T')[0]}`,
      sheetName: title,
      columns,
      rows,
      isAr
    });
  };

  const handleExportPdf = () => {
    const { title, columns, rows } = buildClientsExport();
    triggerPdfExport({
      title,
      companyName: settings.name,
      companyNameEn: settings.nameEn,
      taxNumber: settings.taxNumber,
      isAr,
      columns,
      rows
    });
  };

  const handleDeleteSelected = () => {
    const idsToDelete = filteredClients.filter(c => selectedIds.has(c.id)).map(c => c.id);
    if (idsToDelete.length === 0) return;
    idsToDelete.forEach(id => deleteClient(id));
    setSelectedIds(prev => {
      const next = new Set(prev);
      idsToDelete.forEach(id => next.delete(id));
      return next;
    });
  };

  return (
    <div className="space-y-4">
      {/* Top Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute top-2.5 start-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder={isAr ? 'البحث بالاسم أو الشركة أو الهاتف...' : 'Search client name or phone...'}
            className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:border-indigo-500"
          />
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <button
            onClick={() => setFilterDue('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              filterDue === 'all'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {isAr ? 'جميع العملاء' : 'All Clients'}
          </button>
          <button
            onClick={() => setFilterDue('due')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              filterDue === 'due'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {isAr ? 'عليهم مستحقات' : 'Has Balance'}
          </button>
          <button
            onClick={() => setFilterDue('clear')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              filterDue === 'clear'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {isAr ? 'مسددين' : 'Settled'}
          </button>
        </div>

        {/* View Mode & Add Client Button */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            <button
              onClick={() => setViewMode('table')}
              title={isAr ? 'عرض الجدول' : 'Table View'}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('cards')}
              title={isAr ? 'عرض الكروت' : 'Cards View'}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'cards'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={openAddModal}
            className="flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'إضافة عميل جديد' : 'Add Client'}</span>
          </button>
        </div>
      </div>

      <SelectionExportBar
        totalCount={filteredClients.length}
        selectedCount={visibleSelectedCount}
        onToggleSelectAll={handleToggleSelectAll}
        onClearSelection={() => setSelectedIds(new Set())}
        onExportExcel={handleExportExcel}
        onExportPdf={handleExportPdf}
        onDeleteSelected={handleDeleteSelected}
        isAr={isAr}
      />

      {viewMode === 'cards' ? (
        /* Clients Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredClients.map(client => {
          const isSelected = selectedIds.has(client.id);
          return (
          <div
            key={client.id}
            onClick={() => openEditModal(client)}
            className={`p-5 bg-white dark:bg-slate-900 border rounded-xl space-y-4 transition-colors cursor-pointer ${
              isSelected
                ? 'border-indigo-500 ring-1 ring-indigo-500/30 bg-indigo-50/20 dark:bg-indigo-950/10'
                : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
            }`}
          >
            {/* Header info */}
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onClick={e => e.stopPropagation()}
                  onChange={() => toggleSelect(client.id)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    {client.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {(client.clientType || (client.companyName ? 'company' : 'individual')) === 'individual'
                        ? isAr ? 'فرد' : 'Individual'
                        : isAr ? 'شركة / مؤسسة' : 'Company'}
                    </span>
                    {client.groupName && (
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300">
                        {client.groupName}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              {client.balanceDue > 0 ? (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 tabular-nums">
                  {isAr ? `متبقي: ${formatCurrency(client.balanceDue)}` : `Due: ${formatCurrency(client.balanceDue)}`}
                </span>
              ) : (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                  {isAr ? 'حساب منتظم' : 'Settled'}
                </span>
              )}
            </div>

            {/* Contacts */}
            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              {client.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span dir="ltr">{client.phone}</span>
                </div>
              )}
              {client.email && (
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{client.email}</span>
                </div>
              )}
              {client.city && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{client.city} - {client.address}</span>
                </div>
              )}
              {client.taxNumber && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  {isAr ? 'الرقم الضريبي:' : 'VAT:'} {client.taxNumber}
                </div>
              )}
              {listCustomFields.length > 0 && client.customFields && (
                <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {listCustomFields.map(cf => {
                    const v = client.customFields?.[cf.fieldKey];
                    if (v === undefined || v === '') return null;
                    return (
                      <span key={cf.id}>
                        <strong className="font-semibold text-slate-600 dark:text-slate-300">
                          {isAr ? cf.labelAr : cf.labelEn || cf.labelAr}:
                        </strong>{' '}
                        {typeof v === 'boolean' ? (v ? (isAr ? 'نعم' : 'Yes') : (isAr ? 'لا' : 'No')) : String(v)}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Financial summary numbers */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-slate-400 text-[11px] block">{isAr ? 'إجمالي المبيعات' : 'Total Billed'}</span>
                <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                  {formatCurrency(client.totalBilled)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 text-[11px] block">{isAr ? 'المبالغ المحصلة' : 'Total Paid'}</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatCurrency(client.totalPaid)}
                </span>
              </div>
            </div>
          </div>
          );
        })}
        </div>
      ) : (
        /* Clients Table */
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={handleToggleSelectAll}
                      className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-4 text-start font-semibold">{isAr ? 'العميل / الشركة' : 'Client / Company'}</th>
                  <th className="py-3 px-4 text-start font-semibold">{isAr ? 'الاتصال' : 'Contact'}</th>
                  <th className="py-3 px-4 text-start font-semibold">{isAr ? 'المدينة' : 'City'}</th>
                  {listCustomFields.map(cf => (
                    <th key={cf.id} className="py-3 px-4 text-start font-semibold whitespace-nowrap">
                      {isAr ? cf.labelAr : cf.labelEn || cf.labelAr}
                    </th>
                  ))}
                  <th className="py-3 px-4 text-end font-semibold">{isAr ? 'إجمالي المعاملات' : 'Total Billed'}</th>
                  <th className="py-3 px-4 text-end font-semibold">{isAr ? 'الرصيد المستحق' : 'Balance Due'}</th>
                  <th className="py-3 px-4 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredClients.map(client => {
                  const isSelected = selectedIds.has(client.id);
                  return (
                  <tr
                    key={client.id}
                    onClick={() => openEditModal(client)}
                    className={`transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-50/40 dark:bg-indigo-950/20'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                    }`}
                  >
                    <td className="py-3.5 px-3 text-center" onClick={e => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(client.id)}
                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {client.name}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-slate-500">
                        <span>
                          {(client.clientType || (client.companyName ? 'company' : 'individual')) === 'individual'
                            ? isAr ? 'فرد' : 'Individual'
                            : isAr ? 'شركة / مؤسسة' : 'Company'}
                        </span>
                        {client.groupName && (
                          <span className="px-1.5 py-0.2 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 font-medium">
                            {client.groupName}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                      <div>{client.phone}</div>
                      <div className="text-[11px] text-slate-400">{client.email}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                      {client.city || '—'}
                    </td>
                    {listCustomFields.map(cf => {
                      const val = client.customFields?.[cf.fieldKey];
                      return (
                        <td key={cf.id} className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                          {val === undefined || val === ''
                            ? '—'
                            : typeof val === 'boolean'
                            ? val ? (isAr ? 'نعم' : 'Yes') : (isAr ? 'لا' : 'No')
                            : String(val)}
                        </td>
                      );
                    })}
                    <td className="py-3.5 px-4 text-end font-mono font-medium text-slate-900 dark:text-white tabular-nums">
                      {formatCurrency(client.totalBilled)}
                    </td>
                    <td className="py-3.5 px-4 text-end font-mono font-bold tabular-nums">
                      <span className={client.balanceDue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}>
                        {formatCurrency(client.balanceDue)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {client.balanceDue > 0 ? (
                        <span className="px-2 py-0.5 text-[10px] font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 rounded-full">
                          {isAr ? 'مستحق' : 'Due'}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 rounded-full">
                          {isAr ? 'خالص' : 'Settled'}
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

      {/* Add / Edit Client Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingClient ? (isAr ? 'تعديل بيانات العميل' : 'Edit Client') : (isAr ? 'إضافة عميل جديد' : 'New Client')}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5">
                {editingClient && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const target = editingClient;
                        setIsAddModalOpen(false);
                        setSelectedClientProfile(target);
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 rounded-lg transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{isAr ? 'كشف الحساب' : 'Statement'}</span>
                    </button>
                    {confirmDeleteClient ? (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800">
                        <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                          {isAr ? 'تأكيد الحذف؟' : 'Confirm?'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            deleteClient(editingClient.id);
                            setConfirmDeleteClient(false);
                            setIsAddModalOpen(false);
                          }}
                          className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold"
                        >
                          {isAr ? 'نعم' : 'Yes'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteClient(false)}
                          className="px-2 py-0.5 rounded text-slate-600 dark:text-slate-300 text-[11px]"
                        >
                          {isAr ? 'إلغاء' : 'Cancel'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteClient(true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'حذف' : 'Delete'}</span>
                      </button>
                    )}
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 max-h-[78vh] overflow-y-auto">
              {formError && (
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'اسم العميل *' : 'Client Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder={isAr ? 'أدخل اسم العميل مباشرة...' : 'Enter client name...'}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'نوع العميل' : 'Client Type'}
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setClientType('company')}
                      className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                        clientType === 'company'
                          ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {isAr ? 'شركة / مؤسسة' : 'Company'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setClientType('individual')}
                      className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                        clientType === 'individual'
                          ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {isAr ? 'فرد' : 'Individual'}
                    </button>
                  </div>
                </div>
                <div>
                  <SelectOrAdd
                    entityType="client_group"
                    label={isAr ? 'مجموعة العملاء' : 'Client Group'}
                    value={groupId}
                    onChange={val => setGroupId(val)}
                    options={clientGroups.map(g => ({
                      value: g.id,
                      label: isAr ? g.nameAr : g.nameEn || g.nameAr
                    }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'رقم الهاتف' : 'Phone'}
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="+966 5X XXX XXXX"
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'البريد الإلكتروني' : 'Email'}
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'المدينة' : 'City'}
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={e => setCity(e.target.value)}
                    placeholder={isAr ? 'الرياض، جدة، ...' : 'City'}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                {!stdOv('taxNumber').hidden && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {(isAr ? stdOv('taxNumber').labelAr : stdOv('taxNumber').labelEn) ||
                        (isAr ? 'الرقم الضريبي' : 'Tax / VAT #')}
                      {stdOv('taxNumber').required && <span className="text-rose-500 ms-1">*</span>}
                    </label>
                    <input
                      type="text"
                      required={Boolean(stdOv('taxNumber').required)}
                      value={taxNumber}
                      onChange={e => setTaxNumber(e.target.value)}
                      placeholder="300XXXXXXXXXXX"
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                    />
                  </div>
                )}
              </div>

              {!stdOv('address').hidden && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {(isAr ? stdOv('address').labelAr : stdOv('address').labelEn) ||
                      (isAr ? 'العنوان التفصيلي' : 'Address')}
                    {stdOv('address').required && <span className="text-rose-500 ms-1">*</span>}
                  </label>
                  <input
                    type="text"
                    required={Boolean(stdOv('address').required)}
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              )}

              {/* Collapsible ZATCA B2B Saudi National Address (only when ZATCA is installed) */}
              {isModuleEnabledForCompany('zatca') && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowNationalAddr(v => !v)}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100/70 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{isAr ? 'العنوان الوطني (ZATCA B2B)' : 'ZATCA National Address (B2B)'}</span>
                  </span>
                  <span className="text-[11px] text-slate-500">{showNationalAddr ? (isAr ? 'إخفاء' : 'Hide') : (isAr ? 'توسيع' : 'Expand')}</span>
                </button>
                {showNationalAddr && (
                  <div className="p-3.5 pt-1 border-t border-slate-200 dark:border-slate-700 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'السجل التجاري (CRN)' : 'CR Number'}
                      </label>
                      <input
                        type="text"
                        value={crn}
                        onChange={e => setCrn(e.target.value)}
                        placeholder="1010XXXXXX"
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'رقم المبنى (4 أرقام)' : 'Building No'}
                      </label>
                      <input
                        type="text"
                        value={buildingNo}
                        onChange={e => setBuildingNo(e.target.value)}
                        placeholder="2322"
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'الرمز البريدي (5 أرقام)' : 'Postal Code'}
                      </label>
                      <input
                        type="text"
                        value={postalCode}
                        onChange={e => setPostalCode(e.target.value)}
                        placeholder="12271"
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'اسم الشارع' : 'Street Name'}
                      </label>
                      <input
                        type="text"
                        value={streetName}
                        onChange={e => setStreetName(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'الحي' : 'District'}
                      </label>
                      <input
                        type="text"
                        value={district}
                        onChange={e => setDistrict(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'الرقم الإضافي / الدولة' : 'Add. No / Country'}
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={additionalNo}
                          onChange={e => setAdditionalNo(e.target.value)}
                          placeholder="4567"
                          className="w-full px-2 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          maxLength={2}
                          value={countryCode}
                          onChange={e => setCountryCode(e.target.value.toUpperCase())}
                          placeholder="SA"
                          className="w-12 px-1.5 py-1.5 text-center text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono uppercase text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
              )}

              <CustomFieldsSection
                fields={clientDocCfg.customFields}
                values={customFields}
                onChange={setCustomFields}
                isAr={isAr}
              />

              {clientSaveNotice && (
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{clientSaveNotice}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
                  >
                    {isAr ? 'حفظ' : 'Save'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Client Profile & Statement Modal */}
      {selectedClientProfile && selectedClientStatement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          {/* Off-screen Printable A4 Client Statement DOM node for crisp PDF capture via Send */}
          <div
            aria-hidden="true"
            style={{
              position: 'fixed',
              left: 0,
              top: 0,
              width: 0,
              height: 0,
              overflow: 'hidden',
              pointerEvents: 'none',
              zIndex: -9999
            }}
          >
            <div
              id="client-profile-statement-capture"
              dir={isAr ? 'rtl' : 'ltr'}
              style={{ width: '794px', backgroundColor: '#ffffff', color: '#0f172a' }}
              className="p-8 space-y-6 bg-white text-slate-900"
            >
              <div className="flex justify-between items-start pb-5 border-b-2 border-slate-800">
                <div className="flex items-center gap-4">
                  {settings.logoUrl && (
                    <img
                      src={settings.logoUrl}
                      alt={settings.name}
                      className="w-16 h-16 object-contain rounded-lg border border-slate-200"
                    />
                  )}
                  <div>
                    <h2 className="text-xl font-black text-slate-900">
                      {isAr ? settings.name : settings.nameEn || settings.name}
                    </h2>
                    {settings.nameEn && isAr && <div className="text-xs text-slate-500">{settings.nameEn}</div>}
                    <div className="text-xs text-slate-600 mt-1 flex flex-wrap gap-3">
                      {settings.taxNumber && (
                        <span>
                          {isAr ? 'الرقم الضريبي:' : 'VAT #:'} {settings.taxNumber}
                        </span>
                      )}
                      {settings.phone && <span>{settings.phone}</span>}
                    </div>
                  </div>
                </div>
                <div className="text-end">
                  <span className="inline-block px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-bold">
                    {isAr ? 'كشف حساب العميل' : 'Client Account Statement'}
                  </span>
                  <div className="text-xs text-slate-500 mt-2 font-mono">
                    {isAr ? 'التاريخ:' : 'Date:'} {new Date().toISOString().split('T')[0]}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-500 block">{isAr ? 'العميل:' : 'Client:'}</span>
                  <span className="text-sm font-black text-slate-900">{selectedClientProfile.name}</span>
                  {selectedClientProfile.companyName && selectedClientProfile.companyName !== selectedClientProfile.name && (
                    <span className="block text-slate-600 mt-0.5">{selectedClientProfile.companyName}</span>
                  )}
                  {selectedClientProfile.address && (
                    <span className="block text-slate-500 mt-0.5">{selectedClientProfile.address}</span>
                  )}
                </div>
                <div className="text-end space-y-0.5 text-slate-600">
                  {selectedClientProfile.taxNumber && (
                    <div className="font-mono">
                      {isAr ? 'الرقم الضريبي:' : 'VAT #:'} {selectedClientProfile.taxNumber}
                    </div>
                  )}
                  {selectedClientProfile.phone && (
                    <div className="font-mono" dir="ltr">
                      {selectedClientProfile.phone}
                    </div>
                  )}
                  {selectedClientProfile.email && <div>{selectedClientProfile.email}</div>}
                  {selectedClientProfile.city && <div>{selectedClientProfile.city}</div>}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-lg border border-slate-200">
                  <span className="text-slate-500 block">{isAr ? 'إجمالي المعاملات (مدين)' : 'Total Billed (Dr)'}</span>
                  <strong className="font-mono text-slate-900 mt-1 block">
                    {formatCurrency(selectedClientStatement.totalBilled)}
                  </strong>
                </div>
                <div className="p-3 rounded-lg border border-slate-200">
                  <span className="text-slate-500 block">{isAr ? 'إجمالي المسدد (دائن)' : 'Total Paid (Cr)'}</span>
                  <strong className="font-mono text-emerald-700 mt-1 block">
                    {formatCurrency(selectedClientStatement.totalPaid)}
                  </strong>
                </div>
                <div className="p-3 rounded-lg border-2 border-slate-800 bg-slate-50">
                  <span className="text-slate-700 font-bold block">{isAr ? 'الرصيد الصافي المستحق' : 'Net Balance'}</span>
                  <strong className="font-mono text-slate-900 mt-1 block">
                    {formatCurrency(selectedClientStatement.netBalance)}
                  </strong>
                </div>
              </div>

              <table className="w-full text-xs text-start border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-slate-700">
                    <th className="py-2 px-2.5 border border-slate-300 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                    <th className="py-2 px-2.5 border border-slate-300 text-start">{isAr ? 'النوع' : 'Type'}</th>
                    <th className="py-2 px-2.5 border border-slate-300 text-start">{isAr ? 'المرجع' : 'Ref #'}</th>
                    <th className="py-2 px-2.5 border border-slate-300 text-start">{isAr ? 'البيان' : 'Description'}</th>
                    <th className="py-2 px-2.5 border border-slate-300 text-end">{isAr ? 'مدين' : 'Debit'}</th>
                    <th className="py-2 px-2.5 border border-slate-300 text-end">{isAr ? 'دائن' : 'Credit'}</th>
                    <th className="py-2 px-2.5 border border-slate-300 text-end">{isAr ? 'الرصيد' : 'Balance'}</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedClientStatement.rows.length === 0 ? (
                    <tr>
                      <td className="py-2 px-2.5 border border-slate-300 font-mono">
                        {new Date().toISOString().split('T')[0]}
                      </td>
                      <td className="py-2 px-2.5 border border-slate-300">{isAr ? 'ملخص الحساب' : 'Summary'}</td>
                      <td className="py-2 px-2.5 border border-slate-300 font-mono">—</td>
                      <td className="py-2 px-2.5 border border-slate-300">
                        {isAr ? 'الرصيد المسجل بحساب العميل' : 'Recorded Client Account Balance'}
                      </td>
                      <td className="py-2 px-2.5 border border-slate-300 text-end font-mono">
                        {formatCurrency(selectedClientStatement.totalBilled)}
                      </td>
                      <td className="py-2 px-2.5 border border-slate-300 text-end font-mono">
                        {formatCurrency(selectedClientStatement.totalPaid)}
                      </td>
                      <td className="py-2 px-2.5 border border-slate-300 text-end font-mono font-bold">
                        {formatCurrency(selectedClientStatement.netBalance)}
                      </td>
                    </tr>
                  ) : (
                    selectedClientStatement.rows.map(row => (
                      <tr key={row.id}>
                        <td className="py-2 px-2.5 border border-slate-300 font-mono whitespace-nowrap">{row.date}</td>
                        <td className="py-2 px-2.5 border border-slate-300 whitespace-nowrap">
                          {isAr ? row.typeLabelAr : row.typeLabelEn}
                        </td>
                        <td className="py-2 px-2.5 border border-slate-300 font-mono whitespace-nowrap">
                          {row.referenceNo}
                        </td>
                        <td className="py-2 px-2.5 border border-slate-300">{row.description}</td>
                        <td className="py-2 px-2.5 border border-slate-300 text-end font-mono">
                          {row.debit > 0 ? formatCurrency(row.debit) : '—'}
                        </td>
                        <td className="py-2 px-2.5 border border-slate-300 text-end font-mono">
                          {row.credit > 0 ? formatCurrency(row.credit) : '—'}
                        </td>
                        <td className="py-2 px-2.5 border border-slate-300 text-end font-mono font-bold">
                          {formatCurrency(row.runningBalance)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100 font-bold">
                    <td colSpan={4} className="py-2.5 px-2.5 border border-slate-300">
                      {isAr ? 'الإجمالي والرصيد النهائي' : 'Grand Totals'}
                    </td>
                    <td className="py-2.5 px-2.5 border border-slate-300 text-end font-mono">
                      {formatCurrency(selectedClientStatement.totalBilled)}
                    </td>
                    <td className="py-2.5 px-2.5 border border-slate-300 text-end font-mono">
                      {formatCurrency(selectedClientStatement.totalPaid)}
                    </td>
                    <td className="py-2.5 px-2.5 border border-slate-300 text-end font-mono">
                      {formatCurrency(selectedClientStatement.netBalance)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                  {selectedClientProfile.name}
                </h3>
                <p className="text-xs text-slate-500 truncate">
                  {[
                    selectedClientProfile.companyName,
                    selectedClientProfile.phone,
                    selectedClientProfile.email
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    triggerPdfExport({
                      title: isAr
                        ? `كشف حساب العميل — ${selectedClientProfile.name}`
                        : `Client Statement — ${selectedClientProfile.name}`,
                      subtitle: [
                        selectedClientProfile.phone,
                        selectedClientProfile.email,
                        `${isAr ? 'الرصيد:' : 'Balance:'} ${formatCurrency(selectedClientStatement.netBalance)}`
                      ]
                        .filter(Boolean)
                        .join(' | '),
                      companyName: isAr ? settings.name : settings.nameEn || settings.name,
                      companyNameEn: settings.nameEn,
                      taxNumber: settings.taxNumber,
                      isAr,
                      columns: [
                        { header: isAr ? 'التاريخ' : 'Date', key: 'date' },
                        { header: isAr ? 'النوع' : 'Type', key: 'type' },
                        { header: isAr ? 'المرجع' : 'Ref #', key: 'ref' },
                        { header: isAr ? 'البيان' : 'Description', key: 'desc' },
                        { header: isAr ? 'مدين' : 'Debit', key: 'debit' },
                        { header: isAr ? 'دائن' : 'Credit', key: 'credit' },
                        { header: isAr ? 'الرصيد' : 'Balance', key: 'balance' }
                      ],
                      rows:
                        selectedClientStatement.rows.length > 0
                          ? selectedClientStatement.rows.map(r => ({
                              date: r.date,
                              type: isAr ? r.typeLabelAr : r.typeLabelEn,
                              ref: r.referenceNo,
                              desc: r.description,
                              debit: r.debit,
                              credit: r.credit,
                              balance: r.runningBalance
                            }))
                          : [
                              {
                                date: new Date().toISOString().split('T')[0],
                                type: isAr ? 'ملخص الحساب' : 'Summary',
                                ref: '—',
                                desc: isAr ? 'الرصيد المسجل بحساب العميل' : 'Recorded Client Account Balance',
                                debit: selectedClientStatement.totalBilled,
                                credit: selectedClientStatement.totalPaid,
                                balance: selectedClientStatement.netBalance
                              }
                            ]
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{isAr ? 'طباعة' : 'Print'}</span>
                </button>
                <SendActionMenu
                  docType="client"
                  getPayload={() => ({
                    docData: {
                      ...(selectedClientProfile as unknown as Record<string, unknown>),
                      clientName: selectedClientProfile.name,
                      grandTotal: selectedClientStatement.netBalance,
                      totalBilled: selectedClientStatement.totalBilled,
                      totalPaid: selectedClientStatement.totalPaid,
                      balanceDue: selectedClientStatement.netBalance,
                      statementRows: selectedClientStatement.rows.map(r => ({
                        name: `${r.date} — ${isAr ? r.typeLabelAr : r.typeLabelEn} (${r.referenceNo})`,
                        qty: 1,
                        rate: r.debit > 0 ? r.debit : r.credit,
                        total: r.runningBalance
                      }))
                    },
                    referenceId: selectedClientProfile.id,
                    referenceName: isAr
                      ? `كشف حساب - ${selectedClientProfile.name}`
                      : `Statement - ${selectedClientProfile.name}`,
                    defaultPhone: selectedClientProfile.phone || '',
                    defaultEmail: selectedClientProfile.email || '',
                    defaultRecipientName: selectedClientProfile.name,
                    defaultMessage: selectedClientStatement.defaultMessage,
                    printableElementId: 'client-profile-statement-capture',
                    pdfPaperSize: 'A4'
                  })}
                />
                <button
                  onClick={() => setSelectedClientProfile(null)}
                  className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto mt-4 space-y-4">
              {/* Financial Stats Bar */}
              <div className="grid grid-cols-3 gap-3 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 text-center">
                <div>
                  <span className="text-[11px] text-slate-400 block">{isAr ? 'إجمالي المعاملات' : 'Total Invoiced'}</span>
                  <span className="font-bold text-xs text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(selectedClientStatement.totalBilled)}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">{isAr ? 'المسدد والمرتجعات' : 'Paid & Credits'}</span>
                  <span className="font-bold text-xs text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {formatCurrency(selectedClientStatement.totalPaid)}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">{isAr ? 'الرصيد الصافي' : 'Net Balance'}</span>
                  <span className="font-bold text-xs text-amber-600 dark:text-amber-400 tabular-nums">
                    {formatCurrency(selectedClientStatement.netBalance)}
                  </span>
                </div>
              </div>

              {/* Statement Table for this Client */}
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-2">
                  {isAr ? 'كشف حساب الحركات والفواتير' : 'Account Statement & Invoices'}
                </h4>
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                  <table className="w-full text-xs text-start">
                    <thead>
                      <tr className="bg-slate-100/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        <th className="py-2 px-3 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                        <th className="py-2 px-3 text-start">{isAr ? 'النوع' : 'Type'}</th>
                        <th className="py-2 px-3 text-start">{isAr ? 'المرجع' : 'Ref #'}</th>
                        <th className="py-2 px-3 text-end">{isAr ? 'مدين' : 'Debit'}</th>
                        <th className="py-2 px-3 text-end">{isAr ? 'دائن' : 'Credit'}</th>
                        <th className="py-2 px-3 text-end">{isAr ? 'الرصيد' : 'Balance'}</th>
                        <th className="py-2 px-3 text-center">{isAr ? 'معاينة' : 'View'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {selectedClientStatement.rows.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-6 text-center text-slate-400">
                            {isAr ? 'لا توجد فواتير أو حركات مسجلة لهذا العميل بعد' : 'No transactions for this client yet'}
                          </td>
                        </tr>
                      ) : (
                        selectedClientStatement.rows.map(row => (
                          <tr key={row.id}>
                            <td className="py-2 px-3 tabular-nums whitespace-nowrap">{row.date}</td>
                            <td className="py-2 px-3 whitespace-nowrap">{isAr ? row.typeLabelAr : row.typeLabelEn}</td>
                            <td className="py-2 px-3 font-mono whitespace-nowrap">{row.referenceNo}</td>
                            <td className="py-2 px-3 text-end font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                              {row.debit > 0 ? formatCurrency(row.debit) : '—'}
                            </td>
                            <td className="py-2 px-3 text-end font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                              {row.credit > 0 ? formatCurrency(row.credit) : '—'}
                            </td>
                            <td className="py-2 px-3 text-end font-mono font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                              {formatCurrency(row.runningBalance)}
                            </td>
                            <td className="py-2 px-3 text-center">
                              {row.invoiceObj ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedClientProfile(null);
                                    setPreviewInvoice(row.invoiceObj!);
                                  }}
                                  className="text-indigo-600 dark:text-indigo-400 hover:underline"
                                >
                                  {isAr ? 'طباعة' : 'Print'}
                                </button>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
