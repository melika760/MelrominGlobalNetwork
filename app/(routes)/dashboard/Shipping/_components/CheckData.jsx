'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Box, CalendarDays, Edit3, MapPin, Search, Truck } from 'lucide-react';
import { auth } from '@/config/firebaseConfig';
import globalapi from '@/app/_utils/globalapi';
import { supplierRoutes as routes, supplierEnquiryHref } from '../../_components/workspaceRoutes';
import { hasMatchingCriteria } from './savedEnquiry';
import Shippingform from './Shippingform';
import { modePresentation, requestedDelivery, shown } from './shipDisplay';
import styles from '../supplierEnquiries.module.css';

function Facts({ title, icon: Icon, fields }) {
  return <section className={styles.factCard}>
    <h3><Icon size={19} aria-hidden="true" />{title}</h3>
    <dl>{fields.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{shown(value)}</dd></div>)}</dl>
  </section>;
}

export default function CheckData({ enquiry, uid, onSaved, feedback }) {
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const [name, ModeIcon] = modePresentation(enquiry.transportation);
  const canMatch = hasMatchingCriteria(enquiry);

  async function save(formData) {
    if (busy.current) return false;
    const user = auth.currentUser;
    if (!user || user.uid !== uid || enquiry.userId !== uid) {
      setError('Your session changed. Sign in again before saving this enquiry.');
      return false;
    }
    busy.current = true;
    setLoading(true);
    setError('');
    try {
      const ok = await globalapi.UpdatingInquieries(formData, user, enquiry.id);
      if (ok) {
        setEditing(false);
        onSaved();
        window.scrollTo({ top: 0, behavior: 'instant' });
        return true;
      }
      setError('Your changes couldn’t be saved. Your entries are still here. Please try again.');
      return false;
    } finally {
      setLoading(false);
      busy.current = false;
    }
  }

  if (editing) return <div>
    <button className={styles.backLink} type="button" disabled={loading}
      onClick={() => { setEditing(false); setError(''); window.scrollTo({ top: 0, behavior: 'instant' }); }}>
      <ArrowLeft size={17} aria-hidden="true" /> Back to enquiry
    </button>
    <p className={styles.editNote}>Changes update this saved enquiry. Copies already shared with forwarders won’t change.</p>
    <Shippingform key={enquiry.id} mode="edit" initialValues={enquiry} onAdd={save} loading={loading} error={error} />
  </div>;

  return <div>
    <Link className={styles.backLink} href={routes.history}><ArrowLeft size={17} aria-hidden="true" /> Back to enquiry history</Link>
    {feedback && <p className={styles.success} role="status">{feedback}</p>}
    <article aria-label="Enquiry details">
      <header className={styles.detailHead}>
        <div><p className={styles.eyebrow}><span /><span>Enquiry details</span></p>
          <h2>{shown(enquiry.Commodity, 'Untitled enquiry')}</h2>
          <p className={styles.detailMode}><ModeIcon size={17} aria-hidden="true" />{name}</p>
        </div>
        <div className={styles.detailActions}>
          {canMatch && <Link className={styles.primary} href={supplierEnquiryHref(enquiry.id) + '&matching=1'}>
            <Search size={17} aria-hidden="true" /> Find forwarders
          </Link>}
          <button className={styles.secondary} type="button" onClick={() => { setEditing(true); window.scrollTo({ top: 0, behavior: 'instant' }); }}>
            <Edit3 size={17} aria-hidden="true" /> Edit enquiry
          </button>
        </div>
      </header>

      {!canMatch && <p className={styles.matchHint}>Add a destination and transport mode to this enquiry to find forwarders.</p>}
      <div className={styles.routePanel}>
        <div><span><MapPin size={17} aria-hidden="true" /> Origin</span><strong>{shown(enquiry.origin)}</strong></div>
        <div className={styles.routeConnector}><ArrowRight size={20} aria-hidden="true" /></div>
        <div><span><MapPin size={17} aria-hidden="true" /> Destination</span><strong>{shown(enquiry.destination)}</strong></div>
      </div>

      <div className={styles.facts}>
        <Facts title="Cargo specifications" icon={Box} fields={[
          ['Commodity', enquiry.Commodity], ['Gross weight', enquiry.GrossWeight],
          ['Volume weight', enquiry.VolumeWeight], ['Dimensions', enquiry.Dimenssion], ['HS code', enquiry.HsCode],
        ]} />
        <Facts title="Transport & delivery" icon={Truck} fields={[
          ['Freight mode', name], ['Requested delivery', requestedDelivery(enquiry.date)],
          ['Temperature control', enquiry.Temprature], ['Switch', enquiry.Switch], ['Transit', enquiry.transit],
        ]} />
      </div>
      <section className={styles.notes}>
        <h3><CalendarDays size={19} aria-hidden="true" /> Conditions and notes</h3>
        <dl>
          <div><dt>Special conditions</dt><dd>{shown(enquiry.Special)}</dd></div>
          <div><dt>Additional notes</dt><dd>{shown(enquiry.Note)}</dd></div>
        </dl>
      </section>
    </article>
  </div>;
}
