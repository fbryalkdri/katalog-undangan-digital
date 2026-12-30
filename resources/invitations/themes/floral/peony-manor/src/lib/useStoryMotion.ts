import {useEffect,type RefObject} from 'react';

/** Delay steps of the film-like reveal: the scene change passes first, then the copy plays out line after line. */
const seen=new WeakSet<HTMLElement>();

export const REVEAL={start:900,step:160,typeTail:120,write:700,ornament:140,ornamentCap:700} as const;

export type RevealItem={role:'content'|'ornament';kind:string;letters?:number;step?:number;hold?:number};
/**
 * Delay (ms) for each element of one card, in document order. Copy plays as a sequence like the reference's captions:
 * a typed line starts when the line before it has finished typing, a written script line holds the next one for
 * 0.7s, an element with `data-pm-hold` (the calendar) holds it that long, anything else follows 160ms later. Scenery (ornaments) settles in parallel from the start, 140ms apart.
 */
export function revealDelays(items:RevealItem[]):number[]{
  let cursor:number=REVEAL.start,ornaments=0;
  return items.map(item=>{
    if(item.role==='ornament')return Math.min(REVEAL.ornament*ornaments++,REVEAL.ornamentCap);
    const delay=cursor;
    cursor+=item.hold?item.hold:item.kind==='type'?(item.letters??0)*(item.step??20)+REVEAL.typeTail:item.kind==='write'?REVEAL.write:REVEAL.step;
    return delay;
  });
}

/**
 * Each shot (`data-pm-group`) plays its words once it is on screen (`useFilm` fires `pm-shot`), after the scene change
 * has passed. Its `data-pm-reveal` elements go from pending to shown with delays from `revealDelays`, or an explicit
 * `data-pm-at`. Nothing is hidden before the invitation opens with motion allowed, and a shot seen once stays written.
 */
export function useStoryMotion(root:RefObject<HTMLElement|null>,enabled:boolean,signature:string,ambient=false){
  useEffect(()=>{
    const shell=root.current,pane=shell?.querySelector<HTMLElement>('[data-scroll-reader]');
    if(!shell||!pane)return;
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const items=[...pane.querySelectorAll<HTMLElement>('[data-pm-reveal]')];
    const groups=new Map<HTMLElement,HTMLElement[]>();
    for(const item of items){const group=item.parentElement?.closest<HTMLElement>('[data-pm-group]');if(group)groups.set(group,[...(groups.get(group)??[]),item]);}
    let disposed=false;
    const onScreen=(group:HTMLElement)=>group.dataset.pmLive==='on';
    function sync(){
      if(disposed||document.documentElement.dataset.contohOpening==='closed')return;
      groups.forEach((members,group)=>{if(onScreen(group))for(const item of members)if(item.dataset.pmState==='pending'){item.dataset.pmState='shown';seen.add(item);}});
    }
    function setup(){
      if(!enabled||media.matches){items.forEach(item=>item.removeAttribute('data-pm-state'));return;}
      for(const members of groups.values()){
        const delays=revealDelays(members.map(item=>({role:item.dataset.pmRole==='ornament'?'ornament':'content',kind:item.dataset.pmReveal??'',letters:item.querySelectorAll('.pm-ch').length,step:parseFloat(item.style.getPropertyValue('--pm-step'))||undefined,hold:Number(item.dataset.pmHold)||undefined})));
        members.forEach((item,index)=>{item.style.setProperty('--pm-delay',`${item.dataset.pmAt??delays[index]}ms`);if(!seen.has(item))item.dataset.pmState='pending';});
      }
      sync();
    }
    const mutation=typeof MutationObserver==='undefined'?null:new MutationObserver(sync);
    mutation?.observe(document.documentElement,{attributes:true,attributeFilter:['data-contoh-opening']});
    shell.addEventListener('pm-shot',sync);media.addEventListener('change',setup);setup();
    return()=>{disposed=true;shell.removeEventListener('pm-shot',sync);mutation?.disconnect();media.removeEventListener('change',setup);items.forEach(item=>{item.removeAttribute('data-pm-state');item.style.removeProperty('--pm-delay');});};
  },[root,enabled,signature]);
  useEffect(()=>{
    const shell=root.current,pane=shell?.querySelector<HTMLElement>('[data-scroll-reader]');
    if(!shell||!pane||!ambient||typeof IntersectionObserver==='undefined')return;
    const sections=[...shell.querySelectorAll<HTMLElement>('[data-slide-id]')];
    const observer=new IntersectionObserver(entries=>{for(const entry of entries)(entry.target as HTMLElement).dataset.pmVisible=entry.isIntersecting?'true':'false';},{root:pane,threshold:0,rootMargin:'250px 0px'});
    sections.forEach(section=>observer.observe(section));
    return()=>{observer.disconnect();sections.forEach(section=>section.removeAttribute('data-pm-visible'));};
  },[root,signature,ambient]);
}
