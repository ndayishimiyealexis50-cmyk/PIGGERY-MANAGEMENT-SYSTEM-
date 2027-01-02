# Multi-tenant work

## Done

- Farm registration creates a pending request; a super admin recorded manually
  in `superAdmins/{uid}` can approve or reject it.
- Approval creates `farms/{farmId}` and the requester’s active
  `farms/{farmId}/members/{userId}` farm-admin membership.
- Farm admins are limited in the app to the Pigs page. Their pig reads and
  writes use `farms/{farmId}/pigs`; other shared farm data is not loaded for
  them.
- Pig tags are checked case-insensitively per farm. Transactional reservation
  marker documents live in that farm’s `pigs` collection and are hidden from
  the pig list. Repeated tags in a batch and duplicate saves are rejected.
- `firestore.rules.draft` contains proposed rules for farm requests, membership,
  super-admin access, and farm pigs. The draft has not been published.
- `npm run build` succeeds for `piggery-react`.

## Left

- No pig data has been copied. Existing root-level `pigs` documents remain
  untouched and are not displayed in the new farm-scoped Pigs page.
- Review and merge the draft rules with the deployed rules. The repository has
  no existing checked-in rules file; overlapping broad grants must be removed
  so they cannot override the intended restrictions.
- Test farm approval, pig CRUD, unique tags, and cross-farm denial against the
  intended Firebase project/rules before using real farm data.
- Move other collections and shared farm data into farm-scoped paths in later
  work; they are not tenant-scoped by this pig-only change.
