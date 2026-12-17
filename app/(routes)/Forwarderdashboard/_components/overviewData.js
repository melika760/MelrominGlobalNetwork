import { collection, getDocsFromServer, query, where } from 'firebase/firestore';
import { db } from '@/config/firebaseConfig';

const sources = {
  profile:['Forwarders','userId','=='],
  enquiries:['Quotes','forwarderId','=='],
  chats:['chatrooms','users','array-contains'],
  contracts:['contracts','users','array-contains'],
};

export function readOverviewSource(key, uid) {
  const [name,field,operator] = sources[key];
  return getDocsFromServer(query(collection(db,name),where(field,operator,uid)))
    .then(snapshot => snapshot.docs.map(item => ({id:item.id,data:item.data()})));
}

export const label = (value, fallback) => typeof value === 'string' && value.trim() ? value.trim() : fallback;
export function millis(value) {
  const time = typeof value?.toMillis === 'function' ? value.toMillis()
    : typeof value === 'string' && value.trim() ? Date.parse(value) : NaN;
  return Number.isFinite(time) ? time : null;
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
export const dateLabel = time => time === null ? 'Not specified' : dateFormat.format(time);

const modeMap = {
  air:'Air', 'air freight':'Air', rail:'Rail', 'rail freight':'Rail', sea:'Sea', 'sea freight':'Sea',
  road:'Road', overland:'Road', 'road freight':'Road', 'overland freight':'Road',
};
export function displayMode(value) {
  const name = label(value,'');
  return modeMap[name.toLowerCase()] || name || 'Not specified';
}

export function shapeOverview({enquiries, chats, contracts, profile}, now = Date.now()) {
  const seen = new Map((chats || []).filter(row => typeof row.data.quoteId === 'string').map(row => [row.data.quoteId,row.id]));
  const today = new Date(now).setUTCHours(0,0,0,0);
  const ordering = time => time === null ? Number.MAX_SAFE_INTEGER
    : time < today ? Number.MAX_SAFE_INTEGER / 2 - time : time;
  const opportunities = (enquiries || []).map(({id,data}) => ({
    id, commodity:label(data.Commodity,'Untitled enquiry'),
    origin:label(data.selectedCounty,'Origin not specified'), destination:label(data.destination,'Destination not specified'),
    mode:displayMode(data.transportation), delivery:millis(data.date), chatId:seen.get(id),
  })).sort((a,b) => {
    if (chats && Boolean(a.chatId) !== Boolean(b.chatId)) return Number(Boolean(a.chatId))-Number(Boolean(b.chatId));
    return ordering(a.delivery)-ordering(b.delivery) || a.commodity.localeCompare(b.commodity);
  }).slice(0,5);

  const activity = [
    ...(chats || []).map(({id,data}) => ({
      key:'chat-'+id,id,kind:'chat',time:millis(data.timestamp),
      title:label(data.usersData?.Commodity,'Freight conversation'),
      detail:label(data.lastMessage,'') ? 'Conversation updated' : 'Conversation opened',
    })),
    ...(contracts || []).map(({id,data}) => ({
      key:'contract-'+id,id,kind:'contract',time:millis(data.createdAt),
      title:label(data.Commodity,'Freight contract'),detail:'Contract created',
    })),
  ].filter(item => item.time !== null).sort((a,b) => b.time-a.time).slice(0,5);

  return {
    opportunities, activity,
    company:label(profile?.[0]?.data?.name,''),
    enquiryCount:enquiries?.length ?? null,
    conversationCount:chats?.length ?? null,
    activeCount:contracts?.filter(item => item.data.Status === 'Active').length ?? null,
  };
}
