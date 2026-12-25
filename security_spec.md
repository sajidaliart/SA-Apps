# AppVault Security Specification

## Data Invariants
1. Admin operations (managing apps, categories, versions, download links, screenshots, reports, site settings, and admin markers) require `email_verified == true` and either the bootstrapped admin email (`sajidali80608@gmail.com`) or an `/admins/{uid}` marker document.
2. Public signup / profile creation can never assign `role: "admin"` unless the caller is already verified as an admin.
3. User profile documents containing email addresses (`users/{userId}`) are readable strictly by the profile owner or an admin (`isOwner(userId) || isAdmin()`).
4. Reporter email addresses inside `/reports/{reportId}` are readable strictly by admins; visitors may only append new reports with `status == "open"` and server timestamp `request.time`.
5. All external download links inside `/apps/{appId}/download_links/{linkId}` must match `^https://[^\s]+$` (blocking `javascript:`, `data:`, and unencrypted `http:` schemes).
6. Favorites use deterministic IDs `{uid}_{appId}` and strictly enforce `userId == request.auth.uid` on create, read, list, and delete.
7. Reviews require an authenticated, verified user and bind `userId == request.auth.uid` with integer/numeric rating between `1` and `5`.
8. Document IDs are bounded to `<= 128` characters matching `^[a-zA-Z0-9_\-]+$`.
9. Every timestamp (`createdAt`, `updatedAt`) is verified against `request.time`.
10. Draft and archived apps are hidden from public `get` and `list` queries.
11. Unbounded arrays are prohibited; `tags <= 10` and `features <= 12`.
12. All `update` rules invoke `isValid[Entity](incoming())` and restrict changed fields via `affectedKeys().hasOnly(...)`.

## Dirty Dozen Test Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated create on `/apps/evil`
2. Non-admin setting `role: "admin"` on `/users/{uid}` create
3. Non-admin updating `role` on `/users/{uid}` update
4. Non-admin reading another user's `/users/{otherUid}` document
5. Admin injecting `javascript:alert(1)` as `sourceUrl` on `/apps/{appId}/download_links/bad`
6. User submitting review with `userId: "someone-else"`
7. User creating favorite with mismatched ID or `userId: "someone-else"`
8. Unauthenticated visitor listing `/reports` (email PII leak attempt)
9. Unauthenticated visitor submitting report with `status: "resolved"`
10. Unauthenticated visitor injecting shadow field `isVerified: true` on `/download_events/x`
11. Spoofed client timestamp (`createdAt: "2020-01-01"`) on `/download_events/x` or `/reports/x`
12. Oversized document ID (`> 128` chars) or `tags` array with `> 10` elements
