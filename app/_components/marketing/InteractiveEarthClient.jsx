'use client';

import {useEffect,useRef} from 'react';
import c from './cinematic.module.css';

export default function InteractiveEarthClient(){
  const host=useRef(null);
  useEffect(()=>{
    const el=host.current;
    if(!el)return;
    const controller=new AbortController();
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    let cancelIdle, teardown=()=>{}, started=false;
    const start=()=>{
      if(started||controller.signal.aborted||reduced.matches||navigator.connection?.saveData||
        (navigator.deviceMemory&&navigator.deviceMemory<=2)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=2))return;
      started=true;
      import('./earth-engine').then(({mountInteractiveEarth})=>{
        if(!controller.signal.aborted)teardown=mountInteractiveEarth(el,{signal:controller.signal});
      }).catch(()=>{ /* The existing cinematic still is intentionally kept visible. */ });
    };
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting)return;
      observer.disconnect();
      if('requestIdleCallback' in window){
        const id=window.requestIdleCallback(start,{timeout:1050});cancelIdle=()=>window.cancelIdleCallback(id);
      }else{const id=window.setTimeout(start,150);cancelIdle=()=>window.clearTimeout(id);}
    },{threshold:.05});
    observer.observe(el);
    return ()=>{observer.disconnect();cancelIdle?.();controller.abort();teardown();};
  },[]);
  return <div ref={host} className={c.liveEarth} data-earth-host/>;
}
