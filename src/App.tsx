import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  BarChart3,
  Bell,
  Bookmark,
  Compass,
  EyeOff,
  Flame,
  Home,
  MessageSquarePlus,
  Moon,
  Search,
  Shield,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import {
  AppealItem,
  AuditLogItem,
  Category,
  CommentItem,
  FeedSort,
  NavSection,
  NotificationItem,
  PostItem,
  PostType,
  PublicProfile,
  ReportItem,
  ReportStatus,
  UserPrivate,
  UserRole,
} from './types';
import { auth, googleProvider, testConnection } from './lib/firebase';
import {
  addComment,
  castPollVote,
  castPostVote,
  createAccountRecords,
  createPost,
  editPost,
  fetchActivePosts,
  fetchAppeals,
  fetchAuditLogs,
  fetchComments,
  fetchNotifications,
  fetchProfile,
  fetchReportsForMod,
  fetchSavedPostIds,
  fetchUserPrivate,
  fetchUserRole,
  markNotificationRead,
  resolveReportWithAudit,
  softDeletePost,
  submitAppeal,
  submitReport,
  toggleSavedPost,
  updateProfileDetails,
  updateUserPrivateControls,
} from './lib/firestoreService';
import { AnonAvatar } from './components/AnonAvatar';
import { AuthOnboardingModal } from './components/AuthOnboardingModal';
import { BrandLogo } from './components/BrandLogo';
import { Composer } from './components/Composer';
import { EditPostModal } from './components/EditPostModal';
import { ExploreGrid } from './components/ExploreGrid';
import { GuidelinesView } from './components/GuidelinesView';
import { HomeHighlightsRail } from './components/HomeHighlightsRail';
import { ModerationConsole } from './components/ModerationConsole';
import { PostCard } from './components/PostCard';
import { ProfileView } from './components/ProfileView';
import { ReportModal } from './components/ReportModal';
import { ThreadDrawer } from './components/ThreadDrawer';

const THEME_KEY = 'ss_social_theme';

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) !== 'light';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', darkMode ? '#100E0E' : '#FFFFFF');
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  // Auth & User State
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUid, setFirebaseUid] = useState<string | null>(null);
  const [firebaseEmail, setFirebaseEmail] = useState<string>('');
  const [role, setRole] = useState<UserRole>('user');
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [privateData, setPrivateData] = useState<UserPrivate | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'guest_prompt' | 'onboarding'>('guest_prompt');

  // Navigation & Filtering State
  const [section, setSection] = useState<NavSection>('home');
  const [sort, setSort] = useState<FeedSort>('trending');
  const [searchQuery, setSearchQuery] = useState('');
  const [hiddenPostIds, setHiddenPostIds] = useState<string[]>([]);

  // Live Firestore Feed & Interactions
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [userVotes, setUserVotes] = useState<Record<string, 1 | -1 | 0>>({});
  const [pollChoices, setPollChoices] = useState<Record<string, number[]>>({});
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Active Thread State
  const [selectedPost, setSelectedPost] = useState<PostItem | null>(null);
  const [threadComments, setThreadComments] = useState<CommentItem[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);

  // Modals & Toast
  const [reportTarget, setReportTarget] = useState<{
    type: ReportItem['targetType'];
    id: string;
    postId: string;
    excerpt: string;
  } | null>(null);
  const [editingPost, setEditingPost] = useState<PostItem | null>(null);
  const [toast, setToast] = useState<string>('');

  // Moderation State
  const [modReports, setModReports] = useState<ReportItem[]>([]);
  const [modAppeals, setModAppeals] = useState<AppealItem[]>([]);
  const [modLogs, setModLogs] = useState<AuditLogItem[]>([]);
  const [loadingMod, setLoadingMod] = useState(false);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? '' : curr));
    }, 3000);
  }, []);

  useEffect(() => {
    testConnection();
  }, []);

  const loadFeed = useCallback(async () => {
    setLoadingPosts(true);
    try {
      const active = await fetchActivePosts();
      setPosts(active);
    } catch {
      setPosts([]);
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setFirebaseUid(null);
        setFirebaseEmail('');
        setProfile(null);
        setPrivateData(null);
        setRole('user');
        setSavedIds([]);
        setNotifications([]);
        setAuthReady(true);
        return;
      }

      setFirebaseUid(user.uid);
      setFirebaseEmail(user.email || '');

      try {
        const [prof, priv, resolvedRole] = await Promise.all([
          fetchProfile(user.uid),
          fetchUserPrivate(user.uid),
          fetchUserRole(user.uid, user.email, user.emailVerified),
        ]);
        setRole(resolvedRole);

        if (!prof || !priv) {
          setProfile(null);
          setPrivateData(null);
          setAuthModalMode('onboarding');
          setShowAuthModal(true);
        } else {
          setProfile(prof);
          setPrivateData(priv);
          const [saved, notifs] = await Promise.all([
            fetchSavedPostIds(user.uid).catch(() => []),
            fetchNotifications(user.uid).catch(() => []),
          ]);
          setSavedIds(saved);
          setNotifications(notifs);
        }
      } catch {
        setAuthModalMode('onboarding');
        setShowAuthModal(true);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const isMod = role === 'moderator' || role === 'senior_moderator' || role === 'admin';

  const loadModData = useCallback(async () => {
    if (!firebaseUid || !isMod) return;
    setLoadingMod(true);
    try {
      const [reps, apls, logs] = await Promise.all([
        fetchReportsForMod(),
        fetchAppeals(role === 'senior_moderator' || role === 'admin', firebaseUid),
        fetchAuditLogs(),
      ]);
      setModReports(reps);
      setModAppeals(apls);
      setModLogs(logs);
    } catch {
      showToast('Could not load moderation queue.');
    } finally {
      setLoadingMod(false);
    }
  }, [firebaseUid, isMod, role, showToast]);

  useEffect(() => {
    if (section === 'moderation' && isMod) {
      loadModData();
    }
  }, [section, isMod, loadModData]);

  const requireAuth = () => {
    if (!firebaseUid) {
      setAuthModalMode('guest_prompt');
      setShowAuthModal(true);
      return false;
    }
    if (!profile) {
      setAuthModalMode('onboarding');
      setShowAuthModal(true);
      return false;
    }
    return true;
  };

  const handleGoogleSignIn = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const handleCompleteOnboarding = async (handle: string, avatarSeed: string) => {
    if (!firebaseUid) return;
    const { profile: newProf, privateData: newPriv } = await createAccountRecords(
      firebaseUid,
      firebaseEmail,
      handle,
      avatarSeed
    );
    setProfile(newProf);
    setPrivateData(newPriv);
    setShowAuthModal(false);
    const notifs = await fetchNotifications(firebaseUid).catch(() => []);
    setNotifications(notifs);
    showToast(`Welcome, ${handle}.`);
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setSection('home');
    setSelectedPost(null);
    showToast('Signed out.');
  };

  const filteredPosts = useMemo(() => {
    const blocked = new Set(privateData?.blockedUids || []);
    const muted = new Set(privateData?.mutedUids || []);
    const mutedKeywords = privateData?.mutedKeywords || [];
    const q = searchQuery.trim().toLowerCase();

    let list = posts.filter((p) => {
      if (p.status !== 'active') return false;
      if (hiddenPostIds.includes(p.id)) return false;
      if (!p.isConfession && (blocked.has(p.ownerUid) || muted.has(p.ownerUid))) return false;
      if (mutedKeywords.some((kw) => `${p.title} ${p.body}`.toLowerCase().includes(kw))) return false;

      if (section === 'confessions' && !p.isConfession) return false;
      if (section === 'polls' && p.type !== 'poll') return false;
      if (section === 'saved' && !savedIds.includes(p.id)) return false;

      if (q) {
        const hay = `${p.title} ${p.body} ${p.displayAuthor} ${p.pollQuestion}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const effectiveSort: FeedSort = section === 'trending' ? 'trending' : sort;
    list = [...list].sort((a, b) => {
      if (effectiveSort === 'latest') return b.createdAt - a.createdAt;
      if (effectiveSort === 'popular') {
        return b.upvotes - b.downvotes + b.commentCount * 2 - (a.upvotes - a.downvotes + a.commentCount * 2);
      }
      const ageHrsA = Math.max(1, (Date.now() - a.createdAt) / 3600000);
      const ageHrsB = Math.max(1, (Date.now() - b.createdAt) / 3600000);
      const velA = (a.upvotes - a.downvotes + a.commentCount * 3) / Math.pow(ageHrsA + 2, 0.75);
      const velB = (b.upvotes - b.downvotes + b.commentCount * 3) / Math.pow(ageHrsB + 2, 0.75);
      return velB - velA;
    });

    return list;
  }, [posts, privateData, hiddenPostIds, section, searchQuery, savedIds, sort]);

  const trendingSidebar = useMemo(() => {
    return [...posts]
      .filter((p) => p.status === 'active')
      .sort((a, b) => b.upvotes - b.downvotes + b.commentCount * 2 - (a.upvotes - a.downvotes + a.commentCount * 2))
      .slice(0, 4);
  }, [posts]);

  const spotlightPoll = useMemo(() => {
    return posts.find((p) => p.status === 'active' && p.type === 'poll') || null;
  }, [posts]);

  const handleCreatePost = async (payload: {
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
  }) => {
    if (!requireAuth() || !firebaseUid || !profile) return;
    const created = await createPost({
      ownerUid: firebaseUid,
      profile,
      ...payload,
    });
    setPosts((prev) => [created, ...prev]);
    if (payload.isConfession) {
      setSection('confessions');
    } else if (payload.type === 'poll') {
      setSection('polls');
    }
    showToast(payload.isConfession ? 'Confession posted anonymously.' : 'Published to campus feed.');
  };

  const handleVotePost = async (post: PostItem, value: 1 | -1) => {
    if (!requireAuth() || !firebaseUid) return;
    if (post.ownerUid === firebaseUid) return;

    const prevVote = userVotes[post.id] || 0;
    const nextVote: 1 | -1 | 0 = prevVote === value ? 0 : value;
    setUserVotes((prev) => ({ ...prev, [post.id]: nextVote }));

    try {
      const updated = await castPostVote(post, firebaseUid, nextVote, prevVote);
      const apply = (p: PostItem) => (p.id === post.id ? { ...p, ...updated } : p);
      setPosts((prev) => prev.map(apply));
      setSelectedPost((curr) => (curr ? apply(curr) : null));
    } catch {
      setUserVotes((prev) => ({ ...prev, [post.id]: prevVote }));
      showToast('Vote could not be saved.');
    }
  };

  const handlePollVote = async (post: PostItem, indices: number[]) => {
    if (!requireAuth() || !firebaseUid || indices.length === 0) return;
    setPollChoices((prev) => ({ ...prev, [post.id]: indices }));

    try {
      const updated = await castPollVote(post, firebaseUid, indices);
      const apply = (p: PostItem) => (p.id === post.id ? { ...p, ...updated } : p);
      setPosts((prev) => prev.map(apply));
      setSelectedPost((curr) => (curr ? apply(curr) : null));
      showToast('Poll vote recorded.');
    } catch {
      showToast('Could not submit poll vote.');
    }
  };

  const handleOpenThread = async (post: PostItem) => {
    setSelectedPost(post);
    setLoadingComments(true);
    try {
      const cmts = await fetchComments(post.id);
      setThreadComments(cmts);
    } catch {
      setThreadComments([]);
    } finally {
      setLoadingComments(false);
    }
  };

  const handleAddComment = async (post: PostItem, parentId: string, depth: number, body: string) => {
    if (!requireAuth() || !firebaseUid || !profile) return;
    const created = await addComment({
      post,
      ownerUid: firebaseUid,
      profile,
      parentId,
      depth,
      body,
    });
    setThreadComments((prev) => [...prev, created]);
    setPosts((prev) =>
      prev.map((p) => (p.id === post.id ? { ...p, commentCount: p.commentCount + 1 } : p))
    );
    setSelectedPost((curr) =>
      curr && curr.id === post.id ? { ...curr, commentCount: curr.commentCount + 1 } : curr
    );
    showToast('Reply posted.');
  };

  const handleToggleSave = async (post: PostItem) => {
    if (!requireAuth() || !firebaseUid) return;
    const isCurrentlySaved = savedIds.includes(post.id);
    const next = isCurrentlySaved ? savedIds.filter((id) => id !== post.id) : [...savedIds, post.id];
    setSavedIds(next);
    try {
      await toggleSavedPost(firebaseUid, post.id, !isCurrentlySaved);
      showToast(isCurrentlySaved ? 'Removed from saved.' : 'Saved to bookmarks.');
    } catch {
      setSavedIds(savedIds);
      showToast('Could not update bookmark.');
    }
  };

  const handleReportSubmit = async (category: string, details: string) => {
    if (!requireAuth() || !firebaseUid || !reportTarget) return;
    const created = await submitReport({
      reporterUid: firebaseUid,
      targetType: reportTarget.type,
      targetId: reportTarget.id,
      targetPostId: reportTarget.postId,
      targetExcerpt: reportTarget.excerpt,
      category,
      details,
    });
    if (isMod) setModReports((prev) => [created, ...prev]);
    showToast(`Report submitted (${created.priority} priority).`);
  };

  const handleEditSave = async (post: PostItem, updates: { title: string; body: string; category: Category }) => {
    if (!firebaseUid) return;
    await editPost(post.id, updates);
    const apply = (p: PostItem) => (p.id === post.id ? { ...p, ...updates, isEdited: true } : p);
    setPosts((prev) => prev.map(apply));
    setSelectedPost((curr) => (curr ? apply(curr) : null));
    showToast('Post updated.');
  };

  const handleDeletePost = async (post: PostItem) => {
    if (!firebaseUid) return;
    await softDeletePost(post.id);
    setPosts((prev) => prev.filter((p) => p.id !== post.id));
    if (selectedPost?.id === post.id) setSelectedPost(null);
    showToast('Post deleted.');
  };

  const handleMuteUser = async (targetUid: string, handle: string) => {
    if (!requireAuth() || !firebaseUid || !privateData) return;
    const next = Array.from(new Set([...privateData.mutedUids, targetUid]));
    await updateUserPrivateControls(firebaseUid, { mutedUids: next });
    setPrivateData({ ...privateData, mutedUids: next });
    showToast(`Muted ${handle}.`);
  };

  const handleBlockUser = async (targetUid: string, handle: string) => {
    if (!requireAuth() || !firebaseUid || !privateData) return;
    const next = Array.from(new Set([...privateData.blockedUids, targetUid]));
    await updateUserPrivateControls(firebaseUid, { blockedUids: next });
    setPrivateData({ ...privateData, blockedUids: next });
    showToast(`Blocked ${handle}.`);
  };

  const handleActionReport = async (
    report: ReportItem,
    nextStatus: ReportStatus,
    resolutionAction: string,
    note: string,
    removeTarget: boolean
  ) => {
    if (!firebaseUid || !isMod) return;
    const actorRole = role === 'admin' || role === 'senior_moderator' ? role : 'moderator';
    await resolveReportWithAudit({
      report,
      actorUid: firebaseUid,
      actorRole,
      nextStatus,
      resolutionAction,
      moderatorNote: note,
      removeTargetPost: removeTarget,
    });
    if (removeTarget && report.targetType === 'post') {
      setPosts((prev) => prev.filter((p) => p.id !== report.targetId));
    }
    await loadModData();
    showToast(`Report marked ${nextStatus}.`);
  };

  const navigateTo = (next: NavSection) => {
    setSection(next);
    setSelectedPost(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  const isExploreView = !selectedPost && section === 'explore';

  const isFeedView =
    !selectedPost &&
    (section === 'home' || section === 'trending' || section === 'confessions' || section === 'polls' || section === 'saved');

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Compact Sticky Top Bar — 3-Zone Contract with ss-social Logo */}
      <header className="sticky top-0 z-30 h-14 bg-[var(--bg-surface)]/95 backdrop-blur border-b border-[var(--border-subtle)] px-4 lg:px-6 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => navigateTo('home')}
          className="rounded-lg transition-opacity hover:opacity-85 shrink-0"
          aria-label="ss-social home"
        >
          <BrandLogo size="md" />
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--text-muted)]">
          {(
            [
              { id: 'home', label: 'Feed' },
              { id: 'explore', label: 'Explore' },
              { id: 'confessions', label: 'Confessions' },
              { id: 'polls', label: 'Polls' },
              { id: 'guidelines', label: 'Guidelines' },
            ] as const
          ).map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[var(--text-primary)] ${
                  active
                    ? 'text-[var(--accent-ink)] font-semibold underline underline-offset-[18px] decoration-2 decoration-[var(--accent)]'
                    : ''
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={darkMode ? 'Light mode' : 'Dark mode'}
            className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-ink)] hover:bg-[var(--accent-soft)] transition-colors"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {profile ? (
            <button
              type="button"
              onClick={() => navigateTo('profile')}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 shadow-sm"
            >
              <span className="max-w-[116px] truncate">{profile.handle}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAuthModalMode('guest_prompt');
                setShowAuthModal(true);
              }}
              className="brand-btn px-4 py-1.5 rounded-lg text-xs font-semibold transition-opacity hover:opacity-95 whitespace-nowrap shrink-0"
            >
              Sign in
            </button>
          )}
        </div>
      </header>

      {/* Main 3-Column Unified Workspace (Streamlined Left Rail without Channels + Center Feed + Right Rail) */}
      <div className="max-w-[1360px] mx-auto flex items-start justify-center">
        {/* Left Navigation Sidebar */}
        <aside className="hidden lg:flex flex-col w-[232px] shrink-0 sticky top-14 h-[calc(100vh-3.5rem)] border-r border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-5 overflow-y-auto no-scrollbar">
          <div className="space-y-1">
            {(
              [
                { id: 'home', label: 'Home', icon: Home },
                { id: 'trending', label: 'Trending', icon: Flame },
                { id: 'explore', label: 'Explore', icon: Compass },
                { id: 'confessions', label: 'Confessions', icon: EyeOff },
                { id: 'polls', label: 'Polls', icon: BarChart3 },
                { id: 'saved', label: 'Saved', icon: Bookmark },
                { id: 'notifications', label: 'Notifications', icon: Bell, count: unreadNotifCount },
                { id: 'guidelines', label: 'Guidelines', icon: Shield },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = section === item.id && !selectedPost;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if ((item.id === 'saved' || item.id === 'notifications') && !requireAuth()) return;
                    navigateTo(item.id);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-colors ${
                    active
                      ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-ink)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="flex items-center gap-3 truncate">
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {'count' in item && item.count && item.count > 0 ? (
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--upvote)]">
                      {item.count}
                    </span>
                  ) : null}
                </button>
              );
            })}

            {isMod && (
              <button
                type="button"
                onClick={() => navigateTo('moderation')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
                  section === 'moderation'
                    ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-ink)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)]'
                }`}
              >
                <ShieldCheck className="w-[18px] h-[18px] shrink-0" />
                <span>Mod Queue</span>
              </button>
            )}
          </div>

          <div className="mt-auto pt-5">
            {profile ? (
              <button
                type="button"
                onClick={() => navigateTo('profile')}
                className="w-full flex items-center gap-2.5 p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/40 transition-colors text-left"
              >
                <AnonAvatar seed={profile.avatarSeed} handle={profile.handle} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {profile.handle}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] truncate">
                    Anonymous profile
                  </p>
                </div>
              </button>
            ) : (
              <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2.5">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Browsing as guest
                </p>
                <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                  Sign in to post, vote, and comment anonymously.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setAuthModalMode('guest_prompt');
                    setShowAuthModal(true);
                  }}
                  className="w-full py-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-ink)] text-xs font-semibold hover:opacity-90 transition-opacity"
                >
                  Join ss-social
                </button>
              </div>
            )}
          </div>
        </aside>

        {/* Center Content Column — Wider visual canvas on Explore, reading measure on Home */}
        <main
          className={`flex-1 min-w-0 w-full min-h-[calc(100vh-3.5rem)] border-x border-[var(--border-subtle)] bg-[var(--bg-surface)] pb-20 lg:pb-8 ${
            isExploreView ? 'max-w-[960px]' : 'max-w-[760px]'
          }`}
        >
          {selectedPost ? (
            <ThreadDrawer
              post={selectedPost}
              comments={threadComments}
              currentProfile={profile}
              userVote={userVotes[selectedPost.id] || 0}
              isSaved={savedIds.includes(selectedPost.id)}
              pollChoice={pollChoices[selectedPost.id] || []}
              loadingComments={loadingComments}
              onBack={() => setSelectedPost(null)}
              onVotePost={handleVotePost}
              onPollVote={handlePollVote}
              onToggleSave={handleToggleSave}
              onReportPost={(post) => {
                if (!requireAuth()) return;
                setReportTarget({
                  type: post.type === 'poll' ? 'poll' : 'post',
                  id: post.id,
                  postId: post.id,
                  excerpt: post.title || post.body.slice(0, 140),
                });
              }}
              onReportComment={(comment) => {
                if (!requireAuth()) return;
                setReportTarget({
                  type: 'comment',
                  id: comment.id,
                  postId: comment.postId,
                  excerpt: comment.body.slice(0, 180),
                });
              }}
              onAddComment={handleAddComment}
              onVoteComment={() => {}}
              onRequireAuth={requireAuth}
            />
          ) : section === 'guidelines' ? (
            <GuidelinesView />
          ) : section === 'moderation' && isMod ? (
            <ModerationConsole
              role={role}
              reports={modReports}
              appeals={modAppeals}
              auditLogs={modLogs}
              loading={loadingMod}
              onRefresh={loadModData}
              onActionReport={handleActionReport}
            />
          ) : section === 'profile' && profile && privateData ? (
            <ProfileView
              profile={profile}
              privateData={privateData}
              role={role}
              myPosts={posts.filter((p) => p.ownerUid === profile.uid)}
              onUpdateProfile={async (updates) => {
                await updateProfileDetails(profile.uid, updates);
                setProfile({
                  ...profile,
                  ...(updates.bio !== undefined ? { bio: updates.bio } : {}),
                  ...(updates.handle !== undefined ? { handle: updates.handle } : {}),
                  ...(updates.avatarSeed !== undefined ? { avatarSeed: updates.avatarSeed } : {}),
                  ...(updates.updateHandleTimestamp ? { lastHandleChangeAt: Date.now() } : {}),
                });
              }}
              onUpdatePrivate={async (updates) => {
                await updateUserPrivateControls(profile.uid, updates);
                setPrivateData({ ...privateData, ...updates });
              }}
              onSubmitAppeal={async (actionId, reason) => {
                const apl = await submitAppeal(profile.uid, actionId, reason);
                setModAppeals((prev) => [apl, ...prev]);
              }}
              onSignOut={handleSignOut}
              onOpenPost={handleOpenThread}
            />
          ) : section === 'notifications' && profile ? (
            <div className="divide-y divide-[var(--border-subtle)] min-h-[70vh]">
              <div className="px-5 py-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">Notifications</h2>
                {unreadNotifCount > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      await Promise.all(
                        notifications.filter((n) => !n.read).map((n) => markNotificationRead(profile.uid, n.id))
                      );
                      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                    }}
                    className="text-xs font-medium text-[var(--accent-ink)] hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <div className="py-16 text-center space-y-1">
                  <p className="text-sm font-medium text-[var(--text-primary)]">No notifications yet</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Replies, poll outcomes, and moderation updates will appear here.
                  </p>
                </div>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={async () => {
                      if (!n.read) {
                        await markNotificationRead(profile.uid, n.id);
                        setNotifications((prev) =>
                          prev.map((item) => (item.id === n.id ? { ...item, read: true } : item))
                        );
                      }
                    }}
                    className={`w-full px-5 py-4 text-left transition-colors ${
                      n.read ? 'opacity-70' : 'bg-[var(--accent-soft)]/50'
                    }`}
                  >
                    <p className="text-sm font-medium text-[var(--text-primary)]">{n.title}</p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">{n.body}</p>
                  </button>
                ))
              )}
            </div>
          ) : isExploreView ? (
            <ExploreGrid
              posts={filteredPosts}
              loading={loadingPosts}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onOpenThread={handleOpenThread}
              onGoHomeToPost={() => navigateTo('home')}
            />
          ) : isFeedView ? (
            <>
              {/* Feed Header + Segmented Sort Controls */}
              <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 min-w-0">
                  <h1 className="text-base sm:text-lg font-semibold text-[var(--text-primary)] truncate">
                    {section === 'confessions'
                      ? 'Confessions'
                      : section === 'polls'
                        ? 'Campus Polls'
                        : section === 'saved'
                          ? 'Saved Posts'
                          : section === 'trending'
                            ? 'Trending'
                            : 'Home'}
                  </h1>
                </div>

                <div className="inline-flex items-center p-1 rounded-lg bg-[var(--bg-surface-alt)]">
                  {(['trending', 'popular', 'latest'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSort(s)}
                      className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                        sort === s
                          ? 'bg-[var(--bg-surface)] text-[var(--accent-ink)] shadow-sm font-semibold'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Instagram Stories-style Highlights Strip exclusively on Home */}
              {section === 'home' && (
                <HomeHighlightsRail
                  recentPosts={filteredPosts}
                  onQuickNavigate={(target) => {
                    if (target === 'trending') {
                      setSort('trending');
                      navigateTo('trending');
                    } else {
                      navigateTo(target);
                    }
                  }}
                  onOpenThread={handleOpenThread}
                />
              )}

              {/* Mobile Search (Home/other feeds only; Explore has its own top search bar) */}
              <div className="xl:hidden px-4 py-3 border-b border-[var(--border-subtle)]">
                <div className="relative">
                  <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search posts, confessions, polls…"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                </div>
              </div>

              {/* Inline Composer */}
              {section !== 'saved' && (
                <Composer
                  profile={profile}
                  compact
                  defaultMode={
                    section === 'confessions'
                      ? 'confession'
                      : section === 'polls'
                        ? 'poll'
                        : 'post'
                  }
                  onRequireAuth={requireAuth}
                  onSubmit={handleCreatePost}
                />
              )}

              {/* Feed Stream or Clean Empty State */}
              {loadingPosts ? (
                <div className="p-6 space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-24 rounded-xl bg-[var(--bg-surface-alt)] animate-pulse" />
                  ))}
                </div>
              ) : filteredPosts.length === 0 ? (
                <div className="py-20 px-6 text-center max-w-md mx-auto space-y-3">
                  <div className="w-11 h-11 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center mx-auto">
                    <MessageSquarePlus className="w-5 h-5" />
                  </div>
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    {section === 'saved'
                      ? 'No saved posts yet'
                      : searchQuery
                        ? `No matches for "${searchQuery}"`
                        : section === 'confessions'
                          ? 'No confessions yet'
                          : section === 'polls'
                            ? 'No campus polls yet'
                            : 'The feed is quiet'}
                  </h2>
                  <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                    {section === 'saved'
                      ? 'Bookmark posts you want to revisit later from the campus feed.'
                      : searchQuery
                        ? 'Try another keyword or clear your search.'
                        : 'Start the first real conversation under your anonymous handle, or post an Anonymous Confession.'}
                  </p>
                  <div className="flex items-center justify-center gap-2 pt-2">
                    {searchQuery ? (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="px-4 py-2 rounded-xl border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)]"
                      >
                        Clear search
                      </button>
                    ) : !profile && section !== 'saved' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthModalMode('guest_prompt');
                          setShowAuthModal(true);
                        }}
                        className="brand-btn px-4 py-2 rounded-xl text-xs font-semibold transition-opacity hover:opacity-95"
                      >
                        Sign in to post first
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div>
                  {filteredPosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      currentUid={profile?.uid || null}
                      userVote={userVotes[post.id] || 0}
                      isSaved={savedIds.includes(post.id)}
                      pollChoice={pollChoices[post.id] || []}
                      onVote={handleVotePost}
                      onPollVote={handlePollVote}
                      onOpenThread={handleOpenThread}
                      onToggleSave={handleToggleSave}
                      onReport={(p) => {
                        if (!requireAuth()) return;
                        setReportTarget({
                          type: p.type === 'poll' ? 'poll' : 'post',
                          id: p.id,
                          postId: p.id,
                          excerpt: p.title || p.body.slice(0, 140),
                        });
                      }}
                      onEdit={(p) => setEditingPost(p)}
                      onDelete={handleDeletePost}
                      onMuteUser={handleMuteUser}
                      onBlockUser={handleBlockUser}
                      onHidePost={(id) => {
                        setHiddenPostIds((prev) => [...prev, id]);
                        showToast('Post hidden from your feed.');
                      }}
                    />
                  ))}
                </div>
              )}
            </>
          ) : null}
        </main>

        {/* Right Contextual Sidebar (hidden on visual Explore view so the grid breathes like Instagram Explore) */}
        {!isExploreView && (
        <aside className="hidden xl:flex flex-col w-[304px] shrink-0 sticky top-14 h-[calc(100vh-3.5rem)] px-5 py-5 space-y-6 overflow-y-auto no-scrollbar">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (selectedPost) setSelectedPost(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  navigateTo('explore');
                }
              }}
              placeholder="Search ss-social…"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3">
            <h2 className="text-xs font-semibold text-[var(--text-primary)]">
              Trending on campus
            </h2>
            {trendingSidebar.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Trending discussions will appear here as posts gain votes and replies.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {trendingSidebar.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleOpenThread(p)}
                    className="w-full py-2.5 text-left group"
                  >
                    <p className="text-[11px] text-[var(--text-muted)]">
                      <span className="font-mono tabular-nums">{p.upvotes - p.downvotes}</span> votes ·{' '}
                      <span className="font-mono tabular-nums">{p.commentCount}</span>{' '}
                      {p.commentCount === 1 ? 'reply' : 'replies'}
                    </p>
                    <p className="text-xs font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-ink)] mt-0.5 line-clamp-2 leading-snug transition-colors">
                      {p.title}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </section>

          {spotlightPoll && (
            <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-2.5">
              <p className="text-[11px] font-medium text-[var(--accent-ink)]">Active campus poll</p>
              <p className="text-xs font-semibold text-[var(--text-primary)] leading-snug">
                {spotlightPoll.pollQuestion || spotlightPoll.title}
              </p>
              <p className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                {spotlightPoll.pollTotalVotes} participants
              </p>
              <button
                type="button"
                onClick={() => handleOpenThread(spotlightPoll)}
                className="w-full py-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-ink)] text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                View poll & discuss
              </button>
            </section>
          )}

          <section className="pt-3 border-t border-[var(--border-subtle)] space-y-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
            <p className="font-semibold text-[var(--text-secondary)]">Single-College Community</p>
            <p>
              Anonymous campus discussions. Your name and email are never shown publicly.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigateTo('guidelines')}
                className="text-[var(--accent-ink)] hover:underline underline-offset-2"
              >
                Guidelines
              </button>
              <button
                type="button"
                onClick={() => navigateTo('confessions')}
                className="text-[var(--accent-ink)] hover:underline underline-offset-2"
              >
                Confessions
              </button>
            </div>
          </section>
        </aside>
        )}
      </div>

      {/* Compact Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-[var(--bg-surface)]/95 backdrop-blur border-t border-[var(--border-subtle)] grid grid-cols-5 items-center"
      >
        {(
          [
            { id: 'home', label: 'Home', icon: Home },
            { id: 'explore', label: 'Explore', icon: Compass },
            { id: 'confessions', label: 'Confess', icon: EyeOff },
            { id: 'polls', label: 'Polls', icon: BarChart3 },
            { id: 'profile', label: profile ? 'Profile' : 'Sign in', icon: User },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id && !selectedPost;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (tab.id === 'profile' && !requireAuth()) return;
                navigateTo(tab.id);
              }}
              className={`flex flex-col items-center justify-center h-full gap-0.5 transition-colors ${
                active ? 'text-[var(--accent-ink)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium leading-none">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <AuthOnboardingModal
        isOpen={showAuthModal && authReady}
        mode={authModalMode}
        pendingEmail={firebaseEmail}
        onClose={() => setShowAuthModal(false)}
        onGoogleSignIn={handleGoogleSignIn}
        onCompleteOnboarding={handleCompleteOnboarding}
      />

      <ReportModal
        isOpen={Boolean(reportTarget)}
        targetLabel={reportTarget?.excerpt || ''}
        onClose={() => setReportTarget(null)}
        onSubmit={handleReportSubmit}
      />

      <EditPostModal
        post={editingPost}
        onClose={() => setEditingPost(null)}
        onSave={handleEditSave}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
