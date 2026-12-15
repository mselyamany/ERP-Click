import React from 'react';
import { NavTab } from '../context/ErpContext';
import { SystemSettings } from '../types/erp';
import {
  LayoutDashboard,
  BookOpen,
  TrendingUp,
  Store,
  ShoppingBag,
  Package,
  UserCheck,
  CreditCard,
  Handshake,
  Factory,
  FolderKanban,
  Wrench,
  Stethoscope,
  FileSpreadsheet,
  ShieldCheck,
  Hammer,
  Settings,
  BarChart3,
  Briefcase,
  Building2,
  Calculator,
  CalendarCheck,
  ClipboardList,
  Coins,
  Cpu,
  Database,
  FileText,
  Globe,
  Layers,
  Landmark,
  Lightbulb,
  Receipt,
  Rocket,
  ScanBarcode,
  Sparkles,
  Tag,
  Target,
  Truck,
  Users,
  Wallet,
  Zap,
  MessageCircle,
  Bot,
  QrCode
} from 'lucide-react';
import { WhatsAppIcon } from '../components/Common/WhatsAppIcon';

export interface IconOption {
  key: string;
  labelAr: string;
  labelEn: string;
  icon: React.ElementType;
}

export const AVAILABLE_MODULE_ICONS: IconOption[] = [
  { key: 'LayoutDashboard', labelAr: 'لوحة مؤشرات', labelEn: 'Dashboard', icon: LayoutDashboard },
  { key: 'BookOpen', labelAr: 'دفتر محاسبي', labelEn: 'Accounting Book', icon: BookOpen },
  { key: 'Calculator', labelAr: 'آلة حاسبة', labelEn: 'Calculator', icon: Calculator },
  { key: 'Landmark', labelAr: 'بنك وأصول', labelEn: 'Bank & Assets', icon: Landmark },
  { key: 'TrendingUp', labelAr: 'نمو ومبيعات', labelEn: 'Sales Trend', icon: TrendingUp },
  { key: 'Store', labelAr: 'متجر وكاشير', labelEn: 'POS Store', icon: Store },
  { key: 'ScanBarcode', labelAr: 'باركود', labelEn: 'Barcode', icon: ScanBarcode },
  { key: 'ShoppingBag', labelAr: 'مشتريات', labelEn: 'Shopping Bag', icon: ShoppingBag },
  { key: 'Receipt', labelAr: 'فواتير وإيصالات', labelEn: 'Receipt', icon: Receipt },
  { key: 'Package', labelAr: 'صندوق ومخزون', labelEn: 'Package', icon: Package },
  { key: 'Truck', labelAr: 'توريد وشحن', labelEn: 'Logistics', icon: Truck },
  { key: 'UserCheck', labelAr: 'موظفون', labelEn: 'HR Check', icon: UserCheck },
  { key: 'Users', labelAr: 'فريق عمل', labelEn: 'Users Team', icon: Users },
  { key: 'CreditCard', labelAr: 'رواتب وبطاقات', labelEn: 'Payroll Card', icon: CreditCard },
  { key: 'Wallet', labelAr: 'خزينة ومحفظة', labelEn: 'Wallet', icon: Wallet },
  { key: 'Coins', labelAr: 'عملات ونقدية', labelEn: 'Coins', icon: Coins },
  { key: 'Handshake', labelAr: 'شراكة وعملاء', labelEn: 'Handshake', icon: Handshake },
  { key: 'Factory', labelAr: 'مصنع وإنتاج', labelEn: 'Factory', icon: Factory },
  { key: 'FolderKanban', labelAr: 'مشاريع', labelEn: 'Projects', icon: FolderKanban },
  { key: 'Wrench', labelAr: 'صيانة', labelEn: 'Maintenance', icon: Wrench },
  { key: 'Stethoscope', labelAr: 'عيادة ورعاية', labelEn: 'Healthcare', icon: Stethoscope },
  { key: 'FileSpreadsheet', labelAr: 'ملفات إكسيل', labelEn: 'Spreadsheet', icon: FileSpreadsheet },
  { key: 'FileText', labelAr: 'مستندات', labelEn: 'Documents', icon: FileText },
  { key: 'ClipboardList', labelAr: 'قوائم مهام', labelEn: 'Checklist', icon: ClipboardList },
  { key: 'CalendarCheck', labelAr: 'مواعيد وحضور', labelEn: 'Schedule', icon: CalendarCheck },
  { key: 'BarChart3', labelAr: 'تقارير وتحليل', labelEn: 'Analytics', icon: BarChart3 },
  { key: 'Target', labelAr: 'أهداف ومراكز', labelEn: 'Target', icon: Target },
  { key: 'Tag', labelAr: 'تسعير وعروض', labelEn: 'Price Tag', icon: Tag },
  { key: 'Building2', labelAr: 'مبنى وشركة', labelEn: 'Company', icon: Building2 },
  { key: 'Briefcase', labelAr: 'أعمال', labelEn: 'Briefcase', icon: Briefcase },
  { key: 'ShieldCheck', labelAr: 'أمان وصلاحيات', labelEn: 'Security', icon: ShieldCheck },
  { key: 'Hammer', labelAr: 'بناء وتخصيص', labelEn: 'Build Studio', icon: Hammer },
  { key: 'Settings', labelAr: 'إعدادات', labelEn: 'Settings', icon: Settings },
  { key: 'Layers', labelAr: 'طبقات', labelEn: 'Layers', icon: Layers },
  { key: 'Database', labelAr: 'بيانات', labelEn: 'Database', icon: Database },
  { key: 'Cpu', labelAr: 'معالجة وتقنية', labelEn: 'Tech CPU', icon: Cpu },
  { key: 'Globe', labelAr: 'عالمي', labelEn: 'Global', icon: Globe },
  { key: 'Rocket', labelAr: 'انطلاق', labelEn: 'Rocket', icon: Rocket },
  { key: 'Lightbulb', labelAr: 'أفكار', labelEn: 'Lightbulb', icon: Lightbulb },
  { key: 'Sparkles', labelAr: 'مميز', labelEn: 'Sparkles', icon: Sparkles },
  { key: 'Zap', labelAr: 'سريع', labelEn: 'Fast Action', icon: Zap },
  { key: 'WhatsAppIcon', labelAr: 'أيقونة واتساب', labelEn: 'WhatsApp Icon', icon: WhatsAppIcon },
  { key: 'MessageCircle', labelAr: 'فقاعة رسالة', labelEn: 'Message Bubble', icon: MessageCircle },
  { key: 'Bot', labelAr: 'مساعد ذكي (AI)', labelEn: 'AI Assistant Bot', icon: Bot },
  { key: 'QrCode', labelAr: 'الفوترة الإلكترونية (QR)', labelEn: 'E-Invoicing QR', icon: QrCode }
];

export const ICON_REGISTRY: Record<string, React.ElementType> = AVAILABLE_MODULE_ICONS.reduce(
  (acc, item) => {
    acc[item.key] = item.icon;
    return acc;
  },
  { ZatcaLogoIcon: QrCode } as Record<string, React.ElementType>
);

export interface SystemModuleMeta {
  id: NavTab;
  labelAr: string;
  labelEn: string;
  defaultIconKey: string;
  defaultTileClass: string;
}

export const SYSTEM_MODULES_META: SystemModuleMeta[] = [
  { id: 'dashboard', labelAr: 'الصفحة الرئيسية', labelEn: 'Home Dashboard', defaultIconKey: 'LayoutDashboard', defaultTileClass: 'bg-indigo-600 text-white shadow-indigo-500/20' },
  { id: 'accounting', labelAr: 'المحاسبة والمالية', labelEn: 'Accounting', defaultIconKey: 'BookOpen', defaultTileClass: 'bg-emerald-600 text-white shadow-emerald-500/20' },
  { id: 'selling', labelAr: 'المبيعات', labelEn: 'Selling', defaultIconKey: 'TrendingUp', defaultTileClass: 'bg-blue-600 text-white shadow-blue-500/20' },
  { id: 'pos', labelAr: 'نقاط البيع', labelEn: 'Point of Sale', defaultIconKey: 'Store', defaultTileClass: 'bg-fuchsia-600 text-white shadow-fuchsia-500/20' },
  { id: 'buying', labelAr: 'المشتريات', labelEn: 'Buying', defaultIconKey: 'ShoppingBag', defaultTileClass: 'bg-amber-600 text-white shadow-amber-500/20' },
  { id: 'stock', labelAr: 'المخزون', labelEn: 'Stock', defaultIconKey: 'Package', defaultTileClass: 'bg-teal-600 text-white shadow-teal-500/20' },
  { id: 'manufacturing', labelAr: 'التصنيع', labelEn: 'Manufacturing', defaultIconKey: 'Factory', defaultTileClass: 'bg-sky-600 text-white shadow-sky-500/20' },
  { id: 'crm', labelAr: 'إدارة علاقات العملاء', labelEn: 'CRM', defaultIconKey: 'Handshake', defaultTileClass: 'bg-rose-600 text-white shadow-rose-500/20' },
  { id: 'projects', labelAr: 'المشاريع', labelEn: 'Projects', defaultIconKey: 'FolderKanban', defaultTileClass: 'bg-orange-600 text-white shadow-orange-500/20' },
  { id: 'hr', labelAr: 'الموارد البشرية', labelEn: 'Human Resources', defaultIconKey: 'UserCheck', defaultTileClass: 'bg-cyan-600 text-white shadow-cyan-500/20' },
  { id: 'payroll', labelAr: 'الرواتب والأجور', labelEn: 'Payroll', defaultIconKey: 'CreditCard', defaultTileClass: 'bg-violet-600 text-white shadow-violet-500/20' },
  { id: 'maintenance', labelAr: 'الصيانة', labelEn: 'Maintenance', defaultIconKey: 'Wrench', defaultTileClass: 'bg-purple-600 text-white shadow-purple-500/20' },
  { id: 'healthcare', labelAr: 'الرعاية الصحية والاستقبال', labelEn: 'Healthcare & Reception', defaultIconKey: 'Stethoscope', defaultTileClass: 'bg-teal-700 text-white shadow-teal-600/20' },
  { id: 'wa_pilot', labelAr: 'واتساب', labelEn: 'WhatsApp', defaultIconKey: 'WhatsAppIcon', defaultTileClass: 'bg-emerald-600 text-white shadow-emerald-500/20' },
  { id: 'zatca', labelAr: 'ZATCA', labelEn: 'ZATCA', defaultIconKey: 'QrCode', defaultTileClass: 'bg-emerald-700 text-white shadow-emerald-600/20' },
  { id: 'ai', labelAr: 'الذكاء الاصطناعي', labelEn: 'AI Intelligence', defaultIconKey: 'Bot', defaultTileClass: 'bg-slate-900 text-white shadow-slate-500/20' },
  { id: 'users', labelAr: 'المستخدمون', labelEn: 'Users & Roles', defaultIconKey: 'ShieldCheck', defaultTileClass: 'bg-slate-700 text-white shadow-slate-500/20' },
  { id: 'build', labelAr: 'البناء والتخصيص', labelEn: 'Build Studio', defaultIconKey: 'Hammer', defaultTileClass: 'bg-indigo-700 text-white shadow-indigo-500/20' },
  { id: 'settings', labelAr: 'إعدادات النظام', labelEn: 'System Settings', defaultIconKey: 'Settings', defaultTileClass: 'bg-slate-800 dark:bg-slate-700 text-white shadow-slate-500/20' }
];

export const BACKGROUND_COLOR_PRESETS: { nameAr: string; nameEn: string; hex: string }[] = [
  { nameAr: 'رمادي ناصع', nameEn: 'Clean Slate', hex: '#f8fafc' },
  { nameAr: 'أزرق ثلجي', nameEn: 'Ice Indigo', hex: '#eef2ff' },
  { nameAr: 'أخضر نعناعي', nameEn: 'Soft Mint', hex: '#ecfdf5' },
  { nameAr: 'دافئ رملي', nameEn: 'Warm Sand', hex: '#faf7f2' },
  { nameAr: 'سماوي هادئ', nameEn: 'Soft Sky', hex: '#f0f9ff' },
  { nameAr: 'ليلي عميق', nameEn: 'Deep Midnight', hex: '#0b1120' },
  { nameAr: 'فحمي أنيق', nameEn: 'Charcoal Dark', hex: '#111827' },
  { nameAr: 'نيلي داكن', nameEn: 'Navy Slate', hex: '#0f172a' }
];

export const BACKGROUND_GRADIENT_PRESETS: { id: string; nameAr: string; nameEn: string; css: string }[] = [
  {
    id: 'indigo_mist',
    nameAr: 'ضباب نيلي ناعم',
    nameEn: 'Indigo Mist',
    css: 'linear-gradient(135deg, #eef2ff 0%, #f8fafc 50%, #ecfeff 100%)'
  },
  {
    id: 'emerald_breeze',
    nameAr: 'نسيم زمردي',
    nameEn: 'Emerald Breeze',
    css: 'linear-gradient(135deg, #ecfdf5 0%, #f8fafc 55%, #eff6ff 100%)'
  },
  {
    id: 'warm_executive',
    nameAr: 'دافئ تنفيذي',
    nameEn: 'Warm Executive',
    css: 'linear-gradient(135deg, #fefce8 0%, #fff7ed 50%, #f8fafc 100%)'
  },
  {
    id: 'aurora_night',
    nameAr: 'ليل شفق داكن',
    nameEn: 'Aurora Night',
    css: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #064e3b 100%)'
  },
  {
    id: 'midnight_ocean',
    nameAr: 'محيط ليلي',
    nameEn: 'Midnight Ocean',
    css: 'linear-gradient(135deg, #020617 0%, #0f172a 55%, #172554 100%)'
  },
  {
    id: 'slate_pearl',
    nameAr: 'لؤلؤي محايد',
    nameEn: 'Slate Pearl',
    css: 'linear-gradient(160deg, #f1f5f9 0%, #e2e8f0 50%, #f8fafc 100%)'
  }
];

export const TILE_COLOR_PRESETS: { key: string; labelAr: string; labelEn: string; className: string; hex: string }[] = [
  { key: 'indigo', labelAr: 'نيلي', labelEn: 'Indigo', className: 'bg-indigo-600 text-white shadow-indigo-500/20', hex: '#4f46e5' },
  { key: 'emerald', labelAr: 'زمردي', labelEn: 'Emerald', className: 'bg-emerald-600 text-white shadow-emerald-500/20', hex: '#059669' },
  { key: 'blue', labelAr: 'أزرق', labelEn: 'Blue', className: 'bg-blue-600 text-white shadow-blue-500/20', hex: '#2563eb' },
  { key: 'teal', labelAr: 'فيروزي', labelEn: 'Teal', className: 'bg-teal-600 text-white shadow-teal-500/20', hex: '#0d9488' },
  { key: 'cyan', labelAr: 'سماوي', labelEn: 'Cyan', className: 'bg-cyan-600 text-white shadow-cyan-500/20', hex: '#0891b2' },
  { key: 'sky', labelAr: 'سماوي فاتح', labelEn: 'Sky', className: 'bg-sky-600 text-white shadow-sky-500/20', hex: '#0284c7' },
  { key: 'violet', labelAr: 'بنفسجي', labelEn: 'Violet', className: 'bg-violet-600 text-white shadow-violet-500/20', hex: '#7c3aed' },
  { key: 'fuchsia', labelAr: 'أرجواني', labelEn: 'Fuchsia', className: 'bg-fuchsia-600 text-white shadow-fuchsia-500/20', hex: '#c026d3' },
  { key: 'rose', labelAr: 'وردي', labelEn: 'Rose', className: 'bg-rose-600 text-white shadow-rose-500/20', hex: '#e11d48' },
  { key: 'amber', labelAr: 'كهرماني', labelEn: 'Amber', className: 'bg-amber-600 text-white shadow-amber-500/20', hex: '#d97706' },
  { key: 'orange', labelAr: 'برتقالي', labelEn: 'Orange', className: 'bg-orange-600 text-white shadow-orange-500/20', hex: '#ea580c' },
  { key: 'slate', labelAr: 'رمادي داكن', labelEn: 'Slate', className: 'bg-slate-700 text-white shadow-slate-500/20', hex: '#334155' }
];

export const resolveModuleIconComponent = (
  moduleId: NavTab | string,
  fallbackIcon: React.ElementType,
  customModuleIcons?: SystemSettings['customModuleIcons']
): React.ElementType => {
  const override = customModuleIcons?.[moduleId];
  if (override?.iconKey && ICON_REGISTRY[override.iconKey]) {
    return ICON_REGISTRY[override.iconKey];
  }
  return fallbackIcon;
};

interface ModuleIconProps {
  moduleId: NavTab | string;
  fallbackIcon: React.ElementType;
  customModuleIcons?: SystemSettings['customModuleIcons'];
  className?: string;
  imageClassName?: string;
}

export const ModuleIconRenderer: React.FC<ModuleIconProps> = ({
  moduleId,
  fallbackIcon,
  customModuleIcons,
  className = 'w-4 h-4',
  imageClassName
}) => {
  const override = customModuleIcons?.[moduleId];
  if (override?.customImageUrl) {
    return (
      <img
        src={override.customImageUrl}
        alt=""
        className={imageClassName || `${className} object-contain rounded-sm shrink-0`}
      />
    );
  }
  const IconComp = resolveModuleIconComponent(moduleId, fallbackIcon, customModuleIcons);
  return <IconComp className={className} />;
};

export const getModuleTileAppearance = (
  moduleId: NavTab | string,
  defaultTileClass: string,
  customModuleIcons?: SystemSettings['customModuleIcons']
): { className: string; style?: React.CSSProperties } => {
  const override = customModuleIcons?.[moduleId];
  if (!override) {
    return { className: defaultTileClass };
  }
  if (override.tileColor === 'custom' && override.customColorHex) {
    return {
      className: 'text-white shadow-slate-900/15',
      style: { backgroundColor: override.customColorHex }
    };
  }
  if (override.tileColor) {
    const preset = TILE_COLOR_PRESETS.find(p => p.key === override.tileColor);
    if (preset) {
      return { className: preset.className };
    }
  }
  return { className: defaultTileClass };
};
