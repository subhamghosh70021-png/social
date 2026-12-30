import { useMemo, useState } from 'react';
import {
  ArrowBigUp,
  BarChart3,
  Compass,
  EyeOff,
  Image as ImageIcon,
  MessageSquare,
  Search,
  X,
} from 'lucide-react';
import { PostItem } from '../types';
import { AnonAvatar } from './AnonAvatar';

type ExploreFormat = 'all' | 'photos' | 'confessions' | 'polls' | 'discussions';

interface ExploreGridProps {
  posts: PostItem[];
  loading: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenThread: (post: PostItem) => void;
  onGoHomeToPost: () => void;
}

const FORMAT_TABS: { id: ExploreFormat; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'photos', label: 'Photos' },
  { id: 'confessions', label: 'Confessions' },
  { id: 'polls', label: 'Polls' },
  { id: 'discussions', label: 'Discussions' },
];

export function ExploreGrid({
  posts,
  loading,
  searchQuery,
  onSearchChange,
  onOpenThread,
  onGoHomeToPost,
}: ExploreGridProps) {
  const [format, setFormat] = useState<ExploreFormat>('all');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const visiblePosts = useMemo(() => {
    return posts.filter((p) => {
      if (format === 'photos') return Boolean(p.imageUrl);
      if (format === 'confessions') return p.isConfession;
      if (format === 'polls') return p.type === 'poll';
      if (format === 'discussions') return !p.imageUrl && !p.isConfession && p.type !== 'poll';
      return true;
    });
  }, [posts, format]);

  const matchingHandles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const seen = new Map<string, { handle: string; avatar: string; count: number; latestPost: PostItem }>();
    posts.forEach((p) => {
      if (p.isConfession) return;
      if (p.displayAuthor.toLowerCase().includes(q)) {
        const existing = seen.get(p.displayAuthor);
        if (existing) {
          existing.count += 1;
        } else {
          seen.set(p.displayAuthor, {
            handle: p.displayAuthor,
            avatar: p.displayAvatar,
            count: 1,
            latestPost: p,
          });
        }
      }
    });
    return Array.from(seen.values()).slice(0, 6);
  }, [posts, searchQuery]);

  const useMosaic = visiblePosts.length >= 6;

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[var(--bg-surface)]">
      {/* Instagram-style Search Header */}
      <div className="sticky top-14 z-20 bg-[var(--bg-surface)]/95 backdrop-blur border-b border-[var(--border-subtle)] px-4 sm:px-6 pt-4 pb-3 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search posts, confessions, polls, or handles…"
            aria-label="Search Explore"
            className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)]/40 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-surface-alt)] overflow-x-auto no-scrollbar">
            {FORMAT_TABS.map((tab) => {
              const active = format === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFormat(tab.id)}
                  className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-ink)] shadow-sm font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <span className="text-xs font-mono tabular-nums text-[var(--text-muted)] hidden sm:inline">
            {visiblePosts.length} {visiblePosts.length === 1 ? 'result' : 'results'}
          </span>
        </div>
      </div>

      {/* Matching Handles Strip (like Instagram Search Accounts row) */}
      {matchingHandles.length > 0 && (
        <div className="px-4 sm:px-6 py-3 border-b border-[var(--border-subtle)]">
          <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2.5">Handles</p>
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1">
            {matchingHandles.map((acc) => (
              <button
                key={acc.handle}
                type="button"
                onClick={() => onOpenThread(acc.latestPost)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[var(--bg-surface-alt)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] transition-colors shrink-0 text-left"
              >
                <AnonAvatar seed={acc.avatar} handle={acc.handle} size="sm" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--text-primary)] truncate max-w-[140px]">
                    {acc.handle}
                  </p>
                  <p className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                    {acc.count} {acc.count === 1 ? 'post' : 'posts'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Visual Grid / Mosaic Content */}
      <div className="p-2 sm:p-4">
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 sm:gap-1.5">
            {Array.from({ length: 9 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-square bg-[var(--bg-surface-alt)] animate-pulse rounded-sm"
              />
            ))}
          </div>
        ) : visiblePosts.length === 0 ? (
          <div className="py-20 px-6 text-center max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center mx-auto">
              <Compass className="w-6 h-6" />
            </div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              {searchQuery
                ? `No matches for "${searchQuery}"`
                : format === 'all'
                  ? 'Nothing to explore yet'
                  : `No ${format} to show yet`}
            </h2>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              {searchQuery
                ? 'Try a different keyword or switch back to All.'
                : 'Posts, photos, polls, and confessions shared on ss-social appear here as a visual grid.'}
            </p>
            <div className="pt-2 flex items-center justify-center gap-2">
              {searchQuery || format !== 'all' ? (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    setFormat('all');
                  }}
                  className="px-4 py-2 rounded-xl border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)]"
                >
                  Reset explore
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onGoHomeToPost}
                  className="brand-btn px-4 py-2 rounded-xl text-xs font-semibold transition-opacity hover:opacity-95"
                >
                  Go to Home to post
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 sm:gap-1.5 sm:grid-flow-dense">
            {visiblePosts.map((post, index) => {
              const hasPhoto = Boolean(post.imageUrl) && !failedImages[post.id];
              const isTall = useMosaic && (index % 10 === 2 || index % 10 === 7);
              const score = post.upvotes - post.downvotes;
              const pollTotal = Math.max(
                0,
                post.pollTallies.reduce((sum, n) => sum + n, 0)
              );

              return (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => onOpenThread(post)}
                  aria-label={post.title || post.pollQuestion || 'Open post'}
                  className={`group relative overflow-hidden text-left transition-transform duration-150 focus-visible:z-10 ${
                    isTall ? 'sm:row-span-2 aspect-square sm:aspect-auto sm:min-h-full' : 'aspect-square'
                  } ${
                    hasPhoto
                      ? 'bg-[var(--bg-surface-alt)]'
                      : post.isConfession
                        ? 'bg-[var(--confess-bg)] border border-[var(--confess-border)]'
                        : post.type === 'poll'
                          ? 'bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]'
                          : 'bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]'
                  }`}
                >
                  {/* Tile Visual Content */}
                  {hasPhoto ? (
                    <img
                      src={post.imageUrl}
                      alt={post.imageAlt || post.title}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [post.id]: true }))
                      }
                      className="w-full h-full object-cover block transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                  ) : post.isConfession ? (
                    <div className="w-full h-full p-4 sm:p-5 flex flex-col justify-between">
                      <span className="text-[11px] font-medium text-[var(--confess-ink)]">
                        Confession
                      </span>
                      <p className="text-sm sm:text-base font-display font-semibold leading-snug text-[var(--confess-ink)] line-clamp-5 text-balance">
                        {post.title && post.title !== 'Anonymous Confession'
                          ? post.title
                          : post.body}
                      </p>
                      <span className="text-[11px] text-[var(--confess-ink)]/80">
                        Anonymous
                      </span>
                    </div>
                  ) : post.type === 'poll' ? (
                    <div className="w-full h-full p-4 sm:p-5 flex flex-col justify-between">
                      <span className="text-[11px] font-medium text-[var(--accent-ink)]">
                        Poll · <span className="font-mono tabular-nums">{post.pollTotalVotes}</span> votes
                      </span>
                      <div className="space-y-2.5">
                        <p className="text-sm sm:text-[15px] font-display font-semibold leading-snug text-[var(--text-primary)] line-clamp-3 text-balance">
                          {post.pollQuestion || post.title}
                        </p>
                        <div className="space-y-1.5">
                          {post.pollOptions.slice(0, isTall ? 4 : 2).map((opt, idx) => {
                            const count = post.pollTallies[idx] || 0;
                            const pct = pollTotal > 0 ? Math.round((count / pollTotal) * 100) : 0;
                            return (
                              <div key={idx} className="space-y-0.5">
                                <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                                  <span className="truncate">{opt}</span>
                                  <span className="font-mono tabular-nums shrink-0">{pct}%</span>
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-[var(--border-subtle)] overflow-hidden">
                                  <div
                                    style={{ width: `${pct}%` }}
                                    className="h-full rounded-full bg-[var(--accent)]"
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      <span className="text-[11px] text-[var(--text-muted)] truncate">
                        {post.displayAuthor}
                      </span>
                    </div>
                  ) : (
                    <div className="w-full h-full p-4 sm:p-5 flex flex-col justify-between">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <AnonAvatar
                          seed={post.displayAvatar}
                          handle={post.displayAuthor}
                          size="xs"
                        />
                        <span className="text-[11px] font-medium text-[var(--text-muted)] truncate">
                          {post.displayAuthor}
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        <p className="text-sm sm:text-base font-display font-semibold leading-snug text-[var(--text-primary)] line-clamp-4 text-balance">
                          {post.title}
                        </p>
                        {post.body && (
                          <p
                            className={`text-xs leading-relaxed text-[var(--text-secondary)] ${
                              isTall ? 'line-clamp-5' : 'line-clamp-2'
                            }`}
                          >
                            {post.body}
                          </p>
                        )}
                      </div>
                      <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                        {score} votes · {post.commentCount} {post.commentCount === 1 ? 'reply' : 'replies'}
                      </span>
                    </div>
                  )}

                  {/* Subtle top-right content-type indicator icon (Instagram style) */}
                  <span
                    aria-hidden="true"
                    className={`absolute top-2.5 right-2.5 w-6 h-6 rounded-md flex items-center justify-center ${
                      hasPhoto
                        ? 'bg-[#100E0E]/55 text-white'
                        : 'text-[var(--text-muted)]/80'
                    }`}
                  >
                    {hasPhoto ? (
                      <ImageIcon className="w-3.5 h-3.5" />
                    ) : post.isConfession ? (
                      <EyeOff className="w-3.5 h-3.5 text-[var(--confess-ink)]" />
                    ) : post.type === 'poll' ? (
                      <BarChart3 className="w-3.5 h-3.5 text-[var(--accent-ink)]" />
                    ) : null}
                  </span>

                  {/* Hover Overlay revealing Votes & Replies (Instagram Explore signature) */}
                  <div className="absolute inset-0 bg-[#100E0E]/65 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 flex items-center justify-center gap-5 text-white">
                    <span className="inline-flex items-center gap-1.5 text-sm font-mono font-semibold tabular-nums">
                      <ArrowBigUp className="w-5 h-5 fill-current" />
                      {score}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-sm font-mono font-semibold tabular-nums">
                      <MessageSquare className="w-4 h-4 fill-current" />
                      {post.commentCount}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
