'use client';

import { useEffect, useRef, useState } from 'react';
import { FileCheck2, FileImage, ShieldCheck, Upload, X } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '@/config/firebaseConfig';
import { uploadPrivateImage } from '@/app/_utils/private-files';
import styles from '../contracts.module.css';

const types=['image/jpeg','image/png','image/webp','image/gif'];
const maxBytes=12*1024*1024;

export default function SubmitContractDialog({dialog,room,uid,onCreated}) {
  const [file,setFile]=useState(null),[preview,setPreview]=useState('');
  const [amount,setAmount]=useState(''),[date,setDate]=useState('');
  const [progress,setProgress]=useState(0),[busy,setBusy]=useState(false),[issue,setIssue]=useState('');
  const busyRef=useRef(false),fileInput=useRef(null);
  const members=room.usersData;
  useEffect(()=>()=>{if (preview) URL.revokeObjectURL(preview);},[preview]);

  function reset() {
    setAmount('');setDate('');setFile(null);setPreview('');setIssue('');setProgress(0);
    if(fileInput.current) fileInput.current.value='';
  }
  function choose(event) {
    const selected=event.target.files?.[0] || null;
    if(selected && (!types.includes(selected.type) || selected.size<=0 || selected.size>maxBytes)) {
      event.target.value='';setFile(null);setPreview('');setIssue('Choose a supported image within the 12 MB size limit.');return;
    }
    setFile(selected);setPreview(selected?URL.createObjectURL(selected):'');setIssue('');
  }
  async function submit(event) {
    event.preventDefault();
    if(busyRef.current || !file) return;
    const finalAmount=Number(amount);
    if(!Number.isFinite(finalAmount) || finalAmount<=0 || finalAmount>1e9 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setIssue('Enter a valid agreed amount and delivery date.');return;
    }
    if(!members?.Supplier || members.userfwd!==uid || !members.Commodity) {
      setIssue('This conversation cannot submit a contract.');return;
    }
    busyRef.current=true;setBusy(true);setIssue('');
    try {
      const path=await uploadPrivateImage({file,scope:'contract-files',room:room.id,uid,progress:setProgress});
      await setDoc(doc(db,'contracts',room.id),{
        finalAmount,agreedDate:date,contractPath:path,chatRoomId:room.id,createdAt:serverTimestamp(),
        Commodity:members.Commodity,users:[members.Supplier,members.userfwd],Status:'Active',userId:uid,
      });
      onCreated(room.id);
      dialog.current?.close();
    } catch {
      setIssue('Couldn’t submit this contract. Check the image and your shipment access.');
    } finally {busyRef.current=false;setBusy(false);setProgress(0);}
  }
  return <dialog ref={dialog} className={styles.submitDialog} aria-labelledby="forwarder-submit-contract-title"
    onClose={reset} onCancel={event=>{if(busyRef.current) event.preventDefault();}}>
    <div className={styles.submitTop}>
      <span className={styles.dialogEmblem}><FileCheck2 size={21} aria-hidden="true"/></span>
      <div><p className={styles.dialogKicker}>Freight agreement</p><h2 id="forwarder-submit-contract-title">Submit a contract</h2></div>
      <button className={styles.close} type="button" onClick={()=>dialog.current?.close()} disabled={busy} aria-label="Close"><X size={20} aria-hidden="true"/></button>
    </div>
    <form className={styles.submitForm} onSubmit={submit} aria-busy={busy}>
      <div className={styles.shipmentStrip}><span>Freight enquiry</span><strong>{members?.Commodity || 'Current conversation'}</strong></div>
      <div className={styles.inputs}>
        <label>Agreed amount<input type="text" inputMode="decimal" value={amount} onChange={e=>{setAmount(e.target.value);setIssue('');}} disabled={busy} required /></label>
        <label>Agreed delivery date<input type="date" value={date} onChange={e=>{setDate(e.target.value);setIssue('');}} disabled={busy} required /></label>
      </div>
      <div className={styles.upload}>
        <FileImage size={23} aria-hidden="true"/>
        <div><label htmlFor="forwarder-contract-image">Official contract image</label><p id="forwarder-contract-formats">JPEG, PNG, WebP or GIF · up to 12 MB</p>
          <input id="forwarder-contract-image" ref={fileInput} type="file" accept={types.join(',')}
            aria-describedby="forwarder-contract-formats" disabled={busy} required onChange={choose}/></div>
      </div>
      {preview && <div className={styles.preview}>
        {/* Local upload preview uses a temporary object URL. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={preview} alt="Selected contract preview"/>
        <span>{file.name}</span>
      </div>}
      {busy && <progress value={progress} max="100" aria-label="Upload progress"/>}
      {issue && <p className={styles.issue} role="alert">{issue}</p>}
      <footer className={styles.submitFoot}><p><ShieldCheck size={16} aria-hidden="true"/>Only shipment participants can access the document.</p>
        <button className={styles.primary} type="submit" disabled={!file || busy}><Upload size={16} aria-hidden="true"/>{busy?'Submitting…':'Submit contract'}</button>
      </footer>
    </form>
  </dialog>;
}
