import React, { useMemo, useState } from 'react';
import { Archive, Search, UserPlus, X } from 'lucide-react';
import {
  Disciple,
  DiscipleStatus,
  Encounter,
  FollowUpTodo,
  PRIORITY_CONFIG,
  PRIORITY_ORDER,
  PriorityLevel,
  STATUS_CONFIG,
  STATUS_ORDER,
} from '../types/discipler';
import { formatReadableDate } from '../utils/dateUtils';
import { getDiscipleLastInteraction } from '../utils/storage';

interface PeopleViewProps {
  disciples: Disciple[];
  encounters: Encounter[];
  todos: FollowUpTodo[];
  onOpenNewDisciple: () => void;
  onSelectDisciple: (discipleId: string) => void;
}

export const PeopleView: React.FC<PeopleViewProps> = ({
  disciples,
  encounters,
  todos,
  onOpenNewDisciple,
  onSelectDisciple,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<PriorityLevel | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState<DiscipleStatus | 'All'>('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const filteredDisciples = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return disciples
      .filter((d) => d.archived === showArchived)
      .filter((d) => {
        if (priorityFilter !== 'All' && d.priority !== priorityFilter) return false;
        if (statusFilter !== 'All' && d.status !== statusFilter) return false;
        if (dateFrom && d.evangelismDate < dateFrom) return false;
        if (dateTo && d.evangelismDate > dateTo) return false;
        if (!q) return true;
        const fullName = `${d.firstName} ${d.lastName}`.toLowerCase();
        return (
          fullName.includes(q) ||
          (d.email && d.email.toLowerCase().includes(q)) ||
          (d.phone && d.phone.toLowerCase().includes(q)) ||
          (d.location && d.location.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        const rankDiff =
          PRIORITY_CONFIG[a.priority].rank - PRIORITY_CONFIG[b.priority].rank;
        if (rankDiff !== 0) return rankDiff;
        return b.evangelismDate.localeCompare(a.evangelismDate);
      });
  }, [disciples, showArchived, priorityFilter, statusFilter, dateFrom, dateTo, searchQuery]);

  const hasFilters =
    searchQuery.trim() !== '' ||
    priorityFilter !== 'All' ||
    statusFilter !== 'All' ||
    dateFrom !== '' ||
    dateTo !== '';

  const resetFilters = () => {
    setSearchQuery('');
    setPriorityFilter('All');
    setStatusFilter('All');
    setDateFrom('');
    setDateTo('');
  };

  return (
    <div className="space-y-5">
      {/* Search & Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, email, phone, or location..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setShowArchived(false)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  !showArchived
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Active ({disciples.filter((d) => !d.archived).length})
              </button>
              <button
                type="button"
                onClick={() => setShowArchived(true)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                  showArchived
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Archive className="w-3 h-3" />
                Archived ({disciples.filter((d) => d.archived).length})
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenNewDisciple}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Add Person
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500 whitespace-nowrap">Priority:</label>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as PriorityLevel | 'All')}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              <option value="All">All priorities</option>
              {PRIORITY_ORDER.map((p) => (
                <option key={p} value={p}>
                  {p} ({PRIORITY_CONFIG[p].label})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500 whitespace-nowrap">Status:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as DiscipleStatus | 'All')}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              <option value="All">All statuses</option>
              {STATUS_ORDER.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500 whitespace-nowrap">Met from:</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-2.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="px-2.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 ml-auto"
            >
              <X className="w-3.5 h-3.5" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Directory Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredDisciples.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-slate-600">
              {showArchived
                ? 'No archived disciples match your filters.'
                : hasFilters
                  ? 'No disciples match your current search or filters.'
                  : 'You have not added any people yet.'}
            </p>
            {!showArchived && !hasFilters && (
              <button
                type="button"
                onClick={onOpenNewDisciple}
                className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Add First Person
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Person</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Met On</th>
                  <th className="py-3 px-4">Last Interaction</th>
                  <th className="py-3 px-5 text-right">Open Tasks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredDisciples.map((d) => {
                  const statusCfg = STATUS_CONFIG[d.status];
                  const priorityCfg = PRIORITY_CONFIG[d.priority];
                  const lastInteraction = getDiscipleLastInteraction(
                    d.id,
                    encounters,
                    todos
                  );
                  const openTaskCount = todos.filter(
                    (t) => t.discipleId === d.id && !t.completed
                  ).length;

                  return (
                    <tr
                      key={d.id}
                      onClick={() => onSelectDisciple(d.id)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-slate-900">
                          {d.firstName} {d.lastName}
                        </div>
                        {d.location && (
                          <div className="text-xs text-slate-500 truncate max-w-[220px]">
                            {d.location}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-800">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: statusCfg.hex }}
                            aria-hidden="true"
                          />
                          {statusCfg.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-800">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: priorityCfg.hex }}
                            aria-hidden="true"
                          />
                          {d.priority} · {priorityCfg.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        <div>{d.phone || '—'}</div>
                        {d.email && (
                          <div className="text-slate-500 truncate max-w-[180px]">
                            {d.email}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono text-slate-600 whitespace-nowrap">
                        {formatReadableDate(d.evangelismDate)}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono text-slate-600 whitespace-nowrap">
                        {lastInteraction ? formatReadableDate(lastInteraction) : '—'}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {openTaskCount}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
