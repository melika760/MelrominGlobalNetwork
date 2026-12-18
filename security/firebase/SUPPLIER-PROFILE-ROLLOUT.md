# Supplier company profile policy: staging candidate

No production rules, data, hosting, or GitHub branches have been changed by this work. The Supplier dashboard work and Firestore policy are not approved to ship.

## Policy

- New Supplier signup records a one-time `supplierCompanySetup: pending` state on the canonical `users/{uid}` account document. The authenticated Supplier can create `Suppliers/{uid}` only while completing that state in the same atomic batch. Either both writes succeed or neither does.
- Existing company fields and stored transport values are unchanged. New profiles require a nonblank country in the existing string field. A company registration number is optional and stored as a string in the private profile only when provided; it is not stored in the phone field. Existing profiles may lack either value and remain readable without any rewrite. Freight preferences do not restrict the modes a Supplier may use for any enquiry. Completion and metrics do not depend on the Forwarder directory. The UI checks the ownership-filtered Supplier profile collection from the server before offering setup, including profiles with noncanonical document IDs; entries and authorisation are not inferred from local state. A Supplier with an established company record and valid canonical role can read it regardless of a missing, stale, or blocked setup marker. The existing company record takes precedence over onboarding.
- No client can update or delete completed Supplier company documents, edit the completion state independently, or write an alternate document ID. Existing ownership and role requirements for reads, enquiries, directory browsing, chats and contracts are unchanged. The former editor directs to the existing company profile. The “Request company information update” action opens a draft; it does not send anything or include account data.
- A signed-in account with no role document can choose a Supplier or Forwarder setup recovery action. Rules still allow only the first role creation and deny privately blocked accounts. The UI cannot grant itself setup to an existing account with an unmarked role. An interrupted signup that already created its role resumes the saved setup instead. Existing wrong-role checks and password recovery are unchanged.
- Existing noncanonical role records are not elevated to global Supplier access. Any cases already unable to use the existing canonical role checks must be reviewed, not dropped or silently granted broader access.

## Required read-only production preflight and cutover plan

1. With separate approval, verify the intended production Firebase project, exact active rules and app version. Read only the Auth, user role and Supplier ownership metadata needed to reconcile canonical and older records; report aggregate counts, not account identifiers. Back up the previously active rules and record a compatible app rollback deployment. Do not touch Storage or Forwarder rules.
2. Rehearse the full cutover and stale-tab signup recovery against loopback or synthetic staging only. Obtain explicit production changes approval afterward. Briefly pause Supplier company creates and edits at cutover, then refresh the scoped inventory, including accounts created near the cutoff. Identify pre-existing company owners, noncanonical/ambiguous account links, incomplete accounts, and unmatched records. Stop if you cannot reconcile ownership or setup eligibility. Rules cannot query across random legacy document IDs; do not omit this step and rely only on the UI’s owner query. Pay particular attention to any stale pending setup state on a UID that already has an older random-ID company. A private block marker prevents new setup without changing owner read access. If the existing canonical Supplier role itself cannot be verified, leave access fail-closed and escalate for manual review rather than creating or rewriting identities.
3. At the separately approved cutover, use the private `supplierOnboardingBlocked/{uid}` document only for confirmed existing/ineligible or ambiguous accounts that must not gain setup by creating a new role. This marker also blocks first creation of a different role, preventing an ambiguous legacy account from recovering into the wrong workspace. Do not mark a verified eligible interrupted signup as blocked. For a verified incomplete Supplier with a canonical verified role and no profile under any document ID, an authorised operator can provision pending eligibility; regular clients cannot. Existing company records, unmatched records, and Auth identities are not edited, moved or deleted. If a previously unmatched identity is later restored, review its eligibility first.
4. Coordinate the revised signup, onboarding, profile view and rules publication. Verify established owners can still read their profiles, clients cannot reopen or edit their company, and new Suppliers complete once; verify old-tab recovery, role handoffs, authorised workflows and signed-out access. Verify the contact mailbox is monitored before relying on email requests operationally. Any further site content, permission or mailbox action requires its own applicable approval.
5. If cutover checks fail, retain the protective rules or freeze and correct forward, rather than restoring direct profile writes to roll back the UI. Process verified profile correction requests only via approved, IAM-authorised administrative tooling, with administrative change logging where available; an email alone is not identity verification.

## Isolated rule regression

With a local Firebase CLI and Java installed, run from the repository root:

```sh
MELROMIN_SUPPLIER_POLICY_QA=1 firebase emulators:exec \
  --project demo-melromin-supplier-policy \
  --config security/firebase/supplier-profile-emulator.json --only auth,firestore \
  'node tests/supplier-profile-rules.cjs'
```

The fixtures use dedicated loopback ports, a `demo-` project, and synthetic accounts and profiles only.
