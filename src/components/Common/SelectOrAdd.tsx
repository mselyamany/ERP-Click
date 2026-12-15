import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useErp } from '../../context/ErpContext';
import {
  AccountRootType,
  AssetCategory,
  HrCategoryScope,
  ItemType,
  PatientGender,
  PatientStaffCategory,
  PaymentMethodCategory,
  PriceListType
} from '../../types/erp';
import { Search, Plus, Check, ChevronDown, X } from 'lucide-react';
import {
  STAFF_CATEGORIES,
  calculateAgeFromDob,
  normalizeStaffCategory
} from '../../modules/healthcare/healthcareLogic';
import { NumericInput } from './NumericInput';
import {
  advanceStockNumberingOnCreate,
  formatNextItemCode,
  generateBarcodeFromSettings,
  resolveStockNumbering
} from '../../utils/barcodeUtils';

export type QuickAddEntityType =
  | 'cost_center'
  | 'warehouse'
  | 'inventory_item'
  | 'account'
  | 'employee'
  | 'payment_method'
  | 'expense_category'
  | 'hr_department'
  | 'branch'
  | 'hr_category'
  | 'task_type'
  | 'pos_profile'
  | 'bom'
  | 'work_order'
  | 'workstation'
  | 'fixed_asset'
  | 'asset_category'
  | 'crm_campaign'
  | 'crm_lead'
  | 'project'
  | 'project_contract'
  | 'hc_service_unit'
  | 'hc_department'
  | 'hc_practitioner'
  | 'hc_appointment_type'
  | 'hc_patient'
  | 'item_group'
  | 'item_unit'
  | 'client_group'
  | 'supplier_group'
  | 'price_list'
  | 'searchable';

export interface SelectOptionItem {
  value: string;
  label: string;
}

interface SelectOrAddProps {
  entityType: QuickAddEntityType;
  value: string;
  onChange: (newId: string) => void;
  options: SelectOptionItem[];
  placeholder?: string;
  addNewLabel?: string;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  compact?: boolean;
  hideQuickAdd?: boolean;
  defaultItemType?: ItemType;
  defaultAccountRootType?: AccountRootType;
  defaultCategoryScope?: HrCategoryScope;
  defaultPriceListType?: PriceListType;
  defaultServiceUnitId?: string;
  defaultDepartmentId?: string;
  fallbackDisplay?: string;
  allowAllOption?: { value: string; label: string };
  onAddNew?: (searchTerm: string) => void;
  onAddNewLabel?: string;
  onCreated?: (entity: any) => void;
}

export const SelectOrAdd: React.FC<SelectOrAddProps> = ({
  entityType,
  value,
  onChange,
  options,
  placeholder,
  addNewLabel,
  label,
  required = false,
  disabled = false,
  className = '',
  compact = false,
  hideQuickAdd = false,
  defaultItemType = 'product',
  defaultAccountRootType = 'Expense',
  defaultCategoryScope = 'expense',
  defaultPriceListType = 'selling',
  defaultServiceUnitId = '',
  defaultDepartmentId = '',
  fallbackDisplay = '',
  allowAllOption,
  onAddNew,
  onAddNewLabel,
  onCreated
}) => {
  const {
    addCostCenter,
    addWarehouse,
    addInventoryItem,
    addAccountNode,
    addEmployee,
    addPaymentMethod,
    addHrDepartment,
    addBranch,
    addHrCategory,
    addTaskType,
    addPosProfile,
    addBom,
    addWorkOrder,
    addWorkstation,
    addFixedAsset,
    addAssetCategory,
    addCrmCampaign,
    addCrmLead,
    addProject,
    addContract,
    addHealthcareServiceUnit,
    addMedicalDepartment,
    addHealthcarePractitioner,
    addAppointmentType,
    addPatient,
    addItemGroup,
    addItemUnit,
    addClientGroup,
    addSupplierGroup,
    addPriceList,
    chartOfAccounts,
    inventory,
    warehouses,
    itemGroups,
    itemUnits,
    clientGroups,
    supplierGroups,
    costCenters,
    hrDepartments,
    branches,
    hrCategories,
    taskTypes,
    paymentMethods,
    boms,
    workOrders,
    workstations,
    fixedAssets,
    assetCategories,
    crmCampaigns,
    crmLeads,
    projects,
    contracts,
    healthcareServiceUnits,
    medicalDepartments,
    settings,
    updateSettings,
    language,
    getDocTypeConfig
  } = useErp();

  const isAr = language === 'ar';
  const hsuDocCfg = getDocTypeConfig('healthcare_service_unit');
  const hsuOv = (key: string) => hsuDocCfg.standardOverrides?.[key] || {};
  const showHsuStaffDisc = !hsuOv('staffDiscountPercent').hidden;
  const showHsuChildrenDisc = !hsuOv('staffChildrenDiscountPercent').hidden;
  const showHsuProviderDisc = !hsuOv('serviceProviderDiscountPercent').hidden;
  const visibleHsuDiscCount =
    (showHsuStaffDisc ? 1 : 0) + (showHsuChildrenDisc ? 1 : 0) + (showHsuProviderDisc ? 1 : 0);
  const visibleStaffCategories = STAFF_CATEGORIES.filter(cat => {
    if (cat === 'من العاملين') return showHsuStaffDisc;
    if (cat === 'من أقارب العاملين') return showHsuChildrenDisc;
    if (cat === 'مؤدي الخدمات') return showHsuProviderDisc;
    return true;
  });
  const canQuickAdd = !hideQuickAdd && (entityType !== 'searchable' || Boolean(onAddNew));
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [quickAddError, setQuickAddError] = useState('');
  const [dropdownCoords, setDropdownCoords] = useState<{
    top: number;
    left: number;
    width: number;
    openUpwards: boolean;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Cost Center state
  const [ccCode, setCcCode] = useState('');
  const [ccNameAr, setCcNameAr] = useState('');
  const [ccNameEn, setCcNameEn] = useState('');

  // Warehouse state
  const [whCode, setWhCode] = useState('');
  const [whName, setWhName] = useState('');
  const [whLocation, setWhLocation] = useState('');

  // Inventory Item state
  const [itemName, setItemName] = useState('');
  const [itemSku, setItemSku] = useState('');
  const [itemBarcode, setItemBarcode] = useState('');
  const [itemBarcodeTouched, setItemBarcodeTouched] = useState(false);
  const [itemType, setItemType] = useState<ItemType>('product');
  const [itemCategory, setItemCategory] = useState('');
  const [itemSalePrice, setItemSalePrice] = useState<number>(0);
  const [itemCostPrice, setItemCostPrice] = useState<number>(0);
  const [itemUnit, setItemUnit] = useState(isAr ? 'قطعة' : 'Unit');

  // Item Group & Item Unit quick-add state
  const [igQuickCode, setIgQuickCode] = useState('');
  const [igQuickNameAr, setIgQuickNameAr] = useState('');
  const [igQuickNameEn, setIgQuickNameEn] = useState('');
  const [uomQuickCode, setUomQuickCode] = useState('');
  const [uomQuickNameAr, setUomQuickNameAr] = useState('');
  const [uomQuickNameEn, setUomQuickNameEn] = useState('');
  const [uomQuickSymbol, setUomQuickSymbol] = useState('');

  // Client Group & Supplier Group quick-add state
  const [pgQuickCode, setPgQuickCode] = useState('');
  const [pgQuickNameAr, setPgQuickNameAr] = useState('');
  const [pgQuickNameEn, setPgQuickNameEn] = useState('');

  // Price List quick-add state
  const [plQuickName, setPlQuickName] = useState('');
  const [plQuickNameEn, setPlQuickNameEn] = useState('');
  const [plQuickType, setPlQuickType] = useState<PriceListType>(defaultPriceListType);
  const [plQuickIsDefault, setPlQuickIsDefault] = useState(false);

  // Account Node state
  const [accCode, setAccCode] = useState('');
  const [accNameAr, setAccNameAr] = useState('');
  const [accNameEn, setAccNameEn] = useState('');
  const [accRootType, setAccRootType] = useState<AccountRootType>(defaultAccountRootType);
  const [accParentId, setAccParentId] = useState('');

  // Employee state
  const [empName, setEmpName] = useState('');
  const [empPosition, setEmpPosition] = useState('');
  const [empDepartmentId, setEmpDepartmentId] = useState('');
  const [empDepartment, setEmpDepartment] = useState('');
  const [empBranchId, setEmpBranchId] = useState('');
  const [empPhone, setEmpPhone] = useState('');

  // Payment Method state
  const [pmCode, setPmCode] = useState('');
  const [pmNameAr, setPmNameAr] = useState('');
  const [pmNameEn, setPmNameEn] = useState('');
  const [pmType, setPmType] = useState<PaymentMethodCategory>('bank');
  const [pmDefaultAccountId, setPmDefaultAccountId] = useState('');

  // Expense Category (Under 5000) state
  const [expCatCode, setExpCatCode] = useState('');
  const [expCatNameAr, setExpCatNameAr] = useState('');
  const [expCatNameEn, setExpCatNameEn] = useState('');
  const [expCatParentId, setExpCatParentId] = useState('');

  // HR Department state
  const [deptCode, setDeptCode] = useState('');
  const [deptNameAr, setDeptNameAr] = useState('');
  const [deptNameEn, setDeptNameEn] = useState('');
  const [deptCostCenterId, setDeptCostCenterId] = useState('');
  const [deptShiftStart, setDeptShiftStart] = useState('09:00');
  const [deptShiftEnd, setDeptShiftEnd] = useState('17:00');

  // Branch state
  const [brCode, setBrCode] = useState('');
  const [brNameAr, setBrNameAr] = useState('');
  const [brNameEn, setBrNameEn] = useState('');
  const [brCity, setBrCity] = useState('');
  const [brPhone, setBrPhone] = useState('');

  // HR Category state
  const [hrCatCode, setHrCatCode] = useState('');
  const [hrCatScope, setHrCatScope] = useState<HrCategoryScope>(defaultCategoryScope);
  const [hrCatNameAr, setHrCatNameAr] = useState('');
  const [hrCatNameEn, setHrCatNameEn] = useState('');
  const [hrCatDesc, setHrCatDesc] = useState('');

  // Task Type Master Data state
  const [ttCode, setTtCode] = useState('');
  const [ttNameAr, setTtNameAr] = useState('');
  const [ttNameEn, setTtNameEn] = useState('');
  const [ttDesc, setTtDesc] = useState('');
  const [ttColor, setTtColor] = useState<'indigo' | 'purple' | 'amber' | 'sky' | 'teal' | 'emerald' | 'rose' | 'slate'>('indigo');

  // POS Profile state
  const [posProfCode, setPosProfCode] = useState('');
  const [posProfNameAr, setPosProfNameAr] = useState('');
  const [posProfNameEn, setPosProfNameEn] = useState('');
  const [posProfWhId, setPosProfWhId] = useState('');

  // BOM state
  const [bomQuickNo, setBomQuickNo] = useState('');
  const [bomQuickItemName, setBomQuickItemName] = useState('');
  const [bomQuickQty, setBomQuickQty] = useState(1);
  const [bomQuickCost, setBomQuickCost] = useState(0);

  // Work Order state
  const [woQuickNo, setWoQuickNo] = useState('');
  const [woQuickItemName, setWoQuickItemName] = useState('');
  const [woQuickQty, setWoQuickQty] = useState(1);

  // Workstation state
  const [wsQuickCode, setWsQuickCode] = useState('');
  const [wsQuickNameAr, setWsQuickNameAr] = useState('');
  const [wsQuickNameEn, setWsQuickNameEn] = useState('');
  const [wsQuickHourRate, setWsQuickHourRate] = useState(100);

  // Fixed Asset state
  const [astQuickCode, setAstQuickCode] = useState('');
  const [astQuickName, setAstQuickName] = useState('');
  const [astQuickCategory, setAstQuickCategory] = useState<AssetCategory>('equipment');
  const [astQuickLocation, setAstQuickLocation] = useState('');
  const [astQuickCost, setAstQuickCost] = useState(0);

  // Asset Category quick-add state
  const [acatQuickCode, setAcatQuickCode] = useState('');
  const [acatQuickNameAr, setAcatQuickNameAr] = useState('');
  const [acatQuickNameEn, setAcatQuickNameEn] = useState('');
  const [acatQuickUsefulLife, setAcatQuickUsefulLife] = useState<number>(5);

  // CRM Campaign state
  const [campQuickCode, setCampQuickCode] = useState('');
  const [campQuickName, setCampQuickName] = useState('');
  const [campQuickChannel, setCampQuickChannel] = useState('');

  // CRM Lead state
  const [leadQuickName, setLeadQuickName] = useState('');
  const [leadQuickCompany, setLeadQuickCompany] = useState('');
  const [leadQuickPhone, setLeadQuickPhone] = useState('');
  const [leadQuickEmail, setLeadQuickEmail] = useState('');

  // Project state
  const [projQuickTitle, setProjQuickTitle] = useState('');
  const [projQuickClientName, setProjQuickClientName] = useState('');
  const [projQuickBudget, setProjQuickBudget] = useState(0);

  // Project Contract state
  const [contQuickNo, setContQuickNo] = useState('');
  const [contQuickTitle, setContQuickTitle] = useState('');
  const [contQuickParty, setContQuickParty] = useState('');
  const [contQuickAmount, setContQuickAmount] = useState(0);

  // Healthcare: Service Unit state
  const [hsuQuickName, setHsuQuickName] = useState('');
  const [hsuQuickDeptId, setHsuQuickDeptId] = useState('');
  const [hsuQuickStaffDisc, setHsuQuickStaffDisc] = useState(0);
  const [hsuQuickChildrenDisc, setHsuQuickChildrenDisc] = useState(0);
  const [hsuQuickProviderDisc, setHsuQuickProviderDisc] = useState(0);

  // Healthcare: Medical Department state
  const [hcDeptQuickName, setHcDeptQuickName] = useState('');
  const [hcDeptQuickNameEn, setHcDeptQuickNameEn] = useState('');

  // Healthcare: Practitioner state
  const [hcPracQuickName, setHcPracQuickName] = useState('');
  const [hcPracQuickDeptId, setHcPracQuickDeptId] = useState('');
  const [hcPracQuickUnitId, setHcPracQuickUnitId] = useState('');
  const [hcPracQuickMobile, setHcPracQuickMobile] = useState('');

  // Healthcare: Appointment Type / Medical Service state
  const [aptQuickName, setAptQuickName] = useState('');
  const [aptQuickUnitId, setAptQuickUnitId] = useState('');
  const [aptQuickRate, setAptQuickRate] = useState(0);
  const [aptQuickDuration, setAptQuickDuration] = useState(15);
  const [aptQuickIncomeAccId, setAptQuickIncomeAccId] = useState('');
  const [aptQuickBillingItemId, setAptQuickBillingItemId] = useState('');

  // Healthcare: Patient state
  const [hcPatQuickName, setHcPatQuickName] = useState('');
  const [hcPatQuickMobile, setHcPatQuickMobile] = useState('');
  const [hcPatQuickSex, setHcPatQuickSex] = useState<PatientGender>('ذكر');
  const [hcPatQuickDob, setHcPatQuickDob] = useState('');
  const [hcPatQuickNationalId, setHcPatQuickNationalId] = useState('');
  const [hcPatQuickStaffCat, setHcPatQuickStaffCat] = useState<PatientStaffCategory>('عادي');
  const [hcPatQuickLocality, setHcPatQuickLocality] = useState('');

  const expensesRoot5000 =
    chartOfAccounts.find(a => a.code === '5000') ||
    chartOfAccounts.find(a => a.rootType === 'Expense' && a.isGroup && !a.parentId);

  const expenseGroupParents = chartOfAccounts.filter(node => {
    if (!node.isGroup) return false;
    if (expensesRoot5000 && node.id === expensesRoot5000.id) return true;
    if (expensesRoot5000) {
      let curr = node;
      const visited = new Set<string>();
      while (curr?.parentId) {
        if (visited.has(curr.id)) break;
        visited.add(curr.id);
        if (curr.parentId === expensesRoot5000.id) return true;
        const nextNode = chartOfAccounts.find(a => a.id === curr.parentId);
        if (!nextNode) break;
        curr = nextNode;
      }
    }
    return node.rootType === 'Expense';
  });

  const defaultPlaceholders: Record<QuickAddEntityType, string> = {
    cost_center: isAr ? 'اختر مركز التكلفة أو أضف جديد...' : 'Select or add cost center...',
    warehouse: isAr ? 'اختر المستودع أو أضف جديد...' : 'Select or add warehouse...',
    inventory_item: isAr ? 'اختر الصنف أو أضف جديد...' : 'Select or add item...',
    account: isAr ? 'اختر الحساب أو أضف جديد...' : 'Select or add account...',
    employee: isAr ? 'اختر الموظف أو أضف جديد...' : 'Select or add employee...',
    payment_method: isAr ? 'اختر طريقة السداد أو أضف جديد...' : 'Select or add payment method...',
    expense_category: isAr ? 'اختر بند الصرف (تحت 5000) أو أضف جديد...' : 'Select or add expense item (5000)...',
    hr_department: isAr ? 'اختر القسم الإداري أو أضف جديد...' : 'Select or add department...',
    branch: isAr ? 'اختر الفرع أو أضف جديد...' : 'Select or add branch...',
    hr_category: isAr ? 'اختر التصنيف أو أضف جديد...' : 'Select or add category...',
    task_type: isAr ? 'اختر نوع المهمة أو أضف جديد...' : 'Select or add task type...',
    pos_profile: isAr ? 'اختر نقطة البيع أو أضف جديدة...' : 'Select or add POS profile...',
    bom: isAr ? 'اختر قائمة المواد أو أضف جديدة...' : 'Select or add BOM...',
    work_order: isAr ? 'اختر أمر التصنيع أو أضف جديد...' : 'Select or add work order...',
    workstation: isAr ? 'اختر محطة العمل أو أضف جديدة...' : 'Select or add workstation...',
    fixed_asset: isAr ? 'اختر الأصل الثابت أو أضف جديد...' : 'Select or add fixed asset...',
    asset_category: isAr ? 'اختر تصنيف الأصل أو أضف تصنيفاً جديداً...' : 'Select or add asset category...',
    crm_campaign: isAr ? 'اختر الحملة التسويقية أو أضف جديدة...' : 'Select or add campaign...',
    crm_lead: isAr ? 'اختر العميل المحتمل أو أضف جديد...' : 'Select or add lead...',
    project: isAr ? 'اختر المشروع أو أضف جديد...' : 'Select or add project...',
    project_contract: isAr ? 'اختر العقد أو أضف جديد...' : 'Select or add contract...',
    hc_service_unit: isAr ? 'اختر وحدة الخدمات أو أضف جديدة...' : 'Select or add service unit...',
    hc_department: isAr ? 'اختر القسم الطبي أو أضف جديد...' : 'Select or add medical department...',
    hc_practitioner: isAr ? 'اختر الطبيب أو أضف جديد...' : 'Select or add doctor...',
    hc_appointment_type: isAr ? 'اختر الخدمة الطبية أو أضف جديدة...' : 'Select or add medical service...',
    hc_patient: isAr ? 'اختر المريض أو سجل مريضاً جديداً...' : 'Select or add patient...',
    item_group: isAr ? 'اختر مجموعة الصنف أو أضف جديدة...' : 'Select or add item group...',
    item_unit: isAr ? 'اختر وحدة القياس أو أضف جديدة...' : 'Select or add unit...',
    client_group: isAr ? 'اختر مجموعة العملاء أو أضف جديدة...' : 'Select or add client group...',
    supplier_group: isAr ? 'اختر مجموعة الموردين أو أضف جديدة...' : 'Select or add supplier group...',
    price_list: isAr ? 'اختر قائمة الأسعار أو أضف جديدة...' : 'Select or add price list...',
    searchable: isAr ? 'اختر...' : 'Select...'
  };

  const defaultAddLabels: Record<QuickAddEntityType, string> = {
    cost_center: isAr ? '+ إضافة مركز تكلفة جديد' : '+ Add New Cost Center',
    warehouse: isAr ? '+ إضافة مستودع جديد' : '+ Add New Warehouse',
    inventory_item: isAr ? '+ إضافة صنف جديد' : '+ Add New Item',
    account: isAr ? '+ إضافة حساب جديد' : '+ Add New Account',
    employee: isAr ? '+ إضافة موظف جديد' : '+ Add New Employee',
    payment_method: isAr ? '+ إنشاء طريقة سداد جديدة' : '+ Add New Payment Method',
    expense_category: isAr ? '+ إنشاء بند صرف جديد (تحت 5000)' : '+ Add New Expense Item (5000)',
    hr_department: isAr ? '+ إضافة قسم إداري جديد' : '+ Add New Department',
    branch: isAr ? '+ إضافة فرع جديد' : '+ Add New Branch',
    hr_category: isAr ? '+ إضافة تصنيف جديد' : '+ Add New Category',
    task_type: isAr ? '+ إضافة نوع مهمة جديد' : '+ Add New Task Type',
    pos_profile: isAr ? '+ إضافة ملف نقطة بيع جديد' : '+ Add New POS Profile',
    bom: isAr ? '+ إضافة قائمة مواد جديدة' : '+ Add New BOM',
    work_order: isAr ? '+ إضافة أمر تصنيع جديد' : '+ Add New Work Order',
    workstation: isAr ? '+ إضافة محطة عمل جديدة' : '+ Add New Workstation',
    fixed_asset: isAr ? '+ إضافة أصل ثابت جديد' : '+ Add New Fixed Asset',
    asset_category: isAr ? '+ إضافة تصنيف أصل جديد' : '+ Add New Asset Category',
    crm_campaign: isAr ? '+ إضافة حملة تسويقية جديدة' : '+ Add New Campaign',
    crm_lead: isAr ? '+ إضافة عميل محتمل جديد' : '+ Add New Lead',
    project: isAr ? '+ إضافة مشروع جديد' : '+ Add New Project',
    project_contract: isAr ? '+ إضافة عقد جديد' : '+ Add New Contract',
    hc_service_unit: isAr ? '+ إضافة وحدة خدمات طبية جديدة' : '+ Add New Service Unit',
    hc_department: isAr ? '+ إضافة قسم طبي جديد' : '+ Add New Medical Department',
    hc_practitioner: isAr ? '+ إضافة طبيب جديد' : '+ Add New Doctor',
    hc_appointment_type: isAr ? '+ إضافة خدمة طبية جديدة' : '+ Add New Medical Service',
    hc_patient: isAr ? '+ تسجيل ملف مريض جديد' : '+ Add New Patient',
    item_group: isAr ? '+ إضافة مجموعة أصناف جديدة' : '+ Add New Item Group',
    item_unit: isAr ? '+ إضافة وحدة قياس جديدة' : '+ Add New Unit',
    client_group: isAr ? '+ إضافة مجموعة عملاء جديدة' : '+ Add New Client Group',
    supplier_group: isAr ? '+ إضافة مجموعة موردين جديدة' : '+ Add New Supplier Group',
    price_list: isAr ? '+ إضافة قائمة أسعار جديدة' : '+ Add New Price List',
    searchable: ''
  };

  const entitySingularAr: Record<QuickAddEntityType, string> = {
    cost_center: 'مركز تكلفة',
    warehouse: 'مستودع',
    inventory_item: 'صنف',
    account: 'حساب',
    employee: 'موظف',
    payment_method: 'طريقة سداد',
    expense_category: 'بند صرف',
    hr_department: 'قسم',
    branch: 'فرع',
    hr_category: 'تصنيف',
    task_type: 'نوع مهمة',
    pos_profile: 'ملف نقطة بيع',
    bom: 'قائمة مواد',
    work_order: 'أمر تصنيع',
    workstation: 'محطة عمل',
    fixed_asset: 'أصل ثابت',
    asset_category: 'تصنيف أصل',
    crm_campaign: 'حملة تسويقية',
    crm_lead: 'عميل محتمل',
    project: 'مشروع',
    project_contract: 'عقد',
    hc_service_unit: 'وحدة خدمات طبية',
    hc_department: 'قسم طبي',
    hc_practitioner: 'طبيب',
    hc_appointment_type: 'خدمة طبية',
    hc_patient: 'مريض',
    item_group: 'مجموعة صنف',
    item_unit: 'وحدة قياس',
    client_group: 'مجموعة عملاء',
    supplier_group: 'مجموعة موردين',
    price_list: 'قائمة أسعار',
    searchable: 'عنصر'
  };

  const entitySingularEn: Record<QuickAddEntityType, string> = {
    cost_center: 'Cost Center',
    warehouse: 'Warehouse',
    inventory_item: 'Item',
    account: 'Account',
    employee: 'Employee',
    payment_method: 'Payment Method',
    expense_category: 'Expense Item',
    hr_department: 'Department',
    branch: 'Branch',
    hr_category: 'Category',
    task_type: 'Task Type',
    pos_profile: 'POS Profile',
    bom: 'BOM',
    work_order: 'Work Order',
    workstation: 'Workstation',
    fixed_asset: 'Fixed Asset',
    asset_category: 'Asset Category',
    crm_campaign: 'Campaign',
    crm_lead: 'Lead',
    project: 'Project',
    project_contract: 'Contract',
    hc_service_unit: 'Service Unit',
    hc_department: 'Medical Department',
    hc_practitioner: 'Doctor',
    hc_appointment_type: 'Medical Service',
    hc_patient: 'Patient',
    item_group: 'Item Group',
    item_unit: 'Unit',
    client_group: 'Client Group',
    supplier_group: 'Supplier Group',
    price_list: 'Price List',
    searchable: 'Option'
  };

  const modalTitles: Record<QuickAddEntityType, string> = {
    cost_center: isAr ? 'إضافة مركز تكلفة جديد' : 'Add New Cost Center',
    warehouse: isAr ? 'إضافة مستودع جديد' : 'Add New Warehouse',
    inventory_item: isAr ? 'إضافة صنف جديد' : 'Add New Item',
    account: isAr ? 'إضافة حساب محاسبي جديد' : 'Add New Ledger Account',
    employee: isAr ? 'إضافة موظف جديد' : 'Add New Employee',
    payment_method: isAr ? 'إنشاء طريقة سداد جديدة' : 'Create New Payment Method',
    expense_category: isAr ? 'إنشاء بند صرف جديد (تحت المصروفات 5000)' : 'Create Expense Item (Under 5000)',
    hr_department: isAr ? 'إضافة قسم إداري جديد' : 'Add New Department',
    branch: isAr ? 'إضافة فرع جديد' : 'Add New Branch',
    hr_category: isAr ? 'إضافة تصنيف جديد (بيانات رئيسية)' : 'Add New HR Category',
    task_type: isAr ? 'إضافة نوع مهمة جديد (بيانات رئيسية)' : 'Add New Task Type',
    pos_profile: isAr ? 'إضافة ملف نقطة بيع جديد' : 'Add New POS Profile',
    bom: isAr ? 'إضافة قائمة مواد تصنيع' : 'Add New Bill of Materials',
    work_order: isAr ? 'إنشاء أمر تصنيع جديد' : 'Add New Work Order',
    workstation: isAr ? 'إضافة محطة عمل جديدة' : 'Add New Workstation',
    fixed_asset: isAr ? 'إضافة أصل ثابت جديد' : 'Add New Fixed Asset',
    asset_category: isAr ? 'إضافة تصنيف أصل جديد' : 'Add New Asset Category',
    crm_campaign: isAr ? 'إضافة حملة تسويقية جديدة' : 'Add New Campaign',
    crm_lead: isAr ? 'إضافة عميل محتمل جديد' : 'Add New Lead',
    project: isAr ? 'إضافة مشروع جديد' : 'Add New Project',
    project_contract: isAr ? 'إضافة عقد جديد' : 'Add New Contract',
    hc_service_unit: isAr ? 'إضافة وحدة خدمات طبية جديدة' : 'Add New Service Unit',
    hc_department: isAr ? 'إضافة قسم طبي جديد' : 'Add New Medical Department',
    hc_practitioner: isAr ? 'إضافة طبيب جديد' : 'Add New Doctor',
    hc_appointment_type: isAr ? 'إضافة خدمة طبية جديدة' : 'Add New Medical Service',
    hc_patient: isAr ? 'تسجيل ملف مريض جديد' : 'Add New Patient',
    item_group: isAr ? 'إضافة مجموعة أصناف جديدة' : 'Add New Item Group',
    item_unit: isAr ? 'إضافة وحدة قياس جديدة' : 'Add New Unit of Measure',
    client_group: isAr ? 'إضافة مجموعة عملاء جديدة' : 'Add New Client Group',
    supplier_group: isAr ? 'إضافة مجموعة موردين جديدة' : 'Add New Supplier Group',
    price_list: isAr ? 'إضافة قائمة أسعار جديدة' : 'Add New Price List',
    searchable: ''
  };

  const updateDropdownPosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const minDropdownWidth = Math.max(rect.width, 260);
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const estimatedDropdownHeight = 290;

    const spaceBelow = viewportHeight - rect.bottom;
    const openUpwards = spaceBelow < estimatedDropdownHeight && rect.top > estimatedDropdownHeight;

    let left = isAr ? rect.right - minDropdownWidth : rect.left;
    if (left + minDropdownWidth > viewportWidth - 12) {
      left = viewportWidth - minDropdownWidth - 12;
    }
    if (left < 12) {
      left = 12;
    }

    setDropdownCoords({
      top: openUpwards ? rect.top - 4 : rect.bottom + 4,
      left,
      width: Math.min(minDropdownWidth, viewportWidth - 24),
      openUpwards
    });
  }, [isAr]);

  useEffect(() => {
    if (!isOpen) return;
    updateDropdownPosition();

    const handleScrollOrResize = (e: Event) => {
      if (dropdownRef.current && e.target instanceof Node && dropdownRef.current.contains(e.target)) {
        return;
      }
      updateDropdownPosition();
    };

    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    return () => {
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [isOpen, updateDropdownPosition]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const inContainer = containerRef.current?.contains(target);
      const inDropdown = dropdownRef.current?.contains(target);
      if (!inContainer && !inDropdown) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = options.filter(opt =>
    opt.label.toLowerCase().includes(searchTerm.toLowerCase().trim())
  );

  const selectedOption =
    allowAllOption && value === allowAllOption.value
      ? allowAllOption
      : options.find(opt => opt.value === value);
  const currentDisplay = selectedOption?.label || fallbackDisplay || '';

  const handleOpenQuickAdd = () => {
    if (!canQuickAdd) return;
    if (onAddNew) {
      const term = searchTerm.trim();
      setIsOpen(false);
      onAddNew(term);
      return;
    }
    const prefill = searchTerm.trim();
    const suffix = Date.now().toString().slice(-3);

    setCcCode(`CC-${suffix}`);
    setCcNameAr(prefill);
    setCcNameEn('');

    setWhCode(`WH-${suffix}`);
    setWhName(prefill);
    setWhLocation('');

    const stockNumCfg = resolveStockNumbering(settings.stockNumbering);
    const existingSkus = inventory.map(i => i.sku);
    const existingBarcodes = inventory.map(i => i.barcode || '');
    const nextItemCode = stockNumCfg.itemCodeAutoGenerate
      ? formatNextItemCode(stockNumCfg, existingSkus)
      : '';
    const nextItemBarcode = generateBarcodeFromSettings(stockNumCfg, nextItemCode, existingBarcodes);

    setItemName(prefill);
    setItemSku(nextItemCode);
    setItemBarcode(nextItemBarcode);
    setItemBarcodeTouched(false);
    setItemType(defaultItemType);
    setItemCategory(itemGroups[0]?.nameAr || (isAr ? 'منتجات وبضائع' : 'General'));
    setItemSalePrice(0);
    setItemCostPrice(0);
    setItemUnit(itemUnits[0]?.nameAr || (isAr ? 'قطعة' : 'Unit'));

    setIgQuickCode(`GRP-${String(itemGroups.length + 1).padStart(2, '0')}`);
    setIgQuickNameAr(prefill);
    setIgQuickNameEn('');

    setUomQuickCode(`UOM-${String(itemUnits.length + 1).padStart(2, '0')}`);
    setUomQuickNameAr(prefill);
    setUomQuickNameEn('');
    setUomQuickSymbol(prefill);

    setPgQuickCode(
      entityType === 'client_group'
        ? `CG-${String(clientGroups.length + 1).padStart(2, '0')}`
        : `SG-${String(supplierGroups.length + 1).padStart(2, '0')}`
    );
    setPgQuickNameAr(prefill);
    setPgQuickNameEn('');

    setAccCode('');
    setAccNameAr(prefill);
    setAccNameEn('');
    setAccRootType(defaultAccountRootType);
    setAccParentId('');

    const firstDept = hrDepartments.find(d => d.isActive) || hrDepartments[0];
    const defaultBr = branches.find(b => b.isDefault) || branches[0];
    setEmpName(prefill);
    setEmpPosition('');
    setEmpDepartmentId(firstDept?.id || '');
    setEmpDepartment(firstDept ? (isAr ? firstDept.nameAr : firstDept.nameEn || firstDept.nameAr) : '');
    setEmpBranchId(defaultBr?.id || '');
    setEmpPhone('');

    setPmCode(`PM-${suffix}`);
    setPmNameAr(prefill);
    setPmNameEn('');
    setPmType('bank');
    setPmDefaultAccountId('');

    const numericExpCodes = chartOfAccounts
      .filter(a => a.rootType === 'Expense' || a.code.startsWith('5'))
      .map(a => parseInt(a.code, 10))
      .filter(n => !isNaN(n) && n >= 5000 && n < 6000);
    let suggestedExpCode = '5100';
    if (numericExpCodes.length > 0) {
      const maxCode = Math.max(...numericExpCodes);
      const step = maxCode % 100 === 0 ? 100 : 10;
      let cand = maxCode + step;
      while (numericExpCodes.includes(cand) && cand < 5999) cand += 1;
      suggestedExpCode = String(cand);
    }
    setExpCatCode(suggestedExpCode);
    setExpCatNameAr(prefill);
    setExpCatNameEn('');
    setExpCatParentId(expensesRoot5000?.id || expenseGroupParents[0]?.id || '');

    setDeptCode(`DEP-${String(hrDepartments.length + 1).padStart(2, '0')}`);
    setDeptNameAr(prefill);
    setDeptNameEn('');
    setDeptCostCenterId('');
    setDeptShiftStart('09:00');
    setDeptShiftEnd('17:00');

    setBrCode(`BR-${String(branches.length + 1).padStart(2, '0')}`);
    setBrNameAr(prefill);
    setBrNameEn('');
    setBrCity('');
    setBrPhone('');

    const catPrefix = defaultCategoryScope === 'penalty' ? 'PEN' : defaultCategoryScope === 'bonus' ? 'BON' : 'EXP';
    setHrCatCode(`${catPrefix}-${String(hrCategories.filter(c => c.scope === defaultCategoryScope).length + 1).padStart(2, '0')}`);
    setHrCatScope(defaultCategoryScope);
    setHrCatNameAr(prefill);
    setHrCatNameEn('');
    setHrCatDesc('');

    setTtCode(`TSK-${String(taskTypes.length + 1).padStart(2, '0')}`);
    setTtNameAr(prefill);
    setTtNameEn('');
    setTtDesc('');
    setTtColor('indigo');

    setPosProfCode(`POS-${suffix}`);
    setPosProfNameAr(prefill);
    setPosProfNameEn('');
    setPosProfWhId(warehouses[0]?.id || '');

    setBomQuickNo(`BOM-${suffix}`);
    setBomQuickItemName(prefill);
    setBomQuickQty(1);
    setBomQuickCost(0);

    setWoQuickNo(`WO-${suffix}`);
    setWoQuickItemName(prefill);
    setWoQuickQty(1);

    setWsQuickCode(`WS-${String(workstations.length + 1).padStart(2, '0')}`);
    setWsQuickNameAr(prefill);
    setWsQuickNameEn('');
    setWsQuickHourRate(100);

    setAstQuickCode(`AST-${String(fixedAssets.length + 1).padStart(3, '0')}`);
    setAstQuickName(prefill);
    setAstQuickCategory(assetCategories.find(c => c.isActive)?.id || 'equipment');
    setAstQuickLocation('');
    setAstQuickCost(0);

    setAcatQuickCode(`ACAT-${String(assetCategories.length + 1).padStart(2, '0')}`);
    setAcatQuickNameAr(prefill);
    setAcatQuickNameEn('');
    setAcatQuickUsefulLife(5);

    setCampQuickCode(`CMP-${String(crmCampaigns.length + 1).padStart(3, '0')}`);
    setCampQuickName(prefill);
    setCampQuickChannel('');

    setLeadQuickName(prefill);
    setLeadQuickCompany('');
    setLeadQuickPhone('');
    setLeadQuickEmail('');

    setProjQuickTitle(prefill);
    setProjQuickClientName('');
    setProjQuickBudget(0);

    setContQuickNo(`CNT-${String(contracts.length + 1).padStart(3, '0')}`);
    setContQuickTitle(prefill);
    setContQuickParty('');
    setContQuickAmount(0);

    setHsuQuickName(prefill);
    setHsuQuickDeptId(defaultDepartmentId || medicalDepartments[0]?.id || '');
    setHsuQuickStaffDisc(
      hsuOv('staffDiscountPercent').defaultValue !== undefined
        ? Number(hsuOv('staffDiscountPercent').defaultValue)
        : 0
    );
    setHsuQuickChildrenDisc(
      hsuOv('staffChildrenDiscountPercent').defaultValue !== undefined
        ? Number(hsuOv('staffChildrenDiscountPercent').defaultValue)
        : 0
    );
    setHsuQuickProviderDisc(
      hsuOv('serviceProviderDiscountPercent').defaultValue !== undefined
        ? Number(hsuOv('serviceProviderDiscountPercent').defaultValue)
        : 0
    );

    setHcDeptQuickName(prefill);
    setHcDeptQuickNameEn('');

    setHcPracQuickName(prefill);
    setHcPracQuickDeptId(defaultDepartmentId || medicalDepartments[0]?.id || '');
    setHcPracQuickUnitId(defaultServiceUnitId || healthcareServiceUnits[0]?.id || '');
    setHcPracQuickMobile('');

    const firstIncomeAcc = chartOfAccounts.find(a => !a.isGroup && a.rootType === 'Income');
    setAptQuickName(prefill);
    setAptQuickUnitId(defaultServiceUnitId || healthcareServiceUnits[0]?.id || '');
    setAptQuickRate(0);
    setAptQuickDuration(15);
    setAptQuickIncomeAccId(firstIncomeAcc?.id || '');
    setAptQuickBillingItemId('');

    setHcPatQuickName(prefill);
    setHcPatQuickMobile('');
    setHcPatQuickSex('ذكر');
    setHcPatQuickDob('');
    setHcPatQuickNationalId('');
    setHcPatQuickStaffCat('عادي');
    setHcPatQuickLocality('');

    setPlQuickName(prefill);
    setPlQuickNameEn('');
    setPlQuickType(defaultPriceListType);
    setPlQuickIsDefault(false);

    setQuickAddError('');
    setIsQuickAddOpen(true);
    setIsOpen(false);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setQuickAddError('');

    if (entityType === 'cost_center') {
      if (!ccCode.trim() || !ccNameAr.trim()) return;
      const created = addCostCenter({
        code: ccCode.trim(),
        nameAr: ccNameAr.trim(),
        nameEn: ccNameEn.trim() || ccNameAr.trim(),
        isGroup: false,
        isActive: true
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'warehouse') {
      if (!whName.trim()) return;
      const created = addWarehouse({
        code: whCode.trim() || `WH-${Date.now().toString().slice(-3)}`,
        name: whName.trim(),
        location: whLocation.trim() || (isAr ? 'المقر الرئيسي' : 'Main'),
        isDefault: false
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'inventory_item') {
      if (!itemName.trim()) return;
      const stockNumCfg = resolveStockNumbering(settings.stockNumbering);
      const existingSkus = inventory.map(i => i.sku);
      const existingBarcodes = inventory.map(i => i.barcode || '');
      const resolvedSku = itemSku.trim() || formatNextItemCode(stockNumCfg, existingSkus);
      const resolvedBarcode =
        itemBarcode.trim() ||
        generateBarcodeFromSettings(stockNumCfg, resolvedSku, existingBarcodes) ||
        resolvedSku;

      const created = addInventoryItem({
        sku: resolvedSku,
        barcode: resolvedBarcode || undefined,
        name: itemName.trim(),
        type: itemType,
        category: itemCategory.trim() || (isAr ? 'منتجات وبضائع' : 'General'),
        unit: itemUnit.trim() || (isAr ? 'قطعة' : 'Unit'),
        salePrice: Number(itemSalePrice) || 0,
        costPrice: Number(itemCostPrice) || 0,
        stockQuantity: 0,
        minStockAlert: 0,
        warehouseId: warehouses[0]?.id,
        isActive: true
      });
      updateSettings({
        stockNumbering: advanceStockNumberingOnCreate(
          stockNumCfg,
          resolvedSku,
          resolvedBarcode,
          existingSkus,
          existingBarcodes
        )
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'item_group') {
      if (!igQuickNameAr.trim()) return;
      const created = addItemGroup({
        code: igQuickCode.trim() || `GRP-${String(itemGroups.length + 1).padStart(2, '0')}`,
        nameAr: igQuickNameAr.trim(),
        nameEn: igQuickNameEn.trim() || igQuickNameAr.trim(),
        isActive: true
      });
      onChange(created.nameAr);
      onCreated?.(created);
    } else if (entityType === 'item_unit') {
      if (!uomQuickNameAr.trim()) return;
      const created = addItemUnit({
        code: uomQuickCode.trim() || `UOM-${String(itemUnits.length + 1).padStart(2, '0')}`,
        nameAr: uomQuickNameAr.trim(),
        nameEn: uomQuickNameEn.trim() || uomQuickNameAr.trim(),
        symbol: uomQuickSymbol.trim() || uomQuickNameAr.trim(),
        isActive: true
      });
      onChange(created.nameAr);
      onCreated?.(created);
    } else if (entityType === 'client_group') {
      if (!pgQuickNameAr.trim()) return;
      const created = addClientGroup({
        code: pgQuickCode.trim() || `CG-${String(clientGroups.length + 1).padStart(2, '0')}`,
        nameAr: pgQuickNameAr.trim(),
        nameEn: pgQuickNameEn.trim() || pgQuickNameAr.trim(),
        isActive: true
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'supplier_group') {
      if (!pgQuickNameAr.trim()) return;
      const created = addSupplierGroup({
        code: pgQuickCode.trim() || `SG-${String(supplierGroups.length + 1).padStart(2, '0')}`,
        nameAr: pgQuickNameAr.trim(),
        nameEn: pgQuickNameEn.trim() || pgQuickNameAr.trim(),
        isActive: true
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'account') {
      if (!accCode.trim() || !accNameAr.trim()) return;
      const created = addAccountNode({
        code: accCode.trim(),
        nameAr: accNameAr.trim(),
        nameEn: accNameEn.trim() || accNameAr.trim(),
        rootType: accRootType,
        parentId: accParentId || undefined,
        isGroup: false
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'employee') {
      if (!empName.trim()) return;
      const pickedDept = hrDepartments.find(d => d.id === empDepartmentId);
      const pickedBranch = branches.find(b => b.id === empBranchId);
      const resolvedDeptName =
        (pickedDept ? (isAr ? pickedDept.nameAr : pickedDept.nameEn || pickedDept.nameAr) : empDepartment.trim()) ||
        (isAr ? 'الإدارة' : 'General');
      const created = addEmployee({
        name: empName.trim(),
        position: empPosition.trim() || (isAr ? 'موظف' : 'Staff'),
        departmentId: pickedDept?.id,
        department: resolvedDeptName,
        branchId: pickedBranch?.id,
        branchName: pickedBranch ? (isAr ? pickedBranch.nameAr : pickedBranch.nameEn || pickedBranch.nameAr) : undefined,
        costCenterId: pickedDept?.costCenterId,
        email: '',
        phone: empPhone.trim(),
        joinDate: new Date().toISOString().split('T')[0],
        shiftStart: pickedDept?.defaultShiftStart || '09:00',
        shiftEnd: pickedDept?.defaultShiftEnd || '17:00',
        basicSalary: 0,
        housingAllowance: 0,
        transportAllowance: 0,
        employmentType: 'full_time',
        employmentStatus: 'active',
        todayStatus: 'present',
        isActive: true
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'payment_method') {
      if (!pmNameAr.trim()) return;
      const created = addPaymentMethod({
        code: pmCode.trim() || `PM-${Date.now().toString().slice(-3)}`,
        nameAr: pmNameAr.trim(),
        nameEn: pmNameEn.trim() || pmNameAr.trim(),
        type: pmType,
        defaultAccountId: pmDefaultAccountId || undefined,
        isActive: true
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'expense_category') {
      if (!expCatCode.trim() || !expCatNameAr.trim()) return;
      const created = addAccountNode({
        code: expCatCode.trim(),
        nameAr: expCatNameAr.trim(),
        nameEn: expCatNameEn.trim() || expCatNameAr.trim(),
        rootType: 'Expense',
        parentId: expCatParentId || expensesRoot5000?.id || undefined,
        isGroup: false
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'hr_department') {
      if (!deptNameAr.trim()) return;
      const pickedCC = costCenters.find(c => c.id === deptCostCenterId);
      const created = addHrDepartment({
        code: deptCode.trim() || `DEP-${Date.now().toString().slice(-3)}`,
        nameAr: deptNameAr.trim(),
        nameEn: deptNameEn.trim() || deptNameAr.trim(),
        costCenterId: deptCostCenterId || undefined,
        costCenterName: pickedCC ? `${pickedCC.code} - ${isAr ? pickedCC.nameAr : pickedCC.nameEn || pickedCC.nameAr}` : undefined,
        defaultShiftStart: deptShiftStart || '09:00',
        defaultShiftEnd: deptShiftEnd || '17:00',
        isActive: true
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'branch') {
      if (!brNameAr.trim()) return;
      const created = addBranch({
        code: brCode.trim() || `BR-${Date.now().toString().slice(-3)}`,
        nameAr: brNameAr.trim(),
        nameEn: brNameEn.trim() || brNameAr.trim(),
        city: brCity.trim() || undefined,
        phone: brPhone.trim() || undefined,
        isDefault: false,
        isActive: true
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'hr_category') {
      if (!hrCatNameAr.trim()) return;
      const created = addHrCategory({
        code: hrCatCode.trim() || `CAT-${Date.now().toString().slice(-3)}`,
        scope: hrCatScope,
        nameAr: hrCatNameAr.trim(),
        nameEn: hrCatNameEn.trim() || hrCatNameAr.trim(),
        description: hrCatDesc.trim() || undefined,
        isActive: true
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'task_type') {
      if (!ttNameAr.trim()) return;
      const created = addTaskType({
        code: ttCode.trim() || `TSK-${Date.now().toString().slice(-3)}`,
        nameAr: ttNameAr.trim(),
        nameEn: ttNameEn.trim() || ttNameAr.trim(),
        description: ttDesc.trim() || undefined,
        color: ttColor,
        isActive: true
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'pos_profile') {
      if (!posProfNameAr.trim()) return;
      const wh = warehouses.find(w => w.id === posProfWhId) || warehouses[0];
      const created = addPosProfile({
        code: posProfCode.trim() || `POS-${Date.now().toString().slice(-3)}`,
        nameAr: posProfNameAr.trim(),
        nameEn: posProfNameEn.trim() || posProfNameAr.trim(),
        warehouseId: wh?.id || '',
        warehouseName: wh?.name || (isAr ? 'المستودع الرئيسي' : 'Main Warehouse'),
        allowedPaymentMethodIds: paymentMethods.filter(pm => pm.isActive).map(pm => pm.id),
        applyTax: false,
        allowDiscount: true,
        maxDiscountPercent: 20,
        allowNegativeStock: false,
        autoPrintReceipt: true,
        isActive: true
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'bom') {
      if (!bomQuickItemName.trim()) return;
      const qty = Math.max(1, Number(bomQuickQty) || 1);
      const cost = Math.max(0, Number(bomQuickCost) || 0);
      const created = addBom({
        bomNo: bomQuickNo.trim() || `BOM-${Date.now().toString().slice(-3)}`,
        itemName: bomQuickItemName.trim(),
        quantity: qty,
        uom: isAr ? 'وحدة' : 'Unit',
        items: [],
        rawMaterialCost: 0,
        operatingCost: cost,
        totalCost: cost,
        unitCost: cost / qty,
        isActive: true,
        isDefault: true
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'work_order') {
      if (!woQuickItemName.trim()) return;
      const today = new Date().toISOString().split('T')[0];
      const defaultWh = warehouses[0];
      const created = addWorkOrder({
        workOrderNo: woQuickNo.trim() || `WO-${Date.now().toString().slice(-3)}`,
        productionItemName: woQuickItemName.trim(),
        qtyToManufacture: Math.max(1, Number(woQuickQty) || 1),
        producedQty: 0,
        materialTransferredQty: 0,
        sourceWarehouseId: defaultWh?.id,
        sourceWarehouseName: defaultWh?.name,
        targetWarehouseId: defaultWh?.id,
        targetWarehouseName: defaultWh?.name,
        plannedStartDate: today,
        expectedDeliveryDate: today,
        estimatedCost: 0,
        actualCost: 0,
        status: 'not_started'
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'workstation') {
      if (!wsQuickNameAr.trim()) return;
      const rate = Math.max(0, Number(wsQuickHourRate) || 0);
      const created = addWorkstation({
        code: wsQuickCode.trim() || `WS-${Date.now().toString().slice(-3)}`,
        nameAr: wsQuickNameAr.trim(),
        nameEn: wsQuickNameEn.trim() || wsQuickNameAr.trim(),
        workstationType: isAr ? 'خط إنتاج' : 'Production Line',
        hourRateElectricity: Math.round(rate * 0.2),
        hourRateLabor: Math.round(rate * 0.6),
        hourRateRent: Math.round(rate * 0.2),
        totalHourRate: rate,
        workingHoursPerDay: 8,
        productionCapacity: 100,
        status: 'active'
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'fixed_asset') {
      if (!astQuickName.trim()) return;
      const assetAccount = chartOfAccounts.find(a => !a.isGroup && a.rootType === 'Asset');
      const created = addFixedAsset({
        assetCode: astQuickCode.trim() || `AST-${Date.now().toString().slice(-3)}`,
        name: astQuickName.trim(),
        category: astQuickCategory,
        accountId: assetAccount?.id || '',
        purchaseDate: new Date().toISOString().split('T')[0],
        purchaseCost: Math.max(0, Number(astQuickCost) || 0),
        accumulatedDepreciation: 0,
        usefulLifeYears: 5,
        location: astQuickLocation.trim() || undefined,
        status: 'active'
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'asset_category') {
      if (!acatQuickNameAr.trim()) return;
      const created = addAssetCategory({
        code: acatQuickCode.trim() || `ACAT-${String(assetCategories.length + 1).padStart(2, '0')}`,
        nameAr: acatQuickNameAr.trim(),
        nameEn: acatQuickNameEn.trim() || acatQuickNameAr.trim(),
        defaultUsefulLifeYears: acatQuickUsefulLife > 0 ? Number(acatQuickUsefulLife) : undefined,
        isActive: true
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'crm_campaign') {
      if (!campQuickName.trim()) return;
      const today = new Date().toISOString().split('T')[0];
      const created = addCrmCampaign({
        code: campQuickCode.trim() || `CMP-${Date.now().toString().slice(-3)}`,
        name: campQuickName.trim(),
        channel: campQuickChannel.trim() || (isAr ? 'تسويق رقمي' : 'Digital'),
        status: 'active',
        startDate: today,
        budget: 0,
        actualCost: 0,
        expectedRevenue: 0
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'crm_lead') {
      if (!leadQuickName.trim()) return;
      const created = addCrmLead({
        leadNo: `LEAD-${String(crmLeads.length + 1).padStart(3, '0')}`,
        leadName: leadQuickName.trim(),
        companyName: leadQuickCompany.trim() || undefined,
        phone: leadQuickPhone.trim() || undefined,
        email: leadQuickEmail.trim() || undefined,
        source: 'other',
        status: 'lead',
        estimatedValue: 0
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'project') {
      if (!projQuickTitle.trim()) return;
      const today = new Date().toISOString().split('T')[0];
      const created = addProject({
        title: projQuickTitle.trim(),
        clientName: projQuickClientName.trim() || undefined,
        budget: Math.max(0, Number(projQuickBudget) || 0),
        spent: 0,
        startDate: today,
        deadline: today,
        status: 'planning',
        progressPercent: 0,
        tasks: []
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'project_contract') {
      if (!contQuickTitle.trim()) return;
      const today = new Date().toISOString().split('T')[0];
      const created = addContract({
        contractNumber: contQuickNo.trim() || `CNT-${String(contracts.length + 1).padStart(3, '0')}`,
        title: contQuickTitle.trim(),
        projectId: projects[0]?.id || '',
        projectName: projects[0]?.title || undefined,
        clientId: '',
        clientName: contQuickParty.trim() || undefined,
        totalAmount: Math.max(0, Number(contQuickAmount) || 0),
        startDate: today,
        endDate: today,
        status: 'active',
        paymentTerms: isAr ? 'حسب المستخلصات' : 'Per Certificates'
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'hc_service_unit') {
      if (!hsuQuickName.trim()) return;
      const pickedDept = medicalDepartments.find(d => d.id === hsuQuickDeptId);
      const created = addHealthcareServiceUnit({
        name: hsuQuickName.trim(),
        departmentId: pickedDept?.id,
        departmentName: pickedDept?.name,
        allowAppointments: true,
        staffDiscountPercent: Number(hsuQuickStaffDisc) || 0,
        staffChildrenDiscountPercent: Number(hsuQuickChildrenDisc) || 0,
        serviceProviderDiscountPercent: Number(hsuQuickProviderDisc) || 0,
        isActive: true
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'hc_department') {
      if (!hcDeptQuickName.trim()) return;
      const created = addMedicalDepartment({
        name: hcDeptQuickName.trim(),
        nameEn: hcDeptQuickNameEn.trim() || hcDeptQuickName.trim(),
        isActive: true
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'hc_practitioner') {
      if (!hcPracQuickName.trim()) return;
      const pickedDept = medicalDepartments.find(d => d.id === hcPracQuickDeptId);
      const created = addHealthcarePractitioner({
        practitionerName: hcPracQuickName.trim(),
        departmentId: pickedDept?.id,
        departmentName: pickedDept?.name,
        serviceUnitIds: hcPracQuickUnitId ? [hcPracQuickUnitId] : [],
        status: 'Active',
        serviceRevenueShares: [],
        mobile: hcPracQuickMobile.trim() || undefined
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'hc_appointment_type') {
      if (!aptQuickName.trim()) return;
      const resolvedRate = Math.max(0, Number(aptQuickRate) || 0);
      const resolvedDuration = Math.max(1, Number(aptQuickDuration) || 15);
      const targetUnitId = aptQuickUnitId || defaultServiceUnitId || healthcareServiceUnits[0]?.id || '';
      const incomeAcc =
        chartOfAccounts.find(a => a.id === aptQuickIncomeAccId) ||
        chartOfAccounts.find(a => !a.isGroup && a.rootType === 'Income');
      let billingItem = inventory.find(i => i.id === aptQuickBillingItemId);
      if (!billingItem) {
        billingItem = addInventoryItem({
          sku: `HC-${Date.now().toString().slice(-4)}`,
          name: aptQuickName.trim(),
          type: 'service',
          category: 'خدمات طبية',
          unit: 'خدمة',
          salePrice: resolvedRate,
          costPrice: 0,
          stockQuantity: 0,
          minStockAlert: 0,
          isActive: true
        });
      }
      const created = addAppointmentType({
        name: aptQuickName.trim(),
        allowBookingFor: 'Service Unit',
        defaultDuration: resolvedDuration,
        serviceItems: [
          {
            id: `apt-si-${Date.now().toString().slice(-5)}`,
            dt: 'Healthcare Service Unit',
            dn: targetUnitId,
            billingItemId: billingItem.id,
            billingItemName: billingItem.name,
            rate: resolvedRate,
            incomeAccountId: incomeAcc?.id || '',
            incomeAccountName: incomeAcc?.nameAr || ''
          }
        ],
        isActive: true
      });
      onChange(created.id);
      onCreated?.(created);
    } else if (entityType === 'hc_patient') {
      if (!hcPatQuickName.trim() || !hcPatQuickMobile.trim()) {
        setQuickAddError(isAr ? 'اسم المريض ورقم الموبايل مطلوبان.' : 'Patient name and mobile are required.');
        return;
      }
      const res = addPatient({
        patientName: hcPatQuickName.trim(),
        sex: hcPatQuickSex || 'ذكر',
        mobile: hcPatQuickMobile.trim(),
        dateOfBirth: hcPatQuickDob || undefined,
        nationalId: hcPatQuickNationalId.trim() || undefined,
        locality: hcPatQuickLocality.trim(),
        fullAddress: hcPatQuickLocality.trim(),
        staffCategory: normalizeStaffCategory(hcPatQuickStaffCat)
      });
      if (!res.ok || !res.patient) {
        setQuickAddError(res.error || (isAr ? 'تعذر تسجيل المريض.' : 'Failed to create patient.'));
        return;
      }
      onChange(res.patient.id);
      onCreated?.(res.patient);
    } else if (entityType === 'price_list') {
      if (!plQuickName.trim()) return;
      const created = addPriceList({
        name: plQuickName.trim(),
        nameEn: plQuickNameEn.trim() || plQuickName.trim(),
        type: plQuickType,
        currency: settings.currency || 'SAR',
        isDefault: plQuickIsDefault,
        isActive: true
      });
      onChange(created.id);
      onCreated?.(created);
    }

    setIsQuickAddOpen(false);
    setSearchTerm('');
  };

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {label && (
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      {/* Unified trigger box matching PartySearchSelect */}
      <div
        ref={triggerRef}
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={() => {
          if (!disabled) setIsOpen(prev => !prev);
        }}
        onKeyDown={e => {
          if (disabled) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsOpen(prev => !prev);
          } else if (e.key === 'Escape') {
            setIsOpen(false);
          }
        }}
        className={`w-full flex items-center justify-between border rounded-lg transition-colors ${
          compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
        } ${
          disabled
            ? 'bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 opacity-60 cursor-not-allowed'
            : isOpen
            ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-white dark:bg-slate-900 cursor-pointer'
            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 cursor-pointer'
        }`}
      >
        <span
          className={
            currentDisplay
              ? 'text-slate-900 dark:text-white font-medium truncate pe-1.5'
              : 'text-slate-400 truncate pe-1.5'
          }
        >
          {currentDisplay || placeholder || defaultPlaceholders[entityType]}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          {currentDisplay && !required && !disabled && value !== (allowAllOption?.value ?? '') && (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                onChange(allowAllOption ? allowAllOption.value : '');
              }}
              className="p-0.5 text-slate-400 hover:text-rose-500 rounded-sm"
              title={isAr ? 'مسح الاختيار' : 'Clear selection'}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </div>
      </div>

      {/* Portal Dropdown with Live Search & Instant Quick-Add */}
      {isOpen &&
        dropdownCoords &&
        createPortal(
          <div
            ref={dropdownRef}
            style={{
              position: 'fixed',
              top: dropdownCoords.openUpwards ? undefined : dropdownCoords.top,
              bottom: dropdownCoords.openUpwards ? window.innerHeight - dropdownCoords.top : undefined,
              left: dropdownCoords.left,
              width: dropdownCoords.width
            }}
            className="z-[90] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100"
          >
            {/* Search Header */}
            <div className="p-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
              <div className="relative">
                <Search
                  className={`w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 text-slate-400 ${
                    isAr ? 'right-2.5' : 'left-2.5'
                  }`}
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder={isAr ? 'اكتب للبحث...' : 'Type to search...'}
                  className={`w-full py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500 ${
                    isAr ? 'pr-8 pl-2' : 'pl-8 pr-2'
                  }`}
                  onClick={e => e.stopPropagation()}
                />
              </div>
            </div>

            {/* Results List */}
            <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
              {allowAllOption &&
                (!searchTerm.trim() ||
                  allowAllOption.label.toLowerCase().includes(searchTerm.toLowerCase().trim())) && (
                  <div
                    onClick={() => {
                      onChange(allowAllOption.value);
                      setIsOpen(false);
                      setSearchTerm('');
                    }}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
                      value === allowAllOption.value
                        ? 'bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-semibold'
                        : 'text-slate-700 dark:text-slate-300 font-medium'
                    }`}
                  >
                    <span className="truncate">{allowAllOption.label}</span>
                    {value === allowAllOption.value && (
                      <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    )}
                  </div>
                )}

              {filteredOptions.map(opt => {
                const isSelected = opt.value === value;
                return (
                  <div
                    key={opt.value}
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                      setSearchTerm('');
                    }}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
                      isSelected
                        ? 'bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-semibold'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />}
                  </div>
                );
              })}

              {filteredOptions.length === 0 && (
                <div className="p-4 text-center text-xs text-slate-500">
                  <p>
                    {searchTerm.trim()
                      ? isAr
                        ? `لم يتم العثور على ${entitySingularAr[entityType]} باسم "${searchTerm.trim()}"`
                        : `No ${entitySingularEn[entityType]} found matching "${searchTerm.trim()}"`
                      : isAr
                      ? 'لا توجد عناصر مسجلة حالياً'
                      : 'No items registered yet'}
                  </p>
                  {canQuickAdd && (
                    <button
                      type="button"
                      onClick={handleOpenQuickAdd}
                      className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        {searchTerm.trim() && entityType !== 'searchable'
                          ? isAr
                            ? `إضافة "${searchTerm.trim()}" كـ ${entitySingularAr[entityType]} جديد`
                            : `Add "${searchTerm.trim()}" as ${entitySingularEn[entityType]}`
                          : onAddNewLabel || addNewLabel || defaultAddLabels[entityType]}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Persistent Quick-Add Footer Button */}
            {canQuickAdd && filteredOptions.length > 0 && (
              <div className="p-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
                <button
                  type="button"
                  onClick={handleOpenQuickAdd}
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded-md transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{onAddNewLabel || addNewLabel || defaultAddLabels[entityType]}</span>
                </button>
              </div>
            )}
          </div>,
          document.body
        )}

      {/* Portal Quick-Add Modal (avoids nested <form> inside parent forms) */}
      {isQuickAddOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setIsQuickAddOpen(false)}
          >
            <div
              className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Plus className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">{modalTitles[entityType]}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsQuickAddOpen(false)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSave} className="p-5 space-y-3.5 text-xs">
                {quickAddError && (
                  <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-semibold">
                    {quickAddError}
                  </div>
                )}
                {entityType === 'cost_center' && (
                  <>
                    <div className="hidden">
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رمز مركز التكلفة' : 'Code'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        readOnly
                        disabled
                        value={ccCode}
                        title={isAr ? 'رمز مركز التكلفة ثابت ولا يمكن تعديله' : 'Code is fixed and cannot be modified'}
                        className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم مركز التكلفة (عربي)' : 'Name (Arabic)'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={ccNameAr}
                        onChange={e => setCcNameAr(e.target.value)}
                        placeholder={isAr ? 'مثال: فرع جدة' : 'e.g. Jeddah Branch'}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'الاسم بالإنجليزية (اختياري)' : 'Name (English)'}
                      </label>
                      <input
                        type="text"
                        value={ccNameEn}
                        onChange={e => setCcNameEn(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </>
                )}

                {entityType === 'warehouse' && (
                  <>
                    <div className="grid grid-cols-1 gap-3">
                      <div className="hidden">
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'كود المستودع' : 'Warehouse Code'}
                        </label>
                        <input
                          type="text"
                          required
                          readOnly
                          disabled
                          value={whCode}
                          title={isAr ? 'كود المستودع ثابت ولا يمكن تعديله' : 'Warehouse code is fixed and cannot be modified'}
                          className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الموقع / المدينة' : 'Location'}
                        </label>
                        <input
                          type="text"
                          value={whLocation}
                          onChange={e => setWhLocation(e.target.value)}
                          placeholder={isAr ? 'مثال: المنطقة الصناعية' : 'Location'}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم المستودع' : 'Warehouse Name'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={whName}
                        onChange={e => setWhName(e.target.value)}
                        placeholder={isAr ? 'مثال: مستودع الدمام الفرعي' : 'e.g. Dammam Branch Warehouse'}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </>
                )}

                {entityType === 'inventory_item' && (
                  <>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم الصنف' : 'Item Name'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={itemName}
                        onChange={e => setItemName(e.target.value)}
                        placeholder={isAr ? 'مثال: راوتر صناعي 5G' : 'Item name'}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className={`grid ${resolveStockNumbering(settings.stockNumbering).itemCodeAutoGenerate ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'نوع الصنف' : 'Item Type'}
                        </label>
                        <select
                          value={itemType}
                          onChange={e => setItemType(e.target.value as ItemType)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        >
                          <option value="product">{isAr ? 'منتج يخزن' : 'Stock Product'}</option>
                          <option value="raw_material">{isAr ? 'مادة خام' : 'Raw Material'}</option>
                          <option value="service">{isAr ? 'خدمة' : 'Service'}</option>
                        </select>
                      </div>
                      <div className={resolveStockNumbering(settings.stockNumbering).itemCodeAutoGenerate ? 'hidden' : ''}>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'كود الصنف' : 'Item Code'}
                        </label>
                        {(() => {
                          const isAutoSku = resolveStockNumbering(settings.stockNumbering).itemCodeAutoGenerate;
                          return (
                            <input
                              type="text"
                              dir="ltr"
                              readOnly={isAutoSku}
                              disabled={isAutoSku}
                              value={itemSku}
                              onChange={e => {
                                const val = e.target.value;
                                setItemSku(val);
                                const cfg = resolveStockNumbering(settings.stockNumbering);
                                if (!itemBarcodeTouched && (!cfg.barcodeEnabled || cfg.barcodeMethod === 'item_code')) {
                                  setItemBarcode(val);
                                }
                              }}
                              title={isAutoSku ? (isAr ? 'كود الصنف ثابت ولا يمكن تعديله' : 'Item code is fixed and cannot be modified') : undefined}
                              placeholder={isAr ? 'تلقائي أو اكتب الكود' : 'Auto or manual'}
                              className={`w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg font-mono ${
                                isAutoSku
                                  ? 'bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 cursor-not-allowed select-all'
                                  : 'bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white'
                              }`}
                            />
                          );
                        })()}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'مجموعة الصنف' : 'Item Group'}
                        </label>
                        {itemGroups.length > 0 ? (
                          <select
                            value={itemCategory}
                            onChange={e => setItemCategory(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          >
                            {itemGroups.map(g => (
                              <option key={g.id} value={g.nameAr}>
                                {isAr ? g.nameAr : g.nameEn || g.nameAr}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={itemCategory}
                            onChange={e => setItemCategory(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          />
                        )}
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'وحدة القياس' : 'Unit'}
                        </label>
                        {itemUnits.length > 0 ? (
                          <select
                            value={itemUnit}
                            onChange={e => setItemUnit(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          >
                            {itemUnits.map(u => (
                              <option key={u.id} value={u.nameAr}>
                                {isAr ? u.nameAr : u.nameEn || u.nameAr}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={itemUnit}
                            onChange={e => setItemUnit(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          />
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'سعر البيع' : 'Sale Price'}
                        </label>
                        <NumericInput
                          min={0}
                          value={itemSalePrice}
                          onChange={setItemSalePrice}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'سعر التكلفة' : 'Cost Price'}
                        </label>
                        <NumericInput
                          min={0}
                          value={itemCostPrice}
                          onChange={setItemCostPrice}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الباركود' : 'Barcode'}
                        </label>
                        <div className="flex gap-1">
                          <input
                            type="text"
                            dir="ltr"
                            value={itemBarcode}
                            onChange={e => {
                              setItemBarcodeTouched(true);
                              setItemBarcode(e.target.value);
                            }}
                            placeholder={itemSku || '628...'}
                            className="w-full min-w-0 px-2 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const cfg = resolveStockNumbering(settings.stockNumbering);
                              setItemBarcode(
                                generateBarcodeFromSettings(cfg, itemSku, inventory.map(i => i.barcode || ''))
                              );
                              setItemBarcodeTouched(false);
                            }}
                            className="px-2 py-1 text-[10px] font-semibold bg-slate-200 dark:bg-slate-700 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-slate-700 dark:text-slate-200 rounded-lg shrink-0"
                            title={isAr ? 'توليد باركود حسب الإعدادات' : 'Generate Barcode'}
                          >
                            {isAr ? 'توليد' : 'Gen'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {entityType === 'item_group' && (
                  <>
                    <div className="grid grid-cols-1 gap-3">
                      <div className="hidden">
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الكود' : 'Code'}
                        </label>
                        <input
                          type="text"
                          readOnly
                          disabled
                          value={igQuickCode}
                          title={isAr ? 'الكود ثابت ولا يمكن تعديله' : 'Code is fixed and cannot be modified'}
                          className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'اسم مجموعة الصنف' : 'Item Group Name'} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={igQuickNameAr}
                          onChange={e => setIgQuickNameAr(e.target.value)}
                          placeholder={isAr ? 'مثال: إلكترونيات، مواد غذائية...' : 'e.g. Electronics'}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'الاسم بالإنجليزية (اختياري)' : 'English Name (Optional)'}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={igQuickNameEn}
                        onChange={e => setIgQuickNameEn(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </>
                )}

                {(entityType === 'client_group' || entityType === 'supplier_group') && (
                  <>
                    <div className="grid grid-cols-1 gap-3">
                      <div className="hidden">
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الكود' : 'Code'}
                        </label>
                        <input
                          type="text"
                          readOnly
                          disabled
                          value={pgQuickCode}
                          title={isAr ? 'الكود ثابت ولا يمكن تعديله' : 'Code is fixed and cannot be modified'}
                          className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {entityType === 'client_group'
                            ? isAr
                              ? 'اسم مجموعة العملاء'
                              : 'Client Group Name'
                            : isAr
                            ? 'اسم مجموعة الموردين'
                            : 'Supplier Group Name'}{' '}
                          <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={pgQuickNameAr}
                          onChange={e => setPgQuickNameAr(e.target.value)}
                          placeholder={
                            entityType === 'client_group'
                              ? isAr
                                ? 'مثال: عملاء جملة، شركات، أفراد...'
                                : 'e.g. Wholesale, Corporate'
                              : isAr
                              ? 'مثال: موردو بضائع، مقاولون، خدمات...'
                              : 'e.g. Raw Materials, Services'
                          }
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'الاسم بالإنجليزية (اختياري)' : 'English Name (Optional)'}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={pgQuickNameEn}
                        onChange={e => setPgQuickNameEn(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </>
                )}

                {entityType === 'item_unit' && (
                  <>
                    <div className="grid grid-cols-1 gap-3">
                      <div className="hidden">
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الكود' : 'Code'}
                        </label>
                        <input
                          type="text"
                          readOnly
                          disabled
                          value={uomQuickCode}
                          title={isAr ? 'الكود ثابت ولا يمكن تعديله' : 'Code is fixed and cannot be modified'}
                          className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'اسم وحدة القياس' : 'Unit Name'} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={uomQuickNameAr}
                          onChange={e => setUomQuickNameAr(e.target.value)}
                          placeholder={isAr ? 'مثال: قطعة، علبة، كرتونة، كيلو...' : 'e.g. Piece, Box'}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الاسم بالإنجليزية' : 'English Name'}
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={uomQuickNameEn}
                          onChange={e => setUomQuickNameEn(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الرمز المختصر' : 'Symbol'}
                        </label>
                        <input
                          type="text"
                          value={uomQuickSymbol}
                          onChange={e => setUomQuickSymbol(e.target.value)}
                          placeholder={isAr ? 'قطعة / كجم' : 'pcs / kg'}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </>
                )}

                {entityType === 'account' && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'التصنيف' : 'Root Type'}
                        </label>
                        <select
                          value={accRootType}
                          onChange={e => setAccRootType(e.target.value as AccountRootType)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        >
                          <option value="Asset">{isAr ? 'أصول' : 'Asset'}</option>
                          <option value="Liability">{isAr ? 'التزامات' : 'Liability'}</option>
                          <option value="Equity">{isAr ? 'حقوق ملكية' : 'Equity'}</option>
                          <option value="Income">{isAr ? 'إيرادات' : 'Income'}</option>
                          <option value="Expense">{isAr ? 'مصروفات' : 'Expense'}</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'رمز الحساب' : 'Account Code'} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={accCode}
                          onChange={e => setAccCode(e.target.value)}
                          placeholder="e.g. 5140"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'الحساب الأب (اختياري)' : 'Parent Group'}
                      </label>
                      <select
                        value={accParentId}
                        onChange={e => setAccParentId(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      >
                        <option value="">{isAr ? '— اختر الحساب الأب —' : '— Select Parent —'}</option>
                        {chartOfAccounts
                          .filter(a => a.isGroup)
                          .map(a => (
                            <option key={a.id} value={a.id}>
                              {a.code} - {isAr ? a.nameAr : a.nameEn}
                            </option>
                          ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم الحساب (عربي)' : 'Account Name'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={accNameAr}
                        onChange={e => setAccNameAr(e.target.value)}
                        placeholder={isAr ? 'مثال: مصاريف شحن وتوصيل' : 'Account name'}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم الحساب (إنجليزي)' : 'Name (English)'}
                      </label>
                      <input
                        type="text"
                        value={accNameEn}
                        onChange={e => setAccNameEn(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </>
                )}

                {entityType === 'employee' && (
                  <>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم الموظف' : 'Employee Name'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={empName}
                        onChange={e => setEmpName(e.target.value)}
                        placeholder={isAr ? 'مثال: أحمد محمود' : 'Employee name'}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'المسمى الوظيفي' : 'Position'}
                        </label>
                        <input
                          type="text"
                          value={empPosition}
                          onChange={e => setEmpPosition(e.target.value)}
                          placeholder={isAr ? 'مثال: محاسب / مندوب' : 'Position'}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'القسم' : 'Department'}
                        </label>
                        {hrDepartments.length > 0 ? (
                          <select
                            value={empDepartmentId}
                            onChange={e => setEmpDepartmentId(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          >
                            <option value="">{isAr ? '— عام —' : '— General —'}</option>
                            {hrDepartments.map(d => (
                              <option key={d.id} value={d.id}>
                                {isAr ? d.nameAr : d.nameEn || d.nameAr}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={empDepartment}
                            onChange={e => setEmpDepartment(e.target.value)}
                            placeholder={isAr ? 'الإدارة' : 'Department'}
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          />
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'رقم الهاتف' : 'Phone'}
                        </label>
                        <input
                          type="text"
                          value={empPhone}
                          onChange={e => setEmpPhone(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                      {branches.length > 0 && (
                        <div>
                          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            {isAr ? 'الفرع' : 'Branch'}
                          </label>
                          <select
                            value={empBranchId}
                            onChange={e => setEmpBranchId(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          >
                            <option value="">{isAr ? '— المركز الرئيسي —' : '— Head Office —'}</option>
                            {branches.map(b => (
                              <option key={b.id} value={b.id}>
                                {isAr ? b.nameAr : b.nameEn || b.nameAr}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {entityType === 'payment_method' && (
                  <>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم طريقة السداد (عربي)' : 'Payment Method Name (Arabic)'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={pmNameAr}
                        onChange={e => setPmNameAr(e.target.value)}
                        placeholder={isAr ? 'مثال: فودافون كاش / تمارا / مدى / تحويل' : 'e.g. InstaPay / Vodafone Cash / Mada'}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                      <div className="hidden">
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الكود' : 'Code'}
                        </label>
                        <input
                          type="text"
                          readOnly
                          disabled
                          value={pmCode}
                          title={isAr ? 'الكود ثابت ولا يمكن تعديله' : 'Code is fixed and cannot be modified'}
                          className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'النوع' : 'Category'}
                        </label>
                        <select
                          value={pmType}
                          onChange={e => setPmType(e.target.value as PaymentMethodCategory)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        >
                          <option value="cash">{isAr ? 'نقدي / خزينة' : 'Cash'}</option>
                          <option value="bank">{isAr ? 'تحويل بنكي' : 'Bank Transfer'}</option>
                          <option value="card">{isAr ? 'بطاقة / شبكة' : 'Card / POS'}</option>
                          <option value="check">{isAr ? 'شيك مصرفي' : 'Check'}</option>
                          <option value="wallet">{isAr ? 'محفظة إلكترونية / إنستاباي' : 'Digital Wallet'}</option>
                          <option value="other">{isAr ? 'أخرى' : 'Other'}</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'الاسم بالإنجليزية (اختياري)' : 'Name (English)'}
                      </label>
                      <input
                        type="text"
                        value={pmNameEn}
                        onChange={e => setPmNameEn(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'حساب الخزينة / البنك الافتراضي (اختياري)' : 'Default Cash / Bank Account'}
                      </label>
                      <select
                        value={pmDefaultAccountId}
                        onChange={e => setPmDefaultAccountId(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      >
                        <option value="">{isAr ? '— بدون ربط تلقائي —' : '— None —'}</option>
                        {chartOfAccounts
                          .filter(a => !a.isGroup && a.rootType === 'Asset')
                          .map(a => (
                            <option key={a.id} value={a.id}>
                              {a.code} - {isAr ? a.nameAr : a.nameEn}
                            </option>
                          ))}
                      </select>
                    </div>
                  </>
                )}

                {entityType === 'expense_category' && (
                  <>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم بند الصرف (عربي)' : 'Expense Item Name (Arabic)'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={expCatNameAr}
                        onChange={e => setExpCatNameAr(e.target.value)}
                        placeholder={isAr ? 'مثال: مصاريف دعاية وإعلان، صيانة وتشغيل' : 'e.g. Advertising & Maintenance'}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'رقم الحساب (تحت 5000)' : 'Account Code'} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={expCatCode}
                          onChange={e => setExpCatCode(e.target.value)}
                          placeholder="5400"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'يندرج تحت حساب' : 'Parent Account'}
                        </label>
                        <select
                          value={expCatParentId}
                          onChange={e => setExpCatParentId(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        >
                          {expenseGroupParents.map(g => (
                            <option key={g.id} value={g.id}>
                              {g.code} - {isAr ? g.nameAr : g.nameEn}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'الاسم بالإنجليزية (اختياري)' : 'Name (English)'}
                      </label>
                      <input
                        type="text"
                        value={expCatNameEn}
                        onChange={e => setExpCatNameEn(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </>
                )}

                {entityType === 'hr_department' && (
                  <>
                    <div className="grid grid-cols-1 gap-3">
                      <div className="hidden">
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الكود' : 'Code'} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          readOnly
                          disabled
                          value={deptCode}
                          title={isAr ? 'كود القسم ثابت ولا يمكن تعديله' : 'Code is fixed and cannot be modified'}
                          className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'اسم القسم (عربي)' : 'Department Name (AR)'} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={deptNameAr}
                          onChange={e => setDeptNameAr(e.target.value)}
                          placeholder={isAr ? 'مثال: الحسابات / خدمة العملاء' : 'Department name'}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الاسم بالإنجليزية' : 'Name (EN)'}
                        </label>
                        <input
                          type="text"
                          value={deptNameEn}
                          onChange={e => setDeptNameEn(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'مركز التكلفة' : 'Cost Center'}
                        </label>
                        <select
                          value={deptCostCenterId}
                          onChange={e => setDeptCostCenterId(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        >
                          <option value="">{isAr ? '— بدون —' : '— None —'}</option>
                          {costCenters
                            .filter(cc => !cc.isGroup && cc.isActive)
                            .map(cc => (
                              <option key={cc.id} value={cc.id}>
                                {cc.code} - {isAr ? cc.nameAr : cc.nameEn || cc.nameAr}
                              </option>
                            ))}
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'بداية الدوام' : 'Shift Start'}
                        </label>
                        <input
                          type="time"
                          value={deptShiftStart}
                          onChange={e => setDeptShiftStart(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'نهاية الدوام' : 'Shift End'}
                        </label>
                        <input
                          type="time"
                          value={deptShiftEnd}
                          onChange={e => setDeptShiftEnd(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </>
                )}

                {entityType === 'branch' && (
                  <>
                    <div className="grid grid-cols-1 gap-3">
                      <div className="hidden">
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'كود الفرع' : 'Branch Code'} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          readOnly
                          disabled
                          value={brCode}
                          title={isAr ? 'كود الفرع ثابت ولا يمكن تعديله' : 'Branch code is fixed and cannot be modified'}
                          className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'اسم الفرع (عربي)' : 'Branch Name (AR)'} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={brNameAr}
                          onChange={e => setBrNameAr(e.target.value)}
                          placeholder={isAr ? 'مثال: فرع القاهرة / فرع الجيزة' : 'e.g. Cairo Branch'}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'الاسم بالإنجليزية (اختياري)' : 'Name (English)'}
                      </label>
                      <input
                        type="text"
                        value={brNameEn}
                        onChange={e => setBrNameEn(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'المدينة' : 'City'}
                        </label>
                        <input
                          type="text"
                          value={brCity}
                          onChange={e => setBrCity(e.target.value)}
                          placeholder={isAr ? 'القاهرة / الشرقية...' : 'City'}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'هاتف الفرع' : 'Phone'}
                        </label>
                        <input
                          type="text"
                          value={brPhone}
                          onChange={e => setBrPhone(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </>
                )}

                {entityType === 'hr_category' && (
                  <>
                    <div className="grid grid-cols-1 gap-3">
                      <div className="hidden">
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الكود' : 'Code'}
                        </label>
                        <input
                          type="text"
                          required
                          readOnly
                          disabled
                          value={hrCatCode}
                          title={isAr ? 'الكود ثابت ولا يمكن تعديله' : 'Code is fixed and cannot be modified'}
                          className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'النطاق' : 'Scope'}
                        </label>
                        <select
                          value={hrCatScope}
                          onChange={e => setHrCatScope(e.target.value as HrCategoryScope)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        >
                          <option value="penalty">{isAr ? 'جزاءات وخصومات' : 'Penalties'}</option>
                          <option value="bonus">{isAr ? 'مكافآت وحوافز' : 'Bonuses'}</option>
                          <option value="expense">{isAr ? 'مصروفات الموظفين' : 'Employee Expenses'}</option>
                          <option value="leave">{isAr ? 'أنواع الإجازات المخصصة' : 'Custom Leave Types'}</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم التصنيف (عربي)' : 'Category Name (AR)'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={hrCatNameAr}
                        onChange={e => setHrCatNameAr(e.target.value)}
                        placeholder={isAr ? 'مثال: بدل انتقال / غياب إضافي' : 'Category name'}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'الاسم بالإنجليزية (اختياري)' : 'Name (English)'}
                      </label>
                      <input
                        type="text"
                        value={hrCatNameEn}
                        onChange={e => setHrCatNameEn(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'وصف مختصر' : 'Description'}
                      </label>
                      <input
                        type="text"
                        value={hrCatDesc}
                        onChange={e => setHrCatDesc(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </>
                )}

                {entityType === 'task_type' && (
                  <>
                    <div className="grid grid-cols-1 gap-3">
                      <div className="hidden">
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الكود' : 'Code'}
                        </label>
                        <input
                          type="text"
                          required
                          readOnly
                          disabled
                          value={ttCode}
                          title={isAr ? 'الكود ثابت ولا يمكن تعديله' : 'Code is fixed and cannot be modified'}
                          className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'لون التمييز' : 'Badge Color'}
                        </label>
                        <select
                          value={ttColor}
                          onChange={e => setTtColor(e.target.value as typeof ttColor)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        >
                          <option value="indigo">{isAr ? 'أزرق نيلي' : 'Indigo'}</option>
                          <option value="purple">{isAr ? 'بنفسجي' : 'Purple'}</option>
                          <option value="amber">{isAr ? 'كهرماني / ذهبي' : 'Amber'}</option>
                          <option value="sky">{isAr ? 'سماوي' : 'Sky'}</option>
                          <option value="teal">{isAr ? 'تركواز' : 'Teal'}</option>
                          <option value="emerald">{isAr ? 'أخضر' : 'Emerald'}</option>
                          <option value="rose">{isAr ? 'أحمر وردي' : 'Rose'}</option>
                          <option value="slate">{isAr ? 'رمادي' : 'Slate'}</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم نوع المهمة (عربي)' : 'Task Type Name (AR)'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={ttNameAr}
                        onChange={e => setTtNameAr(e.target.value)}
                        placeholder={isAr ? 'مثال: صيانة ميدانية / تدريب عميل / تصوير' : 'Task type name'}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'الاسم بالإنجليزية (اختياري)' : 'Name (English)'}
                      </label>
                      <input
                        type="text"
                        value={ttNameEn}
                        onChange={e => setTtNameEn(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'وصف مختصر' : 'Description'}
                      </label>
                      <input
                        type="text"
                        value={ttDesc}
                        onChange={e => setTtDesc(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </>
                )}

                {entityType === 'pos_profile' && (
                  <>
                    <div className="grid grid-cols-1 gap-3">
                      <div className="hidden">
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الكود' : 'Code'}
                        </label>
                        <input
                          type="text"
                          required
                          readOnly
                          disabled
                          value={posProfCode}
                          title={isAr ? 'الكود ثابت ولا يمكن تعديله' : 'Code is fixed and cannot be modified'}
                          className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'اسم نقطة البيع (عربي)' : 'POS Profile Name'} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={posProfNameAr}
                          onChange={e => setPosProfNameAr(e.target.value)}
                          placeholder={isAr ? 'مثال: كاشير المعرض الرئيسي' : 'e.g. Main Showroom POS'}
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
                        value={posProfNameEn}
                        onChange={e => setPosProfNameEn(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <SelectOrAdd
                      entityType="warehouse"
                      label={isAr ? 'مستودع الصرف' : 'Source Warehouse'}
                      value={posProfWhId}
                      onChange={setPosProfWhId}
                      options={warehouses.map(w => ({ value: w.id, label: w.name }))}
                    />
                  </>
                )}

                {entityType === 'bom' && (
                  <>
                    <div className="grid grid-cols-1 gap-3">
                      <div className="hidden">
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'رقم BOM' : 'BOM No'}
                        </label>
                        <input
                          type="text"
                          required
                          readOnly
                          disabled
                          value={bomQuickNo}
                          title={isAr ? 'رقم قائمة المواد ثابت ولا يمكن تعديله' : 'BOM number is fixed and cannot be modified'}
                          className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'اسم المنتج المصنع' : 'Finished Product'} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={bomQuickItemName}
                          onChange={e => setBomQuickItemName(e.target.value)}
                          placeholder={isAr ? 'مثال: خزانة تحكم كهربائية' : 'Finished item name'}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الكمية القياسية' : 'Quantity'}
                        </label>
                        <NumericInput
                          min={1}
                          value={bomQuickQty}
                          onChange={val => setBomQuickQty(val || 1)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'تكلفة التشغيل التقديرية' : 'Operating Cost'}
                        </label>
                        <NumericInput
                          min={0}
                          value={bomQuickCost}
                          onChange={setBomQuickCost}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </>
                )}

                {entityType === 'work_order' && (
                  <>
                    <div className="grid grid-cols-1 gap-3">
                      <div className="hidden">
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'رقم الأمر' : 'WO No'}
                        </label>
                        <input
                          type="text"
                          required
                          readOnly
                          disabled
                          value={woQuickNo}
                          title={isAr ? 'رقم أمر التصنيع ثابت ولا يمكن تعديله' : 'Work order number is fixed and cannot be modified'}
                          className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الصنف المراد تصنيعه' : 'Production Item'} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={woQuickItemName}
                          onChange={e => setWoQuickItemName(e.target.value)}
                          placeholder={isAr ? 'اسم المنتج المطلوب تصنيعه' : 'Item to manufacture'}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'الكمية المطلوبة' : 'Quantity to Manufacture'}
                      </label>
                      <NumericInput
                        min={1}
                        value={woQuickQty}
                        onChange={val => setWoQuickQty(val || 1)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                  </>
                )}

                {entityType === 'workstation' && (
                  <>
                    <div className="grid grid-cols-1 gap-3">
                      <div className="hidden">
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الكود' : 'Code'}
                        </label>
                        <input
                          type="text"
                          required
                          readOnly
                          disabled
                          value={wsQuickCode}
                          title={isAr ? 'الكود ثابت ولا يمكن تعديله' : 'Code is fixed and cannot be modified'}
                          className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'اسم محطة العمل (عربي)' : 'Workstation Name'} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={wsQuickNameAr}
                          onChange={e => setWsQuickNameAr(e.target.value)}
                          placeholder={isAr ? 'مثال: خط التجميع الآلي' : 'Assembly Line 1'}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الاسم بالإنجليزية' : 'Name (EN)'}
                        </label>
                        <input
                          type="text"
                          value={wsQuickNameEn}
                          onChange={e => setWsQuickNameEn(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'تكلفة الساعة الإجمالية' : 'Total Hour Rate'}
                        </label>
                        <NumericInput
                          min={0}
                          value={wsQuickHourRate}
                          onChange={setWsQuickHourRate}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </>
                )}

                {entityType === 'fixed_asset' && (
                  <>
                    <div className="grid grid-cols-1 gap-3">
                      <div className="hidden">
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'كود الأصل' : 'Asset Code'}
                        </label>
                        <input
                          type="text"
                          required
                          readOnly
                          disabled
                          value={astQuickCode}
                          title={isAr ? 'كود الأصل ثابت ولا يمكن تعديله' : 'Asset code is fixed and cannot be modified'}
                          className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'اسم الأصل / المعدة' : 'Asset Name'} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={astQuickName}
                          onChange={e => setAstQuickName(e.target.value)}
                          placeholder={isAr ? 'مثال: ماكينة CNC رئيسية' : 'e.g. CNC Machine'}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'التصنيف' : 'Category'}
                        </label>
                        <select
                          value={astQuickCategory}
                          onChange={e => setAstQuickCategory(e.target.value as AssetCategory)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        >
                          {assetCategories.filter(c => c.isActive).length > 0 ? (
                            assetCategories
                              .filter(c => c.isActive)
                              .map(cat => (
                                <option key={cat.id} value={cat.id}>
                                  {isAr ? cat.nameAr : cat.nameEn || cat.nameAr}
                                </option>
                              ))
                          ) : (
                            <>
                              <option value="equipment">{isAr ? 'آلات ومعدات تشغيلية' : 'Equipment'}</option>
                              <option value="vehicles">{isAr ? 'سيارات ومركبات نقل' : 'Vehicles'}</option>
                              <option value="computers">{isAr ? 'أجهزة حاسب وخوادم' : 'Computers'}</option>
                              <option value="furniture">{isAr ? 'أثاث وتجهيزات مكتبية' : 'Furniture'}</option>
                              <option value="buildings">{isAr ? 'مباني وأراضي وعقارات' : 'Buildings'}</option>
                            </>
                          )}
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الموقع' : 'Location'}
                        </label>
                        <input
                          type="text"
                          value={astQuickLocation}
                          onChange={e => setAstQuickLocation(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'تكلفة الشراء' : 'Purchase Cost'}
                        </label>
                        <NumericInput
                          min={0}
                          value={astQuickCost}
                          onChange={setAstQuickCost}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </>
                )}

                {entityType === 'asset_category' && (
                  <>
                    <div className="grid grid-cols-1 gap-3">
                      <div className="hidden">
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الكود' : 'Code'}
                        </label>
                        <input
                          type="text"
                          readOnly
                          disabled
                          value={acatQuickCode}
                          className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'اسم تصنيف الأصل' : 'Asset Category Name'} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={acatQuickNameAr}
                          onChange={e => setAcatQuickNameAr(e.target.value)}
                          placeholder={isAr ? 'مثال: معدات طبية / أنظمة طاقة شمسية...' : 'e.g. Medical Equipment, Solar Systems'}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الاسم بالإنجليزية (اختياري)' : 'English Name (Optional)'}
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={acatQuickNameEn}
                          onChange={e => setAcatQuickNameEn(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'العمر الإنتاجي الافتراضي (سنوات)' : 'Default Useful Life (Years)'}
                        </label>
                        <NumericInput
                          min={0}
                          value={acatQuickUsefulLife}
                          onChange={setAcatQuickUsefulLife}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </>
                )}

                {entityType === 'crm_campaign' && (
                  <>
                    <div className="grid grid-cols-1 gap-3">
                      <div className="hidden">
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الكود' : 'Code'}
                        </label>
                        <input
                          type="text"
                          required
                          readOnly
                          disabled
                          value={campQuickCode}
                          title={isAr ? 'كود الحملة ثابت ولا يمكن تعديله' : 'Campaign code is fixed and cannot be modified'}
                          className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'اسم الحملة التسويقية' : 'Campaign Name'} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={campQuickName}
                          onChange={e => setCampQuickName(e.target.value)}
                          placeholder={isAr ? 'مثال: حملة الربع الثاني' : 'Q2 Campaign'}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'القناة التسويقية' : 'Channel'}
                      </label>
                      <input
                        type="text"
                        value={campQuickChannel}
                        onChange={e => setCampQuickChannel(e.target.value)}
                        placeholder={isAr ? 'إعلانات جوجل / سوشيال ميديا / معرض...' : 'Google Ads / Social / Expo'}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </>
                )}

                {entityType === 'crm_lead' && (
                  <>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم العميل المحتمل / المسؤول' : 'Lead Name'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={leadQuickName}
                        onChange={e => setLeadQuickName(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الشركة / المنشأة' : 'Company'}
                        </label>
                        <input
                          type="text"
                          value={leadQuickCompany}
                          onChange={e => setLeadQuickCompany(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الهاتف' : 'Phone'}
                        </label>
                        <input
                          type="text"
                          value={leadQuickPhone}
                          onChange={e => setLeadQuickPhone(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'البريد الإلكتروني' : 'Email'}
                      </label>
                      <input
                        type="email"
                        value={leadQuickEmail}
                        onChange={e => setLeadQuickEmail(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </>
                )}

                {entityType === 'project' && (
                  <>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم المشروع' : 'Project Title'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={projQuickTitle}
                        onChange={e => setProjQuickTitle(e.target.value)}
                        placeholder={isAr ? 'مثال: مشروع توريد وتركيب أنظمة' : 'Project title'}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'العميل (اختياري)' : 'Client'}
                        </label>
                        <input
                          type="text"
                          value={projQuickClientName}
                          onChange={e => setProjQuickClientName(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الميزانية' : 'Budget'}
                        </label>
                        <NumericInput
                          min={0}
                          value={projQuickBudget}
                          onChange={setProjQuickBudget}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </>
                )}

                {entityType === 'project_contract' && (
                  <>
                    <div className="grid grid-cols-1 gap-3">
                      <div className="hidden">
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'رقم العقد' : 'Contract #'}
                        </label>
                        <input
                          type="text"
                          required
                          readOnly
                          disabled
                          value={contQuickNo}
                          title={isAr ? 'رقم العقد ثابت ولا يمكن تعديله' : 'Contract number is fixed and cannot be modified'}
                          className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'مسمى العقد' : 'Contract Title'} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={contQuickTitle}
                          onChange={e => setContQuickTitle(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الطرف الثاني' : 'Party Name'}
                        </label>
                        <input
                          type="text"
                          value={contQuickParty}
                          onChange={e => setContQuickParty(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'قيمة العقد' : 'Total Value'}
                        </label>
                        <NumericInput
                          min={0}
                          value={contQuickAmount}
                          onChange={setContQuickAmount}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </>
                )}

                {entityType === 'hc_service_unit' && (
                  <>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم وحدة الخدمات الطبية' : 'Service Unit Name'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={hsuQuickName}
                        onChange={e => setHsuQuickName(e.target.value)}
                        placeholder={isAr ? 'مثال: عيادة الباطنة - الدور الأول' : 'Clinic / Service Unit'}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'القسم الطبي' : 'Medical Department'}
                      </label>
                      <select
                        value={hsuQuickDeptId}
                        onChange={e => setHsuQuickDeptId(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      >
                        <option value="">{isAr ? '-- بدون قسم --' : '-- None --'}</option>
                        {medicalDepartments.map(d => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    {visibleHsuDiscCount > 0 && (
                      <div
                        className={`grid grid-cols-1 ${
                          visibleHsuDiscCount === 2
                            ? 'sm:grid-cols-2'
                            : visibleHsuDiscCount >= 3
                            ? 'sm:grid-cols-3'
                            : ''
                        } gap-3`}
                      >
                        {showHsuStaffDisc && (
                          <div>
                            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                              {(isAr
                                ? hsuOv('staffDiscountPercent').labelAr
                                : hsuOv('staffDiscountPercent').labelEn) ||
                                (isAr ? 'خصم العاملين (%)' : 'Staff Discount (%)')}
                              {hsuOv('staffDiscountPercent').required && (
                                <span className="text-rose-500 ms-1">*</span>
                              )}
                            </label>
                            <NumericInput
                              min={0}
                              max={100}
                              required={Boolean(hsuOv('staffDiscountPercent').required)}
                              value={hsuQuickStaffDisc}
                              onChange={setHsuQuickStaffDisc}
                              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                            />
                          </div>
                        )}
                        {showHsuChildrenDisc && (
                          <div>
                            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                              {(isAr
                                ? hsuOv('staffChildrenDiscountPercent').labelAr
                                : hsuOv('staffChildrenDiscountPercent').labelEn) ||
                                (isAr ? 'خصم أقارب العاملين (%)' : 'Staff Relatives Discount (%)')}
                              {hsuOv('staffChildrenDiscountPercent').required && (
                                <span className="text-rose-500 ms-1">*</span>
                              )}
                            </label>
                            <NumericInput
                              min={0}
                              max={100}
                              required={Boolean(hsuOv('staffChildrenDiscountPercent').required)}
                              value={hsuQuickChildrenDisc}
                              onChange={setHsuQuickChildrenDisc}
                              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                            />
                          </div>
                        )}
                        {showHsuProviderDisc && (
                          <div>
                            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                              {(isAr
                                ? hsuOv('serviceProviderDiscountPercent').labelAr
                                : hsuOv('serviceProviderDiscountPercent').labelEn) ||
                                (isAr ? 'خصم مؤدي الخدمات (%)' : 'Service Providers Discount (%)')}
                              {hsuOv('serviceProviderDiscountPercent').required && (
                                <span className="text-rose-500 ms-1">*</span>
                              )}
                            </label>
                            <NumericInput
                              min={0}
                              max={100}
                              required={Boolean(hsuOv('serviceProviderDiscountPercent').required)}
                              value={hsuQuickProviderDisc}
                              onChange={setHsuQuickProviderDisc}
                              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                {entityType === 'hc_department' && (
                  <>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم القسم الطبي' : 'Department Name'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={hcDeptQuickName}
                        onChange={e => setHcDeptQuickName(e.target.value)}
                        placeholder={isAr ? 'مثال: الباطنة والقلب' : 'Internal Medicine'}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'الاسم بالإنجليزية (اختياري)' : 'English Name'}
                      </label>
                      <input
                        type="text"
                        value={hcDeptQuickNameEn}
                        onChange={e => setHcDeptQuickNameEn(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </>
                )}

                {entityType === 'hc_practitioner' && (
                  <>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم الطبيب' : 'Doctor Name'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={hcPracQuickName}
                        onChange={e => setHcPracQuickName(e.target.value)}
                        placeholder={isAr ? 'مثال: د. محمد علي' : 'Dr. Name'}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'وحدة الخدمات الطبية' : 'Service Unit'}
                        </label>
                        <select
                          value={hcPracQuickUnitId}
                          onChange={e => setHcPracQuickUnitId(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        >
                          <option value="">{isAr ? '-- الكل --' : '-- Any --'}</option>
                          {healthcareServiceUnits.map(u => (
                            <option key={u.id} value={u.id}>
                              {u.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'القسم الطبي' : 'Department'}
                        </label>
                        <select
                          value={hcPracQuickDeptId}
                          onChange={e => setHcPracQuickDeptId(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        >
                          <option value="">{isAr ? '-- اختر القسم --' : '-- Department --'}</option>
                          {medicalDepartments.map(d => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رقم الموبايل (اختياري)' : 'Mobile'}
                      </label>
                      <input
                        type="tel"
                        dir="ltr"
                        value={hcPracQuickMobile}
                        onChange={e => setHcPracQuickMobile(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                  </>
                )}

                {entityType === 'hc_appointment_type' && (
                  <>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم الخدمة الطبية' : 'Service Name'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={aptQuickName}
                        onChange={e => setAptQuickName(e.target.value)}
                        placeholder={isAr ? 'مثال: كشف باطنة / رسم قلب / تحليل' : 'Consultation / Lab Test'}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'السعر' : 'Rate'} <span className="text-rose-500">*</span>
                        </label>
                        <NumericInput
                          min={0}
                          required
                          value={aptQuickRate}
                          onChange={setAptQuickRate}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'المدة (بالدقائق)' : 'Duration (min)'}
                        </label>
                        <NumericInput
                          min={1}
                          integerOnly
                          value={aptQuickDuration}
                          onChange={val => setAptQuickDuration(val || 15)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'وحدة الخدمات' : 'Service Unit'}
                        </label>
                        <select
                          value={aptQuickUnitId}
                          onChange={e => setAptQuickUnitId(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        >
                          {healthcareServiceUnits.map(u => (
                            <option key={u.id} value={u.id}>
                              {u.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'حساب الإيراد' : 'Income Account'}
                        </label>
                        <select
                          value={aptQuickIncomeAccId}
                          onChange={e => setAptQuickIncomeAccId(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        >
                          {chartOfAccounts
                            .filter(a => !a.isGroup && a.rootType === 'Income')
                            .map(acc => (
                              <option key={acc.id} value={acc.id}>
                                {acc.code} — {acc.nameAr}
                              </option>
                            ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'بند الفوترة (أو اتركه للإنشاء التلقائي)' : 'Billing Item (or auto-create)'}
                      </label>
                      <select
                        value={aptQuickBillingItemId}
                        onChange={e => setAptQuickBillingItemId(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      >
                        <option value="">
                          {isAr ? 'إنشاء بند خدمة تلقائياً بنفس الاسم' : 'Auto-create service item'}
                        </option>
                        {inventory.map(item => (
                          <option key={item.id} value={item.id}>
                            {item.name} ({item.sku})
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                {entityType === 'hc_patient' && (
                  <>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم المريض بالكامل' : 'Patient Full Name'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={hcPatQuickName}
                        onChange={e => setHcPatQuickName(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'رقم الموبايل' : 'Mobile'} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="tel"
                          required
                          dir="ltr"
                          value={hcPatQuickMobile}
                          onChange={e => setHcPatQuickMobile(e.target.value)}
                          placeholder="010..."
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'النوع' : 'Sex'}
                        </label>
                        <select
                          value={hcPatQuickSex}
                          onChange={e => setHcPatQuickSex(e.target.value as PatientGender)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        >
                          <option value="ذكر">ذكر</option>
                          <option value="أنثى">أنثى</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'تاريخ الميلاد (اختياري)' : 'Date of Birth'}
                        </label>
                        <input
                          type="date"
                          max={new Date().toISOString().split('T')[0]}
                          value={hcPatQuickDob}
                          onChange={e => setHcPatQuickDob(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'العمر (يحسب تلقائياً)' : 'Age (Auto)'}
                        </label>
                        <div className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 font-bold tabular-nums min-h-[34px] flex items-center">
                          {calculateAgeFromDob(hcPatQuickDob)?.label || (isAr ? 'يحسب تلقائياً' : 'Auto')}
                        </div>
                      </div>
                    </div>
                    <div className={`grid ${visibleStaffCategories.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-3`}>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الرقم القومي (اختياري)' : 'National ID (Optional)'}
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          maxLength={14}
                          placeholder={isAr ? '14 رقم (اختياري)' : 'Optional'}
                          value={hcPatQuickNationalId}
                          onChange={e => setHcPatQuickNationalId(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white tabular-nums"
                        />
                      </div>
                      {visibleStaffCategories.length > 1 && (
                        <div>
                          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            {isAr ? 'فئة الخصم' : 'Category'}
                          </label>
                          <select
                            value={hcPatQuickStaffCat}
                            onChange={e => setHcPatQuickStaffCat(normalizeStaffCategory(e.target.value))}
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          >
                            {visibleStaffCategories.map(cat => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'البلد / العنوان (اختياري)' : 'Locality (Optional)'}
                      </label>
                      <input
                        type="text"
                        value={hcPatQuickLocality}
                        onChange={e => setHcPatQuickLocality(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </>
                )}

                {entityType === 'price_list' && (
                  <>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم قائمة الأسعار' : 'Price List Name'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={plQuickName}
                        onChange={e => setPlQuickName(e.target.value)}
                        placeholder={isAr ? 'مثال: قائمة أسعار الجملة' : 'e.g. Wholesale Price List'}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'الاسم بالإنجليزية (اختياري)' : 'English Name'}
                        </label>
                        <input
                          type="text"
                          value={plQuickNameEn}
                          onChange={e => setPlQuickNameEn(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'نوع القائمة' : 'List Type'}
                        </label>
                        <select
                          value={plQuickType}
                          onChange={e => setPlQuickType(e.target.value as PriceListType)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        >
                          <option value="selling">{isAr ? 'قائمة بيع' : 'Selling'}</option>
                          <option value="buying">{isAr ? 'قائمة شراء' : 'Buying'}</option>
                        </select>
                      </div>
                    </div>
                    <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={plQuickIsDefault}
                        onChange={e => setPlQuickIsDefault(e.target.checked)}
                        className="w-4 h-4 rounded text-indigo-600"
                      />
                      <span>{isAr ? 'تعيين كقائمة افتراضية' : 'Set as default'}</span>
                    </label>
                  </>
                )}

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsQuickAddOpen(false)}
                    className="px-3 py-1.5 font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs"
                  >
                    {isAr ? 'حفظ' : 'Save'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
