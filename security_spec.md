# Security Specification — Quad Anonymous Campus Platform

## 1. Data Invariants
1. **PII Isolation**: Private account info (`email`, `blockedUids`, `mutedUids`) lives strictly inside `/userPrivate/{uid}` and is readable only by the owner or an administrator. Public profiles (`/profiles/{uid}`) never contain email, real name, or internal credentials.
2. **Public Anonymity for Confessions**: When `isConfession == true`, `displayAuthor` MUST equal `"Anonymous Confession"` and `displayAvatar` MUST equal `"mask"`.
3. **Strict RBAC**: Users cannot assign or modify roles. Roles are stored in `/roles/{uid}`, writable only by the bootstrapped admin (`subhamghosh70021@gmail.com` with `email_verified == true`) or an existing admin doc.
4. **Immutable Audit Logs**: `/auditLogs/{logId}` documents can only be created by moderators/admins and can NEVER be updated or deleted.
5. **Single Vote & Poll Integrity**: `/posts/{postId}/votes/{uid}` and `/posts/{postId}/pollVotes/{uid}` use the voter's UID as the document ID, preventing duplicate voting. Users cannot self-vote on their own posts.
6. **Temporal Integrity & Path Hardening**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and all create/update timestamps use `request.time`.
7. **Terminal State Locking**: Once a `report` is `resolved`/`dismissed` or an `appeal` is `upheld`/`reversed`, non-admin users cannot reopen or edit it. Once a `post` is `deleted` or `removed`, non-admins cannot re-activate it.
8. **Query Enforcement**: Every `allow list` rule evaluates `resource.data` (or public `status == 'active'` for public feeds), preventing unrestricted scraping of private docs (`reports`, `appeals`, `auditLogs`, `userPrivate`).

## 2. Dirty Dozen Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Shadow Field Injection on Post Create**: Adding `isPinned: true` or `role: "admin"` to `/posts/{postId}`.
2. **Spoofed Author UID on Post Create**: Setting `ownerUid: "otherUserUid"`.
3. **Confession Identity Leak on Create**: Creating `isConfession: true` with `displayAuthor: "SilentFox42"`.
4. **Self-Role Escalation**: User writing `role: "admin"` into `/roles/{myUid}` or `/userPrivate/{myUid}`.
5. **Cross-User PII Read**: Authenticated user A reading `/userPrivate/{userB}`.
6. **Oversized Post Body / ID Poisoning**: Document ID of 200 characters or `title.size() == 200`.
7. **Fake Timestamp**: Sending `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
8. **Report Queue Scraping**: Normal user running `list` on `/reports`.
9. **Audit Log Tampering**: Moderator trying to `delete` or `update` an `/auditLogs/{logId}` entry.
10. **Forged Email Admin Bypass**: Unverified token (`email_verified: false`) matching admin email.
11. **Value Poisoning on Post Update**: Updating `upvotes` to `"9999"` (string) or negative number.
12. **Comment Depth Overflow**: Creating a comment with `depth: 10` (exceeding max 5 levels, i.e., `0..4`).
