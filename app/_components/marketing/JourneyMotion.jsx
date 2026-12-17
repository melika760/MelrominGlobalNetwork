'use client';
import {useEffect,useRef} from 'react';
import v from './visual.module.css';
export default function JourneyMotion({children}){
 const root=useRef(null);
 useEffect(()=>{
  const el=root.current;if(!el||!('IntersectionObserver' in window)||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const observer=new IntersectionObserver((items)=>{if(items[0].isIntersecting){el.dataset.entered='true';observer.disconnect();}},{threshold:.36});
  observer.observe(el);return()=>observer.disconnect();
 },[]);
 return <div ref={root} className={v.journeyMotion}>{children}</div>;
}
