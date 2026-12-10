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
              type="search"
              name="peopleSearch"
              aria-label="Search people"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, phone or location…"
              className="w-full pl-9 pr-3 min-h-11 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setShowArchived(false)}
                aria-pressed={!showArchived}
                className={`min-h-10 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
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
                aria-pressed={showArchived}
                className={`min-h-10 px-3 py-1.5 text-xs font-medium rounded-md transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                  showArchived
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Archive className="w-3 h-3" />
                Archived ({disciples.filter((d) => d.archived).length})
              </button>
            </div>


          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <div className="flex items-center gap-2">
            <label htmlFor="people-priority" className="text-xs text-slate-500 whitespace-nowrap">Priority</label>
            <select
              id="people-priority" value={priorityFilter}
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
            <label htmlFor="people-status" className="text-xs text-slate-500 whitespace-nowrap">Status</label>
            <select
              id="people-status" value={statusFilter}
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

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="people-met-from" className="text-xs text-slate-500 whitespace-nowrap">Met from</label>
            <input
              type="date"
              id="people-met-from" value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-2.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              aria-label="Met to" value={dateTo}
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
                ? 'No archived people match your filters.'
                : hasFilters
                  ? 'No people match your search.'
                  : 'You have not added any people yet.'}
            </p>
            {!showArchived && !hasFilters && (
              <button
                type="button"
                onClick={onOpenNewDisciple}
                className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[var(--brand-on-primary)] bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] rounded-lg transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Add a person
              </button>
            )}
          </div>
        ) : (
          <div>
            <div className="people-list-header" aria-hidden="true">
              <span>Person</span><span>Faith status and priority</span><span>Last interaction</span><span>Open follow-ups</span>
            </div>
            <ul className="divide-y divide-slate-200">
              {filteredDisciples.map((person) => {
                const status = STATUS_CONFIG[person.status];
                const priority = PRIORITY_CONFIG[person.priority];
                const lastInteraction = getDiscipleLastInteraction(person.id, encounters, todos);
                const openCount = todos.filter((todo) => todo.discipleId === person.id && !todo.completed).length;
                const statusClass = person.status.toLowerCase().replace(/\s+/g, '-');
                return (
                  <li key={person.id}>
                    <button type="button" className="people-list-row" onClick={() => onSelectDisciple(person.id)}>
                      <span className="flex items-center gap-3 min-w-0">
                        <span className="person-initials" aria-hidden="true">{person.firstName.charAt(0)}{person.lastName.charAt(0)}</span>
                        <span className="grid min-w-0">
                          <strong className="truncate text-slate-900">{person.firstName} {person.lastName}</strong>
                          <span className="truncate text-xs text-slate-600">{person.location || person.email || person.phone || `Met ${formatReadableDate(person.evangelismDate)}`}</span>
                        </span>
                      </span>
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className={`status-tag status-${statusClass}`}>{status.label}</span>
                        <span className={`priority-tag priority-${person.priority.toLowerCase()}`}>{priority.label}</span>
                      </span>
                      <span className="text-sm text-slate-600">
                        <span className="xl:sr-only">Last interaction: </span>
                        {lastInteraction ? formatReadableDate(lastInteraction) : '—'}
                      </span>
                      <span className="flex items-center justify-between gap-2 text-sm text-slate-700">
                        <span>{openCount}<span className="xl:sr-only"> open follow-ups</span></span>
                        <span aria-hidden="true" className="text-lg">›</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
