import { motion, useReducedMotion } from 'motion/react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  Calendar as CalendarIcon,
  CheckSquare,
  Plus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  Disciple,
  Encounter,
  EncounterType,
  FollowUpTodo,
} from './types/discipler';
import {
  computeNextDueDate,
  formatFullDate,
  formatRecurrenceLabel,
  getTodayDateStr,
} from './utils/dateUtils';
import {
  createSampleWorkspaceData,
  loadUserWorkspace,
  saveUserWorkspace,
} from './utils/storage';
import { BrandLockup, ProductCredits, ThemeButton, useAppearance } from './components/Brand';
import { TodayView } from './components/TodayView';
import { PeopleView } from './components/PeopleView';
import { CalendarView } from './components/CalendarView';
import { AnalyticsView } from './components/AnalyticsView';
import { DiscipleFormSubmitPayload, DiscipleModal } from './components/DiscipleModal';
import { TodoFormSubmitPayload, TodoModal } from './components/TodoModal';
import { DiscipleProfileDrawer } from './components/DiscipleProfileDrawer';
import { ConfirmDialog } from './components/ConfirmDialog';

type NavTab = 'today' | 'people' | 'calendar' | 'analytics';

interface PendingConfirmState {
  title: string;
  description: string;
  details?: string[];
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => Promise<void> | void;
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const appearance = useAppearance();
  const [initialWorkspace] = useState(() => loadUserWorkspace('local'));
  const [disciples, setDisciples] = useState(initialWorkspace.disciples);
  const [encounters, setEncounters] = useState(initialWorkspace.encounters);
  const [todos, setTodos] = useState(initialWorkspace.todos);

  // Navigation & UI state
  const reduceMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<NavTab>('analytics');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modals & Profile Drawer
  const [discipleModalOpen, setDiscipleModalOpen] = useState(false);
  const [editingDisciple, setEditingDisciple] = useState<Disciple | null>(null);
  const [discipleDefaultDate, setDiscipleDefaultDate] = useState<string | undefined>(
    undefined
  );

  const [todoModalOpen, setTodoModalOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<FollowUpTodo | null>(null);
  const [todoDefaultDate, setTodoDefaultDate] = useState<string | undefined>(undefined);
  const [todoDefaultDiscipleId, setTodoDefaultDiscipleId] = useState<
    string | null | undefined
  >(undefined);

  const [selectedDiscipleId, setSelectedDiscipleId] = useState<string | null>(null);

  const [confirmState, setConfirmState] = useState<PendingConfirmState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 4200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    saveUserWorkspace('local', { disciples, encounters, todos });
  }, [disciples, encounters, todos]);

  const selectedDisciple = useMemo(
    () => disciples.find((d) => d.id === selectedDiscipleId) || null,
    [disciples, selectedDiscipleId]
  );

  const today = getTodayDateStr();
  const todayBadgeCount = useMemo(
    () => todos.filter((t) => !t.completed && t.dueDate <= today).length,
    [todos, today]
  );

  // Disciple CRUD
  const handleOpenNewDisciple = (defaultDate?: string) => {
    setEditingDisciple(null);
    setDiscipleDefaultDate(defaultDate);
    setDiscipleModalOpen(true);
  };

  const handleSaveDisciple = (payload: DiscipleFormSubmitPayload) => {
    const nowIso = new Date().toISOString();
    if (editingDisciple) {
      setDisciples((prev) =>
        prev.map((d) =>
          d.id === editingDisciple.id
            ? {
                ...d,
                firstName: payload.firstName,
                lastName: payload.lastName,
                priority: payload.priority,
                status: payload.status,
                evangelismDate: payload.evangelismDate,
                phone: payload.phone,
                email: payload.email,
                location: payload.location,
                additionalInfo: payload.additionalInfo,
                updatedAt: nowIso,
              }
            : d
        )
      );
      showToast(`Updated ${payload.firstName} ${payload.lastName}.`);
    } else {
      const newId = makeId('disciple');
      const newDisciple: Disciple = {
        id: newId,
        firstName: payload.firstName,
        lastName: payload.lastName,
        priority: payload.priority,
        status: payload.status,
        evangelismDate: payload.evangelismDate,
        phone: payload.phone,
        email: payload.email,
        location: payload.location,
        additionalInfo: payload.additionalInfo,
        archived: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const initialEncounter: Encounter = {
        id: makeId('enc'),
        discipleId: newId,
        date: payload.evangelismDate,
        type: 'Evangelism',
        notes: payload.encounterNotes || '',
        createdAt: nowIso,
      };
      setDisciples((prev) => [newDisciple, ...prev]);
      setEncounters((prev) => [initialEncounter, ...prev]);
      setSelectedDiscipleId(newId);
      showToast(`Added ${payload.firstName} ${payload.lastName} and recorded encounter.`);
    }
    setDiscipleModalOpen(false);
    setEditingDisciple(null);
  };

  const handleToggleArchiveDisciple = (disciple: Disciple) => {
    const nextArchived = !disciple.archived;
    setConfirmState({
      title: nextArchived
        ? `Archive ${disciple.firstName} ${disciple.lastName}?`
        : `Restore ${disciple.firstName} ${disciple.lastName}?`,
      description: nextArchived
        ? 'Archiving removes this person from your active list while preserving all historical encounters and completed follow-ups.'
        : 'Restoring moves this person back to your active disciples list.',
      confirmLabel: nextArchived ? 'Archive Person' : 'Restore Person',
      onConfirm: () => {
        setDisciples((prev) =>
          prev.map((d) =>
            d.id === disciple.id
              ? { ...d, archived: nextArchived, updatedAt: new Date().toISOString() }
              : d
          )
        );
        showToast(
          nextArchived
            ? `Archived ${disciple.firstName} ${disciple.lastName}.`
            : `Restored ${disciple.firstName} ${disciple.lastName}.`
        );
        setConfirmState(null);
      },
    });
  };

  const handleDeleteDisciple = (disciple: Disciple) => {
    const linkedTodos = todos.filter((t) => t.discipleId === disciple.id);
    const details = [
      `${encounters.filter((e) => e.discipleId === disciple.id).length} encounter record(s) will be removed.`,
      `${linkedTodos.length} follow-up activity item(s) will be removed.`,
    ];
    setConfirmState({
      title: `Permanently delete ${disciple.firstName} ${disciple.lastName}?`,
      description:
        'This action cannot be undone. Consider archiving instead if you want to keep their historical records.',
      details,
      confirmLabel: 'Delete Permanently',
      destructive: true,
      onConfirm: async () => {
        setDisciples((prev) => prev.filter((d) => d.id !== disciple.id));
        setEncounters((prev) => prev.filter((e) => e.discipleId !== disciple.id));
        setTodos((prev) => prev.filter((t) => t.discipleId !== disciple.id));
        if (selectedDiscipleId === disciple.id) {
          setSelectedDiscipleId(null);
        }
        setConfirmState(null);
        showToast(`Deleted ${disciple.firstName} ${disciple.lastName}.`);
      },
    });
  };

  // Encounter logging
  const handleAddEncounter = (payload: {
    discipleId: string;
    date: string;
    type: EncounterType;
    notes: string;
  }) => {
    const newEnc: Encounter = {
      id: makeId('enc'),
      discipleId: payload.discipleId,
      date: payload.date,
      type: payload.type,
      notes: payload.notes,
      createdAt: new Date().toISOString(),
    };
    setEncounters((prev) => [newEnc, ...prev]);
    showToast('Encounter recorded.');
  };

  const handleDeleteEncounter = (encounterId: string) => {
    setConfirmState({
      title: 'Delete encounter record?',
      description: 'This will permanently remove the selected encounter note from history.',
      confirmLabel: 'Delete Encounter',
      destructive: true,
      onConfirm: () => {
        setEncounters((prev) => prev.filter((e) => e.id !== encounterId));
        setConfirmState(null);
        showToast('Encounter deleted.');
      },
    });
  };

  // Follow-ups
  const handleOpenNewTodo = (dateStr?: string, discipleId?: string | null) => {
    setEditingTodo(null);
    setTodoDefaultDate(dateStr);
    setTodoDefaultDiscipleId(discipleId ?? null);
    setTodoModalOpen(true);
  };

  const handleSaveTodo = (payload: TodoFormSubmitPayload) => {
    const now = new Date().toISOString();
    if (editingTodo) {
      setTodos((previous) => previous.map((todo) =>
        todo.id === editingTodo.id ? { ...todo, ...payload, updatedAt: now } : todo
      ));
    } else {
      const todo: FollowUpTodo = {
        ...payload,
        id: makeId('todo'),
        completed: false,
        createdAt: now,
        updatedAt: now,
      };
      setTodos((previous) => [todo, ...previous]);
    }
    setTodoModalOpen(false);
    setEditingTodo(null);
    showToast(editingTodo ? 'Follow-up updated.' : 'Follow-up scheduled.');
  };

  const handleToggleTodo = (todo: FollowUpTodo) => {
    const nowIso = new Date().toISOString();
    const markingComplete = !todo.completed;

    setTodos((prev) => {
      const updated = prev.map((t) =>
        t.id === todo.id
          ? {
              ...t,
              completed: markingComplete,
              completedAt: markingComplete ? nowIso : undefined,
              updatedAt: nowIso,
            }
          : t
      );

      // If marking a recurring activity complete, generate the next occurrence!
      if (markingComplete && todo.recurrence.frequency !== 'once') {
        const nextDueDate = computeNextDueDate(todo.dueDate, todo.recurrence);
        const nextOccurrence: FollowUpTodo = {
          ...todo,
          id: makeId('todo'),
          dueDate: nextDueDate,
          completed: false,
          completedAt: undefined,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        showToast(
          `Completed! Next ${formatRecurrenceLabel(todo.recurrence).toLowerCase()} occurrence scheduled for ${formatFullDate(nextDueDate)}.`
        );
        return [nextOccurrence, ...updated];
      }

      if (markingComplete) {
        showToast('Follow-up marked complete.');
      }
      return updated;
    });
  };

  const handleDeleteTodo = (todo: FollowUpTodo) => {
    setConfirmState({
      title: 'Delete follow-up activity?',
      description: 'This will permanently delete this follow-up activity.',
      details: [`Activity: ${todo.title}`],
      confirmLabel: 'Delete Activity',
      destructive: true,
      onConfirm: async () => {
        setTodos((prev) => prev.filter((t) => t.id !== todo.id));
        setConfirmState(null);
        showToast('Follow-up activity deleted.');
      },
    });
  };

  const handleLoadSampleData = () => {
    const sample = createSampleWorkspaceData();
    setDisciples(sample.disciples);
    setEncounters(sample.encounters);
    setTodos(sample.todos);
    showToast('Loaded sample evangelism records.');
  };

  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'analytics', label: 'Dashboard', icon: BarChart3 },
    { id: 'today', label: 'Today', icon: CheckSquare, badge: todayBadgeCount },
    { id: 'people', label: 'People', icon: Users },
    { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
  ];

  const pageHeading: Record<NavTab, { title: string; subtitle: string }> = {
    today: { title: 'Today’s follow-ups', subtitle: 'See who you planned to call, pray for or meet today.' },
    people: { title: 'People', subtitle: 'Find the people you’ve met and pick up the thread of each conversation.' },
    calendar: { title: 'Calendar', subtitle: 'See encounters and follow-ups by date.' },
    analytics: { title: 'Hello, Edozie', subtitle: 'How are you today?' },
  };

  const addPersonButton = (
    <button type="button" onClick={() => handleOpenNewDisciple()} className="brand-action">
      <UserPlus size={16} aria-hidden="true" /> <span>Add person</span>
    </button>
  );
  const addFollowUpButton = (
    <button type="button" onClick={() => handleOpenNewTodo()} className="brand-action">
      <Plus size={17} aria-hidden="true" /> <span>New follow-up</span>
    </button>
  );

  return (
    <div className="main-stage flex flex-col lg:flex-row">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 brand-secondary">Skip to content</a>
      <header className="app-topbar lg:hidden border-b border-slate-200 px-3 py-2 flex items-center justify-between gap-2 sticky top-0 z-20">
        <div className="flex items-center gap-2">
          <BrandLockup />
        </div>
        <ThemeButton {...appearance} />
      </header>

      <aside
        id="workspace-navigation"
        className="app-rail lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 lg:overflow-y-auto border-r z-20"
      >
        <div className="px-6 py-6 border-b border-slate-200 hidden lg:block"><BrandLockup /></div>
        <nav aria-label="Workspace" className="workspace-navigation flex-1 px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveTab(item.id)}
                className="app-nav-item w-full flex items-center justify-between gap-2 text-sm font-semibold text-slate-600"
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                  {item.label}
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="text-xs font-semibold tabular-nums" aria-label={`${item.badge} outstanding follow-ups`}>{item.badge}</span>
                )}
              </button>
            );
          })}
          <a href="/website/" className="website-nav-link app-nav-item hidden lg:flex items-center gap-3 text-sm font-semibold text-slate-600">Visit Discipler website <ArrowUpRight size={16} aria-hidden="true" /></a>
        </nav>
        <div className="hidden lg:block p-4">
          <div className="rail-note">
            <p className="font-display font-semibold text-slate-900">Make disciples</p>
            <p className="mt-1">Matthew 28:18–20</p>
          </div>
          <p className="mt-3 text-xs text-slate-500">Saved in this browser</p>
        </div>
      </aside>

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="app-topbar border-b border-slate-200 px-7 py-3 hidden lg:flex items-center justify-between gap-6">
          <span className="text-sm font-semibold text-slate-600">Personal workspace</span>
          <div className="flex items-center gap-3">
            <ThemeButton {...appearance} />
            {activeTab === 'people' ? addPersonButton : addFollowUpButton}
          </div>
        </header>
        <main id="main-content" className="workspace-main flex-1">
          <motion.div
            key={activeTab}
            initial={reduceMotion ? false : { opacity: 0.65, y: 7 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            <section className="workspace-hero">
              <div className="workspace-hero-copy">
                {(activeTab === 'today' || activeTab === 'analytics') && <p className="workspace-eyebrow">{formatFullDate(today)}</p>}
                <h1 className="workspace-title">{pageHeading[activeTab].title}</h1>
                <p>{pageHeading[activeTab].subtitle}</p>
                <div className="mt-4 lg:hidden">{activeTab === 'people' ? addPersonButton : addFollowUpButton}</div>
              </div>
            </section>
            {activeTab === 'today' && (
              <TodayView
                disciples={disciples}
                todos={todos}
                onOpenNewDisciple={() => handleOpenNewDisciple()}
                onOpenNewTodo={() => handleOpenNewTodo()}
                onQuickCreateTodo={handleSaveTodo}
                onToggleTodo={handleToggleTodo}
                onEditTodo={(todo) => {
                  setEditingTodo(todo);
                  setTodoModalOpen(true);
                }}
                onDeleteTodo={handleDeleteTodo}
                onOpenDiscipleProfile={(id) => setSelectedDiscipleId(id)}
                onLoadSampleData={handleLoadSampleData}
              />
            )}

            {activeTab === 'people' && (
              <PeopleView
                disciples={disciples}
                encounters={encounters}
                todos={todos}
                onOpenNewDisciple={() => handleOpenNewDisciple()}
                onSelectDisciple={(id) => setSelectedDiscipleId(id)}
              />
            )}

            {activeTab === 'calendar' && (
              <CalendarView
                disciples={disciples}
                encounters={encounters}
                todos={todos}
                onAddPersonForDate={(dateStr) => handleOpenNewDisciple(dateStr)}
                onAddTodoForDate={(dateStr) => handleOpenNewTodo(dateStr, null)}
                onToggleTodo={handleToggleTodo}
                onSelectDisciple={(id) => setSelectedDiscipleId(id)}
              />
            )}

            {activeTab === 'analytics' && (
              <>
                <div className="workspace-panel workspace-overview mb-6 flex flex-wrap items-center justify-between gap-3 border p-4 sm:p-5">
                  <div>
                    <h2 className="font-display text-lg font-bold">Your workspace at a glance</h2>
                    <p className="mt-1 text-sm text-slate-600">
                      {todayBadgeCount === 0 ? 'Nothing is due today.' : `${todayBadgeCount} ${todayBadgeCount === 1 ? 'follow-up needs' : 'follow-ups need'} your attention.`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="brand-secondary" onClick={() => setActiveTab('today')}>View today</button>
                    {addPersonButton}
                    {disciples.length === 0 && encounters.length === 0 && todos.length === 0 && (
                      <button type="button" className="brand-link" onClick={handleLoadSampleData}>Explore with sample data</button>
                    )}
                  </div>
                </div>
                <AnalyticsView
                  disciples={disciples}
                  encounters={encounters}
                  todos={todos}
                  onSelectDisciple={(id) => setSelectedDiscipleId(id)}
                />
              </>
            )}
          </motion.div>
          <a className="brand-link mt-6" href="/website/">Visit Discipler website <ArrowUpRight size={16} aria-hidden="true" /></a>
          <ProductCredits />
        </main>
      </div>

      {/* Profile Drawer */}
      <DiscipleProfileDrawer
        disciple={selectedDisciple}
        encounters={encounters}
        todos={todos}
        onClose={() => setSelectedDiscipleId(null)}
        onEditDisciple={(d) => {
          setEditingDisciple(d);
          setDiscipleModalOpen(true);
        }}
        onToggleArchive={handleToggleArchiveDisciple}
        onDeleteDisciple={handleDeleteDisciple}
        onAddEncounter={handleAddEncounter}
        onDeleteEncounter={handleDeleteEncounter}
        onScheduleTodo={(discipleId) => handleOpenNewTodo(today, discipleId)}
        onToggleTodo={handleToggleTodo}
        onEditTodo={(todo) => {
          setEditingTodo(todo);
          setTodoModalOpen(true);
        }}
        onDeleteTodo={handleDeleteTodo}
      />

      {/* Add / Edit Disciple Modal */}
      <DiscipleModal
        open={discipleModalOpen}
        editingDisciple={editingDisciple}
        defaultDate={discipleDefaultDate}
        existingDisciples={disciples}
        onSelectExistingDisciple={(id) => setSelectedDiscipleId(id)}
        onClose={() => {
          setDiscipleModalOpen(false);
          setEditingDisciple(null);
        }}
        onSubmit={handleSaveDisciple}
      />

      {/* Add / Edit Follow-Up Activity Modal */}
      <TodoModal
        open={todoModalOpen}
        editingTodo={editingTodo}
        defaultDate={todoDefaultDate}
        defaultDiscipleId={todoDefaultDiscipleId}
        disciples={disciples}
        onClose={() => {
          setTodoModalOpen(false);
          setEditingTodo(null);
        }}
        onSubmit={handleSaveTodo}
      />

      {/* Explicit Confirmation Dialog for Destructive & Calendar Mutations */}
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        details={confirmState?.details}
        confirmLabel={confirmState?.confirmLabel}
        destructive={confirmState?.destructive}
        isBusy={confirmBusy}
        onCancel={() => {
          if (!confirmBusy) setConfirmState(null);
        }}
        onConfirm={async () => {
          if (!confirmState) return;
          setConfirmBusy(true);
          try {
            await confirmState.onConfirm();
          } finally {
            setConfirmBusy(false);
          }
        }}
      />

      {/* Non-intrusive Toast Notification */}
      {toastMessage && (
        <div
          role="status"

          className="workspace-toast fixed bottom-5 right-5 z-50 max-w-sm bg-[var(--brand-surface-inverse)] text-[var(--brand-on-surface-inverse)] text-xs font-medium px-4 py-3 rounded-lg shadow-lg flex items-center justify-between gap-3"
        >
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
