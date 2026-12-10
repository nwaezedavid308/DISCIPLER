import React, { useMemo, useState } from 'react';
import { useDialogFocus } from './useDialogFocus';
import {
  Archive,
  ArchiveRestore,
  Calendar,
  CheckCircle2,
  Circle,
  Edit2,
  Mail,
  MapPin,
  Phone,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  Disciple,
  ENCOUNTER_TYPES,
  Encounter,
  EncounterType,
  FollowUpTodo,
  PRIORITY_CONFIG,
  STATUS_CONFIG,
} from '../types/discipler';
import {
  formatFullDate,
  formatReadableDate,
  formatRecurrenceLabel,
  formatTime12h,
  getTodayDateStr,
} from '../utils/dateUtils';
import { getDiscipleLastInteraction } from '../utils/storage';

interface DiscipleProfileDrawerProps {
  disciple: Disciple | null;
  encounters: Encounter[];
  todos: FollowUpTodo[];
  onClose: () => void;
  onEditDisciple: (disciple: Disciple) => void;
  onToggleArchive: (disciple: Disciple) => void;
  onDeleteDisciple: (disciple: Disciple) => void;
  onAddEncounter: (payload: {
    discipleId: string;
    date: string;
    type: EncounterType;
    notes: string;
  }) => void;
  onDeleteEncounter: (encounterId: string) => void;
  onScheduleTodo: (discipleId: string) => void;
  onToggleTodo: (todo: FollowUpTodo) => void;
  onEditTodo: (todo: FollowUpTodo) => void;
  onDeleteTodo: (todo: FollowUpTodo) => void;
  onSyncTodoToCalendar: (todo: FollowUpTodo) => void;
}

export const DiscipleProfileDrawer: React.FC<DiscipleProfileDrawerProps> = ({
  disciple,
  encounters,
  todos,
  onClose,
  onEditDisciple,
  onToggleArchive,
  onDeleteDisciple,
  onAddEncounter,
  onDeleteEncounter,
  onScheduleTodo,
  onToggleTodo,
  onEditTodo,
  onDeleteTodo,
  onSyncTodoToCalendar,
}) => {
  const [activeTab, setActiveTab] = useState<'followups' | 'encounters'>('followups');
  const [showNewEncounter, setShowNewEncounter] = useState(false);
  const [encType, setEncType] = useState<EncounterType>('Phone call');
  const [encDate, setEncDate] = useState(getTodayDateStr());
  const [encNotes, setEncNotes] = useState('');

  const today = getTodayDateStr();

  const dialogRef = useDialogFocus(Boolean(disciple), onClose);
  const discipleEncounters = useMemo(() => {

  if (!disciple) return [];
    return encounters
      .filter((e) => e.discipleId === disciple.id)
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [disciple, encounters]);

  const { activeTodos, upcomingTodos, completedTodos } = useMemo(() => {
    if (!disciple) {
      return { activeTodos: [], upcomingTodos: [], completedTodos: [] };
    }
    const mine = todos.filter((t) => t.discipleId === disciple.id);
    const active = mine
      .filter((t) => !t.completed && t.dueDate <= today)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    const upcoming = mine
      .filter((t) => !t.completed && t.dueDate > today)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    const completed = mine
      .filter((t) => t.completed)
      .sort((a, b) => (b.completedAt || b.dueDate).localeCompare(a.completedAt || a.dueDate));
    return { activeTodos: active, upcomingTodos: upcoming, completedTodos: completed };
  }, [disciple, todos, today]);

  if (!disciple) return null;

  const statusCfg = STATUS_CONFIG[disciple.status];
  const priorityCfg = PRIORITY_CONFIG[disciple.priority];
  const lastInteraction = getDiscipleLastInteraction(disciple.id, encounters, todos);

  const handleSaveEncounter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!encNotes.trim()) return;
    onAddEncounter({
      discipleId: disciple.id,
      date: encDate,
      type: encType,
      notes: encNotes.trim(),
    });
    setEncNotes('');
    setEncDate(getTodayDateStr());
    setShowNewEncounter(false);
  };

  const renderTodoRow = (todo: FollowUpTodo) => {
    const activityName =
      todo.activityType === 'Other' && todo.customActivityLabel
        ? todo.customActivityLabel
        : todo.activityType;
    const isOverdue = !todo.completed && todo.dueDate < today;

    return (
      <div
        key={todo.id}
        className="flex items-start justify-between gap-3 py-3 border-b border-slate-100 last:border-b-0"
      >
        <div className="flex items-start gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onToggleTodo(todo)}
            aria-label={todo.completed ? 'Mark as incomplete' : 'Mark as completed'}
            className="mt-0.5 text-slate-400 hover:text-[var(--brand-link)] transition-colors shrink-0"
          >
            {todo.completed ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <Circle className="w-4 h-4" />
            )}
          </button>
          <div className="min-w-0">
            <p
              className={`text-sm font-medium ${
                todo.completed ? 'line-through text-slate-400' : 'text-slate-900'
              }`}
            >
              {todo.title}
            </p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-0.5">
              <span>{activityName}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-mono ${isOverdue ? 'text-red-600 font-medium' : ''}`}>
                {formatReadableDate(todo.dueDate)}
                {todo.dueTime ? ` ${formatTime12h(todo.dueTime)}` : ''}
                {isOverdue ? ' (Overdue)' : ''}
              </span>
              {todo.recurrence.frequency !== 'once' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{formatRecurrenceLabel(todo.recurrence)}</span>
                </>
              )}
              {todo.googleCalendarEventId && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[var(--brand-link)]">Synced to Google Calendar</span>
                </>
              )}
            </div>
            {todo.notes && (
              <p className="text-xs text-slate-600 mt-1">{todo.notes}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {!todo.completed && !todo.googleCalendarEventId && (
            <button
              type="button"
              onClick={() => onSyncTodoToCalendar(todo)}
              title="Add reminder to Google Calendar"
              className="p-1.5 text-slate-400 hover:text-[var(--brand-link)] rounded-md transition-colors"
            >
              <Calendar className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onEditTodo(todo)}
            title="Edit activity"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md transition-colors"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteTodo(todo)}
            title="Delete activity"
            className="p-1.5 text-slate-400 hover:text-red-600 rounded-md transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-30 flex justify-end brand-scrim"
      role="dialog"
      aria-modal="true"
      aria-label={`${disciple.firstName} ${disciple.lastName} profile`}
    >
      <div className="w-full max-w-2xl bg-white h-full border-l border-slate-200 flex flex-col overflow-hidden shadow-xl profile-drawer">
        {/* Top bar */}
        <div className="person-hero px-5 sm:px-6 py-5 flex items-start gap-4">
          <span className="person-initials" aria-hidden="true">{disciple.firstName.charAt(0)}{disciple.lastName.charAt(0)}</span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="font-display text-2xl font-bold text-slate-900 break-words">
                {disciple.firstName} {disciple.lastName}
              </h2>
              {disciple.archived && (
                <span className="text-xs font-medium text-slate-500">· Archived</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 mt-1.5">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: statusCfg.hex }}
                  aria-hidden="true"
                />
                {statusCfg.label}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: priorityCfg.hex }}
                  aria-hidden="true"
                />
                {disciple.priority} Priority ({priorityCfg.label})
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Met{' '}
                <span className="font-mono">{formatReadableDate(disciple.evangelismDate)}</span>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="icon-action"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action toolbar */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onScheduleTodo(disciple.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--brand-on-primary)] bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Schedule Follow-Up
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('encounters');
                setShowNewEncounter(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Record encounter
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onEditDisciple(disciple)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200/70 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Edit2 className="w-3.5 h-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onToggleArchive(disciple)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200/70 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {disciple.archived ? (
                <>
                  <ArchiveRestore className="w-3.5 h-3.5" />
                  Restore
                </>
              ) : (
                <>
                  <Archive className="w-3.5 h-3.5" />
                  Archive
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onDeleteDisciple(disciple)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Contact & Key Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-slate-200">
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2 text-slate-700">
                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{disciple.phone || 'No phone number'}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{disciple.email || 'No email address'}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{disciple.location || 'No location recorded'}</span>
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-600">
              <div>
                <span className="text-slate-400">First met: </span>
                <span className="font-mono font-medium text-slate-800">
                  {formatFullDate(disciple.evangelismDate)}
                </span>
              </div>
              <div>
                <span className="text-slate-400">Last interaction: </span>
                <span className="font-mono font-medium text-slate-800">
                  {lastInteraction ? formatFullDate(lastInteraction) : 'No completed interaction yet'}
                </span>
              </div>
              {disciple.additionalInfo && (
                <p className="text-xs text-slate-700 leading-relaxed pt-1">
                  {disciple.additionalInfo}
                </p>
              )}
            </div>
          </div>

          {/* Sub-navigation tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit" aria-label="Person activity">
            <button
              type="button"
              onClick={() => setActiveTab('followups')}
              aria-pressed={activeTab === 'followups'}
              className={`min-h-10 px-3 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'followups'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Follow-ups ({activeTodos.length + upcomingTodos.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('encounters')}
              aria-pressed={activeTab === 'encounters'}
              className={`min-h-10 px-3 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'encounters'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Encounter history ({discipleEncounters.length})
            </button>
          </div>

          {activeTab === 'followups' ? (
            <div className="space-y-6">
              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-2">
                  Active &amp; Due Today ({activeTodos.length})
                </h3>
                {activeTodos.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3 border-y border-slate-100">
                    No active or overdue tasks for {disciple.firstName}.
                  </p>
                ) : (
                  <div className="border-y border-slate-200 divide-y divide-slate-100">
                    {activeTodos.map(renderTodoRow)}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-2">
                  Upcoming ({upcomingTodos.length})
                </h3>
                {upcomingTodos.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3 border-y border-slate-100">
                    No upcoming follow-up tasks scheduled.
                  </p>
                ) : (
                  <div className="border-y border-slate-200 divide-y divide-slate-100">
                    {upcomingTodos.map(renderTodoRow)}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-2">
                  Completed ({completedTodos.length})
                </h3>
                {completedTodos.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3 border-y border-slate-100">
                    No completed follow-up activities recorded yet.
                  </p>
                ) : (
                  <div className="border-y border-slate-200 divide-y divide-slate-100">
                    {completedTodos.map(renderTodoRow)}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {showNewEncounter && (
                <form
                  onSubmit={handleSaveEncounter}
                  className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-slate-900">
                      Record an encounter
                    </h4>
                    <button
                      type="button"
                      onClick={() => setShowNewEncounter(false)}
                      className="text-xs text-slate-500 hover:text-slate-700"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="encounter-type" className="block text-xs font-medium text-slate-700 mb-1">
                        Encounter type
                      </label>
                      <select id="encounter-type"
                        value={encType}
                        onChange={(e) => setEncType(e.target.value as EncounterType)}
                        className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                      >
                        {ENCOUNTER_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="encounter-date" className="block text-xs font-medium text-slate-700 mb-1">
                        Date
                      </label>
                      <input id="encounter-date"
                        type="date"
                        required
                        value={encDate}
                        onChange={(e) => setEncDate(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="encounter-notes" className="block text-xs font-medium text-slate-700 mb-1">
                      What happened?
                    </label>
                    <textarea id="encounter-notes"
                      required
                      rows={3}
                      value={encNotes}
                      onChange={(e) => setEncNotes(e.target.value)}
                      placeholder="What did you discuss or pray about?"
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 text-xs font-medium text-[var(--brand-on-primary)] bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] rounded-lg transition-colors"
                    >
                      Save encounter
                    </button>
                  </div>
                </form>
              )}

              {discipleEncounters.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">
                  No encounters yet. Record a conversation to start the history.
                </p>
              ) : (
                <ol aria-label="Encounter history">
                  {discipleEncounters.map((enc) => (
                    <li key={enc.id} className="timeline-entry flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-semibold text-slate-900">{enc.type}</span>
                          <span aria-hidden="true">·</span>
                          <time dateTime={enc.date}>{formatFullDate(enc.date)}</time>
                        </div>
                        <p className="text-sm text-slate-700 mt-1.5 leading-relaxed whitespace-pre-line">
                          {enc.notes}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteEncounter(enc.id)}
                        title="Delete encounter"
                        aria-label={`Delete ${enc.type} on ${formatFullDate(enc.date)}`}
                        className="icon-action hover:!text-[var(--brand-critical)]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
