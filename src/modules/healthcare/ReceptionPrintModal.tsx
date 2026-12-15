import React, { useMemo, useState } from 'react';
import { Printer, X, ReceiptText, FileText, LayoutTemplate } from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { PrintableDocumentView } from '../../components/Common/PrintableDocumentView';
import { SendActionMenu } from '../../components/Common/SendActionMenu';
import { mapReceptionBookingToPrintable } from '../../utils/printableDocMappers';
import { ReceptionBooking } from '../../types/erp';
import {
  formatDateDMY,
  getArabicWeekdayName,
  getBookingStatusLabel,
  getHealthcareReceiptConfig
} from './healthcareLogic';
import { ReceptionThermalReceiptView } from './ReceptionThermalReceiptView';

interface ReceptionPrintModalProps {
  booking: ReceptionBooking;
  initialFormat?: 'receipt80' | 'a4';
  onClose: () => void;
}

export const ReceptionPrintModal: React.FC<ReceptionPrintModalProps> = ({
  booking,
  initialFormat = 'receipt80',
  onClose
}) => {
  const {
    printFormats,
    getDefaultPrintFormat,
    settings,
    systemSettings,
    formatCurrency,
    patients,
    clients
  } = useErp();
  const logoUrl = settings.logoUrl || systemSettings.systemLogoUrl;
  const { centerName, footerLines } = getHealthcareReceiptConfig(settings);

  const linkedPatient = useMemo(
    () => patients.find(p => p.id === booking.patientId),
    [patients, booking.patientId]
  );
  const linkedClient = useMemo(
    () => (linkedPatient?.customerId ? clients.find(c => c.id === linkedPatient.customerId) : undefined),
    [clients, linkedPatient]
  );

  const [format, setFormat] = useState<'receipt80' | 'a4' | 'builder'>(initialFormat);

  const receptionFormats = useMemo(
    () => printFormats.filter(pf => pf.docType === 'reception_booking'),
    [printFormats]
  );

  const activeBuilderFormat = useMemo(
    () =>
      getDefaultPrintFormat('reception_booking') ||
      receptionFormats[0],
    [receptionFormats, getDefaultPrintFormat]
  );

  const totalDiscount = booking.services.reduce((sum, s) => sum + (Number(s.discountAmount) || 0), 0);
  const grossBeforeDiscount = booking.total + totalDiscount;
  const weekday = getArabicWeekdayName(booking.bookingDate);
  const formattedDate = formatDateDMY(booking.bookingDate);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      dir="rtl"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Toolbar (hidden on print) */}
        <div className="no-print flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFormat('receipt80')}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                format === 'receipt80'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <ReceiptText className="w-4 h-4" />
              إيصال حراري 80mm
            </button>
            <button
              type="button"
              onClick={() => setFormat('a4')}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                format === 'a4'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <FileText className="w-4 h-4" />
              فاتورة مبيعات A4
            </button>
            <button
              type="button"
              onClick={() => setFormat('builder')}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                format === 'builder'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <LayoutTemplate className="w-4 h-4" />
              النموذج القياسي
            </button>
          </div>

          <div className="flex items-center gap-2">
            <SendActionMenu
              docType="reception_booking"
              variant="outline"
              getPayload={() => ({
                docData: booking as unknown as Record<string, unknown>,
                printableDoc: mapReceptionBookingToPrintable(booking, true),
                printFormatId: activeBuilderFormat?.id,
                printableElementId: 'printable-document',
                pdfPaperSize:
                  format === 'receipt80'
                    ? 'Thermal80'
                    : format === 'a4'
                    ? 'A4'
                    : activeBuilderFormat?.paperSize || 'A5',
                referenceId: booking.id,
                referenceName: booking.bookingNumber,
                defaultPhone: booking.patientMobile || linkedPatient?.mobile || linkedClient?.phone || '',
                defaultEmail: linkedClient?.email || '',
                defaultRecipientName: booking.patientName || '',
                defaultMessage: `مرحباً ${booking.patientName}، مرفق لكم إيصال الحجز رقم ${booking.bookingNumber} لدى د. ${booking.practitionerName} بتاريخ ${formattedDate} (دور #${booking.queueNumber}) من ${settings.name}.`
              })}
            />
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              طباعة الآن
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Preview Area */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-100 dark:bg-slate-950 flex justify-center">
          {format === 'builder' && activeBuilderFormat ? (
            <div className="w-full max-w-3xl bg-white shadow-sm rounded-lg overflow-hidden">
              <PrintableDocumentView
                doc={mapReceptionBookingToPrintable(booking, true)}
                format={activeBuilderFormat}
                settings={settings}
                isAr={true}
                formatCurrency={formatCurrency}
                elementId="printable-document"
              />
            </div>
          ) : format === 'receipt80' ? (
            <ReceptionThermalReceiptView
              booking={booking}
              format={activeBuilderFormat}
              id="printable-document"
            />
          ) : (
            <div
              id="printable-document"
              className="bg-white text-black w-full max-w-[794px] border border-slate-300 shadow-sm p-8 text-[12px] leading-relaxed"
              dir="rtl"
            >
              {/* A4 Header */}
              <div className="grid grid-cols-3 items-center border-b-2 border-black pb-3 mb-5">
                <div className="text-right">
                  {logoUrl && (
                    <img
                      src={logoUrl}
                      alt={settings.name || 'شعار المركز'}
                      className="max-h-14 max-w-[140px] object-contain"
                    />
                  )}
                </div>
                <div className="text-center">
                  <h2 className="text-2xl font-extrabold m-0">فاتورة مبيعات</h2>
                  <div className="text-base font-bold mt-1">{centerName}</div>
                </div>
                <div className="text-left font-bold text-xs space-y-1">
                  <div>
                    رقم الحجز: <span className="tabular-nums">{booking.bookingNumber}</span>
                  </div>
                  <div>
                    رقم الفاتورة:{' '}
                    <span className="tabular-nums">{booking.refSalesInvoiceNumber || '-'}</span>
                  </div>
                </div>
              </div>

              {/* Info Grid */}
              <table className="w-full border-collapse mb-5 text-xs">
                <tbody>
                  <tr>
                    <td className="border border-slate-400 bg-slate-100 font-bold p-2 w-[15%]">المريض</td>
                    <td className="border border-slate-400 p-2 w-[35%]">{booking.patientName}</td>
                    <td className="border border-slate-400 bg-slate-100 font-bold p-2 w-[15%]">التاريخ</td>
                    <td className="border border-slate-400 p-2 w-[35%] tabular-nums">
                      {formattedDate} ({weekday})
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-400 bg-slate-100 font-bold p-2">كود المريض</td>
                    <td className="border border-slate-400 p-2 tabular-nums">
                      {booking.patientMobile || '-'}
                    </td>
                    <td className="border border-slate-400 bg-slate-100 font-bold p-2">الوقت</td>
                    <td className="border border-slate-400 p-2 tabular-nums">{booking.bookingTime}</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-400 bg-slate-100 font-bold p-2">وحدة الخدمات</td>
                    <td className="border border-slate-400 p-2">
                      {booking.serviceUnitName || booking.departmentName || '-'}
                    </td>
                    <td className="border border-slate-400 bg-slate-100 font-bold p-2">الطبيب</td>
                    <td className="border border-slate-400 p-2">{booking.practitionerName || '-'}</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-400 bg-slate-100 font-bold p-2">حالة الدفع</td>
                    <td className="border border-slate-400 p-2 font-bold">
                      {getBookingStatusLabel(booking.status)}
                    </td>
                    <td className="border border-slate-400 bg-slate-100 font-bold p-2">رقم الدور</td>
                    <td className="border border-slate-400 p-2 font-bold tabular-nums">
                      #{booking.queueNumber}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Services Table */}
              <table className="w-full border-collapse mb-5 text-xs">
                <thead>
                  <tr className="bg-slate-200 font-bold">
                    <th className="border border-black p-2 w-[7%] text-center">م</th>
                    <th className="border border-black p-2 text-right w-[37%]">الخدمة</th>
                    <th className="border border-black p-2 text-center">الكمية</th>
                    <th className="border border-black p-2 text-center">سعر الوحدة</th>
                    <th className="border border-black p-2 text-center">الإجمالي قبل الخصم</th>
                    <th className="border border-black p-2 text-center">الخصم</th>
                    <th className="border border-black p-2 text-center">الصافي</th>
                  </tr>
                </thead>
                <tbody>
                  {booking.services.map((row, idx) => (
                    <tr key={row.id}>
                      <td className="border border-black p-2 text-center tabular-nums">{idx + 1}</td>
                      <td className="border border-black p-2 text-right font-medium">
                        {row.description || row.appointmentTypeName}
                      </td>
                      <td className="border border-black p-2 text-center tabular-nums">
                        {row.qty.toFixed(2)}
                      </td>
                      <td className="border border-black p-2 text-center tabular-nums">
                        {row.rate.toFixed(2)}
                      </td>
                      <td className="border border-black p-2 text-center tabular-nums">
                        {(row.qty * row.rate).toFixed(2)}
                      </td>
                      <td className="border border-black p-2 text-center tabular-nums">
                        {row.discountAmount.toFixed(2)}
                      </td>
                      <td className="border border-black p-2 text-center tabular-nums font-bold">
                        {row.amount.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Totals + Payment Note */}
              <div className="grid grid-cols-2 gap-6 mb-10">
                <div className="border border-slate-400 p-3 text-xs space-y-1.5 min-h-[115px]">
                  <div className="font-bold text-sm border-b border-slate-200 pb-1">بيانات الدفع</div>
                  <div>طريقة الدفع: {booking.modeOfPayment || 'غير محدد'}</div>
                  <div>حساب الخزنة / البنك: {booking.cashAccountName || '-'}</div>
                  <div>أنشئ الحجز بواسطة: {booking.createdByName || '-'}</div>
                </div>
                <table className="w-full border-collapse text-xs">
                  <tbody>
                    <tr>
                      <td className="border border-slate-500 bg-slate-100 font-bold p-2">
                        الإجمالي قبل الخصم
                      </td>
                      <td className="border border-slate-500 p-2 font-bold text-left tabular-nums">
                        {grossBeforeDiscount.toFixed(2)}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-slate-500 bg-slate-100 font-bold p-2">إجمالي الخصم</td>
                      <td className="border border-slate-500 p-2 font-bold text-left tabular-nums">
                        {totalDiscount.toFixed(2)}
                      </td>
                    </tr>
                    <tr className="text-sm">
                      <td className="border border-slate-500 bg-slate-100 font-extrabold p-2">
                        صافي الفاتورة
                      </td>
                      <td className="border border-slate-500 p-2 font-extrabold text-left tabular-nums">
                        {booking.total.toFixed(2)}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-slate-500 bg-slate-100 font-bold p-2">المدفوع</td>
                      <td className="border border-slate-500 p-2 font-bold text-left tabular-nums">
                        {booking.paidAmount.toFixed(2)}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-slate-500 bg-slate-100 font-bold p-2">المتبقي</td>
                      <td className="border border-slate-500 p-2 font-bold text-left tabular-nums">
                        {booking.outstandingAmount.toFixed(2)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-2 gap-8 text-center font-bold text-xs my-8">
                <div>
                  <div>توقيع المستلم</div>
                  <div className="mt-8">..............................</div>
                </div>
                <div>
                  <div>توقيع المراجع</div>
                  <div className="mt-8">..............................</div>
                </div>
              </div>

              {/* Footer */}
              {footerLines.length > 0 && (
                <div className="border-t border-slate-400 pt-2 text-center text-[11px] font-semibold">
                  {footerLines.join(' | ')}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
