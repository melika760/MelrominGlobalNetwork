'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, CalendarDays, ClipboardList, Inbox, Plus, TriangleAlert } from 'lucide-react';
import { collection, getDocsFromServer, query, where } from 'firebase/firestore';
import { db } from '@/config/firebaseConfig';
import { supplierRoutes as routes, supplierEnquiryHref } from '../../_components/workspaceRoutes';
import { deliveryTime, modePresentation, requestedDelivery, shown } from './shipDisplay';
import CheckData from './CheckData';
import Forwarderslist from './Forwarderslist';
import { enquiryPayloadFromStored, hasMatchingCriteria } from './savedEnquiry';
import styles from '../supplierEnquiries.module.css';

function Cargo({ row }) {
  const weight = shown(row.GrossWeight, '');
  return <div className={styles.cargo}><strong>{shown(row.Commodity, 'Untitled enquiry')}</strong>
    {weight && <small>Gross weight: {weight}</small>}
  </div>;
}

function Route({ row }) {
  return <span className={styles.inlineRoute}>
    <span>{shown(row.origin, 'Origin not recorded')}</span>
    <ArrowRight size={14} aria-hidden="true" /><span className="sr-only">to</span>
    <span>{shown(row.destination, 'Destination not recorded')}</span>
  </span>;
}

function Mode({ row }) {
  const [name, Icon] = modePresentation(row.transportation);
  return <span className={styles.mode}><Icon size={15} aria-hidden="true" />{name}</span>;
}

function View({ row }) {
  return <Link className={styles.rowLink} href={supplierEnquiryHref(row.id)} aria-label={'View enquiry: ' + shown(row.Commodity, 'Untitled enquiry')}>
    View details <ArrowRight size={15} aria-hidden="true" />
  </Link>;
}

export default function ShippingHistory({ uid, initialEnquiryId = null, matching = false }) {
  const [snapshot, setSnapshot] = useState(null);
  const [version, setVersion] = useState(0);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!uid) return;
    let current = true;
    const ownerQuery = query(collection(db, 'ShippingData'), where('userId', '==', uid));
    getDocsFromServer(ownerQuery).then(
      result => {
        if (!current) return;
        const rows = result.docs.map(item => ({ ...item.data(), id: item.id })).sort((a, b) =>
          (deliveryTime(b.date) ?? Number.NEGATIVE_INFINITY) - (deliveryTime(a.date) ?? Number.NEGATIVE_INFINITY) ||
          shown(a.Commodity, '').localeCompare(shown(b.Commodity, '')) || a.id.localeCompare(b.id));
        setSnapshot({ uid, version, rows });
      },
      () => { if (current) setSnapshot({ uid, version, rows: null }); },
    );
    return () => { current = false; };
  }, [uid, version]);

  const current = uid && snapshot?.uid === uid && snapshot?.version === version ? snapshot : null;
  if (!current) return <div className={styles.surface}><p className={styles.message} role="status">Loading enquiry history…</p></div>;
  if (!current.rows) return <section className={styles.surface}>
    <div className={styles.empty}>
      <span className={styles.emptyIcon}><TriangleAlert size={24} aria-hidden="true" /></span>
      <h2>Enquiries couldn’t load</h2><p>Check your connection and try again.</p>
      <button type="button" className={styles.secondary} onClick={() => setVersion(n => n + 1)}>Try again</button>
    </div>
  </section>;

  const rows = current.rows;
  // URL IDs are resolved only against the same owner-scoped list. Never issue an unscoped detail read.
  const enquiry = initialEnquiryId ? rows.find(row => row.id === initialEnquiryId) : null;
  if (enquiry && matching && hasMatchingCriteria(enquiry)) {
    const payload = enquiryPayloadFromStored(enquiry);
    return <div>
      <Link className={styles.backLink} href={supplierEnquiryHref(enquiry.id)}>
        <ArrowLeft size={17} aria-hidden="true" /> Back to enquiry
      </Link>
      <Forwarderslist key={enquiry.id} enquiryId={enquiry.id} selectedCountry={payload.destination}
        transportation={payload.transportation} inquiery={payload} />
    </div>;
  }
  if (enquiry) return <CheckData key={enquiry.id} enquiry={enquiry} uid={uid} feedback={feedback}
    onSaved={() => { setFeedback('Enquiry updated.'); setVersion(n => n + 1); }} />;

  return <section className={styles.surface} aria-labelledby="supplier-history-title">
    <header className={styles.surfaceHead}>
      <span className={styles.surfaceIcon}><ClipboardList size={21} aria-hidden="true" /></span>
      <div><h2 id="supplier-history-title">Submitted enquiries</h2>
        <p>{rows.length ? rows.length + (rows.length === 1 ? ' enquiry' : ' enquiries') : 'Your saved freight requests'}</p></div>
    </header>
    {initialEnquiryId && <p className={styles.notice} role="status">This enquiry is not available.</p>}
    {!rows.length ? <div className={styles.empty}>
      <span className={styles.emptyIcon}><Inbox size={25} aria-hidden="true" /></span>
      <h3>No enquiries yet</h3><p>Create a freight enquiry to start collecting your shipment requests in one place.</p>
      <Link className={styles.primary} href={routes.enquiries}><Plus size={17} aria-hidden="true" /> New enquiry</Link>
    </div> : <>
      <table className={styles.historyTable}>
        <caption className="sr-only">Submitted freight enquiries, ordered by requested delivery date</caption>
        <thead><tr><th scope="col">Cargo</th><th scope="col">Route</th><th scope="col">Transport</th>
          <th scope="col">Requested delivery</th><th scope="col"><span className="sr-only">Action</span></th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.id}>
          <th scope="row"><Cargo row={row} /></th><td><Route row={row} /></td><td><Mode row={row} /></td>
          <td className={styles.date}>{requestedDelivery(row.date)}</td><td><View row={row} /></td>
        </tr>)}</tbody>
      </table>
      <ul className={styles.historyCards}>{rows.map(row => <li key={row.id} className={styles.historyCard}>
        <div className={styles.cardTop}><Cargo row={row} /><Mode row={row} /></div>
        <Route row={row} />
        <div className={styles.cardBottom}><span className={styles.cardDate}><CalendarDays size={15} aria-hidden="true" />
          <span>Requested delivery <strong>{requestedDelivery(row.date)}</strong></span>
        </span><View row={row} /></div>
      </li>)}</ul>
    </>}
  </section>;
}
