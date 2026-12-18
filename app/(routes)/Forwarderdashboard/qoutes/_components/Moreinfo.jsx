'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Box, CalendarDays, ClipboardList, MapPin, MessageSquare } from 'lucide-react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { collection, doc, query, where, getDocs, runTransaction, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '@/config/firebaseConfig';
import { forwarderRoutes } from '../../_components/workspaceRoutes';
import { DetailGroup, Mode, enquiryFields, fieldText } from './EnquiryParts';
import styles from '../enquiries.module.css';

export default function EnquiryDetail({ quote }) {
  const router = useRouter();
  const [user] = useAuthState(auth);
  const [opening,setOpening] = useState(false);
  const [issue,setIssue] = useState('');
  const openingRef = useRef(false);
  const f = enquiryFields(quote);
  const notes = fieldText(quote.Note,'');

  async function openConversation() {
    if (openingRef.current || !user || !quote.id || quote.forwarderId !== user.uid) return;
    openingRef.current = true;
    setOpening(true);
    setIssue('');
    try {
      // Preserve the existing rule-checked transaction and existing conversation reuse.
      const sortedUsers = [quote.SupplierId, quote.forwarderId].sort();
      const known = await getDocs(query(collection(db,'chatrooms'),where('users','array-contains',user.uid)));
      const existing = known.docs.find(item => {
        const data = item.data();
        return data.quoteId === quote.id && data.users?.length === sortedUsers.length &&
          sortedUsers.every(uid => data.users.includes(uid));
      });
      const room = doc(db,'chatrooms',quote.id);
      if (!existing) {
        await runTransaction(db, async transaction => {
          const snapshot = await transaction.get(room);
          if (snapshot.exists()) return;
          const access = await transaction.get(doc(db,'quoteAccess',quote.id));
          transaction.set(room,{
            quoteId:quote.id, users:sortedUsers,
            usersData:{Supplier:quote.SupplierId,userfwd:quote.forwarderId,Commodity:quote.Commodity,Status:'Active'},
            timestamp:serverTimestamp(),lastMessage:null,
          });
          if (access.exists()) {
            transaction.set(doc(db,'attachmentAccess',room.id),{supplierUid:quote.SupplierId,forwarderUid:quote.forwarderId});
          }
        });
      }
      router.replace(forwarderRoutes.messages+'?chatroomId='+encodeURIComponent(existing?.id ?? room.id));
    } catch {
      openingRef.current = false;
      setOpening(false);
      setIssue('Couldn’t open the conversation. Please try again.');
    }
  }

  return <div className={styles.page}>
    <Link href={forwarderRoutes.enquiries} className={styles.back}><ArrowLeft size={16} aria-hidden="true" />Back to enquiries</Link>
    <header className={styles.detailHead}>
      <div><p className={styles.kicker}><span /> Freight enquiry</p><h1>{f.cargo}</h1></div>
      <div className={styles.messageArea}>
        <button type="button" className={styles.primary} onClick={openConversation} disabled={!user || opening} aria-busy={opening}>
          <MessageSquare size={18} aria-hidden="true" />{opening ? 'Opening conversation…' : 'Message supplier'}
        </button>
        {issue && <p className={styles.error} role="alert">{issue}</p>}
      </div>
    </header>

    <section className={styles.journey} aria-label="Route and delivery">
      <dl className={styles.journeyPath}>
        <div><dt><MapPin size={15} aria-hidden="true" />Origin</dt><dd>{f.origin}</dd>
          <span className={styles.journeyArrow} aria-hidden="true"><ArrowRight size={20} /></span></div>
        <div><dt><MapPin size={15} aria-hidden="true" />Destination</dt><dd>{f.destination}</dd></div>
      </dl>
      <dl className={styles.journeyMeta}>
        <div><dt>Transport</dt><dd><Mode value={quote.transportation} /></dd></div>
        <div><dt><CalendarDays size={15} aria-hidden="true" />Delivery date</dt><dd>{f.date}</dd></div>
      </dl>
    </section>

    <div className={styles.detailGrid}>
      <DetailGroup title="Cargo specifications" icon={Box} items={[
        ['Dimensions',quote.Dimenssion],['Gross weight',quote.GrossWeight],
        ['Volume weight',quote.VolumeWeight],['HS code',quote.HS],
      ]} />
      <DetailGroup title="Handling requirements" icon={ClipboardList} items={[
        ['Temperature control',quote.Temprature],['Switch',quote.Switch],['Transit',quote.transit],['Special conditions',quote.Special],
      ]} />
    </div>
    {notes && <section className={styles.notes} aria-labelledby="supplier-notes">
      <h2 id="supplier-notes">Supplier notes</h2><p>{notes}</p>
    </section>}
  </div>;
}
