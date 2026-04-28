# Security Specification for Firestore

## 1. Data Invariants
- A workspace member must exist before someone can access units, patients, or tasks for that workspace.
- The `ownerId` of a workspace is immutable.
- A user can only access workspace data if they are verified and listed in the workspace's `members` subcollection.
- Tasks must belong to an existing patient, patients must belong to an existing workspace.

## 2. The "Dirty Dozen" Payloads

1. **Identity Spoofing**: `create` a workspace setting `ownerId` to someone else's UID.
2. **Ghost Field**: `create` a patient with an injected undocumented field `isVerifiedAdmin: true`.
3. **Array Poisoning**: Provide `['Consultant 1', { injection: true }]` as `consultants`.
4. **Denial of Wallet**: Provide a string longer than limits for `name` (e.g. 2000 chars).
5. **Update Gap**: Update `ownerId` of workspace during an update operation.
6. **Relational Sync Bypass**: Add a patient to a workspace where you are not a member.
7. **Type Mismatch**: Provide an integer instead of a string for `status`.
8. **Spoofed Email**: Authenticate with non-verified email and try to create data.
9. **Blanket Query**: Query `/workspaces/{workspaceId}/patients` without being a member of the workspace.
10. **Role Escalation**: Self-assign `role: 'owner'` in `members` collection after being invited as `member`.
11. **Creation Timestamp Alteration**: `updatedAt` doesn't match `request.time`.
12. **Orphaned Write**: `create` a task for a non-existent patient.

## 3. Test Runner
We will ensure that all rules robustly defend against these payloads via ESLint checks and strict type/size assertions in validation helpers.
