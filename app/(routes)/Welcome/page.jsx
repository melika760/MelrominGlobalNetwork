'use client';

import { useEffect, useState } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { auth, db } from '@/config/firebaseConfig';
import SuppliersForm from './_Forms/SuppliersForm';
import ForwardersForm from './_Forms/ForwardersForm';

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
        const records = await getDocs(query(collection(db, 'users'), where('userId', '==', user.uid)));
        const roles = new Set(records.docs.map(item => item.data().role));
        if (active) setAccount({ uid:user.uid, role:roles.size === 1 ? [...roles][0] : null });
      } catch {
        if (active) setAccount({ uid:user.uid, role:null });
      }
    }
    readRole();
    return () => { active = false; };
  }, [user, loading, authError, router]);

  if (authError) return <main className="p-6 text-center"><p role="alert">We couldn’t verify your sign-in. Reload this page to try again.</p></main>;
  if (!user || account?.uid !== user.uid) return <main className="p-6 text-center"><p role="status">Loading profile setup…</p></main>;
  if (account.role === 'Forwarder') return <ForwardersForm />;
  if (account.role === 'Supplier') return <div className="flex items-baseline justify-center my-20">
    <div className="flex flex-col items-center p-20 bg-slate-100 border border-gray-200 rounded-md m-4 shadow-lg">
      <h2 className="font-bold text-3xl">Welcome!</h2>
      <h2 className="text-gray-500 mt-5">Let&apos;s Create Your Profile together</h2>
      <SuppliersForm />
    </div>
  </div>;
  return <main className="p-6 text-center"><p role="alert">We couldn’t verify your account type. Sign in again or contact Melromin support.</p></main>;
}
