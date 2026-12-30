import React, { useState } from 'react';
import { Check, RefreshCw, X } from 'lucide-react';
import { generateAnonymousHandle, isDisposableEmail, validateHandle } from '../types';
import { AnonAvatar } from './AnonAvatar';
import { BrandLogo } from './BrandLogo';

interface AuthOnboardingModalProps {
  isOpen: boolean;
  mode: 'guest_prompt' | 'onboarding';
  pendingEmail?: string;
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
  onCompleteOnboarding: (handle: string, avatarSeed: string) => Promise<void>;
}

export function AuthOnboardingModal({
  isOpen,
  mode,
  pendingEmail,
  onClose,
  onGoogleSignIn,
  onCompleteOnboarding,
}: AuthOnboardingModalProps) {
  const [suggested, setSuggested] = useState(() => generateAnonymousHandle());
  const [customHandle, setCustomHandle] = useState(suggested.handle);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleReroll = () => {
    const next = generateAnonymousHandle();
    setSuggested(next);
    setCustomHandle(next.handle);
    setError('');
  };

  const handleSignIn = async () => {
    setSubmitting(true);
    setError('');
    try {
      await onGoogleSignIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinishOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (pendingEmail && isDisposableEmail(pendingEmail)) {
      setError('Disposable email domains are not permitted on ss-social.');
      return;
    }

    const validationError = validateHandle(customHandle);
    if (validationError) {
      setError(validationError);
      return;
    }

    if (!ageConfirmed || !termsAccepted) {
      setError('Please confirm age eligibility (18+) and accept community guidelines.');
      return;
    }

    setSubmitting(true);
    try {
      await onCompleteOnboarding(customHandle.trim(), suggested.avatarSeed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your anonymous profile.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#100E0E]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo size="sm" showWordmark={false} />
            <h2 id="auth-modal-title" className="text-base font-semibold text-[var(--text-primary)] truncate">
              {mode === 'guest_prompt' ? 'Sign in to ss-social' : 'Choose your handle'}
            </h2>
          </div>
          {mode === 'guest_prompt' && (
            <button
              onClick={onClose}
              aria-label="Close modal"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)] transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-6">
          {mode === 'guest_prompt' ? (
            <div className="space-y-5">
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Sign in to post, vote, comment, and create polls. Your name and email are never shown publicly.
              </p>

              {error && (
                <p className="text-xs text-[var(--danger)]" role="alert">
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={handleSignIn}
                disabled={submitting}
                className="brand-btn w-full py-2.5 px-4 rounded-xl text-sm font-semibold disabled:opacity-60 transition-opacity hover:opacity-95 flex items-center justify-center gap-2 shadow-sm"
              >
                {submitting ? 'Opening sign-in…' : 'Continue with Google'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleFinishOnboarding} className="space-y-5">
              <div className="flex items-center gap-4 p-4 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]">
                <AnonAvatar seed={suggested.avatarSeed} handle={customHandle || suggested.handle} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-[var(--text-muted)]">Public anonymous preview</p>
                  <p className="text-base font-semibold text-[var(--text-primary)] truncate">
                    {customHandle || suggested.handle}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Can be changed once every 30 days
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleReroll}
                  title="Generate another handle"
                  className="p-2 rounded-lg text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors shrink-0"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label htmlFor="handle-input" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Anonymous handle
                </label>
                <input
                  id="handle-input"
                  type="text"
                  value={customHandle}
                  maxLength={28}
                  onChange={(e) => {
                    setCustomHandle(e.target.value);
                    setError('');
                  }}
                  placeholder="SilentFox42"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                />
                <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                  Avoid using your real name or contact info.
                </p>
              </div>

              <div className="space-y-3 text-xs text-[var(--text-secondary)]">
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={ageConfirmed}
                    onChange={(e) => setAgeConfirmed(e.target.checked)}
                    className="mt-0.5 rounded border-[var(--border-strong)] accent-[#D90046] dark:accent-[#FA0050]"
                  />
                  <span>I confirm that I am 18 or older.</span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-0.5 rounded border-[var(--border-strong)] accent-[#D90046] dark:accent-[#FA0050]"
                  />
                  <span>I agree to the Community Guidelines.</span>
                </label>
              </div>

              {error && (
                <p className="text-xs text-[var(--danger)]" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="brand-btn w-full py-2.5 px-4 rounded-xl text-sm font-semibold disabled:opacity-60 transition-opacity hover:opacity-95 flex items-center justify-center gap-2 shadow-sm"
              >
                <Check className="w-4 h-4" />
                {submitting ? 'Saving identity…' : 'Enter ss-social'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
