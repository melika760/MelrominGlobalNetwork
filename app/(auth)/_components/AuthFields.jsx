'use client';

import { useState } from 'react';
import { AlertCircle, ArrowRight, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import styles from './auth.module.css';

export const validEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

export function passwordError(value) {
  if (value.length < 7 || !/[A-Z]/.test(value) || !/[!@#$%^&*(),.?":{}|<>]/.test(value)) {
    return 'Use 7+ characters, one uppercase letter and one special character.';
  }
  return '';
}

export function Field({ id, label, error, hint, password, labelAction, ...props }) {
  const [shown, setShown] = useState(false);
  const describedBy = [error ? id + '-error' : '', hint ? id + '-hint' : ''].filter(Boolean).join(' ') || undefined;

  return <div className={styles.field}>
    <div className={styles.fieldTitle}>
      <label htmlFor={id}>{label}</label>
      {labelAction}
    </div>
    <div className={styles.inputWrap}>
      <input id={id} name={id} {...props} type={password ? (shown ? 'text' : 'password') : props.type}
        aria-invalid={error ? true : undefined} aria-describedby={describedBy}
        className={password ? styles.passwordInput : undefined} />
      {password ? <button type="button" className={styles.reveal} onClick={() => setShown(v => !v)}
        aria-label={shown ? 'Hide password' : 'Show password'} aria-controls={id}>
        {shown ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
      </button> : null}
    </div>
    {error ? <p className={styles.fieldError} id={id + '-error'} role="alert">{error}</p> : null}
    {hint ? <p className={styles.hint} id={id + '-hint'}>{hint}</p> : null}
  </div>;
}

export function Notice({ children }) {
  return children ? <p className={styles.notice} role="alert"><AlertCircle size={17} aria-hidden="true" /> {children}</p> : null;
}

export function Submit({ children, busy, busyText }) {
  return <button type="submit" className={styles.submit} disabled={busy} aria-busy={busy}>
    <span>{busy ? busyText : children}</span>
    {busy ? <LoaderCircle size={18} className={styles.spin} aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
  </button>;
}
