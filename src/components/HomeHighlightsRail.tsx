import { BarChart3, Compass, EyeOff, Flame } from 'lucide-react';
import { PostItem } from '../types';
import { AnonAvatar } from './AnonAvatar';

interface HomeHighlightsRailProps {
  recentPosts: PostItem[];
  onQuickNavigate: (target: 'confessions' | 'polls' | 'explore' | 'trending') => void;
  onOpenThread: (post: PostItem) => void;
}

export function HomeHighlightsRail({
  recentPosts,
  onQuickNavigate,
  onOpenThread,
}: HomeHighlightsRailProps) {
  const highlights = recentPosts.slice(0, 8);
  const now = Date.now();

  const shortcuts = [
    { id: 'confessions' as const, label: 'Confess', icon: EyeOff },
    { id: 'polls' as const, label: 'Polls', icon: BarChart3 },
    { id: 'trending' as const, label: 'Trending', icon: Flame },
    { id: 'explore' as const, label: 'Explore', icon: Compass },
  ];

  return (
    <div
      aria-label="Campus highlights"
      className="px-4 sm:px-5 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center gap-4 overflow-x-auto no-scrollbar"
    >
      {shortcuts.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onQuickNavigate(item.id)}
            className="flex flex-col items-center gap-1.5 shrink-0 group focus-visible:rounded-xl"
          >
            <span className="p-[2px] rounded-full bg-gradient-to-tr from-[#D60045] via-[#FA0050] to-[#FF7A9A] transition-transform duration-150 group-hover:scale-105">
              <span className="w-12 h-12 rounded-full bg-[var(--bg-surface)] flex items-center justify-center">
                <span className="w-10 h-10 rounded-full bg-[var(--accent-soft)] text-[var(--accent-ink)] flex items-center justify-center">
                  <Icon className="w-[18px] h-[18px]" />
                </span>
              </span>
            </span>
            <span className="text-[11px] font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] whitespace-nowrap">
              {item.label}
            </span>
          </button>
        );
      })}

      {highlights.length > 0 && (
        <div
          aria-hidden="true"
          className="h-10 w-px bg-[var(--border-subtle)] shrink-0"
        />
      )}

      {highlights.map((post) => {
        const isFresh = now - post.createdAt < 86400000;
        const label = post.isConfession ? 'Anon' : post.displayAuthor;

        return (
          <button
            key={post.id}
            type="button"
            onClick={() => onOpenThread(post)}
            title={post.title || post.pollQuestion}
            className="flex flex-col items-center gap-1.5 shrink-0 w-16 group focus-visible:rounded-xl"
          >
            <span
              className={`p-[2px] rounded-full transition-transform duration-150 group-hover:scale-105 ${
                isFresh
                  ? 'bg-gradient-to-tr from-[#D60045] via-[#FA0050] to-[#FF7A9A]'
                  : 'bg-[var(--border-strong)]'
              }`}
            >
              <span className="w-12 h-12 rounded-full bg-[var(--bg-surface)] flex items-center justify-center overflow-hidden">
                <AnonAvatar
                  seed={post.isConfession ? 'mask' : post.displayAvatar}
                  handle={post.isConfession ? 'Anonymous Confession' : post.displayAuthor}
                  size="md"
                  isConfession={post.isConfession}
                />
              </span>
            </span>
            <span className="text-[11px] text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] truncate w-full text-center">
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
