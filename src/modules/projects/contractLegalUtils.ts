import {
  Client,
  CompanySettings,
  ContractClause,
  ContractLegalDocument,
  ProjectContract
} from '../../types/erp';

const ARABIC_WEEKDAYS = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت'
];

const ARABIC_ORDINALS = [
  'الأول',
  'الثاني',
  'الثالث',
  'الرابع',
  'الخامس',
  'السادس',
  'السابع',
  'الثامن',
  'التاسع',
  'العاشر',
  'الحادي عشر',
  'الثاني عشر',
  'الثالث عشر',
  'الرابع عشر',
  'الخامس عشر',
  'السادس عشر',
  'السابع عشر',
  'الثامن عشر',
  'التاسع عشر',
  'العشرون'
];

export const DEFAULT_AGREEMENT_INTRO_AR =
  'وبعد أن أقر الطرفان بأهليتهما القانونية للتعاقد والتصرف فقد اتفقوا على الآتي :-';

export const DEFAULT_AGREEMENT_INTRO_EN =
  'Now, therefore, having acknowledged their legal capacity to enter into this agreement, the parties hereby agree as follows:';

export function createClauseId(): string {
  return `clause-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getClauseOrdinalLabel(index: number, isAr = true): string {
  if (!isAr) return `Clause ${index + 1}`;
  if (index >= 0 && index < ARABIC_ORDINALS.length) {
    return `البند ${ARABIC_ORDINALS[index]}`;
  }
  return `البند رقم ${index + 1}`;
}

export function formatContractDateArabic(dateStr?: string): string {
  const iso = dateStr && /^\d{4}-\d{2}-\d{2}/.test(dateStr)
    ? dateStr.slice(0, 10)
    : new Date().toISOString().slice(0, 10);
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const weekday = ARABIC_WEEKDAYS[dt.getDay()] || 'الخميس';
  const dd = String(d || 1).padStart(2, '0');
  const mm = String(m || 1).padStart(2, '0');
  const yyyy = String(y || new Date().getFullYear());
  return `إنه في يوم ${weekday} الموافق ${dd} / ${mm} / ${yyyy}`;
}

export function buildDefaultFirstPartyText(
  settings: CompanySettings,
  repName?: string,
  repTitle?: string
): string {
  const companyName = settings.name || settings.nameEn || 'الشركة';
  const repPart = repName?.trim()
    ? `ويمثلها ${repName.trim()}${repTitle?.trim() ? ` بصفته ${repTitle.trim()}` : ''}`
    : 'ويمثلها السيد / ............... بصفته المدير التنفيذي والممثل القانوني للشركة';
  const addressPart = settings.address?.trim()
    ? `والكائن مقرها ${settings.address.trim()}`
    : 'والكائن مقرها ...............';
  const regPart = settings.commercialRecord?.trim()
    ? `وتحمل رقم سجل تجاري ${settings.commercialRecord.trim()}`
    : 'وتحمل رقم سجل تجاري ...............';
  const taxPart = settings.taxNumber?.trim()
    ? ` ورقم ضريبي ${settings.taxNumber.trim()}`
    : '';
  return `أولاً :- ${companyName} ${repPart} ${addressPart} ${regPart}${taxPart} .`;
}

export function buildDefaultSecondPartyText(
  client?: Partial<Client> | null,
  clientNameFallback?: string
): string {
  const entityName =
    client?.companyName?.trim() ||
    client?.name?.trim() ||
    clientNameFallback?.trim() ||
    '...............';
  const repName =
    client?.name?.trim() && client?.companyName?.trim() && client.name.trim() !== client.companyName.trim()
      ? client.name.trim()
      : 'السيد / ...............';
  const taxOrIdPart = client?.taxNumber?.trim()
    ? ` - رقم ضريبي / سجل : ${client.taxNumber.trim()}`
    : ' - رقم قومي / سجل : ...............';
  const locationParts = [client?.address?.trim(), client?.city?.trim()].filter(Boolean).join(' - ');
  const locationPart = locationParts
    ? ` - والمقيم / ومقرها في : ${locationParts}`
    : ' - والمقيم / ومقرها في : ...............';
  return `ثانياً :- ${entityName} - ويمثلها قانونياً ${repName}${taxOrIdPart}${locationPart} .`;
}

export function buildDefaultPreambleText(preset: 'software' | 'general' = 'software'): string {
  if (preset === 'general') {
    return 'وحيث أن الشركة ( الطرف الأول ) تعمل في مجال تقديم الخدمات وتنفيذ الأعمال التعاقدية ولديها خبرة واسعة في هذا المجال، وحيث يرغب الطرف الثاني بالاستعانة بخبرة الشركة ( الطرف الأول ) في تنفيذ الأعمال موضوع هذا العقد وفقاً للشروط والأحكام المتفق عليها دون الإخلال بالأنظمة واللوائح المعمول بها.';
  }
  return 'وحيث أن الشركة ( الطرف الأول ) تعمل في مجال البرمجيات وتكنولوجيا المعلومات وحيث أنها لديها خبرة واسعة في هذا المجال من تقديم استشارات وتقنيات وبرنامج (ERPNext) وحيث يرغب الطرف الثاني بالاستعانة بخبرة الشركة ( الطرف الأول ) في شراء نسخة من برنامج (ERPNext) لاستعماله دون غيره ودون الاتجار فيه .';
}

export interface LegalClauseSuggestion {
  key: string;
  labelAr: string;
  titleAr: string;
  contentAr: string;
}

export const LEGAL_CLAUSE_SUGGESTIONS: LegalClauseSuggestion[] = [
  {
    key: 'preamble_integral',
    labelAr: 'التمهيد جزء لا يتجزأ',
    titleAr: '',
    contentAr: 'يعتبر التمهيد السابق جزء لا يتجزأ في هذا العقد ومفسراً ومكملاً له.'
  },
  {
    key: 'scope_modules',
    labelAr: 'نطاق العمل والمواصفات',
    titleAr: 'نطاق العمل والمواصفات الفنية',
    contentAr:
      'اتفق (الطرف الأول) على تنفيذ وتقديم الخدمات والموديلات المحددة وفق العرض الفني والمالي المرفق لهذا العقد لصالح (الطرف الثاني) لاستعماله دون غيره ودون الاتجار فيه.'
  },
  {
    key: 'payment_terms',
    labelAr: 'قيمة العقد وشروط السداد',
    titleAr: 'القيمة المالية وشروط السداد',
    contentAr:
      'اتفق الطرفان على ثمن هذه الخدمة مبلغ وقدره ............... فقط لا غير، ويلتزم الطرف الثاني بسداد قيمة العقد وفق جدول الدفعات المتفق عليه عند تحرير العقد وعند مراحل التطبيق والتسليم.'
  },
  {
    key: 'inspection_breach',
    labelAr: 'المعاينة وحسن الاستخدام',
    titleAr: 'المعاينة والالتزام بالاستخدام',
    contentAr:
      'يقر (الطرف الثاني) بأنه قد اطلع وعاين موضوع هذا العقد المعاينة التامة النافية للجهالة شرعاً وقبله ويقر بأنه سوف يقوم باستخدامه مع ما يقتضيه حسن النية ودون إساءة استخدامه أو الإضرار بمصلحة (الطرف الأول) أو استعماله في غير الغرض المخصص له.\nوفي حالة مخالفة هذا البند يعتبر العقد مفسوخاً من تلقاء نفسه دون الحاجة إلى إنذار أو إعذار أو حكم قضائي.'
  },
  {
    key: 'confidentiality',
    labelAr: 'أمن وسرية المعلومات',
    titleAr: 'أمن وسرية المعلومات',
    contentAr:
      '- يتعهد كل من طرفي التعاقد بالحفاظ على سرية المعلومات والبيانات التي يحصل عليها الطرف الآخر بحكم هذا التعاقد وينبغي عدم استخدام هذه المعلومات في غير الأغراض المخصصة لها على أن لا يتعدى تداول هذه المعلومات إلا موظفي الطرفين ووفقاً لما تتطلبه حاجة العمل.\n- اتفق الطرفان على أن يظل الالتزام بسرية المعلومات والأسرار والبيانات التي يطلع عليها الطرف الآخر بحكم هذا التعاقد سرية تامة ولا يحق الإفصاح عنها نهائياً ويحق لكل من طرفي العقد المطالبة بالتعويض عما يكون قد أصابه من أضرار نتيجة الإخلال بهذا الالتزام.'
  },
  {
    key: 'support',
    labelAr: 'الدعم الفني والصيانة',
    titleAr: 'الدعم الفني',
    contentAr:
      'اتفق الطرفان على أن خدمات الدعم الفني والصيانة والتحديثات تكون وفقاً للاتفاق المبرم وطوال فترة سريان الخدمة المتفق عليها بين الطرفين.'
  },
  {
    key: 'jurisdiction',
    labelAr: 'المحكمة المختصة',
    titleAr: 'الاختصاص القضائي',
    contentAr: 'تختص المحكمة المختصة بنظر أي منازعات تنشأ عن تفسير أو تنفيذ هذا العقد.'
  },
  {
    key: 'copies',
    labelAr: 'نسخ العقد',
    titleAr: 'نسخ العقد',
    contentAr: 'تحرر هذا العقد من نسختين بيد كل طرف نسخة للعمل بموجبها.'
  }
];

export function createInitialLegalDocument(params: {
  settings: CompanySettings;
  client?: Partial<Client> | null;
  clientNameFallback?: string;
  signedDate?: string;
  preset?: 'software' | 'general';
}): ContractLegalDocument {
  const { settings, client, clientNameFallback, signedDate, preset = 'software' } = params;
  return {
    contractDateText: formatContractDateArabic(signedDate),
    firstPartyText: buildDefaultFirstPartyText(settings),
    firstPartyRepName: '',
    firstPartyRepTitle: 'المدير التنفيذي والممثل القانوني',
    secondPartyText: buildDefaultSecondPartyText(client, clientNameFallback),
    secondPartyRepName: client?.name || '',
    secondPartyRepTitle: '',
    preambleText: buildDefaultPreambleText(preset),
    agreementIntroText: DEFAULT_AGREEMENT_INTRO_AR,
    clauses: [
      {
        id: createClauseId(),
        title: '',
        content: ''
      }
    ]
  };
}

export function resolveContractLegalDocument(
  contract: ProjectContract,
  settings: CompanySettings,
  client?: Partial<Client> | null
): ContractLegalDocument {
  if (contract.legalDocument) {
    const clauses = contract.legalDocument.clauses?.length
      ? contract.legalDocument.clauses
      : [{ id: createClauseId(), title: '', content: contract.scopeOfWork || '' }];
    return {
      contractDateText:
        contract.legalDocument.contractDateText ||
        formatContractDateArabic(contract.signedDate || contract.startDate),
      firstPartyText:
        contract.legalDocument.firstPartyText ||
        buildDefaultFirstPartyText(
          settings,
          contract.legalDocument.firstPartyRepName,
          contract.legalDocument.firstPartyRepTitle
        ),
      firstPartyRepName: contract.legalDocument.firstPartyRepName || '',
      firstPartyRepTitle: contract.legalDocument.firstPartyRepTitle || '',
      secondPartyText:
        contract.legalDocument.secondPartyText ||
        buildDefaultSecondPartyText(client, contract.clientName),
      secondPartyRepName: contract.legalDocument.secondPartyRepName || client?.name || '',
      secondPartyRepTitle: contract.legalDocument.secondPartyRepTitle || '',
      preambleText: contract.legalDocument.preambleText || buildDefaultPreambleText('software'),
      agreementIntroText: contract.legalDocument.agreementIntroText || DEFAULT_AGREEMENT_INTRO_AR,
      clauses
    };
  }

  const fallbackClauses: ContractClause[] = [];
  if (contract.scopeOfWork?.trim()) {
    fallbackClauses.push({
      id: createClauseId(),
      title: 'نطاق العمل وموضوع العقد',
      content: contract.scopeOfWork.trim()
    });
  }
  if (contract.paymentTerms?.trim()) {
    fallbackClauses.push({
      id: createClauseId(),
      title: 'القيمة المالية وشروط السداد',
      content: `اتفق الطرفان على أن القيمة الإجمالية للعقد مبلغ وقدره ${contract.totalAmount.toLocaleString('en-US')} ${settings.currencySymbol || settings.currency}، وتتم آلية السداد على النحو التالي:\n${contract.paymentTerms.trim()}`
    });
  }
  if (fallbackClauses.length === 0) {
    fallbackClauses.push({ id: createClauseId(), title: '', content: '' });
  }

  return {
    contractDateText: formatContractDateArabic(contract.signedDate || contract.startDate),
    firstPartyText: buildDefaultFirstPartyText(settings),
    firstPartyRepName: '',
    firstPartyRepTitle: 'المدير التنفيذي والممثل القانوني',
    secondPartyText: buildDefaultSecondPartyText(client, contract.clientName),
    secondPartyRepName: client?.name || '',
    secondPartyRepTitle: '',
    preambleText: buildDefaultPreambleText('software'),
    agreementIntroText: DEFAULT_AGREEMENT_INTRO_AR,
    clauses: fallbackClauses
  };
}
