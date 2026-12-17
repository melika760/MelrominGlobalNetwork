import Link from 'next/link';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import styles from './overview.module.css';

export function ActionLink({href,children,secondary=false}) {
  return <Link className={secondary ? styles.secondary : styles.primary} href={href}>{children}<ArrowRight size={17} aria-hidden="true" /></Link>;
}
export function Panel({id,title,description,href,linkText,children}) {
  return <section className={styles.panel} aria-labelledby={id}>
    <header className={styles.panelHead}>
      <div><h2 id={id}>{title}</h2>{description && <p>{description}</p>}</div>
      {href && <Link className={styles.panelLink} href={href}>{linkText}<ArrowRight size={15} aria-hidden="true" /></Link>}
    </header>
    {children}
  </section>;
}
export function Metric({name,value,loading,failed,href,icon:Icon,tone}) {
  return <Link href={href} className={styles.metric} data-tone={tone} aria-label={`${name}: ${loading ? 'loading' : failed ? 'unavailable' : value}`}>
    <strong>{name}</strong>
    <span className={styles.metricIcon}><Icon size={19} aria-hidden="true" /></span>
    <span className={styles.metricValue}>{loading || failed ? '—' : value}</span>
    <ArrowUpRight className={styles.metricArrow} size={16} aria-hidden="true" />
  </Link>;
}
export function Empty({icon:Icon,title,children,href,action}) {
  return <div className={styles.empty}>
    <span><Icon size={23} aria-hidden="true" /></span>
    <h3>{title}</h3><p>{children}</p>
    {href && <Link href={href} className={styles.panelLink}>{action}<ArrowRight size={15} aria-hidden="true" /></Link>}
  </div>;
}
