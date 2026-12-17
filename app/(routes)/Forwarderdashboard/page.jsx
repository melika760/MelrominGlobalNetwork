'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Activity, ArrowRight, FileCheck2, Inbox, MessageSquare, Plane, Ship, TrainFront, Truck, Waypoints } from 'lucide-react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/config/firebaseConfig';
import { ActionLink, Empty, Metric, Panel } from '@/app/_components/workspace/OverviewParts';
import styles from '@/app/_components/workspace/overview.module.css';
import { readOverviewSource, shapeOverview, dateLabel } from './_components/overviewData';
import { forwarderRoutes as routes } from './_components/workspaceRoutes';

const keys = ['enquiries','contracts','chats'];
const catalog = [
  {key:'enquiries', name:'Freight enquiries', description:'Assigned to your workspace', href:routes.enquiries, icon:Inbox, tone:'blue'},
  {key:'contracts', name:'Active contracts', description:'Marked active in Contracts', href:routes.contracts, icon:FileCheck2, tone:'teal'},
  {key:'chats', name:'Conversations', description:'Enquiry and contract messaging', href:routes.messages, icon:MessageSquare, tone:'slate'},
];
const modeIcons = {Air:Plane, Sea:Ship, Rail:TrainFront, Road:Truck};
const chatLink = id => routes.messages + '?chatroomId=' + encodeURIComponent(id);

export default function ForwarderOverview() {
  const [user] = useAuthState(auth);
  const [version,setVersion] = useState(0);
  const [data,setData] = useState(null);
  const uid = user?.uid;

  useEffect(() => {
    if (!uid) return;
    let current = true;
    keys.forEach(key => {
      const publish = result => {
        if (current) setData(old => ({
          uid, version,
          sources:{...(old?.uid === uid && old.version === version ? old.sources : {}),[key]:result},
        }));
      };
      readOverviewSource(key,uid).then(
        rows => publish({rows,failed:false}),
        () => publish({rows:null,failed:true}),
      );
    });
    return () => {current = false;};
  }, [uid,version]);

  const sources = data?.uid === uid && data?.version === version ? data.sources : {};
  const summary = shapeOverview({
    enquiries:sources?.enquiries?.rows, contracts:sources?.contracts?.rows, chats:sources?.chats?.rows,
  });
  const values = {enquiries:summary.enquiryCount,contracts:summary.activeCount,chats:summary.conversationCount};
  const failed = keys.some(key => sources?.[key]?.failed);
  const activityLoading = !sources?.chats || !sources?.contracts;
  const activityFailed = sources?.chats?.failed || sources?.contracts?.failed;

  return <div className={styles.overview}>
    <header className={styles.intro}>
      <div><p className={styles.kicker}><span /> Freight operations</p><h1>Overview</h1>
        <p className={styles.subtitle}>Review incoming freight, follow up with suppliers, and keep track of active contracts.</p></div>
      <ActionLink href={routes.enquiries}>View enquiries</ActionLink>
    </header>

    <section className={styles.metrics} aria-label="Operational summary">
      {catalog.map(({key,...item}) => <Metric key={key} {...item} value={values[key]} loading={!sources?.[key]} failed={sources?.[key]?.failed} />)}
    </section>

    {failed && <div className={styles.warning} role="status">
      <p>Some workspace data couldn’t load. Unavailable counts aren’t shown as zero.</p>
      <button type="button" onClick={() => setVersion(old => old+1)}>Try again</button>
    </div>}

    <div className={styles.regions}>
      <Panel id="forwarder-opportunities" title="Freight opportunities" description="Enquiries sent to your company."
        href={routes.enquiries} linkText="All enquiries">
        {!sources?.enquiries ? <p className={styles.loading} role="status">Loading enquiries…</p>
        : sources.enquiries.failed ? <Empty icon={Inbox} title="Enquiries unavailable">Try refreshing the workspace or open Enquiries to try again.</Empty>
        : summary.opportunities.length === 0 ? <Empty icon={Inbox} title="No enquiries yet" href={routes.profile} action="View company profile">
          When a supplier sends an enquiry to your company, it will appear here.</Empty>
        : <div>
          <div className={styles.tableHead} aria-hidden="true"><span>Enquiry / route</span><span>Mode</span><span>Delivery date</span><span /></div>
          <ul className={styles.opportunities}>
            {summary.opportunities.map(item => {
              const Icon = modeIcons[item.mode] || Waypoints;
              return <li key={item.id}>
                <div className={styles.freightInfo}><strong>{item.commodity}</strong>
                  <p><span>{item.origin}</span><ArrowRight size={13} aria-hidden="true" /><span>{item.destination}</span></p></div>
                <span className={styles.mode}><Icon size={15} aria-hidden="true" />{item.mode}</span>
                <span className={styles.delivery}><span className={styles.mobileDate}>Delivery</span> {dateLabel(item.delivery)}</span>
                <Link className={styles.rowAction} href={item.chatId ? chatLink(item.chatId) : routes.enquiries}
                  aria-label={item.chatId ? 'Open conversation for '+item.commodity : 'Open enquiries list for '+item.commodity}>
                  {item.chatId ? 'Message' : 'Review list'}<ArrowRight size={15} aria-hidden="true" />
                </Link>
              </li>;
            })}
          </ul>
        </div>}
      </Panel>

      <Panel id="forwarder-activity" title="Recent activity" description="Conversation and contract updates."
        href={routes.messages} linkText="Messages">
        {activityLoading && <p className={styles.loading} role="status">Loading activity…</p>}
        {!activityLoading && activityFailed && <p className={styles.partial}>Some activity is unavailable.</p>}
        {!activityLoading && !activityFailed && summary.activity.length === 0 && <Empty icon={Activity} title="No recent activity">
          Updates appear when you open a conversation or create a contract.</Empty>}
        {!!summary.activity.length && <ul className={styles.activity}>
          {summary.activity.map(item => {
            const Icon = item.kind === 'chat' ? MessageSquare : FileCheck2;
            return <li key={item.key}><Link href={item.kind === 'chat' ? chatLink(item.id) : routes.contracts}>
              <span className={styles.activityIcon} data-kind={item.kind}><Icon size={17} aria-hidden="true" /></span>
              <span className={styles.activityCopy}><strong>{item.title}</strong><small>{item.detail}</small>
                <time dateTime={new Date(item.time).toISOString()}>{dateLabel(item.time)}</time></span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link></li>;
          })}
        </ul>}
      </Panel>
    </div>
  </div>;
}
