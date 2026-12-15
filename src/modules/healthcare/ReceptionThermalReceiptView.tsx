import React from 'react';
import { PrintFormat, ReceptionBooking } from '../../types/erp';
import { useErp } from '../../context/ErpContext';
import { PRINT_FORMAT_ACCENT_STYLES } from '../../utils/buildMetadata';
import {
  formatDateDMY,
  getArabicWeekdayName,
  getHealthcareReceiptConfig
} from './healthcareLogic';

interface ReceptionThermalReceiptViewProps {
  booking: ReceptionBooking;
  format?: PrintFormat;
  id?: string;
}

export const ReceptionThermalReceiptView: React.FC<ReceptionThermalReceiptViewProps> = ({
  booking,
  format: formatProp,
  id = 'printable-document'
}) => {
  const { settings, getDefaultPrintFormat } = useErp();
  const format = formatProp || getDefaultPrintFormat('reception_booking');
  const weekday = getArabicWeekdayName(booking.bookingDate);
  const formattedDate = formatDateDMY(booking.bookingDate);
  const { logoUrl, centerName, footerLines } = getHealthcareReceiptConfig(settings);

  const showLogo = format ? format.showLogo : true;
  const showCompanyDetails = format ? format.showCompanyDetails : true;
  const showClientDetails = format ? format.showClientDetails : true;
  const showDiscountColumn = format ? format.showDiscountColumn : true;
  const showPaymentMethod = format ? format.showPaymentMethod : true;
  const showNotes = format ? format.showNotes : true;

  const customTitle = format?.titleOverrideAr?.trim();
  const customSubtitle = format?.subtitleAr?.trim();
  const customFooterNote = format?.footerNoteAr?.trim();

  const baseTextClass =
    format?.fontScale === 'lg'
      ? 'text-[12px]'
      : format?.fontScale === 'sm'
      ? 'text-[10px]'
      : 'text-[11px]';

  const fontFamilyClass =
    format?.fontFamily === 'mono' ? 'font-mono' : 'font-sans';

  const paddingClass =
    format?.pageMarginsMm === 8
      ? 'p-2'
      : format?.pageMarginsMm === 24
      ? 'p-4'
      : 'p-3';

  const accent = format?.accentColor
    ? PRINT_FORMAT_ACCENT_STYLES[format.accentColor]
    : undefined;

  return (
    <div
      id={id}
      className={`bg-white text-black w-[302px] border border-slate-300 shadow-sm ${paddingClass} ${baseTextClass} leading-tight ${fontFamilyClass}`}
      dir="rtl"
    >
      {/* Clinic Header */}
      {(showLogo || showCompanyDetails || customTitle || customSubtitle) && (
        <div className="text-center pb-2 mb-2 border-b border-black">
          {showLogo && logoUrl && (
            <img
              src={logoUrl}
              alt={centerName || settings.name || 'شعار المركز'}
              className="max-h-14 max-w-[180px] mx-auto mb-1.5 object-contain"
            />
          )}
          {showCompanyDetails && (
            <div className="text-[14px] font-extrabold tracking-tight">{centerName}</div>
          )}
          {customTitle && (
            <div
              className="mt-1 inline-block px-2 py-0.5 rounded text-[10.5px] font-extrabold text-white"
              style={{ backgroundColor: accent?.hex || '#0f172a' }}
            >
              {customTitle}
            </div>
          )}
          {customSubtitle && (
            <div className="text-[10px] font-semibold text-slate-700 mt-0.5">{customSubtitle}</div>
          )}
        </div>
      )}

      {/* Meta Table */}
      <table className="w-full text-[10.5px] border-collapse mb-2">
        <tbody>
          <tr>
            <td className="font-bold py-0.5 w-[28%]">رقم الزيارة</td>
            <td className="font-bold text-center py-0.5 tabular-nums">{booking.bookingNumber}</td>
            <td className="w-[18%]" />
          </tr>
          <tr>
            <td className="font-bold py-0.5">التاريخ</td>
            <td className="font-bold text-center py-0.5 tabular-nums">{formattedDate}</td>
            <td className="font-bold text-left py-0.5">{weekday}</td>
          </tr>
          <tr>
            <td className="font-bold py-0.5">الوقت</td>
            <td className="font-bold text-center py-0.5 tabular-nums">{booking.bookingTime}</td>
            <td />
          </tr>
          {showClientDetails && (
            <>
              <tr>
                <td className="font-bold py-0.5">المريض</td>
                <td className="font-bold text-center py-0.5">{booking.patientName}</td>
                <td />
              </tr>
              <tr>
                <td className="font-bold py-0.5">وحدة الخدمات</td>
                <td className="font-bold text-center py-0.5">
                  {booking.serviceUnitName || booking.departmentName || '-'}
                </td>
                <td />
              </tr>
              <tr>
                <td className="font-bold py-0.5">الدكتور</td>
                <td className="font-bold text-center py-0.5">{booking.practitionerName || '-'}</td>
                <td />
              </tr>
            </>
          )}
          <tr>
            <td className="font-bold py-0.5">رقم الدور</td>
            <td className="font-extrabold text-center py-0.5 text-[13px] tabular-nums">
              #{booking.queueNumber}
            </td>
            <td />
          </tr>
        </tbody>
      </table>

      {/* Services Grid */}
      <table className="w-full border-collapse border border-black text-[10px] mb-2">
        <thead>
          <tr className="bg-slate-100">
            <th className={`border border-black p-1 text-right ${showDiscountColumn ? 'w-[40%]' : 'w-[52%]'}`}>
              الخدمة
            </th>
            <th className={`border border-black p-1 text-center ${showDiscountColumn ? 'w-[20%]' : 'w-[24%]'}`}>
              السعر
            </th>
            {showDiscountColumn && (
              <th className="border border-black p-1 text-center w-[20%]">خصم</th>
            )}
            <th className={`border border-black p-1 text-center ${showDiscountColumn ? 'w-[20%]' : 'w-[24%]'}`}>
              الإجمالي
            </th>
          </tr>
        </thead>
        <tbody>
          {booking.services.map(row => (
            <tr key={row.id}>
              <td className="border border-black p-1 text-right">
                {row.description || row.appointmentTypeName}
              </td>
              <td className="border border-black p-1 text-center tabular-nums">
                {(row.qty * row.rate).toFixed(2)}
              </td>
              {showDiscountColumn && (
                <td className="border border-black p-1 text-center tabular-nums">
                  {row.discountAmount.toFixed(2)}
                </td>
              )}
              <td className="border border-black p-1 text-center tabular-nums font-bold">
                {row.amount.toFixed(2)}
              </td>
            </tr>
          ))}
          <tr>
            <td className="border border-black p-1 font-extrabold text-right">الإجمالي</td>
            <td
              className="border border-black p-1 font-extrabold text-center tabular-nums"
              colSpan={showDiscountColumn ? 3 : 2}
            >
              {booking.total.toFixed(2)}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Payment Grid */}
      {showPaymentMethod && (
        <>
          <table className="w-full border-collapse border border-black text-[10px] mb-2">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-black p-1 w-[10%]">م</th>
                <th className="border border-black p-1 text-right">الطريقة</th>
                <th className="border border-black p-1 text-center w-[32%]">المبلغ</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-black p-1 text-center">1</td>
                <td className="border border-black p-1 text-right">
                  {booking.modeOfPayment || 'غير مدفوع'}
                </td>
                <td className="border border-black p-1 text-center tabular-nums">
                  {booking.paidAmount.toFixed(2)}
                </td>
              </tr>
              <tr>
                <td className="border border-black p-1" />
                <td className="border border-black p-1 font-bold text-right">الإجمالي المدفوع</td>
                <td className="border border-black p-1 text-center font-bold tabular-nums">
                  {booking.paidAmount.toFixed(2)}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Remaining Balance */}
          <div className="flex items-center justify-between px-1 py-1 font-extrabold text-[11px]">
            <span>المتبقي</span>
            <span className="tabular-nums">{booking.outstandingAmount.toFixed(2)}</span>
          </div>
        </>
      )}

      {/* Notes */}
      {showNotes && booking.notes?.trim() && (
        <div className="mt-1.5 px-1.5 py-1 border border-dashed border-black/50 text-[9.5px] leading-snug">
          <span className="font-bold">ملاحظات: </span>
          {booking.notes}
        </div>
      )}

      {/* Footer */}
      {((showCompanyDetails && footerLines.length > 0) || customFooterNote) && (
        <div className="mt-2 pt-2 border-t border-black text-center text-[9.5px] font-bold leading-snug space-y-0.5">
          {showCompanyDetails &&
            footerLines.map((line, idx) => <div key={idx}>{line}</div>)}
          {customFooterNote && (
            <div className="font-semibold text-[9px] pt-0.5">{customFooterNote}</div>
          )}
        </div>
      )}
    </div>
  );
};
