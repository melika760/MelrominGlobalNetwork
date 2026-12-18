import { Suspense } from 'react';
import ContractsWorkspace from '../../Forwarderdashboard/contract/_components/ForwarderContracts';
import styles from '../../Forwarderdashboard/contract/contracts.module.css';

export default function SupplierContractsPage() {
  return <Suspense fallback={<div className={styles.page}><p role="status">Loading contracts…</p></div>}>
    <ContractsWorkspace role="Supplier" />
  </Suspense>;
}
