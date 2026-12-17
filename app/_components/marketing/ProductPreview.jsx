'use client';
import {useState} from 'react';
import {Anchor, Box, ClipboardList, FileText, MessageSquare, Ship} from 'lucide-react';
import s from './iteration.module.css';
import v from './visual.module.css';

const views=[
 {label:'Enquiry',Icon:ClipboardList,title:'Shipment enquiry',badge:'Draft',content:[['Origin','Rotterdam, NL'],['Destination','Felixstowe, UK'],['Commodity','Home textiles'],['Gross weight','1,200 kg']]},
 {label:'Forwarders',Icon:Ship,title:'Matching forwarders',badge:'Sample matches',content:[['Example Forwarder A','Sea freight · United Kingdom'],['Example Forwarder B','Sea freight · United Kingdom']]},
 {label:'Messages',Icon:MessageSquare,title:'Shipment conversation',badge:'Sample chat',content:[['Supplier','Can you confirm whether collection can be included?'],['Forwarder','Please share the collection address and preferred date.']]},
 {label:'Contract',Icon:FileText,title:'Contract details',badge:'Sample contract',content:[['Document','Sample agreement.pdf'],['Agreed delivery date','22 January 2027']]},
];
function Route(){
 return <div className={v.route} aria-label="Example route: Rotterdam to Felixstowe">
   <div className={v.routeGraphic} aria-hidden="true"><svg viewBox="0 0 400 145" preserveAspectRatio="xMidYMid slice"><path d="M0 0h133l-10 18-31 6-12 18-22 4-11 25-34 11L0 105zm400 145H205l12-25 31-12 7-18 33-9 18-24 29 4 21-17 44-5z" fill="#153e51" stroke="#254b5c" strokeWidth="1"/><path d="M78 70c52-50 156-47 205 19" fill="none" stroke="#87e5d5" strokeWidth="2" strokeDasharray="5 7"/><circle cx="78" cy="70" r="10" fill="#113e48" stroke="#87e5d5"/><circle cx="78" cy="70" r="3" fill="#87e5d5"/><circle cx="283" cy="89" r="10" fill="#113e48" stroke="#87e5d5"/><circle cx="283" cy="89" r="3" fill="#87e5d5"/></svg></div>
   <div className={v.routeLabels}><span><small>ORIGIN</small><strong>Rotterdam</strong></span><Anchor size={20} strokeWidth={1.6} aria-hidden="true"/><span><small>DESTINATION</small><strong>Felixstowe</strong></span></div>
 </div>;
}
export default function ProductPreview(){
 const [active,setActive]=useState(0); const view=views[active];
 return <section className={v.product} id="product-preview" aria-labelledby="workspace-title"><div className={s.wrap}>
  <div className={v.sectionTop}><div><p className={s.kicker}>THE MELROMIN WORKSPACE</p><h2 id="workspace-title">Explore one shipment</h2></div><p>Four steps, one example enquiry.</p></div>
  <div className={v.workspace}><div className={v.windowBar}><span className={v.checkMark} aria-hidden="true"><Box size={17}/></span><strong>Shipment workspace</strong><span className={v.demoFlag}>Demonstration data</span></div>
   <div className={v.previewGrid}><div className={v.stageControls} aria-label="Workspace preview views">{views.map(({label,Icon},i)=><button key={label} type="button" aria-pressed={active===i} aria-controls="demo-view" onClick={()=>setActive(i)}><Icon size={18} aria-hidden="true"/><span>{label}</span></button>)}</div>
   <div className={v.workspaceMain} id="demo-view" aria-live="polite"><div className={v.workspaceHeading}><div><p>DEMO-024 · SEA FREIGHT</p><h3>{view.title}</h3></div><span>{view.badge}</span></div><dl>{view.content.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></div><Route/></div>
  </div>
 </div></section>;
}
