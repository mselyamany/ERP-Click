import {
  AccountNode,
  AppointmentType,
  HealthcarePractitioner,
  HealthcareServiceUnit,
  HealthcareUserReceptionConfig,
  InventoryItem,
  JournalEntry,
  Patient,
  PaymentEntry,
  ReceptionBooking
} from '../../types/erp';

export type HealthcareReportId =
  | 'service_prices'
  | 'cash_movement'
  | 'patient_statement'
  | 'patient_debt'
  | 'doctor_revenue'
  | 'center_revenue'
  | 'booking_returns';

export interface HealthcareReportMeta {
  id: HealthcareReportId;
  titleAr: string;
  descriptionAr: string;
}

export interface ServicePricesRow {
  id: string;
  appointmentTypeId: string;
  appointmentTypeName: string;
  allowBookingFor: string;
  appliesTo: string;
  serviceUnitName: string;
  billingItemName: string;
  servicePrice: number;
  defaultDuration: number;
}

export interface CashMovementRow {
  id: string;
  incomingIdx: number;
  serviceUnitName: string;
  receiptNo: string;
  patientName: string;
  postingDate: string;
  serviceSummary: string;
  modeOfPayment: string;
  amount: number;
  notes: string;
}

export interface PatientStatementRow {
  id: string;
  bookingNumber: string;
  bookingDate: string;
  bookingTarget: string;
  services: string;
  paymentStatus: string;
  modeOfPayment: string;
  refSalesInvoice: string;
  total: number;
  paidAmount: number;
  outstandingAmount: number;
  notes: string;
}

export interface PatientDebtRow {
  id: string;
  patientId: string;
  patientCode: string;
  patientName: string;
  mobile: string;
  customerId: string;
  invoiceCount: number;
  oldestInvoiceDate: string;
  invoicedAmount: number;
  collectedAmount: number;
  outstandingAmount: number;
}

export interface DoctorRevenueRow {
  id: string;
  bookingDate: string;
  practitionerId: string;
  practitionerName: string;
  serviceUnitName: string;
  patientName: string;
  bookingNumber: string;
  salesInvoice: string;
  serviceName: string;
  qty: number;
  rate: number;
  discountAmount: number;
  collectedPercentage: number;
  collectedRevenue: number;
  calculationMethod: string;
  configuredServicePrice: number;
  doctorPercentage: number;
  doctorAmount: number;
  centerPercentage: number;
  centerAmount: number;
  doctorRevenue: number;
  centerRevenue: number;
}

export interface CenterRevenueRow {
  id: string;
  incomeAccountId: string;
  incomeAccountCode: string;
  incomeAccountName: string;
  invoiceCount: number;
  paidRevenue: number;
}

export interface BookingReturnRow {
  id: string;
  returnType: 'إلغاء خدمة' | 'مرتجع دفعة مع بقاء الخدمة';
  cancelledAt: string;
  bookingNumber: string;
  bookingDate: string;
  patientName: string;
  services: string;
  returnedAmount: number;
  salesInvoice: string;
  cancelledBy: string;
  cancellationReason: string;
}

export interface ReportComputationInput {
  bookings: ReceptionBooking[];
  appointmentTypes: AppointmentType[];
  serviceUnits: HealthcareServiceUnit[];
  practitioners: HealthcarePractitioner[];
  patients: Patient[];
  chartOfAccounts: AccountNode[];
  journalEntries: JournalEntry[];
  paymentEntries: PaymentEntry[];
  inventory: InventoryItem[];
  labRestrictionUnitId?: string;
  allowedServiceUnitIds?: string[];
}

export interface UserReceptionAccess {
  isRestricted: boolean;
  allowedUnitIds?: string[];
  isLabRestricted: boolean;
  labUnitId?: string;
  config?: HealthcareUserReceptionConfig;
}
