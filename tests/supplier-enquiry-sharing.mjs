import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { addDoc, getFirestore, connectFirestoreEmulator, doc, collection, getDocsFromServer, getDocFromServer, setDoc, query, where, writeBatch, terminate } from 'firebase/firestore';
import { createSupplierEnquirySharing } from '../app/_utils/supplierEnquirySharing.mjs';

// Run with MEL_SUPPLIER_MATCHING_API_QA=1 firebase emulators:exec --project demo-melromin-supplier-match
// --config security/firebase/supplier-profile-emulator.json --only auth,firestore 'node tests/supplier-enquiry-sharing.mjs'
if (process.env.MEL_SUPPLIER_MATCHING_API_QA !== '1') throw new Error('Only synthetic loopback emulators.');
const projectId='demo-melromin-supplier-match';
const authPort=9298, firestorePort=8288;
const apps=[];
async function account(name,role,country,transportationtype) {
  const app=initializeApp({projectId,apiKey:'fixture'},randomUUID());
  const auth=getAuth(app), db=getFirestore(app);
  apps.push({app,db});
  connectAuthEmulator(auth,'http://127.0.0.1:'+authPort,{disableWarnings:true});
  connectFirestoreEmulator(db,'127.0.0.1',firestorePort);
  const email=randomUUID()+'@example.test';
  const {user}=await createUserWithEmailAndPassword(auth,email,'SyntheticStagingOnly!26');
  const {uid}=user;
  if(role) {
    const field=role==='Supplier'?'supplierCompanySetup':'forwarderCompanySetup';
    await setDoc(doc(db,'users',uid),{role,userId:uid,email,[field]:'pending'});
    const batch=writeBatch(db);
    const common={name,userId:uid,country,transportationtype};
    const company={...common,role,Address:'Private fixture address',Phone:'+44 2079460123',Mobile:'+44 7700900123'};
    const about={Experience:'18',description:'Synthetic local operator'};
    batch.set(doc(db,role==='Supplier'?'Suppliers':'Forwarders',uid),role==='Supplier'?company:{...company,...about});
    if(role==='Forwarder') batch.set(doc(db,'ForwarderDirectory',uid),{...common,...about});
    batch.update(doc(db,'users',uid),{[field]:'complete'});
    await batch.commit();
  }
  return {db,uid,user,email};
}
const denied = p => assert.rejects(p,e=>e.code==='permission-denied');
(async()=>{
  const [supplier,a,b,unrelated,stale] = await Promise.all([
    account('Sample Supplier','Supplier','United Kingdom',['Rail Freight']),
    account('North Harbour Freight','Forwarder','France',['Sea Freight','Overland Freight']),
    account('Pioneer Shipping','Forwarder','France',['Sea Freight']),
    account('Unrelated Forwarder','Forwarder','France',['Air Freight']),
    account('Unavailable',null,null,[]),
  ]);
  const api=createSupplierEnquirySharing(supplier.db);
  const payload={Commodity:'Water filters',VolumeWeight:'120 kg',Dimenssion:'1 pallet',Temprature:'Ambient',
    GrossWeight:'240 kg', HS:'123456',Special:'N/A',Note:'Synthetic only',selectedCounty:'United Kingdom',
    destination:'France',date:'2027-01-01',transportation:'Sea',Switch:'No',transit:'No'};
  const { HS, selectedCounty, ...details } = payload;
  const shipment = {...details, HsCode:HS, origin:selectedCounty, userId:supplier.uid};
  const {id: first} = await addDoc(collection(supplier.db,'ShippingData'),shipment);
  const {id: second} = await addDoc(collection(supplier.db,'ShippingData'),shipment);
  assert.notEqual(first,second);
  const actual = (await getDocsFromServer(query(collection(supplier.db,'ForwarderDirectory'),where('country','==','France'))))
    .docs.filter(row => [a.uid,b.uid].includes(row.id)).map(row => row.data());
  const [aMatch,bMatch] = [a,b].map(item=>actual.find(row=>row.userId===item.uid));
  assert.deepEqual(await api.getSharedRecipientsForEnquiry(first,supplier.uid,actual),{shared:[],unlinkedRecipients:[]});

  // Two independently authenticated tabs can race on the same triplet.
  const anotherApp=initializeApp({projectId,apiKey:'fixture'},randomUUID());
  const anotherDb=getFirestore(anotherApp), anotherAuth=getAuth(anotherApp);
  apps.push({app:anotherApp,db:anotherDb});
  connectFirestoreEmulator(anotherDb,'127.0.0.1',firestorePort);
  connectAuthEmulator(anotherAuth,'http://127.0.0.1:'+authPort,{disableWarnings:true});
  const {user: sameSupplier}=await signInWithEmailAndPassword(anotherAuth,supplier.email,'SyntheticStagingOnly!26');
  const anotherApi=createSupplierEnquirySharing(anotherDb);
  const race=await Promise.all([
    api.sendDatastofrwd(aMatch,supplier.user,payload,first),
    anotherApi.sendDatastofrwd(aMatch,sameSupplier,payload,first),
  ]);
  assert.deepEqual(race.sort(),['already-shared','shared']);
  assert.deepEqual(await api.getSharedRecipientsForEnquiry(first,supplier.uid,actual),{shared:[a.uid],unlinkedRecipients:[]});
  assert.deepEqual(await anotherApi.getSharedRecipientsForEnquiry(first,supplier.uid,actual),{shared:[a.uid],unlinkedRecipients:[]});
  assert.deepEqual(await api.getSharedRecipientsForEnquiry(second,supplier.uid,actual),{shared:[],unlinkedRecipients:[]});

  // Legacy random IDs remain untouched, visible only as ambiguous history.
  const quote=doc(collection(supplier.db,'Quotes'));
  const legacy=writeBatch(supplier.db);
  legacy.set(quote,{...payload,SupplierId:supplier.uid,forwarderId:b.uid,forwarderName:bMatch.name});
  legacy.set(doc(supplier.db,'quoteAccess',quote.id),{supplierUid:supplier.uid,forwarderUid:b.uid});
  await legacy.commit();
  assert.deepEqual(await api.getSharedRecipientsForEnquiry(first,supplier.uid,actual),{shared:[a.uid],unlinkedRecipients:[b.uid]});
  assert.equal(await api.sendDatastofrwd(bMatch,supplier.user,payload,first),'shared');
  const state=await api.getSharedRecipientsForEnquiry(first,supplier.uid,actual);
  assert.deepEqual(state.shared.sort(),[a.uid,b.uid].sort());
  assert.deepEqual(state.unlinkedRecipients,[]);
  assert.equal(await api.sendDatastofrwd(aMatch,supplier.user,payload,second),'shared');
  assert.equal(await api.sendDatastofrwd(aMatch,supplier.user,payload,second),'already-shared');
  assert.equal(await api.sendDatastofrwd(aMatch,supplier.user,payload,'bad/enquiry/path'),'failed');
  assert.equal(await api.sendDatastofrwd({userId:stale.uid,name:'Unavailable'},supplier.user,payload,first),'failed');
  await denied(createSupplierEnquirySharing(a.db).getSharedRecipientsForEnquiry(first,supplier.uid,actual));

  const quotes=await getDocsFromServer(query(collection(supplier.db,'Quotes'),where('SupplierId','==',supplier.uid)));
  assert.equal(quotes.size,4);
  assert.equal(quotes.docs.filter(row=>/^eq_[a-f0-9]{64}$/.test(row.id)).length,3);
  const enquiries=await getDocsFromServer(query(collection(supplier.db,'ShippingData'),where('userId','==',supplier.uid)));
  assert.deepEqual(enquiries.docs.map(row=>row.id).sort(),[first,second].sort());
  for(const result of quotes.docs) {
    const data=result.data();
    const recipient=data.forwarderId===a.uid?a:b;
    assert.equal(data.forwarderId,recipient.uid);
    assert.deepEqual(data,{...payload,forwarderId:recipient.uid,SupplierId:supplier.uid,forwarderName:recipient===a?'North Harbour Freight':'Pioneer Shipping'});
    assert.deepEqual((await getDocFromServer(doc(recipient.db,'Quotes',result.id))).data(),data);
    assert.deepEqual((await getDocFromServer(doc(recipient.db,'quoteAccess',result.id))).data(),{supplierUid:supplier.uid,forwarderUid:recipient.uid});
    await denied(getDocFromServer(doc(unrelated.db,'Quotes',result.id)));
    await denied(getDocFromServer(doc(unrelated.db,'quoteAccess',result.id)));
  }
  console.log('PASS saved matching API: independent-tab race and retry create one linked quote+ACL, fresh tab discovers already shared, distinct saved enquiries with identical contents remain separately shareable, legacy rows flagged but untouched, no duplicate ShippingData, stale/foreign access denied.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(
  ()=>Promise.all(apps.map(async({db,app})=>{await terminate(db);await deleteApp(app);}))
);
