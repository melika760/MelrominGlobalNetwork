'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Activity, ArrowRight, FileCheck2, Inbox, MessageSquare, Plus, Route, Search } from 'lucide-react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/config/firebaseConfig';
import { ActionLink, Empty, Metric, Panel } from '@/app/_components/workspace/OverviewParts';
import styles from '@/app/_components/workspace/overview.module.css';
import design from './supplierOverview.module.css';
import { readSupplierSource, shapeSupplierOverview, supplierDate } from './_components/overviewData';
import { supplierRoutes as routes, supplierEnquiryHref, supplierChatHref } from './_components/workspaceRoutes';

const keys = ['profile', 'enquiries', 'chats', 'contracts'];
const metrics = [
  { key:'enquiries', name:'Freight enquiries', href:routes.history, icon:Inbox, tone:'blue', value:'enquiryCount' },
  { key:'chats', name:'Conversations', href:routes.messages, icon:MessageSquare, tone:'slate', value:'conversationCount' },
  { key:'contracts', name:'Active contracts', href:routes.contracts, icon:FileCheck2, tone:'teal', value:'activeCount' },
];

function RouteGraphic() {
  return <svg className={design.routeGraphic} viewBox="0 0 510 245" fill="none" aria-hidden="true">
    <g stroke="#85bbf0" opacity=".19">
      <path d="M0 55h510M0 108h510M0 161h510M0 214h510M74 0v245M135 0v245M196 0v245M257 0v245M318 0v245M379 0v245M440 0v245" />
      <circle cx="319" cy="112" r="123"/><circle cx="319" cy="112" r="95"/><circle cx="319" cy="112" r="61"/>
    </g>
    <path d="M99 206c79-12 104-98 183-100 56-1 68 29 118 23 35-4 53-32 78-66" stroke="#4b7cff" strokeWidth="1.7" strokeDasharray="5 5" />
    <path d="M111 176C192 180 208 42 307 55c58 7 51 77 111 82 32 3 64-10 92-35" stroke="#56dece" strokeWidth="1.7" />
    <path d="M169 185c64-6 78-50 136-47 35 2 45 24 82 32" stroke="#65a0fe" strokeWidth="1.2"/>
    <g fill="#66e5d6"><circle cx="111" cy="176" r="4"/><circle cx="307" cy="55" r="4"/><circle cx="418" cy="137" r="4"/></g>
    <g stroke="#66e5d6" opacity=".49"><circle cx="111" cy="176" r="9"/><circle cx="307" cy="55" r="9"/><circle cx="418" cy="137" r="9"/></g>
    <g fill="#82adff"><circle cx="282" cy="106" r="3"/><circle cx="387" cy="170" r="3"/><circle cx="478" cy="63" r="3"/></g>
  </svg>;
}

export default function SupplierOverview() {
  const [user] = useAuthState(auth);
  const uid = user?.uid;
  const [version, setVersion] = useState(0);
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!uid) return;
    let current = true;
    for (const key of keys) {
      const publish = result => {
        if (current) setData(previous => ({
          uid, version,
          sources: { ...(previous?.uid === uid && previous.version === version ? previous.sources : {}), [key]: result },
        }));
      };
      readSupplierSource(key, uid).then(
        rows => publish({ rows, failed: false }),
        () => publish({ rows: null, failed: true }),
      );
    }
    return () => { current = false; };
  }, [uid, version]);

  const sources = data?.uid === uid && data?.version === version ? data.sources : {};
  const overview = shapeSupplierOverview(Object.fromEntries(keys.map(key => [key, sources[key]?.rows])), uid);
  const activityLoading = !sources.chats || !sources.contracts;
  const activityFailed = sources.chats?.failed || sources.contracts?.failed;
  const failed = keys.some(key => sources[key]?.failed);

  return <div className={styles.overview}>
    <header className={design.hero}>
      <RouteGraphic />
      <div className={design.heroCopy}>
        <p className={design.eyebrow}><span /> Supplier workspace</p>
        <h1>Overview</h1>
        {overview.company && <p className={design.company}>{overview.company}</p>}
        <Link className={design.primary} href={routes.enquiries}><Plus size={18} aria-hidden="true" /> New freight enquiry</Link>
      </div>
    </header>

    <section className={styles.metrics} aria-label="Operational summary">
      {metrics.map(({key, value, ...item}) => <Metric key={key} {...item} value={overview[value]} loading={!sources[key]} failed={sources[key]?.failed} />)}
    </section>

    {failed && <div className={styles.warning} role="status">
      <p>Some workspace data couldn’t load.</p>
      <button type="button" onClick={() => setVersion(value => value + 1)}>Try again</button>
    </div>}

    <div className={styles.regions}>
      <Panel id="supplier-enquiries" title="Upcoming freight enquiries" href={routes.history} linkText="All enquiries">
        {!sources.enquiries ? <p className={styles.loading} role="status">Loading enquiries…</p>
          : sources.enquiries.failed ? <p className={styles.partial}>Couldn’t load your enquiries.</p>
          : !overview.upcoming.length ? overview.enquiryCount === 0
            ? <Empty icon={Inbox} title="No freight enquiries yet" href={routes.enquiries} action="Create your first enquiry">Enter your cargo and route to get started.</Empty>
            : <Empty icon={Route} title="No upcoming dates" href={routes.history} action="View submitted enquiries">Your submitted enquiries are still available in your history.</Empty>
          : <>
            <div className={styles.tableHead} aria-hidden="true"><span>Enquiry / route</span><span>Mode</span><span>Requested date</span><span /></div>
            <ul className={styles.opportunities}>
              {overview.upcoming.map(item => <li key={item.id}>
                <div className={styles.freightInfo}><strong>{item.title}</strong>
                  <p><span>{item.origin}</span><ArrowRight size={13} aria-label="to" /><span>{item.destination}</span></p>
                </div>
                <span className={styles.mode}>{item.mode}</span>
                <span className={styles.delivery}><span className={styles.mobileDate}>Requested </span>
                  <time dateTime={new Date(item.date).toISOString().slice(0, 10)}>{supplierDate(item.date)}</time>
                </span>
                <Link className={styles.rowAction} href={supplierEnquiryHref(item.id)} aria-label={'Open enquiry: ' + item.title}>
                  View<ArrowRight size={15} aria-hidden="true" />
                </Link>
              </li>)}
            </ul>
          </>}
      </Panel>

      <Panel id="supplier-activity" title="Recent activity" href={routes.messages} linkText="Messages">
        {activityLoading && <p className={styles.loading} role="status">Loading activity…</p>}
        {!activityLoading && activityFailed && <p className={styles.partial}>Some activity is unavailable.</p>}
        {!activityLoading && !activityFailed && !overview.activity.length && <Empty icon={Activity} title="No recent activity">
          Conversations and contracts will appear here.
        </Empty>}
        {!!overview.activity.length && <ul className={styles.activity}>
          {overview.activity.map(item => {
            const isChat = item.kind === 'chat', Icon = isChat ? MessageSquare : FileCheck2;
            return <li key={item.key}>
              <Link href={isChat ? supplierChatHref(item.id) : routes.contracts}>
                <span className={styles.activityIcon} data-kind={item.kind}><Icon size={17} aria-hidden="true" /></span>
                <span className={styles.activityCopy}><strong>{item.title}</strong>
                  <small>{item.detail} <span aria-hidden="true">·</span> <time dateTime={new Date(item.time).toISOString()}>{supplierDate(item.time)}</time></small>
                </span><ArrowRight size={15} aria-hidden="true" />
              </Link>
            </li>;
          })}
        </ul>}
      </Panel>
    </div>

    <section className={design.discovery} aria-labelledby="supplier-discovery">
      <span className={design.discoveryIcon}><Search size={21} aria-hidden="true" /></span>
      <div><h2 id="supplier-discovery">Find a freight forwarder</h2>
        <p>Submit an enquiry to see forwarders matching its destination and transport mode.</p></div>
      <ActionLink href={routes.enquiries} secondary>Start matching</ActionLink>
    </section>
  </div>;
}
