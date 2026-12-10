import {
  FollowUpTodo,
  GoogleCalendarEventItem,
  GoogleContactItem,
} from '../types/discipler';
import { addDaysToDateStr } from '../utils/dateUtils';

const CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3';
const PEOPLE_API_BASE = 'https://people.googleapis.com/v1';

interface PeopleApiPerson {
  resourceName?: string;
  names?: Array<{
    givenName?: string;
    familyName?: string;
    displayName?: string;
  }>;
  emailAddresses?: Array<{ value?: string }>;
  phoneNumbers?: Array<{ value?: string }>;
  addresses?: Array<{ formattedValue?: string }>;
}

function mapPersonToContact(person: PeopleApiPerson): GoogleContactItem | null {
  const nameObj = person.names?.[0];
  const email = person.emailAddresses?.[0]?.value;
  const phone = person.phoneNumbers?.[0]?.value;
  const address = person.addresses?.[0]?.formattedValue;
  const displayName =
    nameObj?.displayName ||
    [nameObj?.givenName, nameObj?.familyName].filter(Boolean).join(' ') ||
    email ||
    phone ||
    '';

  if (!displayName) return null;

  const parts = displayName.trim().split(/\s+/);
  const firstName = nameObj?.givenName || parts[0] || '';
  const lastName = nameObj?.familyName || parts.slice(1).join(' ') || '';

  return {
    resourceName: person.resourceName || displayName,
    firstName,
    lastName,
    displayName,
    email,
    phone,
    address,
  };
}

export async function fetchGoogleContacts(
  accessToken: string,
  searchQuery?: string
): Promise<GoogleContactItem[]> {
  const personFields = 'names,emailAddresses,phoneNumbers,addresses';
  let url = `${PEOPLE_API_BASE}/people/me/connections?personFields=${personFields}&pageSize=100&sortOrder=FIRST_NAME_ASCENDING`;

  if (searchQuery && searchQuery.trim().length > 0) {
    url = `${PEOPLE_API_BASE}/people:searchContacts?query=${encodeURIComponent(
      searchQuery.trim()
    )}&readMask=${personFields}&pageSize=30`;
  }

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Contacts error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const rawList: PeopleApiPerson[] = searchQuery?.trim()
    ? (data.results || []).map((r: { person: PeopleApiPerson }) => r.person).filter(Boolean)
    : data.connections || [];

  return rawList
    .map(mapPersonToContact)
    .filter((item): item is GoogleContactItem => item !== null);
}

export async function listCalendarEvents(
  accessToken: string,
  startDateStr: string,
  endDateStr: string
): Promise<GoogleCalendarEventItem[]> {
  const timeMin = new Date(`${startDateStr}T00:00:00`).toISOString();
  const timeMax = new Date(`${endDateStr}T23:59:59`).toISOString();
  const params = new URLSearchParams({
    timeMin,
    timeMax,
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '250',
  });

  const res = await fetch(
    `${CALENDAR_API_BASE}/calendars/primary/events?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Calendar error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const items = data.items || [];
  return items.map((ev: any) => {
    const isAllDay = Boolean(ev.start?.date && !ev.start?.dateTime);
    return {
      id: ev.id,
      summary: ev.summary || '(Untitled Event)',
      description: ev.description,
      start: ev.start?.dateTime || ev.start?.date || '',
      end: ev.end?.dateTime || ev.end?.date || '',
      isAllDay,
      htmlLink: ev.htmlLink,
    };
  });
}

function buildCalendarEventPayload(
  todo: Pick<
    FollowUpTodo,
    'title' | 'notes' | 'dueDate' | 'dueTime' | 'recurrence' | 'reminderMinutes' | 'activityType' | 'customActivityLabel'
  >,
  discipleName?: string
) {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const activityLabel =
    todo.activityType === 'Other' && todo.customActivityLabel
      ? todo.customActivityLabel
      : todo.activityType;

  const summary = discipleName
    ? `[Discipler · ${activityLabel}] ${todo.title}`
    : `[Discipler · ${activityLabel}] ${todo.title}`;

  const descriptionParts = [
    discipleName ? `Disciple: ${discipleName}` : null,
    `Activity Type: ${activityLabel}`,
    todo.notes ? `Notes: ${todo.notes}` : null,
    'Managed via Discipler follow-up workspace.',
  ].filter(Boolean);

  let start: { date?: string; dateTime?: string; timeZone?: string };
  let end: { date?: string; dateTime?: string; timeZone?: string };

  if (todo.dueTime) {
    const startDt = new Date(`${todo.dueDate}T${todo.dueTime}:00`);
    const endDt = new Date(startDt.getTime() + 30 * 60 * 1000);
    start = { dateTime: startDt.toISOString(), timeZone };
    end = { dateTime: endDt.toISOString(), timeZone };
  } else {
    start = { date: todo.dueDate };
    end = { date: addDaysToDateStr(todo.dueDate, 1) };
  }

  const recurrence: string[] | undefined =
    todo.recurrence.frequency === 'once'
      ? undefined
      : todo.recurrence.frequency === 'daily'
        ? ['RRULE:FREQ=DAILY']
        : todo.recurrence.frequency === 'weekly'
          ? ['RRULE:FREQ=WEEKLY']
          : [`RRULE:FREQ=DAILY;INTERVAL=${Math.max(1, todo.recurrence.intervalDays)}`];

  const reminderMinutes = todo.reminderMinutes ?? 30;

  return {
    summary,
    description: descriptionParts.join('\n'),
    start,
    end,
    ...(recurrence ? { recurrence } : {}),
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'popup', minutes: reminderMinutes },
        { method: 'email', minutes: reminderMinutes },
      ],
    },
  };
}

export async function createCalendarEvent(
  accessToken: string,
  todo: Pick<
    FollowUpTodo,
    'title' | 'notes' | 'dueDate' | 'dueTime' | 'recurrence' | 'reminderMinutes' | 'activityType' | 'customActivityLabel'
  >,
  discipleName?: string
): Promise<{ id: string; htmlLink?: string }> {
  const payload = buildCalendarEventPayload(todo, discipleName);
  const res = await fetch(`${CALENDAR_API_BASE}/calendars/primary/events`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Could not create Google Calendar event (${res.status}): ${errText}`);
  }

  const data = await res.json();
  return { id: data.id, htmlLink: data.htmlLink };
}

export async function updateCalendarEvent(
  accessToken: string,
  eventId: string,
  todo: Pick<
    FollowUpTodo,
    'title' | 'notes' | 'dueDate' | 'dueTime' | 'recurrence' | 'reminderMinutes' | 'activityType' | 'customActivityLabel'
  >,
  discipleName?: string
): Promise<void> {
  const payload = buildCalendarEventPayload(todo, discipleName);
  const res = await fetch(
    `${CALENDAR_API_BASE}/calendars/primary/events/${encodeURIComponent(eventId)}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Could not update Google Calendar event (${res.status}): ${errText}`);
  }
}

export async function deleteCalendarEvent(
  accessToken: string,
  eventId: string
): Promise<void> {
  const res = await fetch(
    `${CALENDAR_API_BASE}/calendars/primary/events/${encodeURIComponent(eventId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!res.ok && res.status !== 404 && res.status !== 410) {
    const errText = await res.text();
    throw new Error(`Could not delete Google Calendar event (${res.status}): ${errText}`);
  }
}
