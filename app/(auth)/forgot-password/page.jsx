'use client';

import Link from 'next/link';
import { useState } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '@/config/firebaseConfig';
import AuthFrame from '../_components/AuthFrame';
import { Field, Notice, Submit, validEmail } from '../_components/AuthFields';
import styles from '../_components/auth.module.css';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setTouched(true);
    if (!validEmail(email)) {
      event.currentTarget.elements.email?.focus();
      return;
    }
    setBusy(true);
    setProblem('');
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setSent(true);
    } catch (error) {
      if (error.code === 'auth/user-not-found') setSent(true);
      else if (error.code === 'auth/too-many-requests') setProblem('Too many attempts. Wait a moment and try again.');
      else setProblem('We couldn’t request a reset link. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return <AuthFrame section="Account recovery" title="Reset your password." intro="Request a secure reset link for your Melromin account." backHref="/sign-in" backLabel="Back to login"
    footer={<Link href="/sign-in">Back to login</Link>}>
    {sent ? <div className={styles.result} role="status">
      <strong>Check your inbox.</strong>
      <p>If an account exists for this email, a password reset link is on its way. Check your spam folder if it doesn’t arrive.</p>
    </div> : <form className={styles.form} onSubmit={submit} noValidate>
      <Notice>{problem}</Notice>
      <Field id="email" label="Email address" type="email" autoComplete="email" inputMode="email" placeholder="you@company.com" required
        value={email} onChange={e => {setEmail(e.target.value);setProblem('');}} onBlur={() => setTouched(true)}
        error={touched && !validEmail(email) ? 'Enter a valid email address.' : ''} />
      <Submit busy={busy} busyText="Requesting a reset link…">Send reset link</Submit>
    </form>}
  </AuthFrame>;
}
