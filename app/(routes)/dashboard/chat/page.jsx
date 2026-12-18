import { Suspense } from 'react';
import WorkspaceMessages from '../../Forwarderdashboard/chat/_components/ForwarderMessages';
import styles from '../../Forwarderdashboard/chat/messages.module.css';

export default function SupplierChatPage() {
  return <Suspense fallback={<p className={styles.fallback} role="status">Loading messages…</p>}>
    <WorkspaceMessages role="Supplier" />
  </Suspense>;
}
