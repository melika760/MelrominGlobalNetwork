'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Building2, Check, ChevronDown, CircleAlert, LoaderCircle, MapPin, Send, Ship } from 'lucide-react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/config/firebaseConfig';
import globalapi from '@/app/_utils/globalapi';
import styles from './forwarderMatches.module.css';

const modeLabels = {
  Air: 'Air Freight',
  Sea: 'Sea Freight',
  Rail: 'Rail Freight',
  Overland: 'Road Freight',
  'Overland Freight': 'Road Freight',
};

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function modeLabel(value) {
  const label = clean(value);
  return modeLabels[label] || label;
}

function ResultsState({ icon: Icon, title, description, busy, action }) {
  return <div className={styles.state} role={busy ? 'status' : undefined} aria-busy={busy || undefined}>
    <Icon className={busy ? styles.spinner : undefined} size={23} aria-hidden="true" />
    <div><h3>{title}</h3><p>{description}</p></div>
    {action}
  </div>;
}

function MatchCard({ carrier, selected, shared, sharing, unlinked, onSelect }) {
  const name = clean(carrier.name) || 'Unnamed forwarder';
  const location = clean(carrier.country);
  const description = clean(carrier.description);
  const experience = typeof carrier.Experience === 'number' && Number.isFinite(carrier.Experience)
    ? String(carrier.Experience) : clean(carrier.Experience);
  const modes = Array.isArray(carrier.transportationtype) ? [...new Set(carrier.transportationtype.map(modeLabel).filter(Boolean))] : [];
  const available = Boolean(clean(carrier.userId) && clean(carrier.name));

  return <li className={styles.card} data-selected={selected}>
    <div className={styles.cardHead}>
      <div className={styles.companyIcon}><Building2 size={21} aria-hidden="true" /></div>
      <div className={styles.company}>
        <h3>{name}</h3>
        {location && <p><MapPin size={14} aria-hidden="true" />{location}</p>}
      </div>
      {shared ? <span className={styles.shared}><Check size={15} aria-hidden="true" /> Shared</span>
        : available ? <label className={styles.select}>
          <input type="checkbox" checked={selected} disabled={sharing} onChange={onSelect} aria-label={'Select ' + name} />
          <span>{selected ? 'Selected' : 'Select'}</span>
        </label> : <span className={styles.unavailable}>Sharing unavailable</span>}
    </div>
    {modes.length > 0 && <ul className={styles.tags} aria-label={'Services listed by ' + name}>
      {modes.map(mode => <li key={mode}>{mode}</li>)}
    </ul>}
    {unlinked && !shared && <p className={styles.historyNote}>Previously contacted. Older shares aren’t linked to this enquiry.</p>}
    {(description || experience) && <details className={styles.details}>
      <summary>Company details <ChevronDown size={16} aria-hidden="true" /></summary>
      {experience && <p><strong>Years of experience:</strong> {experience}</p>}
      {description && <p>{description}</p>}
    </details>}
  </li>;
}

export default function Forwarderslist(props) {
  const [user, authLoading] = useAuthState(auth);
  const key = JSON.stringify([user?.uid, props.enquiryId]);
  return <MatchingWorkspace key={key} {...props} user={user} authLoading={authLoading} />;
}

function MatchingWorkspace({ enquiryId, selectedCountry, inquiery, transportation, onViewHistory, onStartNew, user, authLoading }) {
  const [result, setResult] = useState(null);
  const [retry, setRetry] = useState(0);
  const [selection, setSelection] = useState(() => new Set());
  const [shared, setShared] = useState(() => new Set());
  const [sharing, setSharing] = useState(false);
  const [notice, setNotice] = useState(null);
  const sending = useRef(false);
  const title = useRef(null);
  const uid = user?.uid;
  const requestKey = JSON.stringify([uid, enquiryId, selectedCountry, transportation, retry]);
  const loaded = result?.key === requestKey;
  const carriers = loaded ? result.carriers : [];
  const allShared = new Set([...(loaded ? result.serverShared : []), ...shared]);
  const selectedCarriers = carriers.filter(carrier => selection.has(carrier.userId) && !allShared.has(carrier.userId));

  useEffect(() => { title.current?.focus({ preventScroll: true }); }, []);

  useEffect(() => {
    if (!uid || !enquiryId) return;
    let active = true;
    async function load() {
      try {
        const items = await globalapi.getForwardersByCountry(selectedCountry, transportation);
        // Group duplicate projections by recipient to keep one share per forwarder.
        const seen = new Set();
        const carriers = items.filter(carrier => {
          const key = carrier.userId || carrier.id;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        const { shared: serverShared, unlinkedRecipients } = carriers.length
          ? await globalapi.getSharedRecipientsForEnquiry(enquiryId, uid, carriers)
          : { shared: [], unlinkedRecipients: [] };
        if (active) setResult({ key: requestKey, carriers, serverShared, unlinkedRecipients, error: false });
      } catch {
        if (active) setResult({ key: requestKey, carriers: [], serverShared: [], unlinkedRecipients: [], error: true });
      }
    }
    load();
    return () => { active = false; };
  }, [uid, enquiryId, selectedCountry, transportation, requestKey]);

  function toggle(id) {
    if (sending.current) return;
    setSelection(current => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setNotice(null);
  }

  async function share() {
    if (sending.current || !enquiryId || !uid || auth.currentUser?.uid !== uid || !selectedCarriers.length) return;
    sending.current = true;
    setSharing(true);
    setNotice(null);
    const accepted = [];
    let sent = 0;
    let already = 0;
    let failed = 0;
    try {
      // Preserve existing independent quote + access batches, one recipient at a time.
      for (const carrier of selectedCarriers) {
        if (auth.currentUser?.uid !== uid) break;
        try {
          const outcome = await globalapi.sendDatastofrwd(carrier, user, inquiery, enquiryId);
          if (outcome === 'shared' || outcome === 'already-shared') {
            accepted.push(carrier.userId);
            if (outcome === 'shared') sent += 1;
            else already += 1;
          } else failed += 1;
        } catch {
          failed += 1;
        }
      }
      setShared(current => new Set([...current, ...accepted]));
      setSelection(current => new Set([...current].filter(id => !accepted.includes(id))));
      const success = sent ? 'Enquiry shared with ' + sent + ' ' + (sent === 1 ? 'forwarder.' : 'forwarders.') : '';
      const previous = already ? (already === 1 ? '1 forwarder already had this enquiry.' : already + ' forwarders already had this enquiry.') : '';
      const error = failed ? (failed === 1 ? '1 forwarder could not receive the enquiry.' : failed + ' forwarders could not receive the enquiry.') + ' Try sharing again.' : '';
      if (success || previous || error) setNotice({ success, previous, error });
    } finally {
      sending.current = false;
      setSharing(false);
    }
  }

  const freight = (Array.isArray(transportation) ? transportation : [transportation]).map(modeLabel).filter(Boolean);
  const destination = clean(selectedCountry);
  const historyAction = onViewHistory ? <button type="button" className={styles.secondary} onClick={onViewHistory}>
    Enquiry history <ArrowUpRight size={16} aria-hidden="true" />
  </button> : <Link className={styles.secondary} href="/dashboard/Shipping?view=history">
    Enquiry history <ArrowUpRight size={16} aria-hidden="true" />
  </Link>;

  return <section className={styles.panel} aria-labelledby="supplier-matches-title">
    <header className={styles.header}>
      <div>
        <p className={styles.eyebrow}><Ship size={16} aria-hidden="true" /> Forwarder matching</p>
        <h2 id="supplier-matches-title" tabIndex={-1} ref={title}>Choose forwarders</h2>
        <p>Share this enquiry with forwarders listed for its destination and transport mode.</p>
        {(destination || freight.length > 0) && <div className={styles.route} aria-label="Matching criteria">
          {destination && <span><MapPin size={15} aria-hidden="true" />{destination}</span>}
          {freight.length > 0 && <span><Ship size={15} aria-hidden="true" />{freight.join(', ')}</span>}
        </div>}
      </div>
      {historyAction}
    </header>
    <div className={styles.body}>
      {authLoading || (uid && enquiryId && !loaded) ? <ResultsState icon={LoaderCircle} title="Finding forwarders" description="Checking the directory for this route." busy />
        : !uid ? <ResultsState icon={CircleAlert} title="Sign in to view matches" description="You need a Supplier account to view the directory." />
        : !enquiryId ? <ResultsState icon={CircleAlert} title="Save this enquiry before sharing" description="Open a saved enquiry to find forwarders and manage sharing." />
        : result?.error ? <ResultsState icon={CircleAlert} title="Could not load forwarders" description="Your enquiry is saved. Try loading matches and sharing history again."
          action={<button type="button" className={styles.secondary} onClick={() => setRetry(n => n + 1)}>Try again</button>} />
        : !carriers.length ? <ResultsState icon={Building2} title="No matching forwarders" description="Your enquiry is saved. The directory has no matching entries for this destination and mode."
          action={onStartNew && <button type="button" className={styles.secondary} onClick={onStartNew}>Create another enquiry</button>} />
        : <>
          <div className={styles.resultHead}>
            <h3>Directory matches</h3>
            <span>{carriers.length} {carriers.length === 1 ? 'forwarder' : 'forwarders'}</span>
          </div>
          <ul className={styles.grid}>
            {carriers.map(carrier => <MatchCard key={carrier.id} carrier={carrier}
              selected={selection.has(carrier.userId)} shared={allShared.has(carrier.userId)} sharing={sharing}
              unlinked={result.unlinkedRecipients.includes(carrier.userId)}
              onSelect={() => toggle(carrier.userId)} />)}
          </ul>
          <div className={styles.sharing}>
            <div>
              <strong>{allShared.size > 0 ? allShared.size + ' already shared' : 'Share your enquiry'}</strong>
              <p>{selectedCarriers.length ? selectedCarriers.length + ' selected' : 'Select one or more forwarders above.'}</p>
            </div>
            <button className={styles.primary} type="button" onClick={share} disabled={sharing || !selectedCarriers.length}>
              {sharing ? <LoaderCircle size={17} className={styles.spinner} aria-hidden="true" /> : <Send size={17} aria-hidden="true" />}
              {sharing ? 'Sharing enquiry…' : selectedCarriers.length
                ? 'Share with ' + selectedCarriers.length + ' ' + (selectedCarriers.length === 1 ? 'forwarder' : 'forwarders') : 'Share enquiry'}
            </button>
          </div>
          <div aria-live="polite" aria-atomic="true">
            {notice && <div className={styles.notice} data-error={Boolean(notice.error)}>
              {notice.success && <p>{notice.success}</p>}
              {notice.previous && <p>{notice.previous}</p>}
              {notice.error && <p>{notice.error}</p>}
            </div>}
          </div>
        </>}
    </div>
  </section>;
}
