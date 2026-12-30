import {useRef} from 'react';
import PhotoLightbox from '../../../../../../_shared/components/PhotoLightbox';
import type {Locale,Photo as Picture} from '../../lib/config-types';
import {asset} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import {useCord} from '../../lib/useMerlotMotion';
import {Leaves,Print,Script,reveal} from '../Stationery';

/** Prints clipped to a silk cord. The cord is pulled sideways by hand or by the buttons, and every print swings. */
function Cord({photos,openPhoto,locale}:{photos:Picture[];openPhoto:(index:number,opener:HTMLButtonElement)=>void;locale:Locale}){
  const track=useRef<HTMLDivElement>(null),t=getCopy(locale),pull=useCord(track,photos.length);
  return <div className="mr-line" {...reveal('left',1500,150)}>
    <span className="mr-cord-run" aria-hidden="true"><span className="mr-cord" style={{backgroundImage:`url(${asset('mr-cord')})`}}/></span>
    <div className="mr-line-track" ref={track} tabIndex={0} role="region" aria-label={locale==='en'?'Swipe through the photos':'Foto yang dapat digeser'}>{photos.map((photo,index)=><button type="button" key={`${photo.src}-${index}`} data-photo={index} className="mr-line-print" data-drop={index%3} aria-label={`${locale==='en'?'Enlarge photo':'Perbesar foto'} ${index+1}`} onClick={event=>openPhoto(index,event.currentTarget)}><Print src={photo.src} alt={photo.alt||`${t.photo} ${index+1}`} fallback="&"/></button>)}</div>
    {photos.length>1&&<div className="mr-line-hands"><button type="button" className="mr-arrow" aria-label={t.previousPhoto} onClick={()=>pull.current(-1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14.5 5l-7 7 7 7"/></svg></button><button type="button" className="mr-arrow" aria-label={t.nextPhoto} onClick={()=>pull.current(1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9.5 5l7 7-7 7"/></svg></button></div>}
  </div>;
}
export default function GallerySection({photos,locale}:{photos:Picture[];locale:Locale}){
  return <div className="mr-sec mr-gallery"><Leaves flow pieces={[['mr-wash-tall',66,-14,52,4],['mr-spray-merlot',-9,-4,26,12]]}/><Script>{getCopy(locale).gallery}</Script>
    <PhotoLightbox photos={photos} locale={locale} prefix="mr" showNavigation={false} renderGallery={({photos:items,openPhoto})=><Cord photos={items} openPhoto={openPhoto} locale={locale}/>}/>
  </div>;
}
