import { collection, getDocsFromServer, query, where } from 'firebase/firestore';
import { db } from '@/config/firebaseConfig';

const sources = {
  profile: ['Suppliers', 'userId', '=='],
  enquiries: ['ShippingData', 'userId', '=='],
  chats: ['chatrooms', 'users', 'array-contains'],
  contracts: ['contracts', 'users', 'array-contains'],
};

export async function readSupplierSource(key, uid) {
  const [name, field, operator] = sources[key];
  const result = await getDocsFromServer(query(collection(db, name), where(field, operator, uid)));
  return result.docs.map(item => ({ id: item.id, data: item.data() }));
}

const label = (value, fallback = '') => typeof value === 'string' && value.trim() ? value.trim() : fallback;
function millis(value) {
  const time = typeof value?.toMillis === 'function' ? value.toMillis()
    : typeof value === 'string' && value.trim() ? Date.parse(value) : NaN;
  return Number.isFinite(time) ? time : null;
}

const formatDate = new Intl.DateTimeFormat('en-GB', { day:'2-digit', month:'2-digit', year:'numeric', timeZone:'UTC' });
export const supplierDate = time => Number.isFinite(time) ? formatDate.format(time) : 'Not recorded';

export function shapeSupplierOverview({ enquiries, chats, contracts, profile }, uid, now = Date.now()) {
  const today = new Date(now).setUTCHours(0, 0, 0, 0);
  const upcoming = (enquiries || []).map(({ id, data }) => ({
    id, title: label(data.Commodity, 'Untitled enquiry'),
    origin: label(data.origin, 'Origin not recorded'), destination: label(data.destination, 'Destination not recorded'),
    mode: label(data.transportation, 'Mode not recorded'), date: millis(data.date),
  })).filter(row => row.date !== null && row.date >= today)
    .sort((a, b) => a.date - b.date || a.title.localeCompare(b.title)).slice(0, 4);

  const activity = [
    ...(chats || []).map(({ id, data }) => ({
      id, key: 'chat-' + id, kind: 'chat', title: label(data.usersData?.Commodity, 'Freight conversation'),
      detail: label(data.lastMessage) ? 'Conversation updated' : 'Conversation opened',
      time: millis(data.timestamp),
    })),
    ...(contracts || []).map(({ id, data }) => ({
      id, key: 'contract-' + id, kind: 'contract', title: label(data.Commodity, 'Freight contract'),
      detail: 'Contract created', time: millis(data.createdAt),
    })),
  ].filter(item => item.time !== null).sort((a, b) => b.time - a.time).slice(0, 5);

  const company = profile?.find(row => row.id === uid) || (profile?.length === 1 ? profile[0] : null);
  return {
    company: label(company?.data?.name), upcoming, activity,
    enquiryCount: enquiries?.length ?? null,
    conversationCount: chats?.length ?? null,
    activeCount: contracts?.filter(item => item.data.Status === 'Active').length ?? null,
  };
}
