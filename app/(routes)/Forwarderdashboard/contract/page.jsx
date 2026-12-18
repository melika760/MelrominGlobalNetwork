import { Suspense } from 'react';
import ForwarderContracts from './_components/ForwarderContracts';
import styles from './contracts.module.css';

export default function ContractsPage() {
  return <Suspense fallback={<div className={styles.page}><p role="status">Loading contracts…</p></div>}><ForwarderContracts /></Suspense>;
}
