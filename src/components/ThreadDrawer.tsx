import React, { useMemo, useState } from 'react';
import { ArrowBigDown, ArrowBigUp, ArrowLeft, ChevronDown, ChevronRight, Flag, MessageSquare, Send } from 'lucide-react';
import { CONTENT_LIMITS, CommentItem, CommentSort, PostItem, PublicProfile, formatRelativeTime } from '../types';
import { AnonAvatar } from './AnonAvatar';
import { PostCard } from './PostCard';

interface ThreadDrawerProps {
  post: PostItem;
  comments: CommentItem[];
  currentProfile: PublicProfile | null;
  userVote: 1 | -1 | 0;
  isSaved: boolean;
  pollChoice: number[];
  loadingComments: boolean;
  onBack: () => void;
  onVotePost: (post: PostItem, value: 1 | -1) => void;
  onPollVote: (post: PostItem, indices: number[]) => void;
  onToggleSave: (post: PostItem) => void;
  onReportPost: (post: PostItem) => void;
  onReportComment: (comment: CommentItem) => void;
  onAddComment: (post: PostItem, parentId: string, depth: number, body: string) => Promise<void>;
  onVoteComment: (comment: CommentItem, value: 1 | -1) => void;
  onRequireAuth: () => void;
}

export function ThreadDrawer({
  post,
  comments,
  currentProfile,
  userVote,
  isSaved,
  pollChoice,
  loadingComments,
  onBack,
  onVotePost,
  onPollVote,
  onToggleSave,
  onReportPost,
  onReportComment,
  onAddComment,
  onVoteComment,
  onRequireAuth,
}: ThreadDrawerProps) {
  const [sort, setSort] = useState<CommentSort>('popular');
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<CommentItem | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [commentVotes, setCommentVotes] = useState<Record<string, 1 | -1 | 0>>({});
  const [submitting, setSubmitting] = useState(false);

  const byParent = useMemo(() => {
    const map = new Map<string, CommentItem[]>();
    comments.forEach((c) => {
      const key = c.parentId || '';
      const arr = map.get(key) || [];
      arr.push(c);
      map.set(key, arr);
    });
    map.forEach((list) => {
      list.sort((a, b) => {
        if (sort === 'newest') return b.createdAt - a.createdAt;
        if (sort === 'oldest') return a.createdAt - b.createdAt;
        return b.upvotes - b.downvotes - (a.upvotes - a.downvotes);
      });
    });
    return map;
  }, [comments, sort]);

  const handleTopSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProfile) {
      onRequireAuth();
      return;
    }
    if (!newComment.trim()) return;
    setSubmitting(true);
    try {
      await onAddComment(post, '', 0, newComment.trim());
      setNewComment('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReplySubmit = async (e: React.FormEvent, parent: CommentItem) => {
    e.preventDefault();
    if (!currentProfile) {
      onRequireAuth();
      return;
    }
    if (!replyBody.trim()) return;
    setSubmitting(true);
    try {
      const nextDepth = Math.min(CONTENT_LIMITS.MAX_NESTED_DEPTH, parent.depth + 1);
      await onAddComment(post, parent.id, nextDepth, replyBody.trim());
      setReplyBody('');
      setReplyingTo(null);
    } finally {
      setSubmitting(false);
    }
  };

  const renderCommentNode = (comment: CommentItem): React.ReactNode => {
    const children = byParent.get(comment.id) || [];
    const isCollapsed = Boolean(collapsed[comment.id]);
    const isOwner = currentProfile?.uid === comment.ownerUid;
    const localVote = commentVotes[comment.id] || 0;
    const displayScore = comment.upvotes - comment.downvotes + localVote;
    const indent = comment.depth > 0 && comment.depth <= CONTENT_LIMITS.MAX_NESTED_DEPTH;

    return (
      <div key={comment.id} className={indent ? 'ml-4 sm:ml-6 pl-3 border-l border-[var(--border-subtle)]' : ''}>
        <div className="py-3">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-1">
            {comment.status === 'deleted' ? (
              <span className="italic">[deleted]</span>
            ) : (
              <>
                <AnonAvatar seed={comment.displayAvatar} handle={comment.displayAuthor} size="xs" />
                <span className="font-semibold text-[var(--text-primary)]">{comment.displayAuthor}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatRelativeTime(comment.createdAt)}</span>
            {comment.isEdited && (
              <>
                <span aria-hidden="true">·</span>
                <span className="italic">edited</span>
              </>
            )}
            {children.length > 0 && (
              <button
                type="button"
                onClick={() => setCollapsed((prev) => ({ ...prev, [comment.id]: !prev[comment.id] }))}
                className="ml-auto inline-flex items-center gap-0.5 text-[11px] text-[var(--text-muted)] hover:text-[var(--accent-ink)]"
              >
                {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                {isCollapsed ? `${children.length} hidden` : 'Collapse'}
              </button>
            )}
          </div>

          {comment.status === 'deleted' ? (
            <p className="text-xs italic text-[var(--text-muted)]">
              This comment was deleted by its author.
            </p>
          ) : (
            <>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap">
                {comment.body}
              </p>

              <div className="mt-1.5 flex items-center gap-3 text-xs text-[var(--text-muted)]">
                <div className="inline-flex items-center gap-0.5">
                  <button
                    type="button"
                    disabled={isOwner}
                    onClick={() => {
                      if (!currentProfile) {
                        onRequireAuth();
                        return;
                      }
                      const next = localVote === 1 ? 0 : 1;
                      setCommentVotes((prev) => ({ ...prev, [comment.id]: next }));
                      onVoteComment(comment, 1);
                    }}
                    aria-label="Upvote comment"
                    className={`p-1 rounded hover:bg-[var(--upvote-soft)] disabled:opacity-35 ${
                      localVote === 1 ? 'text-[var(--upvote)]' : ''
                    }`}
                  >
                    <ArrowBigUp className={`w-4 h-4 ${localVote === 1 ? 'fill-current' : ''}`} />
                  </button>
                  <span className="font-mono tabular-nums text-[11px] font-medium px-0.5 text-[var(--text-secondary)]">
                    {displayScore}
                  </span>
                  <button
                    type="button"
                    disabled={isOwner}
                    onClick={() => {
                      if (!currentProfile) {
                        onRequireAuth();
                        return;
                      }
                      const next = localVote === -1 ? 0 : -1;
                      setCommentVotes((prev) => ({ ...prev, [comment.id]: next }));
                      onVoteComment(comment, -1);
                    }}
                    aria-label="Downvote comment"
                    className={`p-1 rounded hover:bg-[var(--downvote-soft)] disabled:opacity-35 ${
                      localVote === -1 ? 'text-[var(--downvote)]' : ''
                    }`}
                  >
                    <ArrowBigDown className={`w-4 h-4 ${localVote === -1 ? 'fill-current' : ''}`} />
                  </button>
                </div>

                {comment.depth < CONTENT_LIMITS.MAX_NESTED_DEPTH && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!currentProfile) {
                        onRequireAuth();
                        return;
                      }
                      setReplyingTo(replyingTo?.id === comment.id ? null : comment);
                      setReplyBody('');
                    }}
                    className="inline-flex items-center gap-1 hover:text-[var(--accent-ink)] transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Reply
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onReportComment(comment)}
                  className="inline-flex items-center gap-1 hover:text-[var(--danger)] transition-colors"
                >
                  <Flag className="w-3 h-3" />
                  Report
                </button>
              </div>

              {replyingTo?.id === comment.id && (
                <form onSubmit={(e) => handleReplySubmit(e, comment)} className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={replyBody}
                    maxLength={CONTENT_LIMITS.COMMENT_MAX}
                    onChange={(e) => setReplyBody(e.target.value)}
                    placeholder={`Reply to ${comment.displayAuthor}…`}
                    autoFocus
                    className="flex-1 px-3 py-1.5 text-xs sm:text-sm rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                  />
                  <button
                    type="submit"
                    disabled={submitting || !replyBody.trim()}
                    className="px-3.5 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold disabled:opacity-40"
                  >
                    Send
                  </button>
                </form>
              )}
            </>
          )}
        </div>

        {!isCollapsed && children.length > 0 && <div>{children.map((child) => renderCommentNode(child))}</div>}
      </div>
    );
  };

  const roots = byParent.get('') || [];

  return (
    <div className="bg-[var(--bg-surface)] min-h-[70vh]">
      <div className="sticky top-14 z-20 flex items-center justify-between gap-3 px-4 sm:px-5 py-3 bg-[var(--bg-surface)]/95 backdrop-blur border-b border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[var(--accent-ink)] hover:opacity-80 transition-opacity"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to feed
        </button>
        <span className="text-xs text-[var(--text-muted)] truncate">
          {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
        </span>
      </div>

      <PostCard
        post={post}
        currentUid={currentProfile?.uid || null}
        userVote={userVote}
        isSaved={isSaved}
        pollChoice={pollChoice}
        onVote={onVotePost}
        onPollVote={onPollVote}
        onOpenThread={() => {}}
        onToggleSave={onToggleSave}
        onReport={onReportPost}
        isDetailView
      />

      <form onSubmit={handleTopSubmit} className="px-4 sm:px-5 py-4 border-b border-[var(--border-subtle)]">
        <div className="flex gap-3">
          {currentProfile ? (
            <AnonAvatar seed={currentProfile.avatarSeed} handle={currentProfile.handle} size="sm" />
          ) : (
            <div className="w-7 h-7 rounded-full bg-[var(--bg-surface-alt)] shrink-0" />
          )}
          <div className="flex-1 space-y-2">
            <textarea
              value={newComment}
              maxLength={CONTENT_LIMITS.COMMENT_MAX}
              rows={2}
              onClick={() => !currentProfile && onRequireAuth()}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder={
                currentProfile
                  ? `Reply anonymously as ${currentProfile.handle}…`
                  : 'Sign in to join the conversation…'
              }
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] resize-y"
            />
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                Max nesting: 5 levels · {newComment.length}/3000
              </span>
              <button
                type="submit"
                disabled={submitting || !newComment.trim()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold disabled:opacity-40 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                Comment
              </button>
            </div>
          </div>
        </div>
      </form>

      <div className="px-4 sm:px-5 py-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">Discussion</span>
          <div className="inline-flex items-center gap-1 bg-[var(--bg-surface-alt)] p-0.5 rounded-lg">
            {(['popular', 'newest', 'oldest'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSort(s)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize transition-colors ${
                  sort === s
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-ink)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {loadingComments ? (
          <div className="py-10 text-center text-xs text-[var(--text-muted)]">Loading replies…</div>
        ) : roots.length === 0 ? (
          <div className="py-12 text-center space-y-1">
            <p className="text-sm font-medium text-[var(--text-primary)]">No replies yet</p>
            <p className="text-xs text-[var(--text-muted)]">
              Start a thoughtful, respectful conversation below.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {roots.map((root) => renderCommentNode(root))}
          </div>
        )}
      </div>
    </div>
  );
}
