'use strict';

const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { initializeApp, deleteApp } = require('firebase/app');
const { getAuth, connectAuthEmulator, createUserWithEmailAndPassword } = require('firebase/auth');
const {
  getFirestore, connectFirestoreEmulator, collection, doc, getDocFromServer, getDocsFromServer, query, where,
  serverTimestamp, setDoc, updateDoc, deleteDoc, terminate, writeBatch,
} = require('firebase/firestore');

const projectId = 'demo-melromin-contract-currency';
const authPort = 9491, firestorePort = 8491;
if (process.env.MELROMIN_CONTRACT_CURRENCY_QA !== '1') throw new Error('Use only the dedicated loopback Firebase emulators.');

const clients = [];
const stamp = randomUUID().slice(0, 8);
const deny = operation => assert.rejects(operation, error => error.code === 'permission-denied');
async function account(name, role) {
  const app = initializeApp({ projectId, apiKey:'loopback-only' }, name + '-' + stamp);
  const auth = getAuth(app), db = getFirestore(app);
  clients.push({ app, db });
  connectAuthEmulator(auth, 'http://127.0.0.1:' + authPort, { disableWarnings:true });
  connectFirestoreEmulator(db, '127.0.0.1', firestorePort);
  if (!role) return { db };
  const email = name + '-' + stamp + '@example.test';
  const {user} = await createUserWithEmailAndPassword(auth,email,'LocalExampleOnly!2026');
  await setDoc(doc(db,'users',user.uid),{userId:user.uid,email,role,
    [role==='Supplier' ? 'supplierCompanySetup':'forwarderCompanySetup']:'pending'});
  return { db, uid:user.uid };
}

const commodity = 'Synthetic pallets';
async function room(supplier,forwarder,{trusted=true}={}) {
  const quote = doc(collection(supplier.db,'Quotes'));
  const pair = {supplierUid:supplier.uid,forwarderUid:forwarder.uid};
  const projected = {SupplierId:supplier.uid,forwarderId:forwarder.uid,Commodity:commodity};
  if (trusted) {
    const shares=writeBatch(supplier.db);
    shares.set(quote,projected);
    shares.set(doc(supplier.db,'quoteAccess',quote.id),pair);
    await shares.commit();
  } else {
    // Only the isolated emulator admin fixture can represent an old quote
    // which predates the mandatory quote access sidecar.
    await seed('Quotes',quote.id,projected);
  }
  const thread=writeBatch(forwarder.db);
  thread.set(doc(forwarder.db,'chatrooms',quote.id),{
    quoteId:quote.id,users:[supplier.uid,forwarder.uid],
    usersData:{Supplier:supplier.uid,userfwd:forwarder.uid,Commodity:commodity,Status:'Active'},
    timestamp:serverTimestamp(),lastMessage:null,
  });
  if (trusted) thread.set(doc(forwarder.db,'attachmentAccess',quote.id),pair);
  await thread.commit();
  return quote.id;
}

const encode=value => Array.isArray(value) ? {arrayValue:{values:value.map(encode)}} :
  typeof value==='number' ? {doubleValue:value} : {stringValue:value};
async function seed(collectionName,id,payload) {
  const result=await fetch('http://127.0.0.1:'+firestorePort+'/v1/projects/'+projectId+
    '/databases/(default)/documents/'+collectionName+'/'+id,{
    method:'PATCH',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},
    body:JSON.stringify({fields:Object.fromEntries(Object.entries(payload).map(([key,value])=>[key,encode(value)]))}),
  });
  assert.equal(result.status,200,await result.text());
}

function contract(author,id,supplier,forwarder) {
  // Test Firestore contract permissions; document upload/download is exercised
  // by the browser suite against the existing private Storage policy.
  return {chatRoomId:id,contractPath:'contract-files/'+id+'/'+author.uid+'/'+randomUUID(),
    finalAmount:120.45,agreedDate:'2027-01-23',createdAt:serverTimestamp(),
    Commodity:commodity,users:[supplier.uid,forwarder.uid],Status:'Active',userId:author.uid};
}

async function run() {
  const supplier=await account('supplier','Supplier');
  const forwarder=await account('forwarder','Forwarder');
  const other=await account('other-supplier','Supplier');
  const anonymous=await account('anonymous',null);
  const id=await room(supplier,forwarder);
  const target=doc(supplier.db,'contracts',id);
  const payload=contract(supplier,id,supplier,forwarder);
  await deny(setDoc(target,payload));
  for (const currency of ['',null,120,'gbp','CAD', ['GBP']]) await deny(setDoc(target,{...payload,currency}));
  await deny(setDoc(doc(other.db,'contracts',id),{...contract(other,id,supplier,forwarder),currency:'GBP'}));
  const noAcl=await room(supplier,forwarder,{trusted:false});
  await deny(setDoc(doc(supplier.db,'contracts',noAcl),{...contract(supplier,noAcl,supplier,forwarder),currency:'GBP'}));

  for (const [author,currency,key] of [[supplier,'GBP',id],[supplier,'EUR',null],[forwarder,'USD',null]]) {
    const roomId=key || await room(supplier,forwarder);
    const stored=contract(author,roomId,supplier,forwarder);
    await setDoc(doc(author.db,'contracts',roomId),{...stored,currency});
    for (const member of [supplier,forwarder]) {
      const actual=(await getDocFromServer(doc(member.db,'contracts',roomId))).data();
      assert.equal(actual.currency,currency);
      assert.equal(actual.finalAmount,stored.finalAmount);
    }
  }
  await deny(updateDoc(target,{currency:'USD'}));
  await deny(deleteDoc(target));
  for (const account of [other,anonymous]) await deny(getDocFromServer(doc(account.db,'contracts',id)));

  const legacyId=await room(supplier,forwarder);
  const legacy={...contract(supplier,legacyId,supplier,forwarder),createdAt:'2026-12-16T09:30:00Z'};
  await seed('contracts',legacyId,legacy);
  for (const participant of [supplier,forwarder]) {
    const actual=(await getDocFromServer(doc(participant.db,'contracts',legacyId))).data();
    assert.deepEqual(actual,legacy);
    const listed=await getDocsFromServer(query(collection(participant.db,'contracts'),where('users','array-contains',participant.uid)));
    assert.ok(listed.docs.some(record=>record.id===legacyId && !('currency' in record.data())));
  }
  await deny(getDocFromServer(doc(other.db,'contracts',legacyId)));
  await deny(updateDoc(doc(supplier.db,'contracts',legacyId),{currency:'GBP'}));
  console.log('PASS required GBP/EUR/USD creates for verified participants; missing/unsupported currency, outsiders, missing ACL and updates denied; historical no-currency records still readable unchanged');
}

run().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{
  for (const {app,db} of clients) {await terminate(db);await deleteApp(app);}
});
