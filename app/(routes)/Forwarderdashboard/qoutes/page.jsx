'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/config/firebaseConfig';
import { readOverviewSource } from '../_components/overviewData';
import { forwarderRoutes } from '../_components/workspaceRoutes';
import { EnquiryRecords, EnquiryState } from './_components/EnquiryParts';
import EnquiryDetail from './_components/Moreinfo';
import styles from './enquiries.module.css';

function Enquiries() {
  const [user] = useAuthState(auth);
  const uid = user?.uid;
  const enquiryId = useSearchParams().get('enquiryId');
  const [version,setVersion] = useState(0);
  const [result,setResult] = useState(null);

  useEffect(() => {
    if (!uid) return;
    let active = true;
    // Deep links and the list use the same existing owner-scoped Quotes query.
    readOverviewSource('enquiries',uid).then(
      rows => {if (active) setResult({uid,version,rows,failed:false});},
      () => {if (active) setResult({uid,version,rows:[],failed:true});}
    );
    return () => {active = false;};
  }, [uid,version]);

  const loaded = uid && result?.uid === uid && result?.version === version;
  const rows = loaded ? result.rows : [];
  const chosen = enquiryId ? rows.find(row => row.id === enquiryId && row.data.forwarderId === uid) : null;

  if (chosen) return <EnquiryDetail key={chosen.id} quote={{...chosen.data,id:chosen.id}} />;

  return <div className={styles.page}>
    <header className={styles.pageHead}>
      <div><p className={styles.kicker}><span /> Freight operations</p><h1>Enquiries</h1>
        <p className={styles.subtitle}>Review freight requests assigned to your company.</p></div>
      {loaded && !result.failed && rows.length > 0 && !enquiryId &&
        <span className={styles.total}>{rows.length} {rows.length === 1 ? 'enquiry' : 'enquiries'}</span>}
    </header>
    {!loaded ? <p className={styles.loading} role="status">{enquiryId ? 'Loading enquiry…' : 'Loading enquiries…'}</p>
      : result.failed ? <EnquiryState title="Couldn’t load enquiries" action="Try again" onAction={() => setVersion(n => n + 1)}>
        Check your connection and try again.</EnquiryState>
      : enquiryId ? <EnquiryState title="This enquiry is unavailable." action="Back to enquiries" href={forwarderRoutes.enquiries}>
        Return to your assigned enquiries.</EnquiryState>
      : rows.length ? <EnquiryRecords enquiries={rows.map(row => ({...row.data,id:row.id}))} />
      : <EnquiryState title="No enquiries yet" href={forwarderRoutes.overview} action="Back to Overview">
        Freight requests from suppliers will appear here once they’re assigned to your company.</EnquiryState>}
  </div>;
}

export default function EnquiriesPage() {
  return <Suspense fallback={<div className={styles.page}><p className={styles.loading} role="status">Loading enquiries…</p></div>}>
    <Enquiries />
  </Suspense>;
}
