import { addDoc, collection, doc, getDocFromServer, onSnapshot, orderBy, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { db } from '@/config/firebaseConfig';

export const roomIdIsValid = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id);

export function subscribeRooms(uid, onRooms, onError) {
  return onSnapshot(query(collection(db,'chatrooms'),where('users','array-contains',uid)),
    snapshot => onRooms(snapshot.docs.map(room => ({...room.data(),id:room.id}))), onError);
}

export function subscribeMessages(roomId,onMessages,onError) {
  return onSnapshot(query(collection(db,'messages'),where('chatRoomId','==',roomId),orderBy('time','asc')),
    snapshot => onMessages(snapshot.docs.map(message => ({...message.data(),id:message.id}))),onError);
}

export async function findEnquiry(room,uid) {
  if (!roomIdIsValid(room.quoteId) || !room.users?.includes(uid)) return null;
  const found = await getDocFromServer(doc(db,'Quotes',room.quoteId));
  if (!found.exists()) return null;
  const values = found.data();
  return values.forwarderId === uid && values.SupplierId === room.usersData?.Supplier
    ? {...values,id:found.id} : null;
}

export function saveMessage(roomId,uid,content,image) {
  return addDoc(collection(db,'messages'),{chatRoomId:roomId,sender:uid,content,time:serverTimestamp(),image:image || null});
}

export function updatePreview(roomId,content) {
  return updateDoc(doc(db,'chatrooms',roomId),{lastMessage:content || 'Image',timestamp:serverTimestamp()});
}

const shipDate = new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric'});
const clock = new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit'});
export const fullDay = date => shipDate.format(date);
export const messageTime = date => clock.format(date);
