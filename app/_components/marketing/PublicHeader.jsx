'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { enhancePublicNavigation } from './public-navigation.mjs';
import n from './navigation.module.css';

const links = [
  ['services', '/Services', 'Services'],
  ['workflow', '/#how-it-works', 'How It Works'],
  ['about', '/About', 'About Us'],
];

function Brand({ priority = false, onHome = false }) {
  return <Link href="/" className={n.brand} aria-label="Melromin home" aria-current={onHome ? 'page' : undefined}>
    <Image unoptimized src="/melromin-footer-white.png" alt="" width={1352} height={512} priority={priority}/>
  </Link>;
}

function MainLinks({ current, className, label }) {
  return <nav className={className} aria-label={label}>
    {links.map(([id, href, title]) => <Link key={id} href={href} data-nav-section={id === 'workflow' ? '' : undefined} aria-current={id === current ? 'page' : undefined}>{title}</Link>)}
  </nav>;
}

function Accounts({ className }) {
  return <div className={className}>
    <Link href="/sign-in" className={n.login}>Login</Link>
    <Link href="/sign-up" className={n.signup}>Signup</Link>
  </div>;
}

function Icon() {
  return <span className={n.icon} aria-hidden="true"><i/><i/></span>;
}

export default function PublicHeader({ current }) {
  const ref = useRef(null);
  useEffect(() => enhancePublicNavigation(ref.current), []);

  return <header ref={ref} className={n.header} data-public-nav>
    <div className={n.bar}>
      <Brand priority onHome={current === 'home'}/>
      <MainLinks className={n.desktop} label="Primary" current={current}/>
      <Accounts className={n.desktopAccounts}/>
      <button type="button" className={n.open} aria-label="Open navigation" aria-haspopup="dialog" aria-expanded="false" aria-controls="mobile-navigation" data-nav-open><Icon/></button>
      <details className={n.fallback} data-nav-fallback>
        <summary aria-label="Navigation"><Icon/></summary>
        <div className={n.fallbackPanel}>
          <MainLinks className={n.mobileLinks} label="Mobile primary" current={current}/>
          <Accounts className={n.mobileAccounts}/>
        </div>
      </details>
    </div>
    <dialog id="mobile-navigation" className={n.dialog} aria-labelledby="mobile-navigation-title" data-nav-dialog>
      <div className={n.sheet}>
        <div className={n.sheetBar}>
          <Brand/>
          <button type="button" className={n.close} aria-label="Close navigation" data-nav-close><Icon/></button>
        </div>
        <div className={n.sheetBody}>
          <h2 className={n.label} id="mobile-navigation-title">Explore Melromin</h2>
          <MainLinks className={n.mobileLinks} label="Mobile primary" current={current}/>
          <Accounts className={n.mobileAccounts}/>
        </div>
      </div>
    </dialog>
  </header>;
}
