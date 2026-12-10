import { RecurrenceRule } from '../types/discipler';

export function getTodayDateStr(): string {
  const now = new Date();
  return toLocalDateStr(now);
}

export function toLocalDateStr(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + days);
  return toLocalDateStr(d);
}

export function diffDays(fromDateStr: string, toDateStr: string): number {
  const a = parseLocalDate(fromDateStr).getTime();
  const b = parseLocalDate(toDateStr).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function formatReadableDate(dateStr: string): string {
  if (!dateStr) return '—';
  const today = getTodayDateStr();
  if (dateStr === today) return 'Today';
  if (dateStr === addDaysToDateStr(today, 1)) return 'Tomorrow';
  if (dateStr === addDaysToDateStr(today, -1)) return 'Yesterday';
  const d = parseLocalDate(dateStr);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

export function formatFullDate(dateStr: string): string {
  if (!dateStr) return '—';
  const d = parseLocalDate(dateStr);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTime12h(time24?: string): string {
  if (!time24) return '';
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return time24;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatRecurrenceLabel(rule: RecurrenceRule): string {
  if (rule.frequency === 'once') return 'One-time';
  if (rule.frequency === 'daily') return 'Daily';
  if (rule.frequency === 'weekly') return 'Weekly';
  return `Every ${rule.intervalDays} day${rule.intervalDays === 1 ? '' : 's'}`;
}

export function computeNextDueDate(dueDate: string, rule: RecurrenceRule): string {
  const interval =
    rule.frequency === 'daily'
      ? 1
      : rule.frequency === 'weekly'
        ? 7
        : Math.max(1, rule.intervalDays || 1);
  const today = getTodayDateStr();
  const base = dueDate < today ? today : dueDate;
  return addDaysToDateStr(base, interval);
}

export function getMonthGridDays(year: number, monthIndex: number): { dateStr: string; inCurrentMonth: boolean }[] {
  const firstDayOfMonth = new Date(year, monthIndex, 1);
  const startWeekday = firstDayOfMonth.getDay(); // 0 (Sun) - 6 (Sat)
  const startDate = new Date(year, monthIndex, 1 - startWeekday);

  const cells: { dateStr: string; inCurrentMonth: boolean }[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(startDate);
    d.setDate(startDate.getDate() + i);
    cells.push({
      dateStr: toLocalDateStr(d),
      inCurrentMonth: d.getMonth() === monthIndex,
    });
  }
  return cells;
}
