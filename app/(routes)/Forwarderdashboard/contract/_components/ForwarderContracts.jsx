'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, CalendarDays, CircleAlert, FileCheck2, FileText, MessageSquare, Route, ShieldCheck } from 'lucide-react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/config/firebaseConfig';
import PrivateAttachment from '@/app/_components/PrivateAttachment';
import { dateLabel } from '../../_components/overviewData';
import { forwarderContractHref, forwarderEnquiryHref, forwarderRoutes } from '../../_components/workspaceRoutes';
import { supplierContractHref, supplierRoutes } from '../../../dashboard/_components/workspaceRoutes';
import { getContractContext, getParticipantContracts } from './contractData';
import styles from '../contracts.module.css';

function Status({ value }) {
  const known=['active','pending','success'].includes(value.toLowerCase())?value.toLowerCase():'neutral';
  return <span className={styles.status} data-status={known}><i aria-hidden="true"/>{value}</span>;
}
function Money({ row }) {
  return <span className={styles.money}>{row.amount || 'Not recorded'}{row.amount && <small>{row.currency || 'Currency not recorded'}</small>}</span>;
}
function State({ title, children, Icon=FileCheck2, action }) {
  return <section className={styles.state} aria-labelledby="contracts-state">
    <span className={styles.emblem}><Icon size={25} aria-hidden="true"/></span>
    <h2 id="contracts-state">{title}</h2><p>{children}</p>{action}
  </section>;
}
function Open({row,contractHref}) {
  return <Link className={styles.open} aria-label={'View contract: '+row.title} href={contractHref(row.id)}>View contract <ArrowRight size={15} aria-hidden="true"/></Link>;
}
function List({ rows, contractHref }) {
  return <>
    <div className={styles.tablePanel}>
      <table className={styles.table}>
        <caption className="sr-only">Your freight contracts</caption>
        <thead><tr><th scope="col">Contract</th><th scope="col">Status</th><th scope="col">Agreed amount</th><th scope="col">Agreed delivery</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{rows.map(row=><tr key={row.id}>
          <th scope="row"><div className={styles.rowName}><span className={styles.fileIcon}><FileText size={18} aria-hidden="true" /></span><span>{row.title}</span></div></th>
          <td><Status value={row.status}/></td><td><Money row={row}/></td><td className={styles.date}>{row.delivery}</td>
          <td><Open row={row} contractHref={contractHref}/></td>
        </tr>)}</tbody>
      </table>
    </div>
    <ul className={styles.cards} aria-label="Your freight contracts">{rows.map(row=><li className={styles.card} key={row.id}>
      <div className={styles.cardHead}><span className={styles.fileIcon}><FileText size={17} aria-hidden="true" /></span><Status value={row.status}/></div>
      <h2>{row.title}</h2>
      <dl className={styles.cardFacts}><div><dt>Agreed amount</dt><dd><Money row={row}/></dd></div><div><dt>Agreed delivery</dt><dd>{row.delivery}</dd></div></dl>
      <Open row={row} contractHref={contractHref}/>
    </li>)}</ul>
  </>;
}
function Detail({row,uid,paths,role}) {
  const [context,setContext]=useState(null);
  useEffect(()=>{
    let live=true;
    getContractContext(row,uid,role).then(value=>{if(live)setContext(value||false);},()=>{if(live)setContext(false);});
    return ()=>{live=false;};
  },[row,uid,role]);

  return <>
    <Link className={styles.back} href={paths.contracts}><ArrowLeft size={16} aria-hidden="true"/>All contracts</Link>
    <header className={styles.detailHeader}>
      <div><p className={styles.kicker}><ShieldCheck size={14} aria-hidden="true"/>Freight contract</p><h1>{row.title}</h1></div>
      <Status value={row.status}/>
    </header>
    <div className={styles.detailGrid}>
      <section className={styles.panel} aria-labelledby="agreement-heading">
        <div className={styles.panelHeading}><span className={styles.fileIcon}><CalendarDays size={18} aria-hidden="true"/></span><h2 id="agreement-heading">Agreement details</h2></div>
        <dl className={styles.facts}>
          <div><dt>Agreed amount</dt><dd><Money row={row}/></dd></div>
          <div><dt>Agreed delivery</dt><dd>{row.delivery}</dd></div>
          <div><dt>Submitted</dt><dd>{dateLabel(row.created)}</dd></div>
        </dl>
        <div className={styles.route}>
          <h3><Route size={16} aria-hidden="true"/>Associated freight enquiry</h3>
          {context===null ? <p role="status">Checking linked enquiry…</p> : context?.enquiry ? <>
            <strong>{context.enquiry.title}</strong>
            <p>{context.enquiry.origin} <ArrowRight size={13} aria-hidden="true"/> {context.enquiry.destination} <span>· {context.enquiry.mode}</span></p>
            {role==='Forwarder' && <Link className={styles.open} href={forwarderEnquiryHref(context.enquiry.id)}>View enquiry <ArrowRight size={15} aria-hidden="true"/></Link>}
          </> : <p>No linked enquiry is available for this contract.</p>}
          {context?.roomId && <Link className={styles.secondary} href={paths.messages+'?chatroomId='+encodeURIComponent(context.roomId)}><MessageSquare size={16} aria-hidden="true"/>Open conversation</Link>}
        </div>
      </section>
      <section className={styles.panel} aria-labelledby="document-heading">
        <div className={styles.panelHeading}><span className={styles.fileIcon}><FileText size={18} aria-hidden="true"/></span><h2 id="document-heading">Contract document</h2></div>
        <div className={styles.document}>
          {row.attachment ? <PrivateAttachment path={row.attachment} room={row.roomId} viewerId={uid} scope="contract-files"
            alt="Official contract" className={styles.documentImage}
            downloadLabel="Download contract image" downloadClassName={styles.secondary}/> : <p>No document attached.</p>}
        </div>
        <p className={styles.notice}>Payments are temporarily unavailable.</p>
      </section>
    </div>
  </>;
}

export default function ContractsWorkspace({role='Forwarder'}) {
  const supplier=role==='Supplier';
  const paths=supplier ? supplierRoutes : forwarderRoutes;
  const contractHref=supplier ? supplierContractHref : forwarderContractHref;
  const [user]=useAuthState(auth), uid=user?.uid;
  const id=useSearchParams().get('contractId');
  const [attempt,retry]=useState(0),[result,setResult]=useState(null);
  useEffect(()=>{
    if(!uid) return;
    let live=true;
    getParticipantContracts(uid).then(rows=>{if(live)setResult({uid,attempt,rows});},
      ()=>{if(live)setResult({uid,attempt,rows:null});});
    return ()=>{live=false;};
  },[uid,attempt]);
  const current=uid && result?.uid===uid && result.attempt===attempt ? result : null;
  const row=id && current?.rows?.find(item=>item.id===id);
  return <div className={styles.page} aria-busy={!current}>
    {row ? <Detail key={row.id+':'+uid+':'+role} row={row} uid={uid} paths={paths} role={role}/> : <>
      <header className={styles.header}>
        <div><p className={styles.kicker}><i aria-hidden="true"/>Freight operations</p><h1>Contracts</h1><p className={styles.subtitle}>Agreements and documents for your freight enquiries.</p></div>
        {current?.rows?.length>0 && !id && <span className={styles.total}>{current.rows.length} {current.rows.length===1?'contract':'contracts'}</span>}
      </header>
      {!current ? <p className={styles.loading} role="status">Loading contracts…</p>
        : !current.rows ? <State Icon={CircleAlert} title="Couldn’t load contracts" action={<button type="button" className={styles.primary} onClick={()=>retry(n=>n+1)}>Try again</button>}>Check your connection and try again.</State>
        : id ? <State Icon={CircleAlert} title="Contract unavailable" action={<Link className={styles.primary} href={paths.contracts}>Back to contracts</Link>}>This contract isn’t available to your account.</State>
        : current.rows.length ? <List rows={current.rows} contractHref={contractHref}/>
        : <State title="No contracts yet" action={<Link className={styles.primary} href={paths.messages}>Open Messages <ArrowRight size={16} aria-hidden="true"/></Link>}>Once you agree terms, submit the official contract from its freight conversation.</State>}
    </>}
  </div>;
}
