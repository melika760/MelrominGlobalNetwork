'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, Ellipsis, LogOut, X } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import styles from './workspace.module.css';

const isActive = (pathname, item) =>
  pathname === item.href || item.matches?.includes(pathname) || (!item.exact && pathname.startsWith(item.href + '/'));

function hintEvents(setHint, name) {
  return {
    onFocus: () => setHint(name), onBlur: () => setHint(null),
    onMouseEnter: () => setHint(name),
    onMouseLeave: e => { if (!e.currentTarget.matches(':focus-visible')) setHint(null); },
    onKeyDown: e => { if (e.key === 'Escape') setHint(null); },
  };
}

export default function WorkspaceShell({ sections, accountLinks, mobileItems, label, userLabel, onSignOut, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hint, setHint] = useState(null);
  const hintPrefix = useId();
  const hintFor = (name) => collapsed ? hintEvents(setHint, name) : {};
  const tooltip = (name, key) => collapsed && hint === name && <span id={hintPrefix + key} role="tooltip" className={styles.tooltip}>{name}</span>;
  const tooltipId = (name,key) => collapsed && hint === name ? hintPrefix + key : undefined;
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState('');
  const menu = useRef(null);
  const items = [...sections, ...accountLinks];
  const primary = items.filter(item => mobileItems.includes(item.key));
  const more = items.filter(item => !mobileItems.includes(item.key));
  const current = items.find(item => isActive(pathname, item));
  const isMore = more.some(item => isActive(pathname, item));
  const mainLink = sections[0].href;
  const initials = (userLabel || label).replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase() || 'M';

  async function logout() {
    if (leaving) return;
    setLeaving(true);
    setError('');
    try {
      await onSignOut();
      router.replace('/');
    } catch {
      setError('Could not sign out. Please try again.');
      setLeaving(false);
    }
  }

  const desktopLink = ({key, href, icon:Icon, name, ...item}) => {
    const active = isActive(pathname, {href,...item});
    const Destination = href.startsWith('mailto:') ? 'a' : Link;
    return <Destination key={key} href={href} aria-label={name} aria-current={active ? 'page' : undefined}
      aria-describedby={tooltipId(name,key)} {...hintFor(name)} className={styles.navLink}>
      <Icon size={19} aria-hidden="true" /><span className={styles.navText}>{name}</span>{tooltip(name,key)}
    </Destination>;
  };

  return <div className={styles.shell} data-collapsed={collapsed}>
    <a className={styles.skip} href="#workspace-content">Skip to workspace content</a>
    <aside className={styles.sidebar} aria-label={label + ' workspace'}>
      <Link className={styles.brand} href={mainLink} aria-label="Melromin workspace overview">
        <Image src="/melromin-footer-white.png" width={1352} height={512} alt="Melromin Global Network" loading="eager" unoptimized />
      </Link>
      <button type="button" onClick={() => {setCollapsed(value => !value);setHint(null);}} className={styles.collapse}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-controls="workspace-links" aria-expanded={!collapsed}>
        {collapsed ? <ChevronRight size={18} aria-hidden="true" /> : <ChevronLeft size={18} aria-hidden="true" />}
      </button>
      <nav id="workspace-links" className={styles.desktopNav} aria-label="Workspace navigation">
        <p className={styles.navHeading}>Operations</p>
        {sections.map(desktopLink)}
        <p className={styles.navHeading}>Account</p>
        {accountLinks.map(desktopLink)}
      </nav>
      <div className={styles.sidebarFoot}>
        <div className={styles.identity}><span className={styles.avatar} aria-hidden="true">{initials}</span><div className={styles.navText}>
          <strong>{label}</strong><small title={userLabel || undefined}>{userLabel || 'Workspace account'}</small></div></div>
        <button className={styles.navLink} type="button" onClick={logout} aria-label="Sign out"
          aria-describedby={tooltipId('Sign out','logout')} {...hintFor('Sign out')} disabled={leaving}><LogOut size={17} aria-hidden="true" />
          <span className={styles.navText}>{leaving ? 'Signing out…' : 'Sign out'}</span>{tooltip('Sign out','logout')}</button>
        {error && !menuOpen && <p className={styles.signError} role="alert">{error}</p>}
      </div>
    </aside>

    <div className={styles.body}>
      <header className={styles.topbar}>
        <div className={styles.location}>
          <span className={styles.workspaceName}>{label} workspace</span><ChevronRight size={14} aria-hidden="true" />
          <span className={styles.locationPage}>{current?.name || 'Workspace'}</span>
        </div>
        <Link className={styles.topProfile} href={accountLinks[0].href} aria-label="Company profile"><span className={styles.avatar} aria-hidden="true">{initials}</span></Link>
        <Link className={styles.mobileLogo} href={mainLink} aria-label="Melromin workspace overview">
          <Image src="/melromin-footer-white.png" width={1352} height={512} alt="Melromin Global Network" loading="eager" unoptimized />
        </Link>
        <span className={styles.mobileRole}>{label}</span>
      </header>
      <main id="workspace-content" tabIndex={-1} className={styles.main}>{children}</main>
    </div>

    <nav className={styles.bottomNav} aria-label="Mobile workspace navigation">
      {primary.map(({key, href, icon:Icon, ...item}) => <Link key={key} href={href} aria-current={isActive(pathname,{href,...item}) ? 'page' : undefined}>
        <Icon size={20} aria-hidden="true" /><span>{item.mobileName || item.name}</span>
      </Link>)}
      <button type="button" onClick={() => {menu.current?.showModal();setMenuOpen(true);}} aria-haspopup="dialog"
        aria-expanded={menuOpen} aria-controls="workspace-more" data-current={isMore}>
        <Ellipsis size={22} aria-hidden="true" /><span>More</span>
      </button>
    </nav>
    <dialog id="workspace-more" ref={menu} className={styles.moreDialog} aria-labelledby="workspace-more-title"
      onClose={() => setMenuOpen(false)} onClick={ev => {if (ev.target === ev.currentTarget) menu.current?.close();}}>
      <div className={styles.moreInner}>
        <header><div><p>{label} workspace</p><h2 id="workspace-more-title">More</h2></div>
          <button type="button" onClick={() => menu.current?.close()} aria-label="Close More menu"><X size={22} aria-hidden="true" /></button></header>
        <nav aria-label="More workspace sections">
          {more.map(({key,href,icon:Icon,name,...item}) => {
            const Destination = href.startsWith('mailto:') ? 'a' : Link;
            return <Destination key={key} href={href} onClick={() => menu.current?.close()}
              aria-current={isActive(pathname,{href,...item}) ? 'page' : undefined}>
              <Icon size={20} aria-hidden="true" /><span>{name}</span><ChevronRight size={16} aria-hidden="true" />
            </Destination>;
          })}
        </nav>
        <button type="button" className={styles.moreSignout} onClick={logout} disabled={leaving}><LogOut size={18} aria-hidden="true" />{leaving ? 'Signing out…' : 'Sign out'}</button>
        {error && <p className={styles.moreError} role="alert">{error}</p>}
      </div>
    </dialog>
  </div>;
}
