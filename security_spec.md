# Security Specification — AI Virtual Office

## 1. Data Invariants

1. **Workspace Isolation**: Every Director's virtual office lives strictly under `/users/{userId}` where `userId == request.auth.uid` and `request.auth.token.email_verified == true`. No cross-user reads or writes are permitted on any collection.
2. **Master Gate**: No subcollection document (`employees`, `projects`, `tasks`, `messages`, `memories`, `meetings`, `reports`, `activity_logs`) can be read or written unless the parent `/users/{userId}` document exists. Meeting turns under `/users/{userId}/meetings/{meetingId}/turns/{turnId}` require both the user document and parent meeting document to exist.
3. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must strictly equal server `request.time`.
4. **Strict Schema Enforcement**: Every write is validated by a standalone `isValid[Entity](data)` helper enforcing strict allowed/required keys, string `.size()` bounds, regex ID format (`^[a-zA-Z0-9_\-]+$`), enum values, and bounded list sizes with element type checks.
5. **Terminal State Locking**: Once a `Task`, `Project`, or `Meeting` reaches `Completed` or `Cancelled`, subsequent updates are rejected. `Failed` tasks may transition back to `Assigned` or `In Progress` for retry.
6. **Append-Only Audit Trails**: `messages`, `reports`, `activity_logs`, and `meetings/{meetingId}/turns` cannot be mutated after creation.

## 2. The "Dirty Dozen" Attack Payloads

1. **Unauthenticated Read/Write**: Missing `request.auth` attempting to read `/users/u1/tasks/t1`.
2. **Unverified Email Spoof**: Authenticated user with `email_verified: false` attempting to create `/users/u1`.
3. **Cross-Tenant PII Read**: User `u2` attempting `get` on `/users/u1` (contains email).
4. **Cross-Tenant List Scraping**: User `u2` attempting `list` on `/users/u1/tasks`.
5. **Identity Spoofing on Create**: User `u1` creating a task under `/users/u1/tasks/t1` with `ownerId: "u2"`.
6. **Shadow Field Injection**: User `u1` creating or updating a task with an undeclared ghost field `{ "isAdmin": true }`.
7. **ID Poisoning / Denial of Wallet**: Creating a document with a 500-character invalid ID containing spaces/slashes (`/users/u1/tasks/bad..id...`).
8. **Client Timestamp Forgery**: Creating a task with a backdated `createdAt` instead of `serverTimestamp()` (`request.time`).
9. **Immutable Field Tampering**: Updating a task to modify `createdAt` or `ownerId`.
10. **Terminal State Re-opening**: Updating a `Completed` task back to `In Progress` or altering its `output`.
11. **Value Poisoning on Allowed Update Field**: Updating a task's `progress` to `"100%"` (string instead of number) or `title` to a 5000-character string.
12. **Unbounded Array Exhaustion / Orphaned Meeting Turn**: Submitting `skills` with 50 items or creating a meeting turn referencing a non-existent `meetingId`.
