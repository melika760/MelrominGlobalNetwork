# Supplier workspace: final staging review

No merge, hosting deployment or production Firebase publication is included in this review. All verification uses synthetic staging accounts and loopback Firebase emulators.

## What changed

- The Company Profile presents private, owner-scoped company details, contacts and freight preferences using the approved workspace design. Existing authorised profiles open directly, including generated-ID profiles with a stale pending setup marker. The former edit route sends users to the read-only Company Profile.
- The company-update action opens a draft to the existing Melromin address. It sends nothing automatically. Firestore allows authorised initial setup once; regular clients cannot alter or delete a completed company profile.
- The existing Supplier contract submission stays inside its freight conversation. Existing checks for participant membership, attachment access, document type, agreement amount and delivery date are unchanged. The app and the new-create rule now require an explicit GBP, EUR or USD selection. Historical contracts remain unchanged and can show “Currency not recorded.” Payments remain disabled.
- Previously approved enquiry matching, Switch and Transit helper copy and Forwarder workflow are unchanged.

## Required before any authorised production rollout

1. Use the separate [Supplier profile preflight](../security/firebase/SUPPLIER-PROFILE-ROLLOUT.md) to reconcile legacy company owners and special onboarding eligibility. Synthetic legacy-profile checks do not classify real production accounts.
2. Verify the currently deployed rules allow explicit GBP/EUR/USD before rolling out the new app. Publish the compatible app before enforcing mandatory currency at the backend. Warn that a stale client without the currency selector must refresh before submitting. Do not rewrite historical contracts to satisfy the new-create rule.
3. Confirm the combined app and rules checks and rollback points. Obtain explicit approval before merging, deploying or publishing the rules.

## Regression results

| Area | Isolated result |
| --- | --- |
| Supplier signup and onboarding | Chromium desktop and mobile and WebKit mobile/narrow passed. Country remains required; optional registration is preserved; the initial company write completes once. Selecting Sea/Road preferences did not block a Rail enquiry. |
| Workspace navigation and Overview | Chromium and WebKit passed populated and empty states at desktop, tablet, mobile and narrow widths, authenticated navigation, signed-out access and role guards. |
| Enquiries and Forwarder matching | Chromium desktop and WebKit mobile passed required origin and destination, validation, review, history, pre-filled editing, legacy value preservation and server-authorised sharing. Reopening did not create an enquiry or resend linked shares. Isolated Firestore also verified two simultaneous sends produce one quote and one access record. |
| Messages and attachments | Chromium desktop/mobile and WebKit mobile passed conversation lists, ownership-safe enquiry details, real persisted replies, participant access, empty states and unrelated-account denial. A WebKit attachment check timed out during the parallel run; the serial rerun passed. |
| Contracts and payments | Chromium and WebKit passed the original Supplier submission from an eligible conversation, required currency, protected documents, view permissions, historical no-currency display and Forwarder regression. Firestore separately accepted GBP/EUR/USD and denied invalid/missing currency and unrelated writes. The local disabled payments endpoint continued returning HTTP 503. |
| Company profile | Current, legacy generated-ID and stale-pending existing owners reached the profile directly in both engines. Owners cannot edit or delete completed records; unrelated reads and writes are denied. The legacy editor and setup path do not reopen onboarding. Email link verified without sending. |

Optimised staging build and four form unit tests passed. ESLint reported no errors and six existing warnings. Deployment gates are listed above; no production changes were attempted.
