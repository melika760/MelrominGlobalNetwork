'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuthState } from 'react-firebase-hooks/auth';
import { collection, query, where, getDocsFromServer } from 'firebase/firestore';
import { ArrowRight, Building2, LockKeyhole, Mail, Phone, Plane, Ship, TrainFront, Truck, Waypoints } from 'lucide-react';
import { auth, db } from '@/config/firebaseConfig';
import { supplierCompanyUpdateHref, companyUpdateLabel } from '@/app/_utils/companyUpdateRequest';
import styles from './companyProfile.module.css';

const freightModes = {
  'air freight': ['Air Freight', Plane],
  'sea freight': ['Sea Freight', Ship],
  'rail freight': ['Rail Freight', TrainFront],
  'road freight': ['Road Freight', Truck],
  'overland freight': ['Road Freight', Truck],
};

function fieldValue(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return typeof value === 'string' && value.trim() ? value : null;
}

function FieldSection({ title, icon: Icon, fields }) {
  return <section className={styles.card} aria-label={title}>
    <div className={styles.cardHeading}><span><Icon size={19} aria-hidden="true" /></span><h2>{title}</h2></div>
    <dl>{fields.map(([label, raw]) => {
      const value = fieldValue(raw);
      return <div key={label}><dt>{label}</dt><dd data-empty={!value}>{value || 'Not provided'}</dd></div>;
    })}</dl>
  </section>;
}

function FreightPreferences({ raw }) {
  const entries = Array.isArray(raw) ? raw : [raw];
  const freight = new Map();
  for (const value of entries) {
    if (typeof value !== 'string' || !value.trim()) continue;
    const text = value.trim();
    const [label, icon] = Object.hasOwn(freightModes, text.toLowerCase())
      ? freightModes[text.toLowerCase()] : [text, Waypoints];
    freight.set(label, icon);
  }

  return <section className={styles.card} aria-label="Freight preferences">
    <div className={styles.cardHeading}><span><Waypoints size={19} aria-hidden="true" /></span><h2>Freight preferences</h2></div>
    {freight.size ? <ul className={styles.freightList}>
      {Array.from(freight, ([label, Icon]) => <li key={label}><Icon size={17} aria-hidden="true" />{label}</li>)}
    </ul> : <p className={styles.notProvided}>Not provided</p>}
  </section>;
}

export default function SupplierCompanyProfile() {
  const [user] = useAuthState(auth);
  const [result, setResult] = useState(null);
  const [request, retry] = useState(0);
  const uid = user?.uid;

  useEffect(() => {
    if (!uid) return;
    let active = true;
    // Read only this Supplier's records; some older complete profiles have non-UID document IDs.
    getDocsFromServer(query(collection(db, 'Suppliers'), where('userId', '==', uid))).then(snapshot => {
      if (!active) return;
      const first = snapshot.docs.find(record => record.id === uid) || snapshot.docs[0];
      setResult({ uid, request, profile: first?.data() ?? null, error: false });
    }, () => {
      if (active) setResult({ uid, request, profile: null, error: true });
    });
    return () => { active = false; };
  }, [uid, request]);

  const loaded = Boolean(uid && result?.uid === uid && result?.request === request);
  const company = loaded ? result.profile : null;
  const name = fieldValue(company?.name);

  return <div className={styles.page}>
    <header className={styles.head}>
      <p className={styles.eyebrow}><span /> Supplier workspace</p>
      <h1>Company profile</h1>
      {name && <p className={styles.company}>{name}</p>}
    </header>

    {company && <>
      <section className={styles.policy} aria-label="Company information policy">
        <span className={styles.lock}><LockKeyhole size={21} aria-hidden="true" /></span>
        <div className={styles.policyCopy}>
          <h2>Company information is read-only</h2>
          <p>The Melromin team reviews changes to your company details. Only authorised administrators can approve and update them.</p>
        </div>
        <a href={supplierCompanyUpdateHref} className={styles.request}>
          <Mail size={17} aria-hidden="true" />{companyUpdateLabel}
        </a>
      </section>
      <div className={styles.sections}>
        <div className={styles.details}>
          <FieldSection title="Company information" icon={Building2} fields={[
            ['Company name', company.name],
            ['Country', company.country],
            ['Company registration number', company.companyRegistrationNumber],
            ['Company address', company.Address],
          ]} />
        </div>
        <div className={styles.aside}>
          <FieldSection title="Contact details" icon={Phone} fields={[
            ['Company phone', company.Phone],
            ['Mobile number', company.Mobile],
          ]} />
          <FreightPreferences raw={company.transportationtype} />
        </div>
      </div>
    </>}

    {!loaded && <p className={styles.status} role="status">Loading company profile…</p>}
    {loaded && result.error && <div className={styles.status}>
      <p role="alert">We couldn’t load your company profile. Try again to refresh your information.</p>
      <button type="button" className={styles.retry} onClick={() => retry(index => index + 1)}>Try again</button>
    </div>}
    {loaded && !result.error && !company && <div className={styles.status}>
      <h2>No company profile found</h2>
      <p>Check whether this account can complete company setup.</p>
      <Link className={styles.retry} href="/Welcome">Check company setup <ArrowRight size={16} aria-hidden="true" /></Link>
    </div>}
  </div>;
}
