import {useEffect,type RefObject} from 'react';
import {useSectionEntrance} from '../../../../../_shared/lib/useSectionEntrance';
import {clamp} from './journey';

/**
 * Below the journey the paper lies still and the page scrolls over it.
 * `data-bs-drift` artwork floats a little against the scroll and bends in its draught, like the leaves in the journey.
 * `data-bs-scrub` gets `--p`, 0 when its top reaches the lower third of the screen and 1 when its foot does; its
 *   `[data-moment]` parts are marked once the thread has reached them.
 */
function useDraught(root:RefObject<HTMLElement|null>,enabled:boolean,signature:string){
  useEffect(()=>{
    const pane=root.current?.querySelector<HTMLElement>('[data-scroll-reader]');if(!pane)return;
    const still=!enabled||matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scrubs=[...pane.querySelectorAll<HTMLElement>('[data-bs-scrub]')].map(el=>({el,moments:[...el.querySelectorAll<HTMLElement>('[data-moment]')]}));
    if(still){for(const {el,moments} of scrubs){el.style.setProperty('--p','1');moments.forEach(moment=>{moment.dataset.moment='reached';});}return;}
    const leaves=[...pane.querySelectorAll<HTMLElement>('[data-bs-drift]')].map(el=>({el,home:el.parentElement!,depth:Number(el.dataset.bsDrift),bend:Number(el.dataset.bend)||0,turn:Number(el.dataset.turn)||0}));
    let frame=0,last=pane.scrollTop,wind=0,gust=0;
    const measure=()=>{
      frame=0;const view=pane.getBoundingClientRect(),height=view.height||1,top=pane.scrollTop,push=Math.max(-7,Math.min(7,(top-last)*.11));last=top;
      gust=(gust+(push-wind)*.06)*.87;wind+=gust;
      for(const leaf of leaves){
        const rect=leaf.home.getBoundingClientRect();if(rect.top>view.bottom+240||rect.bottom<view.top-240)continue;
        const offset=((rect.top+rect.bottom)/2-view.top-height/2)/height;
        leaf.el.style.transform=`translate3d(0,${(Math.max(-1.4,Math.min(1.4,offset))*leaf.depth*height*.32).toFixed(1)}px,0) rotate(${(leaf.turn+wind*leaf.bend).toFixed(2)}deg)`;
      }
      for(const {el,moments} of scrubs){
        const rect=el.getBoundingClientRect();if(rect.top>view.bottom||rect.bottom<view.top)continue;
        const p=clamp((view.top+height*.62-rect.top)/rect.height),line=rect.top+rect.height*p;el.style.setProperty('--p',p.toFixed(4));
        for(const moment of moments){const reached=moment.getBoundingClientRect().top+14<line?'reached':'ahead';if(moment.dataset.moment!==reached)moment.dataset.moment=reached;}
      }
      if(Math.abs(wind)>.03||Math.abs(gust)>.03)schedule();
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure);};
    pane.addEventListener('scroll',schedule,{passive:true});const observer=new ResizeObserver(schedule);observer.observe(pane);measure();
    return()=>{pane.removeEventListener('scroll',schedule);observer.disconnect();cancelAnimationFrame(frame);leaves.forEach(leaf=>{leaf.el.style.transform='';});};
  },[root,enabled,signature]);
}


export function useBalairungMotion(root:RefObject<HTMLElement|null>,enabled:boolean,signature:string){
  useSectionEntrance(root,enabled,signature,'bs');
  useDraught(root,enabled,signature);
}
