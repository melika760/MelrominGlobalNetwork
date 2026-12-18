"use client";
import { InfoIcon } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { auth } from "@/config/firebaseConfig";
import { useAuthState } from "react-firebase-hooks/auth";
import globalapi from '@/app/_utils/globalapi';
import CheckData from './CheckData';
import Image from 'next/image';

const ShippingHistory = ({ initialEnquiryId = null }) => {
  const [history, setHistory] = useState(null);
  const [user] = useAuthState(auth);
  const [selectedId, setSelectedId] = useState(initialEnquiryId);
  const uid = user?.uid;
  useEffect(() => {
    if (!uid) return;
    let current = true;
    globalapi.getDatas({uid}).then(data => {
      if (current) setHistory({ uid, data: Array.isArray(data) ? data : null });
    }).catch(() => {
      if (current) setHistory({ uid, data: null });
    });
    return () => { current = false; };
  }, [uid]);
  if (history?.uid !== uid || !history) return <p role="status" className="p-6">Loading enquiries…</p>;
  if (!history.data) return <p role="status" className="p-6">Your enquiries couldn’t load.</p>;
  const shippingData = history.data;
  // Select only from the existing owner-scoped query. Never read the URL-provided ID directly.
  const edit = selectedId ? shippingData.find(item => item.id === selectedId) : null;
  const ChangeContent = item => setSelectedId(item.id);
  return (
<div>
 {selectedId && !edit && <p role="status" className="px-6 pt-4">This enquiry is not available.</p>}
 {!edit ? 
 (<div className='p-4 sm:p-6'>
    <div className='md:grid-cols-5 md:grid hidden items-center justify-between p-4 border-b bg-gray-200'>
      <h3 className='font-bold text-sm sm:text-base'>Commodity</h3>
      <h3 className='font-bold text-sm sm:text-base'>Origin</h3>
      <h3 className='font-bold text-sm sm:text-base'>Destination</h3>
      <h3 className='font-bold text-sm sm:text-base'>Transportation</h3>
      <h3 className='font-bold text-sm sm:text-base'>More</h3>
    </div>
    <div>
      {shippingData.length > 0 ? (
        shippingData.map((item) => (
         
            <div
            key={item.id}
            className='md:grid-cols-5 grid grid-cols-1 items-center md:justify-between gap-4 p-4 border-b hover:bg-gray-50 transition-colors duration-300'
          >
            <p className='text-sm sm:text-base text-gray-800'><span className='font-semibold text-sm sm:text-base text-gray-700 md:hidden sm:block'>Commodity:</span> {item.Commodity}</p>
            <p className='text-sm sm:text-base text-gray-800'><span className='font-semibold text-sm sm:text-base text-gray-700 md:hidden sm:block'>Origin:</span> {item.origin}</p>
            <p className='text-sm sm:text-base text-gray-800'><span className='font-semibold text-sm sm:text-base text-gray-700 md:hidden sm:block'>Destination:</span> {item.destination}</p>
            <p className='text-sm sm:text-base text-gray-800'><span className='font-semibold text-sm sm:text-base text-gray-700 md:hidden sm:block'>Transportation:</span> {item.transportation}</p>
          <div className='flex space-x-2'><p className='font-semibold text-sm sm:text-base text-gray-700 md:hidden sm:block'>More info:</p> <InfoIcon className='text-primary cursor-pointer sm:text-sm' onClick={()=>ChangeContent(item)}/></div> 
           
          </div>
         
       
        ))
      ) : (<div className="flex flex-col justify-center text-center items-center">
        <Image src="/img8.png" alt="" className='object-contain ' width={300} height={100}/>
          <p className='text-center text-gray-500'>No shipping data available.</p>
      </div>
      
      )}
    </div>
   
    </div>):(<CheckData datas={edit} back={()=>setSelectedId(null)}/>)}
  
    </div>
  );
};

export default ShippingHistory;
