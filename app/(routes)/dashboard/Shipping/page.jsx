'use client';

import { Suspense, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ClipboardList, Plus, Route } from 'lucide-react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/config/firebaseConfig';
import globalapi from '@/app/_utils/globalapi';
import { supplierRoutes as routes } from '../_components/workspaceRoutes';
import Shippingform from './_components/Shippingform';
import ShippingHistory from './_components/ShippingHistory';
import Forwarderslist from './_components/Forwarderslist';
import styles from './supplierEnquiries.module.css';

function Shipping({ tab, enquiryId, matching }) {
  const [user] = useAuthState(auth);
  const router = useRouter();
  const busy = useRef(false);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(null);
  const [error, setError] = useState('');

  async function addEnquiry(formData) {
    if (busy.current || !user?.uid) return false;
    busy.current = true;
    setLoading(true);
    setError('');
    try {
      const saved = await globalapi.addData(formData, user);
      setSubmitted({ id:saved.id, payload:formData });
      window.scrollTo({ top: 0, behavior: 'instant' });
      return true;
    } catch {
      setError('Your enquiry couldn’t be saved. Your entries are still here. Please try again.');
      return false;
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  function startNew() {
    if (busy.current) return;
    setSubmitted(null);
    setError('');
  }

  return <div className={styles.workspace}>
    <header className={styles.pageHead}>
      <div className={styles.eyebrow}><span /><span>Supplier workspace</span></div>
      <h1>Freight enquiries</h1>
      <p>Create an enquiry, find forwarders and review your submitted requests.</p>
    </header>

    <nav className={styles.tabs} aria-label="Freight enquiry sections">
      <Link href={routes.enquiries} aria-current={tab === 'form' ? 'page' : undefined}
        onClick={tab === 'form' && submitted ? startNew : undefined}>
        <Plus size={17} aria-hidden="true" /> New enquiry
      </Link>
      <Link href={routes.history} aria-current={tab === 'history' ? 'page' : undefined}>
        <ClipboardList size={17} aria-hidden="true" /> Enquiry history
      </Link>
    </nav>

    {tab === 'history' ? <ShippingHistory uid={user?.uid} initialEnquiryId={enquiryId} matching={matching} /> :
      submitted ? <Forwarderslist key={submitted.id} enquiryId={submitted.id} selectedCountry={submitted.payload.destination} inquiery={submitted.payload}
        transportation={submitted.payload.transportation} onViewHistory={() => router.push(routes.history)} onStartNew={startNew} /> :
        <Shippingform onAdd={addEnquiry} loading={loading} error={error} />}
  </div>;
}

function ShippingEntry() {
  const params = useSearchParams();
  const tab = params.get('view') === 'history' ? 'history' : 'form';
  const id = params.get('enquiryId');
  const enquiryId = tab === 'history' && /^[A-Za-z0-9_-]{1,128}$/.test(id || '') ? id : null;
  const matching = Boolean(enquiryId && params.get('matching') === '1');
  return <Shipping key={tab + ':' + (enquiryId || '')} tab={tab} enquiryId={enquiryId} matching={matching} />;
}

export default function ShippingPage() {
  return <Suspense fallback={<p role="status" className={styles.statusFallback}><Route size={18} aria-hidden="true" />Loading freight enquiries…</p>}>
    <ShippingEntry />
  </Suspense>;
}
