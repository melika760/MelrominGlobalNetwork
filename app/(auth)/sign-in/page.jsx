'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthState } from 'react-firebase-hooks/auth';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { collection, getDocs, query, where } from 'firebase/firestore';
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
  const emailInvalid = touched.email && !validEmail(email);
  const passwordEmpty = touched.password && !password;

  useEffect(() => {
    let active = true;
    if (!user) return;
    (async () => {
      try {
        const docs = await getDocs(query(collection(db, 'users'), where('userId', '==', user.uid)));
        if (!active) return;
        const roles = new Set(docs.docs.map(item => item.data().role));
        if (roles.size === 1 && roles.has('Supplier')) router.replace('/dashboard/profile');
        else if (roles.size === 1 && roles.has('Forwarder')) {
          const canonical = docs.docs.find(record => record.id === user.uid);
          router.replace(canonical?.data().forwarderCompanySetup === 'pending' ? '/Welcome' : '/Forwarderdashboard/profile');
        }
        else if (docs.empty) setRouteFailure('User data not found! Contact Melromin support to finish setting up your account.');
        else setRouteFailure('We couldn’t verify your account type. Contact Melromin support for help.');
      } catch {
        if (active) setRouteFailure('We couldn’t load your account profile. Refresh the page and try again.');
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
  </AuthFrame>;
}
