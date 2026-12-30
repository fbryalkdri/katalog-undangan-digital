import {useEffect,useRef,useState} from 'react';
import PhotoLightbox from '../../../../../_shared/components/PhotoLightbox';
import ContohLogo from '../../../../../_shared/components/ContohLogo';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {calendarUrl,countdown,formatDate,instagramUrl,safeUrl} from '../lib/presentation.mjs';
import Photo from './Photo';
import {Butterfly,Caps,Icon,Ornament,OvalPortrait,PaperCard,Plant,Script,adorn,reveal} from './Stationery';
import {Film} from './Media';
import CoverSection,{GardenCalendar} from './sections/CoverSection';
import RSVPSection from './sections/RSVPSection';
import DressCodeSection from './sections/DressCodeSection';
import RundownSection from './sections/RundownSection';

/** Four light serif numerals in a row divided by colons, the seconds in the garden's blush, ticking once a second. */
function Countdown({date,locale}:{date:string;locale:Locale}){
  const [values,setValues]=useState<number[]|null>(()=>countdown(date));const t=getCopy(locale);
  useEffect(()=>{const update=()=>setValues(countdown(date));update();const id=setInterval(()=>{if(!document.hidden)update();},1000);return()=>clearInterval(id);},[date]);
  return values&&<dl className="isg-countdown" aria-label={locale==='en'?'Wedding countdown':'Hitung mundur pernikahan'} {...reveal('rise')}>{values.map((value,index)=><div key={index} data-unit={index}><dd>{index?String(value).padStart(2,'0'):value}</dd><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt></div>)}</dl>;
}
function CopyButton({value,locale,label}:{value:string;locale:Locale;label?:string}){
  const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');const t=getCopy(locale);
  useEffect(()=>{if(state==='idle')return;const id=setTimeout(()=>setState('idle'),4000);return()=>clearTimeout(id);},[state]);
  return <><button type="button" className="isg-copy" onClick={async()=>{try{await navigator.clipboard.writeText(value);setState('copied');}catch{setState('failed');}}}>{state==='copied'?t.copied:label||t.copy}</button><span className="isg-feedback" role="status">{state==='failed'?t.copyFailed:''}</span></>;
}
/** The weekday in script over a month | day | year band divided by fine rules. */
function DateBand({iso,locale,timeZone}:{iso:string;locale:Locale;timeZone:string}){
  const date=new Date(iso);if(Number.isNaN(date.getTime()))return null;
  const part=(options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(locale==='en'?'en-GB':'id-ID',{timeZone,...options}).format(date);
  return <div className="isg-date-band" {...reveal('rise')}>
    <p className="isg-script isg-weekday">{part({weekday:'long'})}</p>
    <p className="isg-date-row"><time dateTime={iso}><span>{part({month:'long'})}</span><span>{part({day:'numeric'})}</span><span>{part({year:'numeric'})}</span></time></p>
  </div>;
}

/** An event on a lace-cornered ivory sheet: icon, title, time, venue, address, then the map link. */
function EventCard({id,config,locale}:{id:'akad'|'resepsi';config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),event=config.events[id],maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,config.couple);
  return <article className={`isg-event isg-event-${id}`} data-isg-group>
    <Plant name="isg-sprig" className="isg-event-sprig" origin="60% 100%" beat={id==='akad'?0:2} mirror={id==='resepsi'} motion={adorn(id==='akad'?'from-bottom-left':'from-bottom-right')}/>
    <PaperCard className="isg-event-card" motion={reveal('rise')}>
      <span className="isg-event-icon" {...reveal('zoom')}><Icon name={id==='akad'?'rings':'glasses'}/></span>
      <h3 className="isg-script" {...reveal('rise')}>{event.title||t[id]}</h3>
      {event.time&&<p className="isg-event-time" {...reveal('rise')}>{event.time}</p>}
      <p className="isg-venue" {...reveal('rise')}>{event.venue}</p>
      {event.address&&<p className="isg-address" {...reveal('rise')}>{event.address}</p>}
      <div className="isg-actions" {...reveal('rise')}>{maps&&<a className="isg-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}</a>}{calendar&&<a className="isg-button isg-button-quiet" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar}</a>}</div>
    </PaperCard>
    <Ornament name="isg-wax-seal" className="isg-event-seal" motion={adorn('zoom')}/>
  </article>;
}

/** Chapters one at a time: a round-topped photograph, then the chapter card with arrows, count and dots. */
function StoryBook({config,locale}:{config:InvitationConfig;locale:Locale}){
  const [current,setCurrent]=useState(0),t=getCopy(locale),chapters=config.loveStory,count=chapters.length;
  if(!count)return null;
  const go=(step:number)=>setCurrent(index=>(index+step+count)%count);
  return <div className="isg-book" role="region" aria-roledescription={locale==='en'?'carousel':'korsel'} aria-label={t.lovestory} data-slide-interactive>
    {chapters.map((chapter,index)=><article className="isg-page" key={index} data-active={index===current} aria-hidden={index!==current} aria-roledescription="slide" aria-label={`${index+1} / ${count}`}>
      <OvalPortrait className="isg-page-photo" src={safeUrl(chapter.image,true)?chapter.image:undefined} alt={chapter.chapter} fallback={String(index+1)}/>
      <div className="isg-page-card"><h3>{chapter.chapter}</h3>{chapter.year&&<p className="isg-page-year">{chapter.year}</p>}<p>{chapter.description}</p>
        {count>1&&<div className="isg-book-nav"><button type="button" className="isg-arrow" aria-label={t.previous} onClick={()=>go(-1)}>‹</button><p className="isg-count" aria-live="polite">{current+1} / {count}</p><button type="button" className="isg-arrow" aria-label={t.next} onClick={()=>go(1)}>›</button></div>}
      </div>
    </article>)}
    {count>1&&<p className="isg-dots" aria-hidden="true">{chapters.map((_,index)=><i key={index} data-active={index===current}/>)}</p>}
  </div>;
}

/** One photograph at a time in a round-cornered window, with a strip of thumbnails to jump between them. */
function Carousel({photos,openPhoto,locale,fallback}:{photos:{src:string;alt:string}[];openPhoto:(index:number,trigger:HTMLButtonElement)=>void;locale:Locale;fallback:string}){
  const track=useRef<HTMLDivElement>(null),thumbs=useRef<HTMLDivElement>(null),[current,setCurrent]=useState(0),t=getCopy(locale),en=locale==='en';
  const go=(index:number)=>{const node=track.current,slide=node?.children[Math.max(0,Math.min(photos.length-1,index))] as HTMLElement|undefined;if(node&&slide)node.scrollTo({left:slide.offsetLeft,behavior:'smooth'});};
  useEffect(()=>{const strip=thumbs.current,thumb=strip?.children[current] as HTMLElement|undefined;if(strip&&thumb)strip.scrollTo({left:thumb.offsetLeft-(strip.clientWidth-thumb.clientWidth)/2,behavior:'smooth'});},[current]);
  return <>
    <div className="isg-carousel" ref={track} tabIndex={0} role="region" aria-label={en?'Swipe photo gallery':'Galeri foto yang dapat digeser'} onScroll={()=>{const node=track.current;if(node)setCurrent(Math.round(node.scrollLeft/Math.max(1,node.clientWidth)));}}
      onKeyDown={event=>{if(event.target!==event.currentTarget)return;if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();go(current+(event.key==='ArrowRight'?1:-1));}}}>
      {photos.map((photo,index)=><button type="button" key={`${photo.src}-${index}`} data-photo={index} data-active={index===current} className="isg-slide" aria-label={`${en?'Enlarge photo':'Perbesar foto'} ${index+1}`} onClick={event=>openPhoto(index,event.currentTarget)}>
        <Photo src={photo.src} alt={photo.alt||`${t.photo} ${index+1}`} fallback={fallback}/>
      </button>)}
    </div>
    {photos.length>1&&<div className="isg-thumbs" ref={thumbs} role="group" aria-label={en?'Choose a photo':'Pilih foto'}>
      {photos.map((photo,index)=><button type="button" key={`${photo.src}-thumb-${index}`} className="isg-thumb" aria-label={`${en?'Show photo':'Tampilkan foto'} ${index+1}`} aria-current={index===current||undefined} onClick={()=>go(index)}><Photo src={photo.src} alt="" fallback={fallback}/></button>)}
    </div>}
    {photos.length>1&&<p className="sr-only" role="status">{current+1} / {photos.length}</p>}
  </>;
}

export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse,animated=true,sectionIds=[]}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>;animated?:boolean;sectionIds?:string[]}){
  const c=withSectionPhotos(config,id),t=getCopy(locale),couple=c.couple,gallery=config.gallery,timeZone=c.timeZone||'Asia/Jakarta';
  const fallback=couple.bride.name.slice(0,1);
  if(id==='cover')return <CoverSection couple={couple} weddingDate={c.weddingDate} title={c.coverTitle} locale={locale} timeZone={timeZone} animated={animated} heroSrc={c.sectionPhotos?.cover?.[0]?.src||c.gallery[0]?.src||couple.bride.photo}/>;
  if(id==='greeting')return <div className="isg-sec isg-greeting" data-isg-group>
    <div className="isg-cartouche-head">
      <Ornament name="isg-cartouche" className="isg-cartouche-art" motion={adorn('settle')}/>
      <Script>{c.greeting.heading||t.greeting}</Script>
    </div>
    <Plant name="isg-rose-spray" className="isg-greeting-spray" origin="8% 6%" motion={adorn('from-top-left')}/>
    <PaperCard className="isg-greeting-card" motion={reveal('rise')}>
      <p className="isg-prose">{c.greeting.text}</p>
      {couple.quote&&<blockquote>“{couple.quote}”</blockquote>}
    </PaperCard>
    <Ornament name="isg-swans" className="isg-greeting-swans" motion={adorn('rise')}/>
    <Plant name="isg-sprig" className="isg-greeting-sprig" origin="60% 100%" motion={adorn('from-bottom-left')}/>
  </div>;
  if(id==='couple')return <div className="isg-sec isg-couple">
    <header data-isg-group><Caps>{t.weddingOf}</Caps><Script>{t.couple}</Script><p className="isg-lede" {...reveal('rise')}>{t.coupleIntro}</p></header>
    {[couple.bride,couple.groom].map((person,index)=>{const ig=instagramUrl(person.instagram),side=index===0?'start':'end';return <article className={`isg-person isg-person-${side}`} key={side} data-isg-group>
      <div className="isg-person-stage">
        <Plant name="isg-flower-cluster" className="isg-person-cluster" mirror={index===1} beat={index+1} origin={index===0?'0% 100%':'100% 100%'} motion={adorn(index===0?'from-bottom-left':'from-bottom-right')}/>
        <OvalPortrait src={person.photo} alt={`${t.photo} ${person.name}`} fallback={person.name.slice(0,1)} motion={reveal('settle')}/>
        <Butterfly className="isg-person-butterfly" kind={index===0?'isg-butterfly':'isg-butterfly-pearl'} motion={adorn('fade')}/>
      </div>
      <Caps>{index===0?t.bride:t.groom}</Caps>
      <h3 className="isg-script isg-person-name" {...reveal('zoom')}>{person.fullName||person.name}</h3>
      <div className="isg-parents" {...reveal('rise')}><p>{person.parents}</p>
        {ig&&<a className="isg-ig" href={ig} target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>@{new URL(ig).pathname.split('/').filter(Boolean)[0]}</a>}</div>
      {index===0&&<Ornament name="isg-swans" className="isg-couple-swans" motion={adorn('zoom')}/>}
    </article>;})}
  </div>;
  if(id==='akad')return <>
    <div className="isg-sec isg-savedate" data-isg-group>
      <Caps>{t.saveDate}</Caps>
      <div className="isg-plaque" {...reveal('settle')}>
        <Ornament name="isg-calendar-plaque" className="isg-plaque-art"/>
        <GardenCalendar iso={c.weddingDate} locale={locale} timeZone={timeZone}/>
        <Ornament name="isg-pearl-garland" className="isg-plaque-garland" motion={adorn('fall')}/>
      </div>
      <Countdown date={c.weddingDate} locale={locale}/>
      {calendarUrl(c.events.akad,couple)&&<a className="isg-button" href={calendarUrl(c.events.akad,couple)} target="_blank" rel="noopener noreferrer" {...reveal('rise')}>{t.calendar}</a>}
      <Butterfly className="isg-savedate-butterfly" motion={adorn('fade')}/>
    </div>
    <div className="isg-sec isg-agenda">
      <header data-isg-group><Script>{t.weddingDay}</Script><DateBand iso={c.events.akad.startISO||c.weddingDate} locale={locale} timeZone={timeZone}/></header>
      <EventCard id="akad" config={c} locale={locale}/>
    </div>
  </>;
  if(id==='resepsi'){
    const solo=!sectionIds.includes('akad');
    return <div className={`isg-sec isg-agenda isg-agenda-second${solo?' isg-agenda-solo':''}`}>
      {solo&&<header data-isg-group><Script>{t.weddingDay}</Script><DateBand iso={c.events.resepsi.startISO||c.weddingDate} locale={locale} timeZone={timeZone}/></header>}
      <EventCard id="resepsi" config={c} locale={locale}/>
    </div>;
  }
  if(id==='dresscode')return <DressCodeSection config={c} locale={locale}/>;
  if(id==='gallery')return <div className="isg-sec isg-gallery" data-isg-group>
    <Caps>{t.weddingOf}</Caps><Script>{t.gallery}</Script><p className="isg-lede" {...reveal('rise')}>{t.galleryIntro}</p>
    <div className="isg-gallery-stage">
      <div {...reveal('settle')}><PhotoLightbox photos={gallery} locale={locale} prefix="isg" renderGallery={({photos,openPhoto})=><Carousel photos={photos} openPhoto={openPhoto} locale={locale} fallback={fallback}/>}/></div>
      <Plant name="isg-bouquet" className="isg-gallery-bouquet" motion={adorn('rise')}/>
    </div>
  </div>;
  if(id==='video')return <div className="isg-sec isg-video" data-isg-group>
    <Script>{t.video}</Script>
    <PaperCard className="isg-footage" motion={reveal('settle')}><Film src={videoUrl} poster={c.sectionPhotos?.video?.[0]?.src||c.gallery[0]?.src} locale={locale}/></PaperCard>
    <p className="isg-caption" {...reveal('rise')}>{t.footage}</p>
  </div>;
  if(id==='lovestory')return <div className="isg-sec isg-story" data-isg-group>
    <Script>{t.lovestory}</Script>
    <div className="isg-story-stage">
      <div {...reveal('settle')}><StoryBook config={c} locale={locale}/></div>
      <Plant name="isg-sprig" className="isg-story-sprig" origin="60% 100%" motion={adorn('from-bottom-left')}/>
    </div>
  </div>;
  if(id==='rsvp')return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={c.entitlements.customStyle?c.rsvpDeadline:undefined} submitResponse={submitResponse}/>;
  if(id==='gift')return <div className="isg-sec isg-gift" data-isg-group>
    <Ornament name="isg-wax-seal" className="isg-gift-seal" motion={adorn('zoom')}/>
    <Script>{t.gift}</Script>
    <p className="isg-lede" {...reveal('rise')}>{t.giftIntro}</p>
    {mode==='catalog'&&<p className="isg-note" {...reveal('rise')}>{t.demoGift}</p>}
    {c.bankAccounts.map((account,index)=><PaperCard as="section" className="isg-account" key={index} motion={reveal('rise')}>
      {index===0&&<Ornament name="isg-ribbon-bow" className="isg-account-bow" motion={adorn('zoom')}/>}
      <h3 className="isg-caps">{account.bank}</h3>
      <p className="isg-account-label">{t.accountNumber}</p><p className="isg-account-number">{account.number}</p><p className="isg-account-label">{t.accountName}</p><p>{account.name}</p><CopyButton value={account.number} locale={locale}/>
    </PaperCard>)}
    {c.giftShipping&&<PaperCard as="section" className="isg-shipping" motion={reveal('rise')}>
      <h3 className="isg-script">{t.shipping}</h3><p className="isg-note">{t.shippingIntro}</p>
      <p className="isg-shipping-name">{c.giftShipping.recipient}</p><p className="isg-prose">{c.giftShipping.address}</p>{c.giftShipping.notes&&<p className="isg-note">{c.giftShipping.notes}</p>}
      <CopyButton value={[c.giftShipping.recipient,c.giftShipping.address,c.giftShipping.notes].filter(Boolean).join('\n')} locale={locale} label={t.copyAddress}/>
    </PaperCard>}
  </div>;
  if(id==='rundown')return <RundownSection config={c} locale={locale}/>;
  if(id==='turut')return <div className="isg-sec isg-inviting" data-isg-group>
    <Script>{t.turut}</Script>
    <Ornament name="isg-pearl-garland" className="isg-families-garland" motion={adorn('fall')}/>
    <PaperCard className="isg-families" motion={reveal('rise')}>{c.turutMengundang.map((person,index)=><div className="isg-family" key={index}><h3>{person.name}</h3>{person.note&&<p>{person.note}</p>}</div>)}</PaperCard>
  </div>;
  if(id==='closing')return <>
    <div className="isg-sec isg-thanks" data-isg-group>
      <div className="isg-cartouche-head">
        <Ornament name="isg-cartouche" className="isg-cartouche-art" motion={adorn('settle')}/>
        <Script>{c.closing.heading||t.closing}</Script>
      </div>
      <p className="isg-prose" {...reveal('rise')}>{c.closing.text}</p>
      <p className="isg-signoff" {...reveal('rise')}><span>{locale==='en'?'With love,':'Dengan cinta,'}</span>{couple.bride.name} &amp; {couple.groom.name}</p>
    </div>
    <div className="isg-sec isg-finale" data-isg-group>
      <Plant name="isg-rose-spray" className="isg-finale-spray isg-finale-spray-left" origin="8% 6%" motion={adorn('from-top-left')}/>
      <Plant name="isg-rose-spray" className="isg-finale-spray isg-finale-spray-right" origin="8% 6%" mirror beat={2} motion={adorn('from-top-right')}/>
      <div className="isg-finale-card" {...reveal('settle')}>
        <Ornament name="isg-lace-card" className="isg-finale-lace"/>
        <div className="isg-finale-copy">
          <p className="isg-caps">{c.coverTitle||t.cover}</p>
          <p className="isg-script isg-finale-names"><span>{couple.bride.name}</span><span className="isg-amp">&amp;</span><span>{couple.groom.name}</span></p>
          <p className="isg-finale-date">{formatDate(c.weddingDate,locale)}</p>
          {(couple.hashtag||c.closing.source)&&<p className="isg-hashtag">{couple.hashtag||c.closing.source}</p>}
        </div>
        <Ornament name="isg-bouquet" className="isg-finale-bouquet"/>
      </div>
      <p className="isg-finale-line" {...reveal('rise')}>{t.ending}</p>
      <Ornament name="isg-swans" className="isg-finale-swans" motion={adorn('rise')}/>
      <Ornament name="isg-colonnade-front" className="isg-finale-colonnade" motion={adorn('rise')}/>
      <Butterfly className="isg-finale-butterfly" kind="isg-butterfly-pearl" motion={adorn('fade')}/>
    </div>
    <footer className="isg-brand" aria-label="Contoh Digital"><ContohLogo/></footer>
  </>;
  return null;
}
