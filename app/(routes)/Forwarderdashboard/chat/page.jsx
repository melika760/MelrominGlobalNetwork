import { Suspense } from 'react';
import ForwarderMessages from './_components/ForwarderMessages';
import styles from './messages.module.css';

export default function ChatPage() {
  return <Suspense fallback={<p className={styles.fallback} role="status">Loading messages…</p>}>
    <ForwarderMessages />
  </Suspense>;
}
