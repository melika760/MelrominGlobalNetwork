'use client';
import {useEffect,useState} from 'react';
import Image from 'next/image';
import TransportArt from './TransportArt';
import v from './visual.module.css';
import s from './iteration.module.css';

export const modes=[
 {id:'air',name:'Air freight',image:'air-freight.jpg',alt:'A commercial freight aircraft approaching Frankfurt Airport',short:'For time-sensitive cargo.',detail:'Share the airports or cities, cargo dimensions, gross weight and requested date so a forwarder can assess the enquiry.'},
 {id:'sea',name:'Sea freight',image:'felixstowe-freight.jpg',alt:'Container ship at the Port of Felixstowe',short:'For cargo moving between ports.',detail:'Include the origin and destination ports, cargo dimensions, and any special handling requirements.'},
 {id:'rail',name:'Rail freight',image:'rail-freight.jpg',alt:'Intermodal freight train at Stourton',short:'For shipments with a suitable rail connection.',detail:'Include the origin, destination and schedule, plus any collection or onward delivery to discuss.'},
 {id:'overland',name:'Road freight',image:'overland-freight.jpg',alt:'Container lorry travelling on the M8',short:'For overland pickup and delivery.',detail:'Add pickup and delivery locations, weight, dimensions, and any temperature control or handling needs.'},
];
export default function ServiceExplorer(){
 const [selected,setSelected]=useState(0);
 useEffect(()=>{const read=()=>{const i=modes.findIndex(x=>x.id===window.location.hash.slice(1));if(i>=0){setSelected(i);document.getElementById('services-explorer')?.scrollIntoView();}};read();window.addEventListener('hashchange',read);return()=>window.removeEventListener('hashchange',read);},[]);
 const mode=modes[selected];
 return <div className={v.serviceExplorer} id="transport-modes">
  <div className={v.modeTabs} aria-label="Explore a transport mode">{modes.map((m,i)=><button type="button" data-service-mode={m.id} key={m.id} aria-pressed={i===selected} aria-controls="mode-view" onClick={()=>setSelected(i)}><TransportArt mode={m.id}/><span>{m.name}</span></button>)}</div>
  <article className={v.modePanel} id="mode-view" aria-live="polite">
   <figure><Image fill unoptimized src={'/melromin-v2/'+mode.image} alt={mode.alt}/></figure>
   <div className={v.modeDescription}><p className={s.kicker}>TRANSPORT MODE</p><h3>{mode.name}</h3><p>{mode.short}</p><div key={mode.id} className={v.miniRoute} aria-hidden="true"><span/><i/><span/></div><details key={mode.id}><summary>What to include in your enquiry</summary><p>{mode.detail}</p></details>
    <a className={s.primary} href={'mailto:rostam@melromin.co.uk?subject='+encodeURIComponent(mode.name+' enquiry')}>Ask about {mode.name.toLowerCase()}</a>
   </div>
  </article>
 </div>;
}
