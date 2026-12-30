import {useEffect,useRef,type RefObject} from 'react';
import {useSectionEntrance} from '../../../../../_shared/lib/useSectionEntrance';
import {usePrintPile} from '../../../../../_shared/lib/usePrintPile';
import {clamp} from './journey';

/**
 * Below the journey the paper lies still and the page scrolls over it.
 * `data-mr-drift` artwork floats a little against the scroll and bends in its draught, like the leaves in the journey.
 * `data-mr-scrub` gets `--p`, 0 when its top reaches the lower third of the screen and 1 when its foot does; its
 *   `[data-moment]` parts are marked once the thread has reached them.
 */
function useDraught(root:RefObject<HTMLElement|null>,enabled:boolean,signature:string){
  useEffect(()=>{
    const pane=root.current?.querySelector<HTMLElement>('[data-scroll-reader]');if(!pane)return;
    const still=!enabled||matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scrubs=[...pane.querySelectorAll<HTMLElement>('[data-mr-scrub]')].map(el=>({el,moments:[...el.querySelectorAll<HTMLElement>('[data-moment]')]}));
    if(still){for(const {el,moments} of scrubs){el.style.setProperty('--p','1');moments.forEach(moment=>{moment.dataset.moment='reached';});}return;}
    const leaves=[...pane.querySelectorAll<HTMLElement>('[data-mr-drift]')].map(el=>({el,home:el.parentElement!,depth:Number(el.dataset.mrDrift),bend:Number(el.dataset.bend)||0,turn:Number(el.dataset.turn)||0}));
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

/**
 * The cord with the prints. `pull` draws it one print further the way a hand does: it gathers way, runs, and eases to
 * rest; pulling again on the way simply carries it further. The cord travels with the prints, and each print hangs from
 * its clip: its foot stays behind when the cord sets off and swings past when it stops, one print after the other.
 */
export function useCord(track:RefObject<HTMLElement|null>,count:number){
  const pull=useRef<(step:number)=>void>(()=>{});
  useEffect(()=>{
    const node=track.current;if(!node)return;
    const prints=[...node.children] as HTMLElement[],cards=prints.map(print=>print.firstElementChild as HTMLElement),cord=node.parentElement!.querySelector<HTMLElement>('.mr-cord');
    const marks=()=>{const most=node.scrollWidth-node.clientWidth,first=prints[0]?.offsetLeft??0;return [...new Set(prints.map(print=>Math.min(most,print.offsetLeft-first)))];};
    const nearest=(at:number,list:number[])=>list.reduce((best,mark,index)=>Math.abs(mark-at)<Math.abs(list[best]!-at)?index:best,0);
    if(matchMedia('(prefers-reduced-motion: reduce)').matches||node.closest('[data-animation=off]')){
      pull.current=step=>{const list=marks();node.scrollLeft=list[Math.min(list.length-1,Math.max(0,nearest(node.scrollLeft,list)+step))]!;};return;
    }
    const state=prints.map(()=>({angle:0,speed:0,felt:0}));
    let frame=0,before=0,at=node.scrollLeft,seen=at,speed=0,hand=at,goal=at,gliding=false,tug=0;
    const tick=(now:number)=>{
      frame=0;const dt=before?Math.min(.034,(now-before)/1000):1/60;before=now;
      const was=at;
      if(gliding){
        // The hand sets off gently and the cord follows it on a critically damped spring.
        for(let i=0;i<4;i++){const h=dt/4;hand+=(goal-hand)*(1-Math.exp(-h*5.5));speed+=((hand-at)*64-speed*16)*h;at+=speed*h;}
        if(Math.abs(goal-at)<.15&&Math.abs(speed)<3){at=goal;speed=0;gliding=false;}
        node.scrollLeft=at;seen=node.scrollLeft;
        if(!gliding)node.style.scrollSnapType='';
      }else at=seen=node.scrollLeft;
      // What the scroll offset cannot show, less than a pixel, is made up here so the last stretch does not step.
      const rest=gliding?seen-at:0,way=Math.max(-1500,Math.min(1500,(at-was)/dt+tug));tug*=Math.exp(-dt*7);let moving=gliding||Math.abs(way)>2;
      prints.forEach((print,index)=>{
        const s=state[index]!,turn=Math.max(0,(print.offsetLeft-at)/(print.offsetWidth||1)),weight=1+index%3*.14;
        s.felt+=(way-s.felt)*(1-Math.exp(-dt*(11/(1+Math.min(3,turn)*.55))));
        for(let i=0;i<4;i++){const h=dt/4;s.speed+=((-s.felt*.0085-s.angle)*30/weight-s.speed*3.4)*h;s.angle+=s.speed*h;}
        if(Math.abs(s.angle)>.03||Math.abs(s.speed)>.1)moving=true;else if(!moving){s.angle=0;s.speed=0;s.felt=0;}
        cards[index]!.style.setProperty('--swing',`${s.angle.toFixed(3)}deg`);cards[index]!.style.translate=rest?`${rest.toFixed(2)}px ${(Math.abs(s.angle)*.25).toFixed(2)}px`:`0 ${(Math.abs(s.angle)*.25).toFixed(2)}px`;
      });
      if(cord)cord.style.transform=`translate3d(${(-(((at%720)+720)%720)).toFixed(2)}px,0,0)`;
      if(moving)wake();else before=0;
    };
    const wake=()=>{if(!frame)frame=requestAnimationFrame(tick);};
    pull.current=step=>{
      const list=marks(),from=gliding?goal:node.scrollLeft,next=Math.min(list.length-1,Math.max(0,nearest(from,list)+step));
      if(Math.abs(list[next]!-from)<1){tug=step*620;wake();return;}
      if(!gliding){at=hand=node.scrollLeft;speed=0;gliding=true;node.style.scrollSnapType='none';}
      goal=list[next]!;wake();
    };
    /** A finger, a wheel or a key takes the cord over at once. */
    const take=()=>{if(gliding){gliding=false;speed=0;node.style.scrollSnapType='';wake();}};
    const wheel=(event:WheelEvent)=>{if(Math.abs(event.deltaX)>Math.abs(event.deltaY)||event.shiftKey)take();};
    node.addEventListener('scroll',wake,{passive:true});node.addEventListener('pointerdown',take,{passive:true});node.addEventListener('keydown',take);node.addEventListener('wheel',wheel,{passive:true});
    return()=>{node.removeEventListener('scroll',wake);node.removeEventListener('pointerdown',take);node.removeEventListener('keydown',take);node.removeEventListener('wheel',wheel);cancelAnimationFrame(frame);node.style.scrollSnapType='';cards.forEach(card=>{card.style.translate='';card.style.removeProperty('--swing');});if(cord)cord.style.transform='';};
  },[track,count]);
  return pull;
}

export function useMerlotMotion(root:RefObject<HTMLElement|null>,enabled:boolean,signature:string){
  useSectionEntrance(root,enabled,signature,'mr');
  usePrintPile(root,enabled,signature);
  useDraught(root,enabled,signature);
}
