import {useEffect} from 'react';
import {aim,clamp,easeInOut,easeOut,placeOf,travelAt} from './journey';

/** One flight, and the arrival after the opening, in seconds. */
const FLIGHT=2.5,ARRIVAL=3;
const TILE_X=640,TILE_Y=426;
type Item={el:HTMLElement;kind:string;tilt:number;was:string};
type Leaf={el:HTMLElement;depth:number;bend:number;turn:number};
type Station={el:HTMLElement;x:number;y:number;items:Item[];leaves:Leaf[];shown?:boolean};

/** How each kind of thing comes to rest on the paper (`e` 0→1), and how it leaves again (`gone` 0→1). */
function pose(kind:string,tilt:number,e:number,gone:number){
  const lift=-26*gone*gone,rest=1-e;
  if(kind==='photo')return `translate3d(0,${(-74*rest+lift).toFixed(2)}px,0) rotate(${(tilt+10*rest).toFixed(2)}deg) scale(${(1+.12*rest).toFixed(4)})`;
  if(kind==='card')return `translate3d(0,${(90*rest+lift).toFixed(2)}px,0) rotate(${(tilt-5*rest).toFixed(2)}deg) scale(${(1-.03*rest).toFixed(4)})`;
  if(kind==='turn')return `translate3d(0,${lift.toFixed(2)}px,0) rotate(${(-50*rest).toFixed(2)}deg) scale(${(1-.28*rest).toFixed(4)})`;
  return `translate3d(0,${(30*rest+lift).toFixed(2)}px,0)`;
}

/**
 * The camera over the paper. The page scrolls natively; the scroll only decides which station to fly to, and the flight
 * keeps its own calm pace: pull back, lean, glide, settle, while leaves close to the lens pass by. When the page rests,
 * its offset is quietly put on the station's own mark (nothing on the standing stage can move), so the next small scroll
 * always means the next station.
 */
export function useCamera(stage:HTMLElement|null,signature:string){
  useEffect(()=>{
    const pane=stage?.closest<HTMLElement>('[data-scroll-reader]');if(!stage||!pane)return;
    const legs=[...pane.querySelectorAll<HTMLElement>('[data-mr-leg]')];
    const paper=stage.querySelector<HTMLElement>('.mr-world-paper')!,veil=stage.querySelector<HTMLElement>('.mr-veil'),near=[...stage.querySelectorAll<HTMLElement>('.mr-near')];
    const stations:Station[]=[...stage.querySelectorAll<HTMLElement>('[data-mr-station]')].map((el,index)=>{
      const [x,y]=placeOf(index);
      return {el,x,y,
        items:[...el.querySelectorAll<HTMLElement>('[data-mr-in]')].map(item=>({el:item,kind:item.dataset.mrIn!,tilt:Number(item.dataset.tilt)||0,was:''})),
        leaves:[...el.querySelectorAll<HTMLElement>('[data-mr-depth]')].map(leaf=>({el:leaf,depth:Number(leaf.dataset.mrDepth),bend:Number(leaf.dataset.bend)||0,turn:Number(leaf.dataset.turn)||0}))};
    });
    if(!stations.length)return;
    let W=1,H=1,stops:number[]=[0],end=0,frame=0,before=0,idle:ReturnType<typeof setTimeout>|undefined;
    let clock=0,speed=0,target=0,wind=0,gust=0,camX=0,camY=0,camOK=false,touching=false,lastTop=pane.scrollTop;
    let arrival=document.documentElement.dataset.contohOpening==='closed'?0:ARRIVAL,open=arrival>0;

    function measure(){
      W=stage!.clientWidth||1;H=stage!.clientHeight||1;stops=[];
      const base=pane!.getBoundingClientRect().top-pane!.scrollTop;
      for(const leg of legs){const rect=leg.getBoundingClientRect(),count=Number(leg.dataset.mrLeg)||1;for(let i=0;i<count;i++)stops.push(Math.round(rect.top-base+rect.height*i/count));end=rect.bottom-base;}
      if(!stops.length)stops=[0];
      paper.style.width=`${Math.ceil((W*1.7+TILE_X*2)/TILE_X)*TILE_X}px`;paper.style.height=`${Math.ceil((H*1.7+TILE_Y*2)/TILE_Y)*TILE_Y}px`;
      for(const station of stations){
        const body=station.el.querySelector<HTMLElement>('.mr-station-body');if(!body)continue;
        station.el.style.setProperty('--fit',Math.min(1,H*.87/(body.offsetHeight||1),W*.95/(body.offsetWidth||1)).toFixed(3));
      }
      camOK=false;
    }
    function drawItems(station:Station,local:number,lead:number){
      const count=station.items.length,start=Math.min(.46,.62-(count-1)*.05);
      station.items.forEach((item,k)=>{
        let e=1,gone=0;
        if(lead<ARRIVAL)e=easeOut(clamp((lead-.75-k*.16)/1.1));
        else if(local<0)e=easeOut(clamp((local+1-start-k*.05)/.34));
        else if(local>0)gone=clamp((local-k*.02)/.24);
        const opacity=clamp(e*1.15)*(1-gone),rest=e===1&&gone===0;
        const now=rest?'rest':`${pose(item.kind,item.tilt,e,gone)}|${opacity.toFixed(3)}`;
        if(now===item.was)return;item.was=now;
        item.el.style.opacity=rest?'':opacity.toFixed(3);
        item.el.style.transform=rest?'':pose(item.kind,item.tilt,e,gone);
        const haze=item.kind==='text'?9*(1-e)+6*gone:0;item.el.style.filter=haze>.2?`blur(${haze.toFixed(1)}px)`:'';
      });
    }
    function draw(dt:number){
      const from=Math.min(stations.length-1,Math.floor(clock)),to=Math.min(stations.length-1,from+1),f=clock-from,glide=easeInOut(f);
      const a=stations[from]!,b=stations[to]!,dx=b.x-a.x,dy=b.y-a.y,sideways=Math.abs(dx)>=Math.abs(dy);
      const swell=(1-Math.cos(2*Math.PI*f))/2,odd=from%2===0;
      let scale=1-(sideways?.17:.25)*swell,lean=(sideways?Math.sign(dx)*2:odd?-1.6:1.6)*swell;
      let x=(a.x+dx*glide+.5)*W,y=(a.y+dy*glide+.5)*H;
      if(arrival<ARRIVAL){const left=1-easeOut(clamp(arrival/ARRIVAL));scale*=1+.46*left;lean-=2.2*left;y-=H*.32*left;}
      // Leaves lag behind the camera like something light on a table when a hand passes over it.
      if(dt>0&&camOK){
        const vx=(x-camX)/W/dt,vy=(y-camY)/H/dt,push=Math.max(-8,Math.min(8,(vy*.6-vx)*9)),steps=Math.max(1,Math.round(dt*60));
        for(let i=0;i<steps;i++){gust=(gust+(push-wind)*.05)*.87;wind+=gust;}
      }
      camX=x;camY=y;camOK=true;
      const lens=`translate3d(${W/2}px,${H/2}px,0) rotate(${lean.toFixed(3)}deg) scale(${scale.toFixed(4)})`,still=f===0&&arrival>=ARRIVAL;
      const mod=(value:number,size:number)=>((value%size)+size)%size;
      paper.style.transform=`${lens} translate3d(calc(-50% - ${mod(x,TILE_X).toFixed(2)}px),calc(-50% - ${mod(y,TILE_Y).toFixed(2)}px),0)`;
      stations.forEach((station,index)=>{
        const left=station.x*W-x,top=station.y*H-y,shown=Math.abs(left+W/2)<W*1.75&&Math.abs(top+H/2)<H*1.75;
        if(shown!==station.shown){station.shown=shown;station.el.dataset.near=String(shown);}
        const here=Math.abs(clock-index)<.3;if((station.el.dataset.here==='true')!==here)station.el.dataset.here=String(here);
        if(!shown){if(station.items[0]?.was!=='away')station.items.forEach(item=>{item.was='away';item.el.style.opacity='0';});return;}
        station.el.style.transform=still&&index===from?'none':`${lens} translate3d(${left.toFixed(2)}px,${top.toFixed(2)}px,0)`;
        for(const leaf of station.leaves)leaf.el.style.transform=`translate3d(${((left+W/2)*leaf.depth).toFixed(1)}px,${((top+H/2)*leaf.depth).toFixed(1)}px,0) rotate(${(leaf.turn+wind*leaf.bend).toFixed(2)}deg)`;
        drawItems(station,clock-index,index===0?arrival:ARRIVAL);
      });
      // The leaves close to the lens: they cross the picture against the camera, out of focus.
      near.forEach((leaf,index)=>{
        const mine=index===from%near.length&&f>0,alpha=mine?.92*clamp((f-.1)/.24)*clamp((.9-f)/.26):0;
        if(leaf.style.opacity!==alpha.toFixed(3))leaf.style.opacity=alpha.toFixed(3);
        leaf.style.visibility=alpha>0?'visible':'hidden';if(!alpha)return;
        const sway=Math.sign(dx)||1,drop=Math.sign(dy)||1;
        const px=sideways?sway*(.95-2.4*glide)*W:(odd?.24:-.2)*W,py=sideways?(odd?-.14:.16)*H:drop*(1.05-2.5*glide)*H;
        leaf.style.transform=`translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) translate(-50%,-50%) rotate(${((odd?-14:20)-(sideways?sway:-1)*12*glide).toFixed(2)}deg) scale(1.7)`;
      });
      if(veil){const light=.26*Math.sin(Math.PI*f);veil.style.opacity=light.toFixed(3);veil.style.transform=`translate3d(${((.5-f)*dx*W).toFixed(1)}px,${((.5-f)*dy*.6*H).toFixed(1)}px,0)`;}
    }
    function tick(now:number){
      frame=0;const dt=before?Math.min(.05,(now-before)/1000):1/60;before=now;
      if(open&&arrival<ARRIVAL)arrival=Math.min(ARRIVAL,arrival+dt);
      const gap=target-clock;
      if(gap){
        const cruise=Math.sign(gap)*(1+.75*Math.max(0,Math.abs(gap)-1))/FLIGHT;
        speed+=(cruise-speed)*(1-Math.exp(-dt/.16));clock+=speed*dt;
        if((target-clock)*gap<=0){clock=target;speed=0;}
      }
      draw(dt);
      if(clock!==target||arrival<ARRIVAL&&open||Math.abs(wind)>.03||Math.abs(gust)>.03)wake();
      else{before=0;if(wind){wind=0;gust=0;draw(0);}}
    }
    function wake(){if(!frame)frame=requestAnimationFrame(tick);}
    /** Puts the resting page on the station's mark; leaves the page alone once the reader has gone on past the last one. */
    function settle(){
      if(touching||pane!.scrollTop>stops[stops.length-1]!)return;
      const mark=stops[target]!;if(Math.abs(pane!.scrollTop-mark)>1)pane!.scrollTop=mark;lastTop=pane!.scrollTop;
    }
    function rest(){clearTimeout(idle);idle=setTimeout(settle,190);}
    function scrolled(){
      const top=pane!.scrollTop,moved=top-lastTop;lastTop=top;stage!.dataset.covered=String(top>end+2);
      if(Math.abs(moved)<.6)return;
      const next=aim(travelAt(top,stops),Math.sign(moved),stations.length);
      if(next!==target){target=next;stage!.dataset.target=String(next);}
      if(top<end)wake();rest();
    }
    const down=()=>{touching=true;},up=()=>{touching=false;rest();};
    /** Keyboard readers: focus on a link in another station brings the camera there. */
    const focused=(event:FocusEvent)=>{
      const element=event.target as HTMLElement;if(!element.matches(':focus-visible'))return;
      const index=stations.findIndex(station=>station.el.contains(element));if(index<0||index===target)return;
      target=index;pane!.scrollTop=stops[index]!;lastTop=pane!.scrollTop;stage!.scrollTop=0;stage!.scrollLeft=0;wake();
    };
    const opening=new MutationObserver(()=>{if(!open&&document.documentElement.dataset.contohOpening!=='closed'){open=true;before=0;wake();}});
    opening.observe(document.documentElement,{attributes:true,attributeFilter:['data-contoh-opening']});
    let size='';
    const refit=()=>{
      const now=[stage.clientWidth,stage.clientHeight,...stations.map(station=>station.el.querySelector<HTMLElement>('.mr-station-body')?.offsetHeight)].join();if(now===size)return;size=now;
      const held=target<stations.length-1||pane.scrollTop<=stops[stops.length-1]!;measure();
      if(held&&clock+target>0){pane.scrollTop=stops[target]!;lastTop=pane.scrollTop;}
      draw(0);
    };
    const observer=new ResizeObserver(refit);observer.observe(stage);stations.forEach(station=>{const body=station.el.querySelector('.mr-station-body');if(body)observer.observe(body);});
    measure();clock=target=aim(travelAt(pane.scrollTop,stops),0,stations.length);draw(0);if(open)wake();
    pane.addEventListener('scroll',scrolled,{passive:true});pane.addEventListener('touchstart',down,{passive:true});pane.addEventListener('touchend',up,{passive:true});pane.addEventListener('touchcancel',up,{passive:true});stage.addEventListener('focusin',focused);
    return()=>{
      cancelAnimationFrame(frame);clearTimeout(idle);opening.disconnect();observer.disconnect();
      pane.removeEventListener('scroll',scrolled);pane.removeEventListener('touchstart',down);pane.removeEventListener('touchend',up);pane.removeEventListener('touchcancel',up);stage.removeEventListener('focusin',focused);
      for(const station of stations){station.el.removeAttribute('style');for(const item of station.items){item.el.style.opacity='';item.el.style.transform='';item.el.style.filter='';}for(const leaf of station.leaves)leaf.el.style.transform='';}
    };
  },[stage,signature]);
}
