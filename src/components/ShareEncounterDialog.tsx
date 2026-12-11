import { useRef, useState } from 'react';
import { Copy, Share2, X } from 'lucide-react';
import type { Encounter } from '../types/discipler';
import { useDialogFocus } from './useDialogFocus';

const reportSections = ['Saved', 'Filled', 'Gifts', 'Miracles'] as const;
type ReportTemplate = 'full' | typeof reportSections[number];

export function ShareEncounterDialog({ encounter, onClose }: { encounter: Encounter; onClose: () => void }) {
  const [template, setTemplate] = useState<ReportTemplate>('full');
  const [reporter, setReporter] = useState('Edozie');
  const [draft, setDraft] = useState('');
  const [feedback, setFeedback] = useState('');
  const textRef = useRef<HTMLTextAreaElement>(null);
  const dialogRef = useDialogFocus(true, onClose);
  const text = draft.trim();
  const nativeShareAvailable = typeof navigator.share === 'function';

  function useTemplate() {
    const sections = template === 'full' ? reportSections : [template];
    setDraft([
      'Encounter report',
      'Reported by ' + reporter.trim(),
      sections.map((section) => section + ': ').join('\n'),
      'Thank you for the privilege to serve.',
    ].join('\n\n'));
    setFeedback('Template added. Fill in the outcomes you want to share.');
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback('Copied. Paste it into any social app.');
    } catch {
      textRef.current?.select();
      setFeedback('Text selected. Copy it with your browser or keyboard.');
    }
  }

  async function share() {
    try {
      await navigator.share({ text });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setFeedback('Sharing is unavailable here. Copy the text to share it.');
    }
  }

  return (
    <div ref={dialogRef} className="brand-scrim fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="share-encounter-title">
      <div className="brand-dialog w-full max-w-lg max-h-[90dvh] overflow-auto">
        <div className="schedule-hero flex items-start justify-between gap-4 p-5">
          <div>
            <h2 id="share-encounter-title" className="font-display text-2xl font-bold">Share encounter</h2>
            <p className="mt-1 text-sm text-slate-600">Only the text you review below will be shared.</p>
          </div>
          <button type="button" className="icon-action" aria-label="Close share dialog" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="space-y-3 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold">
              Report template
              <select
                className="mt-1 block w-full rounded-xl border border-slate-300 bg-white p-2 text-sm"
                value={template}
                onChange={(event) => setTemplate(event.target.value as ReportTemplate)}
              >
                <option value="full">Full encounter report</option>
                {reportSections.map((section) => <option key={section} value={section}>{section}</option>)}
              </select>
            </label>
            <label className="block text-sm font-semibold">
              Your name
              <input
                className="mt-1 block w-full rounded-xl border border-slate-300 bg-white p-2 text-sm"
                value={reporter}
                onChange={(event) => setReporter(event.target.value)}
                autoComplete="name"
              />
            </label>
          </div>
          <button type="button" className="brand-secondary" disabled={!reporter.trim()} onClick={useTemplate}>
            {draft.trim() ? 'Replace draft with template' : 'Use template'}
          </button>
          <label htmlFor="encounter-share-text" className="block text-sm font-semibold">What would you like to share?</label>
          <textarea
            id="encounter-share-text"
            data-initial-focus
            ref={textRef}
            rows={5}
            className="w-full resize-y rounded-xl border border-slate-300 bg-white p-3 text-sm"
            placeholder="Write a few words about the encounter…"
            value={draft}
            onChange={(event) => { setDraft(event.target.value); setFeedback(''); }}
          />
          <p className="text-xs text-slate-600">Get permission before sharing someone’s name, story, or prayer request.</p>
          {!draft && encounter.notes && (
            <button type="button" className="brand-link !px-0" onClick={() => setDraft(encounter.notes)}>Use encounter notes as a draft</button>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={!text} className="brand-action" onClick={copy}><Copy size={16} /> Copy for social media</button>
            {nativeShareAvailable && (
              <button type="button" disabled={!text} className="brand-secondary" onClick={share}><Share2 size={16} /> Share to an app</button>
            )}
          </div>
          <p role="status" className="text-sm text-slate-600">{feedback}</p>
        </div>
      </div>
    </div>
  );
}
