'use client';

import { useState } from 'react';
import { doc, writeBatch } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { auth, db } from '@/config/firebaseConfig';
import SupplierOnboarding from './SupplierOnboarding';

export default function SuppliersForm({ uid }) {
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const router = useRouter();

  async function save(values) {
    if (auth.currentUser?.uid !== uid) {
      setSaveError('Your sign-in changed. Sign in again before saving this profile.');
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'Suppliers', uid), { ...values, role: 'Supplier', userId: uid });
      batch.update(doc(db, 'users', uid), { supplierCompanySetup: 'complete' });
      await batch.commit();
      if (auth.currentUser?.uid === uid) router.replace('/dashboard/profile');
    } catch (error) {
      setSaveError(error.code === 'permission-denied'
        ? 'We couldn’t complete this profile. If it’s already set up, visit your company profile to request an update.'
        : 'We couldn’t save your profile. Your entries are still here. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return <SupplierOnboarding onSave={save} saving={saving} saveError={saveError} />;
}
