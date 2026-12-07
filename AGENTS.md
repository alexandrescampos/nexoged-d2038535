# Authentication rules

- Administrative password resets must update the profile's reset requirement and password-change timestamp together and verify persistence before returning success; login checks both the requirement and password age.
- Scope shared document fields and lists by their persisted organization_id, not creator user_id; this preserves tenant ownership when creators change and lets same-organization admins manage the same catalog.
- Normalize nullable embedded document-field relations before rendering; RLS can hide an associated field without hiding its document type.
- Resolve structure scopes on the server with individual grants taking precedence over active profile grants, and intersect existing access through restrictive policies; tree, listings, document actions and versions must share the boundary rather than rely on client filtering.
- Key scope-dependent structure queries by authenticated user as well as organization, to prevent cross-account cache reuse.