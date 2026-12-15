import React from 'react';
import { QrCode } from 'lucide-react';

export interface ZatcaLogoIconProps {
  className?: string;
  colored?: boolean;
}

/**
 * Instant inline SVG QR Code icon for ZATCA E-Invoicing module
 * (renders synchronously with zero network image delay on refresh).
 */
export const ZatcaLogoIcon: React.FC<ZatcaLogoIconProps> = ({
  className = 'w-5 h-5'
}) => {
  return <QrCode className={className} />;
};

