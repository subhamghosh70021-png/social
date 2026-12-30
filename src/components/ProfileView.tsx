import React, { useState } from 'react';
import { LogOut, RefreshCw, Shield, Trash2 } from 'lucide-react';
import {
  CONTENT_LIMITS,
  PostItem,
  PublicProfile,
  UserPrivate,
  UserRole,
  generateAnonymousHandle,
  validateHandle,
} from '../types';
import { AnonAvatar } from './AnonAvatar';

interface ProfileViewProps {
  profile: PublicProfile;
  privateData: UserPrivate;
  role: UserRole;
  myPosts: PostItem[];
  onUpdateProfile: (updates: { bio?: string; handle?: string; avatarSeed?: string; updateHandleTimestamp?: boolean }) => Promise<void>;
  onUpdatePrivate: (
    updates: Partial<
      Pick<
        UserPrivate,
        | 'blockedUids'
        | 'mutedUids'
        | 'mutedKeywords'
        | 'notifInAppReplies'
        | 'notifInAppModeration'
        | 'allowMessageRequests'
      >
    >
  ) => Promise<void>;
  onSubmitAppeal: (actionId: string, reason: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenPost: (post: PostItem) => void;
}

export function ProfileView({
  profile,
  privateData,
  role,
  myPosts,
  onUpdateProfile,
  onUpdatePrivate,
  onSubmitAppeal,
  onSignOut,
  onOpenPost,
}: ProfileViewProps) {
  const [bio, setBio] = useState(profile.bio);
  const [newHandle, setNewHandle] = useState(profile.handle);
  const [newKeyword, setNewKeyword] = useState('');
  const [appealActionId, setAppealActionId] = useState('');
  const [appealReason, setAppealReason] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const daysSinceChange = Math.floor((Date.now() - profile.lastHandleChangeAt) / 86400000);
  const canChangeHandle = daysSinceChange >= CONTENT_LIMITS.HANDLE_CHANGE_COOLDOWN_DAYS;

  const flash = (msg: string) => {
    setFeedback(msg);
    setError('');
    window.setTimeout(() => setFeedback(''), 3000);
  };

  const handleSaveBio = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onUpdateProfile({ bio: bio.trim() });
      flash('Anonymous bio updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update bio.');
    } finally {
      setSaving(false);
    }
  };

  const handleRename = async () => {
    setError('');
    const err = validateHandle(newHandle);
    if (err) {
      setError(err);
      return;
    }
    if (!canChangeHandle) {
      setError(`Handle can be changed again in ${CONTENT_LIMITS.HANDLE_CHANGE_COOLDOWN_DAYS - daysSinceChange} days.`);
      return;
    }
    setSaving(true);
    try {
      const next = generateAnonymousHandle();
      await onUpdateProfile({ handle: newHandle.trim(), avatarSeed: next.avatarSeed, updateHandleTimestamp: true });
      flash('Anonymous handle updated.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update handle.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddKeyword = async (e: React.FormEvent) => {
    e.preventDefault();
    const word = newKeyword.trim().toLowerCase();
    if (!word || privateData.mutedKeywords.includes(word)) return;
    await onUpdatePrivate({ mutedKeywords: [...privateData.mutedKeywords, word].slice(0, 50) });
    setNewKeyword('');
    flash(`Muted keyword "${word}".`);
  };

  const handleAppeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appealActionId.trim() || appealReason.trim().length < 5) {
      setError('Enter the action ID and a short explanation (min 5 characters).');
      return;
    }
    setSaving(true);
    try {
      await onSubmitAppeal(appealActionId.trim(), appealReason.trim());
      setAppealActionId('');
      setAppealReason('');
      flash('Appeal submitted for independent review.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to submit appeal.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-[var(--bg-surface)] divide-y divide-[var(--border-subtle)] min-h-[75vh]">
      <div className="px-5 py-6 flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <AnonAvatar seed={profile.avatarSeed} handle={profile.handle} size="lg" />
          <div>
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">{profile.handle}</h2>
            <p className="text-xs text-[var(--accent-ink)] font-medium mt-0.5">
              Persistent anonymous identity · {role === 'user' ? 'Community member' : role.replace('_', ' ')}
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              No public follower counts or popularity scores are displayed.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-strong)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-alt)]"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign out
        </button>
      </div>

      {(feedback || error) && (
        <div className={`px-5 py-2.5 text-xs ${error ? 'text-[var(--danger)]' : 'text-[var(--success)]'}`}>
          {error || feedback}
        </div>
      )}

      <div className="px-5 py-5 space-y-5">
        <form onSubmit={handleSaveBio} className="space-y-2.5">
          <label htmlFor="profile-bio" className="block text-xs font-semibold text-[var(--text-primary)]">
            Optional anonymous bio
          </label>
          <textarea
            id="profile-bio"
            rows={2}
            maxLength={CONTENT_LIMITS.BIO_MAX}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share interests or hobbies without revealing your real identity."
            className="w-full px-3.5 py-2 text-sm rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] text-[var(--text-primary)]"
          />
          <button
            type="submit"
            disabled={saving}
            className="px-3.5 py-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold disabled:opacity-50"
          >
            Save bio
          </button>
        </form>

        <div className="space-y-2 pt-3 border-t border-[var(--border-subtle)]">
          <label htmlFor="profile-handle" className="block text-xs font-semibold text-[var(--text-primary)]">
            Change anonymous handle
          </label>
          <div className="flex items-center gap-2 max-w-md">
            <input
              id="profile-handle"
              type="text"
              maxLength={28}
              value={newHandle}
              onChange={(e) => setNewHandle(e.target.value)}
              className="flex-1 px-3 py-2 text-sm rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] text-[var(--text-primary)]"
            />
            <button
              type="button"
              onClick={() => setNewHandle(generateAnonymousHandle().handle)}
              title="Suggest handle"
              className="p-2 rounded-lg border border-[var(--border-strong)] text-[var(--accent)] hover:bg-[var(--accent-soft)]"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!canChangeHandle || saving}
              onClick={handleRename}
              className="px-3.5 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold disabled:opacity-40 whitespace-nowrap"
            >
              Update
            </button>
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            {canChangeHandle
              ? 'You may change your handle once every 30 days. Blocks and moderation history remain tied internally.'
              : `Next handle change available in ${CONTENT_LIMITS.HANDLE_CHANGE_COOLDOWN_DAYS - daysSinceChange} days.`}
          </p>
        </div>
      </div>

      <div className="px-5 py-5 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-[var(--accent)]" />
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">Privacy & Safety Controls</h3>
        </div>
        <p className="text-xs text-[var(--text-muted)]">
          Private account email (never displayed publicly): <span className="font-mono text-[var(--text-secondary)]">{privateData.email}</span>
        </p>

        <div className="space-y-2.5 text-xs text-[var(--text-secondary)]">
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <span>In-app notifications for replies</span>
            <input
              type="checkbox"
              checked={privateData.notifInAppReplies}
              onChange={(e) => onUpdatePrivate({ notifInAppReplies: e.target.checked })}
              className="rounded accent-[#D90046] dark:accent-[#FA0050]"
            />
          </label>
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <span>In-app moderation & appeal updates</span>
            <input
              type="checkbox"
              checked={privateData.notifInAppModeration}
              onChange={(e) => onUpdatePrivate({ notifInAppModeration: e.target.checked })}
              className="rounded accent-[#D90046] dark:accent-[#FA0050]"
            />
          </label>
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <span>Allow anonymous message requests (Phase 2)</span>
            <input
              type="checkbox"
              checked={privateData.allowMessageRequests}
              onChange={(e) => onUpdatePrivate({ allowMessageRequests: e.target.checked })}
              className="rounded accent-[#D90046] dark:accent-[#FA0050]"
            />
          </label>
        </div>

        <div className="pt-2 space-y-2">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Muted keywords</p>
          <form onSubmit={handleAddKeyword} className="flex gap-2 max-w-sm">
            <input
              type="text"
              value={newKeyword}
              onChange={(e) => setNewKeyword(e.target.value)}
              placeholder="Hide posts containing…"
              className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] text-[var(--text-primary)]"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-ink)] text-xs font-semibold"
            >
              Mute
            </button>
          </form>
          {privateData.mutedKeywords.length > 0 && (
            <div className="flex flex-wrap gap-3 text-xs text-[var(--text-secondary)]">
              {privateData.mutedKeywords.map((kw) => (
                <button
                  key={kw}
                  type="button"
                  onClick={() =>
                    onUpdatePrivate({ mutedKeywords: privateData.mutedKeywords.filter((k) => k !== kw) })
                  }
                  className="inline-flex items-center gap-1 hover:text-[var(--danger)]"
                >
                  <span>{kw}</span>
                  <Trash2 className="w-3 h-3" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-6 text-xs text-[var(--text-muted)] pt-1">
          <span>
            Blocked accounts: <span className="font-mono text-[var(--text-primary)]">{privateData.blockedUids.length}</span>
            {privateData.blockedUids.length > 0 && (
              <button
                type="button"
                onClick={() => onUpdatePrivate({ blockedUids: [] })}
                className="ml-2 underline hover:text-[var(--accent-ink)]"
              >
                Clear
              </button>
            )}
          </span>
          <span>
            Muted accounts: <span className="font-mono text-[var(--text-primary)]">{privateData.mutedUids.length}</span>
            {privateData.mutedUids.length > 0 && (
              <button
                type="button"
                onClick={() => onUpdatePrivate({ mutedUids: [] })}
                className="ml-2 underline hover:text-[var(--accent-ink)]"
              >
                Clear
              </button>
            )}
          </span>
        </div>
      </div>

      <form onSubmit={handleAppeal} className="px-5 py-5 space-y-3">
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">Appeal a moderation decision</h3>
        <p className="text-xs text-[var(--text-muted)]">
          Appeals are reviewed independently by a different senior moderator (7-day operational target).
        </p>
        <input
          type="text"
          value={appealActionId}
          onChange={(e) => setAppealActionId(e.target.value)}
          placeholder="Moderation action ID"
          className="w-full max-w-sm px-3 py-2 text-xs rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] text-[var(--text-primary)]"
        />
        <textarea
          rows={2}
          maxLength={1500}
          value={appealReason}
          onChange={(e) => setAppealReason(e.target.value)}
          placeholder="Explain why you believe the decision should be reversed…"
          className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] text-[var(--text-primary)]"
        />
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-1.5 rounded-lg border border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)]"
        >
          Submit appeal
        </button>
      </form>

      <div className="px-5 py-5 space-y-3">
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">Your public posts</h3>
        <p className="text-xs text-[var(--text-muted)]">
          Confessions never appear on your public profile history.
        </p>
        {myPosts.filter((p) => !p.isConfession).length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-4">You have not published any regular posts yet.</p>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {myPosts
              .filter((p) => !p.isConfession)
              .map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onOpenPost(p)}
                  className="w-full py-3 text-left hover:opacity-80 transition-opacity"
                >
                  <p className="text-sm font-medium text-[var(--text-primary)] truncate">{p.title}</p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    {p.commentCount} {p.commentCount === 1 ? 'reply' : 'replies'}
                  </p>
                </button>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
