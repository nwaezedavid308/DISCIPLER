import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Check, Repeat, X } from 'lucide-react';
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
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 px-4 py-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="todo-modal-title"
    >
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2
              id="todo-modal-title"
              className="font-display text-lg font-semibold text-slate-900"
            >
              {editingTodo ? 'Edit Follow-Up Activity' : 'New Follow-Up Activity'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Type <span className="font-mono font-semibold text-slate-700">@</span> in the task title to link an existing disciple.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {validationError && (
            <div
              role="alert"
              className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
            >
              {validationError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              Activity Type
            </label>
            <div className="flex flex-wrap gap-1.5">
              {ACTIVITY_TYPES.map((type) => {
                const active = activityType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setActivityType(type)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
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
                placeholder="Specify activity type (e.g., Coffee meetup, Hospital visit)"
                className="mt-2.5 w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            )}
          </div>

          <div className="relative">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Activity Title <span className="text-red-600">*</span>
            </label>
            <input
              ref={titleInputRef}
              type="text"
              required
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g., Call @David Okafor at 6:00 PM"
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
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Linked Disciple
            </label>
            <select
              value={discipleId || ''}
              onChange={(e) => setDiscipleId(e.target.value || null)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              <option value="">No specific person linked</option>
              {activeDisciples.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.firstName} {d.lastName} ({d.priority} · {d.status})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Due Date <span className="text-red-600">*</span>
              </label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Time <span className="text-slate-400">(optional)</span>
              </label>
              <input
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-2">
              <Repeat className="w-3.5 h-3.5 text-slate-500" />
              Recurrence
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'once', label: 'One-time' },
                  { id: 'daily', label: 'Daily' },
                  { id: 'weekly', label: 'Weekly' },
                  { id: 'custom', label: 'Every X days' },
                ] as const
              ).map((opt) => {
                const active = frequency === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFrequency(opt.id)}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border flex items-center justify-between transition-colors ${
                      active
                        ? 'border-slate-900 bg-slate-50 text-slate-900 ring-1 ring-slate-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="whitespace-nowrap">{opt.label}</span>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {frequency === 'custom' && (
              <div className="mt-2.5 flex items-center gap-2 text-sm text-slate-700">
                <span>Repeat every</span>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={intervalDays}
                  onChange={(e) => setIntervalDays(Math.max(1, Number(e.target.value) || 1))}
                  className="w-20 px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                <span>day(s)</span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Follow-Up Notes <span className="text-slate-400">(optional)</span>
            </label>
            <textarea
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
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1E3A5F] focus:ring-slate-900"
              />
              <div className="flex-1">
                <span className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
                  <Calendar className="w-4 h-4 text-slate-600" />
                  {editingTodo?.googleCalendarEventId
                    ? 'Update linked Google Calendar reminder'
                    : 'Create reminder in Google Calendar'}
                </span>
                <p className="text-xs text-slate-500 mt-0.5">
                  You will be asked to confirm before creating or updating the Google Calendar event.
                </p>
              </div>
            </label>

            {syncToCalendar && (
              <div className="pl-7 flex items-center gap-3">
                <label className="text-xs font-medium text-slate-700 whitespace-nowrap">
                  Notify before:
                </label>
                <select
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

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {editingTodo ? 'Save Activity' : 'Add Follow-Up'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
