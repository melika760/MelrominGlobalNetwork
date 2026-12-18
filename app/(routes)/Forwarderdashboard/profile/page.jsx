'use client';

import { useEffect, useState } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { collection, query, where, getDocsFromServer } from 'firebase/firestore';
import { auth, db } from '@/config/firebaseConfig';
import { LockKeyhole, Mail } from 'lucide-react';
import Link from 'next/link';
import { companyUpdateHref, companyUpdateLabel } from '@/app/_utils/companyUpdateRequest';

function valueOrDash(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return typeof value === 'string' && value.trim() ? value : 'Not provided';
}

export default function ForwardersProfile() {
  const [user] = useAuthState(auth);
  const [result,setResult] = useState(null);
  const uid=user?.uid;

  useEffect(()=>{
    if (!uid) return;
    let active=true;
    getDocsFromServer(query(collection(db,'Forwarders'),where('userId','==',uid))).then(snapshot=>{
      if (!active) return;
      const first = snapshot.docs.find(record=>record.id===uid) || snapshot.docs[0];
      setResult({uid,profile:first?.data() ?? null,error:false});
    },()=>{if(active)setResult({uid,profile:null,error:true});});
    return ()=>{active=false;};
  },[uid]);

  const loaded = uid && result?.uid === uid;
  const company = loaded ? result.profile : null;
  const services = Array.isArray(company?.transportationtype) ? company.transportationtype.filter(item=>typeof item==='string') : [];
  const fields = company ? [
    ['Company name',company.name],['Company registration number',company.Phone],
    ['Company address',company.Address],['Country',company.country],['Contact number',company.Mobile],
    ['Years of experience',company.Experience],['Freight services',services.map(item=>item==='Overland Freight'?'Road Freight':item).join(', ')],
    ['Company description',company.description],
  ] : [];

  return <div className="mx-auto max-w-5xl p-4 sm:p-10">
    <header className="mb-5">
      <h1 className="text-3xl font-extrabold tracking-tight text-[#0b1e36]">Company profile</h1>
      {company&&<p className="mt-1 text-sm text-[#4c627a]">{valueOrDash(company.name)}</p>}
    </header>

    {company && <>
      <section className="mb-5 rounded-xl border border-[#cbdaec] bg-[#eaf3fb] p-4" aria-label="Company information policy">
        <h2 className="flex items-center gap-2 font-extrabold text-[#173750]"><LockKeyhole size={18} aria-hidden="true" />Company information is read-only</h2>
        <p className="mb-2 mt-2 max-w-xl text-sm text-[#415c78]">Email the Melromin team to request a change. Only authorised administrators can approve and update company details.</p>
        <a href={companyUpdateHref} className="inline-flex min-h-11 items-center gap-2 rounded-md font-bold text-[#1743b6] underline underline-offset-4">
          <Mail size={18} aria-hidden="true" />{companyUpdateLabel}
        </a>
      </section>
      <dl className="grid gap-px overflow-hidden rounded-xl border border-[#dce5f0] bg-[#dce5f0] sm:grid-cols-2" aria-label="Company information">
        {fields.map(([key,value])=><div key={key} className={key==='Company description'?'min-w-0 bg-white p-4 sm:col-span-2':'min-w-0 bg-white p-4'}>
          <dt className="text-sm font-bold text-[#4c627a]">{key}</dt>
          <dd className="mt-1 whitespace-pre-wrap break-words font-bold text-[#0b1e36]">{valueOrDash(value)}</dd>
        </div>)}
      </dl>
    </>}
    {!loaded && <p role="status">Loading company profile…</p>}
    {loaded && result.error && <p role="alert">We couldn’t load your company profile. Reload to try again.</p>}
    {loaded && !result.error && !company && <p>No company profile found. <Link className="text-blue-700 underline" href="/Welcome">Check company setup</Link>.</p>}
  </div>;
}
