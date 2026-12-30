import {useEffect,useRef,useState} from 'react';
import PhotoLightbox from '../../../../../../_shared/components/PhotoLightbox';
import type {Locale,Photo as Picture} from '../../lib/config-types';
import {asset} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import Photo from '../Photo';
import {Title,reveal} from '../Stationery';

const CLOSING=720;
/** A palace window. Its shutters close, the photograph behind them changes, and they are pushed open again. */
function PalaceWindow({photos,openPhoto,locale}:{photos:Picture[];openPhoto:(index:number,opener:HTMLButtonElement)=>void;locale:Locale}){
  const t=getCopy(locale),[shown,setShown]=useState(0),[wanted,setWanted]=useState(0),[shut,setShut]=useState(false),strip=useRef<HTMLDivElement>(null);
  const at=Math.min(shown,photos.length-1),turning=wanted!==shown;
  useEffect(()=>{
    if(!turning)return;
    const still=matchMedia('(prefers-reduced-motion: reduce)').matches||!!strip.current?.closest('[data-animation=off]');
    if(still){setShown(wanted);return;}
    // Pressing again while the shutters are closing only changes what they will open on.
    setShut(true);let live=true;const wait=shut?120:CLOSING,photo=new Image();photo.src=photos[wanted]?.src??'';
    const id=setTimeout(()=>{const open=()=>{if(live){setShown(wanted);setShut(false);}};Promise.race([photo.decode().catch(()=>{}),new Promise(done=>setTimeout(done,1500))]).then(open);},wait);
    return()=>{live=false;clearTimeout(id);};
  // `shut` only tells how far the shutters are; it must not restart the change.
  },[wanted,turning]);
  useEffect(()=>{const box=strip.current,item=box?.children[wanted] as HTMLElement|undefined;if(box&&item)box.scrollTo({left:item.offsetLeft-(box.clientWidth-item.offsetWidth)/2,behavior:'smooth'});},[wanted]);
  if(!photos.length)return <p className="bs-lede">{t.empty}</p>;
  const go=(step:number)=>setWanted(value=>(value+step+photos.length)%photos.length),photo=photos[at]!;
  return <>
    <div className="bs-window" data-shut={shut} {...reveal('rise',1400,150)}>
      <button type="button" className="bs-window-view" aria-label={`${locale==='en'?'Enlarge photo':'Perbesar foto'} ${at+1}`} onClick={event=>openPhoto(at,event.currentTarget)}><Photo key={photo.src} src={photo.src} alt={photo.alt||`${t.photo} ${at+1}`} fallback="&" priority={at>0}/></button>
      <span className="bs-shutter" aria-hidden="true" style={{backgroundImage:`url(${asset('bs-shutter')})`}}/><span className="bs-shutter bs-shutter-right" aria-hidden="true" style={{backgroundImage:`url(${asset('bs-shutter')})`}}/>
    </div>
    {photos.length>1&&<><div className="bs-hands"><button type="button" className="bs-arrow" aria-label={t.previousPhoto} onClick={()=>go(-1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14.5 5l-7 7 7 7"/></svg></button><p role="status">{locale==='en'?`Photo ${wanted+1} of ${photos.length}`:`Foto ${wanted+1} dari ${photos.length}`}</p><button type="button" className="bs-arrow" aria-label={t.nextPhoto} onClick={()=>go(1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9.5 5l7 7-7 7"/></svg></button></div>
    <div className="bs-strip" ref={strip}>{photos.map((item,index)=><button type="button" key={`${item.src}-${index}`} data-photo={index} aria-label={`${t.photo} ${index+1}`} aria-pressed={wanted===index} onClick={()=>setWanted(index)}><Photo src={item.src} alt="" fallback="&"/></button>)}</div></>}
  </>;
}
export default function GallerySection({photos,locale}:{photos:Picture[];locale:Locale}){
  return <div className="bs-sec bs-gallery"><Title>{getCopy(locale).gallery}</Title>
    <PhotoLightbox photos={photos} locale={locale} prefix="bs" showNavigation={false} renderGallery={({photos:items,openPhoto})=><PalaceWindow photos={items} openPhoto={openPhoto} locale={locale}/>}/>
  </div>;
}
