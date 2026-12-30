import {useEffect,useState} from 'react';
import PhotoLightbox from '../../../../../_shared/components/PhotoLightbox';
import ContohLogo from '../../../../../_shared/components/ContohLogo';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {calendarUrl,countdown,formatDate,instagramUrl,safeUrl} from '../lib/presentation.mjs';
import Photo from './Photo';
import PhotoFan from './PhotoFan';
import {Caps,Ornament,PaperCard,PhotoFrame,Plant,Script,Typed,reveal} from './Stationery';
import {Scene} from './Painting';
import {Film} from './Media';
import CoverSection,{SkyCalendar} from './sections/CoverSection';
import RSVPSection from './sections/RSVPSection';
import DressCodeSection from './sections/DressCodeSection';
import RundownSection from './sections/RundownSection';

/** Four light serif numerals in a row divided by colons, the seconds in peony pink, ticking once a second. */
function Countdown({date,locale}:{date:string;locale:Locale}){
  const [values,setValues]=useState<number[]|null>(()=>countdown(date));const t=getCopy(locale);
  useEffect(()=>{const update=()=>setValues(countdown(date));update();const id=setInterval(()=>{if(!document.hidden)update();},1000);return()=>clearInterval(id);},[date]);
  return values&&<dl className="pm-countdown" aria-label={locale==='en'?'Wedding countdown':'Hitung mundur pernikahan'} {...reveal('rise',6900)}>{values.map((value,index)=><div key={index} data-unit={index}><dd>{index?String(value).padStart(2,'0'):value}</dd><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt></div>)}</dl>;
}
function CopyButton({value,locale,label}:{value:string;locale:Locale;label?:string}){
  const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');const t=getCopy(locale);
  useEffect(()=>{if(state==='idle')return;const id=setTimeout(()=>setState('idle'),4000);return()=>clearTimeout(id);},[state]);
  return <><button type="button" className="pm-copy" onClick={async()=>{try{await navigator.clipboard.writeText(value);setState('copied');}catch{setState('failed');}}}>{state==='copied'?t.copied:label||t.copy}</button><span className="pm-feedback" role="status">{state==='failed'?t.copyFailed:''}</span></>;
}
const timeOf=(iso:string,locale:Locale,timeZone:string)=>{const date=new Date(iso);return Number.isNaN(date.getTime())?'':new Intl.DateTimeFormat(locale==='en'?'en-GB':'id-ID',{timeZone,hour:'2-digit',minute:'2-digit',hour12:false}).format(date).replace('.',':');};

/**
 * The venue, as the reference's fourth shot: over the sky the day, the time and the address are typed, the venue is
 * written on in script, then the map and calendar links follow.
 */
function EventScene({id,config,locale,timeZone}:{id:'akad'|'resepsi';config:InvitationConfig;locale:Locale;timeZone:string}){
  const t=getCopy(locale),event=config.events[id],maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,config.couple);
  const when=event.time||timeOf(event.startISO,locale,timeZone);
  return <article className={`pm-event pm-event-${id}`}>
    <Script as="h3">{event.title||t[id]}</Script>
    {event.date&&<Typed className="pm-event-date" text={`${event.day?`${event.day}, `:''}${event.date}`}/>}
    {when&&<Typed className="pm-event-time" text={`${t.beginsAt} ${when}`}/>}
    {event.address&&<Typed className="pm-address" text={event.address}/>}
    <Script as="p" className="pm-venue">{event.venue}</Script>
    <div className="pm-actions" {...reveal('rise')}>{maps&&<a className="pm-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}</a>}{calendar&&<a className="pm-button pm-button-quiet" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar}</a>}</div>
  </article>;
}

/**
 * The story as a small album: this chapter's photograph as a large print with the next chapter's print waiting behind
 * it, the years as tabs, the words on a paper caption. Turning a page lays the next print on top.
 */
function StoryBook({config,locale}:{config:InvitationConfig;locale:Locale}){
  const [current,setCurrent]=useState(0),t=getCopy(locale),chapters=config.loveStory,count=chapters.length;
  if(!count)return null;
  const front=Math.min(current,count-1),go=(step:number)=>setCurrent((front+step+count)%count);
  return <div className="pm-album" role="region" aria-roledescription={locale==='en'?'carousel':'korsel'} aria-label={t.lovestory} data-slide-interactive>
    <div className="pm-album-prints">
      {chapters.map((chapter,index)=>{const turn=(index-front+count)%count;return <figure className="pm-album-print" key={index} data-place={turn===0?'front':turn===1?'next':'far'} aria-hidden={turn!==0||undefined}>
        <span className="pm-album-photo"><Photo src={safeUrl(chapter.image,true)?chapter.image:undefined} alt={chapter.chapter} fallback={String(index+1)}/></span>
      </figure>;})}
      <Plant name="pm-peony-cluster" className="pm-album-flowers" origin="0% 100%" beat={1}/>
    </div>
    <div className="pm-album-caption">
      {count>1&&<div className="pm-album-years">{chapters.map((chapter,index)=><button type="button" key={index} aria-current={index===front||undefined} aria-label={`${chapter.year?`${chapter.year}, `:''}${chapter.chapter}`} onClick={()=>setCurrent(index)}>{chapter.year||index+1}</button>)}</div>}
      <div className="pm-album-pages">{chapters.map((chapter,index)=><article className="pm-page" key={index} data-active={index===front} aria-hidden={index!==front}>
        {count===1&&chapter.year&&<p className="pm-page-year">{chapter.year}</p>}<h3 className="pm-script">{chapter.chapter}</h3><p>{chapter.description}</p>
      </article>)}</div>
      {count>1&&<div className="pm-book-nav"><button type="button" className="pm-arrow" aria-label={t.previous} onClick={()=>go(-1)}>‹</button><p className="pm-count" aria-live="polite">{front+1} / {count}</p><button type="button" className="pm-arrow" aria-label={t.next} onClick={()=>go(1)}>›</button></div>}
    </div>
  </div>;
}

export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse,animated=true,sectionIds=[]}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>;animated?:boolean;sectionIds?:string[]}){
  const c=withSectionPhotos(config,id),t=getCopy(locale),couple=c.couple,gallery=config.gallery,timeZone=c.timeZone||'Asia/Jakarta';
  const fallback=couple.bride.name.slice(0,1);
  /* Shot one: the gate opens and the camera moves up the garden (CoverSection). */
  if(id==='cover')return <div className="pm-scene" data-pm-scene="manor" data-pm-group><div className="pm-hold"><CoverSection couple={couple} weddingDate={c.weddingDate} guest={guest} title={c.coverTitle} locale={locale} timeZone={timeZone} animated={animated}/></div></div>;
  /* Shot two goes on in the same picture: the names give way to the greeting while the house keeps coming nearer. */
  if(id==='greeting')return <Scene painting="manor" className="pm-greeting" sky>
    <Script>{c.greeting.heading||t.greeting}</Script>
    <Typed className="pm-prose" text={c.greeting.text}/>
  </Scene>;
  if(id==='couple')return <>
    <Scene painting="arbour" className="pm-couple-intro" sky>
      <Script>{t.couple}</Script><Typed className="pm-lede" text={t.coupleIntro}/>
      {couple.quote&&<blockquote className="pm-greeting-quote" {...reveal('fade')}><p>{couple.quote}</p></blockquote>}
    </Scene>
    {[couple.bride,couple.groom].map((person,index)=>{const ig=instagramUrl(person.instagram);return <Scene painting={index?'dell':'grove'} className="pm-person" key={index}>
      <PhotoFrame src={person.photo} alt={`${t.photo} ${person.name}`} fallback={person.name.slice(0,1)} motion={reveal('settle')}/>
      <Caps>{index===0?t.bride:t.groom}</Caps>
      <Script as="h3" className="pm-person-name">{person.fullName||person.name}</Script>
      <div className="pm-parents" {...reveal('rise')}><p>{person.parents}</p>
        {ig&&<a className="pm-ig" href={ig} target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>@{new URL(ig).pathname.split('/').filter(Boolean)[0]}</a>}</div>
    </Scene>;})}
  </>;
  /* Shot three, on the reference's clock: the weekdays come with the scene change, the month is uncovered row by row
     while the two lines are typed, the heart blushes onto the day, then the names are written one after the other. */
  if(id==='akad')return <>
    <Scene painting="grove" className="pm-savedate" sky>
      <Typed className="pm-savedate-line" text={t.inviteJoy} at={900}/>
      <Typed className="pm-savedate-date" text={formatDate(c.weddingDate,locale)} at={2800}/>
      <SkyCalendar iso={c.weddingDate} locale={locale} timeZone={timeZone}/>
      <Typed className="pm-savedate-line" text={t.celebrationOf} at={3600}/>
      <p className="pm-script pm-savedate-names"><span {...reveal('write',4600)}>{couple.bride.name}</span><span className="pm-amp" {...reveal('write',5500)}>&amp;</span><span {...reveal('write',5900)}>{couple.groom.name}</span></p>
      <Countdown date={c.weddingDate} locale={locale}/>
      {calendarUrl(c.events.akad,couple)&&<a className="pm-button pm-button-quiet" href={calendarUrl(c.events.akad,couple)} target="_blank" rel="noopener noreferrer" {...reveal('rise',7200)}>{t.calendar}</a>}
    </Scene>
    <Scene painting="park" className="pm-agenda" sky>
      <Caps>{t.weddingDay}</Caps>
      <EventScene id="akad" config={c} locale={locale} timeZone={timeZone}/>
    </Scene>
  </>;
  if(id==='resepsi'){
    const solo=!sectionIds.includes('akad');
    return <Scene painting={solo?'park':'arbour'} className={`pm-agenda pm-agenda-second${solo?' pm-agenda-solo':''}`} sky>
      <Caps>{t.weddingDay}</Caps>
      <EventScene id="resepsi" config={c} locale={locale} timeZone={timeZone}/>
    </Scene>;
  }
  if(id==='dresscode')return <DressCodeSection config={c} locale={locale}/>;
  if(id==='gallery')return <Scene painting="dell" className="pm-gallery">
    <Script>{t.gallery}</Script><Typed className="pm-lede" text={t.galleryIntro}/>
    <div className="pm-gallery-stage"><PhotoLightbox photos={gallery} locale={locale} prefix="pm" renderGallery={({photos,openPhoto})=><PhotoFan photos={photos} openPhoto={openPhoto} locale={locale} fallback={fallback} caption={`${couple.bride.name} & ${couple.groom.name}`}/>}/></div>
  </Scene>;
  if(id==='video')return <Scene painting="park" className="pm-video" sky>
    <Script>{t.video}</Script>
    <div className="pm-footage" {...reveal('settle')}><Film src={videoUrl} poster={c.sectionPhotos?.video?.[0]?.src||c.gallery[0]?.src} locale={locale}/><Ornament name="pm-video-frame" className="pm-footage-frame"/></div>
    <Typed className="pm-caption" text={t.footage}/>
  </Scene>;
  if(id==='lovestory')return <Scene painting="grove" className="pm-story">
    <Script>{t.lovestory}</Script>
    <div className="pm-story-stage" {...reveal('settle')}><StoryBook config={c} locale={locale}/></div>
  </Scene>;
  if(id==='rsvp')return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={c.entitlements.customStyle?c.rsvpDeadline:undefined} submitResponse={submitResponse}/>;
  if(id==='gift')return <Scene painting="grove" className="pm-gift">
    <div className="pm-gift-envelope" {...reveal('sink')}><Ornament name="pm-envelope" className="pm-gift-art"/></div>
    <Script>{t.gift}</Script>
    <Typed className="pm-lede" text={t.giftIntro}/>
    <PaperCard className="pm-gift-card" motion={reveal('rise')}>
      {c.bankAccounts.map((account,index)=><section className="pm-account" key={index}>
        <h3 className="pm-caps">{account.bank}</h3>
        <p className="pm-account-number"><span className="sr-only">{t.accountNumber} </span>{account.number}</p>
        <p className="pm-account-name">{t.accountName} {account.name}</p>
        <CopyButton value={account.number} locale={locale}/>
      </section>)}
      {c.giftShipping&&<section className="pm-shipping">
        <h3 className="pm-script">{t.shipping}</h3>
        <p className="pm-shipping-name">{c.giftShipping.recipient}</p><p className="pm-shipping-address">{c.giftShipping.address}</p>{c.giftShipping.notes&&<p className="pm-note">{c.giftShipping.notes}</p>}
        <CopyButton value={[c.giftShipping.recipient,c.giftShipping.address,c.giftShipping.notes].filter(Boolean).join('\n')} locale={locale} label={t.copyAddress}/>
      </section>}
      {mode==='catalog'&&<p className="pm-note pm-gift-note">{t.demoGift}</p>}
    </PaperCard>
  </Scene>;
  if(id==='rundown')return <RundownSection config={c} locale={locale}/>;
  if(id==='turut')return <Scene painting="dell" className="pm-inviting">
    <Script>{t.turut}</Script>
    <PaperCard className="pm-families" motion={reveal('rise')}>{c.turutMengundang.map((person,index)=><div className="pm-family" key={index}><h3>{person.name}</h3>{person.note&&<p>{person.note}</p>}</div>)}</PaperCard>
  </Scene>;
  /* The last shot is a bookend to the first: the house and its fountain, now with the garden in full bloom around them. */
  if(id==='closing')return <>
    <Scene painting="arbour" className="pm-thanks" sky>
      <Script>{c.closing.heading||t.closing}</Script>
      <Typed className="pm-prose" text={c.closing.text}/>
      <p className="pm-signoff" {...reveal('rise')}><span>{locale==='en'?'With love,':'Dengan cinta,'}</span>{couple.bride.name} &amp; {couple.groom.name}</p>
    </Scene>
    <div className="pm-scene" data-pm-scene="manor" data-pm-sky data-pm-group><div className="pm-hold pm-sec pm-over-sky pm-finale">
      <div className="pm-body">
        <Caps>{c.coverTitle||t.cover}</Caps>
        <p className="pm-script pm-finale-names"><span {...reveal('write')}>{couple.bride.name}</span><span className="pm-amp" {...reveal('write')}>&amp;</span><span {...reveal('write')}>{couple.groom.name}</span></p>
        <Typed className="pm-finale-date" text={formatDate(c.weddingDate,locale)}/>
        {(couple.hashtag||c.closing.source)&&<p className="pm-hashtag" {...reveal('rise')}>{couple.hashtag||c.closing.source}</p>}
        <Typed className="pm-finale-line" text={t.ending}/>
      </div>
      <footer className="pm-brand" aria-label="Contoh Digital"><ContohLogo/></footer>
    </div></div>
  </>;
  return null;
}
