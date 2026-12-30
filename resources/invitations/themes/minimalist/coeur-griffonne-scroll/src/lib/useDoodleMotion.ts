import {useEffect,type RefObject} from 'react';

const seen=new WeakSet<HTMLElement>();

/** Delay steps of one card: the words land first, then the doodles are stuck on around them. */
export const REVEAL={step:140,firstCap:560,lead:90,leadCap:450,gap:180,secondCap:700} as const;

export function revealDelays(roles:('content'|'ornament')[],ornamentsFirst=false):number[]{
  const first=ornamentsFirst?'ornament':'content',count=roles.filter(role=>role===first).length;
  let firstIndex=0,secondIndex=0;
  const second=Math.min(REVEAL.lead*count,REVEAL.leadCap)+REVEAL.gap;
  return roles.map(role=>role===first?Math.min(REVEAL.step*firstIndex++,REVEAL.firstCap):second+Math.min(REVEAL.step*secondIndex++,REVEAL.secondCap));
}

/**
 * Each card (`data-cg-group`, else its section) opens as one when its top crosses 88% of the reader.
 * Its `data-cg-reveal` elements go from pending to shown with delays from `revealDelays`, or the
 * explicit `data-cg-at` of staged scenes such as the cover. Nothing is hidden before the invitation
 * opens with motion allowed. Sections report whether they are near the screen so ambient loops
 * (spinning vinyl, wobbling doodles) only run while they can be seen.
 */
export function useDoodleMotion(root:RefObject<HTMLElement|null>,enabled:boolean,signature:string){
  useEffect(()=>{
    const shell=root.current,pane=shell?.querySelector<HTMLElement>('[data-scroll-reader]');
    if(!shell||!pane)return;
    const media=matchMedia('(prefers-reduced-motion: reduce)'),owner='[data-cg-group],[data-slide-id]';
    const items=[...pane.querySelectorAll<HTMLElement>('[data-cg-reveal]')];
    const groups=new Map<HTMLElement,HTMLElement[]>();
    for(const item of items){const group=item.parentElement?.closest<HTMLElement>(owner);if(group)groups.set(group,[...(groups.get(group)??[]),item]);}
    let observer:IntersectionObserver|null=null,disposed=false;
    const opened=()=>document.documentElement.dataset.contohOpening!=='closed';
    const reveal=(group:HTMLElement)=>{for(const item of groups.get(group)??[])if(item.dataset.cgState==='pending'){item.dataset.cgState='shown';seen.add(item);}observer?.unobserve(group);};
    const crossed=(group:HTMLElement)=>{const bounds=pane.getBoundingClientRect(),rect=group.getBoundingClientRect();return rect.top<bounds.top+bounds.height*.88&&rect.bottom>bounds.top;};
    function setup(){
      observer?.disconnect();
      if(!enabled||media.matches||typeof IntersectionObserver==='undefined'){items.forEach(item=>item.removeAttribute('data-cg-state'));return;}
      for(const [group,members] of groups){
        const delays=revealDelays(members.map(item=>item.dataset.cgRole==='ornament'?'ornament':'content'),group.dataset.cgOrder==='ornaments-first');
        members.forEach((item,index)=>{item.style.setProperty('--cg-delay',`${item.dataset.cgAt??delays[index]}ms`);if(!seen.has(item))item.dataset.cgState='pending';});
      }
      observer=new IntersectionObserver(entries=>{if(!opened()||disposed)return;for(const entry of entries)if(entry.isIntersecting)reveal(entry.target as HTMLElement);},{root:pane,threshold:0,rootMargin:'0px 0px -12% 0px'});
      groups.forEach((_,group)=>observer!.observe(group));
      sync();
    }
    function sync(){if(!disposed&&opened())groups.forEach((members,group)=>{if(members.some(item=>item.dataset.cgState==='pending')&&crossed(group))reveal(group);});}
    const mutation=typeof MutationObserver==='undefined'?null:new MutationObserver(sync);
    mutation?.observe(document.documentElement,{attributes:true,attributeFilter:['data-contoh-opening']});
    media.addEventListener('change',setup);setup();
    return()=>{disposed=true;observer?.disconnect();mutation?.disconnect();media.removeEventListener('change',setup);items.forEach(item=>{item.removeAttribute('data-cg-state');item.style.removeProperty('--cg-delay');});};
  },[root,enabled,signature]);
  useEffect(()=>{
    const shell=root.current,pane=shell?.querySelector<HTMLElement>('[data-scroll-reader]');
    if(!shell||!pane||typeof IntersectionObserver==='undefined')return;
    const sections=[...shell.querySelectorAll<HTMLElement>('[data-slide-id]')];
    const observer=new IntersectionObserver(entries=>{for(const entry of entries)(entry.target as HTMLElement).dataset.cgVisible=entry.isIntersecting?'true':'false';},{root:pane,threshold:0,rootMargin:'200px 0px'});
    sections.forEach(section=>observer.observe(section));
    return()=>{observer.disconnect();sections.forEach(section=>section.removeAttribute('data-cg-visible'));};
  },[root,signature]);
}

/**
 * How far the reader has travelled through `element`, from 0 when its top reaches the middle of the
 * reader to 1 when its bottom does. Written to `--cg-progress` on the element once per frame, so CSS
 * can move a heart down the programme line. Stays at 1 when motion is off.
 */
export function useScrollProgress(element:RefObject<HTMLElement|null>,enabled:boolean){
  useEffect(()=>{
    const node=element.current,pane=node?.closest<HTMLElement>('[data-scroll-reader]');
    if(!node)return;
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    if(!pane||!enabled||media.matches){node.style.setProperty('--cg-progress','1');return;}
    let frame=0;
    const measure=()=>{frame=0;const bounds=pane.getBoundingClientRect(),rect=node.getBoundingClientRect(),middle=bounds.top+bounds.height*.55;
      const value=Math.max(0,Math.min(1,(middle-rect.top)/Math.max(1,rect.height)));node.style.setProperty('--cg-progress',value.toFixed(4));};
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure);};
    measure();pane.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
    return()=>{cancelAnimationFrame(frame);pane.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);};
  },[element,enabled]);
}

/** True when decorative motion may run: animation on and the reader has not asked for less motion. */
export const motionAllowed=(animation:boolean)=>animation&&!(typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
