# NEET Prep OS — Firestore Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`sessions`, `items`, `tests`) is strictly private to the authenticated, email-verified user whose `request.auth.uid == userId` and `data.ownerId == request.auth.uid`.
2. Subcollection access (`/users/{userId}/sessions/{sessionId}`, `items/{itemId}`, `tests/{testId}`) requires the parent `/users/{userId}` workspace document to exist and be owned by `request.auth.uid` (Master Gate).
3. All document IDs in single-document operations (`get`, `create`, `update`, `delete`) must match `^[a-zA-Z0-9_\-]+$` and be `<= 128` characters.
4. No shadow fields are permitted: creates enforce exact `hasAll` + `hasOnly`, and updates enforce `isValid[Entity](incoming())` plus action-scoped `affectedKeys().hasOnly(...)` and immutable `ownerId` + `createdAt`.
5. All timestamps (`createdAt`, `updatedAt`) must equal `request.time`.
6. Numeric scores (`phy`, `chem`, `bot`, `zoo`) must be bounded within `[0, 180]`; arrays (`purchased`, `equippedBadges`) are strictly bounded in size and element type.

## 2. The Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read** of `/users/uidA` -> Denied (`request.auth == null`).
2. **Unverified email write** to `/users/uidA` with `email_verified: false` -> Denied.
3. **Cross-user get** of `/users/uidB` while signed in as `uidA` -> Denied.
4. **Identity spoofing create** on `/users/uidA` with `ownerId: "uidB"` -> Denied.
5. **Shadow field injection** on `/users/uidA` with extra field `isAdmin: true` -> Denied (`hasOnly`).
6. **ID poisoning** on `/users/uidA/items/a...200chars` or invalid characters `../hack` -> Denied (`isValidId`).
7. **Orphaned subcollection create** on `/users/uidA/sessions/s1` when `/users/uidA` does not exist -> Denied (Master Gate `get()`).
8. **Immutable field tampering** updating `createdAt` or `ownerId` on `/users/uidA` -> Denied.
9. **Client-forged timestamp** setting `updatedAt` to a past timestamp instead of `request.time` -> Denied.
10. **Score out-of-bounds poisoning** writing `phy: 999` or `chem: -5` in `/users/uidA/tests/t1` -> Denied.
11. **Oversized string / Denial of Wallet** writing a 5000-char `text` in `/users/uidA/items/i1` -> Denied (`size() <= 200`).
12. **Array element type poisoning** setting `purchased: [12345]` or `purchased` with > 30 items -> Denied.
