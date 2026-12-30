import {useEffect} from 'react';
import {aim,clamp,easeOut,travelAt} from './journey';
import {ENTRY,STROLL,between,enters,posesOf} from './world';

/** The arrival after the doors have opened, in seconds. */
const ARRIVAL=3.2;
type Item={el:HTMLElement;kind:string;was:string};
type Station={el:HTMLElement;items:Item[]};

/** How a thing comes to rest (`e` 0→1), and how it leaves again (`gone` 0→1). */
function pose(e:number,gone:number){return `translate3d(0,${(26*(1-e)-22*gone*gone).toFixed(2)}px,0) scale(${(1+.05*gone).toFixed(4)})`;}

/**
 * The guest walking through the palace. The page scrolls natively; the scroll only decides which stop to walk to, and
 * the walk keeps its own calm pace. When the page rests, its offset is quietly put on the stop's own mark (nothing on
 * the standing stage can move), so the next small scroll always means the next stop. Only the camera
 * moves, and only by transform and opacity.
 */
export function useCamera(stage:HTMLElement|null,signature:string){
  useEffect(()=>{
    const pane=stage?.closest<HTMLElement>('[data-scroll-reader]'),court=stage?.querySelector<HTMLElement>('.bs-room-court'),hall=stage?.querySelector<HTMLElement>('.bs-room-hall');if(!stage||!pane||!court||!hall)return;
    const legs=[...pane.querySelectorAll<HTMLElement>('[data-bs-leg]')];
    const stations:Station[]=[...stage.querySelectorAll<HTMLElement>('[data-bs-station]')].map(el=>({el,items:[...el.querySelectorAll<HTMLElement>('[data-bs-in]')].map(item=>({el:item,kind:item.dataset.bsIn!,was:''}))}));
    if(!stations.length)return;
    const poses=posesOf(stations.map(station=>station.el.dataset.bsStation!));
    let stops:number[]=[0],end=0,frame=0,before=0,idle:ReturnType<typeof setTimeout>|undefined;
    let clock=0,speed=0,target=0,touching=false,lastTop=pane.scrollTop;
    let arrival=document.documentElement.dataset.contohOpening==='closed'?0:ARRIVAL,open=arrival>0;

    function measure(){
      stops=[];const base=pane!.getBoundingClientRect().top-pane!.scrollTop,W=stage!.clientWidth||1,H=stage!.clientHeight||1;
      for(const leg of legs){const rect=leg.getBoundingClientRect(),count=Number(leg.dataset.bsLeg)||1;for(let i=0;i<count;i++)stops.push(Math.round(rect.top-base+rect.height*i/count));end=rect.bottom-base;}
      if(!stops.length)stops=[0];
      for(const {el} of stations){
        const body=el.querySelector<HTMLElement>('.bs-station-body');if(!body)continue;
        const room=Number(getComputedStyle(el).getPropertyValue('--room'))||.9;
        el.style.setProperty('--fit',Math.min(1,H*room/(body.offsetHeight||1),W*.96/(body.offsetWidth||1)).toFixed(3));
      }
    }
    function drawItems(station:Station,local:number,lead:number,entry:boolean){
      const count=station.items.length,start=entry?.8:Math.min(.56,.68-(count-1)*.04),span=entry?.15:.32;
      station.items.forEach((item,k)=>{
        let e=1,gone=0;
        if(lead<ARRIVAL)e=easeOut(clamp((lead-1.1-k*.2)/1.3));
        else if(local<0)e=easeOut(clamp((local+1-start-k*(entry?.02:.045))/span));
        if(local>0)gone=clamp((local-k*.015)/.2);
        const opacity=clamp(e*1.15)*(1-gone),rest=e===1&&gone===0;
        const now=rest?'rest':`${e.toFixed(3)}|${gone.toFixed(3)}`;
        if(now===item.was)return;item.was=now;
        item.el.style.opacity=rest?'':opacity.toFixed(3);item.el.style.transform=rest?'':pose(e,gone);
        const haze=item.kind==='text'?8*(1-e)+5*gone:0;item.el.style.filter=haze>.2?`blur(${haze.toFixed(1)}px)`:'';
      });
      const shade=station.el.querySelector<HTMLElement>('.bs-shade');if(shade)shade.style.opacity=(local<0?clamp((local+1-start)/span):1-clamp(local/.22)).toFixed(3);
    }
    function draw(){
      const from=Math.min(stations.length-1,Math.floor(clock)),to=Math.min(stations.length-1,from+1),at=between(poses[from]!,poses[to]!,clock-from);
      const near=at.court-(arrival<ARRIVAL?.06*(1-easeOut(clamp(arrival/ARRIVAL))):0);
      court!.style.transform=`scale(${near.toFixed(4)})`;hall!.style.transform=`translate3d(${at.x.toFixed(3)}%,0,0) scale(${at.hall.toFixed(4)})`;hall!.style.opacity=at.inside.toFixed(3);
      stations.forEach((station,index)=>{
        const local=clock-index,shown=Math.abs(local)<1,here=Math.abs(local)<.3;
        const near=String(shown);if(station.el.dataset.near!==near)station.el.dataset.near=near;
        if((station.el.dataset.here==='true')!==here)station.el.dataset.here=String(here);
        if(shown)drawItems(station,local,index===0?arrival:ARRIVAL,index>0&&enters(poses[index-1]!,poses[index]!)&&local<0);
      });
    }
    function tick(now:number){
      frame=0;const dt=before?Math.min(.05,(now-before)/1000):1/60;before=now;
      if(open&&arrival<ARRIVAL)arrival=Math.min(ARRIVAL,arrival+dt);
      const gap=target-clock;
      if(gap){
        const leg=Math.min(poses.length-2,Math.max(0,Math.floor(clock-(gap<0?1e-6:0)))),long=enters(poses[leg]!,poses[leg+1]!)?ENTRY:STROLL;
        const cruise=Math.sign(gap)*(1+1.3*Math.max(0,Math.abs(gap)-1))/long;
        speed+=(cruise-speed)*(1-Math.exp(-dt/.18));clock+=speed*dt;
        if((target-clock)*gap<=0){clock=target;speed=0;}
      }
      draw();
      if(clock!==target||arrival<ARRIVAL&&open)wake();else before=0;
    }
    function wake(){if(!frame)frame=requestAnimationFrame(tick);}
    /** Puts the resting page on the stop's mark; leaves the page alone once the reader has gone on past the last one. */
    function settle(){
      if(touching||pane!.scrollTop>stops[stops.length-1]!)return;
      const mark=stops[target]!;if(Math.abs(pane!.scrollTop-mark)>1)pane!.scrollTop=mark;lastTop=pane!.scrollTop;
    }
    function rest(){clearTimeout(idle);idle=setTimeout(settle,190);}
    function scrolled(){
      const top=pane!.scrollTop,moved=top-lastTop;lastTop=top;const covered=String(top>end+2);if(stage!.dataset.covered!==covered){stage!.dataset.covered=covered;}
      if(Math.abs(moved)<.6)return;
      const next=aim(travelAt(top,stops),Math.sign(moved),stations.length);
      if(next!==target){target=next;stage!.dataset.target=String(next);}
      if(top<end)wake();rest();
    }
    const down=()=>{touching=true;},up=()=>{touching=false;rest();};
    /** Keyboard readers: focus on a link at another stop brings the guest there. */
    const focused=(event:FocusEvent)=>{
      const element=event.target as HTMLElement;if(!element.matches(':focus-visible'))return;
      const index=stations.findIndex(station=>station.el.contains(element));if(index<0||index===target)return;
      target=index;pane!.scrollTop=stops[index]!;lastTop=pane!.scrollTop;stage!.scrollTop=0;stage!.scrollLeft=0;wake();
    };
    const opening=new MutationObserver(()=>{if(!open&&document.documentElement.dataset.contohOpening!=='closed'){open=true;before=0;wake();}});
    opening.observe(document.documentElement,{attributes:true,attributeFilter:['data-contoh-opening']});
    let size='';
    const refit=()=>{
      const now=[stage.clientWidth,stage.clientHeight,...stations.map(station=>station.el.querySelector<HTMLElement>('.bs-station-body')?.offsetHeight)].join();if(now===size)return;size=now;
      const held=target<stations.length-1||pane.scrollTop<=stops[stops.length-1]!;measure();
      if(held&&clock+target>0){pane.scrollTop=stops[target]!;lastTop=pane.scrollTop;}
      draw();
    };
    const observer=new ResizeObserver(refit);observer.observe(stage);stations.forEach(station=>{const body=station.el.querySelector('.bs-station-body');if(body)observer.observe(body);});
    measure();clock=target=aim(travelAt(pane.scrollTop,stops),0,stations.length);draw();if(open)wake();
    pane.addEventListener('scroll',scrolled,{passive:true});pane.addEventListener('touchstart',down,{passive:true});pane.addEventListener('touchend',up,{passive:true});pane.addEventListener('touchcancel',up,{passive:true});stage.addEventListener('focusin',focused);
    return()=>{
      cancelAnimationFrame(frame);clearTimeout(idle);opening.disconnect();observer.disconnect();
      pane.removeEventListener('scroll',scrolled);pane.removeEventListener('touchstart',down);pane.removeEventListener('touchend',up);pane.removeEventListener('touchcancel',up);stage.removeEventListener('focusin',focused);
      for(const station of stations)for(const item of station.items){item.el.style.opacity='';item.el.style.transform='';item.el.style.filter='';}
    };
  },[stage,signature]);
}
