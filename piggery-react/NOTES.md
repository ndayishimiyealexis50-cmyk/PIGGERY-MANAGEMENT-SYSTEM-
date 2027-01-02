# Multi-tenant work

## Done

- Farm registration creates a pending request; a super admin recorded manually
  in `superAdmins/{uid}` can approve or reject it.
- Approval creates `farms/{farmId}` and the requester’s active
  `farms/{farmId}/members/{userId}` farm-admin membership.
- Farm admins see Pigs, Feed, Stock, Vaccinations, Tasks, and Reproduction.
  Each page subscribes to its selected farm-scoped collection and, where
  needed, the same farm's pigs as reference data:
  `farms/{farmId}/{pigs|feeds|stock|vaccinations|tasks|reproductions}`.
- Farm collection writes use the selected farm path. Farm admins do not load
  the legacy shared collections or other shared farm data.
- Pig tags are checked case-insensitively per farm. Transactional reservation
  marker documents live in that farm’s `pigs` collection and are hidden from
  the pig list. Repeated tags in a batch and duplicate saves are rejected.
- `firestore.rules.draft` contains proposed rules for farm requests, membership,
  super-admin access, and farm-scoped pigs, feeds, stock, vaccinations, tasks,
  and reproductions. Farm data access is restricted to that farm's active
  `farm_admin`; super admins have no pig or operational-data access. The draft
  has not been published.
- `npm run build` succeeds for `piggery-react`.

## Left

- No data has been copied. Existing root-level `pigs`, feeds, stock,
  vaccinations, tasks, and reproductions remain untouched and are not displayed
  in the farm-admin pages.
- Review and merge the draft rules with the deployed rules. The repository has
  no existing checked-in rules file; overlapping broad grants must be removed
  so they cannot override the intended restrictions.
- Test farm approval, pig CRUD, unique tags, and cross-farm denial against the
  intended Firebase project/rules before using real farm data.
- Other legacy app flows and collections remain unchanged and still use their
  existing root/shared data paths; tenant-scoping them is not included here.
