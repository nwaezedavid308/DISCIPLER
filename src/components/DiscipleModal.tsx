import React, { useEffect, useMemo, useState } from 'react';
import { useDialogFocus } from './useDialogFocus';
import {
  AlertCircle,
  BookUser,
  Check,
  Loader2,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  Disciple,
  DiscipleStatus,
  GoogleContactItem,
  PRIORITY_CONFIG,
  PRIORITY_ORDER,
  PriorityLevel,
  STATUS_CONFIG,
  STATUS_ORDER,
} from '../types/discipler';
import { fetchGoogleContacts } from '../services/googleWorkspace';
import { getTodayDateStr } from '../utils/dateUtils';
import { findPotentialDuplicates } from '../utils/storage';

export interface DiscipleFormSubmitPayload {
  firstName: string;
  lastName: string;
  priority: PriorityLevel;
  status: DiscipleStatus;
  evangelismDate: string;
  phone?: string;
  email?: string;
  location?: string;
  additionalInfo?: string;
  encounterNotes?: string;
}

interface DiscipleModalProps {
  open: boolean;
  editingDisciple: Disciple | null;
  defaultDate?: string;
  existingDisciples: Disciple[];
  accessToken: string | null;
  onRequestReconnect: () => void;
  onSelectExistingDisciple: (discipleId: string) => void;
  onClose: () => void;
  onSubmit: (payload: DiscipleFormSubmitPayload) => void;
}

export const DiscipleModal: React.FC<DiscipleModalProps> = ({
  open,
  editingDisciple,
  defaultDate,
  existingDisciples,
  accessToken,
  onRequestReconnect,
  onSelectExistingDisciple,
  onClose,
  onSubmit,
}) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('Blue');
  const [status, setStatus] = useState<DiscipleStatus>('Unbeliever');
  const [evangelismDate, setEvangelismDate] = useState(getTodayDateStr());
  const [encounterNotes, setEncounterNotes] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Google Contacts picker state
  const [showContactsPanel, setShowContactsPanel] = useState(false);
  const [contactsQuery, setContactsQuery] = useState('');
  const [contacts, setContacts] = useState<GoogleContactItem[]>([]);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [contactsError, setContactsError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setValidationError(null);
    setShowContactsPanel(false);
    setContactsQuery('');
    setContactsError(null);

    if (editingDisciple) {
      setFirstName(editingDisciple.firstName);
      setLastName(editingDisciple.lastName);
      setPriority(editingDisciple.priority);
      setStatus(editingDisciple.status);
      setEvangelismDate(editingDisciple.evangelismDate);
      setPhone(editingDisciple.phone || '');
      setEmail(editingDisciple.email || '');
      setLocation(editingDisciple.location || '');
      setAdditionalInfo(editingDisciple.additionalInfo || '');
      setEncounterNotes('');
    } else {
      setFirstName('');
      setLastName('');
      setPriority('Blue');
      setStatus('Unbeliever');
      setEvangelismDate(defaultDate || getTodayDateStr());
      setEncounterNotes('');
      setPhone('');
      setEmail('');
      setLocation('');
      setAdditionalInfo('');
    }
  }, [open, editingDisciple, defaultDate]);

  const loadContacts = async (queryText?: string) => {
    if (!accessToken) {
      setContactsError('Reconnect Google to browse your Google Contacts.');
      return;
    }
    setContactsLoading(true);
    setContactsError(null);
    try {
      const list = await fetchGoogleContacts(accessToken, queryText);
      setContacts(list);
    } catch (err: any) {
      setContactsError(
        err?.message || 'Unable to load Google Contacts. Please reconnect and try again.'
      );
    } finally {
      setContactsLoading(false);
    }
  };

  useEffect(() => {
    if (!open || !showContactsPanel) return;
    const handle = setTimeout(() => {
      loadContacts(contactsQuery);
    }, 220);
    return () => clearTimeout(handle);
  }, [showContactsPanel, contactsQuery, open, accessToken]);

  const duplicates = useMemo(() => {
    return findPotentialDuplicates(existingDisciples, {
      firstName,
      lastName,
      email,
      phone,
      excludeId: editingDisciple?.id,
    });
  }, [existingDisciples, firstName, lastName, email, phone, editingDisciple]);

  const dialogRef = useDialogFocus(open, onClose);
  if (!open) return null;

  const handleImportContact = (contact: GoogleContactItem) => {
    setFirstName(contact.firstName);
    setLastName(contact.lastName);
    if (contact.email) setEmail(contact.email);
    if (contact.phone) setPhone(contact.phone);
    if (contact.address) setLocation(contact.address);
    setShowContactsPanel(false);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim()) {
      setValidationError('First name is required.');
      return;
    }
    if (!lastName.trim()) {
      setValidationError('Last name is required.');
      return;
    }
    if (!evangelismDate) {
      setValidationError('Evangelism / encounter date is required.');
      return;
    }
    if (!editingDisciple && !encounterNotes.trim()) {
      setValidationError('Encounter notes are required when adding a person.');
      return;
    }

    onSubmit({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      priority,
      status,
      evangelismDate,
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      location: location.trim() || undefined,
      additionalInfo: additionalInfo.trim() || undefined,
      encounterNotes: encounterNotes.trim() || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center brand-scrim px-4 py-6 overflow-y-auto"
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="disciple-modal-title"
    >
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2
              id="disciple-modal-title"
              className="font-display text-lg font-semibold text-slate-900"
            >
              {editingDisciple ? 'Edit Disciple' : 'Add Person Met'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {editingDisciple
                ? 'Update profile details, priority, and spiritual status.'
                : 'Record who you met, what was discussed, and assign follow-up priority.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!editingDisciple && (
              <button
                type="button"
                onClick={() => setShowContactsPanel((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <BookUser className="w-3.5 h-3.5" />
                {showContactsPanel ? 'Hide Google Contacts' : 'Import from Google Contacts'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {showContactsPanel && (
          <div className="px-6 py-4 bg-slate-50 border-b border-slate-200">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={contactsQuery}
                  onChange={(e) => setContactsQuery(e.target.value)}
                  placeholder="Search your Google Contacts by name, email, or phone..."
                  className="w-full pl-8 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              {!accessToken && (
                <button
                  type="button"
                  onClick={onRequestReconnect}
                  className="px-3 py-1.5 text-xs font-medium text-[var(--brand-on-primary)] bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] rounded-lg whitespace-nowrap shrink-0"
                >
                  Reconnect Google
                </button>
              )}
            </div>

            {contactsLoading ? (
              <div className="flex items-center gap-2 text-xs text-slate-500 py-3">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Loading Google Contacts...
              </div>
            ) : contactsError ? (
              <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-center justify-between gap-3">
                <span>{contactsError}</span>
                {!accessToken && (
                  <button
                    type="button"
                    onClick={onRequestReconnect}
                    className="font-semibold underline whitespace-nowrap shrink-0"
                  >
                    Connect now
                  </button>
                )}
              </div>
            ) : contacts.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                No matching Google Contacts found.
              </p>
            ) : (
              <div className="max-h-44 overflow-y-auto divide-y divide-slate-200 bg-white border border-slate-200 rounded-lg">
                {contacts.map((c) => (
                  <button
                    key={c.resourceName}
                    type="button"
                    onClick={() => handleImportContact(c)}
                    className="w-full text-left px-3 py-2 hover:bg-slate-50 flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {c.displayName}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {[c.phone, c.email].filter(Boolean).join(' · ') || 'No phone or email'}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-[var(--brand-link)] whitespace-nowrap shrink-0">
                      Select
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {validationError && (
            <div
              role="alert"
              className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {duplicates.length > 0 && (
            <div className="px-3.5 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
              <p className="font-semibold">Possible duplicate person detected</p>
              <p className="mt-0.5 text-amber-800">
                You already have{' '}
                {duplicates.map((d, idx) => (
                  <React.Fragment key={d.id}>
                    {idx > 0 && ', '}
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectExistingDisciple(d.id);
                      }}
                      className="font-semibold underline hover:text-amber-950"
                    >
                      {d.firstName} {d.lastName}
                    </button>
                  </React.Fragment>
                ))}{' '}
                recorded. You can open their profile to add a new encounter, or continue if this is someone else.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                First Name <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="e.g., David"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Last Name <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="e.g., Okafor"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Evangelism / Encounter Date <span className="text-red-600">*</span>
              </label>
              <input
                type="date"
                required
                value={evangelismDate}
                onChange={(e) => setEvangelismDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Phone Number <span className="text-slate-400">(optional)</span>
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 000-0000"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              Follow-Up Priority <span className="text-red-600">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {PRIORITY_ORDER.map((level) => {
                const cfg = PRIORITY_CONFIG[level];
                const active = priority === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setPriority(level)}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg border text-left transition-colors ${
                      active
                        ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                    title={cfg.description}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: cfg.hex }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-medium text-slate-900 truncate">
                        {level}
                      </span>
                    </span>
                    {active && <Check className="w-3.5 h-3.5 text-slate-900 shrink-0" />}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              {priority}: {PRIORITY_CONFIG[priority].label} — {PRIORITY_CONFIG[priority].description}.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              Spiritual Status <span className="text-red-600">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {STATUS_ORDER.map((st) => {
                const cfg = STATUS_CONFIG[st];
                const active = status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatus(st)}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg border text-left transition-colors ${
                      active
                        ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: cfg.hex }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-medium text-slate-900 truncate">
                        {cfg.label}
                      </span>
                    </span>
                    {active && <Check className="w-3.5 h-3.5 text-slate-900 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {!editingDisciple && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Encounter Notes <span className="text-red-600">*</span>
              </label>
              <textarea
                required
                rows={3}
                value={encounterNotes}
                onChange={(e) => setEncounterNotes(e.target.value)}
                placeholder="What did you share or discuss? Any prayer requests, Scripture passages, or open questions?"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Email Address <span className="text-slate-400">(optional)</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Location / Address <span className="text-slate-400">(optional)</span>
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Where you met or neighborhood"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Additional Personal Information <span className="text-slate-400">(optional)</span>
            </label>
            <textarea
              rows={2}
              value={additionalInfo}
              onChange={(e) => setAdditionalInfo(e.target.value)}
              placeholder="Background details, work schedule, or context helpful for caring well..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="flex items-start gap-2 text-xs text-slate-500 pt-1">
            <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <span>
              Record only information helpful for prayer and respectful personal follow-up.
            </span>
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
              className="px-4 py-2 text-sm font-medium text-[var(--brand-on-primary)] bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {editingDisciple ? 'Save Changes' : 'Save Disciple'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
