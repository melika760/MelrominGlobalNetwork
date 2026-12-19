'use strict';
const assert=require('node:assert/strict');
const req=require;
const {initializeApp,deleteApp}=req('firebase/app');
const {getAuth,connectAuthEmulator,createUserWithEmailAndPassword}=req('firebase/auth');
const {getFirestore,connectFirestoreEmulator,doc,setDoc,updateDoc,deleteDoc,getDoc,collection,query,where,getDocsFromServer,writeBatch,terminate}=req('firebase/firestore');
if (process.env.MELROMIN_LOCAL_RULES_QA !== '1') throw new Error('Run only against the loopback demo-melromin emulators.');
const apps=[];
const d=(a,c,id=a.uid)=>doc(a.db,c,id);
const DENIED=/^(permission-denied|firestore\/permission-denied)$/;
const deny=async op=>assert.rejects(op,e=>DENIED.test(e.code));
async function make(name,role,setup,anon=false) {
  const app=initializeApp({projectId:'demo-melromin',apiKey:'demo-local-key'},name), db=getFirestore(app),auth=getAuth(app);
  connectAuthEmulator(auth,'http://127.0.0.1:9199',{disableWarnings:true});
  connectFirestoreEmulator(db,'127.0.0.1',8180);
  const a={app,db,email:name+'@example.test'};apps.push(a);
  if(!anon) a.uid=(await createUserWithEmailAndPassword(auth,a.email,'LocalFixtureOnly!26')).user.uid;
  if(role) {
    const data={userId:a.uid,role,email:a.email};
    if(setup) await setDoc(d(a,'users'),{...data,[role==='Supplier'?'supplierCompanySetup':'forwarderCompanySetup']:setup});
    else await adminSeed('users',a.uid,data); // Model pre-policy roles unavailable to new signups.
  }
  return a;
}
const company=uid=>({userId:uid,role:'Forwarder',name:'Synthetic Freight Ltd',Phone:'01230',Mobile:'+447700900123',Address:'Test dock',country:null,Experience:'12',description:'Synthetic demonstration company',transportationtype:['Overland Freight']});
const mirror=(c)=>({userId:c.userId,name:c.name,country:c.country??'',transportationtype:c.transportationtype,Experience:c.Experience,description:c.description});
const compose=(a,p=company(a.uid),m=mirror(p))=>{
  const b=writeBatch(a.db);
  b.set(d(a,'Forwarders'),p); b.set(d(a,'ForwarderDirectory'),m);
  b.update(d(a,'users'),{forwarderCompanySetup:'complete'}); return b.commit();
};
const encode=v=>Array.isArray(v)?{arrayValue:{values:v.map(encode)}}:v===null?{nullValue:null}:typeof v==='boolean'?{booleanValue:v}:{stringValue:v};
async function adminSeed(coll,id,data){
  const url='http://127.0.0.1:8180/v1/projects/demo-melromin/databases/(default)/documents/'+coll+'/'+id;
  const r=await fetch(url,{method:'PATCH',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({fields:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,encode(v)]))})});
  assert.equal(r.status,200,await r.text());
}
(async()=>{try{
  const f=await make('fresh-forwarder','Forwarder','pending');
  const c=company(f.uid),m=mirror(c);
  await deny(setDoc(d(f,'Forwarders'),c));
  await deny(setDoc(d(f,'ForwarderDirectory'),m));
  await deny(compose(f,c,{...m,Phone:c.Phone}));
  await deny(compose(f,c,{...m,name:'Different name'}));
  await deny(compose(f,{...c,transportationtype:['Space freight']}));
  assert.equal((await getDoc(d(f,'users'))).data().forwarderCompanySetup,'pending');
  await compose(f);
  assert.deepEqual((await getDoc(d(f,'Forwarders'))).data(),c);
  assert.deepEqual((await getDoc(d(f,'ForwarderDirectory'))).data(),m);
  assert.equal((await getDoc(d(f,'users'))).data().forwarderCompanySetup,'complete');
  for(const [field,val] of Object.entries({name:'Changed',Phone:'65432',Mobile:'+44123456',Address:'Another address',country:'France',Experience:'3',description:'Different long enough text',transportationtype:['Air Freight']})) {
    await deny(updateDoc(d(f,'Forwarders'),{[field]:val}));
  }
  await deny(updateDoc(d(f,'ForwarderDirectory'),{name:'Changed'}));
  await deny(deleteDoc(d(f,'ForwarderDirectory')));
  await deny(deleteDoc(d(f,'Forwarders')));
  await deny(updateDoc(d(f,'users'),{forwarderCompanySetup:'pending'}));
  await deny(setDoc(d(f,'Forwarders','alternate-id'),c));
  const supplier=await make('supplier','Supplier','pending');
  const supplierBad=await make('supplier-cannot-self-enrol');
  await deny(setDoc(d(supplierBad,'users'),{userId:supplierBad.uid,role:'Supplier',email:supplierBad.email,forwarderCompanySetup:'pending'}));
  assert.deepEqual((await getDoc(d(supplier,'ForwarderDirectory',f.uid))).data(),m);
  await deny(getDoc(d(supplier,'Forwarders',f.uid)));
  await deny(updateDoc(d(supplier,'Forwarders',f.uid),{name:'No'}));
  await deny(updateDoc(d(supplier,'users'),{role:'Forwarder',forwarderCompanySetup:'pending'}));
  await adminSeed('Suppliers',supplier.uid,{userId:supplier.uid,role:'Supplier',name:'Existing company'});
  await deny(updateDoc(d(supplier,'Suppliers'),{name:'Not permitted'}));
  assert.equal((await getDoc(d(supplier,'Suppliers'))).data().name,'Existing company');
  const anon=await make('anonymous',null,null,true);
  await deny(getDoc(d(anon,'Forwarders',f.uid)));
  await deny(updateDoc(d(anon,'Forwarders',f.uid),{name:'No'}));
  const legacy=await make('legacy-owner','Forwarder');
  await adminSeed('Forwarders','legacy-random',company(legacy.uid));
  await adminSeed('forwarderOnboardingBlocked',legacy.uid,{blocked:true});
  assert.deepEqual((await getDoc(d(legacy,'Forwarders','legacy-random'))).data(),company(legacy.uid));
  await deny(updateDoc(d(legacy,'Forwarders','legacy-random'),{name:'No'}));
  await deny(compose(legacy));
  const orphan=await make('legacy-orphan');
  await adminSeed('Forwarders','legacy-orphan-profile',company(orphan.uid));
  await adminSeed('forwarderOnboardingBlocked',orphan.uid,{blocked:true});
  await deny(setDoc(d(orphan,'users'),{userId:orphan.uid,email:orphan.email,role:'Forwarder',forwarderCompanySetup:'pending'}));
  await deny(getDoc(d(orphan,'forwarderOnboardingBlocked')));
  await deny(deleteDoc(d(orphan,'forwarderOnboardingBlocked')));
  const reviewed=await make('reviewed-incomplete','Forwarder');
  await deny(compose(reviewed));
  await adminSeed('users',reviewed.uid,{userId:reviewed.uid,email:reviewed.email,role:'Forwarder',forwarderCompanySetup:'pending'});
  await compose(reviewed);
  // Model all five authenticated legacy owners and exactly one directory row.
  const roster=[];
  for (let index=0;index<5;index++) {
    const oldRole=index>=3;
    const owner=await make('existing-profile-'+index,oldRole?null:'Forwarder');
    if(oldRole) await adminSeed('users','old-role-'+index,{userId:owner.uid,role:'Forwarder',email:owner.email});
    const profile={...company(owner.uid),name:'Legacy Example '+index};
    const id='existing-company-'+index;
    await adminSeed('Forwarders',id,profile);
    if(index===0) await adminSeed('ForwarderDirectory',owner.uid,mirror(profile));
    if(oldRole) await deny(getDoc(d(owner,'Forwarders',id)));
    await adminSeed('forwarderOnboardingBlocked',owner.uid,{blocked:true,...(oldRole?{verifiedLegacyProfileOwner:true}:{})});
    if(oldRole) {
      await deny(setDoc(d(owner,'users'),{userId:owner.uid,email:owner.email,role:'Forwarder',forwarderCompanySetup:'pending'}));
      await deny(setDoc(d(owner,'users'),{userId:owner.uid,email:owner.email,role:'Supplier'}));
    }
    const rows=await getDocsFromServer(query(collection(owner.db,'Forwarders'),where('userId','==',owner.uid)));
    assert.equal(rows.size,1);
    assert.equal(rows.docs[0].id,id);
    assert.deepEqual(rows.docs[0].data(),profile);
    assert.equal((await getDoc(d(owner,'ForwarderDirectory'))).exists(),index===0);
    await deny(updateDoc(d(owner,'Forwarders',id),{name:'Not permitted'}));
    await deny(deleteDoc(d(owner,'Forwarders',id)));
    await deny(compose(owner));
    assert.deepEqual((await getDoc(d(owner,'Forwarders',id))).data(),profile);
    roster.push({owner,id});
  }
  await deny(getDoc(d(roster[4].owner,'Forwarders',roster[0].id)));
  await deny(updateDoc(d(roster[0].owner,'forwarderOnboardingBlocked'),{verifiedLegacyProfileOwner:true}));
  await deny(setDoc(d(anon,'ForwarderDirectory','unmatched-legacy-role'),{name:'Not permitted'}));
  console.log('PASS legacy matrix: 5 original profiles accessible only to their owners, 2 older role IDs, 1 directory entry; edits, deletion and repeated setup denied');
  console.log('PASS Firestore staging: atomic first setup, exact projection, eight immutable fields, no reopening/duplicate/delete, role/owner/anonymous controls, legacy/orphan protection, reviewed incomplete accounts and Supplier read-only policy');
}finally{await Promise.all(apps.map(async({db,app})=>{await terminate(db);await deleteApp(app);}));}})().catch(e=>{console.error(e);process.exitCode=1;});
