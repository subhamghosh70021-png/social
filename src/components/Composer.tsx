import React, { useEffect, useState } from 'react';
import { BarChart3, EyeOff, FileText, Image as ImageIcon, Plus, Send, Trash2, X } from 'lucide-react';
import { CONTENT_LIMITS, Category, PostType, PublicProfile } from '../types';
import { AnonAvatar } from './AnonAvatar';

interface ComposerProps {
  profile: PublicProfile | null;
  defaultMode?: 'post' | 'confession' | 'poll';
  compact?: boolean;
  onRequireAuth: () => void;
  onSubmit: (payload: {
    type: PostType;
    category: Category;
    title: string;
    body: string;
    imageUrl: string;
    imageAlt: string;
    isConfession: boolean;
    pollQuestion: string;
    pollOptions: string[];
    pollMultiple: boolean;
    pollDurationHours: number;
  }) => Promise<void>;
}

const DRAFT_KEY = 'ss_social_post_draft_v1';

export function Composer({ profile, defaultMode = 'post', compact = false, onRequireAuth, onSubmit }: ComposerProps) {
  const [expanded, setExpanded] = useState(!compact);
  const [mode, setMode] = useState<'post' | 'confession' | 'poll'>(defaultMode);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [showImageInput, setShowImageInput] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [pollMultiple, setPollMultiple] = useState(false);
  const [pollDurationHours, setPollDurationHours] = useState(48);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [draftNotice, setDraftNotice] = useState('');

  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode]);

  useEffect(() => {
    if (!profile) return;
    try {
      const raw = localStorage.getItem(`${DRAFT_KEY}_${profile.uid}`);
      if (raw) {
        const d = JSON.parse(raw);
        if (d.title) setTitle(d.title);
        if (d.body) setBody(d.body);
      }
    } catch {
      // ignore corrupted draft
    }
  }, [profile]);

  const handleSaveDraft = () => {
    if (!profile) {
      onRequireAuth();
      return;
    }
    try {
      localStorage.setItem(`${DRAFT_KEY}_${profile.uid}`, JSON.stringify({ title, body, mode }));
      setDraftNotice('Draft saved privately on this device');
      window.setTimeout(() => setDraftNotice(''), 2500);
    } catch {
      setError('Could not save draft locally.');
    }
  };

  const handleClearDraft = () => {
    if (profile) localStorage.removeItem(`${DRAFT_KEY}_${profile.uid}`);
    setTitle('');
    setBody('');
    setImageUrl('');
    setImageAlt('');
    setPollQuestion('');
    setPollOptions(['', '']);
    setError('');
  };

  const handleModeSwitch = (next: 'post' | 'confession' | 'poll') => {
    if (!profile) {
      onRequireAuth();
      return;
    }
    setMode(next);
    setExpanded(true);
    setError('');
  };

  const handleAddOption = () => {
    if (pollOptions.length < CONTENT_LIMITS.POLL_OPTIONS_MAX) {
      setPollOptions([...pollOptions, '']);
    }
  };

  const handleRemoveOption = (index: number) => {
    if (pollOptions.length > CONTENT_LIMITS.POLL_OPTIONS_MIN) {
      setPollOptions(pollOptions.filter((_, idx) => idx !== index));
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      onRequireAuth();
      return;
    }

    setError('');
    const trimmedTitle = title.trim();
    const trimmedBody = body.trim();
    const cleanOptions = pollOptions.map((o) => o.trim()).filter(Boolean);

    if (!trimmedTitle && mode !== 'confession') {
      setError('Add a short title to start the thread.');
      return;
    }
    if (!trimmedBody && mode !== 'poll' && !imageUrl.trim()) {
      setError('Write something to share with the campus.');
      return;
    }
    if (mode === 'poll') {
      if (!pollQuestion.trim()) {
        setError('Enter a poll question.');
        return;
      }
      if (cleanOptions.length < 2) {
        setError('Provide at least two poll options.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const type: PostType =
        mode === 'confession'
          ? 'confession'
          : mode === 'poll'
            ? 'poll'
            : imageUrl.trim()
              ? 'image'
              : 'post';

      await onSubmit({
        type,
        category: mode === 'confession' ? 'Confessions' : mode === 'poll' ? 'Polls' : 'General',
        title: trimmedTitle || (mode === 'confession' ? 'Anonymous Confession' : pollQuestion.trim().slice(0, 150)),
        body: trimmedBody,
        imageUrl: imageUrl.trim(),
        imageAlt: imageAlt.trim(),
        isConfession: mode === 'confession',
        pollQuestion: pollQuestion.trim(),
        pollOptions: cleanOptions,
        pollMultiple,
        pollDurationHours,
      });

      handleClearDraft();
      if (compact) setExpanded(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const isConfession = mode === 'confession';

  return (
    <div className="bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] px-4 sm:px-5 py-4">
      <div className="flex items-start gap-3">
        <div className="pt-0.5 shrink-0">
          {profile ? (
            <AnonAvatar
              seed={isConfession ? 'mask' : profile.avatarSeed}
              handle={isConfession ? 'Anonymous Confession' : profile.handle}
              size="md"
              isConfession={isConfession}
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          {!expanded ? (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  if (!profile) {
                    onRequireAuth();
                    return;
                  }
                  setExpanded(true);
                }}
                className="w-full text-left px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] text-sm text-[var(--text-muted)] hover:border-[var(--accent)]/40 hover:bg-[var(--bg-hover)] transition-colors"
              >
                {profile
                  ? `Share a campus thought as ${profile.handle}…`
                  : 'Sign in to post, confess, or create a poll…'}
              </button>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleModeSwitch('post')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-soft)] transition-colors whitespace-nowrap shrink-0"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Discussion
                </button>
                <button
                  type="button"
                  onClick={() => handleModeSwitch('confession')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--confess-ink)] hover:bg-[var(--confess-bg)] transition-colors whitespace-nowrap shrink-0"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  Confession
                </button>
                <button
                  type="button"
                  onClick={() => handleModeSwitch('poll')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-alt)] transition-colors whitespace-nowrap shrink-0"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  Poll
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleFormSubmit} className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="inline-flex items-center p-1 rounded-lg bg-[var(--bg-surface-alt)]">
                  {(
                    [
                      { id: 'post', label: 'Post', icon: FileText },
                      { id: 'confession', label: 'Confession', icon: EyeOff },
                      { id: 'poll', label: 'Poll', icon: BarChart3 },
                    ] as const
                  ).map((tab) => {
                    const Icon = tab.icon;
                    const active = mode === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => handleModeSwitch(tab.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? tab.id === 'confession'
                              ? 'bg-[var(--confess-bg)] text-[var(--confess-ink)] shadow-sm'
                              : 'bg-[var(--bg-surface)] text-[var(--accent-ink)] shadow-sm'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {compact && (
                  <button
                    type="button"
                    onClick={() => setExpanded(false)}
                    aria-label="Collapse composer"
                    className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {isConfession && (
                <p className="text-xs text-[var(--confess-ink)] bg-[var(--confess-bg)] border border-[var(--confess-border)] rounded-lg px-3 py-2">
                  Posting as <span className="font-semibold">Anonymous Confession</span>. Your regular handle, avatar, and post history will not appear publicly. Accounts remain internally accountable for safety violations.
                </p>
              )}

              <input
                type="text"
                value={title}
                maxLength={CONTENT_LIMITS.POST_TITLE_MAX}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  isConfession
                    ? 'Headline for your confession (optional)'
                    : mode === 'poll'
                      ? 'Short context title for this poll'
                      : 'Title (max 150 characters)'
                }
                className="w-full bg-transparent text-sm sm:text-[15px] font-semibold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border-b border-transparent focus:border-[var(--border-strong)] pb-1"
              />

              <textarea
                value={body}
                maxLength={CONTENT_LIMITS.POST_BODY_MAX}
                rows={isConfession ? 4 : 3}
                onChange={(e) => setBody(e.target.value)}
                placeholder={
                  isConfession
                    ? 'Say what you need to say—no harassment, threats, or naming private individuals.'
                    : mode === 'poll'
                      ? 'Optional context or background for voters…'
                      : 'Share details, ask a question, or start a campus discussion…'
                }
                className="w-full bg-transparent text-sm leading-relaxed text-[var(--text-secondary)] placeholder:text-[var(--text-muted)] resize-y"
              />

              {mode === 'poll' && (
                <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-3.5">
                  <input
                    type="text"
                    value={pollQuestion}
                    maxLength={CONTENT_LIMITS.POLL_QUESTION_MAX}
                    onChange={(e) => setPollQuestion(e.target.value)}
                    placeholder="Poll question (max 300 chars)"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                  />
                  <div className="space-y-2">
                    {pollOptions.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={opt}
                          maxLength={120}
                          onChange={(e) => {
                            const next = [...pollOptions];
                            next[idx] = e.target.value;
                            setPollOptions(next);
                          }}
                          placeholder={`Option ${idx + 1}`}
                          className="flex-1 px-3 py-2 text-xs rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                        />
                        {pollOptions.length > 2 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveOption(idx)}
                            aria-label={`Remove option ${idx + 1}`}
                            className="p-2 text-[var(--text-muted)] hover:text-[var(--danger)] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
                    <button
                      type="button"
                      onClick={handleAddOption}
                      disabled={pollOptions.length >= CONTENT_LIMITS.POLL_OPTIONS_MAX}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-ink)] hover:underline disabled:opacity-40"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add option ({pollOptions.length}/10)
                    </button>
                    <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pollMultiple}
                          onChange={(e) => setPollMultiple(e.target.checked)}
                          className="rounded accent-[#D90046] dark:accent-[#FA0050]"
                        />
                        Multiple choice
                      </label>
                      <select
                        value={pollDurationHours}
                        onChange={(e) => setPollDurationHours(Number(e.target.value))}
                        aria-label="Poll duration"
                        className="px-2 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
                      >
                        <option value={24}>1 day</option>
                        <option value={48}>2 days</option>
                        <option value={72}>3 days</option>
                        <option value={168}>7 days</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {showImageInput && mode !== 'poll' && (
                <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--text-secondary)]">Attach image URL</span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowImageInput(false);
                        setImageUrl('');
                        setImageAlt('');
                      }}
                      className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      Remove
                    </button>
                  </div>
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://… (metadata is stripped on upload)"
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                  />
                  <input
                    type="text"
                    value={imageAlt}
                    maxLength={200}
                    onChange={(e) => setImageAlt(e.target.value)}
                    placeholder="Descriptive alt text for accessibility"
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                  />
                </div>
              )}

              {error && (
                <p className="text-xs text-[var(--danger)]" role="alert">
                  {error}
                </p>
              )}

              {draftNotice && (
                <p className="text-xs text-[var(--success)]">{draftNotice}</p>
              )}

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                <div className="flex items-center gap-1">
                  {mode !== 'poll' && (
                    <button
                      type="button"
                      onClick={() => setShowImageInput((v) => !v)}
                      title="Attach image"
                      className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors"
                    >
                      <ImageIcon className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)] transition-colors whitespace-nowrap"
                  >
                    Save draft
                  </button>
                  <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)] ml-1 hidden sm:inline">
                    {body.length}/{CONTENT_LIMITS.POST_BODY_MAX}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 shadow-sm ${
                    isConfession
                      ? 'bg-[#8E2C52] hover:bg-[#742242] text-white dark:bg-[#FF7A9A] dark:hover:bg-[#FF94B4] dark:text-[#100E0E]'
                      : 'brand-btn hover:opacity-95'
                  }`}
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting ? 'Publishing…' : isConfession ? 'Post anonymously' : 'Publish'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
