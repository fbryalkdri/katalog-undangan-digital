import {useState} from 'react';
import PhotoLightbox from '../../../../../../_shared/components/PhotoLightbox';
import type {Locale,Photo as Picture} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import Photo from '../Photo';
import {Backdrop,Script,Seam,reveal} from '../Stationery';

type Open=(index:number,opener:HTMLButtonElement)=>void;
/** A ribbon of small prints drifting sideways; it repeats, wide enough for a tablet, so the loop has no seam. */
function Ribbon({photos,start,reverse,onPick,current,label}:{photos:Picture[];start:number;reverse?:boolean;onPick:(index:number)=>void;current:number;label:string}){
  const loops=photos.length>3,copies=loops?2*Math.ceil(8/photos.length):1;
  return <div className="rh-ribbon" data-loops={loops}><div className="rh-ribbon-track" data-reverse={reverse||undefined} style={{animationDuration:`${Math.max(8,photos.length)*7}s`}}>
    {Array.from({length:photos.length*copies},(_,position)=>{const photo=photos[position%photos.length]!,copy=position>=photos.length,index=start+position%photos.length;return <button type="button" key={position} className="rh-print" data-photo={copy?undefined:index} aria-hidden={copy||undefined} tabIndex={copy?-1:undefined} aria-label={`${label} ${index+1}`} aria-current={!copy&&index===current||undefined} onClick={()=>onPick(index)}><Photo src={photo.src} alt="" fallback="&"/></button>;})}
  </div></div>;
}
function Wall({photos,openPhoto,locale}:{photos:Picture[];openPhoto:Open;locale:Locale}){
  const t=getCopy(locale),[current,setCurrent]=useState(0),front=Math.min(current,photos.length-1),half=photos.length>7?Math.ceil(photos.length/2):photos.length;
  const go=(step:number)=>setCurrent((front+step+photos.length)%photos.length),label=locale==='en'?'Show photo':'Tampilkan foto';
  return <div data-slide-interactive>
    <div className="rh-easel" {...reveal('pop',1500)}>
      <button type="button" className="rh-easel-photo" aria-label={`${locale==='en'?'Enlarge photo':'Perbesar foto'} ${front+1}`} onClick={event=>openPhoto(front,event.currentTarget)}>{photos.map((photo,index)=>Math.abs(index-front)<2||index===0||index===photos.length-1?<span key={index} data-front={index===front}><Photo src={photo.src} alt={index===front?photo.alt||`${t.photo} ${index+1}`:''} fallback="&"/></span>:null)}</button>
      {photos.length>1&&<><button type="button" className="rh-arrow rh-arrow-previous" aria-label={t.previousPhoto} onClick={()=>go(-1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14.5 5l-7 7 7 7"/></svg></button><button type="button" className="rh-arrow rh-arrow-next" aria-label={t.nextPhoto} onClick={()=>go(1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9.5 5l7 7-7 7"/></svg></button></>}
    </div>
    {photos.length>1&&<div className="rh-ribbons" {...reveal('fade',1600,200)}><Ribbon photos={photos.slice(0,half)} start={0} onPick={setCurrent} current={front} label={label}/>{half<photos.length&&<Ribbon photos={photos.slice(half)} start={half} reverse onPick={setCurrent} current={front} label={label}/>}</div>}
  </div>;
}
export default function GallerySection({photos,locale}:{photos:Picture[];locale:Locale}){
  return <div className="rh-sec rh-gallery"><Backdrop art="garden-soft"/><Seam/><Script>{getCopy(locale).gallery}</Script>
    <PhotoLightbox photos={photos} locale={locale} prefix="rh" showNavigation={false} renderGallery={({photos:items,openPhoto})=><Wall photos={items} openPhoto={openPhoto} locale={locale}/>}/>
  </div>;
}
