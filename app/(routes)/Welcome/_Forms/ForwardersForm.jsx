import React, { useState } from 'react';
import { collection, doc, writeBatch } from "firebase/firestore";
import { auth, db } from '@/config/firebaseConfig';
import { useAuthState } from 'react-firebase-hooks/auth';
import { useRouter } from 'next/navigation';
import ForwarderOnboarding from './ForwarderOnboarding';
import { forwarderDirectoryEntry } from '@/app/_utils/forwarderDirectory';
const ForwardersForm = () => {
    const[loading,setLoading]=useState(false)
    const[saveError,setSaveError]=useState('')
    const[user]=useAuthState(auth);
    const router=useRouter()
    const AddItems=async(FormDatas)=>{
        if (!user) {
            console.error("User is not authenticated");
            router.push("/sign-up")
            return;
          }
          setSaveError('');
          setLoading(true);
try {
  const profile = {
    name: FormDatas.companyname,
    Address: FormDatas.Address,
    country: FormDatas.selectedCounty,
    Phone: FormDatas.Phone,
    Mobile: FormDatas.Mobile,
    transportationtype: FormDatas.transportation,
    Experience: FormDatas.Ex,
    description: FormDatas.des,
    role: "Forwarder",
    userId: user.uid,
  };
  const batch = writeBatch(db);
  batch.set(doc(collection(db, "Forwarders")), profile);
  batch.set(doc(db, "ForwarderDirectory", user.uid), forwarderDirectoryEntry(profile, user.uid));
  await batch.commit();
  router.replace("/Forwarderdashboard");
} catch (error) {
  setSaveError(error.code === 'permission-denied'
    ? 'We couldn’t verify permission to save your profile. Sign in again and try again.'
    : 'We couldn’t save your profile. Your entries are still here. Please try again.');
} finally {
  setLoading(false);
}
    }
  return (
   <ForwarderOnboarding onAdd={AddItems} loading={loading} saveError={saveError}/>
  )
}

export default ForwardersForm
