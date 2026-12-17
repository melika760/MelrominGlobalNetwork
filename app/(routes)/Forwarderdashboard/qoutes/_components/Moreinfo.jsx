import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import React from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '@/config/firebaseConfig';
import { collection, doc, query, where, getDocs, runTransaction, serverTimestamp } from 'firebase/firestore';
import moment from 'moment';
const Moreinfo = ({ quote, onBack }) => {
  const router = useRouter();
const[user]=useAuthState(auth)
const formatTimeAgo = (timestamp) => {
  
  const momentDate = moment(timestamp);
  return momentDate.format('LL');;
};
  const startChat = async () => {
    try {
      if (!user || !quote.id || quote.forwarderId !== user.uid) return;
      const sortedUsers = [quote.SupplierId, quote.forwarderId].sort();
      const known = await getDocs(query(
        collection(db, "chatrooms"),
        where("users", "array-contains", user.uid),
      ));
      const existing = known.docs.find(item => {
        const data = item.data();
        return data.quoteId === quote.id &&
          data.users?.length === sortedUsers.length &&
          sortedUsers.every(uid => data.users.includes(uid));
      });

      const room = doc(db, "chatrooms", quote.id);
      if (!existing) {
        await runTransaction(db, async transaction => {
          const snapshot = await transaction.get(room);
          if (snapshot.exists()) return;
          const access = await transaction.get(doc(db, "quoteAccess", quote.id));
          transaction.set(room, {
            quoteId: quote.id,
            users: sortedUsers,
            usersData: {
              Supplier: quote.SupplierId,
              userfwd: quote.forwarderId,
              Commodity: quote.Commodity,
              Status: "Active",
            },
            timestamp: serverTimestamp(),
            lastMessage: null,
          });
          if (access.exists()) {
            transaction.set(doc(db, "attachmentAccess", room.id), {
              supplierUid: quote.SupplierId,
              forwarderUid: quote.forwarderId,
            });
          }
        });
      }
      router.replace(`/Forwarderdashboard/chat?chatroomId=${existing?.id ?? room.id}`);
    } catch (error) {
      console.error('The shipment conversation could not be opened.');
      alert('Unable to open this shipment conversation. Please try again.');
    }
  };
  
  
const dates=formatTimeAgo(quote.date)

  return (
    <div className='md:p-12'>
      <button type="button" onClick={onBack} aria-label="Back to enquiries"><ArrowLeft className="text-primary cursor-pointer" aria-hidden="true" /></button>
      <div className='p-4 sm:p-10 max-w-4xl mx-auto'>
        <div className='flex items-center'>
          <h2 className='text-2xl sm:text-3xl font-extrabold text-blue-800 mb-6 text-center'>More Data</h2>
        </div>
        <div className='grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-12'>
          <div className='bg-white p-6 rounded-lg shadow-md'>
            <h3 className='text-lg font-semibold'>Dimension:</h3>
            <p className='text-blue-900 mb-4'>{quote.Dimenssion}</p>
            <h3 className='text-lg font-semibold'>Gross Weight:</h3>
            <p className='text-blue-900 mb-4'>{quote.GrossWeight}</p>
            <h3 className='text-lg font-semibold'>Volume Weight:</h3>
            <p className='text-blue-900 mb-4'>{quote.VolumeWeight}</p>
            <h3 className='text-lg font-semibold'>HS Code:</h3>
            <div className='overflow-auto max-h-32 break-words'>
              <p className='text-blue-900 mb-4'>{quote.HS}</p>
            </div>
            <h3 className='text-lg font-semibold'>Special Condition:</h3>
            <p className='text-blue-900 mb-4'>{quote.Special}</p>
          </div>
          <div className='bg-white p-6 rounded-lg shadow-md'>
            <h3 className='text-lg font-semibold'>Temperature:</h3>
            <p className='text-blue-900 mb-4'>{quote.Temprature}</p>
            <h3 className='text-lg font-semibold'>Switch:</h3>
            <p className='text-blue-900 mb-4'>{quote.Switch}</p>
            <h3 className='text-lg font-semibold'>Transit:</h3>
            <p className='text-blue-900 mb-4'>{quote.transit}</p>
            <h3 className='text-lg font-semibold'>Date:</h3>
            <p className='text-blue-900 mb-4'>{dates}</p>
            <h3 className='text-lg font-semibold mt-6'>Do you want to start chat?</h3>
            <Button className='mt-4' onClick={startChat}>Click here!</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Moreinfo;
