import { Timestamp } from 'firebase/firestore';

export const WELCOME_BONUS_XP = 300;
export const FORM_REWARD_XP = 100;
export const REDEEM_THRESHOLD_XP = 5000;
export const REDEEM_CREDIT_TND = 5;
export const BOOTSTRAP_ADMIN_EMAIL = 'nouressalamelferjani@gmail.com';

export const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const TUNISIAN_PHONE_REGEX = /^[2459][0-9]{7}$/;

export const FORM_CATEGORIES = [
  'Academic',
  'Technology',
  'Campus Life',
  'Health',
  'Business',
  'Social',
] as const;

export type FormCategory = (typeof FORM_CATEGORIES)[number];
export type FormMode = 'native' | 'external';
export type FormStatus = 'pending_review' | 'open' | 'closed';
export type UserRole = 'responder' | 'publisher';
export type QuestionType = 'short_text' | 'long_text' | 'single_choice' | 'rating';
export type CarrierId = 'tunisie_telecom' | 'orange' | 'ooredoo';
export type RedemptionStatus = 'pending' | 'fulfilled' | 'rejected';
export type TransactionType = 'welcome_bonus' | 'form_reward' | 'redemption';

export interface CarrierInfo {
  id: CarrierId;
  name: string;
  shortName: string;
  accentHex: string;
  tintClass: string;
  borderActiveClass: string;
  textAccentClass: string;
  prefixHint: string;
  tagline: string;
}

export const CARRIERS: CarrierInfo[] = [
  {
    id: 'tunisie_telecom',
    name: 'Tunisie Telecom',
    shortName: 'TT',
    accentHex: '#0066B3',
    tintClass: 'bg-sky-50',
    borderActiveClass: 'border-[#0066B3] ring-1 ring-[#0066B3]',
    textAccentClass: 'text-[#0066B3]',
    prefixHint: 'Usually starts with 9 or 4',
    tagline: 'National mobile recharge (Solde TT)',
  },
  {
    id: 'orange',
    name: 'Orange Tunisie',
    shortName: 'Orange',
    accentHex: '#E8590C',
    tintClass: 'bg-orange-50',
    borderActiveClass: 'border-[#E8590C] ring-1 ring-[#E8590C]',
    textAccentClass: 'text-[#C2410C]',
    prefixHint: 'Usually starts with 5',
    tagline: 'Orange prepaid top-up credit',
  },
  {
    id: 'ooredoo',
    name: 'Ooredoo Tunisie',
    shortName: 'Ooredoo',
    accentHex: '#DC2626',
    tintClass: 'bg-red-50',
    borderActiveClass: 'border-[#DC2626] ring-1 ring-[#DC2626]',
    textAccentClass: 'text-[#B91C1C]',
    prefixHint: 'Usually starts with 2',
    tagline: 'Ooredoo prepaid mobile balance',
  },
];

export const CARRIER_MAP: Record<CarrierId, CarrierInfo> = {
  tunisie_telecom: CARRIERS[0],
  orange: CARRIERS[1],
  ooredoo: CARRIERS[2],
};

export interface FormQuestion {
  id: string;
  prompt: string;
  type: QuestionType;
  required: boolean;
  options: string[];
}

export interface FormAnswer {
  questionId: string;
  prompt: string;
  value: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role?: UserRole;
  photoURL?: string;
  xpBalance: number;
  totalEarnedXp: number;
  totalRedeemedXp: number;
  formsCompleted: number;
  welcomeBonusClaimed: boolean;
  lastEventId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface XpTransaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  referenceId: string;
  description: string;
  createdAt?: Timestamp | null;
}

export interface StudentForm {
  id: string;
  title: string;
  description: string;
  institution: string;
  category: FormCategory;
  formMode: FormMode;
  externalUrl: string;
  questions: FormQuestion[];
  estimatedMinutes: number;
  rewardXp: number;
  creatorId: string;
  creatorName: string;
  responseCount: number;
  targetResponses: number;
  status: FormStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface FormResponse {
  id: string;
  formId: string;
  formTitle: string;
  formCreatorId: string;
  responderId: string;
  responderName: string;
  answers: FormAnswer[];
  externalConfirmed: boolean;
  xpAwarded: number;
  createdAt?: Timestamp | null;
}

export interface RedemptionRequest {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  carrier: CarrierId;
  phoneNumber: string;
  xpSpent: number;
  creditAmountTnd: number;
  status: RedemptionStatus;
  fulfillmentNote: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export function formatPhoneTn(digits: string): string {
  const clean = digits.replace(/\D/g, '').slice(0, 8);
  if (clean.length <= 2) return clean;
  if (clean.length <= 5) return `${clean.slice(0, 2)} ${clean.slice(2)}`;
  return `${clean.slice(0, 2)} ${clean.slice(2, 5)} ${clean.slice(5)}`;
}

export function formatXp(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

export function formatDateShort(ts?: Timestamp | null): string {
  if (!ts) return 'Just now';
  try {
    const d = ts.toDate();
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return 'Recent';
  }
}

export function safeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function sanitizeStr(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}
