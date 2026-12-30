import {useEffect,type RefObject} from 'react';

/** Time (ms) the old shot needs to leave; the CSS exits (`pm-leave`, the picture's fade) are never longer. */
export const CHANGE=1300;
/** After a step the next one is accepted once this much (ms) has passed, so one gesture is always one shot. */
export const REST=850;

/** The shot on screen for a scroll position: the last one whose start has been reached. */
export function shotAt(starts:readonly number[],top:number,screen:number):number{
  let current=0;
  starts.forEach((start,index)=>{if(start<=top+screen*.1)current=index;});
  return current;
}
/** How far (px) the garden must sink so words ending at `bottom` stay in the sky; at most 30% of the screen. */
export const sinkFor=(bottom:number,screen:number,horizon:number)=>Math.round(Math.min(screen*.3,Math.max(0,bottom+14-(screen-horizon))));

/** Whether something between the touched element and its shot can itself still scroll in this direction. */
function canScroll(target:EventTarget|null,hold:HTMLElement|undefined,way:number):boolean{
  for(let node=target instanceof Element?target as HTMLElement:null;node&&hold?.contains(node);node=node.parentElement){
    const room=node.scrollHeight-node.clientHeight;
    if(room>1&&/auto|scroll/.test(getComputedStyle(node).overflowY)&&(way>0?node.scrollTop<room-1:node.scrollTop>1))return true;
  }
  return false;
}

/**
 * Plays the page as a film. Every `.pm-scene` is a shot fixed to the screen; nothing on the page ever scrolls past.
 * One swipe, wheel turn or arrow key goes to the next or previous shot, and a shot taller than the screen first scrolls
 * inside itself. At a change the old words and the old garden dissolve while a bank of mist drifts across, and the
 * pieces of the new garden come in one after another (`data-show`, `data-pm-live`: on | out | off). The reader behind
 * the shots is only moved along so progress, links and anchors stay right; scrolling it from elsewhere changes the shot.
 * Without motion the shots simply cut. `pm-shot` is fired on the shell whenever a shot begins.
 */
export function useFilm(root:RefObject<HTMLElement|null>,signature:string){
  useEffect(()=>{
    const shell=root.current,pane=shell?.querySelector<HTMLElement>('[data-scroll-reader]');
    if(!shell||!pane)return;
    const scenes=[...pane.querySelectorAll<HTMLElement>('.pm-scene')],holds=scenes.map(scene=>scene.querySelector<HTMLElement>('.pm-hold')!);
    const paintings=[...shell.querySelectorAll<HTMLElement>('[data-pm-painting]')];
    if(!scenes.length)return;
    const still=matchMedia('(prefers-reduced-motion: reduce)');
    let live=-1,starts:number[]=[],frame=0,timer=0,until=0;
    const paintingOf=(index:number)=>paintings.find(painting=>painting.dataset.pmPainting===scenes[index]?.dataset.pmScene);
    function sink(index:number){
      const painting=paintingOf(index),picture=painting?.querySelector<HTMLElement>('.pm-composition'),body=holds[index]?.querySelector<HTMLElement>('.pm-body');
      if(!painting||!picture)return;
      const horizon=parseFloat(getComputedStyle(painting).getPropertyValue('--horizon'))||0;
      painting.style.setProperty('--sink',`${body&&(scenes[index]!.hasAttribute('data-pm-sky')||holds[index]!.classList.contains('pm-person'))?sinkFor(body.offsetTop+body.offsetHeight,pane!.clientHeight,picture.clientWidth*horizon/100):0}px`);
    }
    function settle(){
      clearTimeout(timer);timer=0;
      scenes.forEach((scene,index)=>{scene.dataset.pmLive=index===live?'on':'off';});
      const shown=paintingOf(live);paintings.forEach(painting=>{painting.dataset.show=painting===shown?'on':'off';});
    }
    function cut(next:number){
      const last=live,before=paintingOf(last),after=paintingOf(next);
      settle();live=next;
      if(last>=0){
        holds[last]!.querySelectorAll('video').forEach(video=>video.pause());
        holds[next]!.scrollTop=next<last?holds[next]!.scrollHeight:0;
        shell!.dataset.pmWay=next>last?'on':'back';
        if(before!==after)shell!.dataset.pmMist=shell!.dataset.pmMist==='a'?'b':'a';
      }
      settle();sink(next);
      if(last>=0&&!still.matches&&shell!.dataset.animation!=='off'){
        scenes[last]!.dataset.pmLive='out';
        if(before&&before!==after)before.dataset.show='out';
        timer=window.setTimeout(settle,CHANGE);
      }
      /* The camera's last stretch belongs to the greeting; the cover itself ends before it. */
      shell!.toggleAttribute('data-pm-moved',next>0);
      shell!.dataset.pmShot=scenes[next]!.dataset.pmScene;
      shell!.dispatchEvent(new CustomEvent('pm-shot',{detail:scenes[next]}));
    }
    /** Goes to a shot; false when there is none in that direction. */
    function go(next:number):boolean{
      if(next<0||next>=scenes.length||next===live)return false;
      until=performance.now()+(still.matches?200:REST);
      pane!.scrollTo({top:starts[next],behavior:'instant'});cut(next);
      return true;
    }
    function read(){frame=0;const next=shotAt(starts,pane!.scrollTop,pane!.clientHeight);if(next!==live)cut(next);}
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(read);};
    function measure(){
      shell!.style.setProperty('--pm-vh',`${pane!.clientHeight}px`);
      const top=pane!.getBoundingClientRect().top-pane!.scrollTop;
      starts=scenes.map(scene=>scene.getBoundingClientRect().top-top);
      if(live>=0){pane!.scrollTo({top:starts[live],behavior:'instant'});sink(live);}
    }

    const busy=(target:EventTarget|null)=>target instanceof Element&&target.closest('dialog')!==null;
    /* Wheel: one turn (with all of its glide) is one shot. */
    let wheeled=0,sum=0,spent=false;
    function onWheel(event:WheelEvent){
      if(busy(event.target)||event.ctrlKey||Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
      const now=performance.now(),way=Math.sign(event.deltaY),turn=event.deltaY*(event.deltaMode===1?24:event.deltaMode===2?400:1);
      if(now-wheeled>160||(now>until+250&&Math.abs(turn)>=80)){sum=0;spent=false;}
      wheeled=now;
      if(canScroll(event.target,holds[live],way)){spent=true;return;}
      event.preventDefault();
      if(spent||now<until)return;
      sum+=turn;
      if(Math.abs(sum)>=30){spent=true;go(live+Math.sign(sum));}
    }
    /* Touch: a swipe answers while the finger is still moving. */
    let touch:{x:number;y:number;up:boolean;down:boolean}|null=null;
    function onTouchStart(event:TouchEvent){
      const point=event.touches[0];
      touch=event.touches.length===1&&point&&!busy(event.target)?{x:point.clientX,y:point.clientY,up:canScroll(event.target,holds[live],-1),down:canScroll(event.target,holds[live],1)}:null;
    }
    function onTouchMove(event:TouchEvent){
      const point=event.touches[0];
      if(!touch||!point||event.touches.length>1||performance.now()<until)return;
      const down=touch.y-point.clientY,across=touch.x-point.clientX;
      if(Math.abs(across)>24&&Math.abs(across)>Math.abs(down)){touch=null;return;}
      if(Math.abs(down)<44)return;
      const free=!(down>0?touch.down:touch.up);touch=null;
      if(free)go(live+Math.sign(down));
    }
    const onTouchEnd=()=>{touch=null;};
    function onKey(event:KeyboardEvent){
      const target=event.target as Element|null;
      if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||busy(target)||target?.closest?.('input,textarea,select,video,[contenteditable]'))return;
      const way=({ArrowDown:1,PageDown:1,ArrowUp:-1,PageUp:-1} as Record<string,number>)[event.key]??(event.key===' '&&!target?.closest?.('button,a')?(event.shiftKey?-1:1):0);
      const next=event.key==='Home'?0:event.key==='End'?scenes.length-1:way?live+way:-1;
      if(!way&&event.key!=='Home'&&event.key!=='End')return;
      const hold=holds[live];
      if(way&&canScroll(hold??null,hold,way)){hold!.scrollBy({top:way*hold!.clientHeight*.6,behavior:still.matches?'instant':'smooth'});event.preventDefault();return;}
      event.preventDefault();
      if(performance.now()>=until)go(next);
    }
    const onClick=(event:MouseEvent)=>{if((event.target as Element).closest?.('[data-pm-next]'))go(live+1);};
    /* Keyboard focus may land in a shot that is not on screen yet: go to it. */
    const onFocus=(event:FocusEvent)=>{const index=scenes.findIndex(scene=>scene.contains(event.target as Node));if(index>=0)go(index);};

    shell.dataset.film='on';measure();read();
    const resize=typeof ResizeObserver==='undefined'?null:new ResizeObserver(measure);
    resize?.observe(pane);holds.forEach(hold=>{const body=hold.querySelector('.pm-body');if(body)resize?.observe(body);});
    pane.addEventListener('scroll',schedule,{passive:true});pane.addEventListener('focusin',onFocus);
    shell.addEventListener('wheel',onWheel,{passive:false});shell.addEventListener('click',onClick);
    shell.addEventListener('touchstart',onTouchStart,{passive:true});shell.addEventListener('touchmove',onTouchMove,{passive:true});
    shell.addEventListener('touchend',onTouchEnd);shell.addEventListener('touchcancel',onTouchEnd);document.addEventListener('keydown',onKey);
    return()=>{
      resize?.disconnect();pane.removeEventListener('scroll',schedule);pane.removeEventListener('focusin',onFocus);
      shell.removeEventListener('wheel',onWheel);shell.removeEventListener('click',onClick);
      shell.removeEventListener('touchstart',onTouchStart);shell.removeEventListener('touchmove',onTouchMove);
      shell.removeEventListener('touchend',onTouchEnd);shell.removeEventListener('touchcancel',onTouchEnd);document.removeEventListener('keydown',onKey);
      cancelAnimationFrame(frame);clearTimeout(timer);delete shell.dataset.film;delete shell.dataset.pmWay;scenes.forEach(scene=>{delete scene.dataset.pmLive;});
    };
  },[root,signature]);
}
