import {useEffect,type RefObject} from 'react';
import {useSectionEntrance} from '../../../../../_shared/lib/useSectionEntrance';

/** Which step of a standing scene the page has reached: `travel` is how far its track has passed the top of the screen. */
export function stepAt(travel:number,length:number,steps:number){
  if(steps<2||length<=0)return 0;
  return Math.min(steps-1,Math.max(0,Math.round(travel/length*(steps-1))));
}
/** Minutes since midnight in a time written by hand ("08.30", "9:00 WIB"); null when there is none. */
export function minutesOf(time:string){
  const match=/(\d{1,2})[.:](\d{2})/.exec(time);if(!match)return null;
  const hours=Number(match[1]),minutes=Number(match[2]);return hours<24&&minutes<60?hours*60+minutes:null;
}
/** The next angle of a clock hand: the shortest way round in the direction of travel, never a flurry of turns. */
export function handAngle(current:number,target:number,forward=true){
  const step=((target-current)%360+360)%360;return current+(forward||step===0?step:step-360);
}

/**
 * The scroll-led scenes.
 * `data-rh-scenes="a,b,c"` is a tall track whose `[data-stage]` child stands still; scrolling steps through the named
 *   scenes, and every `[data-at]` part is upcoming, active or passed.
 * `data-rh-scrub` gets `--p`, 0 when it enters from below and 1 when it has left at the top (things falling past).
 * `data-rh-hours` is the programme: the moment nearest the middle is active and its watch turns to that hour.
 */
function useStandingScenes(root:RefObject<HTMLElement|null>,enabled:boolean,signature:string){
  useEffect(()=>{
    const pane=root.current?.querySelector<HTMLElement>('[data-scroll-reader]');if(!pane)return;
    const still=!enabled||matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tracks=[...pane.querySelectorAll<HTMLElement>('[data-rh-scenes]')].map(track=>({track,names:track.dataset.rhScenes!.split(','),scene:track.querySelector<HTMLElement>('[data-stage]')!,parts:[...track.querySelectorAll<HTMLElement>('[data-at]')],step:-1}));
    const scrubs=[...pane.querySelectorAll<HTMLElement>('[data-rh-scrub]')],hours=pane.querySelector<HTMLElement>('[data-rh-hours]');
    const moments=hours?[...hours.querySelectorAll<HTMLElement>('li')]:[];
    let frame=0,moment=-1,hour=0,minute=0;
    const measure=()=>{
      frame=0;const top=pane.getBoundingClientRect().top,height=pane.clientHeight;
      for(const entry of tracks){
        const rect=entry.track.getBoundingClientRect(),step=stepAt(top-rect.top,rect.height-height,entry.names.length);
        if(step===entry.step)continue;
        entry.step=step;entry.scene.dataset.stage=entry.names[step];
        for(const part of entry.parts){const at=part.dataset.at!.split(' ').map(name=>entry.names.indexOf(name));part.dataset.state=step<Math.min(...at)?'upcoming':step>Math.max(...at)?'passed':'active';}
      }
      if(!still)for(const scrub of scrubs){
        const rect=scrub.getBoundingClientRect();
        if(rect.top<top+height+80&&rect.bottom>top-80)scrub.style.setProperty('--p',Math.min(1,Math.max(0,(top+height-rect.top)/(rect.height+height))).toFixed(4));
      }
      if(hours&&moments.length){
        const box=hours.getBoundingClientRect();
        if(moment<0||box.top<top+height&&box.bottom>top){
          let next=0,best=Infinity;
          moments.forEach((item,index)=>{const rect=item.getBoundingClientRect(),distance=Math.abs((rect.top+rect.bottom)/2-top-height*.5);if(distance<best){best=distance;next=index;}});
          if(next!==moment){
            const minutes=Number(moments[next]!.dataset.minutes||NaN),forward=next>moment;moment=next;
            moments.forEach((item,index)=>{item.dataset.active=String(index===next);});
            if(Number.isFinite(minutes)){hour=handAngle(hour,minutes*.5%360,forward);minute=handAngle(minute,minutes%60*6,forward);hours.style.setProperty('--hour',`${hour}deg`);hours.style.setProperty('--minute',`${minute}deg`);}
          }
        }
      }
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure);};
    pane.addEventListener('scroll',schedule,{passive:true});
    const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(schedule);
    observer?.observe(pane);pane.querySelectorAll('[data-slide-id]').forEach(section=>observer?.observe(section));measure();
    return()=>{pane.removeEventListener('scroll',schedule);observer?.disconnect();cancelAnimationFrame(frame);};
  },[root,enabled,signature]);
}

/** Moves the reader to one scene of a standing track. */
export function goToScene(from:HTMLElement,name:string){
  const track=from.closest<HTMLElement>('[data-rh-scenes]'),pane=from.closest<HTMLElement>('[data-scroll-reader]');if(!track||!pane)return;
  const names=track.dataset.rhScenes!.split(','),length=track.offsetHeight-pane.clientHeight;
  const start=track.getBoundingClientRect().top-pane.getBoundingClientRect().top+pane.scrollTop;
  pane.scrollTo({top:start+length*names.indexOf(name)/(names.length-1),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}

export function useRoseHourMotion(root:RefObject<HTMLElement|null>,enabled:boolean,signature:string){
  useSectionEntrance(root,enabled,signature,'rh');
  useStandingScenes(root,enabled,signature);
  useEffect(()=>{
    const shell=root.current,pane=shell?.querySelector<HTMLElement>('[data-scroll-reader]');
    if(!shell||!pane||!enabled||typeof IntersectionObserver==='undefined')return;
    const sections=[...shell.querySelectorAll<HTMLElement>('[data-slide-id]')];
    const observer=new IntersectionObserver(entries=>{for(const entry of entries)(entry.target as HTMLElement).dataset.rhVisible=entry.isIntersecting?'true':'false';},{root:pane,threshold:0});
    sections.forEach(section=>observer.observe(section));
    return()=>{observer.disconnect();sections.forEach(section=>section.removeAttribute('data-rh-visible'));};
  },[root,enabled,signature]);
}
