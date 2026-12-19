'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { FileCheck2, ImagePlus, Paperclip, Send, Smile, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/config/firebaseConfig';
import { uploadPrivateImage } from '@/app/_utils/private-files';
import { forwarderContractHref } from '../../_components/workspaceRoutes';
import { supplierContractHref } from '../../../dashboard/_components/workspaceRoutes';
import SubmitContractDialog from '../../contract/_components/SubmitContractDialog';
import styles from '../messages.module.css';

const EmojiPicker = dynamic(()=>import('emoji-picker-react'),{ssr:false,loading:()=> <p role="status">Loading emoji…</p>});
const types = 'image/jpeg,image/png,image/webp,image/gif';

function AttachmentDialog({ dialog, title, onComplete, uid, room }) {
  const [file,setFile]=useState(null);
  const fileInput=useRef(null);
  const [preview,setPreview]=useState('');
  const [progress,setProgress]=useState(0);
  const [busy,setBusy]=useState(false);
  const busyRef=useRef(false);
  const [issue,setIssue]=useState('');
  useEffect(()=>()=>{
    if(preview) URL.revokeObjectURL(preview);
  },[preview]);
  function reset() {
    setFile(null);setPreview('');setIssue('');setProgress(0);
    if (fileInput.current) fileInput.current.value='';
  }
  async function upload(event) {
    event.preventDefault();
    if (busyRef.current || !file) return;
    busyRef.current=true;setBusy(true);setIssue('');
    try {
      const path=await uploadPrivateImage({file,scope:'chat-files',room:room.id,uid,progress:setProgress});
      onComplete(path);
      dialog.current?.close();
    } catch {
      setIssue('Couldn’t attach this image. Check its type, size and your shipment access.');
    } finally {busyRef.current=false;setBusy(false);setProgress(0);}
  }
  const titleId='message-attachment-title';
  return <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId} onClose={reset}
    onCancel={event=>{if(busyRef.current) event.preventDefault();}}>
    <form className={styles.dialogBody} onSubmit={upload}>
      <header><h2 id={titleId}>{title}</h2><button type="button" className={styles.icon} disabled={busy}
        onClick={()=>dialog.current?.close()} aria-label="Close"><X size={20} aria-hidden="true" /></button></header>
      <label>Image file
        <input ref={fileInput} type="file" accept={types} required onChange={e=>{
          const selected=e.target.files?.[0] || null;
          if(selected&&(!types.split(',').includes(selected.type)||selected.size<=0||selected.size>8*1024*1024)) {
            e.target.value='';
            setFile(null);setPreview('');setIssue('Choose a supported image within the size limit.');
            return;
          }
          setFile(selected);setPreview(selected?URL.createObjectURL(selected):'');setIssue('');
        }} />
      </label>
      <p className={styles.fileHelp}>JPEG, PNG, WebP or GIF • up to 8 MB</p>
      {/* This preview is a browser-local object URL, not a public attachment URL. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {file && preview && <img className={styles.filePreview} src={preview} alt="Selected image preview" />}
      {busy && <progress value={progress} max="100" aria-label="Upload progress" />}
      {issue && <p className={styles.formError} role="alert">{issue}</p>}
      <button type="submit" className={styles.primary} disabled={!file || busy}>
        {busy?'Uploading…':'Attach image'}
      </button>
    </form>
  </dialog>;
}

export default function MessageComposer({room,uid,text,setText,image,setImage,sending,onSend,onFocus,onBlur,issue,role = 'Forwarder'}) {
  const [contract,setContract]=useState(undefined);
  const [emoji,setEmoji]=useState(false);
  const imageDialog=useRef(null),contractDialog=useRef(null),input=useRef(null);
  const id=room.id;
  const messageId=role==='Supplier'?'supplier-message':'forwarder-message';
  const contractHref=role==='Supplier'?supplierContractHref:forwarderContractHref;
  useEffect(()=>{
    let current=true;
    // Participant-only contract lookup; do not query by an unscoped room ID.
    getDocs(query(collection(db,'contracts'),where('users','array-contains',uid))).then(result=>{
      if (current) setContract(result.docs.find(item=>item.data().chatRoomId===id)?.id || null);
    },()=>{if(current)setContract(null);});
    return ()=>{current=false;};
  },[id,uid]);

  return <div className={styles.composer}>
    <div className={styles.composerActions}>
      {image && <div className={styles.attached}><ImagePlus size={16} aria-hidden="true" />Image attached
        <button type="button" onClick={()=>setImage(null)} aria-label="Remove draft attachment" disabled={sending}><X size={16} aria-hidden="true" /></button></div>}
      {contract ? <Link className={styles.contractAction} href={contractHref(contract)}>
        <FileCheck2 size={16} aria-hidden="true" />View contracts
      </Link> : <button type="button" className={styles.contractAction} disabled={contract===undefined||sending}
        onClick={()=>{setEmoji(false);contractDialog.current?.showModal();}}>
        <FileCheck2 size={16} aria-hidden="true" />Submit contract
      </button>}
    </div>
    {issue && <p className={styles.formError} role="alert">{issue}</p>}
    <form className={styles.composerRow} onSubmit={event=>{event.preventDefault();onSend();}}>
      <div className={styles.tools}>
        <button type="button" className={styles.icon} aria-label="Attach image" title="Attach image" disabled={sending}
          onClick={()=>{setEmoji(false);imageDialog.current?.showModal();}}><Paperclip size={19} aria-hidden="true" /></button>
        <button type="button" className={styles.icon} aria-label="Choose emoji" title="Choose emoji" aria-expanded={emoji}
          onClick={()=>setEmoji(value=>!value)} disabled={sending}><Smile size={19} aria-hidden="true" /></button>
      </div>
      <label className="sr-only" htmlFor={messageId}>Message</label>
      <textarea id={messageId} ref={input} rows={1} maxLength={4000} placeholder="Write a message…" value={text} readOnly={sending}
        onChange={event=>setText(event.target.value)} onFocus={()=>{setEmoji(false);onFocus();}} onBlur={onBlur}
        onKeyDown={event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.nativeEvent.isComposing){event.preventDefault();onSend();}}} />
      <button type="submit" aria-label="Send message" title="Send message" className={styles.send} disabled={sending || (!text.trim()&&!image)}>
        <Send size={18} aria-hidden="true" />
      </button>
    </form>
    {emoji && <div className={styles.emoji} onKeyDown={event=>{if(event.key==='Escape')setEmoji(false);}}>
      <EmojiPicker width="100%" height={285} emojiStyle="native" disableAutoFocus
        onEmojiClick={item=>{setText(value=>(value+item.emoji).slice(0,4000));setEmoji(false);input.current?.focus();}} />
    </div>}
    <AttachmentDialog dialog={imageDialog} title="Attach an image" uid={uid} room={room} onComplete={setImage} />
    <SubmitContractDialog dialog={contractDialog} uid={uid} room={room} onCreated={setContract} role={role} />
  </div>;
}
