import { Timestamp } from 'firebase/firestore';

export type UserRole = 'user' | 'admin';
export type AccountStatus = 'active' | 'deactivated';
export type ThemePreference = 'light' | 'dark' | 'system';

export type SupportedCity = 'Bengaluru' | 'Delhi NCR' | 'Hyderabad' | 'Pune';
export type ParentRelationship = 'Mother' | 'Father' | 'Both Parents' | 'Guardian';
export type PlanTier = 'essential_2499' | 'standard_3499' | 'comprehensive_4499';
export type CareStatus = 'onboarding' | 'active' | 'paused';

export type CareRequestType =
  | 'doctor_escort'
  | 'medicine_delivery'
  | 'routine_errand'
  | 'emergency_coordination';
export type CareRequestUrgency = 'routine' | 'priority' | 'urgent';
export type CareRequestStatus = 'requested' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';

export type VisitType = 'monthly_checkin' | 'doctor_escort' | 'medicine_drop' | 'errand';
export type VisitReportStatus = 'published' | 'reviewed';

export type NotificationCategory =
  | 'visit_report'
  | 'verification'
  | 'request_update'
  | 'emergency'
  | 'system';

export type ConsultationStatus = 'scheduled' | 'completed' | 'cancelled';

export interface UserPublicProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  accountStatus: AccountStatus;
  nriCountry?: string;
  createdAt: Timestamp;
  lastLoginAt: Timestamp;
  updatedAt: Timestamp;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  phone?: string;
  whatsappNumber?: string;
  cityAbroad?: string;
  emailReports: boolean;
  whatsappReports: boolean;
  emergencyAlerts: boolean;
  themePreference: ThemePreference;
  updatedAt: Timestamp;
}

export interface CombinedUserProfile {
  publicProfile: UserPublicProfile;
  privateInfo: UserPrivateInfo | null;
}

export interface ParentProfile {
  id: string;
  ownerId: string;
  fullName: string;
  age: number;
  relationship: ParentRelationship;
  city: SupportedCity;
  neighborhood: string;
  address: string;
  phone: string;
  primaryConditions: string[];
  preferredHospital?: string;
  planTier: PlanTier;
  assignedPartnerName?: string;
  careStatus: CareStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CareRequest {
  id: string;
  ownerId: string;
  parentId: string;
  parentName: string;
  type: CareRequestType;
  title: string;
  description: string;
  scheduledDate: string;
  urgency: CareRequestUrgency;
  status: CareRequestStatus;
  partnerNotes?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface VisitReport {
  id: string;
  ownerId: string;
  parentId: string;
  parentName: string;
  partnerName: string;
  visitDate: string;
  visitType: VisitType;
  vitalsSummary?: string;
  prescriptionsChecked: boolean;
  rxIssueCaught?: string;
  summaryNotes: string;
  photoUrl?: string;
  familyRating?: number;
  parentRating?: number;
  status: VisitReportStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface NotificationItem {
  id: string;
  ownerId: string;
  title: string;
  message: string;
  category: NotificationCategory;
  read: boolean;
  createdAt: Timestamp;
}

export interface Consultation {
  id: string;
  ownerId: string;
  nriName: string;
  email: string;
  nriCountry: string;
  parentCity: SupportedCity;
  preferredSlot: string;
  notes?: string;
  status: ConsultationStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ActivityLog {
  id: string;
  actorUid: string;
  actorEmail?: string;
  action: string;
  targetType: string;
  targetId?: string;
  details?: string;
  createdAt: Timestamp;
}

export const FIELD_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  displayNameMax: 100,
  photoURLMax: 500,
  nriCountryMax: 60,
  emailMax: 160,
  phoneMax: 30,
  cityAbroadMax: 80,
  parentNameMax: 100,
  neighborhoodMax: 100,
  addressMax: 250,
  hospitalMax: 120,
  conditionMax: 60,
  conditionsCountMax: 10,
  requestTitleMax: 120,
  requestDescMax: 800,
  partnerNotesMax: 500,
  vitalsSummaryMax: 200,
  rxIssueCaughtMax: 240,
  summaryNotesMax: 1200,
  consultationNotesMax: 500,
} as const;

export const SUPPORTED_CITIES: { value: SupportedCity; label: string; stage: string }[] = [
  { value: 'Bengaluru', label: 'Bengaluru', stage: 'Primary Pilot & Active Care Hub' },
  { value: 'Delhi NCR', label: 'Delhi NCR', stage: 'Expansion Waitlist & Partner Network' },
  { value: 'Hyderabad', label: 'Hyderabad', stage: 'Expansion Waitlist & Partner Network' },
  { value: 'Pune', label: 'Pune', stage: 'Expansion Waitlist & Partner Network' },
];

export const PLAN_CATALOG: Record<
  PlanTier,
  {
    name: string;
    inrMonthly: number;
    usdApprox: number;
    visitsPerMonth: string;
    audience: string;
    features: string[];
  }
> = {
  essential_2499: {
    name: 'Essential Check-In',
    inrMonthly: 2499,
    usdApprox: 30,
    visitsPerMonth: '1 planned visit / month',
    audience: 'For active, independent parents',
    features: [
      '1 monthly home check-in by vetted local partner',
      'Photo-backed WhatsApp & dashboard report',
      'Prescription expiry & refill check',
      'Business-hours care desk support',
    ],
  },
  standard_3499: {
    name: 'Standard Family Care',
    inrMonthly: 3499,
    usdApprox: 40,
    visitsPerMonth: '2 planned visits / month',
    audience: 'Recommended benchmark care plan',
    features: [
      '2 monthly home visits by dedicated care partner',
      '1 doctor appointment escort or lab follow-up',
      'Partner pharmacy medicine refill coordination',
      'Photo-backed report + sibling shared dashboard',
      'Priority emergency coordination line',
    ],
  },
  comprehensive_4499: {
    name: 'Comprehensive Senior Support',
    inrMonthly: 4499,
    usdApprox: 54,
    visitsPerMonth: '4 planned visits / month',
    audience: 'For parents managing chronic conditions',
    features: [
      'Weekly home visits & vitals tracking log',
      'Up to 2 doctor escorts + post-visit clinical summary',
      'Monthly pill-box organization & pharmacy delivery',
      'Routine errands (banking, utility & documents)',
      '24x7 emergency coordination & hospital admission liaison',
    ],
  },
};

export const ADMIN_BOOTSTRAP_EMAIL = 'kaushal.0251mba753@dgu.ac.in';
