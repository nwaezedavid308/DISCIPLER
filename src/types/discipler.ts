export type PriorityLevel = 'Red' | 'Orange' | 'Yellow' | 'Blue' | 'Green';

export type DiscipleStatus = 'Unbeliever' | 'Non-believer' | 'Saved' | 'Spirit-Filled';

export type ActivityType =
  | 'Call'
  | 'Visit'
  | 'Pray for'
  | 'Message'
  | 'Teach'
  | 'Invite'
  | 'Send material'
  | 'Other';

export type EncounterType =
  | 'Evangelism'
  | 'Phone call'
  | 'Visit'
  | 'Church service'
  | 'Bible study'
  | 'Personal conversation'
  | 'Other';

export type RecurrenceFrequency = 'once' | 'daily' | 'weekly' | 'custom';

export interface RecurrenceRule {
  frequency: RecurrenceFrequency;
  intervalDays: number; // 1 for daily, 7 for weekly, N for custom
}

export interface Disciple {
  id: string;
  firstName: string;
  lastName: string;
  priority: PriorityLevel;
  status: DiscipleStatus;
  evangelismDate: string; // YYYY-MM-DD
  phone?: string;
  email?: string;
  location?: string;
  additionalInfo?: string;
  archived: boolean;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export interface Encounter {
  id: string;
  discipleId: string;
  date: string; // YYYY-MM-DD
  type: EncounterType;
  notes: string;
  createdAt: string; // ISO
}

export interface FollowUpTodo {
  id: string;
  discipleId: string | null; // Linked via @mention or selector
  activityType: ActivityType;
  customActivityLabel?: string;
  title: string; // e.g., "Call @John about Sunday service"
  notes?: string;
  dueDate: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm (24h)
  recurrence: RecurrenceRule;
  completed: boolean;
  completedAt?: string; // ISO
  googleCalendarEventId?: string;
  reminderMinutes?: number;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export interface GoogleContactItem {
  resourceName: string;
  firstName: string;
  lastName: string;
  displayName: string;
  email?: string;
  phone?: string;
  address?: string;
}

export interface GoogleCalendarEventItem {
  id: string;
  summary: string;
  description?: string;
  start: string; // ISO or YYYY-MM-DD
  end: string;
  isAllDay: boolean;
  htmlLink?: string;
}

export const PRIORITY_CONFIG: Record<
  PriorityLevel,
  {
    label: string;
    description: string;
    hex: string;
    bgTint: string;
    textClass: string;
    rank: number;
  }
> = {
  Red: {
    label: 'Urgent',
    description: 'Immediate follow-up needed',
    hex: '#DC2626',
    bgTint: 'rgba(220, 38, 38, 0.08)',
    textClass: 'text-red-700',
    rank: 1,
  },
  Orange: {
    label: 'High',
    description: 'High priority attention',
    hex: '#EA580C',
    bgTint: 'rgba(234, 88, 12, 0.08)',
    textClass: 'text-orange-700',
    rank: 2,
  },
  Yellow: {
    label: 'Medium',
    description: 'Steady intentional follow-up',
    hex: '#CA8A04',
    bgTint: 'rgba(202, 138, 4, 0.09)',
    textClass: 'text-amber-700',
    rank: 3,
  },
  Blue: {
    label: 'Default',
    description: 'Standard follow-up cadence',
    hex: '#2563EB',
    bgTint: 'rgba(37, 99, 235, 0.08)',
    textClass: 'text-blue-700',
    rank: 4,
  },
  Green: {
    label: 'Stable',
    description: 'Established disciple, regular check-ins',
    hex: '#16A34A',
    bgTint: 'rgba(22, 163, 74, 0.08)',
    textClass: 'text-emerald-700',
    rank: 5,
  },
};

export const STATUS_CONFIG: Record<
  DiscipleStatus,
  {
    label: DiscipleStatus;
    hex: string;
    description: string;
  }
> = {
  Unbeliever: {
    label: 'Unbeliever',
    hex: '#E6120E',
    description: 'Open to conversation; has not yet believed',
  },
  'Non-believer': {
    label: 'Non-believer',
    hex: '#F48C2C',
    description: 'Not currently practicing or uncommitted',
  },
  Saved: {
    label: 'Saved',
    hex: '#168B90',
    description: 'New believer needing foundational discipleship',
  },
  'Spirit-Filled': {
    label: 'Spirit-Filled',
    hex: '#23A85C',
    description: 'Growing believer walking in maturity',
  },
};

export const ACTIVITY_TYPES: ActivityType[] = [
  'Call',
  'Visit',
  'Pray for',
  'Message',
  'Teach',
  'Invite',
  'Send material',
  'Other',
];

export const ENCOUNTER_TYPES: EncounterType[] = [
  'Evangelism',
  'Phone call',
  'Visit',
  'Church service',
  'Bible study',
  'Personal conversation',
  'Other',
];

export const PRIORITY_ORDER: PriorityLevel[] = ['Red', 'Orange', 'Yellow', 'Blue', 'Green'];
export const STATUS_ORDER: DiscipleStatus[] = [
  'Unbeliever',
  'Non-believer',
  'Saved',
  'Spirit-Filled',
];
