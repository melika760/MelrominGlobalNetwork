'use client';

import { useEffect, useState } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { collection, getDocsFromServer, limit, query, where } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { auth, db } from '@/config/firebaseConfig';
import SuppliersForm from './_Forms/SuppliersForm';
import ForwardersForm from './_Forms/ForwardersForm';
import { companyUpdateHref, companyUpdateLabel } from '@/app/_utils/companyUpdateRequest';

export default function Welcome() {
  const [user, loading, authError] = useAuthState(auth);
  const [account, setAccount] = useState(null);
  const router = useRouter();

  useEffect(() => {
    if (loading || authError) return;
    if (!user) {
      router.replace('/');
      return;
    }
    let active = true;
    async function readRole() {
      try {
        const records = await getDocsFromServer(query(collection(db, 'users'), where('userId', '==', user.uid)));
        const roles = new Set(records.docs.map(item => item.data().role));
        const role = roles.size === 1 ? [...roles][0] : null;
        if (!active) return;
        if (role === 'Forwarder') {
          const existing = await getDocsFromServer(query(collection(db, 'Forwarders'), where('userId', '==', user.uid), limit(1)));
          if (!active) return;
          if (!existing.empty) {
            setAccount({ uid:user.uid, role, setup:'completed' });
            router.replace('/Forwarderdashboard/profile');
            return;
          }
          const canonical = records.docs.find(record => record.id === user.uid);
          setAccount({ uid:user.uid, role, setup:canonical?.data().forwarderCompanySetup === 'pending' ? 'pending' : 'restricted' });
          return;
        }
        setAccount({ uid:user.uid, role });
      } catch {
        if (active) setAccount({ uid:user.uid, role:null });
      }
    }
    readRole();
    return () => { active = false; };
  }, [user, loading, authError, router]);

  if (authError) return <main className="p-6 text-center"><p role="alert">We couldn’t verify your sign-in. Reload this page to try again.</p></main>;
  if (!user || account?.uid !== user.uid) return <main className="p-6 text-center"><p role="status">Loading profile setup…</p></main>;
  if (account.role === 'Forwarder') {
    if (account.setup === 'pending') return <ForwardersForm />;
    if (account.setup === 'completed') return <main className="p-6 text-center"><p role="status">Opening your company profile…</p></main>;
    return <main className="mx-auto max-w-lg p-6 text-center">
      <h1 className="mb-3 text-xl font-semibold">Company profile setup needs review</h1>
      <p className="mb-4">Contact the Melromin team to confirm whether this account can complete company setup.</p>
      <a className="font-semibold text-blue-700 underline" href={companyUpdateHref}>{companyUpdateLabel}</a>
    </main>;
  }
  if (account.role === 'Supplier') return <div className="flex items-baseline justify-center my-20">
    <div className="flex flex-col items-center p-20 bg-slate-100 border border-gray-200 rounded-md m-4 shadow-lg">
      <h2 className="font-bold text-3xl">Welcome!</h2>
      <h2 className="text-gray-500 mt-5">Let&apos;s Create Your Profile together</h2>
      <SuppliersForm />
    </div>
  </div>;
  return <main className="p-6 text-center"><p role="alert">We couldn’t verify your account type. Sign in again or contact Melromin support.</p></main>;
}
