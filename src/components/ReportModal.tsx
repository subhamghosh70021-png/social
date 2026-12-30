import React, { useState } from 'react';
import { ShieldAlert, X } from 'lucide-react';
import { REPORT_CATEGORIES, REPORT_PRIORITY_MAP } from '../types';

interface ReportModalProps {
  isOpen: boolean;
  targetLabel: string;
  onClose: () => void;
  onSubmit: (category: string, details: string) => Promise<void>;
}

export function ReportModal({ isOpen, targetLabel, onClose, onSubmit }: ReportModalProps) {
  const [category, setCategory] = useState<string>(REPORT_CATEGORIES[0]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const priority = REPORT_PRIORITY_MAP[category] || 'normal';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await onSubmit(category, details);
      setDetails('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#100E0E]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[var(--danger)]" />
            <h2 id="report-modal-title" className="text-sm font-semibold text-[var(--text-primary)]">
              Report content
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-[var(--text-muted)] line-clamp-2">
            Reporting: <span className="text-[var(--text-primary)] font-medium">{targetLabel}</span>
          </p>

          <div>
            <label htmlFor="report-category" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Violation category
            </label>
            <select
              id="report-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] text-[var(--text-primary)]"
            >
              {REPORT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
              Queue priority: <span className="font-semibold capitalize text-[var(--text-secondary)]">{priority}</span>
              {' · '}
              {priority === 'critical'
                ? 'Target first review: 1 hour'
                : priority === 'high'
                  ? 'Target first review: 6 hours'
                  : priority === 'normal'
                    ? 'Target first review: 24 hours'
                    : 'Target first review: 72 hours'}
            </p>
          </div>

          <div>
            <label htmlFor="report-details" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Additional context (optional)
            </label>
            <textarea
              id="report-details"
              rows={3}
              maxLength={1000}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Briefly describe what violates guidelines without repeating private info."
              className="w-full px-3 py-2 text-sm rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] text-[var(--text-primary)] resize-y"
            />
          </div>

          <p className="text-[11px] text-[var(--text-muted)]">
            Your identity is never shared with the reported user. Disagreement or respectful criticism of campus policies is allowed and will not be removed.
          </p>

          {error && <p className="text-xs text-[var(--danger)]">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-alt)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-[#AD1F1A] dark:bg-[#FF6B6B] text-white dark:text-[#100E0E] text-xs font-semibold hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? 'Submitting…' : 'Submit report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
