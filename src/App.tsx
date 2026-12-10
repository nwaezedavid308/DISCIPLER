import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  BarChart3,
  Calendar as CalendarIcon,
  CheckSquare,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  Disciple,
  Encounter,
  EncounterType,
  FollowUpTodo,
  GoogleCalendarEventItem,
} from './types/discipler';
import {
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './services/googleAuth';
import {
  createCalendarEvent,
  deleteCalendarEvent,
  listCalendarEvents,
  updateCalendarEvent,
} from './services/googleWorkspace';
import {
  computeNextDueDate,
  formatFullDate,
  formatRecurrenceLabel,
  formatTime12h,
  getMonthGridDays,
  getTodayDateStr,
} from './utils/dateUtils';
import {
  createSampleWorkspaceData,
  loadUserWorkspace,
  saveUserWorkspace,
} from './utils/storage';
import { SignInScreen } from './components/SignInScreen';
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
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // User-scoped Discipler state
  const [disciples, setDisciples] = useState<Disciple[]>([]);
  const [encounters, setEncounters] = useState<Encounter[]>([]);
  const [todos, setTodos] = useState<FollowUpTodo[]>([]);
  const [workspaceLoadedUid, setWorkspaceLoadedUid] = useState<string | null>(null);

  // Navigation & UI state
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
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

  // Google Calendar Events state
  const [googleEvents, setGoogleEvents] = useState<GoogleCalendarEventItem[]>([]);
  const [googleEventsLoading, setGoogleEventsLoading] = useState(false);
  const [googleEventsError, setGoogleEventsError] = useState<string | null>(null);

  // Explicit Confirmation Dialog state (for destructive actions & Google Calendar mutations)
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
    const unsubscribe = initAuth((authUser, token) => {
      setUser(authUser);
      setAccessToken(token);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Load isolated workspace data when user changes
  useEffect(() => {
    if (!user) {
      setDisciples([]);
      setEncounters([]);
      setTodos([]);
      setWorkspaceLoadedUid(null);
      setGoogleEvents([]);
      return;
    }
    const loaded = loadUserWorkspace(user.uid);
    setDisciples(loaded.disciples);
    setEncounters(loaded.encounters);
    setTodos(loaded.todos);
    setWorkspaceLoadedUid(user.uid);
  }, [user]);

  // Persist changes strictly to the authenticated user's UID key
  useEffect(() => {
    if (!user || workspaceLoadedUid !== user.uid) return;
    saveUserWorkspace(user.uid, { disciples, encounters, todos });
  }, [user, workspaceLoadedUid, disciples, encounters, todos]);

  const refreshGoogleCalendarRange = useCallback(
    async (startDateStr: string, endDateStr: string, explicitToken?: string) => {
      const token = explicitToken || accessToken || getAccessToken();
      if (!token) return;
      setGoogleEventsLoading(true);
      setGoogleEventsError(null);
      try {
        const events = await listCalendarEvents(token, startDateStr, endDateStr);
        setGoogleEvents(events);
      } catch (err: any) {
        setGoogleEventsError(
          err?.message || 'Unable to load Google Calendar events.'
        );
      } finally {
        setGoogleEventsLoading(false);
      }
    },
    [accessToken]
  );

  // Automatically load current month Google Calendar events when token becomes available
  useEffect(() => {
    if (!accessToken) return;
    const now = new Date();
    const grid = getMonthGridDays(now.getFullYear(), now.getMonth());
    if (grid.length > 0) {
      refreshGoogleCalendarRange(
        grid[0].dateStr,
        grid[grid.length - 1].dateStr,
        accessToken
      );
    }
  }, [accessToken, refreshGoogleCalendarRange]);

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setAccessToken(res.accessToken);
        showToast('Signed in with Google Calendar & Contacts.');
      }
    } catch (err: any) {
      setAuthError(
        err?.message || 'Google sign-in was cancelled or could not be completed.'
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    setUser(null);
    setAccessToken(null);
    setSelectedDiscipleId(null);
  };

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
    const linkedCalendarCount = linkedTodos.filter((t) => t.googleCalendarEventId).length;
    const details = [
      `${encounters.filter((e) => e.discipleId === disciple.id).length} encounter record(s) will be removed.`,
      `${linkedTodos.length} follow-up activity item(s) will be removed.`,
    ];
    if (linkedCalendarCount > 0 && accessToken) {
      details.push(
        `${linkedCalendarCount} linked Google Calendar event(s) will also be deleted.`
      );
    }

    setConfirmState({
      title: `Permanently delete ${disciple.firstName} ${disciple.lastName}?`,
      description:
        'This action cannot be undone. Consider archiving instead if you want to keep their historical records.',
      details,
      confirmLabel: 'Delete Permanently',
      destructive: true,
      onConfirm: async () => {
        if (accessToken && linkedCalendarCount > 0) {
          for (const t of linkedTodos) {
            if (t.googleCalendarEventId) {
              try {
                await deleteCalendarEvent(accessToken, t.googleCalendarEventId);
              } catch (err) {
                console.error('Failed to delete calendar event:', err);
              }
            }
          }
        }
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

  // Follow-up Todo CRUD & Google Calendar Confirmation Flow
  const handleOpenNewTodo = (dateStr?: string, discipleId?: string | null) => {
    setEditingTodo(null);
    setTodoDefaultDate(dateStr);
    setTodoDefaultDiscipleId(discipleId ?? null);
    setTodoModalOpen(true);
  };

  const getDiscipleName = (id: string | null) => {
    if (!id) return undefined;
    const found = disciples.find((d) => d.id === id);
    return found ? `${found.firstName} ${found.lastName}` : undefined;
  };

  const handleSaveTodo = (payload: TodoFormSubmitPayload) => {
    const nowIso = new Date().toISOString();
    const discipleName = getDiscipleName(payload.discipleId);

    if (editingTodo) {
      const updatedLocal: FollowUpTodo = {
        ...editingTodo,
        discipleId: payload.discipleId,
        activityType: payload.activityType,
        customActivityLabel: payload.customActivityLabel,
        title: payload.title,
        notes: payload.notes,
        dueDate: payload.dueDate,
        dueTime: payload.dueTime,
        recurrence: payload.recurrence,
        reminderMinutes: payload.reminderMinutes,
        updatedAt: nowIso,
      };

      // If Google Calendar sync is enabled, require explicit confirmation before API mutation
      if (payload.syncToCalendar) {
        if (!accessToken) {
          setTodos((prev) =>
            prev.map((t) => (t.id === editingTodo.id ? updatedLocal : t))
          );
          setTodoModalOpen(false);
          setEditingTodo(null);
          showToast('Saved locally. Reconnect Google to sync Calendar reminders.');
          return;
        }

        const isUpdate = Boolean(editingTodo.googleCalendarEventId);
        setTodoModalOpen(false);
        setConfirmState({
          title: isUpdate
            ? 'Update Google Calendar reminder?'
            : 'Create Google Calendar reminder?',
          description: isUpdate
            ? 'Discipler will update this event on your primary Google Calendar.'
            : 'Discipler will add this follow-up reminder to your primary Google Calendar.',
          details: [
            `Event: ${payload.title}`,
            `Date: ${formatFullDate(payload.dueDate)}${
              payload.dueTime ? ` at ${formatTime12h(payload.dueTime)}` : ' (All day)'
            }`,
            `Recurrence: ${formatRecurrenceLabel(payload.recurrence)}`,
            `Reminder: ${payload.reminderMinutes} minutes before`,
          ],
          confirmLabel: isUpdate ? 'Update Calendar Event' : 'Add to Google Calendar',
          onConfirm: async () => {
            try {
              if (isUpdate && editingTodo.googleCalendarEventId) {
                await updateCalendarEvent(
                  accessToken,
                  editingTodo.googleCalendarEventId,
                  updatedLocal,
                  discipleName
                );
                setTodos((prev) =>
                  prev.map((t) => (t.id === editingTodo.id ? updatedLocal : t))
                );
                showToast('Activity and Google Calendar event updated.');
              } else {
                const created = await createCalendarEvent(
                  accessToken,
                  updatedLocal,
                  discipleName
                );
                setTodos((prev) =>
                  prev.map((t) =>
                    t.id === editingTodo.id
                      ? { ...updatedLocal, googleCalendarEventId: created.id }
                      : t
                  )
                );
                showToast('Activity updated and added to Google Calendar.');
              }
              const now = new Date();
              const grid = getMonthGridDays(now.getFullYear(), now.getMonth());
              refreshGoogleCalendarRange(
                grid[0].dateStr,
                grid[grid.length - 1].dateStr
              );
            } catch (err: any) {
              setTodos((prev) =>
                prev.map((t) => (t.id === editingTodo.id ? updatedLocal : t))
              );
              showToast(
                err?.message ||
                  'Saved activity locally, but Google Calendar update failed.'
              );
            } finally {
              setConfirmState(null);
              setEditingTodo(null);
            }
          },
        });
        return;
      }

      setTodos((prev) =>
        prev.map((t) => (t.id === editingTodo.id ? updatedLocal : t))
      );
      setTodoModalOpen(false);
      setEditingTodo(null);
      showToast('Follow-up activity updated.');
      return;
    }

    // Creating a new Todo
    const newTodo: FollowUpTodo = {
      id: makeId('todo'),
      discipleId: payload.discipleId,
      activityType: payload.activityType,
      customActivityLabel: payload.customActivityLabel,
      title: payload.title,
      notes: payload.notes,
      dueDate: payload.dueDate,
      dueTime: payload.dueTime,
      recurrence: payload.recurrence,
      completed: false,
      reminderMinutes: payload.reminderMinutes,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (payload.syncToCalendar && accessToken) {
      setTodoModalOpen(false);
      setConfirmState({
        title: 'Create Google Calendar reminder?',
        description:
          'Discipler will save this follow-up activity and create a corresponding reminder event on your primary Google Calendar.',
        details: [
          `Event: ${payload.title}`,
          `Date: ${formatFullDate(payload.dueDate)}${
            payload.dueTime ? ` at ${formatTime12h(payload.dueTime)}` : ' (All day)'
          }`,
          `Recurrence: ${formatRecurrenceLabel(payload.recurrence)}`,
          `Reminder: ${payload.reminderMinutes} minutes before`,
        ],
        confirmLabel: 'Create Reminder Event',
        onConfirm: async () => {
          try {
            const created = await createCalendarEvent(
              accessToken,
              newTodo,
              discipleName
            );
            setTodos((prev) => [
              { ...newTodo, googleCalendarEventId: created.id },
              ...prev,
            ]);
            showToast('Follow-up added and synced to Google Calendar.');
            const now = new Date();
            const grid = getMonthGridDays(now.getFullYear(), now.getMonth());
            refreshGoogleCalendarRange(
              grid[0].dateStr,
              grid[grid.length - 1].dateStr
            );
          } catch (err: any) {
            setTodos((prev) => [newTodo, ...prev]);
            showToast(
              err?.message ||
                'Saved activity locally, but could not create Google Calendar event.'
            );
          } finally {
            setConfirmState(null);
          }
        },
      });
      return;
    }

    setTodos((prev) => [newTodo, ...prev]);
    setTodoModalOpen(false);
    showToast(
      payload.syncToCalendar && !accessToken
        ? 'Follow-up saved locally. Reconnect Google to sync Calendar.'
        : 'Follow-up activity added.'
    );
  };

  const handleSyncExistingTodoToCalendar = (todo: FollowUpTodo) => {
    if (!accessToken) {
      showToast('Please reconnect Google first to sync with Google Calendar.');
      handleGoogleSignIn();
      return;
    }

    const discipleName = getDiscipleName(todo.discipleId);
    setConfirmState({
      title: 'Add reminder to Google Calendar?',
      description:
        'Discipler will create a Google Calendar event for this follow-up activity with a reminder.',
      details: [
        `Event: ${todo.title}`,
        `Date: ${formatFullDate(todo.dueDate)}${
          todo.dueTime ? ` at ${formatTime12h(todo.dueTime)}` : ' (All day)'
        }`,
        `Recurrence: ${formatRecurrenceLabel(todo.recurrence)}`,
      ],
      confirmLabel: 'Create Calendar Event',
      onConfirm: async () => {
        try {
          const created = await createCalendarEvent(accessToken, todo, discipleName);
          setTodos((prev) =>
            prev.map((t) =>
              t.id === todo.id ? { ...t, googleCalendarEventId: created.id } : t
            )
          );
          showToast('Google Calendar reminder created.');
          const now = new Date();
          const grid = getMonthGridDays(now.getFullYear(), now.getMonth());
          refreshGoogleCalendarRange(
            grid[0].dateStr,
            grid[grid.length - 1].dateStr
          );
        } catch (err: any) {
          showToast(err?.message || 'Could not create Google Calendar event.');
        } finally {
          setConfirmState(null);
        }
      },
    });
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
    const hasCal = Boolean(todo.googleCalendarEventId);
    setConfirmState({
      title: 'Delete follow-up activity?',
      description:
        hasCal && accessToken
          ? 'This will delete the activity from Discipler and also remove the linked event from your Google Calendar.'
          : 'This will permanently delete this follow-up activity.',
      details: [`Activity: ${todo.title}`],
      confirmLabel: 'Delete Activity',
      destructive: true,
      onConfirm: async () => {
        if (hasCal && accessToken && todo.googleCalendarEventId) {
          try {
            await deleteCalendarEvent(accessToken, todo.googleCalendarEventId);
          } catch (err) {
            console.error('Failed to remove Google Calendar event:', err);
          }
        }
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

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-sm text-slate-500">Loading Discipler...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <SignInScreen
        onSignIn={handleGoogleSignIn}
        isSigningIn={isSigningIn}
        errorMessage={authError}
      />
    );
  }

  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'today', label: 'Today', icon: CheckSquare, badge: todayBadgeCount },
    { id: 'people', label: 'People', icon: Users },
    { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
    { id: 'analytics', label: 'Overview', icon: BarChart3 },
  ];

  const pageHeading: Record<NavTab, { title: string; subtitle: string }> = {
    today: {
      title: 'Daily Follow-Up',
      subtitle: formatFullDate(today),
    },
    people: {
      title: 'Disciples Directory',
      subtitle: 'Search, filter, and review everyone you have encountered',
    },
    calendar: {
      title: 'Evangelism & Follow-Up Calendar',
      subtitle: 'Select any day to view people encountered, todos, and Google Calendar',
    },
    analytics: {
      title: 'Personal Overview',
      subtitle: 'Spiritual status distribution, recent encounters, and upcoming follow-ups',
    },
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="lg:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-4 sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileNavOpen((o) => !o)}
            aria-label="Toggle navigation"
            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <span className="font-display text-base font-bold text-slate-900 whitespace-nowrap">
            Discipler
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleOpenNewDisciple()}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#1E3A5F] rounded-lg whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add Person
          </button>
        </div>
      </header>

      {/* Sidebar Navigation */}
      <aside
        className={`${
          mobileNavOpen ? 'block' : 'hidden'
        } lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-20`}
      >
        <div className="px-6 py-5 border-b border-slate-200 hidden lg:block">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900">
            Discipler
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          {!accessToken && (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isSigningIn}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1E3A5F] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSigningIn ? 'animate-spin' : ''}`} />
              Reconnect Calendar &amp; Contacts
            </button>
          )}

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate">
                {user.displayName || 'Authenticated User'}
              </p>
              <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign out"
              aria-label="Sign out"
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Desktop Top Header */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 hidden lg:flex items-center justify-between gap-8">
          <div>
            <h1 className="font-display text-lg font-semibold text-slate-900">
              {pageHeading[activeTab].title}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {pageHeading[activeTab].subtitle}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenNewTodo()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              New Follow-Up
            </button>
            <button
              type="button"
              onClick={() => handleOpenNewDisciple()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Add Person
            </button>
          </div>
        </header>

        {/* Workspace Connection Reminder Banner if access token is absent after reload */}
        {!accessToken && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-amber-900">
              Reconnect Google to sync new reminders to Google Calendar and import from Google Contacts.
            </p>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isSigningIn}
              className="px-3 py-1 text-xs font-semibold text-amber-950 bg-white border border-amber-300 hover:bg-amber-100 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {isSigningIn ? 'Connecting...' : 'Reconnect Google'}
            </button>
          </div>
        )}

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
          {activeTab === 'today' && (
            <TodayView
              disciples={disciples}
              todos={todos}
              hasGoogleToken={Boolean(accessToken)}
              onOpenNewDisciple={() => handleOpenNewDisciple()}
              onOpenNewTodo={() => handleOpenNewTodo()}
              onQuickCreateTodo={handleSaveTodo}
              onToggleTodo={handleToggleTodo}
              onEditTodo={(todo) => {
                setEditingTodo(todo);
                setTodoModalOpen(true);
              }}
              onDeleteTodo={handleDeleteTodo}
              onSyncTodoToCalendar={handleSyncExistingTodoToCalendar}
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
              googleEvents={googleEvents}
              googleEventsLoading={googleEventsLoading}
              googleEventsError={googleEventsError}
              hasGoogleToken={Boolean(accessToken)}
              onRefreshGoogleEvents={refreshGoogleCalendarRange}
              onRequestReconnect={handleGoogleSignIn}
              onAddPersonForDate={(dateStr) => handleOpenNewDisciple(dateStr)}
              onAddTodoForDate={(dateStr) => handleOpenNewTodo(dateStr, null)}
              onToggleTodo={handleToggleTodo}
              onSelectDisciple={(id) => setSelectedDiscipleId(id)}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView
              disciples={disciples}
              encounters={encounters}
              todos={todos}
              onSelectDisciple={(id) => setSelectedDiscipleId(id)}
            />
          )}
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
        onSyncTodoToCalendar={handleSyncExistingTodoToCalendar}
      />

      {/* Add / Edit Disciple Modal */}
      <DiscipleModal
        open={discipleModalOpen}
        editingDisciple={editingDisciple}
        defaultDate={discipleDefaultDate}
        existingDisciples={disciples}
        accessToken={accessToken}
        onRequestReconnect={handleGoogleSignIn}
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
        hasGoogleToken={Boolean(accessToken)}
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
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-lg shadow-lg flex items-center justify-between gap-3"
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
