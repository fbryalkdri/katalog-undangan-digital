import {useEffect,useRef,useState,type CSSProperties} from 'react';
import PhotoLightbox from '../../../../../_shared/components/PhotoLightbox';
import ContohLogo from '../../../../../_shared/components/ContohLogo';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {calendarUrl,countdown,formatDate,instagramUrl,safeUrl} from '../lib/presentation.mjs';
import Photo from './Photo';
import {Doodle,Heading,Icon,Script,adorn,reveal} from './Stationery';
import {Film} from './Media';
import CoverSection from './sections/CoverSection';
import DressCodeSection from './sections/DressCodeSection';
import MemoryGame,{canPlay} from './sections/MemoryGame';
import RSVPSection from './sections/RSVPSection';
import RundownSection from './sections/RundownSection';
import VinylPlayer from './sections/VinylPlayer';

const HEART_PATH='M20 33C8 24 2.5 17.5 3 10.5 3.6 4.3 9.8 1.6 14.6 4c2.4 1.2 4 3 5.4 5.4C21.5 7 23.1 5.2 25.5 4c4.8-2.4 11 .3 11.6 6.5.5 7-5 13.5-17.1 22.5z';

/**
 * The reference's countdown: four large numbers split by hairlines, the unit beneath each. Every
 * change flips its number like a desk calendar card; it ticks once a second while the tab is visible.
 */
function Countdown({date,locale}:{date:string;locale:Locale}){
  const [values,setValues]=useState<number[]|null>(()=>countdown(date));const t=getCopy(locale);
  useEffect(()=>{const update=()=>setValues(countdown(date));update();const id=setInterval(()=>{if(!document.hidden)update();},1000);return()=>clearInterval(id);},[date]);
  return values&&<dl className="cg-countdown" aria-label={locale==='en'?'Wedding countdown':'Hitung mundur pernikahan'}>{values.map((value,index)=><div key={index} {...reveal('rise')}><dd><span key={value}>{String(value).padStart(2,'0')}</span></dd><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt></div>)}</dl>;
}
function CopyButton({value,locale,label}:{value:string;locale:Locale;label?:string}){
  const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');const t=getCopy(locale);
  useEffect(()=>{if(state==='idle')return;const id=setTimeout(()=>setState('idle'),4000);return()=>clearTimeout(id);},[state]);
  return <><button type="button" className="cg-copy" data-state={state} onClick={async()=>{try{await navigator.clipboard.writeText(value);setState('copied');}catch{setState('failed');}}}><Icon name="copy"/>{state==='copied'?t.copied:label||t.copy}</button><span className="cg-feedback" role="status">{state==='failed'?t.copyFailed:''}</span></>;
}

/** One ceremony: a doodle, the title in Prata, the time, the venue and the reference's outlined pill. */
function EventCard({id,config,locale}:{id:'akad'|'resepsi';config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),event=config.events[id],maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,config.couple);
  return <article className={`cg-event cg-event-${id}`} data-cg-group>
    <Doodle name={id==='akad'?'cg-icon-rings':'cg-glasses'} className="cg-event-doodle" boil motion={adorn('stick')}/>
    <Heading as="h3" underline={false}>{event.title||t[id]}</Heading>
    {(event.day||event.date)&&<p className="cg-caps cg-event-date" {...reveal('rise')}>{[event.day,event.date].filter(Boolean).join(', ')}</p>}
    {event.time&&<p className="cg-event-time" {...reveal('rise')}>{event.time}</p>}
    <p className="cg-venue" {...reveal('rise')}>{event.venue}</p>
    {event.address&&<p className="cg-address" {...reveal('rise')}>{event.address}</p>}
    <div className="cg-actions" {...reveal('rise')}>{maps&&<a className="cg-pill" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}</a>}{calendar&&<a className="cg-text-link" href={calendar} target="_blank" rel="noopener noreferrer"><Icon name="calendar"/>{t.calendar}</a>}</div>
  </article>;
}

/** Chapters as taped polaroids, laid one on another as the guest scrolls. The year is written on the margin by hand. */
function Polaroids({config}:{config:InvitationConfig}){
  return <ol>{config.loveStory.map((chapter,index)=><li key={index} data-cg-group><article className="cg-polaroid" {...reveal('toss')}>
    <span className="cg-tape" aria-hidden="true"/>
    <div className="cg-polaroid-photo"><Photo src={safeUrl(chapter.image,true)?chapter.image:undefined} alt={chapter.chapter} fallback={String(index+1)}/></div>
    {chapter.year&&<p className="cg-note-hand cg-polaroid-year">{chapter.year}</p>}
    <h3 className="cg-polaroid-title">{chapter.chapter}</h3>
    <p className="cg-polaroid-text">{chapter.description}</p>
  </article></li>)}</ol>;
}

/** Fewer than two photographs cannot make a game, so they are simply laid out to enlarge. */
function PhotoGrid({photos,openPhoto,locale,fallback}:{photos:{src:string;alt:string}[];openPhoto:(index:number,trigger:HTMLButtonElement)=>void;locale:Locale;fallback:string}){
  const t=getCopy(locale);
  return <div className="cg-photo-grid">{photos.map((photo,index)=><button type="button" key={photo.src+index} className="cg-print" style={{'--cg-tilt':`${index%2?2:-2}deg`} as CSSProperties} aria-label={`${locale==='en'?'Enlarge photo':'Perbesar foto'} ${index+1}`} onClick={event=>openPhoto(index,event.currentTarget)} {...reveal('toss')}><Photo src={photo.src} alt={photo.alt||`${t.photo} ${index+1}`} fallback={fallback}/></button>)}</div>;
}

export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse,animated=true,sectionIds=[]}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>;animated?:boolean;sectionIds?:string[]}){
  const c=withSectionPhotos(config,id),t=getCopy(locale),couple=c.couple,gallery=config.gallery;
  const fallback=couple.bride.name.slice(0,1);
  if(id==='cover')return <CoverSection couple={couple} weddingDate={c.weddingDate} title={c.coverTitle} guest={guest} locale={locale} heroSrc={c.sectionPhotos?.cover?.[0]?.src||c.gallery[0]?.src||couple.bride.photo}/>;
  if(id==='greeting')return <div className="cg-sec cg-greeting">
    <div data-cg-group>
      <Doodle name="cg-candle" className="cg-greeting-candle" boil motion={adorn('stick')}/>
      <Script>{c.greeting.heading||t.greeting}</Script>
      <p className="cg-prose" {...reveal('rise')}>{c.greeting.text}</p>
      {couple.quote&&<blockquote {...reveal('rise')}>“{couple.quote}”</blockquote>}
    </div>
    <VinylPlayer music={c.music} locale={locale}/>
  </div>;
  if(id==='couple')return <div className="cg-sec cg-couple">
    <header data-cg-group><Heading>{t.couple}</Heading><p className="cg-lede" {...reveal('rise')}>{t.coupleIntro}</p></header>
    {[couple.bride,couple.groom].map((person,index)=>{const ig=instagramUrl(person.instagram),side=index===0?'start':'end';return <article className={`cg-person cg-person-${side}`} key={side} data-cg-group>
      <div className="cg-person-stage">
        <Doodle name="cg-heart" className="cg-person-heart" motion={adorn('zoom-in')}/>
        <figure className="cg-print cg-person-photo" style={{'--cg-tilt':`${index?3:-3}deg`} as CSSProperties} {...reveal('toss')}><span className="cg-tape" aria-hidden="true"/><Photo src={person.photo} alt={`${t.photo} ${person.name}`} fallback={person.name.slice(0,1)}/></figure>
      </div>
      <p className="cg-note-hand cg-role" {...reveal('rise')}>{index===0?t.bride:t.groom}</p>
      <h3 className="cg-person-name" {...reveal('rise')}>{person.fullName||person.name}</h3>
      <p className="cg-parents" {...reveal('rise')}>{person.parents}</p>
      {ig&&<a className="cg-ig" href={ig} target="_blank" rel="noopener noreferrer" {...reveal('rise')}><Icon name="instagram"/>@{new URL(ig).pathname.split('/').filter(Boolean)[0]}</a>}
      {index===0&&<p className="cg-script cg-separator" aria-hidden="true" {...reveal('write')}>&amp;</p>}
    </article>;})}
  </div>;
  if(id==='akad')return <>
    <div className="cg-sec cg-savedate" data-cg-group>
      <Script className="cg-savedate-date">{formatDate(c.weddingDate,locale)}</Script>
      <Doodle name="cg-venue" className="cg-venue-sketch" motion={adorn('fade')}/>
      <p className="cg-caps cg-savedate-label" {...reveal('rise')}>{t.countdownIntro}</p>
      <Countdown date={c.weddingDate} locale={locale}/>
    </div>
    <div className="cg-sec cg-agenda">
      <header data-cg-group><Heading>{t.weddingDay}</Heading></header>
      <EventCard id="akad" config={c} locale={locale}/>
    </div>
  </>;
  if(id==='resepsi'){
    const solo=!sectionIds.includes('akad');
    return <div className={`cg-sec cg-agenda cg-agenda-second${solo?' cg-agenda-solo':''}`}>
      {solo&&<header data-cg-group><Heading>{t.weddingDay}</Heading><p className="cg-script cg-savedate-date" {...reveal('write')}>{formatDate(c.weddingDate,locale)}</p></header>}
      <EventCard id="resepsi" config={c} locale={locale}/>
    </div>;
  }
  if(id==='dresscode')return <DressCodeSection config={c} locale={locale}/>;
  if(id==='rundown')return <RundownSection config={c} locale={locale} animated={animated}/>;
  if(id==='gallery'){
    const playable=canPlay(gallery.filter(photo=>safeUrl(photo.src,true)).length);
    return <div className="cg-sec cg-gallery cg-tone-blush cg-scalloped" data-cg-group>
      <Script>{t.gallery}</Script>
      <p className="cg-lede" {...reveal('rise')}>{playable?t.galleryIntro:t.footage}</p>
      <PhotoLightbox photos={gallery} locale={locale} prefix="cg" renderGallery={({photos,openPhoto})=>playable?<MemoryGame photos={photos} locale={locale} fallback={fallback} openPhoto={openPhoto}/>:<PhotoGrid photos={photos} openPhoto={openPhoto} locale={locale} fallback={fallback}/>}/>
    </div>;
  }
  if(id==='lovestory')return <div className="cg-sec cg-story" data-cg-group>
    <div className="cg-pile" data-print-pile><div className="cg-pile-hold">
      <Doodle name="cg-sparkles" className="cg-story-sparkles" boil motion={adorn('stick')}/>
      <Heading>{t.lovestory}</Heading>
      <Polaroids config={c}/>
    </div></div>
  </div>;
  if(id==='video')return <div className="cg-sec cg-video" data-cg-group>
    <Script>{t.video}</Script>
    <div className="cg-footage" {...reveal('toss')}><Doodle name="cg-bow" className="cg-footage-bow" motion={adorn('stick')}/><Film src={videoUrl} poster={c.sectionPhotos?.video?.[0]?.src||c.gallery[0]?.src} locale={locale}/></div>
    <p className="cg-lede" {...reveal('rise')}>{t.footage}</p>
  </div>;
  if(id==='rsvp')return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={c.entitlements.customStyle?c.rsvpDeadline:undefined} submitResponse={submitResponse}/>;
  if(id==='gift')return <div className="cg-sec cg-gift" data-cg-group>
    <Script>{t.gift}</Script>
    <p className="cg-lede" {...reveal('rise')}>{t.giftIntro}</p>
    {mode==='catalog'&&<p className="cg-note" {...reveal('rise')}>{t.demoGift}</p>}
    <div className="cg-envelope-stack">
      <Doodle name="cg-envelope" className="cg-envelope" motion={adorn('stick')}/>
      {c.bankAccounts.map((account,index)=><section className="cg-account" key={index} aria-label={account.bank} {...reveal('rise')}>
        <h3>{account.bank}</h3>
        <p className="cg-account-label">{t.accountNumber}</p><p className="cg-account-number">{account.number}</p>
        <p className="cg-account-label">{t.accountName}</p><p className="cg-account-name">{account.name}</p>
        <CopyButton value={account.number} locale={locale}/>
      </section>)}
    </div>
    {c.giftShipping&&<section className="cg-shipping" aria-label={t.shipping} {...reveal('rise')}>
      <Heading as="h3" underline={false}>{t.shipping}</Heading><p className="cg-note">{t.shippingIntro}</p>
      <p className="cg-shipping-name">{c.giftShipping.recipient}</p><p className="cg-prose">{c.giftShipping.address}</p>{c.giftShipping.notes&&<p className="cg-note">{c.giftShipping.notes}</p>}
      <CopyButton value={[c.giftShipping.recipient,c.giftShipping.address,c.giftShipping.notes].filter(Boolean).join('\n')} locale={locale} label={t.copyAddress}/>
    </section>}
  </div>;
  if(id==='turut')return <div className="cg-sec cg-inviting" data-cg-group>
    <Doodle name="cg-bouquet" className="cg-inviting-bouquet" boil motion={adorn('stick')}/>
    <Heading>{t.turut}</Heading>
    {c.turutMengundang.map((person,index)=><div className="cg-family" {...reveal('rise')} key={index}><h3>{person.name}</h3>{person.note&&<p>{person.note}</p>}</div>)}
    <Doodle name="cg-table" className="cg-inviting-table" motion={adorn('fade')}/>
  </div>;
  if(id==='closing')return <>
    <div className="cg-sec cg-thanks" data-cg-group>
      <Doodle name="cg-hands" className="cg-thanks-hands" motion={adorn('fade')}/>
      <Script>{c.closing.heading||t.closing}</Script>
      <p className="cg-prose" {...reveal('rise')}>{c.closing.text}</p>
      <p className="cg-signoff" {...reveal('rise')}><span className="cg-note-hand">{t.withLove}</span>{couple.bride.name} &amp; {couple.groom.name}</p>
    </div>
    <div className="cg-sec cg-footnote cg-tone-wine cg-scalloped" data-cg-group>
      <Doodle name="cg-heart-couple" className="cg-footnote-heart-art" boil motion={adorn('stick')}/>
      <p className="cg-script cg-footnote-bye" {...reveal('write')}>{t.ending}</p>
      <p className="cg-footnote-names" {...reveal('rise')}>{couple.bride.name} <span className="cg-amp">&amp;</span> {couple.groom.name}</p>
      <p className="cg-caps" {...reveal('rise')}>{formatDate(c.weddingDate,locale)}</p>
      {(couple.hashtag||c.closing.source)&&<p className="cg-hashtag" {...reveal('rise')}>{couple.hashtag||c.closing.source}</p>}
      <svg className="cg-footnote-heart" viewBox="0 0 40 36" aria-hidden="true" {...adorn('stick')}><path d={HEART_PATH}/></svg>
    </div>
    <footer className="cg-brand" aria-label="Contoh Digital"><ContohLogo/></footer>
  </>;
  return null;
}
