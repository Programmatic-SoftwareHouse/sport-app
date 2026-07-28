# RBAC Matrix

This document tracks current RBAC enforcement in `sports+` and the superadmin override rules.

## Routes -> Required Permission

| Route | Permission |
| --- | --- |
| `/clubs/members` | `CLUB_MEMBERS_MANAGE` |
| `/clubs/roles` | `DOMAIN_ROLES_MANAGE` |
| `/payments` | `PAYMENTS_MANAGE` **OR** `PAYMENTS_VIEW` |
| `/settings` | `CLUB_SETTINGS_MANAGE` |

## Navigation -> Required Permission

| Navigation Item | Permission |
| --- | --- |
| Club Members | `CLUB_MEMBERS_VIEW` |
| Club Roles | `DOMAIN_ROLES_MANAGE` |
| Payments | `PAYMENTS_VIEW` |
| Posts | `POSTS_VIEW` |
| Chats | `CLUB_CHATS_VIEW` |
| Club Settings | `CLUB_SETTINGS_VIEW` |
| Videos Library | `VIDEO_LIBRARY_VIEW` **OR** `VIDEO_ANALYZE_VIEW` **OR** `VIDEO_PREVIEW_VIEW` |

## Actions -> Required Permission

| Action | Permission |
| --- | --- |
| Manage club member assignments / approvals / removal | `CLUB_MEMBERS_MANAGE` |
| Manage domain roles and role features | `DOMAIN_ROLES_MANAGE` |
| Open payments area (overview and finance tabs) | `PAYMENTS_VIEW` or `PAYMENTS_MANAGE` |
| Perform payments mutations (products/invoices/Stripe connect) | `PAYMENTS_MANAGE` (target state, pending tab-level split) |
| Manage club settings and invite code regeneration | `CLUB_SETTINGS_MANAGE` |

## Superadmin Override

- Superadmin bypass is centralized in `src/features/authorization/superadmin.ts`.
- `isSuperAdminToken(...)` is the canonical token-claim check.
- `isSuperAdminFromRoles(...)` is the canonical profile-role array check.
- If `isSuperAdmin === true`, permission checks in `can`, `hasAny`, `hasAll`, route guards, and nav filtering must always pass.

## Migration Notes

### Remaining legacy role-name checks

- `PostViewPage` still uses profile roles for the "delete any comment" superadmin behavior (now routed through centralized helper `isSuperAdminFromRoles(...)`).

### Next pages to migrate

- Add route guards for posts management routes if backend feature keys are finalized.
- Add route/nav keys for training/video analysis pages once canonical `VIDEO_*` keys are confirmed.
- Split payments into tab-level/action-level guards so `PAYMENTS_VIEW` and `PAYMENTS_MANAGE` are enforced separately.
- Align view-vs-manage key naming between route guards and nav items (`members`, `settings`).
