import React, { useMemo, useState } from 'react';
import {
  Building2,
  Layers,
  ClipboardList,
  Plus,
  Trash2,
  X,
  Percent,
  CheckCircle2,
  Search
} from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import {
  AppointmentType,
  AppointmentTypeServiceItem,
  HealthcareServiceUnit,
  MedicalDepartment
} from '../../types/erp';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { NumericInput } from '../../components/Common/NumericInput';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';

type SetupSection = 'units' | 'departments' | 'appointments';

export const ServicesSetupTab: React.FC = () => {
  const {
    healthcareServiceUnits,
    addHealthcareServiceUnit,
    updateHealthcareServiceUnit,
    deleteHealthcareServiceUnit,
    medicalDepartments,
    addMedicalDepartment,
    updateMedicalDepartment,
    deleteMedicalDepartment,
    appointmentTypes,
    addAppointmentType,
    updateAppointmentType,
    deleteAppointmentType,
    inventory,
    addInventoryItem,
    chartOfAccounts,
    settings,
    language,
    formatCurrency,
    hasPermission,
    getDocTypeConfig
  } = useErp();

  const isAr = language === 'ar';
  const canCreate = hasPermission('healthcare', 'create');
  const canEdit = hasPermission('healthcare', 'edit');
  const canDelete = hasPermission('healthcare', 'delete');

  const unitDocCfg = getDocTypeConfig('healthcare_service_unit');
  const unitStdOv = (key: string) => unitDocCfg.standardOverrides?.[key] || {};
  const showStaffDisc = !unitStdOv('staffDiscountPercent').hidden;
  const showChildrenDisc = !unitStdOv('staffChildrenDiscountPercent').hidden;
  const showProviderDisc = !unitStdOv('serviceProviderDiscountPercent').hidden;
  const visibleDiscountCount =
    (showStaffDisc ? 1 : 0) + (showChildrenDisc ? 1 : 0) + (showProviderDisc ? 1 : 0);

  const staffDiscLabel =
    (isAr ? unitStdOv('staffDiscountPercent').labelAr : unitStdOv('staffDiscountPercent').labelEn) ||
    (isAr ? 'خصم العاملين %' : 'Staff Discount %');
  const childrenDiscLabel =
    (isAr
      ? unitStdOv('staffChildrenDiscountPercent').labelAr
      : unitStdOv('staffChildrenDiscountPercent').labelEn) ||
    (isAr ? 'خصم أقارب العاملين %' : 'Relatives Discount %');
  const providerDiscLabel =
    (isAr
      ? unitStdOv('serviceProviderDiscountPercent').labelAr
      : unitStdOv('serviceProviderDiscountPercent').labelEn) ||
    (isAr ? 'خصم مؤدي الخدمات %' : 'Service Provider Discount %');

  const [section, setSection] = useState<SetupSection>('units');
  const [search, setSearch] = useState('');
  const [selectedUnitIds, setSelectedUnitIds] = useState<Set<string>>(new Set());
  const [selectedAptIds, setSelectedAptIds] = useState<Set<string>>(new Set());
  const [selectedDeptIds, setSelectedDeptIds] = useState<Set<string>>(new Set());

  // Service Unit Modal State
  const [unitModalOpen, setUnitModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<HealthcareServiceUnit | null>(null);
  const [unitSaveNotice, setUnitSaveNotice] = useState<string | null>(null);
  const [confirmDeleteUnit, setConfirmDeleteUnit] = useState(false);
  const [unitForm, setUnitForm] = useState({
    name: '',
    departmentId: '',
    allowAppointments: true,
    staffDiscountPercent: 0,
    staffChildrenDiscountPercent: 0,
    serviceProviderDiscountPercent: 0,
    isActive: true
  });

  // Department Modal State
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<MedicalDepartment | null>(null);
  const [deptSaveNotice, setDeptSaveNotice] = useState<string | null>(null);
  const [confirmDeleteDept, setConfirmDeleteDept] = useState(false);
  const [deptForm, setDeptForm] = useState({
    name: '',
    nameEn: '',
    description: '',
    isActive: true
  });

  // Appointment Type Modal State
  const [aptModalOpen, setAptModalOpen] = useState(false);
  const [editingApt, setEditingApt] = useState<AppointmentType | null>(null);
  const [aptSaveNotice, setAptSaveNotice] = useState<string | null>(null);
  const [confirmDeleteApt, setConfirmDeleteApt] = useState(false);
  const [aptForm, setAptForm] = useState<{
    name: string;
    allowBookingFor: 'Service Unit' | 'Department' | 'Practitioner';
    defaultDuration: number;
    isActive: boolean;
    serviceItems: AppointmentTypeServiceItem[];
  }>({
    name: '',
    allowBookingFor: 'Service Unit',
    defaultDuration: 15,
    isActive: true,
    serviceItems: []
  });

  // Quick billing service item creation inline inside Appointment Type modal
  const [quickItemName, setQuickItemName] = useState('');
  const [quickItemPrice, setQuickItemPrice] = useState(150);
  const [showQuickItemBox, setShowQuickItemBox] = useState(false);

  const serviceBillingItems = useMemo(
    () => inventory.filter(i => i.type === 'service' || i.category === 'خدمات طبية' || i.sku.startsWith('HC-')),
    [inventory]
  );

  const incomeAccounts = useMemo(
    () => chartOfAccounts.filter(a => a.rootType === 'Income' && !a.isGroup),
    [chartOfAccounts]
  );

  const openUnitModal = (unit?: HealthcareServiceUnit) => {
    setUnitSaveNotice(null);
    setConfirmDeleteUnit(false);
    if (unit) {
      setEditingUnit(unit);
      setUnitForm({
        name: unit.name,
        departmentId: unit.departmentId || '',
        allowAppointments: unit.allowAppointments,
        staffDiscountPercent: unit.staffDiscountPercent,
        staffChildrenDiscountPercent: unit.staffChildrenDiscountPercent,
        serviceProviderDiscountPercent: unit.serviceProviderDiscountPercent ?? 0,
        isActive: unit.isActive
      });
    } else {
      setEditingUnit(null);
      setUnitForm({
        name: '',
        departmentId: medicalDepartments[0]?.id || '',
        allowAppointments: true,
        staffDiscountPercent:
          unitStdOv('staffDiscountPercent').defaultValue !== undefined
            ? Number(unitStdOv('staffDiscountPercent').defaultValue)
            : 25,
        staffChildrenDiscountPercent:
          unitStdOv('staffChildrenDiscountPercent').defaultValue !== undefined
            ? Number(unitStdOv('staffChildrenDiscountPercent').defaultValue)
            : 15,
        serviceProviderDiscountPercent:
          unitStdOv('serviceProviderDiscountPercent').defaultValue !== undefined
            ? Number(unitStdOv('serviceProviderDiscountPercent').defaultValue)
            : 15,
        isActive: true
      });
    }
    setUnitModalOpen(true);
  };

  const saveUnit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingUnit && !canEdit) return;
    if (!editingUnit && !canCreate) return;
    if (!unitForm.name.trim()) return;
    const dept = medicalDepartments.find(d => d.id === unitForm.departmentId);
    const payload = {
      name: unitForm.name.trim(),
      departmentId: unitForm.departmentId || undefined,
      departmentName: dept?.name || undefined,
      allowAppointments: unitForm.allowAppointments,
      staffDiscountPercent: Number(unitForm.staffDiscountPercent) || 0,
      staffChildrenDiscountPercent: Number(unitForm.staffChildrenDiscountPercent) || 0,
      serviceProviderDiscountPercent: Number(unitForm.serviceProviderDiscountPercent) || 0,
      isActive: unitForm.isActive
    };
    if (editingUnit) {
      updateHealthcareServiceUnit(editingUnit.id, payload);
      setEditingUnit({ ...editingUnit, ...payload });
    } else {
      const created = addHealthcareServiceUnit(payload);
      setEditingUnit(created);
    }
    setUnitSaveNotice('تم حفظ بيانات وحدة الخدمات بنجاح');
  };

  const openDeptModal = (dept?: MedicalDepartment) => {
    setDeptSaveNotice(null);
    setConfirmDeleteDept(false);
    if (dept) {
      setEditingDept(dept);
      setDeptForm({
        name: dept.name,
        nameEn: dept.nameEn || '',
        description: dept.description || '',
        isActive: dept.isActive
      });
    } else {
      setEditingDept(null);
      setDeptForm({ name: '', nameEn: '', description: '', isActive: true });
    }
    setDeptModalOpen(true);
  };

  const saveDept = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingDept && !canEdit) return;
    if (!editingDept && !canCreate) return;
    if (!deptForm.name.trim()) return;
    if (editingDept) {
      updateMedicalDepartment(editingDept.id, deptForm);
      setEditingDept({ ...editingDept, ...deptForm });
    } else {
      const created = addMedicalDepartment(deptForm);
      setEditingDept(created);
    }
    setDeptSaveNotice('تم حفظ بيانات القسم الطبي بنجاح');
  };

  const openAptModal = (apt?: AppointmentType) => {
    setAptSaveNotice(null);
    setConfirmDeleteApt(false);
    const defUnit = healthcareServiceUnits[0];
    const defItem = serviceBillingItems[0] || inventory[0];
    const defAcc = incomeAccounts[0];

    if (apt) {
      setEditingApt(apt);
      setAptForm({
        name: apt.name,
        allowBookingFor: apt.allowBookingFor,
        defaultDuration: apt.defaultDuration,
        isActive: apt.isActive,
        serviceItems: apt.serviceItems.map(s => ({ ...s }))
      });
    } else {
      setEditingApt(null);
      setAptForm({
        name: '',
        allowBookingFor: 'Service Unit',
        defaultDuration: 15,
        isActive: true,
        serviceItems: [
          {
            id: `atsi-${Date.now()}`,
            dt: 'Healthcare Service Unit',
            dn: defUnit?.id || '',
            billingItemId: defItem?.id || '',
            billingItemName: defItem?.name || '',
            rate: defItem?.salePrice || 150,
            incomeAccountId: defAcc?.id || '',
            incomeAccountName: defAcc?.nameAr || ''
          }
        ]
      });
    }
    setShowQuickItemBox(false);
    setAptModalOpen(true);
  };

  const addAptServiceLine = () => {
    const defUnit = healthcareServiceUnits[0];
    const defItem = serviceBillingItems[0] || inventory[0];
    const defAcc = incomeAccounts[0];
    setAptForm(prev => ({
      ...prev,
      serviceItems: [
        ...prev.serviceItems,
        {
          id: `atsi-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          dt: prev.allowBookingFor === 'Department' ? 'Medical Department' : 'Healthcare Service Unit',
          dn: prev.allowBookingFor === 'Department' ? medicalDepartments[0]?.id || '' : defUnit?.id || '',
          billingItemId: defItem?.id || '',
          billingItemName: defItem?.name || '',
          rate: defItem?.salePrice || 0,
          incomeAccountId: defAcc?.id || '',
          incomeAccountName: defAcc?.nameAr || ''
        }
      ]
    }));
  };

  const updateAptServiceLine = (rowId: string, patch: Partial<AppointmentTypeServiceItem>) => {
    setAptForm(prev => ({
      ...prev,
      serviceItems: prev.serviceItems.map(r => (r.id === rowId ? { ...r, ...patch } : r))
    }));
  };

  const handleQuickCreateBillingItem = () => {
    if (!quickItemName.trim()) return;
    const created = addInventoryItem({
      sku: `HC-${Date.now().toString().slice(-4)}`,
      name: quickItemName.trim(),
      type: 'service',
      category: 'خدمات طبية',
      unit: 'خدمة',
      salePrice: Number(quickItemPrice) || 0,
      costPrice: 0,
      stockQuantity: 0,
      minStockAlert: 0,
      isActive: true
    });
    if (aptForm.serviceItems.length > 0) {
      const last = aptForm.serviceItems[aptForm.serviceItems.length - 1];
      updateAptServiceLine(last.id, {
        billingItemId: created.id,
        billingItemName: created.name,
        rate: created.salePrice
      });
    }
    setQuickItemName('');
    setShowQuickItemBox(false);
  };

  const saveApt = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingApt && !canEdit) return;
    if (!editingApt && !canCreate) return;
    if (!aptForm.name.trim()) return;
    if (editingApt) {
      updateAppointmentType(editingApt.id, aptForm);
      setEditingApt({ ...editingApt, ...aptForm });
    } else {
      const created = addAppointmentType(aptForm);
      setEditingApt(created);
    }
    setAptSaveNotice('تم حفظ بيانات الخدمة الطبية بنجاح');
  };

  const filteredUnits = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return healthcareServiceUnits;
    return healthcareServiceUnits.filter(
      u => u.name.toLowerCase().includes(q) || (u.departmentName || '').toLowerCase().includes(q)
    );
  }, [healthcareServiceUnits, search]);

  const filteredAppointments = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return appointmentTypes;
    return appointmentTypes.filter(
      a =>
        a.name.toLowerCase().includes(q) ||
        a.serviceItems.some(
          si =>
            si.billingItemName.toLowerCase().includes(q) ||
            (si.incomeAccountName || '').toLowerCase().includes(q)
        )
    );
  }, [appointmentTypes, search]);

  const filteredDepartments = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return medicalDepartments;
    return medicalDepartments.filter(
      d =>
        d.name.toLowerCase().includes(q) ||
        (d.nameEn || '').toLowerCase().includes(q) ||
        (d.description || '').toLowerCase().includes(q)
    );
  }, [medicalDepartments, search]);

  // Selection & Export: Units
  const visibleSelectedUnitCount = filteredUnits.filter(u => selectedUnitIds.has(u.id)).length;
  const allUnitsSelected = filteredUnits.length > 0 && visibleSelectedUnitCount === filteredUnits.length;

  const toggleSelectUnit = (id: string) => {
    setSelectedUnitIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllUnits = () => {
    setSelectedUnitIds(prev => {
      const next = new Set(prev);
      if (allUnitsSelected) filteredUnits.forEach(u => next.delete(u.id));
      else filteredUnits.forEach(u => next.add(u.id));
      return next;
    });
  };

  const handleExportUnits = (format: 'excel' | 'pdf') => {
    const records = getExportRecords(filteredUnits, selectedUnitIds);
    const title = isAr ? 'وحدات الخدمات الطبية والخصومات' : 'Healthcare Service Units';
    const columns = [
      { header: isAr ? 'اسم وحدة الخدمات' : 'Service Unit', key: 'name' },
      { header: isAr ? 'القسم الطبي' : 'Department', key: 'departmentName' },
      ...(showStaffDisc ? [{ header: staffDiscLabel, key: 'staffDiscountPercent' }] : []),
      ...(showChildrenDisc ? [{ header: childrenDiscLabel, key: 'staffChildrenDiscountPercent' }] : []),
      ...(showProviderDisc ? [{ header: providerDiscLabel, key: 'serviceProviderDiscountPercent' }] : []),
      { header: isAr ? 'الحجوزات' : 'Appointments', key: 'allowAppointments' }
    ];
    const rows = records.map(u => ({
      name: u.name,
      departmentName: u.departmentName || '-',
      staffDiscountPercent: `${u.staffDiscountPercent}%`,
      staffChildrenDiscountPercent: `${u.staffChildrenDiscountPercent}%`,
      serviceProviderDiscountPercent: `${u.serviceProviderDiscountPercent ?? 0}%`,
      allowAppointments: u.allowAppointments ? (isAr ? 'مسموح' : 'Allowed') : isAr ? 'معطل' : 'Disabled'
    }));
    if (format === 'excel') {
      exportToExcel({
        fileName: `healthcare_service_units_${new Date().toISOString().split('T')[0]}`,
        sheetName: title,
        columns,
        rows,
        isAr
      });
    } else {
      triggerPdfExport({
        title,
        companyName: settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber,
        isAr,
        columns,
        rows
      });
    }
  };

  // Selection & Export: Appointments
  const visibleSelectedAptCount = filteredAppointments.filter(a => selectedAptIds.has(a.id)).length;
  const allAptsSelected =
    filteredAppointments.length > 0 && visibleSelectedAptCount === filteredAppointments.length;

  const toggleSelectApt = (id: string) => {
    setSelectedAptIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllApts = () => {
    setSelectedAptIds(prev => {
      const next = new Set(prev);
      if (allAptsSelected) filteredAppointments.forEach(a => next.delete(a.id));
      else filteredAppointments.forEach(a => next.add(a.id));
      return next;
    });
  };

  const handleExportApts = (format: 'excel' | 'pdf') => {
    const records = getExportRecords(filteredAppointments, selectedAptIds);
    const title = isAr ? 'الخدمات الطبية والأسعار' : 'Medical Services & Pricing';
    const columns = [
      { header: isAr ? 'اسم الخدمة / الموعد' : 'Service Name', key: 'name' },
      { header: isAr ? 'نطاق الحجز' : 'Booking For', key: 'allowBookingFor' },
      { header: isAr ? 'المدة (دقيقة)' : 'Duration (Min)', key: 'defaultDuration' },
      { header: isAr ? 'الوحدات والأسعار وحسابات الإيراد' : 'Units, Rates & Accounts', key: 'details' }
    ];
    const rows = records.map(apt => ({
      name: apt.name,
      allowBookingFor:
        apt.allowBookingFor === 'Service Unit'
          ? 'وحدة خدمات'
          : apt.allowBookingFor === 'Department'
          ? 'قسم طبي'
          : 'طبيب',
      defaultDuration: apt.defaultDuration,
      details: apt.serviceItems
        .map(si => {
          const targetName =
            healthcareServiceUnits.find(u => u.id === si.dn)?.name ||
            medicalDepartments.find(d => d.id === si.dn)?.name ||
            si.dn;
          return `${targetName} (${si.billingItemName}: ${si.rate})`;
        })
        .join(' | ')
    }));
    if (format === 'excel') {
      exportToExcel({
        fileName: `healthcare_services_${new Date().toISOString().split('T')[0]}`,
        sheetName: title,
        columns,
        rows,
        isAr
      });
    } else {
      triggerPdfExport({
        title,
        companyName: settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber,
        isAr,
        columns,
        rows
      });
    }
  };

  // Selection & Export: Departments
  const visibleSelectedDeptCount = filteredDepartments.filter(d => selectedDeptIds.has(d.id)).length;
  const allDeptsSelected =
    filteredDepartments.length > 0 && visibleSelectedDeptCount === filteredDepartments.length;

  const toggleSelectDept = (id: string) => {
    setSelectedDeptIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllDepts = () => {
    setSelectedDeptIds(prev => {
      const next = new Set(prev);
      if (allDeptsSelected) filteredDepartments.forEach(d => next.delete(d.id));
      else filteredDepartments.forEach(d => next.add(d.id));
      return next;
    });
  };

  const handleExportDepts = (format: 'excel' | 'pdf') => {
    const records = getExportRecords(filteredDepartments, selectedDeptIds);
    const title = isAr ? 'الأقسام الطبية' : 'Medical Departments';
    const columns = [
      { header: isAr ? 'اسم القسم الطبي' : 'Department Name', key: 'name' },
      { header: isAr ? 'الاسم بالإنجليزية' : 'Name (EN)', key: 'nameEn' },
      { header: isAr ? 'الوصف' : 'Description', key: 'description' },
      { header: isAr ? 'الحالة' : 'Status', key: 'status' }
    ];
    const rows = records.map(d => ({
      name: d.name,
      nameEn: d.nameEn || '-',
      description: d.description || '-',
      status: d.isActive ? (isAr ? 'نشط' : 'Active') : isAr ? 'غير نشط' : 'Inactive'
    }));
    if (format === 'excel') {
      exportToExcel({
        fileName: `medical_departments_${new Date().toISOString().split('T')[0]}`,
        sheetName: title,
        columns,
        rows,
        isAr
      });
    } else {
      triggerPdfExport({
        title,
        companyName: settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber,
        isAr,
        columns,
        rows
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation, Search & Add action */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSection('units')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
              section === 'units'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Building2 className="w-4 h-4" />
            وحدات الخدمات والخصومات ({healthcareServiceUnits.length})
          </button>
          <button
            type="button"
            onClick={() => setSection('appointments')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
              section === 'appointments'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            الخدمات الطبية والأسعار ({appointmentTypes.length})
          </button>
          <button
            type="button"
            onClick={() => setSection('departments')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
              section === 'departments'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Layers className="w-4 h-4" />
            الأقسام الطبية ({medicalDepartments.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 flex-1 sm:flex-initial justify-end">
          <div className="relative min-w-[200px] sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={
                section === 'units'
                  ? 'بحث باسم الوحدة أو القسم...'
                  : section === 'appointments'
                  ? 'بحث باسم الخدمة أو البند...'
                  : 'بحث باسم القسم الطبي...'
              }
              className="w-full pr-9 pl-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {canCreate && (
            <button
              type="button"
              onClick={() => {
                if (section === 'units') openUnitModal();
                else if (section === 'departments') openDeptModal();
                else openAptModal();
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              {section === 'units'
                ? 'إضافة وحدة خدمات'
                : section === 'departments'
                ? 'إضافة قسم طبي'
                : 'إضافة خدمة / نوع موعد'}
            </button>
          )}
        </div>
      </div>

      {/* SECTION 1: SERVICE UNITS & STAFF DISCOUNTS */}
      {section === 'units' && (
        <div className="space-y-3">
          <SelectionExportBar
            totalCount={filteredUnits.length}
            selectedCount={visibleSelectedUnitCount}
            onToggleSelectAll={toggleSelectAllUnits}
            onClearSelection={() => setSelectedUnitIds(new Set())}
            onExportExcel={() => handleExportUnits('excel')}
            onExportPdf={() => handleExportUnits('pdf')}
            onDeleteSelected={
              canDelete
                ? () => {
                    const ids = filteredUnits.filter(u => selectedUnitIds.has(u.id)).map(u => u.id);
                    ids.forEach(id => deleteHealthcareServiceUnit(id));
                    setSelectedUnitIds(prev => {
                      const next = new Set(prev);
                      ids.forEach(id => next.delete(id));
                      return next;
                    });
                  }
                : undefined
            }
            onDeleteAll={
              canDelete
                ? () => {
                    filteredUnits.forEach(u => deleteHealthcareServiceUnit(u.id));
                    setSelectedUnitIds(new Set());
                  }
                : undefined
            }
            isAr={isAr}
          />

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={allUnitsSelected}
                        onChange={toggleSelectAllUnits}
                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-4 font-bold">اسم وحدة الخدمات</th>
                    <th className="py-3 px-4 font-bold">القسم الطبي</th>
                    {showStaffDisc && <th className="py-3 px-4 font-bold text-center">{staffDiscLabel}</th>}
                    {showChildrenDisc && <th className="py-3 px-4 font-bold text-center">{childrenDiscLabel}</th>}
                    {showProviderDisc && <th className="py-3 px-4 font-bold text-center">{providerDiscLabel}</th>}
                    <th className="py-3 px-4 font-bold text-center">الحجوزات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredUnits.length === 0 ? (
                    <tr>
                      <td colSpan={4 + visibleDiscountCount} className="py-10 text-center text-slate-400">
                        لا توجد وحدات خدمات مطابقة للبحث.
                      </td>
                    </tr>
                  ) : (
                    filteredUnits.map(unit => {
                      const isSelected = selectedUnitIds.has(unit.id);
                      return (
                        <tr
                          key={unit.id}
                          onClick={() => openUnitModal(unit)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-indigo-50/40 dark:bg-indigo-950/20'
                              : 'hover:bg-indigo-50/40 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectUnit(unit.id)}
                              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{unit.name}</td>
                          <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                            {unit.departmentName || '-'}
                          </td>
                          {showStaffDisc && (
                            <td className="py-3 px-4 text-center tabular-nums font-bold text-indigo-600 dark:text-indigo-400">
                              {unit.staffDiscountPercent}%
                            </td>
                          )}
                          {showChildrenDisc && (
                            <td className="py-3 px-4 text-center tabular-nums font-bold text-indigo-600 dark:text-indigo-400">
                              {unit.staffChildrenDiscountPercent}%
                            </td>
                          )}
                          {showProviderDisc && (
                            <td className="py-3 px-4 text-center tabular-nums font-bold text-amber-600 dark:text-amber-400">
                              {unit.serviceProviderDiscountPercent ?? 0}%
                            </td>
                          )}
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold ${
                                unit.allowAppointments
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                  : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                              }`}
                            >
                              {unit.allowAppointments ? 'مسموح' : 'معطل'}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: APPOINTMENT TYPES (SERVICES & INCOME ACCOUNTS) */}
      {section === 'appointments' && (
        <div className="space-y-3">
          <SelectionExportBar
            totalCount={filteredAppointments.length}
            selectedCount={visibleSelectedAptCount}
            onToggleSelectAll={toggleSelectAllApts}
            onClearSelection={() => setSelectedAptIds(new Set())}
            onExportExcel={() => handleExportApts('excel')}
            onExportPdf={() => handleExportApts('pdf')}
            onDeleteSelected={
              canDelete
                ? () => {
                    const ids = filteredAppointments.filter(a => selectedAptIds.has(a.id)).map(a => a.id);
                    ids.forEach(id => deleteAppointmentType(id));
                    setSelectedAptIds(prev => {
                      const next = new Set(prev);
                      ids.forEach(id => next.delete(id));
                      return next;
                    });
                  }
                : undefined
            }
            onDeleteAll={
              canDelete
                ? () => {
                    filteredAppointments.forEach(a => deleteAppointmentType(a.id));
                    setSelectedAptIds(new Set());
                  }
                : undefined
            }
            isAr={isAr}
          />

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={allAptsSelected}
                        onChange={toggleSelectAllApts}
                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-4 font-bold">اسم الخدمة / الموعد</th>
                    <th className="py-3 px-4 font-bold">نطاق الحجز</th>
                    <th className="py-3 px-4 font-bold text-center">المدة (دقيقة)</th>
                    <th className="py-3 px-4 font-bold">الوحدات والأسعار وحسابات الإيراد</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredAppointments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-400">
                        لا توجد خدمات طبية مطابقة للبحث.
                      </td>
                    </tr>
                  ) : (
                    filteredAppointments.map(apt => {
                      const isSelected = selectedAptIds.has(apt.id);
                      return (
                        <tr
                          key={apt.id}
                          onClick={() => openAptModal(apt)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-indigo-50/40 dark:bg-indigo-950/20'
                              : 'hover:bg-indigo-50/40 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectApt(apt.id)}
                              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{apt.name}</td>
                          <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                            {apt.allowBookingFor === 'Service Unit'
                              ? 'وحدة خدمات'
                              : apt.allowBookingFor === 'Department'
                              ? 'قسم طبي'
                              : 'طبيب'}
                          </td>
                          <td className="py-3 px-4 text-center tabular-nums font-bold">{apt.defaultDuration}</td>
                          <td className="py-3 px-4 space-y-1">
                            {apt.serviceItems.map(si => {
                              const targetName =
                                healthcareServiceUnits.find(u => u.id === si.dn)?.name ||
                                medicalDepartments.find(d => d.id === si.dn)?.name ||
                                si.dn;
                              return (
                                <div key={si.id} className="text-[11px] text-slate-700 dark:text-slate-300">
                                  <span className="font-bold">{targetName}</span> • {si.billingItemName} •{' '}
                                  <span className="font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
                                    {formatCurrency(si.rate)}
                                  </span>{' '}
                                  <span className="text-slate-400">({si.incomeAccountName || '-'})</span>
                                </div>
                              );
                            })}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: DEPARTMENTS */}
      {section === 'departments' && (
        <div className="space-y-3">
          <SelectionExportBar
            totalCount={filteredDepartments.length}
            selectedCount={visibleSelectedDeptCount}
            onToggleSelectAll={toggleSelectAllDepts}
            onClearSelection={() => setSelectedDeptIds(new Set())}
            onExportExcel={() => handleExportDepts('excel')}
            onExportPdf={() => handleExportDepts('pdf')}
            onDeleteSelected={
              canDelete
                ? () => {
                    const ids = filteredDepartments.filter(d => selectedDeptIds.has(d.id)).map(d => d.id);
                    ids.forEach(id => deleteMedicalDepartment(id));
                    setSelectedDeptIds(prev => {
                      const next = new Set(prev);
                      ids.forEach(id => next.delete(id));
                      return next;
                    });
                  }
                : undefined
            }
            onDeleteAll={
              canDelete
                ? () => {
                    filteredDepartments.forEach(d => deleteMedicalDepartment(d.id));
                    setSelectedDeptIds(new Set());
                  }
                : undefined
            }
            isAr={isAr}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDepartments.length === 0 ? (
              <div className="col-span-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-10 text-center text-xs text-slate-400">
                لا توجد أقسام طبية مطابقة للبحث.
              </div>
            ) : (
              filteredDepartments.map(dept => {
                const isSelected = selectedDeptIds.has(dept.id);
                return (
                  <div
                    key={dept.id}
                    onClick={() => openDeptModal(dept)}
                    className={`bg-white dark:bg-slate-900 border rounded-xl p-4 flex items-start justify-between gap-3 cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-indigo-500 ring-1 ring-indigo-500/30 bg-indigo-50/20 dark:bg-indigo-950/10'
                        : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onClick={e => e.stopPropagation()}
                        onChange={() => toggleSelectDept(dept.id)}
                        className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                      />
                      <div className="min-w-0">
                        <h4 className="font-extrabold text-sm text-slate-900 dark:text-white truncate">
                          {dept.name}
                        </h4>
                        {dept.nameEn && <div className="text-[11px] text-slate-400">{dept.nameEn}</div>}
                        {dept.description && (
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-2">{dept.description}</p>
                        )}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold shrink-0 ${
                        dept.isActive
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {dept.isActive ? 'نشط' : 'معطل'}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Service Unit Modal */}
      {unitModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingUnit ? 'تعديل وحدة الخدمات' : 'إضافة وحدة خدمات طبية'}
              </h3>
              <div className="flex items-center gap-1.5 shrink-0">
                {editingUnit && canDelete && (
                  confirmDeleteUnit ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteHealthcareServiceUnit(editingUnit.id);
                          setConfirmDeleteUnit(false);
                          setUnitModalOpen(false);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold"
                      >
                        تأكيد الحذف
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteUnit(false)}
                        className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold"
                      >
                        تراجع
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteUnit(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  )
                )}
                <button type="button" onClick={() => setUnitModalOpen(false)} className="text-slate-400">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <form onSubmit={saveUnit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  اسم وحدة الخدمات *
                </label>
                <input
                  type="text"
                  required
                  value={unitForm.name}
                  onChange={e => setUnitForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="مثال: عيادة الباطنة - الدور الأول"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  القسم الطبي التابع
                </label>
                <SelectOrAdd
                  entityType="hc_department"
                  value={unitForm.departmentId}
                  onChange={val => setUnitForm(f => ({ ...f, departmentId: val }))}
                  allowAllOption={{ value: '', label: '-- بدون قسم --' }}
                  options={medicalDepartments.map(d => ({ value: d.id, label: d.name }))}
                />
              </div>

              {visibleDiscountCount > 0 && (
                <div
                  className={`grid grid-cols-1 ${
                    visibleDiscountCount === 2 ? 'sm:grid-cols-2' : visibleDiscountCount >= 3 ? 'sm:grid-cols-3' : ''
                  } gap-3 p-3 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/50`}
                >
                  {showStaffDisc && (
                    <div>
                      <label className="flex items-center gap-1 text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        <Percent className="w-3.5 h-3.5 text-indigo-600" />
                        <span>{staffDiscLabel}</span>
                        {unitStdOv('staffDiscountPercent').required && <span className="text-rose-500">*</span>}
                      </label>
                      <NumericInput
                        min={0}
                        max={100}
                        required={Boolean(unitStdOv('staffDiscountPercent').required)}
                        value={unitForm.staffDiscountPercent}
                        onChange={val =>
                          setUnitForm(f => ({ ...f, staffDiscountPercent: val }))
                        }
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                      />
                    </div>
                  )}
                  {showChildrenDisc && (
                    <div>
                      <label className="flex items-center gap-1 text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        <Percent className="w-3.5 h-3.5 text-indigo-600" />
                        <span>{childrenDiscLabel}</span>
                        {unitStdOv('staffChildrenDiscountPercent').required && (
                          <span className="text-rose-500">*</span>
                        )}
                      </label>
                      <NumericInput
                        min={0}
                        max={100}
                        required={Boolean(unitStdOv('staffChildrenDiscountPercent').required)}
                        value={unitForm.staffChildrenDiscountPercent}
                        onChange={val =>
                          setUnitForm(f => ({
                            ...f,
                            staffChildrenDiscountPercent: val
                          }))
                        }
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                      />
                    </div>
                  )}
                  {showProviderDisc && (
                    <div>
                      <label className="flex items-center gap-1 text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        <Percent className="w-3.5 h-3.5 text-amber-600" />
                        <span>{providerDiscLabel}</span>
                        {unitStdOv('serviceProviderDiscountPercent').required && (
                          <span className="text-rose-500">*</span>
                        )}
                      </label>
                      <NumericInput
                        min={0}
                        max={100}
                        required={Boolean(unitStdOv('serviceProviderDiscountPercent').required)}
                        value={unitForm.serviceProviderDiscountPercent}
                        onChange={val =>
                          setUnitForm(f => ({
                            ...f,
                            serviceProviderDiscountPercent: val
                          }))
                        }
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                      />
                    </div>
                  )}
                </div>
              )}

              {unitSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{unitSaveNotice}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setUnitModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800"
                >
                  إغلاق
                </button>
                {(!editingUnit || canEdit) && (
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white"
                  >
                    حفظ الوحدة
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Department Modal */}
      {deptModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingDept ? 'تعديل القسم الطبي' : 'إضافة قسم طبي'}
              </h3>
              <div className="flex items-center gap-1.5 shrink-0">
                {editingDept && canDelete && (
                  confirmDeleteDept ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteMedicalDepartment(editingDept.id);
                          setConfirmDeleteDept(false);
                          setDeptModalOpen(false);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold"
                      >
                        تأكيد الحذف
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteDept(false)}
                        className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold"
                      >
                        تراجع
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteDept(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  )
                )}
                <button type="button" onClick={() => setDeptModalOpen(false)} className="text-slate-400">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <form onSubmit={saveDept} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1">اسم القسم بالعربية *</label>
                <input
                  type="text"
                  required
                  value={deptForm.name}
                  onChange={e => setDeptForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">الاسم بالإنجليزية</label>
                <input
                  type="text"
                  dir="ltr"
                  value={deptForm.nameEn}
                  onChange={e => setDeptForm(f => ({ ...f, nameEn: e.target.value }))}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">الوصف</label>
                <textarea
                  rows={2}
                  value={deptForm.description}
                  onChange={e => setDeptForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              {deptSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{deptSaveNotice}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setDeptModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800"
                >
                  إغلاق
                </button>
                {(!editingDept || canEdit) && (
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white"
                  >
                    حفظ القسم
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Appointment Type Modal */}
      {aptModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingApt ? `تعديل خدمة: ${editingApt.name}` : 'إضافة خدمة طبية / نوع موعد'}
              </h3>
              <div className="flex items-center gap-1.5 shrink-0">
                {editingApt && canDelete && (
                  confirmDeleteApt ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteAppointmentType(editingApt.id);
                          setConfirmDeleteApt(false);
                          setAptModalOpen(false);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold"
                      >
                        تأكيد الحذف
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteApt(false)}
                        className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold"
                      >
                        تراجع
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteApt(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  )
                )}
                <button type="button" onClick={() => setAptModalOpen(false)} className="text-slate-400">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <form onSubmit={saveApt} className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold mb-1">اسم الخدمة / الموعد *</label>
                  <input
                    type="text"
                    required
                    value={aptForm.name}
                    onChange={e => setAptForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="مثال: كشف باطنة جديد"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">المدة الافتراضية (دقائق)</label>
                  <NumericInput
                    min={5}
                    integerOnly
                    value={aptForm.defaultDuration}
                    onChange={val =>
                      setAptForm(f => ({ ...f, defaultDuration: val || 15 }))
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums"
                  />
                </div>
              </div>

              {/* Service Items Mapping Table */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                    ربط الخدمة بوحدة الخدمات وبند الفوترة وحساب الإيراد
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowQuickItemBox(v => !v)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                    >
                      + إنشاء بند خدمة سريع
                    </button>
                    <button
                      type="button"
                      onClick={addAptServiceLine}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[11px] font-bold bg-indigo-600 text-white"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      إضافة سطر
                    </button>
                  </div>
                </div>

                {showQuickItemBox && (
                  <div className="flex flex-wrap items-end gap-2 p-3 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800">
                    <div className="flex-1 min-w-[180px]">
                      <label className="block text-[11px] font-bold mb-1">اسم بند الخدمة بالكتالوج</label>
                      <input
                        type="text"
                        value={quickItemName}
                        onChange={e => setQuickItemName(e.target.value)}
                        placeholder="مثال: خدمة موجات صوتية"
                        className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1">السعر</label>
                      <NumericInput
                        min={0}
                        value={quickItemPrice}
                        onChange={val => setQuickItemPrice(val)}
                        className="w-24 px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleQuickCreateBillingItem}
                      className="px-3 py-1.5 rounded bg-indigo-600 text-white text-xs font-bold"
                    >
                      إضافة للكتالوج
                    </button>
                  </div>
                )}

                <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-x-auto">
                  <table className="w-full text-xs text-right border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                        <th className="p-2.5 font-bold">الوحدة الطبية</th>
                        <th className="p-2.5 font-bold">بند الفوترة (Item)</th>
                        <th className="p-2.5 font-bold text-center">السعر</th>
                        <th className="p-2.5 font-bold">حساب الإيراد (Income Account)</th>
                        <th className="p-2.5 w-8" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {aptForm.serviceItems.map(line => (
                        <tr key={line.id}>
                          <td className="p-2 min-w-[170px]">
                            <SelectOrAdd
                              entityType={
                                line.dt === 'Medical Department' ? 'hc_department' : 'hc_service_unit'
                              }
                              compact
                              required
                              value={line.dn}
                              onChange={val => updateAptServiceLine(line.id, { dn: val })}
                              options={(line.dt === 'Medical Department'
                                ? medicalDepartments
                                : healthcareServiceUnits
                              ).map(u => ({ value: u.id, label: u.name }))}
                            />
                          </td>
                          <td className="p-2 min-w-[180px]">
                            <SelectOrAdd
                              entityType="inventory_item"
                              compact
                              value={line.billingItemId}
                              onChange={val => {
                                const it = inventory.find(x => x.id === val);
                                updateAptServiceLine(line.id, {
                                  billingItemId: val,
                                  billingItemName: it?.name || '',
                                  rate: it?.salePrice ?? line.rate
                                });
                              }}
                              onCreated={created =>
                                updateAptServiceLine(line.id, {
                                  billingItemId: created.id,
                                  billingItemName: created.name,
                                  rate: created.salePrice ?? line.rate
                                })
                              }
                              options={(serviceBillingItems.length > 0 ? serviceBillingItems : inventory).map(
                                it => ({ value: it.id, label: it.name })
                              )}
                              fallbackDisplay={line.billingItemName}
                            />
                          </td>
                          <td className="p-2">
                            <NumericInput
                              min={0}
                              value={line.rate}
                              onChange={val =>
                                updateAptServiceLine(line.id, { rate: val || 0 })
                              }
                              className="w-24 mx-auto block px-2 py-1 text-center text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                            />
                          </td>
                          <td className="p-2 min-w-[190px]">
                            <SelectOrAdd
                              entityType="account"
                              compact
                              defaultAccountRootType="Income"
                              value={line.incomeAccountId}
                              onChange={val => {
                                const acc = incomeAccounts.find(a => a.id === val);
                                updateAptServiceLine(line.id, {
                                  incomeAccountId: val,
                                  incomeAccountName: acc?.nameAr || ''
                                });
                              }}
                              onCreated={createdAcc =>
                                updateAptServiceLine(line.id, {
                                  incomeAccountId: createdAcc.id,
                                  incomeAccountName: createdAcc.nameAr || ''
                                })
                              }
                              options={incomeAccounts.map(acc => ({
                                value: acc.id,
                                label: `${acc.code} — ${acc.nameAr}`
                              }))}
                              fallbackDisplay={line.incomeAccountName}
                            />
                          </td>
                          <td className="p-2 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                setAptForm(f => ({
                                  ...f,
                                  serviceItems: f.serviceItems.filter(s => s.id !== line.id)
                                }))
                              }
                              className="p-1 text-rose-500"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {aptSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{aptSaveNotice}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setAptModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800"
                >
                  إغلاق
                </button>
                {(!editingApt || canEdit) && (
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white"
                  >
                    حفظ الخدمة
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
