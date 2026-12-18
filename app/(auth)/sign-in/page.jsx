'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthState } from 'react-firebase-hooks/auth';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { collection, doc, getDocsFromServer, limit, query, setDoc, where } from 'firebase/firestore';
import { auth, db } from '@/config/firebaseConfig';
import AuthFrame from '../_components/AuthFrame';
import { Field, Notice, Submit, validEmail } from '../_components/AuthFields';
import styles from '../_components/auth.module.css';

export default function SignIn() {
  const router = useRouter();
  const [user] = useAuthState(auth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [routeFailure, setRouteFailure] = useState('');
  const [resumeAccount, setResumeAccount] = useState(null);
  const [resuming, setResuming] = useState('');
  const emailInvalid = touched.email && !validEmail(email);
  const passwordEmpty = touched.password && !password;

  useEffect(() => {
    let active = true;
    if (!user) return;
    (async () => {
      try {
        const docs = await getDocsFromServer(query(collection(db, 'users'), where('userId', '==', user.uid)));
        if (!active) return;
        setResumeAccount(null);
        setRouteFailure('');
        const roles = new Set(docs.docs.map(item => item.data().role));
        if (roles.size === 1 && roles.has('Supplier')) {
          const canonical = docs.docs.find(record => record.id === user.uid);
          if (docs.size === 1 && canonical?.data().supplierCompanySetup === 'pending') {
            // An older company can have a random document ID even when the
            // account role is canonical. Its saved profile outranks setup.
            const company = await getDocsFromServer(query(collection(db, 'Suppliers'), where('userId', '==', user.uid), limit(1)));
            if (!active || auth.currentUser?.uid !== user.uid) return;
            router.replace(company.empty ? '/Welcome' : '/dashboard/profile');
          } else {
            router.replace('/dashboard/profile');
          }
        }
        else if (roles.size === 1 && roles.has('Forwarder')) {
          const canonical = docs.docs.find(record => record.id === user.uid);
          router.replace(canonical?.data().forwarderCompanySetup === 'pending' ? '/Welcome' : '/Forwarderdashboard/profile');
        }
        else if (docs.empty && user.email) {
          setRouteFailure('This account doesn’t have a company setup yet.');
          setResumeAccount(user.uid);
        }
        else setRouteFailure('We couldn’t verify your account type. Contact Melromin support for help.');
      } catch {
        if (active) {
          setResumeAccount(null);
          setRouteFailure('We couldn’t load your account profile. Refresh the page and try again.');
        }
      }
    })();
    return () => { active = false; };
  }, [user, router]);

  async function submit(event) {
    event.preventDefault();
    if (busy || (user && !routeFailure)) return;
    setTouched({ email: true, password: true });
    if (!validEmail(email) || !password) {
      event.currentTarget.elements[!validEmail(email) ? 'email' : 'password']?.focus();
      return;
    }
    setProblem('');
    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (error) {
      setProblem(error.code === 'auth/too-many-requests' ? 'Too many attempts. Wait a moment and try again.'
        : error.code === 'auth/network-request-failed' ? 'We couldn’t connect. Check your connection and try again.'
        : 'That email and password didn’t match. Try again or reset your password.');
    } finally {
      setBusy(false);
    }
  }

  async function resumeSetup(role) {
    if (resuming || !user?.email || resumeAccount !== user.uid) return;
    setResuming(role);
    setProblem('');
    const { uid, email } = user;
    try {
      // Rules allow this as a first create only, never as an overwrite.
      // Pre-cutover sign-ins without a verified role are blocked by private rollout markers.
      await setDoc(doc(db, 'users', uid), {
        userId:uid, role, email,
        ...(role === 'Supplier' ? {supplierCompanySetup:'pending'} : {forwarderCompanySetup:'pending'}),
      });
      if (auth.currentUser?.uid === uid) router.replace('/Welcome');
    } catch {
      setProblem(role === 'Forwarder'
        ? 'We couldn’t resume Forwarder setup. Contact Melromin support if you already registered or use a Supplier account.'
        : 'We couldn’t resume Supplier setup. Contact Melromin support if you already registered.');
    } finally {
      setResuming('');
    }
  }

  return <AuthFrame section="Account access" title="Welcome back." intro="Sign in to your Melromin freight workspace."
    footer={<>New to Melromin? <Link href="/sign-up">Create an account</Link></>}>
    <form className={styles.form} onSubmit={submit} noValidate>
      <Notice>{problem || routeFailure}</Notice>

      <Field id="email" label="Email address" type="email" autoComplete="username" inputMode="email" placeholder="you@company.com"
        required value={email} onChange={e => { setEmail(e.target.value); setProblem(''); }}
        onBlur={() => setTouched(v => ({...v, email:true}))} error={emailInvalid ? 'Enter a valid email address.' : ''} />
      <Field id="password" label="Password" password autoComplete="current-password" placeholder="Enter your password"
        required value={password} onChange={e => { setPassword(e.target.value); setProblem(''); }}
        onBlur={() => setTouched(v => ({...v, password:true}))} error={passwordEmpty ? 'Enter your password.' : ''}
        labelAction={<Link href="/forgot-password">Forgot password?</Link>} />
      <Submit busy={busy || Boolean(user && !routeFailure)} busyText={user ? 'Opening your workspace…' : 'Signing in…'}>Login</Submit>
    </form>
    {user && user.uid === resumeAccount && <div className={styles.form} aria-label="Resume company setup">
      {['Supplier', 'Forwarder'].map(role => <button className={styles.submit} type="button" key={role}
        onClick={() => resumeSetup(role)} disabled={Boolean(resuming)}>
        {resuming === role ? 'Resuming…' : 'Resume ' + role + ' setup'}
      </button>)}
    </div>}
  </AuthFrame>;
}
