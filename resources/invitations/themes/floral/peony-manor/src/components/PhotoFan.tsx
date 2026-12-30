import {useRef,useState,type CSSProperties,type PointerEvent} from 'react';
import type {Locale} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import Photo from './Photo';
import {Plant,reveal} from './Stationery';

/** Signed distance from the front print, the short way round the pile. */
export function fanOffset(index:number,current:number,count:number):number{
  const ahead=((index-current)%count+count)%count;
  return ahead>count/2?ahead-count:ahead;
}
const REACH=2,PULL=44;

/**
 * The portraits as a hand of paper prints fanned over the garden: one in front, its neighbours leaning out behind it,
 * peonies resting on the corner. A swipe, the arrows, the arrow keys or a tap on a neighbour turns to the next print;
 * a tap on the front print enlarges it. Only prints near the front load their picture, so large galleries stay light.
 */
export default function PhotoFan({photos,openPhoto,locale,fallback,caption}:{photos:{src:string;alt:string}[];openPhoto:(index:number,trigger:HTMLButtonElement)=>void;locale:Locale;fallback:string;caption:string}){
  const t=getCopy(locale),en=locale==='en',count=photos.length,[current,setCurrent]=useState(0);
  const stage=useRef<HTMLDivElement>(null),pull=useRef<{x:number;y:number;id:number;moved:boolean}|null>(null),swiped=useRef(false);
  const front=Math.min(current,Math.max(0,count-1)),turn=(step:number)=>setCurrent((front+step+count)%count);
  function move(event:PointerEvent<HTMLDivElement>){
    const start=pull.current;if(!start||start.id!==event.pointerId||count<2)return;
    const dx=event.clientX-start.x;
    if(!start.moved&&Math.abs(dx)>8&&Math.abs(dx)>Math.abs(event.clientY-start.y)){start.moved=true;stage.current?.setPointerCapture(start.id);stage.current?.setAttribute('data-pulling','');}
    if(start.moved)stage.current?.style.setProperty('--pull',`${dx}px`);
  }
  function release(event:PointerEvent<HTMLDivElement>,commit:boolean){
    const start=pull.current;pull.current=null;
    stage.current?.removeAttribute('data-pulling');stage.current?.style.removeProperty('--pull');
    if(!start?.moved)return;
    swiped.current=true;setTimeout(()=>{swiped.current=false;},0);
    const dx=event.clientX-start.x;if(commit&&Math.abs(dx)>PULL)turn(dx<0?1:-1);
  }
  return <>
    <div className="pm-fan" ref={stage} tabIndex={0} role="region" aria-roledescription={en?'carousel':'korsel'} aria-label={en?'Swipe photo gallery':'Galeri foto yang dapat digeser'} {...reveal('fade')}
      onPointerDown={event=>{if(event.isPrimary&&event.button===0)pull.current={x:event.clientX,y:event.clientY,id:event.pointerId,moved:false};}} onPointerMove={move} onPointerUp={event=>release(event,true)} onPointerCancel={event=>release(event,false)}
      onKeyDown={event=>{if(count>1&&(event.key==='ArrowLeft'||event.key==='ArrowRight')){event.preventDefault();turn(event.key==='ArrowRight'?1:-1);}}}>
      {photos.map((photo,index)=>{const offset=fanOffset(index,front,count),isFront=offset===0,near=Math.abs(offset)<=REACH;
        return <button type="button" key={`${photo.src}-${index}`} data-photo={index} data-active={isFront} data-far={!near||undefined} className="pm-print" tabIndex={isFront?0:-1} aria-hidden={!isFront||undefined}
          style={{'--o':Math.max(-REACH,Math.min(REACH,offset)),'--d':Math.min(REACH+1,Math.abs(offset)),'--deal':Math.min(REACH,Math.abs(fanOffset(index,0,count)))} as CSSProperties}
          aria-label={`${en?'Enlarge photo':'Perbesar foto'} ${index+1}`} onClick={event=>{if(swiped.current)return;if(isFront)openPhoto(index,event.currentTarget);else setCurrent(index);}}>
          <span className="pm-print-paper"><span className="pm-print-photo">{Math.abs(offset)<=REACH+1&&<Photo src={photo.src} alt={photo.alt||`${t.photo} ${index+1}`} fallback={fallback}/>}</span><span className="pm-print-name" aria-hidden="true">{caption}</span></span>
        </button>;})}
      <Plant name="pm-peony-cluster" className="pm-fan-flowers" origin="0% 100%" beat={1}/>
    </div>
    {count>1&&<div className="pm-fan-nav" {...reveal('rise')}>
      <button type="button" className="pm-arrow" aria-label={en?'Previous photo':'Foto sebelumnya'} onClick={()=>turn(-1)}>‹</button>
      <p className="pm-count" role="status">{front+1} / {count}</p>
      <button type="button" className="pm-arrow" aria-label={en?'Next photo':'Foto berikutnya'} onClick={()=>turn(1)}>›</button>
    </div>}
  </>;
}
