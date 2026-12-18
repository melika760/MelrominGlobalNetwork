'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, ChevronRight, Inbox, MessageSquare, PackageOpen } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/config/firebaseConfig';
import PrivateAttachment from '@/app/_components/PrivateAttachment';
import { validPrivateFile } from '@/app/_utils/private-files';
import { dateLabel, displayMode, label, millis } from '../../_components/overviewData';
import { forwarderEnquiryHref, forwarderRoutes } from '../../_components/workspaceRoutes';
import { supplierRoutes } from '../../../dashboard/_components/workspaceRoutes';
import { requestedDelivery } from '../../../dashboard/Shipping/_components/shipDisplay';
import MessageComposer from './MessageComposer';
import { findEnquiry, fullDay, messageTime, readForwarderCompanyName, roomIdIsValid, saveMessage, subscribeMessages, subscribeRooms, supplierForwarderId, updatePreview } from './messageData';
import styles from '../messages.module.css';

const workspaces = {
  Forwarder: {
    name: 'Forwarder', other: 'Supplier', path: forwarderRoutes.messages, enquiries: forwarderRoutes.enquiries,
    hint: 'Open an assigned enquiry to message its supplier.', enquiryHref: forwarderEnquiryHref,
  },
  Supplier: {
    name: 'Supplier', other: 'Forwarder', path: supplierRoutes.messages, enquiries: supplierRoutes.enquiries,
    hint: 'After a forwarder starts a conversation about a shared enquiry, it appears here.',
  },
};
const roomHref=(path,id)=>path+'?chatroomId='+encodeURIComponent(id);
const topic=room=>label(room.usersData?.Commodity,'Freight conversation');
const dateOf=value=>{const time=millis(value);return time === null ? null : new Date(time);};
const initials=value=>value.toUpperCase().split(/\s+/).slice(0,2).map(word=>word[0]).join('');

function Prompt({ icon:Icon, title, children, action, href, retry }) {
  return <div className={styles.prompt}>
    <span><Icon size={24} aria-hidden="true" /></span><h2>{title}</h2><p>{children}</p>
    {href&&<Link href={href}>{action}<ArrowRight size={15} aria-hidden="true" /></Link>}
    {retry&&<button type="button" onClick={retry}>{action || 'Try again'}</button>}
  </div>;
}

function Rooms({rooms, selectedId, loading, failed, retry, workspace}) {
  return <aside className={styles.rooms} aria-label="Conversation list">
    <header className={styles.listHeader}><div><p>{workspace.other} correspondence</p><h2>Conversations</h2></div>
      {!loading&&!failed&&rooms.length>0&&<span>{rooms.length}</span>}
    </header>
    {loading?<p className={styles.state} role="status">Loading conversations…</p>
      :failed?<Prompt icon={Inbox} title="Couldn’t load conversations" retry={retry}>Check your connection and try again.</Prompt>
      :rooms.length===0?<Prompt icon={MessageSquare} title="No conversations yet" href={workspace.enquiries} action="View enquiries">
        {workspace.hint}</Prompt>
      :<ul className={styles.roomList}>{rooms.map(room=>{
        const name=topic(room),date=dateOf(room.timestamp);
        return <li key={room.id}><Link href={roomHref(workspace.path,room.id)} aria-current={selectedId===room.id?'page':undefined}>
          <span className={styles.avatar} aria-hidden="true">{initials(name)}</span>
          <span className={styles.roomCopy}><strong>{name}</strong>
            <small>{label(room.lastMessage,'No messages yet')}</small></span>
          <span className={styles.roomTail}>{date&&<time dateTime={date.toISOString()}>{fullDay(date)}</time>}
            <ChevronRight size={15} aria-hidden="true" /></span>
        </Link></li>;
      })}</ul>}
  </aside>;
}

function Shipment({room,uid,beforeToggle,workspace}) {
  const [result,setResult]=useState(null);
  const role=workspace.name;
  const supplier=room.usersData?.Supplier;
  const forwarder=room.usersData?.userfwd;
  const members=JSON.stringify(room.users || null);
  const quoteId=room.quoteId;
  const scope=JSON.stringify([uid,role,quoteId,supplier,forwarder,members]);
  useEffect(()=>{
    let active=true;
    const request={quoteId,users:JSON.parse(members),usersData:{Supplier:supplier,userfwd:forwarder}};
    findEnquiry(request,uid,role).then(quote=>{if(active)setResult({scope,quote});},()=>{if(active)setResult({scope,quote:null});});
    return ()=>{active=false;};
  },[uid,role,quoteId,supplier,forwarder,members,scope]);
  const quote=result?.scope===scope?result.quote:null;
  if (!quote) return null;
  return <details className={styles.shipment}>
    <summary aria-label="Freight enquiry details" onClick={beforeToggle}><PackageOpen size={18} aria-hidden="true" /><strong>Freight enquiry</strong>
      <span>{label(quote.selectedCounty,'Origin not specified')} <ArrowRight size={14} aria-hidden="true" /> {label(quote.destination,'Destination not specified')}</span>
      <ChevronRight className={styles.detailsChevron} size={16} aria-hidden="true" /></summary>
    <div className={styles.shipmentBody}>
      <dl>
        <div><dt>Transport</dt><dd>{displayMode(quote.transportation)}</dd></div>
        <div><dt>Delivery date</dt><dd>{role==='Supplier'?requestedDelivery(quote.date):dateLabel(millis(quote.date))}</dd></div>
        <div><dt>Gross weight</dt><dd>{label(quote.GrossWeight,typeof quote.GrossWeight==='number'&&Number.isFinite(quote.GrossWeight)?String(quote.GrossWeight):'Not specified')}</dd></div>
        {role==='Supplier'&&[
          ['Dimensions',quote.Dimenssion],['Temperature control',quote.Temprature],['Notes',quote.Note],
        ].filter(([,value])=>typeof value==='string'&&value.trim()).map(([title,value])=><div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}
      </dl>
      {workspace.enquiryHref&&<Link href={workspace.enquiryHref(quote.id)}>View enquiry <ArrowRight size={15} aria-hidden="true" /></Link>}
    </div>
  </details>;
}

function ChatPane({room,uid,workspace,onComposerFocus,onComposerBlur}) {
  const [revision,retry]=useState(0);
  const [history,setHistory]=useState(null);
  const [text,setText]=useState('');
  const [image,setImage]=useState(null);
  const [sending,setSending]=useState(false);
  const [issue,setIssue]=useState('');
  const sendingRef=useRef(false);
  const isMounted=useRef(true);
  const scroll=useRef(null);
  const threadContent=useRef(null);
  const follow=useRef(true);
  const scrollIntent=useRef(0);
  const markScrollIntent=()=>{scrollIntent.current=performance.now()+1500;};
  const rememberScrollPosition=()=>{
    const view=scroll.current;
    scrollIntent.current=0;
    if (view) follow.current=view.scrollHeight-view.scrollTop-view.clientHeight<48;
  };
  const roomId=room.id;
  const peer=workspace.name==='Supplier'?supplierForwarderId(room,uid):null;
  const [directory,setDirectory]=useState(null);
  useEffect(()=>{
    if(!peer) return;
    let active=true;
    readForwarderCompanyName(peer).then(name=>{if(active)setDirectory({peer,uid,name});},
      ()=>{if(active)setDirectory({peer,uid,name:null});});
    return ()=>{active=false;};
  },[peer,uid]);
  const company=directory?.peer===peer&&directory?.uid===uid?directory.name:null;
  useEffect(()=>{
    isMounted.current=true;
    return ()=>{isMounted.current=false;};
  },[]);
  useEffect(()=>{
    follow.current=true;
    return subscribeMessages(roomId,
      messages=>setHistory({revision,messages,failed:false}),
      ()=>setHistory({revision,messages:[],failed:true})
    );
  },[roomId,revision]);
  const current=history?.revision===revision?history:null;
  const messages=current?.messages;
  useLayoutEffect(()=>{
    const scroller=scroll.current;
    const content=threadContent.current;
    if (!scroller || !content) return;
    function pinLatest() {
      if (follow.current) scroller.scrollTop=scroller.scrollHeight;
    }
    pinLatest();
    // Both panel resizing (keyboard or shipment disclosure) and late image
    // layout can move the bottom. Only follow if the reader is already there.
    const observer=new ResizeObserver(pinLatest);
    observer.observe(scroller);
    observer.observe(content);
    return ()=>observer.disconnect();
  },[roomId]);
  useLayoutEffect(()=>{
    if (scroll.current && follow.current) scroll.current.scrollTop=scroll.current.scrollHeight;
  },[messages]);

  async function send() {
    const content=text.trim();
    if (sendingRef.current||(!content&&!image)||!room.users?.includes(uid)) return;
    if(image&&!validPrivateFile(image,'chat-files',roomId,uid)) {setIssue('Choose the image again before sending.');return;}
    sendingRef.current=true;setSending(true);setIssue('');follow.current=true;
    try {
      await saveMessage(roomId,uid,content,image);
      if (isMounted.current) {setText('');setImage(null);}
      try {await updatePreview(roomId,content);}
      catch {if(isMounted.current)setIssue('Message sent. The conversation preview couldn’t refresh.');}
    } catch {
      if(isMounted.current)setIssue('Couldn’t send this message. Try again.');
    } finally {
      sendingRef.current=false;
      if(isMounted.current)setSending(false);
    }
  }
  return <section className={styles.chat} aria-labelledby="thread-title">
    <header className={styles.threadHeader}>
      <Link href={workspace.path} className={styles.mobileBack} aria-label="Back to conversations"><ArrowLeft size={21} aria-hidden="true" /></Link>
      <span className={styles.avatar} aria-hidden="true">{initials(topic(room))}</span>
      <div><h2 id="thread-title">{topic(room)}</h2><p>{company || workspace.other + ' conversation'}</p></div>
    </header>
    <Shipment room={room} uid={uid} beforeToggle={rememberScrollPosition} workspace={workspace} />
    <div className={styles.history} ref={scroll} data-message-history tabIndex={0} aria-label="Conversation history"
      onWheel={markScrollIntent} onTouchMove={markScrollIntent} onPointerDown={markScrollIntent}
      onBlur={()=>{scrollIntent.current=0;}}
      onKeyDown={e=>{
        if (e.key==='End' && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          follow.current=true;scrollIntent.current=0;
          e.currentTarget.scrollTop=e.currentTarget.scrollHeight;
        }
        else if (['ArrowUp','ArrowDown','PageUp','PageDown','Home',' '].includes(e.key)) markScrollIntent();
      }}
      onLoadCapture={e=>{if(e.target.tagName==='IMG' && follow.current && scroll.current) scroll.current.scrollTop=scroll.current.scrollHeight;}}
      onScroll={e=>{
        const v=e.currentTarget;
        if (v.scrollHeight-v.scrollTop-v.clientHeight<45) follow.current=true;
        else if (performance.now()<scrollIntent.current) follow.current=false;
      }}>
      <div ref={threadContent}>
      {!current?<p className={styles.state} role="status">Loading messages…</p>
        :current.failed?<Prompt icon={MessageSquare} title="Couldn’t load messages" retry={()=>retry(x=>x+1)}>Your conversation is still here. Try again to reload it.</Prompt>
        :messages.length===0?<Prompt icon={MessageSquare} title="No messages yet">Send a message about this freight enquiry to start the conversation.</Prompt>
        :<ol className={styles.thread} aria-label="Messages">{messages.map((message,index)=>{
          const mine=message.sender===uid,date=dateOf(message.time),day=date?fullDay(date):null;
          const previous = dateOf(messages[index-1]?.time);
          const divider=day&&(!previous || day!==fullDay(previous));
          return <li key={message.id}>
            {divider&&<p className={styles.day}><span>{day}</span></p>}
            <article className={styles.message} data-mine={mine}>
              <span className="sr-only">{mine?'You':workspace.other}:</span>
              <div className={styles.bubble}>
                {message.image&&<PrivateAttachment path={message.image} scope="chat-files" room={roomId} viewerId={uid}
                  alt="Freight conversation image" className={styles.messageImage}/>}
                {message.content&&<p>{message.content}</p>}
              </div>
              {date&&<time dateTime={date.toISOString()}>{messageTime(date)}</time>}
            </article>
          </li>;
        })}</ol>}
      </div>
    </div>
    <MessageComposer room={room} uid={uid} role={workspace.name} text={text} setText={setText} image={image} setImage={setImage} issue={issue}
      sending={sending} onSend={send} onFocus={()=>{rememberScrollPosition();onComposerFocus();}} onBlur={onComposerBlur}/>
  </section>;
}

export default function ForwarderMessages({ role = 'Forwarder' }) {
  const workspace=workspaces[role] || workspaces.Forwarder;
  const path=workspace.path;
  const [user]=useAuthState(auth),uid=user?.uid;
  const id=useSearchParams().get('chatroomId');
  const [revision,retry]=useState(0);
  const [result,setResult]=useState(null);
  const [focused,setFocused]=useState(false);
  const [keyboard,setKeyboard]=useState(null);
  const initialViewport=useRef(0);
  const vvHeight=()=>window.visualViewport?.height || window.innerHeight;
  useEffect(()=>{
    if(!uid)return;
    return subscribeRooms(uid,rooms=>setResult({uid,revision,rooms,failed:false}),
      ()=>setResult({uid,revision,rooms:[],failed:true}));
  },[uid,revision]);
  const data=result?.uid===uid&&result?.revision===revision?result:null;
  const rooms=[...(data?.rooms??[])].sort((a,b)=>(millis(b.timestamp)??0)-(millis(a.timestamp)??0));
  const selected=roomIdIsValid(id)?rooms.find(room=>room.id===id&&room.users?.includes(uid)):null;
  const open=Boolean(id);
  const narrowKeyboard=Boolean(keyboard&&focused&&selected);
  useEffect(()=>{
    if(!focused||!id)return;
    const visual=window.visualViewport;
    const adjust=()=>{
      const mobile=window.matchMedia('(max-width: 760px)').matches, height=vvHeight(),top=visual?.offsetTop??0;
      const shrunk=Math.max(initialViewport.current-height,window.innerHeight-height)>110;
      setKeyboard(mobile&&shrunk?{height,top}:null);
    };
    adjust();
    window.addEventListener('resize',adjust);
    visual?.addEventListener('resize',adjust);
    visual?.addEventListener('scroll',adjust);
    return ()=>{
      window.removeEventListener('resize',adjust);
      visual?.removeEventListener('resize',adjust);
      visual?.removeEventListener('scroll',adjust);
    };
  },[focused,id]);

  return <div className={styles.page} data-open={open} data-forwarder-chat-active={workspace.name==='Forwarder'?Boolean(selected):undefined}
    data-supplier-chat-active={workspace.name==='Supplier'?Boolean(selected):undefined} data-keyboard={narrowKeyboard}
    style={narrowKeyboard?{'--chat-visible-height':keyboard.height+'px','--chat-visible-top':keyboard.top+'px'}:undefined}>
    <header className={styles.pageHead}><p><span/>{workspace.name==='Supplier'?'Supplier workspace':'Freight operations'}</p><h1>Messages</h1></header>
    <div className={styles.split}>
      <Rooms rooms={rooms} selectedId={selected?.id} loading={!data} failed={data?.failed} retry={()=>retry(n=>n+1)} workspace={workspace}/>
      <div className={styles.pane}>
        {selected?<ChatPane key={uid+':'+selected.id} room={selected} uid={uid} workspace={workspace}
          onComposerFocus={()=>{initialViewport.current=vvHeight();setKeyboard(null);setFocused(true);}}
          onComposerBlur={()=>setFocused(false)}/>
          :<div className={styles.unselected}>
            {open&&<Link className={styles.unavailableBack} href={path}><ArrowLeft size={17} aria-hidden="true" />Back to conversations</Link>}
            {!data?<p className={styles.state} role="status">Loading messages…</p>
              :data.failed?<Prompt icon={MessageSquare} title="Couldn’t load messages" retry={()=>retry(n=>n+1)}>Check your connection and try again.</Prompt>
              :open?<Prompt icon={MessageSquare} title="Conversation unavailable" href={path} action="Back to conversations">This conversation isn’t available to your account.</Prompt>
              :rooms.length?<Prompt icon={MessageSquare} title="Select a conversation">Choose an enquiry conversation to view its messages and shipment details.</Prompt>
              :<Prompt icon={MessageSquare} title="No messages to display">Your messages will appear here when you open a conversation.</Prompt>}
          </div>}
      </div>
    </div>
  </div>;
}
