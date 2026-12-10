import React, { useMemo } from 'react';
import {
  Disciple,
  Encounter,
  FollowUpTodo,
  PRIORITY_CONFIG,
  PRIORITY_ORDER,
  STATUS_CONFIG,
  STATUS_ORDER,
} from '../types/discipler';
import {
  addDaysToDateStr,
  formatFullDate,
  formatReadableDate,
  formatTime12h,
  getTodayDateStr,
} from '../utils/dateUtils';

interface AnalyticsViewProps {
  disciples: Disciple[];
  encounters: Encounter[];
  todos: FollowUpTodo[];
  onSelectDisciple: (discipleId: string) => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  disciples,
  encounters,
  todos,
  onSelectDisciple,
}) => {
  const today = getTodayDateStr();
  const nextSevenDays = addDaysToDateStr(today, 7);

  const activeDisciples = useMemo(
    () => disciples.filter((d) => !d.archived),
    [disciples]
  );

  const discipleMap = useMemo(() => {
    const m = new Map<string, Disciple>();
    disciples.forEach((d) => m.set(d.id, d));
    return m;
  }, [disciples]);

  const statusBreakdown = useMemo(() => {
    return STATUS_ORDER.map((status) => ({
      status,
      count: activeDisciples.filter((d) => d.status === status).length,
      hex: STATUS_CONFIG[status].hex,
    }));
  }, [activeDisciples]);

  const priorityBreakdown = useMemo(() => {
    return PRIORITY_ORDER.map((priority) => ({
      priority,
      label: PRIORITY_CONFIG[priority].label,
      count: activeDisciples.filter((d) => d.priority === priority).length,
      hex: PRIORITY_CONFIG[priority].hex,
    }));
  }, [activeDisciples]);

  const recentEncounters = useMemo(() => {
    return [...encounters]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 8);
  }, [encounters]);

  const upcomingTodos = useMemo(() => {
    return todos
      .filter((t) => !t.completed && t.dueDate > today && t.dueDate <= nextSevenDays)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 10);
  }, [todos, today, nextSevenDays]);

  const totalCompleted = todos.filter((t) => t.completed).length;
  const totalTodos = todos.length;
  const completionRate =
    totalTodos > 0 ? Math.round((totalCompleted / totalTodos) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Top Personal Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Total Disciples</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
            {activeDisciples.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Recorded Encounters</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
            {encounters.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Completed Follow-Ups</p>
          <p className="font-mono text-2xl font-semibold text-emerald-700 mt-1 tabular-nums">
            {totalCompleted}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Follow-Up Completion Rate</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
            {completionRate}%
          </p>
        </div>
      </div>

      {/* Status & Priority Distributions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="font-display text-sm font-semibold text-slate-900 mb-4">
            Spiritual Status Breakdown
          </h2>
          <div className="space-y-3">
            {statusBreakdown.map((item) => {
              const pct =
                activeDisciples.length > 0
                  ? Math.round((item.count / activeDisciples.length) * 100)
                  : 0;
              return (
                <div key={item.status} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium text-slate-800">
                      <span
                        className="w-2.5 h-2.5 rounded-sm"
                        style={{ backgroundColor: item.hex }}
                      />
                      {item.status}
                    </span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: item.hex }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="font-display text-sm font-semibold text-slate-900 mb-4">
            Priority Distribution
          </h2>
          <div className="space-y-3">
            {priorityBreakdown.map((item) => {
              const pct =
                activeDisciples.length > 0
                  ? Math.round((item.count / activeDisciples.length) * 100)
                  : 0;
              return (
                <div key={item.priority} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium text-slate-800">
                      <span
                        className="w-2.5 h-2.5 rounded-sm"
                        style={{ backgroundColor: item.hex }}
                      />
                      {item.priority} · {item.label}
                    </span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: item.hex }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Recent Encounters & Upcoming 7-Day Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Recent Encounters
            </h2>
          </div>
          {recentEncounters.length === 0 ? (
            <p className="px-5 py-6 text-xs text-slate-500">
              No encounters logged yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentEncounters.map((enc) => {
                const d = discipleMap.get(enc.discipleId);
                return (
                  <div key={enc.id} className="px-5 py-3.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      {d ? (
                        <button
                          type="button"
                          onClick={() => onSelectDisciple(d.id)}
                          className="font-semibold text-[var(--brand-link)] hover:underline"
                        >
                          {d.firstName} {d.lastName}
                        </button>
                      ) : (
                        <span className="font-semibold text-slate-700">Unknown</span>
                      )}
                      <span className="font-mono text-slate-500">
                        {enc.type} · {formatReadableDate(enc.date)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                      {enc.notes}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Upcoming Follow-Ups (Next 7 Days)
            </h2>
          </div>
          {upcomingTodos.length === 0 ? (
            <p className="px-5 py-6 text-xs text-slate-500">
              No upcoming follow-ups scheduled for the next 7 days.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingTodos.map((t) => {
                const d = t.discipleId ? discipleMap.get(t.discipleId) : undefined;
                return (
                  <div key={t.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {t.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {t.activityType}
                        {d ? ` · ${d.firstName} ${d.lastName}` : ''}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-slate-600 whitespace-nowrap shrink-0">
                      {formatFullDate(t.dueDate)}
                      {t.dueTime ? ` · ${formatTime12h(t.dueTime)}` : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
