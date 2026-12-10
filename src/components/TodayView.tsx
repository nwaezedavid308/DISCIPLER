import React, { useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Circle,
  Edit2,
  Plus,
  Repeat,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  ACTIVITY_TYPES,
  ActivityType,
  Disciple,
  FollowUpTodo,
  PRIORITY_CONFIG,
} from '../types/discipler';
import {
  addDaysToDateStr,
  diffDays,
  formatReadableDate,
  formatRecurrenceLabel,
  formatTime12h,
  getTodayDateStr,
} from '../utils/dateUtils';
import { TodoFormSubmitPayload } from './TodoModal';

interface TodayViewProps {
  disciples: Disciple[];
  todos: FollowUpTodo[];
  hasGoogleToken: boolean;
  onOpenNewDisciple: () => void;
  onOpenNewTodo: () => void;
  onQuickCreateTodo: (payload: TodoFormSubmitPayload) => void;
  onToggleTodo: (todo: FollowUpTodo) => void;
  onEditTodo: (todo: FollowUpTodo) => void;
  onDeleteTodo: (todo: FollowUpTodo) => void;
  onSyncTodoToCalendar: (todo: FollowUpTodo) => void;
  onOpenDiscipleProfile: (discipleId: string) => void;
  onLoadSampleData: () => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  disciples,
  todos,
  hasGoogleToken,
  onOpenNewDisciple,
  onOpenNewTodo,
  onQuickCreateTodo,
  onToggleTodo,
  onEditTodo,
  onDeleteTodo,
  onSyncTodoToCalendar,
  onOpenDiscipleProfile,
  onLoadSampleData,
}) => {
  const today = getTodayDateStr();
  const weekAgo = addDaysToDateStr(today, -6);

  // Quick-add bar state with @mention
  const [quickActivityType, setQuickActivityType] = useState<ActivityType>('Call');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickDiscipleId, setQuickDiscipleId] = useState<string | null>(null);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionStartIndex, setMentionStartIndex] = useState<number>(-1);
  const quickInputRef = useRef<HTMLInputElement | null>(null);

  const discipleMap = useMemo(() => {
    const map = new Map<string, Disciple>();
    disciples.forEach((d) => map.set(d.id, d));
    return map;
  }, [disciples]);

  const activeDisciples = useMemo(
    () => disciples.filter((d) => !d.archived),
    [disciples]
  );

  const sortByPriorityAndTime = (list: FollowUpTodo[]) => {
    return [...list].sort((a, b) => {
      const da = a.discipleId ? discipleMap.get(a.discipleId) : undefined;
      const db = b.discipleId ? discipleMap.get(b.discipleId) : undefined;
      const rankA = da ? PRIORITY_CONFIG[da.priority].rank : 99;
      const rankB = db ? PRIORITY_CONFIG[db.priority].rank : 99;
      if (rankA !== rankB) return rankA - rankB;
      if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      return (a.dueTime || '99:99').localeCompare(b.dueTime || '99:99');
    });
  };

  const overdueTodos = useMemo(() => {
    return sortByPriorityAndTime(
      todos.filter((t) => !t.completed && t.dueDate < today)
    );
  }, [todos, today, discipleMap]);

  const dueTodayTodos = useMemo(() => {
    return sortByPriorityAndTime(
      todos.filter((t) => !t.completed && t.dueDate === today)
    );
  }, [todos, today, discipleMap]);

  const completedTodayTodos = useMemo(() => {
    return todos
      .filter((t) => t.completed && t.completedAt && t.completedAt.slice(0, 10) === today)
      .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''));
  }, [todos, today]);

  const completedThisWeekCount = useMemo(() => {
    return todos.filter(
      (t) =>
        t.completed &&
        t.completedAt &&
        t.completedAt.slice(0, 10) >= weekAgo &&
        t.completedAt.slice(0, 10) <= today
    ).length;
  }, [todos, weekAgo, today]);

  const mentionSuggestions = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = mentionQuery.toLowerCase();
    return activeDisciples
      .filter((d) => `${d.firstName} ${d.lastName}`.toLowerCase().includes(q))
      .slice(0, 6);
  }, [mentionQuery, activeDisciples]);

  const handleQuickTitleChange = (val: string) => {
    setQuickTitle(val);
    const cursorPos = quickInputRef.current?.selectionStart ?? val.length;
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

  const handlePickMention = (d: Disciple) => {
    const fullName = `@${d.firstName} ${d.lastName}`;
    const cursorPos = quickInputRef.current?.selectionStart ?? quickTitle.length;
    const before = quickTitle.slice(0, mentionStartIndex);
    const after = quickTitle.slice(cursorPos);
    setQuickTitle(`${before}${fullName}${after.startsWith(' ') ? '' : ' '}${after}`);
    setQuickDiscipleId(d.id);
    setMentionQuery(null);
    setMentionStartIndex(-1);
    setTimeout(() => quickInputRef.current?.focus(), 0);
  };

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;

    let resolvedDiscipleId = quickDiscipleId;
    if (!resolvedDiscipleId) {
      const lower = quickTitle.toLowerCase();
      const matched = activeDisciples.find((d) =>
        lower.includes(`@${d.firstName.toLowerCase()} ${d.lastName.toLowerCase()}`) ||
        lower.includes(`@${d.firstName.toLowerCase()}`)
      );
      if (matched) resolvedDiscipleId = matched.id;
    }

    onQuickCreateTodo({
      discipleId: resolvedDiscipleId,
      activityType: quickActivityType,
      title: quickTitle.trim(),
      dueDate: today,
      recurrence: { frequency: 'once', intervalDays: 1 },
      syncToCalendar: false,
      reminderMinutes: 30,
    });
    setQuickTitle('');
    setQuickDiscipleId(null);
    setMentionQuery(null);
  };

  const renderTodoRow = (todo: FollowUpTodo, isCarriedOver: boolean) => {
    const linked = todo.discipleId ? discipleMap.get(todo.discipleId) : undefined;
    const priorityCfg = linked ? PRIORITY_CONFIG[linked.priority] : null;
    const activityLabel =
      todo.activityType === 'Other' && todo.customActivityLabel
        ? todo.customActivityLabel
        : todo.activityType;
    const daysLate = isCarriedOver ? diffDays(todo.dueDate, today) : 0;

    return (
      <div
        key={todo.id}
        className="activity-row flex items-start justify-between gap-3 px-5 hover:bg-slate-50/70 transition-colors"
      >
        <div className="flex items-start gap-2 min-w-0">
          <button
            type="button"
            onClick={() => onToggleTodo(todo)}
            aria-label={todo.completed ? 'Mark incomplete' : 'Mark complete'}
            className="icon-action -mt-1"
          >
            {todo.completed ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            ) : (
              <Circle className="w-5 h-5" />
            )}
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {priorityCfg && (
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: priorityCfg.hex }}
                  title={`${linked!.priority} priority (${priorityCfg.label})`}
                  aria-hidden="true"
                />
              )}
              <span
                className={`text-sm font-medium ${
                  todo.completed ? 'line-through text-slate-400' : 'text-slate-900'
                }`}
              >
                {todo.title}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mt-1">
              <span className="font-medium text-slate-700">{activityLabel}</span>
              {linked && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => onOpenDiscipleProfile(linked.id)}
                    className="font-medium text-[var(--brand-link)] hover:underline"
                  >
                    {linked.firstName} {linked.lastName}
                  </button>
                  <span aria-hidden="true">·</span>
                  <span className={`status-tag status-${linked.status.toLowerCase().replace(/\s+/g, '-')}`}>{linked.status}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {linked.priority} ({priorityCfg!.label})
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className={`font-mono ${isCarriedOver ? 'text-red-600 font-medium' : ''}`}>
                {isCarriedOver
                  ? `Due ${formatReadableDate(todo.dueDate)} (${daysLate}d overdue)`
                  : todo.dueTime
                    ? formatTime12h(todo.dueTime)
                    : 'Anytime today'}
              </span>
              {todo.recurrence.frequency !== 'once' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-slate-600">
                    <Repeat className="w-3 h-3" />
                    {formatRecurrenceLabel(todo.recurrence)}
                  </span>
                </>
              )}
              {todo.googleCalendarEventId && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[var(--brand-link)]">In Google Calendar</span>
                </>
              )}
            </div>

            {todo.notes && (
              <p className="text-xs text-slate-600 mt-1 line-clamp-2">{todo.notes}</p>
            )}
          </div>
        </div>

        <div className="flex items-center shrink-0 max-[460px]:flex-col">
          {!todo.completed && !todo.googleCalendarEventId && (
            <button
              type="button"
              onClick={() => onSyncTodoToCalendar(todo)}
              aria-label="Set Google Calendar reminder"
              title={
                hasGoogleToken
                  ? 'Add reminder to Google Calendar'
                  : 'Connect Google Calendar to sync reminder'
              }
              className="icon-action"
            >
              <Calendar className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onEditTodo(todo)}
            aria-label={`Edit ${todo.title}`}
            className="icon-action"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteTodo(todo)}
            aria-label={`Delete ${todo.title}`}
            className="icon-action hover:!text-[var(--brand-critical)]"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  if (disciples.length === 0 && todos.length === 0) {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-2xl mx-auto mt-6">
          <h2 className="font-display text-xl font-semibold text-slate-900">
            Start with one person
          </h2>
          <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto leading-relaxed">
            Add someone you met, record what you discussed, or schedule the next conversation.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenNewDisciple}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[var(--brand-on-primary)] bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] rounded-lg transition-colors whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              Add a person
            </button>
            <button
              type="button"
              onClick={onOpenNewTodo}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Schedule a follow-up
            </button>
          </div>
          <div className="mt-6 pt-5 border-t border-slate-100">
            <button
              type="button"
              onClick={onLoadSampleData}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 underline"
            >
              Explore with sample data
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Metric Strip */}
      <div className="follow-up-metrics grid grid-cols-2 xl:grid-cols-4">
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4">
          <p className="text-xs font-medium text-slate-500">People</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
            {activeDisciples.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Overdue</p>
          <p
            className={`font-mono text-2xl font-semibold mt-1 tabular-nums ${
              overdueTodos.length > 0 ? 'text-red-600' : 'text-slate-900'
            }`}
          >
            {overdueTodos.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Due today</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
            {dueTodayTodos.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Completed in the last 7 days</p>
          <p className="font-mono text-2xl font-semibold text-emerald-700 mt-1 tabular-nums">
            {completedThisWeekCount}
          </p>
        </div>
      </div>

      {/* Quick-add follow-up with @mention */}
      <form
        onSubmit={handleQuickSubmit}
        className="bg-white border border-slate-200 rounded-xl p-4 relative"
      >
        <p className="mb-3 text-sm font-semibold text-slate-900">Quick follow-up</p>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <select
            value={quickActivityType}
            onChange={(e) => setQuickActivityType(e.target.value as ActivityType)}
            aria-label="Activity type"
            className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 shrink-0"
          >
            {ACTIVITY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <div className="relative flex-1">
            <input
              ref={quickInputRef}
              aria-label="Quick follow-up title"
              name="quickFollowUp"
              type="text"
              value={quickTitle}
              onChange={(e) => handleQuickTitleChange(e.target.value)}
              placeholder="Call @David…"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />

            {mentionQuery !== null && mentionSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 mt-1 z-20 bg-white border border-slate-200 rounded-lg shadow-md divide-y divide-slate-100 max-h-48 overflow-y-auto">
                {mentionSuggestions.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => handlePickMention(d)}
                    className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center justify-between gap-3"
                  >
                    <span className="flex items-center gap-2 text-sm font-medium text-slate-900">
                      <span
                        className="w-2 h-2 rounded-sm"
                        style={{ backgroundColor: PRIORITY_CONFIG[d.priority].hex }}
                      />
                      {d.firstName} {d.lastName}
                    </span>
                    <span className="text-xs text-slate-500">
                      {d.priority} · {d.status}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="submit"
              disabled={!quickTitle.trim()}
              className="brand-action"
            >
              Add for today
            </button>
            <button
              type="button"
              onClick={onOpenNewTodo}
              className="brand-secondary"
            >
              Choose a date
            </button>
          </div>
        </div>
      </form>

      {/* Overdue & Carried Over */}
      {overdueTodos.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-red-700">
                Overdue ({overdueTodos.length})
              </h2>
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {overdueTodos.map((todo) => renderTodoRow(todo, true))}
          </div>
        </section>
      )}

      {/* Due today */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Due today ({dueTodayTodos.length})
            </h2>
            <p className="text-xs text-slate-500">
              Sorted by priority and time.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNewTodo}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--brand-link)] hover:underline whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            New follow-up
          </button>
        </div>

        {dueTodayTodos.length === 0 ? (
          <div className="px-5 py-8 text-center">
            <p className="text-sm text-slate-600">
              Nothing else is due today.
            </p>
            <button
              type="button"
              onClick={onOpenNewTodo}
              className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Schedule a follow-up
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {dueTodayTodos.map((todo) => renderTodoRow(todo, false))}
          </div>
        )}
      </section>

      {/* Completed today */}
      {completedTodayTodos.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200">
            <h2 className="font-display text-base font-semibold text-slate-600">
              Completed today ({completedTodayTodos.length})
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {completedTodayTodos.map((todo) => renderTodoRow(todo, false))}
          </div>
        </section>
      )}
    </div>
  );
};
