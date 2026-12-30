export const CATEGORIES = [
  'General',
  'Confessions',
  'Memes',
  'Academics',
  'Campus Life',
  'Events',
  'Questions',
  'Suggestions',
  'Lost and Found',
  'Polls',
] as const;

export type Category = (typeof CATEGORIES)[number];

export type PostType = 'post' | 'confession' | 'poll' | 'image';
export type ContentStatus = 'active' | 'removed' | 'deleted';
export type UserRole = 'user' | 'moderator' | 'senior_moderator' | 'admin';
export type FeedSort = 'trending' | 'popular' | 'latest';
export type CommentSort = 'popular' | 'newest' | 'oldest';
export type ReportPriority = 'critical' | 'high' | 'normal' | 'low';
export type ReportStatus = 'pending' | 'escalated' | 'resolved' | 'dismissed';
export type AppealStatus = 'pending' | 'upheld' | 'reversed';

export type NavSection =
  | 'home'
  | 'trending'
  | 'explore'
  | 'confessions'
  | 'polls'
  | 'saved'
  | 'notifications'
  | 'profile'
  | 'guidelines'
  | 'moderation';

export const REPORT_CATEGORIES = [
  'Bullying or harassment',
  'Hate speech',
  'Doxxing',
  'Personal information exposure',
  'Threats and intimidation',
  'Non-consensual intimate content',
  'Sexual exploitation',
  'Impersonation',
  'Harmful allegations about identifiable individuals',
  'Spam',
  'Malicious links',
  'Self-harm or immediate safety concerns',
  'Other violations',
] as const;

export const REPORT_PRIORITY_MAP: Record<string, ReportPriority> = {
  'Threats and intimidation': 'critical',
  'Doxxing': 'critical',
  'Personal information exposure': 'critical',
  'Self-harm or immediate safety concerns': 'critical',
  'Non-consensual intimate content': 'high',
  'Sexual exploitation': 'high',
  'Bullying or harassment': 'high',
  'Hate speech': 'high',
  'Harmful allegations about identifiable individuals': 'normal',
  'Impersonation': 'normal',
  'Spam': 'normal',
  'Malicious links': 'normal',
  'Other violations': 'low',
};

export const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  '10minutemail.com',
  'guerrillamail.com',
  'yopmail.com',
  'trashmail.com',
  'sharklasers.com',
  'getnada.com',
  'dispostable.com',
  'fakeinbox.com',
]);

export const CONTENT_LIMITS = {
  POST_TITLE_MAX: 150,
  POST_BODY_MAX: 10000,
  COMMENT_MAX: 3000,
  POLL_QUESTION_MAX: 300,
  POLL_OPTIONS_MIN: 2,
  POLL_OPTIONS_MAX: 10,
  BIO_MAX: 240,
  HANDLE_MIN: 3,
  HANDLE_MAX: 28,
  MAX_NESTED_DEPTH: 4, // 0..4 => 5 levels total
  HANDLE_CHANGE_COOLDOWN_DAYS: 30,
} as const;

export interface PublicProfile {
  uid: string;
  handle: string;
  avatarSeed: string;
  bio: string;
  status: 'active' | 'restricted' | 'suspended';
  lastHandleChangeAt: number;
  createdAt: number;
}

export interface UserPrivate {
  email: string;
  ageConfirmed: boolean;
  termsAccepted: boolean;
  blockedUids: string[];
  mutedUids: string[];
  mutedKeywords: string[];
  notifInAppReplies: boolean;
  notifInAppModeration: boolean;
  allowMessageRequests: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface PostItem {
  id: string;
  ownerUid: string;
  type: PostType;
  category: Category;
  title: string;
  body: string;
  imageUrl: string;
  imageAlt: string;
  isConfession: boolean;
  displayAuthor: string;
  displayAvatar: string;
  upvotes: number;
  downvotes: number;
  commentCount: number;
  isEdited: boolean;
  status: ContentStatus;
  pollQuestion: string;
  pollOptions: string[];
  pollTallies: number[];
  pollTotalVotes: number;
  pollMultiple: boolean;
  pollEndsAt: number | null;
  createdAt: number;
  updatedAt: number;
  isSeed?: boolean;
}

export interface CommentItem {
  id: string;
  postId: string;
  parentId: string;
  depth: number;
  ownerUid: string;
  displayAuthor: string;
  displayAvatar: string;
  body: string;
  upvotes: number;
  downvotes: number;
  isEdited: boolean;
  status: ContentStatus;
  createdAt: number;
  updatedAt: number;
}

export interface NotificationItem {
  id: string;
  type: 'reply' | 'comment' | 'moderation' | 'appeal' | 'poll' | 'system';
  title: string;
  body: string;
  targetPostId: string;
  read: boolean;
  createdAt: number;
}

export interface ReportItem {
  id: string;
  reporterUid: string;
  targetType: 'post' | 'comment' | 'poll' | 'profile';
  targetId: string;
  targetPostId: string;
  targetExcerpt: string;
  category: string;
  priority: ReportPriority;
  details: string;
  status: ReportStatus;
  moderatorNote: string;
  resolutionAction: string;
  assignedModUid: string;
  createdAt: number;
  updatedAt: number;
}

export interface AppealItem {
  id: string;
  appellantUid: string;
  actionId: string;
  reason: string;
  status: AppealStatus;
  reviewerUid: string;
  decisionNote: string;
  createdAt: number;
  updatedAt: number;
}

export interface AuditLogItem {
  id: string;
  actorUid: string;
  actorRole: 'moderator' | 'senior_moderator' | 'admin';
  action: string;
  targetType: string;
  targetId: string;
  reason: string;
  previousState: string;
  newState: string;
  createdAt: number;
}

const ADJECTIVES = [
  'Silent',
  'Midnight',
  'Curious',
  'Hidden',
  'Quiet',
  'Wandering',
  'Amber',
  'Misty',
  'Swift',
  'Brisk',
  'Calm',
  'Clever',
  'Dusk',
  'Echo',
  'Frost',
  'Crimson',
  'Lucid',
  'Paper',
  'Silver',
  'Velvet',
];

const ANIMALS = [
  'Fox',
  'Otter',
  'Panda',
  'Raven',
  'Owl',
  'Sparrow',
  'Badger',
  'Heron',
  'Kestrel',
  'Lynx',
  'Finch',
  'Crane',
  'Koala',
  'Robin',
  'Wren',
  'Stag',
  'Harrier',
  'Lemur',
  'Swift',
  'Marten',
];

const AVATAR_TONES = ['peach', 'blush', 'mint', 'plum', 'butter', 'sage', 'terracotta', 'stone'];

export function generateAnonymousHandle(): { handle: string; avatarSeed: string } {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const animal = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
  const num = Math.floor(10 + Math.random() * 89);
  const tone = AVATAR_TONES[Math.floor(Math.random() * AVATAR_TONES.length)];
  return {
    handle: `${adj}${animal}${num}`,
    avatarSeed: `${animal.toLowerCase()}-${tone}`,
  };
}

export function validateHandle(raw: string): string | null {
  const h = raw.trim();
  if (h.length < CONTENT_LIMITS.HANDLE_MIN || h.length > CONTENT_LIMITS.HANDLE_MAX) {
    return 'Handle must be 3–28 characters.';
  }
  if (!/^[a-zA-Z0-9_]+$/.test(h)) {
    return 'Use only letters, numbers, and underscores.';
  }
  const lowered = h.toLowerCase();
  const reserved = ['admin', 'moderator', 'official', 'principal', 'dean', 'staff', 'anonymousconfession'];
  if (reserved.some((w) => lowered.includes(w))) {
    return 'Reserved or impersonation terms are not allowed.';
  }
  return null;
}

export function isDisposableEmail(email: string): boolean {
  const domain = email.split('@')[1]?.toLowerCase().trim() ?? '';
  return DISPOSABLE_EMAIL_DOMAINS.has(domain);
}

export function formatRelativeTime(timestampMs: number): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 60) return `${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d`;
  const date = new Date(timestampMs);
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatRemainingTime(endsAt: number | null): string {
  if (!endsAt) return 'Open poll';
  const diffMs = endsAt - Date.now();
  if (diffMs <= 0) return 'Poll closed';
  const hours = Math.floor(diffMs / 3600000);
  if (hours < 24) return `${hours}h left`;
  const days = Math.ceil(hours / 24);
  return `${days}d left`;
}
