'use client';

import Link from 'next/link';
import { useContext, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Box, Ship, X } from 'lucide-react';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/config/firebaseConfig';
import { UpdateContex } from '@/app/Store/UpdateContex';
import AuthFrame from '../_components/AuthFrame';
import { Field, Notice, Submit, passwordError, validEmail } from '../_components/AuthFields';
import SignupPolicy from '../_components/SignupPolicy';
import styles from '../_components/auth.module.css';

const roles = [
  { role: 'Supplier', description: 'I ship goods', Icon: Box },
  { role: 'Forwarder', description: 'I move freight', Icon: Ship },
];

export default function SignUp() {
  const router = useRouter();
  const { setrole } = useContext(UpdateContex);
  const terms = useRef(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('');
  const [consent, setConsent] = useState(false);
  const [touched, setTouched] = useState({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [pendingProfile, setPendingProfile] = useState(null);
  const emailInvalid = touched.email && !validEmail(email);
  const passwordProblem = passwordError(password);
  const roleInvalid = touched.submit && !role;
  const consentInvalid = touched.submit && !consent;

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setTouched({ email: true, password: true, submit: true });
    if (!validEmail(email) || passwordProblem || !role || !consent) {
      const field = !role ? 'supplier-role' : !validEmail(email) ? 'email' : passwordProblem ? 'password' : 'Option1';
      event.currentTarget.elements[field]?.focus();
      return;
    }
    setProblem('');
    setBusy(true);
    let account = pendingProfile;
    try {
      if (!account) {
        const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
        account = { uid:user.uid, email:user.email, role };
        setPendingProfile(account);
      }
      if (auth.currentUser?.uid !== account.uid) throw new Error('Registration session changed.');
      await setDoc(doc(db, 'users', account.uid), {
        role: account.role, email: account.email, userId: account.uid,
        ...(account.role === 'Forwarder' ? {forwarderCompanySetup:'pending'} : {supplierCompanySetup:'pending'}),
      });
      setrole(account.role);
      router.replace('/Welcome');
    } catch (error) {
      setProblem(account ? 'Your account was created, but we couldn’t finish your profile. Try again.'
        : error.code === 'auth/email-already-in-use' ? 'An account already uses this email. Sign in or reset your password.'
        : error.code === 'auth/network-request-failed' ? 'We couldn’t connect. Check your connection and try again.'
        : error.code === 'auth/weak-password' ? 'Choose a stronger password and try again.'
        : 'We couldn’t create your account. Please try again.');
      setBusy(false);
    }
  }

  return <AuthFrame section="Join Melromin" title="Create an account." intro="Choose how you work in freight to get started."
    footer={<>Already have an account? <Link href="/sign-in">Sign in</Link></>}>
    <form className={styles.form} onSubmit={submit} noValidate>
      <Notice>{problem}</Notice>
      <fieldset className={styles.roles} aria-describedby={roleInvalid ? 'signup-role-error' : undefined} disabled={busy || Boolean(pendingProfile)}>
        <legend>Account type</legend>
        <div className={styles.roleGrid}>
          {roles.map(({ role: value, description, Icon }) => <label className={styles.role} key={value}>
            <Icon size={19} aria-hidden="true" />
            <span><strong>{value}</strong><small id={'role-detail-' + value}>{description}</small></span>
            <input type="radio" id={value.toLowerCase() + '-role'} name="account-type" value={value} aria-label={value}
              aria-describedby={'role-detail-' + value} required checked={role === value} onChange={() => setRole(value)} />
          </label>)}
        </div>
        {roleInvalid ? <p className={styles.fieldError} id="signup-role-error" role="alert">Choose Supplier or Forwarder.</p> : null}
      </fieldset>
      <Field id="email" label="Email address" type="email" autoComplete="email" inputMode="email" placeholder="you@company.com" required
        value={email} onChange={e => {setEmail(e.target.value);setProblem('');}} onBlur={() => setTouched(v => ({...v,email:true}))}
        readOnly={Boolean(pendingProfile)} error={emailInvalid ? 'Enter a valid email address.' : ''} />
      <Field id="password" label="Password" password autoComplete="new-password" placeholder="Create a password" required
        value={password} onChange={e => {setPassword(e.target.value);setProblem('');}} onBlur={() => setTouched(v => ({...v,password:true}))}
        readOnly={Boolean(pendingProfile)}
        hint={!(touched.password && passwordProblem) ? '7+ characters, one uppercase letter and one special character.' : undefined}
        error={touched.password ? passwordProblem : ''} />
      <div>
        <div className={styles.consent}>
          <label htmlFor="Option1"><input id="Option1" name="consent" type="checkbox" required checked={consent}
            aria-invalid={consentInvalid || undefined} aria-describedby={consentInvalid ? 'signup-consent-error' : undefined}
            onChange={e => setConsent(e.target.checked)} /> I accept the terms and conditions</label>
          <button type="button" className={styles.policyLink} onClick={() => terms.current?.showModal()}>Read the policy</button>
        </div>
        {consentInvalid ? <p className={styles.fieldError} id="signup-consent-error" role="alert">Accept the terms to continue.</p> : null}
      </div>
      <Submit busy={busy} busyText="Creating your account…">{problem && pendingProfile ? 'Retry account setup' : 'Create an account'}</Submit>
    </form>
    <dialog className={styles.policy} ref={terms} aria-labelledby="signup-policy-title">
      <header className={styles.policyHeader}>
        <h2 id="signup-policy-title">Melromin Global Network GDPR Policy</h2>
        <button type="button" aria-label="Close policy" onClick={() => terms.current?.close()}><X size={20} aria-hidden="true" /></button>
      </header>
      <div className={styles.policyBody}><SignupPolicy /></div>
    </dialog>
  </AuthFrame>;
}
