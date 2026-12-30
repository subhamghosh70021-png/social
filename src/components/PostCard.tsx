import React, { useState } from 'react';
import {
  ArrowBigDown,
  ArrowBigUp,
  Ban,
  Bookmark,
  Check,
  Edit3,
  Flag,
  MessageSquare,
  MoreHorizontal,
  Share2,
  Trash2,
  VolumeX,
} from 'lucide-react';
import { PostItem, formatRelativeTime, formatRemainingTime } from '../types';
import { AnonAvatar } from './AnonAvatar';

interface PostCardProps {
  post: PostItem;
  currentUid: string | null;
  userVote: 1 | -1 | 0;
  isSaved: boolean;
  pollChoice: number[];
  onVote: (post: PostItem, value: 1 | -1) => void;
  onPollVote: (post: PostItem, indices: number[]) => void;
  onOpenThread: (post: PostItem) => void;
  onToggleSave: (post: PostItem) => void;
  onReport: (post: PostItem) => void;
  onEdit?: (post: PostItem) => void;
  onDelete?: (post: PostItem) => void;
  onMuteUser?: (uid: string, handle: string) => void;
  onBlockUser?: (uid: string, handle: string) => void;
  onHidePost?: (postId: string) => void;
  isDetailView?: boolean;
}

export function PostCard({
  post,
  currentUid,
  userVote,
  isSaved,
  pollChoice,
  onVote,
  onPollVote,
  onOpenThread,
  onToggleSave,
  onReport,
  onEdit,
  onDelete,
  onMuteUser,
  onBlockUser,
  onHidePost,
  isDetailView = false,
}: PostCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [selectedMulti, setSelectedMulti] = useState<number[]>([]);

  const isOwner = Boolean(currentUid && post.ownerUid === currentUid);
  const netScore = post.upvotes - post.downvotes;
  const pollClosed = Boolean(post.pollEndsAt && post.pollEndsAt <= Date.now());
  const hasVotedPoll = pollChoice.length > 0;
  const showResults = hasVotedPoll || pollClosed || !currentUid;

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/#post/${post.id}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handlePollOptionClick = (idx: number) => {
    if (pollClosed || hasVotedPoll) return;
    if (post.pollMultiple) {
      setSelectedMulti((prev) =>
        prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
      );
    } else {
      onPollVote(post, [idx]);
    }
  };

  return (
    <article
      className={`bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] px-4 sm:px-5 py-4 transition-colors ${
        !isDetailView ? 'hover:bg-[var(--bg-hover)]' : ''
      }`}
    >
      <div className="flex gap-3">
        {/* Desktop vertical vote rail */}
        <div className="hidden sm:flex flex-col items-center pt-0.5 w-9 shrink-0 select-none">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onVote(post, 1);
            }}
            disabled={isOwner}
            title={isOwner ? 'Cannot vote on your own post' : 'Upvote'}
            aria-label="Upvote post"
            aria-pressed={userVote === 1}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors disabled:opacity-35 disabled:cursor-not-allowed ${
              userVote === 1
                ? 'text-[var(--upvote)] bg-[var(--upvote-soft)]'
                : 'text-[var(--text-muted)] hover:text-[var(--upvote)] hover:bg-[var(--upvote-soft)]'
            }`}
          >
            <ArrowBigUp className={`w-5 h-5 ${userVote === 1 ? 'fill-current' : ''}`} />
          </button>
          <span
            className={`text-xs font-mono font-semibold tabular-nums py-0.5 ${
              userVote === 1
                ? 'text-[var(--upvote)]'
                : userVote === -1
                  ? 'text-[var(--downvote)]'
                  : 'text-[var(--text-secondary)]'
            }`}
          >
            {netScore}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onVote(post, -1);
            }}
            disabled={isOwner}
            title={isOwner ? 'Cannot vote on your own post' : 'Downvote'}
            aria-label="Downvote post"
            aria-pressed={userVote === -1}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors disabled:opacity-35 disabled:cursor-not-allowed ${
              userVote === -1
                ? 'text-[var(--downvote)] bg-[var(--downvote-soft)]'
                : 'text-[var(--text-muted)] hover:text-[var(--downvote)] hover:bg-[var(--downvote-soft)]'
            }`}
          >
            <ArrowBigDown className={`w-5 h-5 ${userVote === -1 ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Content Column */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-2 min-w-0 text-xs text-[var(--text-muted)]">
              <AnonAvatar
                seed={post.isConfession ? 'mask' : post.displayAvatar}
                handle={post.isConfession ? 'Anonymous Confession' : post.displayAuthor}
                size="xs"
                isConfession={post.isConfession}
              />
              <span
                className={`font-semibold truncate ${
                  post.isConfession ? 'text-[var(--confess-ink)]' : 'text-[var(--text-primary)]'
                }`}
              >
                {post.isConfession ? 'Anonymous Confession' : post.displayAuthor}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                {formatRelativeTime(post.createdAt)}
              </span>
              {post.isEdited && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="italic shrink-0">edited</span>
                </>
              )}
            </div>

            <div className="relative shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen((v) => !v);
                }}
                aria-label="More options"
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)] transition-colors"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 mt-1 w-48 z-20 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xl py-1.5 text-xs">
                    {isOwner && onEdit && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onEdit(post);
                        }}
                        className="w-full px-3 py-2 text-left flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit post
                      </button>
                    )}
                    {isOwner && onDelete && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onDelete(post);
                        }}
                        className="w-full px-3 py-2 text-left flex items-center gap-2 text-[var(--danger)] hover:bg-[var(--bg-surface-alt)]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete post
                      </button>
                    )}
                    {onHidePost && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onHidePost(post.id);
                        }}
                        className="w-full px-3 py-2 text-left flex items-center gap-2 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-alt)]"
                      >
                        <VolumeX className="w-3.5 h-3.5" />
                        Hide post
                      </button>
                    )}
                    {!isOwner && !post.isConfession && onMuteUser && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onMuteUser(post.ownerUid, post.displayAuthor);
                        }}
                        className="w-full px-3 py-2 text-left flex items-center gap-2 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-alt)]"
                      >
                        <VolumeX className="w-3.5 h-3.5" />
                        Mute {post.displayAuthor}
                      </button>
                    )}
                    {!isOwner && !post.isConfession && onBlockUser && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onBlockUser(post.ownerUid, post.displayAuthor);
                        }}
                        className="w-full px-3 py-2 text-left flex items-center gap-2 text-[var(--danger)] hover:bg-[var(--bg-surface-alt)]"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        Block {post.displayAuthor}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onReport(post);
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-alt)]"
                    >
                      <Flag className="w-3.5 h-3.5" />
                      Report content
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          <div
            onClick={() => !isDetailView && onOpenThread(post)}
            className={!isDetailView ? 'cursor-pointer' : ''}
          >
            {post.title && (
              <h3 className="text-[16px] sm:text-[17px] font-semibold leading-snug text-[var(--text-primary)] mb-1.5 text-balance">
                {post.title}
              </h3>
            )}
            {post.body && (
              <p
                className={`text-[14px] sm:text-[15px] leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap ${
                  !isDetailView ? 'line-clamp-5' : ''
                }`}
              >
                {post.body}
              </p>
            )}
          </div>

          {post.imageUrl && (
            <div
              onClick={() => !isDetailView && onOpenThread(post)}
              className={`mt-3 rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] ${
                !isDetailView ? 'cursor-pointer' : ''
              }`}
            >
              {!imgFailed ? (
                <img
                  src={post.imageUrl}
                  alt={post.imageAlt || post.title}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={() => setImgFailed(true)}
                  className="w-full max-h-[420px] object-cover block"
                />
              ) : (
                <div className="h-44 flex flex-col items-center justify-center p-4 text-center text-xs text-[var(--text-muted)]">
                  <span className="font-medium text-[var(--text-secondary)]">{post.imageAlt || post.title}</span>
                  <span className="mt-1">Image preview unavailable</span>
                </div>
              )}
            </div>
          )}

          {post.type === 'poll' && post.pollOptions.length > 0 && (
            <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {post.pollQuestion || post.title}
                </p>
                <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)] whitespace-nowrap shrink-0">
                  {formatRemainingTime(post.pollEndsAt)}
                </span>
              </div>

              <div className="space-y-1.5">
                {post.pollOptions.map((option, idx) => {
                  const count = post.pollTallies[idx] || 0;
                  const total = Math.max(0, post.pollTallies.reduce((a, b) => a + b, 0));
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                  const isChosen = pollChoice.includes(idx) || selectedMulti.includes(idx);

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={pollClosed || hasVotedPoll}
                      onClick={() => handlePollOptionClick(idx)}
                      className={`relative w-full text-left px-3 py-2 rounded-lg border text-xs sm:text-sm overflow-hidden transition-colors bg-[var(--bg-surface)] ${
                        isChosen
                          ? 'border-[var(--accent)] text-[var(--accent-ink)] font-semibold'
                          : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent)]/60'
                      } disabled:cursor-default`}
                    >
                      {showResults && (
                        <div
                          aria-hidden="true"
                          style={{ width: `${pct}%` }}
                          className={`absolute inset-y-0 left-0 ${
                            isChosen
                              ? 'bg-[var(--accent)]/18 dark:bg-[var(--accent)]/25'
                              : 'bg-[var(--border-subtle)]/65'
                          }`}
                        />
                      )}
                      <div className="relative flex items-center justify-between gap-3">
                        <span className="truncate">{option}</span>
                        {showResults && (
                          <span className="font-mono text-xs tabular-nums text-[var(--text-secondary)] shrink-0">
                            {pct}% ({count})
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {post.pollMultiple && !hasVotedPoll && !pollClosed && currentUid && (
                <button
                  type="button"
                  disabled={selectedMulti.length === 0}
                  onClick={() => {
                    onPollVote(post, selectedMulti);
                    setSelectedMulti([]);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold disabled:opacity-40"
                >
                  Submit vote ({selectedMulti.length} selected)
                </button>
              )}

              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] pt-0.5">
                <span className="font-mono tabular-nums">{post.pollTotalVotes} participants</span>
                {!currentUid && !pollClosed && <span>Sign in to vote</span>}
                {hasVotedPoll && <span className="text-[var(--success)] font-medium">Vote recorded</span>}
                {post.pollMultiple && !hasVotedPoll && !pollClosed && <span>Multiple choices allowed</span>}
              </div>
            </div>
          )}

          {/* Action Row */}
          <div className="mt-3 flex items-center gap-1 sm:gap-2 flex-wrap">
            <div className="flex sm:hidden items-center gap-0.5 mr-1 bg-[var(--bg-surface-alt)] rounded-lg px-1 py-0.5">
              <button
                type="button"
                onClick={() => onVote(post, 1)}
                disabled={isOwner}
                aria-label="Upvote post"
                className={`p-1.5 rounded ${userVote === 1 ? 'text-[var(--upvote)]' : 'text-[var(--text-muted)]'}`}
              >
                <ArrowBigUp className={`w-4 h-4 ${userVote === 1 ? 'fill-current' : ''}`} />
              </button>
              <span className="text-xs font-mono font-semibold tabular-nums px-0.5 text-[var(--text-primary)]">
                {netScore}
              </span>
              <button
                type="button"
                onClick={() => onVote(post, -1)}
                disabled={isOwner}
                aria-label="Downvote post"
                className={`p-1.5 rounded ${userVote === -1 ? 'text-[var(--downvote)]' : 'text-[var(--text-muted)]'}`}
              >
                <ArrowBigDown className={`w-4 h-4 ${userVote === -1 ? 'fill-current' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onOpenThread(post)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)] transition-colors whitespace-nowrap"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span className="font-mono tabular-nums">{post.commentCount}</span>
              <span className="hidden xs:inline">{post.commentCount === 1 ? 'Reply' : 'Replies'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(post)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                isSaved
                  ? 'text-[var(--accent-ink)] bg-[var(--accent-soft)]'
                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[var(--success)]" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Share'}</span>
            </button>

            <button
              type="button"
              onClick={() => onReport(post)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--bg-surface-alt)] hover:text-[var(--danger)] transition-colors whitespace-nowrap ml-auto"
            >
              <Flag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Report</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
