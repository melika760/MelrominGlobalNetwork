import { collection, doc, getDocFromServer, getDocsFromServer, query, where } from 'firebase/firestore';
import { db } from '@/config/firebaseConfig';
import { dateLabel, displayMode, label, millis } from '../../_components/overviewData';
import { findEnquiry, roomIdIsValid } from '../../chat/_components/messageData';

const defaultNumber = new Intl.NumberFormat('en-GB', {maximumFractionDigits:20});
const displayCurrency = new Intl.DisplayNames(['en-GB'], {type:'currency', fallback:'none'});
export function contractAmount(data) {
  const value = typeof data.finalAmount === 'number' ? data.finalAmount : typeof data.finalAmount === 'string'
    && /^\d+(?:\.\d+)?$/.test(data.finalAmount.trim()) ? Number(data.finalAmount) : NaN;
  const supplied = label(data.currency ?? data.Currency, '').toUpperCase();
  const currency = /^[A-Z]{3}$/.test(supplied) && displayCurrency.of(supplied) ? supplied : null;
  // Use standard currency precision as a floor, not a rounding rule for stored agreements.
  const number=currency ? new Intl.NumberFormat('en-GB', {
    minimumFractionDigits:new Intl.NumberFormat('en-GB',{style:'currency',currency}).resolvedOptions().minimumFractionDigits,
    maximumFractionDigits:20,
  }) : defaultNumber;
  return { amount:Number.isFinite(value) && value >= 0 ? number.format(value) : null, currency };
}
export function shapeContract(row) {
  const data=row.data();
  return {
    id:row.id, title:label(data.Commodity,'Freight contract'), status:label(data.Status,'Not recorded'),
    roomId:roomIdIsValid(data.chatRoomId) ? data.chatRoomId : null, attachment:data.contractPath || data.contractImageURL || null,
    created:millis(data.createdAt), delivery:dateLabel(millis(data.agreedDate)), ...contractAmount(data),
  };
}
export async function getParticipantContracts(uid) {
  const result=await getDocsFromServer(query(collection(db,'contracts'),where('users','array-contains',uid)));
  return result.docs.map(shapeContract).sort((a,b)=>(b.created??-Infinity)-(a.created??-Infinity) || a.id.localeCompare(b.id));
}
export async function getContractContext(contract,uid,role='Forwarder') {
  if (!contract.roomId) return null;
  const snap=await getDocFromServer(doc(db,'chatrooms',contract.roomId));
  if (!snap.exists()) return null;
  const room={...snap.data(),id:snap.id};
  const supplier=role==='Supplier';
  const roleUid=supplier ? room.usersData?.Supplier : room.usersData?.userfwd;
  if (!room.users?.includes(uid) || roleUid!==uid) return null;
  const data=await findEnquiry(room,uid,role).catch(()=>null);
  return {roomId:room.id, enquiry:data && {
    id:data.id, title:label(data.Commodity,'Freight enquiry'),
    origin:label(data.selectedCounty,'Origin not recorded'),destination:label(data.destination,'Destination not recorded'),
    mode:supplier && Array.isArray(data.transportation) ? data.transportation.map(displayMode).join(' / ') || 'Not specified' : displayMode(data.transportation),
  }};
}
