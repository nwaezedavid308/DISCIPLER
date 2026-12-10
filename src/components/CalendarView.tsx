import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Plus,
  UserPlus,
} from 'lucide-react';
import {
  Disciple,
  Encounter,
  FollowUpTodo,
  PRIORITY_CONFIG,
  STATUS_CONFIG,
} from '../types/discipler';
import {
  formatFullDate,
  formatTime12h,
  getMonthGridDays,
  getTodayDateStr,
} from '../utils/dateUtils';

interface CalendarViewProps {
  disciples: Disciple[];
  encounters: Encounter[];
  todos: FollowUpTodo[];
  onAddPersonForDate: (dateStr: string) => void;
  onAddTodoForDate: (dateStr: string) => void;
  onToggleTodo: (todo: FollowUpTodo) => void;
  onSelectDisciple: (discipleId: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  disciples,
  encounters,
  todos,
  onAddPersonForDate,
  onAddTodoForDate,
  onToggleTodo,
  onSelectDisciple,
}) => {
  const today = getTodayDateStr();
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [viewCursor, setViewCursor] = useState<{ year: number; month: number }>(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const gridDays = useMemo(
    () => getMonthGridDays(viewCursor.year, viewCursor.month),
    [viewCursor]
  );

  const monthTitle = useMemo(() => {
    return new Date(viewCursor.year, viewCursor.month, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [viewCursor]);

  const discipleMap = useMemo(() => {
    const m = new Map<string, Disciple>();
    disciples.forEach((d) => m.set(d.id, d));
    return m;
  }, [disciples]);

  const handleMoveMonth = (delta: number) => {
    const next = new Date(viewCursor.year, viewCursor.month + delta, 1);
    setViewCursor({ year: next.getFullYear(), month: next.getMonth() });
  };

  const handleJumpToday = () => {
    const now = new Date();
    setViewCursor({ year: now.getFullYear(), month: now.getMonth() });
    setSelectedDate(today);
  };

  // Map people encountered by date (both initial evangelismDate and encounter logs)
  const peopleByDate = useMemo(() => {
    const map = new Map<string, Disciple[]>();
    const add = (dateStr: string, d: Disciple) => {
      const list = map.get(dateStr) || [];
      if (!list.some((x) => x.id === d.id)) {
        list.push(d);
        map.set(dateStr, list);
      }
    };
    disciples.forEach((d) => {
      if (!d.archived) add(d.evangelismDate, d);
    });
    encounters.forEach((enc) => {
      const d = discipleMap.get(enc.discipleId);
      if (d && !d.archived) add(enc.date, d);
    });
    return map;
  }, [disciples, encounters, discipleMap]);

  const todosByDate = useMemo(() => {
    const map = new Map<string, FollowUpTodo[]>();
    todos.forEach((t) => {
      const list = map.get(t.dueDate) || [];
      list.push(t);
      map.set(t.dueDate, list);
    });
    return map;
  }, [todos]);

  const selectedDayPeople = peopleByDate.get(selectedDate) || [];
  const selectedDayTodos = useMemo(() => {
    const exact = todosByDate.get(selectedDate) || [];
    if (selectedDate === today) {
      const carriedOver = todos.filter((t) => !t.completed && t.dueDate < today);
      const merged = [...carriedOver, ...exact];
      const unique = new Map<string, FollowUpTodo>();
      merged.forEach((t) => unique.set(t.id, t));
      return Array.from(unique.values());
    }
    return exact;
  }, [todosByDate, selectedDate, today, todos]);


  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Monthly Grid */}
      <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-base font-semibold text-slate-900">
              {monthTitle}
            </h2>
            <button
              type="button"
              onClick={handleJumpToday}
              className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
            >
              Today
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleMoveMonth(-1)}
              aria-label="Previous month"
              className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleMoveMonth(1)}
              aria-label="Next month"
              className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-medium text-slate-500 py-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((dayName) => (
            <div key={dayName}>{dayName}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
          {gridDays.map(({ dateStr, inCurrentMonth }) => {
            const dayNum = Number(dateStr.slice(8, 10));
            const isSelected = dateStr === selectedDate;
            const isToday = dateStr === today;
            const metCount = (peopleByDate.get(dateStr) || []).length;
            const taskCount = (todosByDate.get(dateStr) || []).filter(
              (t) => !t.completed
            ).length;

            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => setSelectedDate(dateStr)}
                className={`min-h-[82px] p-2 text-left flex flex-col justify-between transition-colors ${
                  isSelected
                    ? 'bg-[var(--brand-secondary-container)] ring-2 ring-inset ring-[var(--brand-focus)]'
                    : inCurrentMonth
                      ? 'bg-white hover:bg-slate-50'
                      : 'bg-slate-50/60 text-slate-400 hover:bg-slate-100/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums inline-flex items-center justify-center w-6 h-6 rounded-md ${
                      isToday
                        ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)]'
                        : inCurrentMonth
                          ? 'text-slate-800'
                          : 'text-slate-400'
                    }`}
                  >
                    {dayNum}
                  </span>
                </div>

                <div className="space-y-0.5 text-xs leading-tight">
                  {metCount > 0 && (
                    <div className="text-emerald-700 font-medium truncate tabular-nums">
                      {metCount} met
                    </div>
                  )}
                  {taskCount > 0 && (
                    <div className="text-[var(--brand-link)] font-medium truncate tabular-nums">
                      {taskCount} due
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Evangelism Day Detail Panel */}
      <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">Evangelism &amp; Follow-Up Day</p>
            <h3 className="font-display text-base font-semibold text-slate-900 mt-0.5">
              {formatFullDate(selectedDate)}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onAddPersonForDate(selectedDate)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Add Person
            </button>
            <button
              type="button"
              onClick={() => onAddTodoForDate(selectedDate)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[var(--brand-on-primary)] bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Todo
            </button>
          </div>
        </div>

        <div className="p-5 space-y-6">
          {/* People Encountered on Selected Day */}
          <div>
            <h4 className="text-xs font-semibold text-slate-500 mb-2.5">
              People Encountered ({selectedDayPeople.length})
            </h4>
            {selectedDayPeople.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                No people recorded for this evangelism day.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 border-y border-slate-200">
                {selectedDayPeople.map((d) => {
                  const statusCfg = STATUS_CONFIG[d.status];
                  const priorityCfg = PRIORITY_CONFIG[d.priority];
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => onSelectDisciple(d.id)}
                      className="w-full py-2.5 text-left hover:bg-slate-50 flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {d.firstName} {d.lastName}
                        </p>
                        <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <span
                            className="w-2 h-2 rounded-sm"
                            style={{ backgroundColor: statusCfg.hex }}
                          />
                          <span>{d.status}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {d.priority} ({priorityCfg.label})
                          </span>
                        </p>
                      </div>
                      <span className="text-xs font-medium text-[var(--brand-link)] shrink-0">
                        Open
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Todo List for Selected Day */}
          <div>
            <h4 className="text-xs font-semibold text-slate-500 mb-2.5">
              Follow-Up Todo List ({selectedDayTodos.length})
            </h4>
            {selectedDayTodos.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                No follow-up activities scheduled for this date.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 border-y border-slate-200">
                {selectedDayTodos.map((t) => {
                  const isOverdue = !t.completed && t.dueDate < today;
                  return (
                    <div
                      key={t.id}
                      className="py-2.5 flex items-start gap-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleTodo(t)}
                        className="mt-0.5 text-slate-400 hover:text-[var(--brand-link)] shrink-0"
                      >
                        {t.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Circle className="w-4 h-4" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm ${
                            t.completed
                              ? 'line-through text-slate-400'
                              : 'text-slate-900 font-medium'
                          }`}
                        >
                          {t.title}
                        </p>
                        <p className="text-xs text-slate-500 font-mono mt-0.5">
                          {t.dueTime ? formatTime12h(t.dueTime) : 'Anytime'}
                          {isOverdue ? ` · Carried over from ${t.dueDate}` : ''}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      </section>
    </div>
  );
};
