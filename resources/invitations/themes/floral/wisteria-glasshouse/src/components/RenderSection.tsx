import {useEffect,useRef,useState} from 'react';
import PhotoLightbox from '../../../../../_shared/components/PhotoLightbox';
import ContohLogo from '../../../../../_shared/components/ContohLogo';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {calendarUrl,countdown,formatDate,instagramUrl,safeUrl} from '../lib/presentation.mjs';
import Photo from './Photo';
import {Butterfly,Caps,Icon,Ornament,ArchPortrait,PaperCard,Plant,Script,adorn,reveal} from './Stationery';
import {Film} from './Media';
import CoverSection,{GardenCalendar} from './sections/CoverSection';
import RSVPSection from './sections/RSVPSection';
import DressCodeSection from './sections/DressCodeSection';
import RundownSection from './sections/RundownSection';

/** Four light serif numerals in a row divided by colons, the seconds in the garden's blush, ticking once a second. */
function Countdown({date,locale}:{date:string;locale:Locale}){
  const [values,setValues]=useState<number[]|null>(()=>countdown(date));const t=getCopy(locale);
  useEffect(()=>{const update=()=>setValues(countdown(date));update();const id=setInterval(()=>{if(!document.hidden)update();},1000);return()=>clearInterval(id);},[date]);
  return values&&<dl className="wg-countdown" aria-label={locale==='en'?'Wedding countdown':'Hitung mundur pernikahan'} {...reveal('rise')}>{values.map((value,index)=><div key={index} data-unit={index}><dd>{index?String(value).padStart(2,'0'):value}</dd><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt></div>)}</dl>;
}
function CopyButton({value,locale,label}:{value:string;locale:Locale;label?:string}){
  const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');const t=getCopy(locale);
  useEffect(()=>{if(state==='idle')return;const id=setTimeout(()=>setState('idle'),4000);return()=>clearTimeout(id);},[state]);
  return <><button type="button" className="wg-copy" onClick={async()=>{try{await navigator.clipboard.writeText(value);setState('copied');}catch{setState('failed');}}}>{state==='copied'?t.copied:label||t.copy}</button><span className="wg-feedback" role="status">{state==='failed'?t.copyFailed:''}</span></>;
}
/** The weekday in script over a month | day | year band divided by fine rules. */
function DateBand({iso,locale,timeZone}:{iso:string;locale:Locale;timeZone:string}){
  const date=new Date(iso);if(Number.isNaN(date.getTime()))return null;
  const part=(options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(locale==='en'?'en-GB':'id-ID',{timeZone,...options}).format(date);
  return <div className="wg-date-band" {...reveal('rise')}>
    <p className="wg-script wg-weekday">{part({weekday:'long'})}</p>
    <p className="wg-date-row"><time dateTime={iso}><span>{part({month:'long'})}</span><span>{part({day:'numeric'})}</span><span>{part({year:'numeric'})}</span></time></p>
  </div>;
}

/** An event on a lace-cornered ivory sheet: icon, title, time, venue, address, then the map link. */
function EventCard({id,config,locale}:{id:'akad'|'resepsi';config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),event=config.events[id],maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,config.couple);
  return <article className={`wg-event wg-event-${id}`} data-wg-group>
    <Plant name="wg-wisteria-sprig" className="wg-event-sprig" origin="50% 0%" beat={id==='akad'?0:2} mirror={id==='resepsi'} motion={adorn(id==='akad'?'from-bottom-left':'from-bottom-right')}/>
    <PaperCard className="wg-event-card" motion={reveal('rise')}>
      <span className="wg-event-icon" {...reveal('zoom')}><Icon name={id==='akad'?'rings':'glasses'}/></span>
      <h3 className="wg-script" {...reveal('rise')}>{event.title||t[id]}</h3>
      {event.time&&<p className="wg-event-time" {...reveal('rise')}>{event.time}</p>}
      <p className="wg-venue" {...reveal('rise')}>{event.venue}</p>
      {event.address&&<p className="wg-address" {...reveal('rise')}>{event.address}</p>}
      <div className="wg-actions" {...reveal('rise')}>{maps&&<a className="wg-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}</a>}{calendar&&<a className="wg-button wg-button-quiet" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar}</a>}</div>
    </PaperCard>
    <Plant name="wg-hydrangea-cluster" className="wg-event-cluster" origin="50% 100%" beat={1} motion={adorn('rise')}/>
  </article>;
}

/** Chapters one at a time: a round-topped photograph, then the chapter card with arrows, count and dots. */
function StoryBook({config,locale}:{config:InvitationConfig;locale:Locale}){
  const [current,setCurrent]=useState(0),t=getCopy(locale),chapters=config.loveStory,count=chapters.length;
  if(!count)return null;
  const go=(step:number)=>setCurrent(index=>(index+step+count)%count);
  return <div className="wg-book" role="region" aria-roledescription={locale==='en'?'carousel':'korsel'} aria-label={t.lovestory} data-slide-interactive>
    {chapters.map((chapter,index)=><article className="wg-page" key={index} data-active={index===current} aria-hidden={index!==current} aria-roledescription="slide" aria-label={`${index+1} / ${count}`}>
      <ArchPortrait className="wg-page-photo" src={safeUrl(chapter.image,true)?chapter.image:undefined} alt={chapter.chapter} fallback={String(index+1)}/>
      <div className="wg-page-card"><h3>{chapter.chapter}</h3>{chapter.year&&<p className="wg-page-year">{chapter.year}</p>}<p>{chapter.description}</p>
        {count>1&&<div className="wg-book-nav"><button type="button" className="wg-arrow" aria-label={t.previous} onClick={()=>go(-1)}>‹</button><p className="wg-count" aria-live="polite">{current+1} / {count}</p><button type="button" className="wg-arrow" aria-label={t.next} onClick={()=>go(1)}>›</button></div>}
      </div>
    </article>)}
    {count>1&&<p className="wg-dots" aria-hidden="true">{chapters.map((_,index)=><i key={index} data-active={index===current}/>)}</p>}
  </div>;
}

/** One photograph at a time in a round-cornered window, with a strip of thumbnails to jump between them. */
function Carousel({photos,openPhoto,locale,fallback}:{photos:{src:string;alt:string}[];openPhoto:(index:number,trigger:HTMLButtonElement)=>void;locale:Locale;fallback:string}){
  const track=useRef<HTMLDivElement>(null),thumbs=useRef<HTMLDivElement>(null),[current,setCurrent]=useState(0),t=getCopy(locale),en=locale==='en';
  const go=(index:number)=>{const node=track.current,slide=node?.children[Math.max(0,Math.min(photos.length-1,index))] as HTMLElement|undefined;if(node&&slide)node.scrollTo({left:slide.offsetLeft,behavior:'smooth'});};
  useEffect(()=>{const strip=thumbs.current,thumb=strip?.children[current] as HTMLElement|undefined;if(strip&&thumb)strip.scrollTo({left:thumb.offsetLeft-(strip.clientWidth-thumb.clientWidth)/2,behavior:'smooth'});},[current]);
  return <>
    <div className="wg-carousel" ref={track} tabIndex={0} role="region" aria-label={en?'Swipe photo gallery':'Galeri foto yang dapat digeser'} onScroll={()=>{const node=track.current;if(node)setCurrent(Math.round(node.scrollLeft/Math.max(1,node.clientWidth)));}}
      onKeyDown={event=>{if(event.target!==event.currentTarget)return;if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();go(current+(event.key==='ArrowRight'?1:-1));}}}>
      {photos.map((photo,index)=><button type="button" key={`${photo.src}-${index}`} data-photo={index} data-active={index===current} className="wg-slide" aria-label={`${en?'Enlarge photo':'Perbesar foto'} ${index+1}`} onClick={event=>openPhoto(index,event.currentTarget)}>
        <Photo src={photo.src} alt={photo.alt||`${t.photo} ${index+1}`} fallback={fallback}/>
      </button>)}
    </div>
    {photos.length>1&&<div className="wg-thumbs" ref={thumbs} role="group" aria-label={en?'Choose a photo':'Pilih foto'}>
      {photos.map((photo,index)=><button type="button" key={`${photo.src}-thumb-${index}`} className="wg-thumb" aria-label={`${en?'Show photo':'Tampilkan foto'} ${index+1}`} aria-current={index===current||undefined} onClick={()=>go(index)}><Photo src={photo.src} alt="" fallback={fallback}/></button>)}
    </div>}
    {photos.length>1&&<p className="sr-only" role="status">{current+1} / {photos.length}</p>}
  </>;
}

export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse,animated=true,sectionIds=[]}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>;animated?:boolean;sectionIds?:string[]}){
  const c=withSectionPhotos(config,id),t=getCopy(locale),couple=c.couple,gallery=config.gallery,timeZone=c.timeZone||'Asia/Jakarta';
  const fallback=couple.bride.name.slice(0,1);
  if(id==='cover')return <CoverSection couple={couple} weddingDate={c.weddingDate} guest={guest} title={c.coverTitle} locale={locale} timeZone={timeZone} animated={animated} heroSrc={c.sectionPhotos?.cover?.[0]?.src||c.gallery[0]?.src||couple.bride.photo}/>;
  if(id==='greeting')return <div className="wg-sec wg-greeting" data-wg-group>
    <div className="wg-greeting-arch" {...reveal('fade')}>
      <Butterfly className="wg-greeting-butterfly" motion={adorn('from-top-right')}/>
      <Script>{c.greeting.heading||t.greeting}</Script>
      <span className="wg-flourish" aria-hidden="true" {...reveal('fade')}><i/></span>
      <p className="wg-prose" {...reveal('rise')}>{c.greeting.text}</p>
      {couple.quote&&<blockquote className="wg-greeting-quote" {...reveal('rise')}><p>{couple.quote}</p></blockquote>}
      <Plant name="wg-wisteria-sprig" className="wg-greeting-sprig wg-greeting-sprig-left" origin="50% 0%" motion={adorn('fall')}/>
      <Plant name="wg-wisteria-sprig" className="wg-greeting-sprig wg-greeting-sprig-right" origin="50% 0%" mirror beat={2} motion={adorn('fall')}/>
    </div>
    <Plant name="wg-hydrangea-cluster" className="wg-greeting-cluster" origin="50% 100%" beat={1} motion={adorn('rise')}/>
    <Plant name="wg-wisteria" className="wg-greeting-canopy" origin="50% 0%" beat={3} motion={adorn('fall')}/>
  </div>;
  if(id==='couple')return <div className="wg-sec wg-couple">
    <header data-wg-group><Caps>{t.weddingOf}</Caps><Script>{t.couple}</Script><p className="wg-lede" {...reveal('rise')}>{t.coupleIntro}</p></header>
    {[couple.bride,couple.groom].map((person,index)=>{const ig=instagramUrl(person.instagram),side=index===0?'start':'end';return <article className={`wg-person wg-person-${side}`} key={side} data-wg-group>
      <div className="wg-person-stage">
        <Plant name="wg-hydrangea-cluster" className="wg-person-cluster" mirror={index===1} beat={index+1} origin={index===0?'0% 100%':'100% 100%'} motion={adorn(index===0?'from-bottom-left':'from-bottom-right')}/>
        <ArchPortrait src={person.photo} alt={`${t.photo} ${person.name}`} fallback={person.name.slice(0,1)} motion={reveal('settle')}/>
        <Butterfly className="wg-person-butterfly" motion={adorn('fade')}/>
      </div>
      <Caps>{index===0?t.bride:t.groom}</Caps>
      <h3 className="wg-script wg-person-name" {...reveal('zoom')}>{person.fullName||person.name}</h3>
      <div className="wg-parents" {...reveal('rise')}><p>{person.parents}</p>
        {ig&&<a className="wg-ig" href={ig} target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>@{new URL(ig).pathname.split('/').filter(Boolean)[0]}</a>}</div>
    </article>;})}
  </div>;
  if(id==='akad')return <>
    <div className="wg-sec wg-savedate" data-wg-group>
      <Caps>{t.saveDate}</Caps>
      <div className="wg-plaque" {...reveal('settle')}>
        <Ornament name="wg-garden-arch-card" className="wg-plaque-art"/>
        <GardenCalendar iso={c.weddingDate} locale={locale} timeZone={timeZone}/>
      </div>
      <Countdown date={c.weddingDate} locale={locale}/>
      {calendarUrl(c.events.akad,couple)&&<a className="wg-button" href={calendarUrl(c.events.akad,couple)} target="_blank" rel="noopener noreferrer" {...reveal('rise')}>{t.calendar}</a>}
      <Butterfly className="wg-savedate-butterfly" motion={adorn('fade')}/>
    </div>
    <div className="wg-sec wg-agenda">
      <header data-wg-group><Script>{t.weddingDay}</Script><DateBand iso={c.events.akad.startISO||c.weddingDate} locale={locale} timeZone={timeZone}/></header>
      <EventCard id="akad" config={c} locale={locale}/>
    </div>
  </>;
  if(id==='resepsi'){
    const solo=!sectionIds.includes('akad');
    return <div className={`wg-sec wg-agenda wg-agenda-second${solo?' wg-agenda-solo':''}`}>
      {solo&&<header data-wg-group><Script>{t.weddingDay}</Script><DateBand iso={c.events.resepsi.startISO||c.weddingDate} locale={locale} timeZone={timeZone}/></header>}
      <EventCard id="resepsi" config={c} locale={locale}/>
    </div>;
  }
  if(id==='dresscode')return <DressCodeSection config={c} locale={locale}/>;
  if(id==='gallery')return <div className="wg-sec wg-gallery" data-wg-group>
    <Caps>{t.weddingOf}</Caps><Script>{t.gallery}</Script><p className="wg-lede" {...reveal('rise')}>{t.galleryIntro}</p>
    <div className="wg-gallery-stage">
      <div {...reveal('settle')}><PhotoLightbox photos={gallery} locale={locale} prefix="wg" renderGallery={({photos,openPhoto})=><Carousel photos={photos} openPhoto={openPhoto} locale={locale} fallback={fallback}/>}/></div>
      <Plant name="wg-hydrangea-cluster" className="wg-gallery-bouquet" motion={adorn('rise')}/>
    </div>
  </div>;
  if(id==='video')return <div className="wg-sec wg-video" data-wg-group>
    <Script>{t.video}</Script>
    <PaperCard className="wg-footage" motion={reveal('settle')}><Film src={videoUrl} poster={c.sectionPhotos?.video?.[0]?.src||c.gallery[0]?.src} locale={locale}/></PaperCard>
    <p className="wg-caption" {...reveal('rise')}>{t.footage}</p>
  </div>;
  if(id==='lovestory')return <div className="wg-sec wg-story" data-wg-group>
    <Script>{t.lovestory}</Script>
    <div className="wg-story-stage">
      <div {...reveal('settle')}><StoryBook config={c} locale={locale}/></div>
      <Plant name="wg-wisteria-sprig" className="wg-story-sprig" origin="50% 0%" motion={adorn('from-bottom-left')}/>
    </div>
  </div>;
  if(id==='rsvp')return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={c.entitlements.customStyle?c.rsvpDeadline:undefined} submitResponse={submitResponse}/>;
  if(id==='gift')return <div className="wg-sec wg-gift" data-wg-group>
    <Butterfly className="wg-gift-butterfly" motion={adorn('fade')}/>
    <Script>{t.gift}</Script>
    <p className="wg-lede" {...reveal('rise')}>{t.giftIntro}</p>
    {mode==='catalog'&&<p className="wg-note" {...reveal('rise')}>{t.demoGift}</p>}
    {c.bankAccounts.map((account,index)=><PaperCard as="section" className="wg-account" key={index} motion={reveal('rise')}>
      <h3 className="wg-caps">{account.bank}</h3>
      <p className="wg-account-label">{t.accountNumber}</p><p className="wg-account-number">{account.number}</p><p className="wg-account-label">{t.accountName}</p><p>{account.name}</p><CopyButton value={account.number} locale={locale}/>
    </PaperCard>)}
    {c.giftShipping&&<PaperCard as="section" className="wg-shipping" motion={reveal('rise')}>
      <h3 className="wg-script">{t.shipping}</h3><p className="wg-note">{t.shippingIntro}</p>
      <p className="wg-shipping-name">{c.giftShipping.recipient}</p><p className="wg-prose">{c.giftShipping.address}</p>{c.giftShipping.notes&&<p className="wg-note">{c.giftShipping.notes}</p>}
      <CopyButton value={[c.giftShipping.recipient,c.giftShipping.address,c.giftShipping.notes].filter(Boolean).join('\n')} locale={locale} label={t.copyAddress}/>
    </PaperCard>}
  </div>;
  if(id==='rundown')return <RundownSection config={c} locale={locale}/>;
  if(id==='turut')return <div className="wg-sec wg-inviting" data-wg-group>
    <Script>{t.turut}</Script>
    <PaperCard className="wg-families" motion={reveal('rise')}>{c.turutMengundang.map((person,index)=><div className="wg-family" key={index}><h3>{person.name}</h3>{person.note&&<p>{person.note}</p>}</div>)}</PaperCard>
  </div>;
  if(id==='closing')return <>
    <div className="wg-sec wg-thanks" data-wg-group>
      <div className="wg-wisteria-head">
        <Plant name="wg-wisteria-sprig" className="wg-head-sprig wg-head-sprig-left" origin="50% 0%" motion={adorn('fall')}/>
        <Plant name="wg-wisteria-sprig" className="wg-head-sprig wg-head-sprig-right" origin="50% 0%" mirror beat={2} motion={adorn('fall')}/>
        <Script>{c.closing.heading||t.closing}</Script>
      </div>
      <p className="wg-prose" {...reveal('rise')}>{c.closing.text}</p>
      <p className="wg-signoff" {...reveal('rise')}><span>{locale==='en'?'With love,':'Dengan cinta,'}</span>{couple.bride.name} &amp; {couple.groom.name}</p>
    </div>
    <div className="wg-sec wg-finale" data-wg-group>
      <Plant name="wg-wisteria-sprig" className="wg-finale-spray wg-finale-spray-left" origin="50% 0%" motion={adorn('fall')}/>
      <Plant name="wg-wisteria-sprig" className="wg-finale-spray wg-finale-spray-right" origin="50% 0%" mirror beat={2} motion={adorn('fall')}/>
      <div className="wg-finale-card" {...reveal('settle')}>
        <Ornament name="wg-garden-arch-card" className="wg-finale-lace"/>
        <div className="wg-finale-copy">
          <p className="wg-caps">{c.coverTitle||t.cover}</p>
          <p className="wg-script wg-finale-names"><span>{couple.bride.name}</span><span className="wg-amp">&amp;</span><span>{couple.groom.name}</span></p>
          <p className="wg-finale-date">{formatDate(c.weddingDate,locale)}</p>
          {(couple.hashtag||c.closing.source)&&<p className="wg-hashtag">{couple.hashtag||c.closing.source}</p>}
        </div>
        <Ornament name="wg-hydrangea-cluster" className="wg-finale-bouquet"/>
      </div>
      <p className="wg-finale-line" {...reveal('rise')}>{t.ending}</p>
      <Plant name="wg-urn-flowers" className="wg-finale-urn wg-finale-urn-left" origin="50% 100%" motion={adorn('rise')}/>
      <Plant name="wg-urn-flowers" className="wg-finale-urn wg-finale-urn-right" origin="50% 100%" mirror beat={2} motion={adorn('rise')}/>
      <Ornament name="wg-flowerbed" className="wg-finale-colonnade" motion={adorn('rise')}/>
      <Butterfly className="wg-finale-butterfly" motion={adorn('fade')}/>
    </div>
    <footer className="wg-brand" aria-label="Contoh Digital"><ContohLogo/></footer>
  </>;
  return null;
}
