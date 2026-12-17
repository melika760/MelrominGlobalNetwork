import React, { useState } from 'react';
import { collection, doc, writeBatch } from "firebase/firestore";
import { auth, db } from '@/config/firebaseConfig';
import { useAuthState } from 'react-firebase-hooks/auth';
import { useRouter } from 'next/navigation';
import Forwarderprofile from '@/app/_components/Forwarderprofile';
import { forwarderDirectoryEntry } from '@/app/_utils/forwarderDirectory';
const ForwardersForm = () => {
    const[loading,setLoading]=useState(false)
    const[user]=useAuthState(auth);
    const router=useRouter()
    const AddItems=async(FormDatas)=>{
        if (!user) {
            console.error("User is not authenticated");
            router.push("/sign-up")
            return;
          }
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
  console.error("Could not save your Forwarder profile.", error.code);
} finally {
  setLoading(false);
}
    }
  return (
   <Forwarderprofile onAdd={AddItems} loading={loading}/>
  )
}

export default ForwardersForm
