import { Disciple, Encounter, FollowUpTodo } from '../types/discipler';
import { addDaysToDateStr, getTodayDateStr } from './dateUtils';

export interface DisciplerStoreData {
  disciples: Disciple[];
  encounters: Encounter[];
  todos: FollowUpTodo[];
}

const STORAGE_PREFIX = 'discipler_workspace_v1_';

export function loadUserWorkspace(uid: string): DisciplerStoreData {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${uid}`);
    if (!raw) {
      return { disciples: [], encounters: [], todos: [] };
    }
    const parsed = JSON.parse(raw);
    return {
      disciples: Array.isArray(parsed.disciples) ? parsed.disciples : [],
      encounters: Array.isArray(parsed.encounters) ? parsed.encounters : [],
      todos: Array.isArray(parsed.todos) ? parsed.todos : [],
    };
  } catch {
    return { disciples: [], encounters: [], todos: [] };
  }
}

export function saveUserWorkspace(uid: string, data: DisciplerStoreData): void {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${uid}`, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to persist workspace data:', err);
  }
}

export function getDiscipleLastInteraction(
  discipleId: string,
  encounters: Encounter[],
  todos: FollowUpTodo[]
): string | null {
  const completedTodoDates = todos
    .filter((t) => t.discipleId === discipleId && t.completed && t.completedAt)
    .map((t) => t.completedAt!.slice(0, 10));

  const encounterDates = encounters
    .filter((e) => e.discipleId === discipleId)
    .map((e) => e.date);

  const allDates = [...completedTodoDates, ...encounterDates].filter(Boolean).sort();
  return allDates.length > 0 ? allDates[allDates.length - 1] : null;
}

export function findPotentialDuplicates(
  disciples: Disciple[],
  candidate: {
    firstName: string;
    lastName: string;
    email?: string;
    phone?: string;
    excludeId?: string;
  }
): Disciple[] {
  const fn = candidate.firstName.trim().toLowerCase();
  const ln = candidate.lastName.trim().toLowerCase();
  const email = candidate.email?.trim().toLowerCase();
  const phone = candidate.phone?.replace(/\D/g, '');

  if (!fn && !ln && !email && !phone) return [];

  return disciples.filter((d) => {
    if (candidate.excludeId && d.id === candidate.excludeId) return false;
    const sameName =
      fn.length > 0 &&
      ln.length > 0 &&
      d.firstName.trim().toLowerCase() === fn &&
      d.lastName.trim().toLowerCase() === ln;
    const sameEmail =
      Boolean(email) && Boolean(d.email) && d.email!.trim().toLowerCase() === email;
    const samePhone =
      Boolean(phone && phone.length >= 7) &&
      Boolean(d.phone) &&
      d.phone!.replace(/\D/g, '') === phone;

    return sameName || sameEmail || samePhone;
  });
}

export function createSampleWorkspaceData(): DisciplerStoreData {
  const today = getTodayDateStr();
  const yesterday = addDaysToDateStr(today, -1);
  const threeDaysAgo = addDaysToDateStr(today, -3);
  const weekAgo = addDaysToDateStr(today, -7);
  const tomorrow = addDaysToDateStr(today, 1);
  const nowIso = new Date().toISOString();

  const d1 = 'sample-disciple-1';
  const d2 = 'sample-disciple-2';
  const d3 = 'sample-disciple-3';
  const d4 = 'sample-disciple-4';

  return {
    disciples: [
      {
        id: d1,
        firstName: 'David',
        lastName: 'Okafor',
        priority: 'Red',
        status: 'Saved',
        evangelismDate: threeDaysAgo,
        phone: '+1 (555) 234-8910',
        email: 'david.okafor@example.com',
        location: 'Oakridge Campus Quad',
        additionalInfo: 'Engineering student; asked thoughtful questions about assurance of salvation.',
        archived: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: d2,
        firstName: 'Hannah',
        lastName: 'Mendoza',
        priority: 'Orange',
        status: 'Unbeliever',
        evangelismDate: yesterday,
        phone: '+1 (555) 481-3029',
        location: 'Central Bus Terminal',
        additionalInfo: 'Works morning shifts at the clinic. Open to reading the Gospel of John.',
        archived: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: d3,
        firstName: 'Samuel',
        lastName: 'Mensah',
        priority: 'Green',
        status: 'Spirit-Filled',
        evangelismDate: weekAgo,
        email: 'samuel.mensah@example.com',
        location: 'Westside Neighborhood',
        additionalInfo: 'Attending Wednesday Bible study consistently.',
        archived: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: d4,
        firstName: 'Claire',
        lastName: 'Bennett',
        priority: 'Yellow',
        status: 'Non-believer',
        evangelismDate: weekAgo,
        phone: '+1 (555) 790-1142',
        location: 'Riverside Coffee Row',
        additionalInfo: 'Going through a family transition; appreciated prayer.',
        archived: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ],
    encounters: [
      {
        id: 'sample-enc-1',
        discipleId: d1,
        date: threeDaysAgo,
        type: 'Evangelism',
        notes: 'Shared Romans 8 and John 3:16 near the campus library. Prayed together to receive Christ and exchanged numbers.',
        createdAt: nowIso,
      },
      {
        id: 'sample-enc-2',
        discipleId: d2,
        date: yesterday,
        type: 'Evangelism',
        notes: 'Spoke for 15 minutes while waiting for the bus. Discussed peace in difficult seasons; agreed to meet for a Gospel of John study.',
        createdAt: nowIso,
      },
      {
        id: 'sample-enc-3',
        discipleId: d3,
        date: weekAgo,
        type: 'Bible study',
        notes: 'Reviewed Ephesians 2 together. Samuel is eager to start joining weekend outreach.',
        createdAt: nowIso,
      },
      {
        id: 'sample-enc-4',
        discipleId: d4,
        date: weekAgo,
        type: 'Personal conversation',
        notes: 'Listened to her story and prayed for her mother’s recovery.',
        createdAt: nowIso,
      },
    ],
    todos: [
      {
        id: 'sample-todo-1',
        discipleId: d1,
        activityType: 'Call',
        title: 'Call @David Okafor to check in on his first week',
        notes: 'Walk through John 1–3 and invite him to Sunday fellowship.',
        dueDate: yesterday,
        dueTime: '18:00',
        recurrence: { frequency: 'daily', intervalDays: 1 },
        completed: false,
        reminderMinutes: 30,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'sample-todo-2',
        discipleId: d2,
        activityType: 'Send material',
        title: 'Send Gospel of John reading plan to @Hannah Mendoza',
        dueDate: today,
        dueTime: '12:30',
        recurrence: { frequency: 'once', intervalDays: 1 },
        completed: false,
        reminderMinutes: 30,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'sample-todo-3',
        discipleId: d4,
        activityType: 'Pray for',
        title: 'Pray for @Claire Bennett and her mother',
        dueDate: today,
        dueTime: '20:00',
        recurrence: { frequency: 'custom', intervalDays: 3 },
        completed: false,
        reminderMinutes: 15,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'sample-todo-4',
        discipleId: d3,
        activityType: 'Invite',
        title: 'Invite @Samuel Mensah to Saturday evangelism outing',
        dueDate: tomorrow,
        dueTime: '09:00',
        recurrence: { frequency: 'weekly', intervalDays: 7 },
        completed: false,
        reminderMinutes: 60,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ],
  };
}
