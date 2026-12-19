import { addDoc, collection, doc, getDocFromServer, onSnapshot, orderBy, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { db } from '@/config/firebaseConfig';
import { localDateLabel } from '../../_components/workspaceDates';

export const roomIdIsValid = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id);

export function subscribeRooms(uid, onRooms, onError) {
  return onSnapshot(query(collection(db,'chatrooms'),where('users','array-contains',uid)),
    snapshot => onRooms(snapshot.docs.map(room => ({...room.data(),id:room.id}))), onError);
}

export function subscribeMessages(roomId,onMessages,onError) {
  return onSnapshot(query(collection(db,'messages'),where('chatRoomId','==',roomId),orderBy('time','asc')),
    snapshot => onMessages(snapshot.docs.map(message => ({...message.data(),id:message.id}))),onError);
}

export function supplierForwarderId(room, uid) {
  const peer = room?.usersData?.userfwd;
  const users = room?.users;
  return room?.usersData?.Supplier === uid && roomIdIsValid(uid) && roomIdIsValid(peer) && peer !== uid &&
    Array.isArray(users) && users.length === 2 && users.includes(uid) && users.includes(peer) ? peer : null;
}

export async function readForwarderCompanyName(peer) {
  if (!roomIdIsValid(peer)) return null;
  const record = await getDocFromServer(doc(db, 'ForwarderDirectory', peer));
  if (!record.exists()) return null;
  const { userId, name } = record.data();
  return userId === peer && typeof name === 'string' && name.trim() ? name.trim() : null;
}

export async function findEnquiry(room,uid,role = 'Forwarder') {
  if (!roomIdIsValid(room.quoteId) || !room.users?.includes(uid)) return null;
  const peer = role === 'Supplier' ? supplierForwarderId(room,uid) : null;
  if (role === 'Supplier' && !peer) return null;
  const found = await getDocFromServer(doc(db,'Quotes',room.quoteId));
  if (!found.exists()) return null;
  const values = found.data();
  const authorised = role === 'Supplier'
    ? values.SupplierId === uid && values.forwarderId === peer
    : values.forwarderId === uid && values.SupplierId === room.usersData?.Supplier;
  return authorised ? {...values,id:found.id} : null;
}

export function saveMessage(roomId,uid,content,image) {
  return addDoc(collection(db,'messages'),{chatRoomId:roomId,sender:uid,content,time:serverTimestamp(),image:image || null});
}

export function updatePreview(roomId,content) {
  return updateDoc(doc(db,'chatrooms',roomId),{lastMessage:content || 'Image',timestamp:serverTimestamp()});
}

const clock = new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit'});
export const fullDay = date => localDateLabel(date.getTime());
export const messageTime = date => clock.format(date);
