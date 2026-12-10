import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Check, Repeat, X } from 'lucide-react';
import { useDialogFocus } from './useDialogFocus';
import {
  ACTIVITY_TYPES,
  ActivityType,
  Disciple,
  FollowUpTodo,
  PRIORITY_CONFIG,
  RecurrenceFrequency,
  RecurrenceRule,
} from '../types/discipler';
import { getTodayDateStr } from '../utils/dateUtils';

export interface TodoFormSubmitPayload {
  discipleId: string | null;
  activityType: ActivityType;
  customActivityLabel?: string;
  title: string;
  notes?: string;
  dueDate: string;
  dueTime?: string;
  recurrence: RecurrenceRule;
  syncToCalendar: boolean;
  reminderMinutes: number;
}

interface TodoModalProps {
  open: boolean;
  editingTodo: FollowUpTodo | null;
  defaultDate?: string;
  defaultDiscipleId?: string | null;
  disciples: Disciple[];
  hasGoogleToken: boolean;
  onClose: () => void;
  onSubmit: (payload: TodoFormSubmitPayload) => void;
}

export const TodoModal: React.FC<TodoModalProps> = ({
  open,
  editingTodo,
  defaultDate,
  defaultDiscipleId,
  disciples,
  hasGoogleToken,
  onClose,
  onSubmit,
}) => {
  const activeDisciples = useMemo(
    () => disciples.filter((d) => !d.archived),
    [disciples]
  );

  const [activityType, setActivityType] = useState<ActivityType>('Call');
  const [customActivityLabel, setCustomActivityLabel] = useState('');
  const [title, setTitle] = useState('');
  const [discipleId, setDiscipleId] = useState<string | null>(null);
  const [dueDate, setDueDate] = useState(getTodayDateStr());
  const [dueTime, setDueTime] = useState('18:00');
  const [frequency, setFrequency] = useState<RecurrenceFrequency>('once');
  const [intervalDays, setIntervalDays] = useState<number>(3);
  const [notes, setNotes] = useState('');
  const [syncToCalendar, setSyncToCalendar] = useState(false);
  const [reminderMinutes, setReminderMinutes] = useState<number>(30);
  const [validationError, setValidationError] = useState<string | null>(null);

  // @mention autocomplete state
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionStartIndex, setMentionStartIndex] = useState<number>(-1);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setValidationError(null);
    setMentionQuery(null);

    if (editingTodo) {
      setActivityType(editingTodo.activityType);
      setCustomActivityLabel(editingTodo.customActivityLabel || '');
      setTitle(editingTodo.title);
      setDiscipleId(editingTodo.discipleId);
      setDueDate(editingTodo.dueDate);
      setDueTime(editingTodo.dueTime || '');
      setFrequency(editingTodo.recurrence.frequency);
      setIntervalDays(editingTodo.recurrence.intervalDays || 3);
      setNotes(editingTodo.notes || '');
      setSyncToCalendar(Boolean(editingTodo.googleCalendarEventId));
      setReminderMinutes(editingTodo.reminderMinutes ?? 30);
    } else {
      const preselected = defaultDiscipleId
        ? disciples.find((d) => d.id === defaultDiscipleId)
        : null;
      setActivityType('Call');
      setCustomActivityLabel('');
      setDiscipleId(defaultDiscipleId || null);
      setTitle(
        preselected ? `Call @${preselected.firstName} ${preselected.lastName}` : ''
      );
      setDueDate(defaultDate || getTodayDateStr());
      setDueTime('18:00');
      setFrequency('once');
      setIntervalDays(3);
      setNotes('');
      setSyncToCalendar(hasGoogleToken);
      setReminderMinutes(30);
    }
  }, [open, editingTodo, defaultDate, defaultDiscipleId, disciples, hasGoogleToken]);

  const mentionSuggestions = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = mentionQuery.toLowerCase();
    return activeDisciples
      .filter((d) => {
        const full = `${d.firstName} ${d.lastName}`.toLowerCase();
        return full.includes(q);
      })
      .slice(0, 6);
  }, [mentionQuery, activeDisciples]);

  const dialogRef = useDialogFocus(open, onClose);
  if (!open) return null;

  const handleTitleChange = (val: string) => {
    setTitle(val);
    const cursorPos = titleInputRef.current?.selectionStart ?? val.length;
    const textUpToCursor = val.slice(0, cursorPos);
    const atIdx = textUpToCursor.lastIndexOf('@');

    if (atIdx >= 0 && (atIdx === 0 || /\s/.test(textUpToCursor[atIdx - 1]))) {
      const afterAt = textUpToCursor.slice(atIdx + 1);
      if (!afterAt.includes('\n')) {
        setMentionQuery(afterAt);
        setMentionStartIndex(atIdx);
        return;
      }
    }
    setMentionQuery(null);
    setMentionStartIndex(-1);
  };

  const handleSelectMention = (d: Disciple) => {
    const fullName = `@${d.firstName} ${d.lastName}`;
    const cursorPos = titleInputRef.current?.selectionStart ?? title.length;
    const before = title.slice(0, mentionStartIndex);
    const after = title.slice(cursorPos);
    const nextTitle = `${before}${fullName}${after.startsWith(' ') ? '' : ' '}${after}`;
    setTitle(nextTitle);
    setDiscipleId(d.id);
    setMentionQuery(null);
    setMentionStartIndex(-1);
    setTimeout(() => {
      titleInputRef.current?.focus();
    }, 0);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setValidationError('Please enter a description for this follow-up activity.');
      return;
    }
    if (activityType === 'Other' && !customActivityLabel.trim()) {
      setValidationError('Please specify the custom activity type.');
      return;
    }
    if (!dueDate) {
      setValidationError('Please choose a due date.');
      return;
    }

    const computedInterval =
      frequency === 'daily'
        ? 1
        : frequency === 'weekly'
          ? 7
          : frequency === 'custom'
            ? Math.max(1, Number(intervalDays) || 1)
            : 1;

    onSubmit({
      discipleId,
      activityType,
      customActivityLabel:
        activityType === 'Other' ? customActivityLabel.trim() : undefined,
      title: title.trim(),
      notes: notes.trim() || undefined,
      dueDate,
      dueTime: dueTime || undefined,
      recurrence: {
        frequency,
        intervalDays: computedInterval,
      },
      syncToCalendar,
      reminderMinutes,
    });
  };

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-40 flex items-center justify-center brand-scrim px-4 py-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="todo-modal-title"
    >
      <div className="brand-dialog w-full max-w-2xl overflow-hidden my-auto">
        <div className="schedule-hero flex items-start justify-between gap-3 px-5 sm:px-7 py-5">
          <div>
            <h2
              id="todo-modal-title"
              className="font-display text-2xl font-bold tracking-tight text-slate-900"
            >
              {editingTodo ? 'Edit follow-up' : 'Schedule a follow-up'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose the next step and when you want to take it.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="icon-action"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="schedule-body px-5 sm:px-7 py-5 space-y-5">
          {validationError && (
            <div
              role="alert"
              className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
            >
              {validationError}
            </div>
          )}

          <fieldset>
            <legend className="block text-slate-700 mb-2">Activity</legend>
            <div className="flex flex-wrap gap-1.5">
              {ACTIVITY_TYPES.map((type) => {
                const active = activityType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setActivityType(type)}
                    aria-pressed={active}
                    className="segment-choice px-3 text-sm font-medium whitespace-nowrap"
                  >
                    {type}
                  </button>
                );
              })}
            </div>
            {activityType === 'Other' && (
              <input
                type="text"
                value={customActivityLabel}
                onChange={(e) => setCustomActivityLabel(e.target.value)}
                name="customActivity"
                aria-label="Custom activity"
                placeholder="Coffee meetup…"
                className="mt-2.5 w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            )}
          </fieldset>

          <div className="relative">
            <label htmlFor="todo-title" className="block text-xs font-medium text-slate-700 mb-1.5">
              Title <span className="text-red-600">*</span>
            </label>
            <input id="todo-title" name="title"
              ref={titleInputRef}
              data-initial-focus
              autoComplete="off"
              type="text"
              required
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="Call @David Okafor…"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />

            {mentionQuery !== null && mentionSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 mt-1 z-20 bg-white border border-slate-200 rounded-lg shadow-md divide-y divide-slate-100 max-h-48 overflow-y-auto">
                {mentionSuggestions.map((d) => {
                  const p = PRIORITY_CONFIG[d.priority];
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => handleSelectMention(d)}
                      className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center justify-between gap-3 transition-colors"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2 h-2 rounded-sm shrink-0"
                          style={{ backgroundColor: p.hex }}
                        />
                        <span className="text-sm font-medium text-slate-900 truncate">
                          {d.firstName} {d.lastName}
                        </span>
                      </span>
                      <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                        {d.priority} · {d.status}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="todo-person" className="block text-xs font-medium text-slate-700 mb-1.5">
              Person
            </label>
            <select id="todo-person" name="person"
              value={discipleId || ''}
              onChange={(e) => setDiscipleId(e.target.value || null)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              <option value="">No person selected</option>
              {activeDisciples.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.firstName} {d.lastName} ({d.priority} · {d.status})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="todo-date" className="block text-xs font-medium text-slate-700 mb-1.5">
                Date <span className="text-red-600">*</span>
              </label>
              <input id="todo-date" name="date"
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label htmlFor="todo-time" className="block text-xs font-medium text-slate-700 mb-1.5">
                Time <span className="text-slate-400">(optional)</span>
              </label>
              <input id="todo-time" name="time"
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <fieldset className="p-4 rounded-2xl border border-slate-200 bg-slate-50">
            <legend className="px-1.5 flex items-center gap-1.5 text-slate-700">
              <Repeat className="w-4 h-4" aria-hidden="true" /> Repeat
            </legend>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'once', label: 'One-time' },
                  { id: 'daily', label: 'Daily' },
                  { id: 'weekly', label: 'Weekly' },
                  { id: 'custom', label: 'Custom' },
                ] as const
              ).map((opt) => {
                const active = frequency === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFrequency(opt.id)}
                    aria-pressed={active}
                    className="segment-choice px-3 text-sm font-medium flex items-center justify-between gap-1"
                  >
                    <span className="whitespace-nowrap">{opt.label}</span>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {frequency === 'custom' && (
              <div className="mt-2.5 flex items-center gap-2 text-sm text-slate-700">
                <label htmlFor="todo-repeat-days">Repeat every</label>
                <input
                  id="todo-repeat-days" name="repeatDays"
                  type="number"
                  min={1}
                  max={365}
                  value={intervalDays}
                  onChange={(e) => setIntervalDays(Math.max(1, Number(e.target.value) || 1))}
                  className="w-20 px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                <span>{intervalDays === 1 ? 'day' : 'days'}</span>
              </div>
            )}
          </fieldset>

          <div>
            <label htmlFor="todo-notes" className="block text-xs font-medium text-slate-700 mb-1.5">
              Notes <span className="text-slate-400">(optional)</span>
            </label>
            <textarea id="todo-notes" name="notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Scripture to read, prayer points, or key topics for this follow-up..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={syncToCalendar}
                onChange={(e) => setSyncToCalendar(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[var(--brand-link)] focus:ring-slate-900"
              />
              <div className="flex-1">
                <span className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
                  <Calendar className="w-4 h-4 text-slate-600" />
                  {editingTodo?.googleCalendarEventId
                    ? 'Update linked Google Calendar reminder'
                    : 'Create reminder in Google Calendar'}
                </span>
                <p className="text-xs text-slate-500 mt-0.5">
                  You’ll confirm the event before it is added to Google Calendar.
                </p>
              </div>
            </label>

            {syncToCalendar && (
              <div className="pl-7 flex items-center gap-3">
                <label htmlFor="todo-reminder" className="text-slate-700">Notify before</label>
                <select id="todo-reminder" name="reminderMinutes"
                  value={reminderMinutes}
                  onChange={(e) => setReminderMinutes(Number(e.target.value))}
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  <option value={10}>10 minutes before</option>
                  <option value={30}>30 minutes before</option>
                  <option value={60}>1 hour before</option>
                  <option value={1440}>1 day before</option>
                </select>
              </div>
            )}
          </div>

          </div>
          <div className="schedule-actions flex items-center justify-end gap-3 px-5 sm:px-7 py-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="brand-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="brand-action"
            >
              {editingTodo ? 'Save changes' : 'Schedule follow-up'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
