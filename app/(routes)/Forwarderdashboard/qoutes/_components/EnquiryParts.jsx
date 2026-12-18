import Link from 'next/link';
import { ArrowRight, CalendarDays, Inbox, Plane, Ship, TrainFront, Truck, Waypoints, Weight } from 'lucide-react';
import { dateLabel, displayMode, label, millis } from '../../_components/overviewData';
import { forwarderEnquiryHref } from '../../_components/workspaceRoutes';
import styles from '../enquiries.module.css';

const transportIcons = { Air:Plane, Sea:Ship, Rail:TrainFront, Road:Truck };

export function fieldText(value, fallback = 'Not specified') {
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return label(value, fallback);
}

export function enquiryFields(quote) {
  return {
    cargo:fieldText(quote.Commodity, 'Untitled enquiry'),
    origin:fieldText(quote.selectedCounty),
    destination:fieldText(quote.destination),
    date:dateLabel(millis(quote.date)),
  };
}

export function Mode({ value }) {
  const name = displayMode(value);
  const Icon = transportIcons[name] || Waypoints;
  return <span className={styles.mode} data-mode={name}><Icon size={16} aria-hidden="true" />{name}</span>;
}

function OpenEnquiry({ enquiry, cargo }) {
  return <Link href={forwarderEnquiryHref(enquiry.id)} className={styles.open} aria-label={'Open enquiry: '+cargo}>
    Open enquiry <ArrowRight size={15} aria-hidden="true" />
  </Link>;
}

export function EnquiryRecords({ enquiries }) {
  return <>
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <caption className="sr-only">Freight enquiries assigned to your company</caption>
        <thead><tr><th scope="col">Cargo</th><th scope="col">Route</th><th scope="col">Transport</th>
          <th scope="col">Delivery date</th><th scope="col"><span className="sr-only">Action</span></th></tr></thead>
        <tbody>{enquiries.map(enquiry => {
          const f = enquiryFields(enquiry);
          return <tr key={enquiry.id}>
            <th scope="row"><strong>{f.cargo}</strong>{fieldText(enquiry.GrossWeight, '') && <small>{fieldText(enquiry.GrossWeight)} gross weight</small>}</th>
            <td><span className={styles.route}><span>{f.origin}</span><ArrowRight size={14} aria-label="to" /><span>{f.destination}</span></span></td>
            <td><Mode value={enquiry.transportation} /></td>
            <td><span className={styles.tableDate}>{f.date}</span></td>
            <td><OpenEnquiry enquiry={enquiry} cargo={f.cargo}/></td>
          </tr>;
        })}</tbody>
      </table>
    </div>
    <ul className={styles.cards} aria-label="Assigned freight enquiries">{enquiries.map(enquiry => {
      const f = enquiryFields(enquiry);
      return <li className={styles.card} key={enquiry.id}>
        <div className={styles.cardTop}><h2>{f.cargo}</h2><Mode value={enquiry.transportation} /></div>
        <p className={styles.route}><span className="sr-only">Route: </span><span>{f.origin}</span>
          <ArrowRight size={14} aria-label="to" /><span>{f.destination}</span></p>
        {fieldText(enquiry.GrossWeight, '') && <p className={styles.cardWeight}><Weight size={14} aria-hidden="true" />Gross weight: <strong>{fieldText(enquiry.GrossWeight)}</strong></p>}
        <div className={styles.cardBottom}>
          <span className={styles.cardDate}><CalendarDays size={15} aria-hidden="true" />
            <span><small>Delivery date</small><strong>{f.date}</strong></span>
          </span>
          <OpenEnquiry enquiry={enquiry} cargo={f.cargo}/>
        </div>
      </li>;
    })}</ul>
  </>;
}

export function EnquiryState({ title, children, action, href, onAction }) {
  return <section className={styles.state}>
    <span className={styles.stateIcon}><Inbox size={24} aria-hidden="true" /></span>
    <h2>{title}</h2><p>{children}</p>
    {href && <Link href={href} className={styles.open}>{action}<ArrowRight size={15} aria-hidden="true" /></Link>}
    {onAction && <button type="button" onClick={onAction} className={styles.open}>{action}</button>}
  </section>;
}

export function DetailGroup({ title, icon: Icon, items }) {
  return <section className={styles.detailGroup} aria-label={title}>
    <h2><Icon size={19} aria-hidden="true" />{title}</h2>
    <dl>{items.map(([name,value]) => <div key={name}><dt>{name}</dt><dd>{fieldText(value)}</dd></div>)}</dl>
  </section>;
}
