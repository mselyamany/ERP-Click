import {
  MedicalDepartment,
  HealthcareServiceUnit,
  HealthcarePractitioner,
  AppointmentType,
  Patient,
  ReceptionBooking,
  HealthcareUserReceptionConfig,
  InventoryItem,
  Client
} from '../types/erp';

/**
 * Exact port of maghfira_healthcare.events.patient.normalize_mobile
 * Normalizes Arabic-Indic digits, strips spaces/punctuation, and standardizes Egyptian +20 / 0020 prefixes.
 */
export function normalizeEgyptianMobile(value?: string): string {
  const text = String(value || '').trim();
  if (!text) return '';

  const arabicIndicMap: Record<string, string> = {
    '٠': '0',
    '١': '1',
    '٢': '2',
    '٣': '3',
    '٤': '4',
    '٥': '5',
    '٦': '6',
    '٧': '7',
    '٨': '8',
    '٩': '9',
    '۰': '0',
    '۱': '1',
    '۲': '2',
    '۳': '3',
    '۴': '4',
    '۵': '5',
    '۶': '6',
    '۷': '7',
    '۸': '8',
    '۹': '9'
  };

  let digits = '';
  for (const ch of text) {
    if (arabicIndicMap[ch]) {
      digits += arabicIndicMap[ch];
    } else if (ch >= '0' && ch <= '9') {
      digits += ch;
    } else if (!'+-(). \t\n\r'.includes(ch)) {
      return text.toLowerCase();
    }
  }

  if (digits.startsWith('0020')) {
    digits = digits.slice(2);
  }
  if (
    digits.startsWith('20') &&
    digits.length === 12 &&
    ['10', '11', '12', '15'].includes(digits.slice(2, 4))
  ) {
    digits = '0' + digits.slice(2);
  }
  return digits || text;
}

export const sampleMedicalDepartments: MedicalDepartment[] = [
  {
    id: 'mdept-1',
    companyId: 'comp-1',
    name: 'عيادة الباطنة والجهاز الهضمي',
    nameEn: 'Internal Medicine',
    description: 'تشخيص ومتابعة أمراض الباطنة والسكري والضغط',
    isActive: true
  },
  {
    id: 'mdept-2',
    companyId: 'comp-1',
    name: 'عيادة طب الأطفال وحديثي الولادة',
    nameEn: 'Pediatrics',
    description: 'رعاية الأطفال والتطعيمات ومتابعة النمو',
    isActive: true
  },
  {
    id: 'mdept-3',
    companyId: 'comp-1',
    name: 'عيادة العظام والمفاصل',
    nameEn: 'Orthopedics',
    description: 'علاج إصابات الملاعب والكسور وآلام المفاصل',
    isActive: true
  },
  {
    id: 'mdept-4',
    companyId: 'comp-1',
    name: 'قسم التحاليل الطبية',
    nameEn: 'Medical Laboratory',
    description: 'الفحوصات والتحاليل المخبرية المتكاملة',
    isActive: true
  }
];

export const sampleHealthcareServiceUnits: HealthcareServiceUnit[] = [
  {
    id: 'hsu-1',
    companyId: 'comp-1',
    name: 'عيادة الباطنة - الدور الأول',
    departmentId: 'mdept-1',
    departmentName: 'عيادة الباطنة والجهاز الهضمي',
    allowAppointments: true,
    staffDiscountPercent: 25,
    staffChildrenDiscountPercent: 15,
    serviceProviderDiscountPercent: 15,
    isActive: true
  },
  {
    id: 'hsu-2',
    companyId: 'comp-1',
    name: 'عيادة الأطفال - الدور الأول',
    departmentId: 'mdept-2',
    departmentName: 'عيادة طب الأطفال وحديثي الولادة',
    allowAppointments: true,
    staffDiscountPercent: 25,
    staffChildrenDiscountPercent: 20,
    serviceProviderDiscountPercent: 15,
    isActive: true
  },
  {
    id: 'hsu-3',
    companyId: 'comp-1',
    name: 'عيادة العظام - الدور الثاني',
    departmentId: 'mdept-3',
    departmentName: 'عيادة العظام والمفاصل',
    allowAppointments: true,
    staffDiscountPercent: 20,
    staffChildrenDiscountPercent: 10,
    serviceProviderDiscountPercent: 10,
    isActive: true
  },
  {
    id: 'hsu-4',
    companyId: 'comp-1',
    name: 'معمل التحاليل',
    departmentId: 'mdept-4',
    departmentName: 'قسم التحاليل الطبية',
    allowAppointments: true,
    staffDiscountPercent: 30,
    staffChildrenDiscountPercent: 15,
    serviceProviderDiscountPercent: 20,
    isActive: true
  }
];

export const sampleHealthcareBillingItems: InventoryItem[] = [
  {
    id: 'hc-item-1',
    companyId: 'comp-1',
    sku: 'HC-CON-INT',
    name: 'خدمة كشف باطنة',
    type: 'service',
    category: 'خدمات طبية',
    unit: 'خدمة',
    salePrice: 250,
    costPrice: 0,
    stockQuantity: 0,
    minStockAlert: 0,
    isActive: true,
    description: 'بند فوترة كشف عيادة الباطنة'
  },
  {
    id: 'hc-item-2',
    companyId: 'comp-1',
    sku: 'HC-FOL-INT',
    name: 'خدمة استشارة / متابعة باطنة',
    type: 'service',
    category: 'خدمات طبية',
    unit: 'خدمة',
    salePrice: 100,
    costPrice: 0,
    stockQuantity: 0,
    minStockAlert: 0,
    isActive: true,
    description: 'بند فوترة متابعة عيادة الباطنة'
  },
  {
    id: 'hc-item-3',
    companyId: 'comp-1',
    sku: 'HC-CON-PED',
    name: 'خدمة كشف أطفال',
    type: 'service',
    category: 'خدمات طبية',
    unit: 'خدمة',
    salePrice: 200,
    costPrice: 0,
    stockQuantity: 0,
    minStockAlert: 0,
    isActive: true,
    description: 'بند فوترة كشف عيادة الأطفال'
  },
  {
    id: 'hc-item-4',
    companyId: 'comp-1',
    sku: 'HC-CON-ORT',
    name: 'خدمة كشف عظام',
    type: 'service',
    category: 'خدمات طبية',
    unit: 'خدمة',
    salePrice: 300,
    costPrice: 0,
    stockQuantity: 0,
    minStockAlert: 0,
    isActive: true,
    description: 'بند فوترة كشف عيادة العظام'
  },
  {
    id: 'hc-item-5',
    companyId: 'comp-1',
    sku: 'HC-LAB-CBC',
    name: 'تحليل صورة دم كاملة CBC',
    type: 'service',
    category: 'تحاليل طبية',
    unit: 'تحليل',
    salePrice: 180,
    costPrice: 0,
    stockQuantity: 0,
    minStockAlert: 0,
    isActive: true,
    description: 'بند فوترة تحليل صورة دم كاملة'
  },
  {
    id: 'hc-item-6',
    companyId: 'comp-1',
    sku: 'HC-ECG',
    name: 'رسم قلب كهربائي ECG',
    type: 'service',
    category: 'فحوصات طبية',
    unit: 'فحص',
    salePrice: 150,
    costPrice: 0,
    stockQuantity: 0,
    minStockAlert: 0,
    isActive: true,
    description: 'بند فوترة رسم القلب'
  }
];

export const sampleAppointmentTypes: AppointmentType[] = [
  {
    id: 'apt-1',
    companyId: 'comp-1',
    name: 'كشف باطنة جديد',
    allowBookingFor: 'Service Unit',
    defaultDuration: 20,
    isActive: true,
    serviceItems: [
      {
        id: 'atsi-1',
        dt: 'Healthcare Service Unit',
        dn: 'hsu-1',
        billingItemId: 'hc-item-1',
        billingItemName: 'خدمة كشف باطنة',
        rate: 250,
        incomeAccountId: 'acc-41',
        incomeAccountName: 'إيرادات مبيعات الخدمات والحلول البرمجية'
      }
    ]
  },
  {
    id: 'apt-2',
    companyId: 'comp-1',
    name: 'إعادة واستشارة باطنة',
    allowBookingFor: 'Service Unit',
    defaultDuration: 15,
    isActive: true,
    serviceItems: [
      {
        id: 'atsi-2',
        dt: 'Healthcare Service Unit',
        dn: 'hsu-1',
        billingItemId: 'hc-item-2',
        billingItemName: 'خدمة استشارة / متابعة باطنة',
        rate: 100,
        incomeAccountId: 'acc-41',
        incomeAccountName: 'إيرادات مبيعات الخدمات والحلول البرمجية'
      }
    ]
  },
  {
    id: 'apt-3',
    companyId: 'comp-1',
    name: 'رسم قلب كهربائي ECG',
    allowBookingFor: 'Service Unit',
    defaultDuration: 15,
    isActive: true,
    serviceItems: [
      {
        id: 'atsi-3',
        dt: 'Healthcare Service Unit',
        dn: 'hsu-1',
        billingItemId: 'hc-item-6',
        billingItemName: 'رسم قلب كهربائي ECG',
        rate: 150,
        incomeAccountId: 'acc-41',
        incomeAccountName: 'إيرادات مبيعات الخدمات والحلول البرمجية'
      }
    ]
  },
  {
    id: 'apt-4',
    companyId: 'comp-1',
    name: 'كشف أطفال',
    allowBookingFor: 'Service Unit',
    defaultDuration: 20,
    isActive: true,
    serviceItems: [
      {
        id: 'atsi-4',
        dt: 'Healthcare Service Unit',
        dn: 'hsu-2',
        billingItemId: 'hc-item-3',
        billingItemName: 'خدمة كشف أطفال',
        rate: 200,
        incomeAccountId: 'acc-41',
        incomeAccountName: 'إيرادات مبيعات الخدمات والحلول البرمجية'
      }
    ]
  },
  {
    id: 'apt-5',
    companyId: 'comp-1',
    name: 'كشف عظام ومفاصل',
    allowBookingFor: 'Service Unit',
    defaultDuration: 25,
    isActive: true,
    serviceItems: [
      {
        id: 'atsi-5',
        dt: 'Healthcare Service Unit',
        dn: 'hsu-3',
        billingItemId: 'hc-item-4',
        billingItemName: 'خدمة كشف عظام',
        rate: 300,
        incomeAccountId: 'acc-41',
        incomeAccountName: 'إيرادات مبيعات الخدمات والحلول البرمجية'
      }
    ]
  },
  {
    id: 'apt-6',
    companyId: 'comp-1',
    name: 'تحليل صورة دم كاملة CBC',
    allowBookingFor: 'Service Unit',
    defaultDuration: 10,
    isActive: true,
    serviceItems: [
      {
        id: 'atsi-6',
        dt: 'Healthcare Service Unit',
        dn: 'hsu-4',
        billingItemId: 'hc-item-5',
        billingItemName: 'تحليل صورة دم كاملة CBC',
        rate: 180,
        incomeAccountId: 'acc-42',
        incomeAccountName: 'إيرادات مبيعات الأجهزة والعتاد'
      }
    ]
  }
];

export const sampleHealthcarePractitioners: HealthcarePractitioner[] = [
  {
    id: 'hp-1',
    companyId: 'comp-1',
    practitionerName: 'د. أحمد محمد عبد الرحمن',
    departmentId: 'mdept-1',
    departmentName: 'عيادة الباطنة والجهاز الهضمي',
    serviceUnitIds: ['hsu-1'],
    status: 'Active',
    mobile: '01012345678',
    notes: 'استشاري أمراض الباطنة والسكري',
    serviceRevenueShares: [
      {
        id: 'prs-1',
        appointmentTypeId: 'apt-1',
        appointmentTypeName: 'كشف باطنة جديد',
        servicePrice: 250,
        doctorPercentage: 60,
        doctorAmount: 150,
        centerPercentage: 40,
        centerAmount: 100
      },
      {
        id: 'prs-2',
        appointmentTypeId: 'apt-2',
        appointmentTypeName: 'إعادة واستشارة باطنة',
        servicePrice: 100,
        doctorPercentage: 60,
        doctorAmount: 60,
        centerPercentage: 40,
        centerAmount: 40
      },
      {
        id: 'prs-3',
        appointmentTypeId: 'apt-3',
        appointmentTypeName: 'رسم قلب كهربائي ECG',
        servicePrice: 150,
        doctorPercentage: 30,
        doctorAmount: 45,
        centerPercentage: 70,
        centerAmount: 105
      }
    ]
  },
  {
    id: 'hp-2',
    companyId: 'comp-1',
    practitionerName: 'د. سلمى حسن محمود',
    departmentId: 'mdept-2',
    departmentName: 'عيادة طب الأطفال وحديثي الولادة',
    serviceUnitIds: ['hsu-2'],
    status: 'Active',
    mobile: '01123456789',
    notes: 'أخصائي طب الأطفال',
    serviceRevenueShares: [
      {
        id: 'prs-4',
        appointmentTypeId: 'apt-4',
        appointmentTypeName: 'كشف أطفال',
        servicePrice: 200,
        doctorPercentage: 65,
        doctorAmount: 130,
        centerPercentage: 35,
        centerAmount: 70
      }
    ]
  },
  {
    id: 'hp-3',
    companyId: 'comp-1',
    practitionerName: 'د. كريم عادل سليمان',
    departmentId: 'mdept-3',
    departmentName: 'عيادة العظام والمفاصل',
    serviceUnitIds: ['hsu-3'],
    status: 'Active',
    mobile: '01234567890',
    notes: 'استشاري جراحة العظام والمفاصل',
    serviceRevenueShares: [
      {
        id: 'prs-5',
        appointmentTypeId: 'apt-5',
        appointmentTypeName: 'كشف عظام ومفاصل',
        servicePrice: 300,
        doctorPercentage: 70,
        doctorAmount: 210,
        centerPercentage: 30,
        centerAmount: 90
      }
    ]
  },
  {
    id: 'hp-4',
    companyId: 'comp-1',
    practitionerName: 'د. مروة سامي عبد الله',
    departmentId: 'mdept-4',
    departmentName: 'قسم التحاليل الطبية',
    serviceUnitIds: ['hsu-4'],
    status: 'Active',
    mobile: '01512345678',
    notes: 'أخصائي التحاليل الطبية والباثولوجيا الإكلينيكية',
    serviceRevenueShares: [
      {
        id: 'prs-6',
        appointmentTypeId: 'apt-6',
        appointmentTypeName: 'تحليل صورة دم كاملة CBC',
        servicePrice: 180,
        doctorPercentage: 25,
        doctorAmount: 45,
        centerPercentage: 75,
        centerAmount: 135
      }
    ]
  }
];

export const samplePatients: Patient[] = [
  {
    id: 'pat-1',
    companyId: 'comp-1',
    patientCode: 'PAT-0001',
    patientName: 'محمد إبراهيم عبد العزيز',
    sex: 'ذكر',
    mobile: '01099887766',
    locality: 'كفر ابراش',
    fullAddress: 'الطريق الداخلي - بجوار مسجد المغفرة',
    staffCategory: 'عادي',
    customerId: 'hc-cli-1',
    createdAt: '2026-10-01T09:00:00Z'
  },
  {
    id: 'pat-2',
    companyId: 'comp-1',
    patientCode: 'PAT-0002',
    patientName: 'فاطمة السيد حسين',
    sex: 'أنثى',
    mobile: '01188776655',
    locality: 'مشتول السوق',
    fullAddress: 'شارع العروبة - برج السلام',
    staffCategory: 'من العاملين',
    customerId: 'hc-cli-2',
    createdAt: '2026-10-05T10:30:00Z'
  },
  {
    id: 'pat-3',
    companyId: 'comp-1',
    patientCode: 'PAT-0003',
    patientName: 'يوسف خالد أحمد',
    sex: 'ذكر',
    mobile: '01277665544',
    locality: 'الصحافة',
    fullAddress: 'قرية الصحافة - المركز',
    staffCategory: 'من أقارب العاملين',
    customerId: 'hc-cli-3',
    dateOfBirth: '2016-04-10',
    createdAt: '2026-10-12T11:15:00Z'
  },
  {
    id: 'pat-4',
    companyId: 'comp-1',
    patientCode: 'PAT-0004',
    patientName: 'سعاد عبد الرحمن علي',
    sex: 'أنثى',
    mobile: '01566554433',
    locality: 'منيا القمح',
    fullAddress: 'شارع سعد زغلول',
    staffCategory: 'عادي',
    customerId: 'hc-cli-4',
    createdAt: '2026-11-01T14:00:00Z'
  }
];

export const sampleHealthcareClients: Client[] = samplePatients.map(p => ({
  id: p.customerId,
  companyId: p.companyId,
  name: p.patientName,
  companyName: `${p.patientName} (مريض)`,
  email: '',
  phone: p.mobile,
  address: p.fullAddress,
  city: p.locality,
  taxNumber: '',
  creditLimit: 20000,
  paymentTerms: 'سداد فوري عند الزيارة',
  notes: `ملف مريض رقم ${p.patientCode} (${p.staffCategory})`,
  totalBilled: 0,
  totalPaid: 0,
  balanceDue: 0,
  createdAt: p.createdAt.split('T')[0]
}));

const todayStr = new Date().toISOString().split('T')[0];

export const sampleReceptionBookings: ReceptionBooking[] = [
  {
    id: 'rb-1',
    companyId: 'comp-1',
    bookingNumber: 'REC-APP-2026-00001',
    status: 'Paid',
    createdByUserId: 'user-1',
    createdByName: 'Administrator',
    appointmentFor: 'Service Unit',
    serviceUnitId: 'hsu-1',
    serviceUnitName: 'عيادة الباطنة - الدور الأول',
    practitionerId: 'hp-1',
    practitionerName: 'د. أحمد محمد عبد الرحمن',
    bookingDate: todayStr,
    bookingTime: '10:30',
    queueNumber: 1,
    patientId: 'pat-1',
    patientName: 'محمد إبراهيم عبد العزيز',
    patientSex: 'ذكر',
    patientMobile: '01099887766',
    patientLocality: 'كفر ابراش',
    staffCategory: 'عادي',
    staffDiscountPercent: 0,
    customerId: 'hc-cli-1',
    source: 'حجز حضوري بالاستقبال',
    services: [
      {
        id: 'rbs-1',
        appointmentTypeId: 'apt-1',
        appointmentTypeName: 'كشف باطنة جديد',
        description: 'كشف باطنة جديد',
        serviceItemId: 'hc-item-1',
        serviceItemName: 'خدمة كشف باطنة',
        qty: 1,
        rate: 250,
        discountAmount: 0,
        amount: 250,
        incomeAccountId: 'acc-41',
        incomeAccountName: 'إيرادات مبيعات الخدمات والحلول البرمجية',
        duration: 20
      },
      {
        id: 'rbs-2',
        appointmentTypeId: 'apt-3',
        appointmentTypeName: 'رسم قلب كهربائي ECG',
        description: 'رسم قلب كهربائي ECG',
        serviceItemId: 'hc-item-6',
        serviceItemName: 'رسم قلب كهربائي ECG',
        qty: 1,
        rate: 150,
        discountAmount: 0,
        amount: 150,
        incomeAccountId: 'acc-41',
        incomeAccountName: 'إيرادات مبيعات الخدمات والحلول البرمجية',
        duration: 15
      }
    ],
    totalDuration: 35,
    modeOfPayment: 'نقداً (خزينة الكاش)',
    cashAccountId: 'acc-111',
    cashAccountName: 'النقدية وما في حكمها - الخزينة الرئيسية',
    total: 400,
    paidAmount: 400,
    outstandingAmount: 0,
    invoiced: true,
    refSalesInvoiceNumber: 'SINV-HC-0001',
    paymentHistory: [
      {
        id: 'rbph-1',
        postingDate: todayStr,
        voucherType: 'Sales Invoice',
        voucherNo: 'SINV-HC-0001',
        modeOfPayment: 'نقداً (خزينة الكاش)',
        cashAccountId: 'acc-111',
        cashAccountName: 'النقدية وما في حكمها - الخزينة الرئيسية',
        amount: 400,
        notes: 'تحصيل فوري عند إصدار الفاتورة',
        createdByUserId: 'user-1',
        createdByName: 'Administrator'
      }
    ],
    notes: 'حجز باطنة مع رسم قلب',
    createdAt: new Date().toISOString()
  },
  {
    id: 'rb-2',
    companyId: 'comp-1',
    bookingNumber: 'REC-APP-2026-00002',
    status: 'Partly Paid',
    createdByUserId: 'user-1',
    createdByName: 'Administrator',
    appointmentFor: 'Service Unit',
    serviceUnitId: 'hsu-3',
    serviceUnitName: 'عيادة العظام - الدور الثاني',
    practitionerId: 'hp-3',
    practitionerName: 'د. كريم عادل سليمان',
    bookingDate: todayStr,
    bookingTime: '11:15',
    queueNumber: 1,
    patientId: 'pat-4',
    patientName: 'سعاد عبد الرحمن علي',
    patientSex: 'أنثى',
    patientMobile: '01566554433',
    patientLocality: 'منيا القمح',
    staffCategory: 'عادي',
    staffDiscountPercent: 0,
    customerId: 'hc-cli-4',
    source: 'اتصال هاتفي',
    services: [
      {
        id: 'rbs-3',
        appointmentTypeId: 'apt-5',
        appointmentTypeName: 'كشف عظام ومفاصل',
        description: 'كشف عظام ومفاصل',
        serviceItemId: 'hc-item-4',
        serviceItemName: 'خدمة كشف عظام',
        qty: 1,
        rate: 300,
        discountAmount: 0,
        amount: 300,
        incomeAccountId: 'acc-41',
        incomeAccountName: 'إيرادات مبيعات الخدمات والحلول البرمجية',
        duration: 25
      }
    ],
    totalDuration: 25,
    modeOfPayment: 'نقداً (خزينة الكاش)',
    cashAccountId: 'acc-111',
    cashAccountName: 'النقدية وما في حكمها - الخزينة الرئيسية',
    total: 300,
    paidAmount: 150,
    outstandingAmount: 150,
    invoiced: true,
    refSalesInvoiceNumber: 'SINV-HC-0002',
    paymentHistory: [
      {
        id: 'rbph-2',
        postingDate: todayStr,
        voucherType: 'Payment Entry',
        voucherNo: 'PE-HC-0001',
        modeOfPayment: 'نقداً (خزينة الكاش)',
        cashAccountId: 'acc-111',
        cashAccountName: 'النقدية وما في حكمها - الخزينة الرئيسية',
        amount: 150,
        notes: 'دفعة أولى تحت الحساب',
        createdByUserId: 'user-1',
        createdByName: 'Administrator'
      }
    ],
    notes: 'دفع جزء من الكشف والباقي عند الخروج',
    createdAt: new Date().toISOString()
  },
  {
    id: 'rb-3',
    companyId: 'comp-1',
    bookingNumber: 'REC-APP-2026-00003',
    status: 'Paid',
    createdByUserId: 'user-1',
    createdByName: 'Administrator',
    appointmentFor: 'Service Unit',
    serviceUnitId: 'hsu-4',
    serviceUnitName: 'معمل التحاليل',
    practitionerId: 'hp-4',
    practitionerName: 'د. مروة سامي عبد الله',
    bookingDate: todayStr,
    bookingTime: '12:00',
    queueNumber: 1,
    patientId: 'pat-2',
    patientName: 'فاطمة السيد حسين',
    patientSex: 'أنثى',
    patientMobile: '01188776655',
    patientLocality: 'مشتول السوق',
    staffCategory: 'من العاملين',
    staffDiscountPercent: 30,
    customerId: 'hc-cli-2',
    source: 'تحويل طبيب',
    referringPractitionerId: 'hp-1',
    referringPractitionerName: 'د. أحمد محمد عبد الرحمن',
    services: [
      {
        id: 'rbs-4',
        appointmentTypeId: 'apt-6',
        appointmentTypeName: 'تحليل صورة دم كاملة CBC',
        description: 'تحليل صورة دم كاملة CBC',
        serviceItemId: 'hc-item-5',
        serviceItemName: 'تحليل صورة دم كاملة CBC',
        qty: 1,
        rate: 180,
        discountAmount: 54,
        amount: 126,
        incomeAccountId: 'acc-42',
        incomeAccountName: 'إيرادات مبيعات الأجهزة والعتاد',
        duration: 10
      }
    ],
    totalDuration: 10,
    modeOfPayment: 'نقداً (خزينة الكاش)',
    cashAccountId: 'acc-111',
    cashAccountName: 'النقدية وما في حكمها - الخزينة الرئيسية',
    total: 126,
    paidAmount: 126,
    outstandingAmount: 0,
    invoiced: true,
    refSalesInvoiceNumber: 'SINV-HC-0003',
    paymentHistory: [
      {
        id: 'rbph-3',
        postingDate: todayStr,
        voucherType: 'Sales Invoice',
        voucherNo: 'SINV-HC-0003',
        modeOfPayment: 'نقداً (خزينة الكاش)',
        cashAccountId: 'acc-111',
        cashAccountName: 'النقدية وما في حكمها - الخزينة الرئيسية',
        amount: 126,
        notes: 'تطبيق خصم العاملين 30%',
        createdByUserId: 'user-1',
        createdByName: 'Administrator'
      }
    ],
    notes: 'خصم عاملين تلقائي 30%',
    createdAt: new Date().toISOString()
  }
];

export const sampleUserReceptionConfigs: HealthcareUserReceptionConfig[] = [
  {
    id: 'user-1',
    userId: 'user-1',
    companyId: 'comp-1',
    defaultModeOfPayment: 'نقداً (خزينة الكاش)',
    defaultCashAccountId: 'acc-111',
    laboratoryServiceUnitId: ''
  }
];
