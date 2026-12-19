'use strict';

const assert = require('node:assert/strict');
const { initializeApp, deleteApp } = require('firebase/app');
const { getAuth, connectAuthEmulator, createUserWithEmailAndPassword } = require('firebase/auth');
const {
  getFirestore, connectFirestoreEmulator, doc, setDoc, updateDoc, deleteDoc, collection,
  query, where, getDocFromServer, getDocsFromServer, writeBatch, terminate,
} = require('firebase/firestore');

// This fixture uses dedicated loopback emulators and cannot reach production.
const projectId = 'demo-melromin-supplier-policy';
const authPort = 9298;
const firestorePort = 8288;
if (process.env.MELROMIN_SUPPLIER_POLICY_QA !== '1') {
  throw new Error('Run only against the loopback demo-melromin-supplier-policy emulators.');
}

const apps = [];
const stamp = Date.now().toString(36);
const row = (account, name, id = account.uid) => doc(account.db, name, id);
const deny = (operation) => assert.rejects(operation, (e) => e.code === 'permission-denied');

async function account(name, role) {
  const app = initializeApp({ projectId, apiKey: 'local-only' }, name + '-' + stamp);
  const auth = getAuth(app), db = getFirestore(app);
  apps.push({ app, db });
  connectAuthEmulator(auth, 'http://127.0.0.1:' + authPort, { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', firestorePort);
  const email = 'qa-' + name + '-' + stamp + '@example.test';
  if (role === 'anonymous') return { db, email };
  const { user } = await createUserWithEmailAndPassword(auth, email, 'SyntheticOnly!26');
  const actor = { db, email, uid: user.uid };
  if (role) await setDoc(row(actor, 'users'), roleData(actor, role));
  return actor;
}

function roleData(actor, role = 'Supplier') {
  return { userId: actor.uid, email: actor.email, role,
    ...(role === 'Supplier' ? { supplierCompanySetup: 'pending' } : { forwarderCompanySetup: 'pending' }) };
}

const company = (uid) => ({
  name: 'Staging Example Ltd', Address: '1 Example Docks', country: 'United Kingdom',
  Phone: '+442079460123', Mobile: '+447700900123', transportationtype: ['Sea Freight', 'Overland Freight'],
  userId: uid, role: 'Supplier',
});

const encode = (v) => Array.isArray(v) ? { arrayValue: { values: v.map(encode) } } :
  v === null ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: v };
async function seed(name, id, payload) {
  const r = await fetch('http://127.0.0.1:' + firestorePort + '/v1/projects/' + projectId +
    '/databases/(default)/documents/' + name + '/' + id, {
    method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(payload).map(([k, v]) => [k, encode(v)])) }),
  });
  assert.equal(r.status, 200, await r.text());
}

function complete(actor, profile = company(actor.uid), id = actor.uid, rolePatch = {}) {
  const batch = writeBatch(actor.db);
  batch.set(row(actor, 'Suppliers', id), profile);
  batch.update(row(actor, 'users'), { supplierCompanySetup: 'complete', ...rolePatch });
  return batch.commit();
}

async function run() {
  const fresh = await account('fresh', 'Supplier');
  const supplier = company(fresh.uid);
  await deny(setDoc(row(fresh, 'Suppliers'), supplier));
  await deny(updateDoc(row(fresh, 'users'), { supplierCompanySetup: 'complete' }));
  await deny(complete(fresh, supplier, 'noncanonical-id'));
  await deny(complete(fresh, { ...supplier, userId: 'different-owner' }));
  await deny(complete(fresh, { ...supplier, unexpectedField: true }));
  await deny(complete(fresh, { ...supplier, name: '' }));
  await deny(complete(fresh, { ...supplier, Phone: '123' }));
  const missingCountry = { ...supplier };
  delete missingCountry.country;
  await deny(complete(fresh, missingCountry));
  for (const country of [null, '', '  \t', '\u00a0\u2003', 42, true, ['United Kingdom'], 'x'.repeat(101)]) {
    await deny(complete(fresh, { ...supplier, country }));
  }
  for (const companyRegistrationNumber of [null, '', '  \t', '\u00a0\u2003', 42, true, ['0042'], 'x'.repeat(121)]) {
    await deny(complete(fresh, { ...supplier, companyRegistrationNumber }));
  }
  await deny(complete(fresh, { ...supplier, transportationtype: ['Sea Freight', 'Sea Freight'] }));
  await deny(complete(fresh, { ...supplier, transportationtype: [] }));
  await deny(complete(fresh, supplier, fresh.uid, { role: 'Forwarder' }));
  assert.equal((await getDocFromServer(row(fresh, 'users'))).data().supplierCompanySetup, 'pending');

  await complete(fresh);
  assert.equal((await getDocFromServer(row(fresh, 'users'))).data().supplierCompanySetup, 'complete');
  assert.deepEqual((await getDocFromServer(row(fresh, 'Suppliers'))).data(), supplier);
  await deny(complete(fresh));
  for (const [key, value] of Object.entries({
    name: 'Changed', country: 'France', Phone: '+442079460126', Mobile: '+447700900126', companyRegistrationNumber: '00123',
    Address: '2 Example Docks', transportationtype: ['Air Freight'], userId: 'different-owner', role: 'Forwarder',
  })) await deny(updateDoc(row(fresh, 'Suppliers'), { [key]: value }));
  await deny(deleteDoc(row(fresh, 'Suppliers')));
  await deny(setDoc(row(fresh, 'Suppliers', 'second-profile'), supplier));
  await deny(updateDoc(row(fresh, 'users'), { supplierCompanySetup: 'pending' }));

  const other = await account('other', 'Supplier');
  const forwarder = await account('forwarder', 'Forwarder');
  const anonymous = await account('anonymous', 'anonymous');
  for (const actor of [other, forwarder, anonymous]) {
    await deny(getDocFromServer(row(actor, 'Suppliers', fresh.uid)));
  }
  for (const actor of [other, forwarder]) {
    await deny(updateDoc(row(actor, 'Suppliers', fresh.uid), { name: 'Unrelated' }));
    await deny(deleteDoc(row(actor, 'Suppliers', fresh.uid)));
  }
  await deny(getDocsFromServer(collection(other.db, 'Suppliers')));
  await deny(complete(forwarder));
  await deny(updateDoc(row(forwarder, 'users'), { supplierCompanySetup: 'pending' }));

  const old = await account('legacy-completed');
  const { supplierCompanySetup: ignored, ...oldRole } = roleData(old);
  assert.equal(ignored, 'pending');
  await deny(setDoc(row(old, 'users'), oldRole)); // Stale pre-release tab must not strand a new account.
  await seed('users', old.uid, oldRole);
  const oldCompanyId = 'legacy-profile-' + stamp;
  const oldCompany = { ...company(old.uid), name: 'Existing Example Ltd', country: null };
  await seed('Suppliers', oldCompanyId, oldCompany);
  // Established canonical Suppliers must keep reading even before any
  // cutover marker is provisioned or when the company has a random old ID.
  const oldOwnerRead = await getDocsFromServer(query(collection(old.db, 'Suppliers'), where('userId', '==', old.uid)));
  assert.deepEqual(oldOwnerRead.docs.map((record) => [record.id, record.data()]), [[oldCompanyId, oldCompany]]);
  await deny(updateDoc(row(old, 'Suppliers', oldCompanyId), { name: 'Not allowed' }));
  await deny(deleteDoc(row(old, 'Suppliers', oldCompanyId)));
  await deny(complete(old));
  await deny(getDocFromServer(row(other, 'Suppliers', oldCompanyId)));
  await seed('supplierOnboardingBlocked', old.uid, { blocked: true });
  assert.deepEqual((await getDocFromServer(row(old, 'Suppliers', oldCompanyId))).data(), oldCompany);
  await deny(getDocFromServer(row(old, 'supplierOnboardingBlocked')));
  await deny(deleteDoc(row(old, 'supplierOnboardingBlocked')));

  const ambiguous = await account('pre-cutover-ambiguous');
  await seed('supplierOnboardingBlocked', ambiguous.uid, { blocked: true });
  await seed('users', 'legacy-role-' + stamp, { userId: ambiguous.uid, email: ambiguous.email, role: 'Supplier' });
  await deny(setDoc(row(ambiguous, 'users'), roleData(ambiguous)));
  await deny(setDoc(row(ambiguous, 'users'), roleData(ambiguous, 'Forwarder')));
  await deny(setDoc(row(other, 'supplierOnboardingBlocked'), { blocked: true }));
  await seed('supplierOnboardingBlocked', other.uid, { blocked: true });
  await deny(complete(other)); // Admin block wins over an existing pending marker.

  const staleCanonical = await account('legacy-canonical-with-stale-pending', 'Supplier');
  const canonicalOldProfile = { ...company(staleCanonical.uid), name: 'Established canonical record' };
  delete canonicalOldProfile.country;
  await seed('Suppliers', staleCanonical.uid, canonicalOldProfile);
  assert.deepEqual((await getDocFromServer(row(staleCanonical, 'Suppliers'))).data(), canonicalOldProfile);
  await deny(complete(staleCanonical));
  await deny(updateDoc(row(staleCanonical, 'users'), { supplierCompanySetup: 'complete' }));

  const staleLegacy = await account('legacy-random-with-stale-pending', 'Supplier');
  const staleRandomId = 'legacy-stale-profile-' + stamp;
  await seed('Suppliers', staleRandomId, { ...company(staleLegacy.uid), country: null });
  await seed('supplierOnboardingBlocked', staleLegacy.uid, { blocked: true });
  assert.ok((await getDocFromServer(row(staleLegacy, 'Suppliers', staleRandomId))).exists());
  await deny(complete(staleLegacy));
  await deny(updateDoc(row(staleLegacy, 'users'), { supplierCompanySetup: 'complete' }));

  const malformed = await account('malformed-role');
  const missingCanonical = 'old-owned-role-' + stamp;
  await seed('users', missingCanonical, { userId: malformed.uid, email: malformed.email, role: 'Supplier' });
  await seed('Suppliers', malformed.uid, company(malformed.uid));
  await seed('supplierOnboardingBlocked', malformed.uid, { blocked: true });
  await deny(getDocFromServer(row(malformed, 'Suppliers')));
  await deny(complete(malformed));
  // A bad existing marker value isn't permission to onboard.
  const invalidSetup = await account('invalid-marker');
  await seed('users', invalidSetup.uid, { ...roleData(invalidSetup), supplierCompanySetup: 'stale' });
  await deny(complete(invalidSetup));
  await deny(updateDoc(row(invalidSetup, 'users'), { supplierCompanySetup: 'pending' }));

  const reviewed = await account('verified-incomplete');
  const reviewedRole = roleData(reviewed);
  delete reviewedRole.supplierCompanySetup;
  await seed('users', reviewed.uid, reviewedRole);
  await deny(updateDoc(row(reviewed, 'users'), { supplierCompanySetup: 'pending' }));
  await deny(complete(reviewed));
  await seed('users', reviewed.uid, roleData(reviewed));
  const registered = { ...company(reviewed.uid), country: 'Côte d’Ivoire', companyRegistrationNumber: '0007/AB-É・۱۲' };
  await complete(reviewed, registered);
  assert.deepEqual((await getDocFromServer(row(reviewed, 'Suppliers'))).data(), registered);
  assert.equal((await getDocFromServer(row(reviewed, 'users'))).data().supplierCompanySetup, 'complete');
  await deny(updateDoc(row(reviewed, 'Suppliers'), { companyRegistrationNumber: '0042' }));

  // Saved profile preferences are not authorisation for enquiry modes.
  const seaOnly = await account('sea-only', 'Supplier');
  await complete(seaOnly, { ...company(seaOnly.uid), transportationtype: ['Sea Freight'] });
  for (const transportation of ['Air', 'Sea', 'Rail', 'Overland']) {
    const shipment = { userId: seaOnly.uid, Commodity: 'Staging mode check', origin: 'Netherlands', destination: 'United Kingdom', transportation };
    const shipmentRef = row(seaOnly, 'ShippingData', 'modes-' + transportation + '-' + stamp);
    await setDoc(shipmentRef, shipment);
    assert.deepEqual((await getDocFromServer(shipmentRef)).data(), shipment);
  }

  // Other existing permissions do not depend on new completion markers.
  const core = { userId: old.uid, Commodity: 'Staging fixtures' };
  const shipment = { ...core, origin: 'Côte d’Ivoire', destination: 'United Kingdom' };
  const shipmentRef = row(old, 'ShippingData', 'example-' + stamp);
  await setDoc(shipmentRef, shipment);
  assert.deepEqual((await getDocFromServer(shipmentRef)).data(), shipment);
  await deny(getDocFromServer(row(other, 'ShippingData', 'example-' + stamp)));
  await deny(updateDoc(row(other, 'ShippingData', 'example-' + stamp), { Commodity: 'Unrelated change' }));

  for (const [name, badRoute] of Object.entries({
    'missing-origin': { destination: shipment.destination },
    'missing-destination': { origin: shipment.origin },
    'empty-origin': { origin: '', destination: shipment.destination },
    'null-destination': { origin: shipment.origin, destination: null },
    'blank-destination': { origin: shipment.origin, destination: '\t \n\u00a0\u200b' },
    'long-origin': { origin: 'A'.repeat(101), destination: shipment.destination },
    'untyped-destination': { origin: shipment.origin, destination: 52 },
  })) {
    await deny(setDoc(row(old, 'ShippingData', name + '-' + stamp), { ...core, ...badRoute }));
  }
  const historicalId = 'historic-shipment-' + stamp;
  await seed('ShippingData', historicalId, core);
  const historicalRef = row(old, 'ShippingData', historicalId);
  await updateDoc(historicalRef, { Commodity: 'Historical details updated' });
  assert.deepEqual((await getDocFromServer(historicalRef)).data(), { ...core, Commodity: 'Historical details updated' });
  await deny(updateDoc(row(other, 'ShippingData', historicalId), { Commodity: 'Unrelated change' }));
  console.log('PASS Supplier enquiry route rules: complete and bounded nonblank countries required for create; historical owner updates and role scope unchanged.');
  await seed('ForwarderDirectory', 'example-' + stamp, { name: 'Staging Forwarder' });
  assert.equal((await getDocFromServer(row(old, 'ForwarderDirectory', 'example-' + stamp))).data().name, 'Staging Forwarder');
  await deny(getDocFromServer(row(anonymous, 'ForwarderDirectory', 'example-' + stamp)));

  console.log('PASS Supplier profile policy: first atomic setup, immutable canonical/legacy profiles, owner-scoped reads, private preflight guards, legacy owners without markers, stale/invalid eligibility, mandatory country, optional registration, and unrestricted mode selection within existing Supplier shipment permissions.');
}

run().catch((error) => { console.error(error); process.exitCode = 1; }).finally(
  () => Promise.all(apps.map(async ({ app, db }) => { await terminate(db); await deleteApp(app); }))
);
