# Supplier workspace: baseline audit and phase-one scope

Source: repository at production commit `457d486`. This is a source and rules review, not an inventory of production accounts or an assertion that every legacy workflow has been exercised. No customer data, live permissions, or production services were changed.

## Routes and workflows

| Existing entry point | Workflow and data | Phase-one treatment |
| --- | --- | --- |
| `/sign-up`, `/sign-in`, `/forgot-password` | Firebase Auth; sign-up creates the Supplier role in `users/{uid}`. Authenticated Supplier sign-in currently opens `/dashboard/profile`; password recovery is separate. Dashboard role check uses the owner's role records. | Retain authentication, role isolation and recovery. Verify normal sign-in and recovery after interrupted company setup in isolated staging. |
| `/Welcome` | Supplier company setup writes `Suppliers` fields `userId`, `role`, `name`, `Address`, `country`, `Phone`, `Mobile`, `transportationtype`. Legacy documents have generated IDs. Company name, address, company phone, mobile and one freight mode are required by the baseline form; country can be unset. | Bring the existing fields into company details, contacts and freight preferences steps. Keep the existing field meanings and stored freight values (including `Overland Freight`). The approved refinement requires country for new completions and adds an optional registration-number string. Do not redirect on a failed save. |
| `/dashboard` | Currently renders the profile rather than a distinct Overview. The existing desktop sidebar and mobile menu lack an obvious create-enquiry entry point. | Build a personalised Overview and responsive shared navigation; make creating an enquiry the primary action. |
| `/dashboard/Shipping` | One page for creating an enquiry, submitted history, viewing/editing an owned enquiry and post-submit Forwarder matching. Matching uses `ForwarderDirectory` by destination and compatible transport, then sharing writes the assigned `Quotes/{id}` record and matching `quoteAccess/{id}` atomically. | Keep the existing flow and path. Discovery is enquiry-based, not a separate general directory route. The baseline form/history selection and detail state were local. Phase one adds a history entry and item link that selects only from the existing owner-filtered enquiry results; the form, shared quote, and matching behaviour are unchanged. |
| `/dashboard/chat` | Participant conversations; the assigned Forwarder starts the existing enquiry-linked room, Suppliers join and respond. Supports `?chatroomId=<id>` with server-side Firestore membership check and client validation. Per-room text and eligible private images. | Keep the existing page and auth checks. Overview may link to an already-authorised conversation. No change to room creation, messages or attachment access. |
| `/dashboard/contract` | Participant contract list, expandable details and authorised image access. Forwarders submit in the redesigned conversation flow; the existing Supplier conversation composer still has its legacy agreement action. The Supplier contract view does not present payment actions. | Link to Contracts without redesigning its detail view. Keep payments unavailable (the API returns HTTP 503); do not infer an historical currency. |
| `/dashboard/profile`, `/dashboard/Editprofile` | Owner-scoped private company view; baseline edit route directly updates the first result of the owner query. | Make the company view read-only, turn the old edit entry into a redirect and use the existing company-update email destination. Enforce the policy in Firestore, not just in the UI. |

## Authorised reads and useful Overview metrics

| Metric or content | Existing query shape and limits |
| --- | --- |
| Supplier company name | Owner-scoped `Suppliers` query by `userId`; distinguish an empty successful result from an access/network error. Never use the Forwarder directory to determine profile completion. |
| Freight enquiries | `ShippingData` with `userId == auth.uid`. Baseline shipping records do not set `createdAt`; the existing `date` is the requested delivery date, not the record creation date or proof of shipment activity. |
| Enquiries shared with Forwarders | `Quotes` with `SupplierId == auth.uid`. A Quote here is the Supplier's shared request, not proof of a price or response. One enquiry can be shared multiple times; do not present share count as unique enquiries. |
| Conversations / recent conversation activity | `chatrooms` with `users array-contains auth.uid`. Use real `timestamp`, which updates for the last message, where present. There is no established unread or online-status field. |
| Contracts | `contracts` with `users array-contains auth.uid`. Active can be derived only from recorded `Status == "Active"`; use the recorded `createdAt`/agreement date only with accurate labels. |

Do not broaden reads to generate counts. Matching may use the existing directory projection only; do not pull private Forwarder company details or user identity records wholesale. On load or permission failure, use a loading/error state rather than claiming zero activity.

## Permissions and rollout checks

- Owner and canonical Supplier role gate baseline reads/updates for company profiles and enquiries; the UI guard also checks owner-scoped role records. Historical noncanonical role records can pass the UI guard but fail canonical-role checks in Firestore. Keep this fail-closed and make any account reconciliation or privately verified owner exception explicit, never a general role grant.
- New profile create-once must account for generated-ID legacy records: checking only whether `Suppliers/{uid}` exists cannot establish eligibility. Pair the first write with a one-time role/account marker or authorised backend; require a read-only inventory for existing roles and companies before any later production rollout. Do not move/delete old records or resolve ambiguous records automatically. Test existing owners, concurrent completion, newly eligible accounts, unrelated roles, reload/resume and rejected edits in isolated staging.
- Supplier and Forwarder pair membership controls chat and contracts; private Storage images also require a trusted room ACL, canonical role and approved image path/type/size. Reviewed historical rooms may lack a compatible attachment ACL. Keep existing permissions, indexes and legacy handling; no broad reads or access bypasses.
- Follow-on only: Shipping history and matching rely on transient state, the existing enquiry edit form doesn't prefill the displayed record, and its success/error handling could be clearer. Legacy Conversations and Contracts can make failed data reads look empty; Supplier contract details don't currently display the new stored currency. These are candidates for the next section-specific redesigns, not permission to rewrite those routes now. Existing chat/message ordering uses compound indexes documented in the repo; emulators alone don't prove those indexes are online in a target project.
- Phase one requires no deployment, production Firebase rule publication, payment, AI or customer-data change. Capture desktop/mobile using synthetic accounts; obtain design approval before redesigning the remaining sections.

## Approved onboarding refinement

- Keep `country` as a country-name string. The new form requires a choice from the existing searchable list; Firestore requires a nonblank string for a new atomic Supplier profile create. Old profile reads do not revalidate historic data.
- Add optional `companyRegistrationNumber` on the private company profile only. Keep it as text (up to 120 characters), preserving international letters, digits, punctuation, and leading zeros. Do not reuse the Supplier phone field or copy the number into enquiry records or directory data. Leave the field absent if not provided. No backfill or new index is needed.
- Freight selections remain preferences. The enquiry form and permission checks are unchanged; each enquiry chooses its own transport mode.
