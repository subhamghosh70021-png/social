import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AppealItem,
  AuditLogItem,
  Category,
  CommentItem,
  NotificationItem,
  PostItem,
  PostType,
  PublicProfile,
  REPORT_PRIORITY_MAP,
  ReportItem,
  ReportStatus,
  UserPrivate,
  UserRole,
} from '../types';
import { BOOTSTRAPPED_ADMIN_EMAIL, OperationType, auth, db, handleFirestoreError } from './firebase';

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  if (val && typeof val === 'object' && 'seconds' in val) {
    return (val as { seconds: number }).seconds * 1000;
  }
  return Date.now();
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function docToPost(id: string, data: Record<string, unknown>): PostItem {
  return {
    id,
    ownerUid: String(data.ownerUid ?? ''),
    type: (data.type as PostType) || 'post',
    category: (data.category as Category) || 'General',
    title: String(data.title ?? ''),
    body: String(data.body ?? ''),
    imageUrl: String(data.imageUrl ?? ''),
    imageAlt: String(data.imageAlt ?? ''),
    isConfession: Boolean(data.isConfession),
    displayAuthor: String(data.displayAuthor ?? 'Anonymous'),
    displayAvatar: String(data.displayAvatar ?? 'stone'),
    upvotes: Number(data.upvotes ?? 0),
    downvotes: Number(data.downvotes ?? 0),
    commentCount: Number(data.commentCount ?? 0),
    isEdited: Boolean(data.isEdited),
    status: (data.status as PostItem['status']) || 'active',
    pollQuestion: String(data.pollQuestion ?? ''),
    pollOptions: Array.isArray(data.pollOptions) ? data.pollOptions.map(String) : [],
    pollTallies: Array.isArray(data.pollTallies) ? data.pollTallies.map(Number) : [],
    pollTotalVotes: Number(data.pollTotalVotes ?? 0),
    pollMultiple: Boolean(data.pollMultiple),
    pollEndsAt: data.pollEndsAt ? toMs(data.pollEndsAt) : null,
    createdAt: toMs(data.createdAt),
    updatedAt: toMs(data.updatedAt),
  };
}

function docToComment(id: string, data: Record<string, unknown>): CommentItem {
  return {
    id,
    postId: String(data.postId ?? ''),
    parentId: String(data.parentId ?? ''),
    depth: Number(data.depth ?? 0),
    ownerUid: String(data.ownerUid ?? ''),
    displayAuthor: String(data.displayAuthor ?? 'Anonymous'),
    displayAvatar: String(data.displayAvatar ?? 'stone'),
    body: String(data.body ?? ''),
    upvotes: Number(data.upvotes ?? 0),
    downvotes: Number(data.downvotes ?? 0),
    isEdited: Boolean(data.isEdited),
    status: (data.status as CommentItem['status']) || 'active',
    createdAt: toMs(data.createdAt),
    updatedAt: toMs(data.updatedAt),
  };
}

export async function fetchUserRole(uid: string, email: string | null | undefined, emailVerified: boolean): Promise<UserRole> {
  if (emailVerified && email === BOOTSTRAPPED_ADMIN_EMAIL) {
    return 'admin';
  }
  try {
    const snap = await getDoc(doc(db, 'roles', uid));
    if (snap.exists()) {
      const role = snap.data().role as UserRole;
      if (role === 'admin' || role === 'senior_moderator' || role === 'moderator') {
        return role;
      }
    }
    return 'user';
  } catch {
    return 'user';
  }
}

export async function fetchProfile(uid: string): Promise<PublicProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'profiles', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid,
      handle: String(d.handle ?? ''),
      avatarSeed: String(d.avatarSeed ?? 'fox-peach'),
      bio: String(d.bio ?? ''),
      status: (d.status as PublicProfile['status']) || 'active',
      lastHandleChangeAt: toMs(d.lastHandleChangeAt),
      createdAt: toMs(d.createdAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `profiles/${uid}`);
  }
}

export async function fetchUserPrivate(uid: string): Promise<UserPrivate | null> {
  try {
    const snap = await getDoc(doc(db, 'userPrivate', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      email: String(d.email ?? ''),
      ageConfirmed: Boolean(d.ageConfirmed),
      termsAccepted: Boolean(d.termsAccepted),
      blockedUids: Array.isArray(d.blockedUids) ? d.blockedUids.map(String) : [],
      mutedUids: Array.isArray(d.mutedUids) ? d.mutedUids.map(String) : [],
      mutedKeywords: Array.isArray(d.mutedKeywords) ? d.mutedKeywords.map(String) : [],
      notifInAppReplies: d.notifInAppReplies !== false,
      notifInAppModeration: d.notifInAppModeration !== false,
      allowMessageRequests: d.allowMessageRequests !== false,
      createdAt: toMs(d.createdAt),
      updatedAt: toMs(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `userPrivate/${uid}`);
  }
}

export async function createAccountRecords(
  uid: string,
  email: string,
  handle: string,
  avatarSeed: string
): Promise<{ profile: PublicProfile; privateData: UserPrivate }> {
  const batch = writeBatch(db);
  const profileRef = doc(db, 'profiles', uid);
  const privateRef = doc(db, 'userPrivate', uid);
  const notifRef = doc(db, 'userPrivate', uid, 'notifications', makeId('welcome'));

  batch.set(profileRef, {
    handle,
    avatarSeed,
    bio: '',
    status: 'active',
    lastHandleChangeAt: serverTimestamp(),
    createdAt: serverTimestamp(),
  });

  batch.set(privateRef, {
    email: email.slice(0, 160),
    ageConfirmed: true,
    termsAccepted: true,
    blockedUids: [],
    mutedUids: [],
    mutedKeywords: [],
    notifInAppReplies: true,
    notifInAppModeration: true,
    allowMessageRequests: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(notifRef, {
    type: 'system',
    title: 'Welcome to ss-social',
    body: `Your persistent anonymous handle is ${handle}. Confessions always post under Anonymous Confession.`,
    targetPostId: '',
    read: false,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `profiles/${uid}`);
  }

  const now = Date.now();
  return {
    profile: {
      uid,
      handle,
      avatarSeed,
      bio: '',
      status: 'active',
      lastHandleChangeAt: now,
      createdAt: now,
    },
    privateData: {
      email,
      ageConfirmed: true,
      termsAccepted: true,
      blockedUids: [],
      mutedUids: [],
      mutedKeywords: [],
      notifInAppReplies: true,
      notifInAppModeration: true,
      allowMessageRequests: true,
      createdAt: now,
      updatedAt: now,
    },
  };
}

export async function updateProfileDetails(
  uid: string,
  updates: { bio?: string; handle?: string; avatarSeed?: string; updateHandleTimestamp?: boolean }
): Promise<void> {
  const payload: Record<string, unknown> = {};
  if (updates.bio !== undefined) payload.bio = updates.bio.slice(0, 240);
  if (updates.avatarSeed !== undefined) payload.avatarSeed = updates.avatarSeed.slice(0, 40);
  if (updates.handle !== undefined) payload.handle = updates.handle.slice(0, 28);
  if (updates.updateHandleTimestamp) payload.lastHandleChangeAt = serverTimestamp();

  try {
    await updateDoc(doc(db, 'profiles', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `profiles/${uid}`);
  }
}

export async function updateUserPrivateControls(
  uid: string,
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
): Promise<void> {
  try {
    await updateDoc(doc(db, 'userPrivate', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `userPrivate/${uid}`);
  }
}

export async function fetchActivePosts(): Promise<PostItem[]> {
  try {
    const q = query(collection(db, 'posts'), where('status', '==', 'active'), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToPost(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'posts');
  }
}

export async function createPost(params: {
  ownerUid: string;
  profile: PublicProfile;
  type: PostType;
  category: Category;
  title: string;
  body: string;
  imageUrl?: string;
  imageAlt?: string;
  isConfession: boolean;
  pollQuestion?: string;
  pollOptions?: string[];
  pollMultiple?: boolean;
  pollDurationHours?: number;
}): Promise<PostItem> {
  const postId = makeId('post');
  const isConfession = params.isConfession || params.type === 'confession';
  const displayAuthor = isConfession ? 'Anonymous Confession' : params.profile.handle;
  const displayAvatar = isConfession ? 'mask' : params.profile.avatarSeed;
  const pollOptions =
    params.type === 'poll'
      ? (params.pollOptions || []).map((o) => o.trim().slice(0, 120)).filter(Boolean).slice(0, 10)
      : [];
  const pollTallies = pollOptions.map(() => 0);
  const pollEndsMs =
    params.type === 'poll'
      ? Date.now() + (params.pollDurationHours || 48) * 3600000
      : null;

  const docData: Record<string, unknown> = {
    ownerUid: params.ownerUid,
    type: params.type,
    category: isConfession ? 'Confessions' : params.category,
    title: params.title.trim().slice(0, 150),
    body: params.body.trim().slice(0, 10000),
    imageUrl: (params.imageUrl || '').trim().slice(0, 500),
    imageAlt: (params.imageAlt || '').trim().slice(0, 200),
    isConfession,
    displayAuthor,
    displayAvatar,
    upvotes: 0,
    downvotes: 0,
    commentCount: 0,
    isEdited: false,
    status: 'active',
    pollQuestion: params.type === 'poll' ? (params.pollQuestion || '').trim().slice(0, 300) : '',
    pollOptions,
    pollTallies,
    pollTotalVotes: 0,
    pollMultiple: Boolean(params.pollMultiple),
    pollEndsAt: pollEndsMs ? Timestamp.fromMillis(pollEndsMs) : null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'posts', postId), docData);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `posts/${postId}`);
  }

  const now = Date.now();
  return {
    id: postId,
    ownerUid: params.ownerUid,
    type: params.type,
    category: isConfession ? 'Confessions' : params.category,
    title: String(docData.title),
    body: String(docData.body),
    imageUrl: String(docData.imageUrl),
    imageAlt: String(docData.imageAlt),
    isConfession,
    displayAuthor,
    displayAvatar,
    upvotes: 0,
    downvotes: 0,
    commentCount: 0,
    isEdited: false,
    status: 'active',
    pollQuestion: String(docData.pollQuestion),
    pollOptions,
    pollTallies,
    pollTotalVotes: 0,
    pollMultiple: Boolean(params.pollMultiple),
    pollEndsAt: pollEndsMs,
    createdAt: now,
    updatedAt: now,
  };
}

export async function editPost(
  postId: string,
  updates: { title: string; body: string; category: Category }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'posts', postId), {
      title: updates.title.trim().slice(0, 150),
      body: updates.body.trim().slice(0, 10000),
      category: updates.category,
      isEdited: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${postId}`);
  }
}

export async function softDeletePost(postId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'posts', postId), {
      status: 'deleted',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${postId}`);
  }
}

export async function castPostVote(
  post: PostItem,
  uid: string,
  nextVote: 1 | -1 | 0,
  prevVote: 1 | -1 | 0
): Promise<{ upvotes: number; downvotes: number }> {
  let upvotes = post.upvotes;
  let downvotes = post.downvotes;

  if (prevVote === 1) upvotes = Math.max(0, upvotes - 1);
  if (prevVote === -1) downvotes = Math.max(0, downvotes - 1);
  if (nextVote === 1) upvotes += 1;
  if (nextVote === -1) downvotes += 1;

  const batch = writeBatch(db);
  batch.set(doc(db, 'posts', post.id, 'votes', uid), {
    userId: uid,
    value: nextVote,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'posts', post.id), {
    upvotes,
    downvotes,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { upvotes, downvotes };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `posts/${post.id}/votes/${uid}`);
  }
}

export async function castPollVote(
  post: PostItem,
  uid: string,
  optionIndices: number[]
): Promise<{ pollTallies: number[]; pollTotalVotes: number }> {
  const newTallies = [...post.pollTallies];
  optionIndices.forEach((idx) => {
    if (idx >= 0 && idx < newTallies.length) {
      newTallies[idx] = (newTallies[idx] || 0) + 1;
    }
  });
  const newTotal = post.pollTotalVotes + 1;

  const batch = writeBatch(db);
  batch.set(doc(db, 'posts', post.id, 'pollVotes', uid), {
    userId: uid,
    optionIndices,
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, 'posts', post.id), {
    pollTallies: newTallies,
    pollTotalVotes: newTotal,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { pollTallies: newTallies, pollTotalVotes: newTotal };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `posts/${post.id}/pollVotes/${uid}`);
  }
}

export async function fetchComments(postId: string): Promise<CommentItem[]> {
  try {
    const q = query(collection(db, 'posts', postId, 'comments'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => docToComment(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `posts/${postId}/comments`);
  }
}

export async function addComment(params: {
  post: PostItem;
  ownerUid: string;
  profile: PublicProfile;
  parentId: string;
  depth: number;
  body: string;
}): Promise<CommentItem> {
  const commentId = makeId('cmt');
  const clampedDepth = Math.min(4, Math.max(0, params.depth));
  const batch = writeBatch(db);

  batch.set(doc(db, 'posts', params.post.id, 'comments', commentId), {
    postId: params.post.id,
    parentId: params.parentId,
    depth: clampedDepth,
    ownerUid: params.ownerUid,
    displayAuthor: params.profile.handle,
    displayAvatar: params.profile.avatarSeed,
    body: params.body.trim().slice(0, 3000),
    upvotes: 0,
    downvotes: 0,
    isEdited: false,
    status: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'posts', params.post.id), {
    commentCount: params.post.commentCount + 1,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `posts/${params.post.id}/comments/${commentId}`);
  }

  const now = Date.now();
  return {
    id: commentId,
    postId: params.post.id,
    parentId: params.parentId,
    depth: clampedDepth,
    ownerUid: params.ownerUid,
    displayAuthor: params.profile.handle,
    displayAvatar: params.profile.avatarSeed,
    body: params.body.trim().slice(0, 3000),
    upvotes: 0,
    downvotes: 0,
    isEdited: false,
    status: 'active',
    createdAt: now,
    updatedAt: now,
  };
}

export async function toggleSavedPost(uid: string, postId: string, save: boolean): Promise<void> {
  const ref = doc(db, 'userPrivate', uid, 'savedPosts', postId);
  try {
    if (save) {
      await setDoc(ref, { postId, savedAt: serverTimestamp() });
    } else {
      await deleteDoc(ref);
    }
  } catch (error) {
    handleFirestoreError(error, save ? OperationType.CREATE : OperationType.DELETE, `userPrivate/${uid}/savedPosts/${postId}`);
  }
}

export async function fetchSavedPostIds(uid: string): Promise<string[]> {
  try {
    const q = query(collection(db, 'userPrivate', uid, 'savedPosts'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `userPrivate/${uid}/savedPosts`);
  }
}

export async function fetchNotifications(uid: string): Promise<NotificationItem[]> {
  try {
    const q = query(collection(db, 'userPrivate', uid, 'notifications'), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          type: (data.type as NotificationItem['type']) || 'system',
          title: String(data.title ?? ''),
          body: String(data.body ?? ''),
          targetPostId: String(data.targetPostId ?? ''),
          read: Boolean(data.read),
          createdAt: toMs(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `userPrivate/${uid}/notifications`);
  }
}

export async function markNotificationRead(uid: string, notifId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'userPrivate', uid, 'notifications', notifId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `userPrivate/${uid}/notifications/${notifId}`);
  }
}

export async function submitReport(params: {
  reporterUid: string;
  targetType: ReportItem['targetType'];
  targetId: string;
  targetPostId: string;
  targetExcerpt: string;
  category: string;
  details: string;
}): Promise<ReportItem> {
  const reportId = makeId('rep');
  const priority = REPORT_PRIORITY_MAP[params.category] || 'normal';

  const docData = {
    reporterUid: params.reporterUid,
    targetType: params.targetType,
    targetId: params.targetId.slice(0, 128),
    targetPostId: params.targetPostId.slice(0, 128),
    targetExcerpt: params.targetExcerpt.slice(0, 300),
    category: params.category.slice(0, 80),
    priority,
    details: params.details.trim().slice(0, 1000),
    status: 'pending' as ReportStatus,
    moderatorNote: '',
    resolutionAction: '',
    assignedModUid: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'reports', reportId), docData);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reports/${reportId}`);
  }

  const now = Date.now();
  return {
    id: reportId,
    ...docData,
    createdAt: now,
    updatedAt: now,
  };
}

export async function fetchReportsForMod(): Promise<ReportItem[]> {
  try {
    const q = query(collection(db, 'reports'), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const x = d.data();
        return {
          id: d.id,
          reporterUid: String(x.reporterUid ?? ''),
          targetType: (x.targetType as ReportItem['targetType']) || 'post',
          targetId: String(x.targetId ?? ''),
          targetPostId: String(x.targetPostId ?? ''),
          targetExcerpt: String(x.targetExcerpt ?? ''),
          category: String(x.category ?? ''),
          priority: (x.priority as ReportItem['priority']) || 'normal',
          details: String(x.details ?? ''),
          status: (x.status as ReportStatus) || 'pending',
          moderatorNote: String(x.moderatorNote ?? ''),
          resolutionAction: String(x.resolutionAction ?? ''),
          assignedModUid: String(x.assignedModUid ?? ''),
          createdAt: toMs(x.createdAt),
          updatedAt: toMs(x.updatedAt),
        };
      })
      .sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reports');
  }
}

export async function resolveReportWithAudit(params: {
  report: ReportItem;
  actorUid: string;
  actorRole: 'moderator' | 'senior_moderator' | 'admin';
  nextStatus: ReportStatus;
  resolutionAction: string;
  moderatorNote: string;
  removeTargetPost?: boolean;
}): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'reports', params.report.id), {
    status: params.nextStatus,
    resolutionAction: params.resolutionAction.slice(0, 120),
    moderatorNote: params.moderatorNote.slice(0, 1000),
    assignedModUid: params.actorUid,
    updatedAt: serverTimestamp(),
  });

  if (params.removeTargetPost && params.report.targetType === 'post' && !params.report.targetId.startsWith('seed-')) {
    batch.update(doc(db, 'posts', params.report.targetId), {
      status: 'removed',
      updatedAt: serverTimestamp(),
    });
  }

  const logId = makeId('log');
  batch.set(doc(db, 'auditLogs', logId), {
    actorUid: params.actorUid,
    actorRole: params.actorRole,
    action: params.resolutionAction.slice(0, 120),
    targetType: params.report.targetType,
    targetId: params.report.targetId.slice(0, 128),
    reason: (params.moderatorNote || params.report.category).slice(0, 500),
    previousState: params.report.status,
    newState: params.nextStatus,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `reports/${params.report.id}`);
  }
}

export async function fetchAuditLogs(): Promise<AuditLogItem[]> {
  try {
    const q = query(collection(db, 'auditLogs'), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const x = d.data();
        return {
          id: d.id,
          actorUid: String(x.actorUid ?? ''),
          actorRole: (x.actorRole as AuditLogItem['actorRole']) || 'moderator',
          action: String(x.action ?? ''),
          targetType: String(x.targetType ?? ''),
          targetId: String(x.targetId ?? ''),
          reason: String(x.reason ?? ''),
          previousState: String(x.previousState ?? ''),
          newState: String(x.newState ?? ''),
          createdAt: toMs(x.createdAt),
        };
      })
      .sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'auditLogs');
  }
}

export async function submitAppeal(appellantUid: string, actionId: string, reason: string): Promise<AppealItem> {
  const appealId = makeId('apl');
  const data = {
    appellantUid,
    actionId: actionId.trim().slice(0, 128),
    reason: reason.trim().slice(0, 1500),
    status: 'pending' as const,
    reviewerUid: '',
    decisionNote: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'appeals', appealId), data);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `appeals/${appealId}`);
  }
  const now = Date.now();
  return { id: appealId, ...data, createdAt: now, updatedAt: now };
}

export async function fetchAppeals(isSeniorOrAdmin: boolean, uid: string): Promise<AppealItem[]> {
  try {
    const q = isSeniorOrAdmin
      ? query(collection(db, 'appeals'), limit(50))
      : query(collection(db, 'appeals'), where('appellantUid', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const x = d.data();
        return {
          id: d.id,
          appellantUid: String(x.appellantUid ?? ''),
          actionId: String(x.actionId ?? ''),
          reason: String(x.reason ?? ''),
          status: (x.status as AppealItem['status']) || 'pending',
          reviewerUid: String(x.reviewerUid ?? ''),
          decisionNote: String(x.decisionNote ?? ''),
          createdAt: toMs(x.createdAt),
          updatedAt: toMs(x.updatedAt),
        };
      })
      .sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'appeals');
  }
}

export function isCurrentUserVerified(): boolean {
  return Boolean(auth.currentUser?.emailVerified);
}
