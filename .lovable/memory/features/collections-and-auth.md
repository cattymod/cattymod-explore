---
name: Collections & Auth
description: Studio-like collections, sign-in (email/Google), project ownership and editing
type: feature
---
- Sign in via email/password or Google. Auto-confirm email enabled.
- Tables: `collections` (owner_id, who_can_add 'owner'|'everyone'), `collection_projects` (added_by). Projects gained `owner_id` (nullable; legacy uploads remain anonymous and un-editable).
- Routes: `/auth`, `/collections`, `/collections/:id`.
- Permissions:
  - Edit/delete collection: owner only.
  - Add project to collection: owner always; others if `who_can_add='everyone'` AND signed in.
  - Remove project from collection: owner OR the user who added it.
  - Edit/delete project (rename, replace SB3, change thumbnail): only project owner.
- Default thumbnail (collections + projects): `/default-thumbnail.png`.
- Auth state: `useAuth()` hook (`src/hooks/useAuth.tsx`) wrapped at App level.
