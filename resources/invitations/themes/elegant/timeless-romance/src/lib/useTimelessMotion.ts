import {useEffect,type RefObject} from 'react';
import {useSectionEntrance} from '../../../../../_shared/lib/useSectionEntrance';

/**
 * Entrance reveals use the shared section observer (prefix "tr"); ambient ornament sway only runs
 * while its section is on screen, so off-screen florals never keep the compositor busy.
 */
export const DAY_SECTIONS=['akad','resepsi','dresscode'];
/** Which step of a standing scene the page has reached: `travel` is how far its track has passed the top of the screen. */
export function stepAt(travel:number,length:number,steps:number){
  if(steps<2||length<=0)return 0;
  return Math.min(steps-1,Math.max(0,Math.round(travel/length*(steps-1))));
}

/** The scroll-led scenes: the day's standing frame, the travelling programme frame and the parchment sheaf. */
function useStandingScenes(root:RefObject<HTMLElement|null>,signature:string){
  useEffect(()=>{
    const pane=root.current?.querySelector<HTMLElement>('[data-scroll-reader]');if(!pane)return;
    const day=pane.querySelector<HTMLElement>('[data-tr-day=open]'),programme=pane.querySelector<HTMLElement>('[data-tr-programme]'),story=pane.querySelector<HTMLElement>('[data-tr-story]');
    const moments=programme?[...programme.querySelectorAll<HTMLElement>('li')]:[],sheets=story?[...story.querySelectorAll<HTMLElement>('.tr-sheet')]:[],dots=story?[...story.querySelectorAll<HTMLElement>('.tr-dots button')]:[];
    let frame=0,moment=-1,sheet=-1;
    const measure=()=>{
      frame=0;const top=pane.getBoundingClientRect().top,height=pane.clientHeight;
      if(programme&&moments.length){
        const box=programme.getBoundingClientRect();
        if(box.top<top+height&&box.bottom>top||moment<0){
          let next=0,best=Infinity;moments.forEach((item,index)=>{const rect=item.getBoundingClientRect(),distance=Math.abs((rect.top+rect.bottom)/2-top-height*.52);if(distance<best){best=distance;next=index;}});
          if(next!==moment){
            const item=moments[next]!,rect=item.getBoundingClientRect();
            programme.style.setProperty('--tr-frame-y',`${rect.top-box.top}px`);programme.style.setProperty('--tr-frame-h',`${rect.height}px`);
            if(moment>=0)programme.style.setProperty('--tr-turns',String(Number(programme.style.getPropertyValue('--tr-turns')||0)+(next>moment?1:-1)));
            moment=next;moments.forEach((entry,index)=>{entry.dataset.active=String(index===next);});
          }
        }
      }
      if(story&&sheets.length){
        const rect=story.getBoundingClientRect(),next=stepAt(top-rect.top,rect.height-height,sheets.length);
        if(next!==sheet){sheet=next;sheets.forEach((entry,index)=>{entry.dataset.place=index<next?'gone':index===next?'front':'under';entry.style.setProperty('--depth',String(Math.max(0,index-next)));});dots.forEach((dot,index)=>{if(index===next)dot.setAttribute('aria-current','step');else dot.removeAttribute('aria-current');});}
      }
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure);};
    const resize=()=>{
      if(day){
        let last=day.closest<HTMLElement>('[data-slide-id]'),next=last?.nextElementSibling as HTMLElement|null;
        while(next&&DAY_SECTIONS.includes(next.dataset.slideId??'')){last=next;next=next.nextElementSibling as HTMLElement|null;}
        if(last)day.style.setProperty('--tr-day',`${last.getBoundingClientRect().bottom-day.getBoundingClientRect().top}px`);
      }
      moment=-1;schedule();
    };
    pane.addEventListener('scroll',schedule,{passive:true});
    const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(resize);
    observer?.observe(pane);pane.querySelectorAll('[data-slide-id]').forEach(section=>observer?.observe(section));resize();
    return()=>{pane.removeEventListener('scroll',schedule);observer?.disconnect();cancelAnimationFrame(frame);};
  },[root,signature]);
}

export function useTimelessMotion(root:RefObject<HTMLElement|null>,enabled:boolean,signature:string,ambient=false){
  useSectionEntrance(root,enabled,signature,'tr');
  useStandingScenes(root,signature);
  useEffect(()=>{
    const shell=root.current,pane=shell?.querySelector<HTMLElement>('[data-scroll-reader]');
    if(!shell||!pane||!enabled||typeof IntersectionObserver==='undefined')return;
    let disposed=false;const sections=[...shell.querySelectorAll<HTMLElement>('[data-slide-id]')];
    const observer=new IntersectionObserver(entries=>{
      if(disposed)return;
      for(const entry of entries)(entry.target as HTMLElement).dataset.trVisible=entry.isIntersecting?'true':'false';
    },{root:pane,threshold:0});
    sections.forEach(section=>observer.observe(section));
    return()=>{disposed=true;observer.disconnect();sections.forEach(section=>section.removeAttribute('data-tr-visible'));};
  },[root,enabled,signature,ambient]);
}
